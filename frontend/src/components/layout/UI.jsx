import React from 'react';

/* ── CARD ─────────────────────────────────────────────────────────────────── */
export const Card = ({ children, style, className = '' }) => (
  <div className={className} style={{
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: 18, ...style
  }}>{children}</div>
);

/* ── BUTTON ───────────────────────────────────────────────────────────────── */
export const Btn = ({ children, variant = 'ghost', onClick, style, disabled, type = 'button' }) => {
  const variants = {
    ghost: { background: 'transparent', border: '1px solid var(--border)', color: 'var(--text2)' },
    primary: { background: 'linear-gradient(135deg,var(--purple),#5b4de8)', border: 'none', color: '#fff', boxShadow: '0 2px 12px rgba(124,110,247,.3)' },
    ai: { background: 'linear-gradient(135deg,rgba(124,110,247,.15),rgba(34,211,238,.08))', border: '1px solid rgba(124,110,247,.3)', color: 'var(--purple2)' },
    danger: { background: 'rgba(239,68,68,.12)', border: '1px solid rgba(239,68,68,.25)', color: 'var(--red2)' },
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 500,
      cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
      fontFamily: 'inherit', transition: 'all .15s',
      ...variants[variant], ...style
    }}>{children}</button>
  );
};

/* ── TAG / BADGE ──────────────────────────────────────────────────────────── */
export const Tag = ({ children, color = 'purple' }) => {
  const colors = {
    purple: { bg: 'rgba(124,110,247,.15)', text: 'var(--purple2)', border: 'rgba(124,110,247,.2)' },
    green:  { bg: 'rgba(34,197,94,.1)',    text: 'var(--green2)',  border: 'rgba(34,197,94,.2)'  },
    amber:  { bg: 'rgba(245,158,11,.1)',   text: 'var(--amber2)', border: 'rgba(245,158,11,.2)' },
    red:    { bg: 'rgba(239,68,68,.1)',    text: 'var(--red2)',   border: 'rgba(239,68,68,.2)'  },
    cyan:   { bg: 'rgba(34,211,238,.1)',   text: 'var(--cyan2)',  border: 'rgba(34,211,238,.2)' },
  };
  const c = colors[color] || colors.purple;
  return (
    <span style={{
      fontSize: 10, padding: '2px 7px', borderRadius: 20, fontWeight: 500,
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
    }}>{children}</span>
  );
};

/* ── AI PANEL ─────────────────────────────────────────────────────────────── */
export const AiPanel = ({ children, title = 'AI Insights', subtitle }) => (
  <div style={{
    background: 'linear-gradient(135deg,rgba(124,110,247,.08),rgba(34,211,238,.04))',
    border: '1px solid rgba(124,110,247,.2)', borderRadius: 'var(--radius-lg)',
    padding: 18, marginBottom: 20, position: 'relative', overflow: 'hidden',
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      <span style={{
        background: 'linear-gradient(135deg,var(--purple),var(--cyan))',
        padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, color: '#fff',
        display: 'inline-flex', alignItems: 'center', gap: 5,
      }}>
        <i className="ti ti-sparkles" style={{ fontSize: 12 }} /> {title}
      </span>
      {subtitle && <span style={{ fontSize: 12, color: 'var(--text3)' }}>{subtitle}</span>}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 10 }}>
      {children}
    </div>
  </div>
);

/* ── AI INSIGHT CARD ─────────────────────────────────────────────────────── */
export const AiInsight = ({ icon, children, onClick }) => (
  <div onClick={onClick} style={{
    background: 'rgba(255,255,255,.03)', border: '1px solid rgba(124,110,247,.15)',
    borderRadius: 'var(--radius)', padding: 12, cursor: onClick ? 'pointer' : 'default',
    transition: 'all .2s',
  }}
    onMouseEnter={e => { if (onClick) { e.currentTarget.style.background = 'rgba(124,110,247,.08)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}}
    onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,.03)'; e.currentTarget.style.transform = ''; }}
  >
    <div style={{ fontSize: 18, marginBottom: 6, color: 'var(--purple2)' }}>{icon}</div>
    <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5 }}>{children}</div>
  </div>
);

/* ── KPI CARD ─────────────────────────────────────────────────────────────── */
export const KpiCard = ({ icon, value, label, delta, deltaUp, pct, color = 'var(--purple)', onClick }) => (
  <div onClick={onClick} style={{
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)', padding: 16, cursor: onClick ? 'pointer' : 'default',
    position: 'relative', overflow: 'hidden', transition: 'all .2s',
  }}
    onMouseEnter={e => { if (onClick) e.currentTarget.style.transform = 'translateY(-1px)'; }}
    onMouseLeave={e => { e.currentTarget.style.transform = ''; }}
  >
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color }} />
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <div style={{ width: 34, height: 34, borderRadius: 8, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, color }}>
        {icon}
      </div>
      {delta && (
        <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 10, fontWeight: 500,
          background: deltaUp ? 'rgba(34,197,94,.12)' : 'rgba(239,68,68,.12)',
          color: deltaUp ? 'var(--green2)' : 'var(--red2)',
        }}>{delta}</span>
      )}
    </div>
    <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.5px' }}>{value}</div>
    <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>{label}</div>
    {pct !== undefined && (
      <div style={{ height: 3, background: 'var(--bg4)', borderRadius: 2, marginTop: 10, overflow: 'hidden' }}>
        <div style={{ height: '100%', borderRadius: 2, background: color, width: `${pct}%`, transition: 'width 1s' }} />
      </div>
    )}
  </div>
);

/* ── SECTION HEADER ───────────────────────────────────────────────────────── */
export const SectionHeader = ({ title, icon, children }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
    <div style={{ fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)' }}>
      {icon && <i className={`ti ti-${icon}`} style={{ color: 'var(--purple2)' }} />} {title}
    </div>
    <div style={{ display: 'flex', gap: 8 }}>{children}</div>
  </div>
);

/* ── LOADING SPINNER ──────────────────────────────────────────────────────── */
export const Spinner = ({ size = 24 }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
    <div style={{
      width: size, height: size, border: `2px solid var(--border2)`,
      borderTopColor: 'var(--purple)', borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    }} />
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

/* ── EMPTY STATE ─────────────────────────────────────────────────────────── */
export const Empty = ({ icon = '📭', message = 'Nothing here yet' }) => (
  <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text3)' }}>
    <div style={{ fontSize: 36, marginBottom: 10 }}>{icon}</div>
    <div style={{ fontSize: 13 }}>{message}</div>
  </div>
);

/* ── MODAL ────────────────────────────────────────────────────────────────── */
export const Modal = ({ open, onClose, title, children, width = 520 }) => {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)',
      backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center',
      justifyContent: 'center', zIndex: 1000,
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        background: 'var(--bg2)', border: '1px solid var(--border2)',
        borderRadius: 20, padding: 28, width, maxWidth: '95vw',
        maxHeight: '85vh', overflowY: 'auto',
        animation: 'fadeIn .2s ease',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{title}</div>
          <button onClick={onClose} style={{
            background: 'var(--bg3)', border: '1px solid var(--border)',
            borderRadius: 8, width: 32, height: 32, display: 'flex',
            alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text2)',
          }}><i className="ti ti-x" /></button>
        </div>
        {children}
      </div>
    </div>
  );
};
