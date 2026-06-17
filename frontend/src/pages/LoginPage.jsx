import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const s = {
    page: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
    box: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: '40px 36px', width: 420, maxWidth: '100%' },
    logo: { textAlign: 'center', marginBottom: 28 },
    logoIcon: { width: 48, height: 48, background: 'linear-gradient(135deg,var(--purple),var(--cyan))', borderRadius: 14, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 12 },
    title: { fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 },
    sub: { fontSize: 13, color: 'var(--text3)' },
    label: { display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 },
    field: { marginBottom: 16 },
    btn: { width: '100%', padding: '10px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: 'linear-gradient(135deg,var(--purple),#5b4de8)', color: '#fff', border: 'none', cursor: 'pointer', marginTop: 8, boxShadow: '0 2px 16px rgba(124,110,247,.35)' },
    footer: { textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text3)' },
  };

  return (
    <div style={s.page}>
      <div style={s.box}>
        <div style={s.logo}>
          <div style={s.logoIcon}>⚡</div>
          <div style={s.title}>SprintMind AI</div>
          <div style={s.sub}>Sign in to your workspace</div>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={s.field}>
            <label style={s.label}>Email</label>
            <input type="email" placeholder="you@company.com" value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input type="password" placeholder="••••••••" value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
          </div>
          <button style={s.btn} disabled={loading}>{loading ? 'Signing in...' : '⚡ Sign In'}</button>
        </form>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, fontSize: 13, color: 'var(--text3)' }}>
          <Link to="/forgot-password" style={{ color: 'var(--purple2)' }}>Forgot password?</Link>
          <div>No account? <Link to="/register" style={{ color: 'var(--purple2)' }}>Create one</Link></div>
        </div>
      </div>
    </div>
  );
}
