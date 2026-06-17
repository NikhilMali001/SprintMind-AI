import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword({ email });
      toast.success('Password reset email sent. Check your inbox.');
      setSent(true);
      if (data.resetUrl) {
        console.log('Reset URL:', data.resetUrl);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to send reset email');
    } finally {
      setLoading(false);
    }
  };

  const s = {
    page: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
    box: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: '40px 36px', width: 420, maxWidth: '100%' },
    title: { fontSize: 22, fontWeight: 700, color: 'var(--text)', marginBottom: 4 },
    label: { display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 },
    field: { marginBottom: 18 },
    btn: { width: '100%', padding: '10px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: 'linear-gradient(135deg,var(--purple),#5b4de8)', color: '#fff', border: 'none', cursor: 'pointer', marginTop: 8 },
    footer: { textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text3)' },
  };

  return (
    <div style={s.page}>
      <div style={s.box}>
        <div style={s.title}>Forgot your password?</div>
        <div style={{ marginBottom: 24, color: 'var(--text3)' }}>
          Enter the email associated with your account and we’ll send a reset link.
        </div>
        {sent ? (
          <div style={{ padding: 18, borderRadius: 14, background: 'var(--bg3)', color: 'var(--text)', border: '1px solid var(--border)' }}>
            <strong>Reset link sent.</strong>
            <p style={{ marginTop: 10 }}>Check your inbox for the password reset email.</p>
            <button style={{ ...s.btn, background: 'var(--bg4)', color: 'var(--text)', cursor: 'pointer' }} onClick={() => navigate('/login')}>
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={s.field}>
              <label style={s.label}>Email</label>
              <input type="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <button style={s.btn} disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</button>
          </form>
        )}
        <div style={s.footer}>
          Remembered your password? <Link to="/login" style={{ color: 'var(--purple2)' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
