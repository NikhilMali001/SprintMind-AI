import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ROLES = ['developer', 'designer', 'qa', 'devops', 'pm', 'admin'];
const SKILL_OPTIONS = ['React', 'Node.js', 'MongoDB', 'Python', 'Docker', 'AWS', 'TypeScript', 'GraphQL', 'Testing', 'CI/CD', 'UI/UX', 'Scrum'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'developer', skills: [] });
  const [loading, setLoading] = useState(false);

  const toggleSkill = (skill) => setForm(f => ({
    ...f, skills: f.skills.includes(skill) ? f.skills.filter(s => s !== skill) : [...f.skills, skill]
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created! Welcome to SprintMind AI 🚀');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const s = {
    page: { minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
    box: { background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 20, padding: '36px', width: 480, maxWidth: '100%' },
    title: { fontSize: 20, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 10 },
    label: { display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 6, fontWeight: 500 },
    field: { marginBottom: 14 },
    grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 },
    btn: { width: '100%', padding: 10, borderRadius: 10, fontSize: 14, fontWeight: 600, background: 'linear-gradient(135deg,var(--purple),#5b4de8)', color: '#fff', border: 'none', cursor: 'pointer', marginTop: 8, boxShadow: '0 2px 16px rgba(124,110,247,.35)' },
    skillChip: (active) => ({ padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 500, cursor: 'pointer', border: `1px solid ${active ? 'rgba(124,110,247,.4)' : 'var(--border)'}`, background: active ? 'rgba(124,110,247,.15)' : 'transparent', color: active ? 'var(--purple2)' : 'var(--text3)', transition: 'all .15s' }),
  };

  return (
    <div style={s.page}>
      <div style={s.box}>
        <div style={{ marginBottom: 24 }}>
          <div style={s.title}><span>⚡</span> Create Account</div>
          <div style={{ fontSize: 13, color: 'var(--text3)' }}>Join SprintMind AI — your intelligent sprint planner</div>
        </div>
        <form onSubmit={handleSubmit}>
          <div style={s.grid}>
            <div style={s.field}>
              <label style={s.label}>Full Name</label>
              <input placeholder="Ravi Kumar" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div style={s.field}>
              <label style={s.label}>Role</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                {ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div style={s.field}>
            <label style={s.label}>Email</label>
            <input type="email" placeholder="you@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
          <div style={s.field}>
            <label style={s.label}>Password</label>
            <input type="password" placeholder="Min 6 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} />
          </div>
          <div style={s.field}>
            <label style={s.label}>Your Skills <span style={{ color: 'var(--text3)' }}>(select all that apply)</span></label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {SKILL_OPTIONS.map(skill => (
                <span key={skill} style={s.skillChip(form.skills.includes(skill))} onClick={() => toggleSkill(skill)}>{skill}</span>
              ))}
            </div>
          </div>
          <button style={s.btn} disabled={loading}>{loading ? 'Creating account...' : '🚀 Create Account'}</button>
        </form>
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: 'var(--text3)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--purple2)' }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
