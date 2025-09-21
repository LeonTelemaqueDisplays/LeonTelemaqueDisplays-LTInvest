import type { NextApiHandler } from 'next';
import { getMonthlyAdjusted, toOrderedSeries } from '../../lib/alpha';

const handler: NextApiHandler = async (req, res) => {
  const symbol = (req.query.symbol as string | undefined) || 'SPY';

  try {
    if (process.env.ALPHA_VANTAGE_API_KEY) {
      const ts = await getMonthlyAdjusted(symbol);
      const { months, values } = toOrderedSeries(ts);
      const len = values.length;
      const recentMonths = months.slice(Math.max(0, len - 24));
      const recentValues = values.slice(Math.max(0, len - 24));
      const returns: number[] = [];
      for (let i = 1; i < recentValues.length; i++) {
        returns.push((recentValues[i] / recentValues[i - 1] - 1) * 100);
      }
      return res.status(200).json({
        symbol,
        months: recentMonths,
        closes: recentValues,
        returns
      });
    }
  } catch (e) {
    // Continue to fallback below
  }

  // Fallback synthetic data for 12 months if API not available
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const closes: number[] = [];
  let v = 100;
  for (let i = 0; i < 12; i++) {
    v = v * (1 + (Math.sin(i / 3) * 0.02 + 0.01));
    closes.push(Number(v.toFixed(2)));
  }
  const returns = closes.slice(1).map((c, i) => ((c / closes[i] - 1) * 100));

  return res.status(200).json({
    symbol,
    months: labels,
    closes,
    returns
  });
};

export default handler;
