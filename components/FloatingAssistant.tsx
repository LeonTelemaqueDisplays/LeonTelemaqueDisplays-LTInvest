import React from 'react';

type Message = { role: 'user' | 'assistant'; content: string };

export default function FloatingAssistant() {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<Message[]>([
    { role: 'assistant', content: 'Hi! I can help with your portfolio anywhere you go.' }
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [pos, setPos] = React.useState<{ right: number; bottom: number }>(() => {
    try {
      const raw = localStorage.getItem('assistantPos');
      if (raw) return JSON.parse(raw);
    } catch {}
    return { right: 24, bottom: 24 };
  });

  React.useEffect(() => {
    try { localStorage.setItem('assistantPos', JSON.stringify(pos)); } catch {}
  }, [pos]);

  const send = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    const next = [...messages, { role: 'user', content: text } as Message];
    setMessages(next);
    setLoading(true);
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 10000);
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-6) }), signal: controller.signal
      });
      clearTimeout(t);
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const json = await res.json();
      setMessages((m) => [...m, { role: 'assistant', content: json.reply }]);
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally { setLoading(false); }
  };

  // simple drag for the bubble
  const dragRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    const el = dragRef.current; if (!el) return;
    let dragging = false; let startX = 0; let startY = 0; let startRight = 0; let startBottom = 0;
    const onDown = (e: MouseEvent) => { dragging = true; startX = e.clientX; startY = e.clientY; startRight = pos.right; startBottom = pos.bottom; e.preventDefault(); };
    const onMove = (e: MouseEvent) => { if (!dragging) return; const dx = e.clientX - startX; const dy = e.clientY - startY; setPos({ right: Math.max(8, startRight - dx), bottom: Math.max(8, startBottom - dy) }); };
    const onUp = () => { dragging = false; };
    el.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { el.removeEventListener('mousedown', onDown); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [pos]);

  return (
    <>
      {/* Floating bubble (blimp style) */}
      <div ref={dragRef} onClick={() => setOpen((o) => !o)} style={{
        position: 'fixed', right: pos.right, bottom: pos.bottom, zIndex: 1000,
        width: 64, height: 64, borderRadius: 999, cursor: 'grab',
        background: 'linear-gradient(135deg, #0b0f1a, #1f2937)',
        border: '1px solid rgba(245,158,11,0.35)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(245,158,11,0.25), 0 0 24px rgba(245,158,11,0.15)'
      }}>
        <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: '#f59e0b', fontWeight: 700 }}>
          AI
        </div>
        {/* Tail */}
        <div style={{ position: 'absolute', right: -10, top: '50%', width: 20, height: 12, background: '#1f2937', border: '1px solid rgba(245,158,11,0.35)', transform: 'translateY(-50%) skewY(-12deg)', borderLeft: 'none', borderRadius: '0 6px 6px 0', boxShadow: '0 0 12px rgba(245,158,11,0.15)' }} />
      </div>

      {/* Panel */}
      {open && (
        <div style={{ position: 'fixed', right: pos.right + 80, bottom: pos.bottom, zIndex: 1000, width: 340 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 420 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontWeight: 600 }}>AI Assistant</div>
              <button onClick={() => setOpen(false)} className="btn" style={{ padding: '4px 8px' }}>Close</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0', gap: 8, display: 'flex', flexDirection: 'column' }}>
              {messages.map((m, i) => (
                <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
                  <div style={{
                    background: m.role === 'user' ? '#2563eb' : '#f3f4f6',
                    color: m.role === 'user' ? '#fff' : '#111827', padding: '8px 12px', borderRadius: 12
                  }}>
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={send} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your portfolio…"
                style={{ flex: 1, border: '1px solid rgba(255,255,255,0.08)', background: 'var(--panel-2)', color: 'var(--text)', borderRadius: 8, padding: '8px 10px' }}
              />
              <button type="submit" disabled={loading} style={{ padding: '8px 12px', borderRadius: 8, background: 'var(--accent)', color: '#fff' }}>
                {loading ? 'Sending…' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
