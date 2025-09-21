import type { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '../../lib/prisma';
import fs from 'fs';
import path from 'path';

type Tx = { id: string; type: 'deposit' | 'withdrawal'; amount: number; note?: string; date: string };

// Fallback ephemeral JSON storage (useful on serverless like Vercel)
const TMP_FILE = path.join('/tmp', 'transactions.json');
function ensureTmpFile() {
  try {
    if (!fs.existsSync('/tmp')) return;
    if (!fs.existsSync(TMP_FILE)) fs.writeFileSync(TMP_FILE, JSON.stringify({ transactions: [] }, null, 2));
  } catch {}
}
function readTmp(): Tx[] {
  try {
    ensureTmpFile();
    const raw = fs.readFileSync(TMP_FILE, 'utf-8');
    const j = JSON.parse(raw || '{}');
    return Array.isArray(j.transactions) ? j.transactions : [];
  } catch { return []; }
}
function writeTmp(list: Tx[]) {
  try { ensureTmpFile(); fs.writeFileSync(TMP_FILE, JSON.stringify({ transactions: list }, null, 2)); } catch {}
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    try {
      const data = await prisma.transaction.findMany({ orderBy: { date: 'asc' } });
      const mapped: Tx[] = data.map((t: any) => ({ id: t.id, type: t.type as any, amount: t.amount, note: t.note ?? undefined, date: t.date.toISOString() }));
      return res.status(200).json({ transactions: mapped });
    } catch {
      // Fallback
      const data = readTmp();
      return res.status(200).json({ transactions: data });
    }
  }
  if (req.method === 'POST') {
    try {
      const { type, amount, note, date } = req.body || {};
      if (!['deposit', 'withdrawal'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
      const n = Number(amount);
      if (!isFinite(n) || n <= 0) return res.status(400).json({ error: 'Invalid amount' });
      const txDate = date ? new Date(date) : new Date();
      if (isNaN(txDate.getTime())) return res.status(400).json({ error: 'Invalid date' });
      try {
        const created = await prisma.transaction.create({ data: { type, amount: n, note: note || null, date: txDate } });
        const tx: Tx = { id: created.id, type: created.type as any, amount: created.amount, note: created.note ?? undefined, date: created.date.toISOString() };
        return res.status(201).json({ ok: true, tx });
      } catch {
        // Fallback to /tmp JSON
        const list = readTmp();
        const tx: Tx = { id: `${Date.now()}`, type, amount: n, note, date: txDate.toISOString() };
        list.push(tx);
        writeTmp(list);
        return res.status(201).json({ ok: true, tx });
      }
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'Failed to save' });
    }
  }
  if (req.method === 'PUT') {
    try {
      const { id, type, amount, note, date } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Missing id' });
      if (type && !['deposit', 'withdrawal'].includes(type)) return res.status(400).json({ error: 'Invalid type' });
      const patch: any = {};
      if (type) patch.type = type;
      if (amount !== undefined) {
        const n = Number(amount);
        if (!isFinite(n) || n <= 0) return res.status(400).json({ error: 'Invalid amount' });
        patch.amount = n;
      }
      if (note !== undefined) patch.note = note || null;
      if (date !== undefined) {
        const d = new Date(date);
        if (isNaN(d.getTime())) return res.status(400).json({ error: 'Invalid date' });
        patch.date = d;
      }
      try {
        const updated = await prisma.transaction.update({ where: { id }, data: patch });
        const tx: Tx = { id: updated.id, type: updated.type as any, amount: updated.amount, note: updated.note ?? undefined, date: updated.date.toISOString() };
        return res.status(200).json({ ok: true, tx });
      } catch {
        const list = readTmp();
        const idx = list.findIndex((t) => t.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Not found' });
        const updated: Tx = { ...list[idx] } as Tx;
        if (patch.type) updated.type = patch.type;
        if (patch.amount !== undefined) updated.amount = patch.amount;
        if (patch.note !== undefined) updated.note = patch.note ?? undefined;
        if (patch.date) updated.date = (patch.date as Date).toISOString();
        list[idx] = updated;
        writeTmp(list);
        return res.status(200).json({ ok: true, tx: updated });
      }
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'Failed to update' });
    }
  }
  if (req.method === 'DELETE') {
    try {
      const id = (req.query.id as string) || req.body?.id;
      if (!id) return res.status(400).json({ error: 'Missing id' });
      try {
        const removed = await prisma.transaction.delete({ where: { id } });
        const tx: Tx = { id: removed.id, type: removed.type as any, amount: removed.amount, note: removed.note ?? undefined, date: removed.date.toISOString() };
        return res.status(200).json({ ok: true, removed: tx });
      } catch {
        const list = readTmp();
        const idx = list.findIndex((t) => t.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Not found' });
        const removed = list.splice(idx, 1)[0];
        writeTmp(list);
        return res.status(200).json({ ok: true, removed });
      }
    } catch (e: any) {
      return res.status(500).json({ error: e?.message || 'Failed to delete' });
    }
  }
  return res.status(405).json({ error: 'Method not allowed' });
}
