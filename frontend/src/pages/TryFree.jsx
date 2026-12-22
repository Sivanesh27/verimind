import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import RunCard from '../components/agent/RunCard.jsx';
import Logo from '../components/ui/Logo.jsx';
import ThemeToggle from '../components/ui/ThemeToggle.jsx';
import { EmptyState, ErrorBanner } from '../components/ui/Badges.jsx';
import { api } from '../lib/api.js';
import { SCENARIOS } from './Agent.jsx';

/** Anonymous "Try for free" — no account, no database, nothing saved. */
export default function TryFree() {
  const [runs, setRuns] = useState([]);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('trust');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [runs.length, sending]);

  async function submit(e) {
    e.preventDefault();
    const text = query.trim();
    if (!text || sending) return;
    setQuery('');
    setError(null);
    setSending(true);
    const tempId = `pending-${Date.now()}`;
    setRuns((rs) => [...rs, { id: tempId, query: text, mode, status: 'running', created_at: new Date().toISOString() }]);
    try {
      const { run } = await api('/api/try/ask', { method: 'POST', body: { query: text, mode }, auth: false });
      setRuns((rs) => rs.map((r) => (r.id === tempId ? run : r)));
    } catch (err) {
      setRuns((rs) => rs.filter((r) => r.id !== tempId));
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="landing">
      <header className="landing-nav">
        <Link to="/"><Logo /></Link>
        <div className="row">
          <ThemeToggle />
          <Link className="btn ghost" to="/login">Sign in</Link>
          <Link className="btn primary" to="/register">Get started</Link>
        </div>
      </header>

      <div className="agent-page" style={{ maxWidth: 900, margin: '0 auto', padding: '0 1rem 2rem' }}>
        <div className="page-head">
          <div>
            <h1>Try VeriMind free</h1>
            <p className="muted">No account needed. Up to 10 questions per hour; nothing is saved. Sign up for history, human escalation and the live monitor.</p>
          </div>
          <div className="segmented" role="tablist" aria-label="Agent mode">
            {[{ id: 'trust', label: 'Trust-aware' }, { id: 'baseline', label: 'Baseline' }].map((m) => (
              <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'active' : ''} onClick={() => setMode(m.id)}>{m.label}</button>
            ))}
          </div>
        </div>

        <div className="chips">
          {SCENARIOS.map((s) => (
            <button key={s.label} className="chip" onClick={() => setQuery(s.query)} title={s.query}>{s.label}</button>
          ))}
        </div>

        <div className="conversation">
          {runs.length === 0 ? (
            <EmptyState title="Ask your first question">Pick a scenario above or type your own. Answers take a few seconds while the agent checks itself.</EmptyState>
          ) : (
            runs.map((r) => <RunCard key={r.id} run={r} defaultExpanded={false} />)
          )}
          <div ref={bottomRef} />
        </div>

        <ErrorBanner error={error} />
        <form className="composer" onSubmit={submit}>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
            placeholder="Ask a question…  (Enter to send)"
            rows={2}
            maxLength={1000}
            aria-label="Question"
          />
          <button className="btn primary" disabled={sending || !query.trim()}>{sending ? 'Thinking…' : 'Ask'}</button>
        </form>
      </div>
    </div>
  );
}
