import type { NextApiHandler } from 'next';
import { getMonthlyAdjusted, toOrderedSeries } from '../../lib/alpha';

const handler: NextApiHandler = async (req, res) => {
  const symbol = (req.query.symbol as string | undefined) || 'SPY';

  try {
    if (process.env.ALPHA_VANTAGE_API_KEY) {
      const ts = await getMonthlyAdjusted(symbol);
      const { months, values } = toOrderedSeries(ts);
      // Compute a simple projected curve: last known price compounded by mean monthly return of last 24 months
      const recent = values.slice(-24);
      if (recent.length >= 2) {
        let returns: number[] = [];
        for (let i = 1; i < recent.length; i++) {
          const r = recent[i] / recent[i - 1] - 1;
          returns.push(r);
        }
        const avgMonthly = returns.reduce((a, b) => a + b, 0) / returns.length;
        const last = values[values.length - 1];
        const projMonths = 12;
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const startIdx = new Date().getMonth();
        const points = Array.from({ length: projMonths }, (_, i) => {
          const val = last * Math.pow(1 + avgMonthly, i + 1);
          const label = monthNames[(startIdx + i + 1) % 12];
          return { month: label, value: Math.round(val) };
        });
        return res.status(200).json({ points });
      }
    }
  } catch (e) {
    // fall through to mock
  }

  // Fallback mock projection if no key or not enough data
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const start = 17000;
  const monthlyRate = 0.07 / 12;
  let value = start;
  const points = months.map((m) => {
    value = value * (1 + monthlyRate);
    return { month: m, value: Math.round(value) };
  });
  return res.status(200).json({ points });
};

export default handler;
