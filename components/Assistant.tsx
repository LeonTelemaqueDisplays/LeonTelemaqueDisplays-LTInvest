import React from 'react';

type Message = { role: 'user' | 'assistant'; content: string };

const Assistant: React.FC = () => {
  const [messages, setMessages] = React.useState<Message[]>([
    { role: 'assistant', content: 'Hi! Ask me about your portfolio, risk, or projections.' }
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);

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
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-6) }),
        signal: controller.signal
      });
      clearTimeout(t);
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const json = await res.json();
      setMessages((m) => [...m, { role: 'assistant', content: json.reply }]);
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'assistant', content: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 420 }}>
      <div style={{ fontWeight: 600, marginBottom: 8 }}>AI Assistant</div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0', gap: 8, display: 'flex', flexDirection: 'column' }}>
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}>
            <div style={{
              background: m.role === 'user' ? '#2563eb' : '#f3f4f6',
              color: m.role === 'user' ? '#fff' : '#111827',
              padding: '8px 12px',
              borderRadius: 12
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
  );
};

export default Assistant;
