import type { NextApiHandler } from 'next';

const handler: NextApiHandler = (_req, res) => {
  const hasAlpha = !!process.env.ALPHA_VANTAGE_API_KEY;
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  res.status(200).json({ hasAlpha, hasOpenAI });
};

export default handler;
