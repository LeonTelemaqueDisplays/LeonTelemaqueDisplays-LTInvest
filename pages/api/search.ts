import type { NextApiRequest, NextApiResponse } from 'next';
import { searchSymbols } from '../../lib/alpha';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const q = (req.query.q as string | undefined)?.trim();
  if (!q) return res.status(400).json({ error: 'Missing q' });
  try {
    const results = await searchSymbols(q);
    res.status(200).json({ results });
  } catch (e: any) {
    // Fallback: simple local list filter when API key missing or rate-limited
    const local: Array<{ symbol: string; name: string; region?: string; currency?: string }> = [
      { symbol: 'AAPL', name: 'Apple Inc', region: 'United States', currency: 'USD' },
      { symbol: 'MSFT', name: 'Microsoft Corporation', region: 'United States', currency: 'USD' },
      { symbol: 'GOOGL', name: 'Alphabet Inc Class A', region: 'United States', currency: 'USD' },
      { symbol: 'AMZN', name: 'Amazon.com, Inc.', region: 'United States', currency: 'USD' },
      { symbol: 'TSLA', name: 'Tesla, Inc.', region: 'United States', currency: 'USD' },
      { symbol: 'NVDA', name: 'NVIDIA Corporation', region: 'United States', currency: 'USD' },
      { symbol: 'META', name: 'Meta Platforms, Inc.', region: 'United States', currency: 'USD' },
      { symbol: 'NFLX', name: 'Netflix, Inc.', region: 'United States', currency: 'USD' },
      { symbol: 'AMD', name: 'Advanced Micro Devices, Inc.', region: 'United States', currency: 'USD' },
      { symbol: 'INTC', name: 'Intel Corporation', region: 'United States', currency: 'USD' },
      { symbol: 'BRK.B', name: 'Berkshire Hathaway Inc. Class B', region: 'United States', currency: 'USD' },
      { symbol: 'JPM', name: 'JPMorgan Chase & Co.', region: 'United States', currency: 'USD' },
      { symbol: 'V', name: 'Visa Inc. Class A', region: 'United States', currency: 'USD' },
      { symbol: 'MA', name: 'Mastercard Incorporated Class A', region: 'United States', currency: 'USD' },
      { symbol: 'GOOG', name: 'Alphabet Inc Class C', region: 'United States', currency: 'USD' },
      { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', region: 'United States', currency: 'USD' },
      { symbol: 'QQQ', name: 'Invesco QQQ Trust', region: 'United States', currency: 'USD' }
    ];
    const qq = q.toLowerCase();
    const filtered = local.filter((x) => x.symbol.toLowerCase().includes(qq) || x.name.toLowerCase().includes(qq)).slice(0, 10);
    res.status(200).json({ results: filtered, error: e?.message || 'Search failed (using fallback)' });
  }
}
