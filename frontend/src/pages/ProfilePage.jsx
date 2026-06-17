import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const SKILL_OPTIONS = ['React', 'Node.js', 'MongoDB', 'Python', 'Docker', 'AWS', 'TypeScript', 'GraphQL', 'Testing', 'CI/CD', 'UI/UX', 'Scrum'];

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: '', skills: [], capacity: 40, notifications: { email: true, inApp: true }, avatar: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        skills: user.skills || [],
        capacity: user.capacity || 40,
        notifications: user.notifications || { email: true, inApp: true },
        avatar: user.avatar || '',
      });
    }
  }, [user]);

  const toggleSkill = (skill) => setForm((prev) => ({
    ...prev,
    skills: prev.skills.includes(skill) ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
  }));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      setUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordLoading(true);
    try {
      const { data } = await authAPI.updatePassword(passwordForm);
      localStorage.setItem('token', data.token);
      toast.success('Password updated');
      setPasswordForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update password');
    } finally {
      setPasswordLoading(false);
    }
  };

  if (!user) return null;

  const s = {
    page: { padding: 24, minHeight: '100vh', background: 'var(--bg)' },
    card: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: 28, maxWidth: 920, margin: '0 auto' },
    section: { marginBottom: 28 },
    heading: { fontSize: 20, fontWeight: 700, marginBottom: 8 },
    text: { color: 'var(--text3)', marginBottom: 20 },
    row: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 },
    field: { marginBottom: 18 },
    label: { display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 },
    btn: { padding: '10px 16px', borderRadius: 10, fontSize: 14, fontWeight: 600, border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,var(--purple),#5b4de8)', color: '#fff' },
    skillChip: (active) => ({ padding: '6px 12px', borderRadius: 20, fontSize: 12, cursor: 'pointer', border: `1px solid ${active ? 'rgba(124,110,247,.4)' : 'var(--border)'}`, background: active ? 'rgba(124,110,247,.15)' : 'transparent', color: active ? 'var(--purple2)' : 'var(--text3)' }),
  };

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.section}>
          <div style={s.heading}>Profile settings</div>
          <div style={s.text}>Update your profile, skills, working capacity, and notification preferences.</div>
          <form onSubmit={handleSaveProfile}>
            <div style={s.row}>
              <div style={s.field}>
                <label style={s.label}>Name</label>
                <input value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div style={s.field}>
                <label style={s.label}>Email</label>
                <input value={user.email} disabled />
              </div>
            </div>
            <div style={s.row}>
              <div style={s.field}>
                <label style={s.label}>Role</label>
                <input value={user.role} disabled />
              </div>
              <div style={s.field}>
                <label style={s.label}>Sprint capacity (hours)</label>
                <input type="number" min={1} value={form.capacity} onChange={(e) => setForm((prev) => ({ ...prev, capacity: Number(e.target.value) }))} />
              </div>
            </div>
            <div style={s.field}>
              <label style={s.label}>Skills</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                {SKILL_OPTIONS.map((skill) => (
                  <span key={skill} style={s.skillChip(form.skills.includes(skill))} onClick={() => toggleSkill(skill)}>{skill}</span>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 22 }}>
              <label style={s.label}>
                <input type="checkbox" checked={form.notifications.email} onChange={(e) => setForm((prev) => ({ ...prev, notifications: { ...prev.notifications, email: e.target.checked } }))} />{' '}
                Email notifications
              </label>
              <label style={s.label}>
                <input type="checkbox" checked={form.notifications.inApp} onChange={(e) => setForm((prev) => ({ ...prev, notifications: { ...prev.notifications, inApp: e.target.checked } }))} />{' '}
                In-app notifications
              </label>
            </div>
            <button type="submit" style={s.btn} disabled={loading}>{loading ? 'Saving...' : 'Save profile'}</button>
          </form>
        </div>

        <div style={s.section}>
          <div style={s.heading}>Change password</div>
          <div style={s.text}>Update your password to keep your account secure.</div>
          <form onSubmit={handleChangePassword}>
            <div style={s.row}>
              <div style={s.field}>
                <label style={s.label}>Current password</label>
                <input type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))} required />
              </div>
              <div style={s.field}>
                <label style={s.label}>New password</label>
                <input type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))} required minLength={6} />
              </div>
            </div>
            <button type="submit" style={s.btn} disabled={passwordLoading}>{passwordLoading ? 'Updating...' : 'Update password'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
