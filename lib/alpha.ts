import type { NextApiRequest } from 'next';

const API_BASE = 'https://www.alphavantage.co/query';

// Tiny in-memory cache with TTL
type CacheEntry = { expires: number; data: unknown };
const cache = new Map<string, CacheEntry>();

function cacheKey(params: Record<string, string>) {
  const sorted = Object.entries(params).sort(([a],[b]) => a.localeCompare(b));
  return JSON.stringify(sorted);
}

function getCache(params: Record<string, string>) {
  const key = cacheKey(params);
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  if (hit) cache.delete(key);
  return undefined;
}

function setCache(params: Record<string, string>, data: unknown, ttlMs = 60_000) {
  const key = cacheKey(params);
  cache.set(key, { data, expires: Date.now() + ttlMs });
}

export type TimeSeriesMonthlyAdjusted = {
  'Meta Data': Record<string, string>;
  'Monthly Adjusted Time Series': Record<string, {
    '1. open': string;
    '2. high': string;
    '3. low': string;
    '4. close': string;
    '5. adjusted close': string;
    '6. volume': string;
    '7. dividend amount': string;
  }>;
};

export async function fetchAlpha(params: Record<string, string>) {
  // serve from cache when possible
  const cached = getCache(params);
  if (cached) return cached as unknown;

  const key = process.env.ALPHA_VANTAGE_API_KEY;
  if (!key) throw new Error('Missing ALPHA_VANTAGE_API_KEY');
  const url = new URL(API_BASE);
  Object.entries({ ...params, apikey: key }).forEach(([k, v]) => url.searchParams.set(k, v));

  // basic retry/backoff on 429/Note cases
  const attempts = 3;
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`Alpha Vantage HTTP ${res.status}`);
      const json = await res.json();
      if ((json as any)['Note']?.includes('frequency') || (json as any)['Information']) {
        throw new Error('Alpha Vantage rate limit reached. Please retry shortly.');
      }
      // Cache successful responses. Conservative TTLs by function
      const fn = params.function || '';
      const ttl = fn.includes('GLOBAL_QUOTE') ? 15_000 : fn.includes('DAILY') ? 30_000 : 120_000;
      setCache(params, json, ttl);
      return json as unknown;
    } catch (err) {
      lastErr = err;
      // backoff: 300ms, 800ms
      const wait = i === 0 ? 300 : 800;
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw lastErr;
}

export async function getMonthlyAdjusted(ticker: string) {
  const json = await fetchAlpha({
    function: 'TIME_SERIES_MONTHLY_ADJUSTED',
    symbol: ticker
  });
  return json as TimeSeriesMonthlyAdjusted;
}

export function latestAdjustedClose(ts: TimeSeriesMonthlyAdjusted): { date: string; value: number } | null {
  const entries = Object.entries(ts['Monthly Adjusted Time Series'] || {});
  if (!entries.length) return null;
  const [date, o] = entries.sort((a, b) => (a[0] < b[0] ? 1 : -1))[0];
  return { date, value: Number(o['5. adjusted close']) };
}

// Simple helper to extract ordered series
export function toOrderedSeries(ts: TimeSeriesMonthlyAdjusted) {
  const entries = Object.entries(ts['Monthly Adjusted Time Series'] || {}).sort((a, b) => (a[0] > b[0] ? 1 : -1));
  const months = entries.map(([d]) => d.slice(0, 7));
  const values = entries.map(([, v]) => Number(v['5. adjusted close']));
  return { months, values };
}

// Search symbols by keyword
export async function searchSymbols(keywords: string) {
  const json = await fetchAlpha({ function: 'SYMBOL_SEARCH', keywords });
  const matches = (json as any).bestMatches as Array<Record<string, string>> | undefined;
  return (matches || []).map((m) => ({
    symbol: m['1. symbol'],
    name: m['2. name'],
    region: m['4. region'],
    currency: m['8. currency']
  }));
}

// Company overview
export async function getOverview(symbol: string) {
  const json = await fetchAlpha({ function: 'OVERVIEW', symbol });
  return json as any;
}

// Real-time-ish global quote
export async function getGlobalQuote(symbol: string) {
  const json = await fetchAlpha({ function: 'GLOBAL_QUOTE', symbol });
  return (json as any)['Global Quote'] as Record<string, string> | undefined;
}

// Daily adjusted for sparkline (compact)
export async function getDailyAdjusted(symbol: string) {
  const json = await fetchAlpha({ function: 'TIME_SERIES_DAILY_ADJUSTED', symbol, outputsize: 'compact' });
  const series = (json as any)['Time Series (Daily)'] as Record<string, any> | undefined;
  if (!series) return { dates: [], closes: [] };
  const entries = Object.entries(series).sort((a, b) => (a[0] > b[0] ? 1 : -1));
  const dates = entries.map(([d]) => d);
  const closes = entries.map(([, v]) => Number(v['5. adjusted close']));
  return { dates, closes };
}
