import React, { useState, useRef, useCallback, useEffect } from 'react';

function formatShortcutKeys(shortcut) {
  return shortcut.split('+').map(part => ({
    CommandOrControl: '⌘', Command: '⌘', Control: '⌃',
    Alt: '⌥', Shift: '⇧', Space: 'Space',
  }[part] || part));
}

function keyEventToAccelerator(e) {
  const modifiers = [];
  if (e.metaKey || e.ctrlKey) modifiers.push('CommandOrControl');
  if (e.altKey) modifiers.push('Alt');
  if (e.shiftKey) modifiers.push('Shift');
  if (['Meta', 'Control', 'Alt', 'Shift'].includes(e.key)) return null;
  if (modifiers.length === 0) return null;
  const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [...modifiers, key].join('+');
}

export default function MainView({ onLogout }) {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [shortcut, setShortcut] = useState('CommandOrControl+Shift+Space');
  const [recording, setRecording] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    window.api.getShortcut().then(setShortcut);
    window.api.onFocusInput(() => textareaRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!recording) return;
    const handler = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const accelerator = keyEventToAccelerator(e);
      if (!accelerator) return;
      setRecording(false);
      window.api.setShortcut(accelerator).then((ok) => {
        if (ok) setShortcut(accelerator);
      });
    };
    window.addEventListener('keydown', handler, true);
    return () => window.removeEventListener('keydown', handler, true);
  }, [recording]);

  const handleCorrect = useCallback(async () => {
    const text = inputText.trim();
    if (!text || loading) return;

    setLoading(true);
    setError(null);
    setOutputText('');

    try {
      const result = await window.api.correctText(text);
      setOutputText(result);
    } catch (err) {
      setError(err.message || 'Failed to correct text. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [inputText, loading]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleCorrect();
      }
    },
    [handleCorrect]
  );

  const handleCopy = useCallback(() => {
    if (!outputText) return;
    navigator.clipboard.writeText(outputText).then(() => {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setInputText('');
        setOutputText('');
        textareaRef.current?.focus();
      }, 1000);
    });
  }, [outputText]);

  async function handleLogout() {
    await window.api.logout();
    onLogout();
  }

  const canCorrect = inputText.trim().length > 0 && !loading;
  const canCopy = outputText.length > 0 && !loading;

  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'c' && canCopy) {
        const selection = window.getSelection()?.toString();
        if (!selection) {
          e.preventDefault();
          handleCopy();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [canCopy, handleCopy]);

  return (
    <div style={styles.root}>
      <style>{globalCSS}</style>

      {/* Top bar */}
      <div style={styles.topBar}>
        <span style={styles.appName}>Grammar Corrector</span>
        <button className="icon-btn" style={styles.iconBtn} onClick={handleLogout} title="Sign out">
          <LogoutIcon />
        </button>
      </div>

      {/* Panels */}
      <div style={styles.panels}>
        <div style={styles.panel}>
          <div style={styles.panelLabel}>Original</div>
          <textarea
            ref={textareaRef}
            style={styles.textarea}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste your text… (↵ to correct)"
            disabled={loading}
            autoFocus
          />
        </div>

        <div style={styles.divider} />

        <div style={styles.panel}>
          <div style={styles.panelLabel}>Corrected</div>
          <div style={styles.outputArea}>
            {loading ? (
              <div style={styles.spinnerWrap}><Spinner /></div>
            ) : error ? (
              <div style={styles.errorText}>{error}</div>
            ) : outputText ? (
              <div style={styles.outputText}>{outputText}</div>
            ) : (
              <div style={styles.placeholder}>Corrected text will appear here</div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={styles.bottomBar}>
        <button
          className="shortcut-btn"
          style={{ ...styles.shortcutBtn, ...(recording ? styles.shortcutBtnActive : {}) }}
          onClick={() => setRecording((r) => !r)}
          title="Click to change shortcut"
        >
          {recording ? (
            <span style={styles.recordingText}>Press shortcut…</span>
          ) : (
            <span style={styles.kbdWrap}>
              {formatShortcutKeys(shortcut).map((k, i) => (
                <kbd key={i} style={styles.kbd}>{k}</kbd>
              ))}
            </span>
          )}
        </button>

        <div style={styles.actions}>
          <button
            className="btn-primary"
            style={{ ...styles.btnPrimary, opacity: canCorrect ? 1 : 0.35 }}
            onClick={handleCorrect}
            disabled={!canCorrect}
          >
            Correct
          </button>
          <button
            className="btn-secondary"
            style={{ ...styles.btnSecondary, opacity: canCopy ? 1 : 0.35 }}
            onClick={handleCopy}
            disabled={!canCopy}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" style={{ animation: 'spin 0.75s linear infinite' }}>
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5"
        strokeDasharray="34" strokeDashoffset="12" fill="none" strokeLinecap="round" />
    </svg>
  );
}



function LogoutIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
      <path d="M5.5 2H3a1 1 0 00-1 1v9a1 1 0 001 1h2.5M9.5 10.5l3-3-3-3M12.5 7.5H5.5"
        stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const globalCSS = `
  *, *::before, *::after { box-sizing: border-box; }

  @media (prefers-color-scheme: dark) {
    :root {
      --bg: rgba(26, 26, 28, 0.78);
      --border: rgba(255,255,255,0.11);
      --text: rgba(255,255,255,0.88);
      --text-secondary: rgba(255,255,255,0.42);
      --text-muted: rgba(255,255,255,0.26);
      --separator: rgba(255,255,255,0.08);
      --accent: #0A84FF;
      --btn-secondary-bg: rgba(255,255,255,0.09);
      --btn-secondary-hover: rgba(255,255,255,0.14);
      --kbd-bg: rgba(255,255,255,0.1);
      --kbd-border: rgba(255,255,255,0.16);
    }
  }
  @media (prefers-color-scheme: light) {
    :root {
      --bg: rgba(248, 248, 250, 0.78);
      --border: rgba(0,0,0,0.1);
      --text: rgba(0,0,0,0.85);
      --text-secondary: rgba(0,0,0,0.42);
      --text-muted: rgba(0,0,0,0.28);
      --separator: rgba(0,0,0,0.07);
      --accent: #007AFF;
      --btn-secondary-bg: rgba(0,0,0,0.06);
      --btn-secondary-hover: rgba(0,0,0,0.1);
      --kbd-bg: rgba(0,0,0,0.06);
      --kbd-border: rgba(0,0,0,0.13);
      --tooltip-bg: rgba(50,50,52,0.93);
      --tooltip-text: rgba(255,255,255,0.9);
    }
  }

  body { margin: 0; -webkit-font-smoothing: antialiased; }

  textarea::placeholder { color: var(--text-muted); }
  textarea:focus { outline: none; }
  textarea { caret-color: var(--accent); }

  .icon-btn:hover { opacity: 1 !important; }
  .icon-btn:active { opacity: 0.6 !important; }

  .btn-primary:hover:not(:disabled) { filter: brightness(1.12); }
  .btn-primary:active:not(:disabled) { transform: scale(0.97); filter: brightness(0.96); }

  .btn-secondary:hover:not(:disabled) { background: var(--btn-secondary-hover) !important; }
  .btn-secondary:active:not(:disabled) { transform: scale(0.97); }

  .shortcut-btn:hover { opacity: 1 !important; }

  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  button { cursor: pointer; }
  button:disabled { cursor: default; }

  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(3px); } to { opacity: 1; transform: none; } }
`;

const SF = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif";

const styles = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    width: '100vw',
    height: '100vh',
    color: 'var(--text)',
    background: 'var(--bg)',
    borderRadius: '12px',
    overflow: 'hidden',
    border: '1px solid var(--border)',
    fontFamily: SF,
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 10px 8px 14px',
    borderBottom: '0.5px solid var(--separator)',
    WebkitAppRegion: 'drag',
    flexShrink: 0,
  },
  appName: {
    fontSize: '12px',
    fontWeight: '500',
    letterSpacing: '-0.01em',
    color: 'var(--text-secondary)',
    userSelect: 'none',
  },
  iconBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-secondary)',
    opacity: 0.6,
    padding: '5px',
    borderRadius: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    WebkitAppRegion: 'no-drag',
    transition: 'opacity 0.12s',
  },
  panels: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden',
    minHeight: 0,
  },
  panel: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    padding: '10px 14px 10px',
    gap: '6px',
  },
  panelLabel: {
    fontSize: '10px',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.07em',
    color: 'var(--text-muted)',
    flexShrink: 0,
    userSelect: 'none',
  },
  textarea: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    resize: 'none',
    border: 'none',
    background: 'transparent',
    color: 'var(--text)',
    fontFamily: SF,
    fontSize: '13.5px',
    lineHeight: '1.65',
    padding: '0',
    overflowY: 'auto',
  },
  outputArea: {
    flex: 1,
    overflowY: 'auto',
    position: 'relative',
  },
  outputText: {
    margin: 0,
    fontSize: '13.5px',
    lineHeight: '1.65',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    color: 'var(--text)',
    animation: 'fadeIn 0.18s ease',
  },
  placeholder: {
    margin: 0,
    fontSize: '13.5px',
    color: 'var(--text-muted)',
    fontStyle: 'italic',
  },
  spinnerWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: 'var(--text-secondary)',
  },
  errorText: {
    margin: 0,
    fontSize: '13px',
    color: '#FF3B30',
    lineHeight: '1.5',
  },
  divider: {
    width: '0.5px',
    background: 'var(--separator)',
    flexShrink: 0,
    margin: '8px 0',
  },
  bottomBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '7px 10px 7px 12px',
    borderTop: '0.5px solid var(--separator)',
    flexShrink: 0,
  },
  shortcutBtn: {
    background: 'none',
    border: 'none',
    padding: '4px 2px',
    borderRadius: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    opacity: 0.55,
    transition: 'opacity 0.12s',
    WebkitAppRegion: 'no-drag',
  },
  shortcutBtnActive: {
    opacity: 1,
  },
  kbdWrap: {
    display: 'flex',
    gap: '2px',
    alignItems: 'center',
  },
  kbd: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1px 5px',
    borderRadius: '4px',
    background: 'var(--kbd-bg)',
    border: '0.5px solid var(--kbd-border)',
    fontSize: '11px',
    fontFamily: SF,
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    minWidth: '18px',
  },
  recordingText: {
    fontSize: '11.5px',
    color: 'var(--accent)',
    fontFamily: SF,
  },
  actions: {
    display: 'flex',
    gap: '6px',
  },
  btnPrimary: {
    padding: '5px 15px',
    borderRadius: '20px',
    background: 'var(--accent)',
    color: '#fff',
    border: 'none',
    fontSize: '13px',
    fontWeight: '500',
    fontFamily: SF,
    letterSpacing: '-0.01em',
    transition: 'opacity 0.12s, filter 0.12s, transform 0.08s',
  },
  btnSecondary: {
    padding: '5px 15px',
    borderRadius: '20px',
    background: 'var(--btn-secondary-bg)',
    color: 'var(--text)',
    border: 'none',
    fontSize: '13px',
    fontWeight: '500',
    fontFamily: SF,
    letterSpacing: '-0.01em',
    transition: 'opacity 0.12s, background 0.12s, transform 0.08s',
  },
};
