import type { NextApiRequest, NextApiResponse } from 'next';
import { getOverview, getGlobalQuote, getDailyAdjusted } from '../../lib/alpha';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const symbol = (req.query.symbol as string | undefined)?.toUpperCase();
  if (!symbol) return res.status(400).json({ error: 'Missing symbol' });
  try {
    const [overview, quote, daily] = await Promise.all([
      getOverview(symbol).catch(() => null),
      getGlobalQuote(symbol).catch(() => null),
      getDailyAdjusted(symbol).catch(() => ({ dates: [], closes: [] })),
    ]);
    res.status(200).json({ overview, quote, daily });
  } catch (e: any) {
    res.status(200).json({ overview: null, quote: null, daily: { dates: [], closes: [] }, error: e?.message || 'Fetch failed' });
  }
}
