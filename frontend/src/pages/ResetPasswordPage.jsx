import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (!token) {
      toast.error('Missing reset token');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authAPI.resetPassword({ token, newPassword });
      localStorage.setItem('token', data.token);
      const me = await authAPI.me();
      setUser(me.data.user);
      toast.success('Password reset successfully');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reset password');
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

  if (!token) {
    return (
      <div style={s.page}>
        <div style={s.box}>
          <div style={s.title}>Reset link invalid</div>
          <div style={{ marginTop: 12, color: 'var(--text3)' }}>
            The password reset link is missing or expired.
          </div>
          <div style={s.footer}>
            <Link to="/forgot-password" style={{ color: 'var(--purple2)' }}>Request a new reset link</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.box}>
        <div style={s.title}>Create a new password</div>
        <div style={{ marginBottom: 24, color: 'var(--text3)' }}>
          Enter a strong password and you’ll be signed back in automatically.
        </div>
        <form onSubmit={handleSubmit}>
          <div style={s.field}>
            <label style={s.label}>New password</label>
            <input type="password" placeholder="••••••••" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
          </div>
          <div style={s.field}>
            <label style={s.label}>Confirm password</label>
            <input type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required minLength={6} />
          </div>
          <button style={s.btn} disabled={loading}>{loading ? 'Resetting...' : 'Reset password'}</button>
        </form>
        <div style={s.footer}>
          Already have an account? <Link to="/login" style={{ color: 'var(--purple2)' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
