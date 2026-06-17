import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useProject } from '../../context/ProjectContext';
import styles from './Layout.module.css';

const NAV = [
  { to: '/dashboard', icon: 'layout-dashboard', label: 'Dashboard' },
  { to: '/board', icon: 'layout-kanban', label: 'Sprint Board' },
  { to: '/backlog', icon: 'list-details', label: 'Backlog' },
  { section: 'AI Features' },
  { to: '/ai-assign', icon: 'robot', label: 'AI Assign', badge: 'NEW' },
  { to: '/meetings', icon: 'calendar-event', label: 'Smart Meetings' },
  { to: '/analytics', icon: 'chart-line', label: 'Burndown & Risks' },
  { section: 'Team' },
  { to: '/team', icon: 'users', label: 'Team Load' },
  { to: '/feedback', icon: 'message-dots', label: 'Sprint Feedback' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { projects, currentProject, currentSprint, selectProject } = useProject();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const initials = user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'U';

  return (
    <div className={`${styles.shell} ${collapsed ? styles.collapsed : ''}`}>
      {/* ── SIDEBAR ── */}
      <nav className={styles.sidebar}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>⚡</div>
          {!collapsed && <><span className={styles.logoText}>SprintMind</span><span className={styles.logoBadge}>AI</span></>}
        </div>

        <div className={styles.nav}>
          {NAV.map((item, i) =>
            item.section ? (
              !collapsed && <div key={i} className={styles.navSection}>{item.section}</div>
            ) : (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}>
                <i className={`ti ti-${item.icon}`} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.badge && <span className={styles.navBadge}>{item.badge}</span>}
              </NavLink>
            )
          )}
        </div>

        <div className={styles.aiStatus}>
          <div className={styles.pulse} />
          {!collapsed && <span>AI Active</span>}
        </div>

        <button className={styles.collapseBtn} onClick={() => setCollapsed(c => !c)}>
          <i className={`ti ti-${collapsed ? 'chevrons-right' : 'chevrons-left'}`} />
        </button>
      </nav>

      {/* ── CONTENT ── */}
      <div className={styles.content}>
        {/* Topbar */}
        <header className={styles.topbar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div className={styles.sprintChip}>
              <i className="ti ti-bolt" style={{ color: 'var(--purple2)' }} />
              <strong>{currentSprint?.name || 'Sprint 24'}</strong>
              <span style={{ color: 'var(--text3)', fontSize: 12 }}>{currentSprint?.dateRange || 'May 5 – May 18'}</span>
              <span className={styles.statusBadge}>● Active</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 12px', borderLeft: '1px solid var(--border)' }}>
              <i className="ti ti-folder" style={{ color: 'var(--cyan2)', fontSize: 16 }} />
              <select 
                value={currentProject?._id || ''} 
                onChange={(e) => {
                  if (!e.target.value) {
                    navigate('/projects');
                    return;
                  }
                  const selected = projects.find(p => String(p._id) === e.target.value);
                  if (selected) {
                    selectProject(selected);
                  }
                }}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--bg2)',
                  color: 'var(--text)',
                  fontSize: 13,
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                <option value="">Browse / create project</option>
                {projects.map((p) => (
                  <option key={p._id} value={String(p._id)}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <button className={styles.btnGhost} onClick={() => navigate('/profile')}>
              <i className="ti ti-user" style={{ color: 'var(--purple2)' }} /> Profile
            </button>
            <button className={styles.btnGhost} onClick={() => navigate('/ai-assign')}>
              <i className="ti ti-sparkles" style={{ color: 'var(--purple2)' }} /> AI Plan
            </button>
            <button className={styles.btnPrimary} onClick={() => navigate('/backlog')}>
              <i className="ti ti-plus" /> Add Task
            </button>
            <div className={styles.avatar} title={user?.name} onClick={logout}>
              {initials}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className={styles.main}>
          <div className="fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
