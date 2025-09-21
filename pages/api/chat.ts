import type { NextApiHandler } from 'next';
import OpenAI from 'openai';
import { getMonthlyAdjusted, toOrderedSeries } from '../../lib/alpha';

type Message = { role: 'user' | 'assistant'; content: string };

const handler: NextApiHandler = async (req, res) => {
  const method = (req as any).method as string | undefined;
  if (method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { messages } = req.body as { messages: Message[] };
  const last = messages?.filter(Boolean).slice(-1)[0]?.content || '';

  // If OpenAI key present, generate a response using gpt-4o-mini (fast, cost-effective)
  const key = process.env.OPENAI_API_KEY;
  if (key) {
    try {
      const client = new OpenAI({ apiKey: key, timeout: 8000 });
      const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
        { role: 'system', content: 'You are an investment assistant. Keep answers concise and helpful.' },
        ...messages.map((m) => ({ role: m.role, content: m.content }))
      ].slice(-12) as OpenAI.Chat.ChatCompletionMessageParam[];

      // Timebox the OpenAI call to keep the UI responsive
      const result: any = await Promise.race([
        client.chat.completions.create({ model: 'gpt-4o-mini', messages: chatMessages }),
        new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 8000))
      ]);

      if (result === 'timeout') throw new Error('OpenAI timeout');
      const reply = result?.choices?.[0]?.message?.content || 'Sorry, I had trouble generating a reply.';
      return res.status(200).json({ reply });
    } catch (e: any) {
      // Fall through to heuristic reply
    }
  }

  // Enhanced heuristic with optional ticker analysis via Alpha Vantage if available
  const matchTicker = last.match(/\$?\b([A-Z]{1,5})\b/g)?.map(s => s.replace('$','')) || [];
  const prefer = matchTicker.find(s => /[A-Z]{1,5}/.test(s));

  if (process.env.ALPHA_VANTAGE_API_KEY && prefer) {
    try {
      const ts = await getMonthlyAdjusted(prefer);
      const { months, values } = toOrderedSeries(ts);
      const n = values.length;
      const lastClose = values[n-1];
      const pct = (a:number,b:number)=> ((a/b - 1) * 100);
      const oneM = n>1 ? pct(values[n-1], values[n-2]) : 0;
      const threeM = n>3 ? pct(values[n-1], values[n-4]) : 0;
      const sixM = n>6 ? pct(values[n-1], values[n-7]) : 0;
      const twelveM = n>12 ? pct(values[n-1], values[n-13]) : 0;

      const reply = `${prefer} snapshot\n`+
        `• Last close: $${lastClose.toFixed(2)}\n`+
        `• 1M: ${oneM.toFixed(2)}%  • 3M: ${threeM.toFixed(2)}%\n`+
        `• 6M: ${sixM.toFixed(2)}%  • 12M: ${twelveM.toFixed(2)}%\n`+
        `Tip: Click ${prefer} in Trending to update charts, or ask for projection to see the forward curve.`;
      return res.status(200).json({ reply });
    } catch {}
  }

  // Simple heuristic reply while leaving a path to LLM
  let reply = 'I can help analyze your portfolio, estimate risk, and project returns. Ask me about allocation or performance.';
  if (/risk|volatility|var|drawdown/i.test(last)) {
    reply = 'Based on recent volatility, consider reducing concentration and increasing diversification. Target a max asset weight of 25% and add a bond sleeve (10-20%) to dampen drawdowns.';
  } else if (/projection|forecast|future|next/i.test(last)) {
    reply = 'A simple projection uses expected return 7% and volatility 12%. Your projected value curve is available in the AI-Assisted Projection chart. Want me to run a conservative or aggressive scenario?';
  } else if (/allocation|rebalance|weights/i.test(last)) {
    reply = 'Suggested allocation: 60% equities, 25% bonds, 10% alternatives, 5% cash. Rebalance quarterly or when drift exceeds 5% from target.';
  }

  return res.status(200).json({ reply });
};

export default handler;
