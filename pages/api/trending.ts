import type { NextApiHandler } from 'next';
import { getMonthlyAdjusted, latestAdjustedClose } from '../../lib/alpha';

// Basic mapping for logos via Clearbit (or any icon provider). You can swap later.
const COMPANY_META: Record<string, { name: string; domain: string }> = {
  AAPL: { name: 'Apple', domain: 'apple.com' },
  MSFT: { name: 'Microsoft', domain: 'microsoft.com' },
  NVDA: { name: 'NVIDIA', domain: 'nvidia.com' },
  AMZN: { name: 'Amazon', domain: 'amazon.com' },
  GOOGL: { name: 'Alphabet', domain: 'abc.xyz' },
  SPY: { name: 'SPDR S&P 500', domain: 'spdrs.com' },
  QQQ: { name: 'Invesco QQQ', domain: 'invesco.com' }
};

const TICKERS = Object.keys(COMPANY_META);

const handler: NextApiHandler = async (_req, res) => {
  const hasKey = !!process.env.ALPHA_VANTAGE_API_KEY;
  const items = await Promise.all(
    TICKERS.map(async (symbol) => {
      const meta = COMPANY_META[symbol];
      let price: number | null = null;
      try {
        if (hasKey) {
          const ts = await getMonthlyAdjusted(symbol);
          price = latestAdjustedClose(ts)?.value ?? null;
        }
      } catch (e) {
        // swallow errors; provide fallback
      }
      return {
        symbol,
        name: meta.name,
        logo: `https://logo.clearbit.com/${meta.domain}`,
        price
      };
    })
  );
  res.status(200).json({ items });
};

export default handler;
