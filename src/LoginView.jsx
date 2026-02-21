import React, { useState } from 'react';

export default function LoginView({ onSaved }) {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSave() {
    const trimmed = key.trim();
    if (!trimmed.startsWith('sk-')) {
      setError('Key must start with sk-');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await window.api.saveApiKey(trimmed);
      onSaved();
    } catch (err) {
      setError(err.message || 'Failed to save key.');
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') handleSave();
  }

  return (
    <div style={s.container}>
      <div style={s.card}>
        <div style={s.icon}>
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="8" fill="currentColor" opacity="0.1" />
            <path d="M18 8c-5.52 0-10 4.48-10 10s4.48 10 10 10 10-4.48 10-10S23.52 8 18 8zm-1 14v-6h2v6h-2zm0-8v-2h2v2h-2z"
              fill="currentColor" opacity="0.7" />
          </svg>
        </div>
        <h1 style={s.title}>Grammar Corrector</h1>
        <p style={s.subtitle}>
          Paste your OpenAI API key to get started.{' '}
          <a
            style={s.link}
            href="https://platform.openai.com/api-keys"
            onClick={(e) => { e.preventDefault(); window.api.openExternal('https://platform.openai.com/api-keys'); }}
          >
            Generate one here ↗
          </a>
        </p>

        <input
          style={s.input}
          type="password"
          placeholder="sk-..."
          value={key}
          onChange={(e) => { setKey(e.target.value); setError(null); }}
          onKeyDown={handleKeyDown}
          autoFocus
          disabled={loading}
        />

        {error && <p style={s.error}>{error}</p>}

        <button
          style={{ ...s.button, opacity: key.trim() && !loading ? 1 : 0.45 }}
          onClick={handleSave}
          disabled={!key.trim() || loading}
        >
          {loading ? 'Saving…' : 'Save & Continue'}
        </button>
      </div>

      <style>{`
        @media (prefers-color-scheme: dark) {
          :root { --bg: #1e1e1e; --text: #f0f0f0; --surface: rgba(255,255,255,0.05); --border: rgba(255,255,255,0.1); }
        }
        @media (prefers-color-scheme: light) {
          :root { --bg: #f5f5f5; --text: #1a1a1a; --surface: rgba(0,0,0,0.04); --border: rgba(0,0,0,0.12); }
        }
        input::placeholder { opacity: 0.4; }
        input:focus { outline: 2px solid #10a37f; outline-offset: -1px; }
      `}</style>
    </div>
  );
}

const s = {
  container: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    width: '100vw', height: '100vh',
    background: 'var(--bg, #f5f5f5)', color: 'var(--text, #1a1a1a)',
  },
  card: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px',
    padding: '36px 40px',
    background: 'var(--surface, rgba(0,0,0,0.04))',
    border: '1px solid var(--border, rgba(0,0,0,0.1))',
    borderRadius: '12px', maxWidth: '340px', width: '100%',
    backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
  },
  icon: { color: 'currentColor' },
  title: { fontSize: '17px', fontWeight: '600', letterSpacing: '-0.3px' },
  subtitle: { fontSize: '13px', opacity: 0.6, textAlign: 'center', lineHeight: 1.5 },
  link: { fontSize: '12px', color: 'var(--accent, #007AFF)', textDecoration: 'none', opacity: 0.85 },
  input: {
    width: '100%', padding: '9px 12px',
    borderRadius: '7px',
    border: '1px solid var(--border, rgba(0,0,0,0.12))',
    background: 'var(--surface, rgba(0,0,0,0.04))',
    color: 'inherit', fontFamily: 'inherit', fontSize: '13px',
    letterSpacing: '0.05em',
  },
  button: {
    width: '100%', padding: '9px 0',
    borderRadius: '7px', border: 'none',
    background: '#10a37f', color: '#fff',
    fontSize: '14px', fontWeight: '500', fontFamily: 'inherit',
    cursor: 'pointer', transition: 'opacity 0.15s',
  },
  error: { fontSize: '12px', color: '#e53e3e', margin: 0 },
};
