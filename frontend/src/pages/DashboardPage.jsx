import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { KpiCard, Card, AiPanel, AiInsight, SectionHeader, Spinner } from '../components/layout/UI';
import { sprintAPI, taskAPI, meetingAPI } from '../services/api';
import toast from 'react-hot-toast';

const VELOCITY_DATA = [
  { sprint: 'S19', planned: 52, actual: 48 },
  { sprint: 'S20', planned: 55, actual: 57 },
  { sprint: 'S21', planned: 58, actual: 55 },
  { sprint: 'S22', planned: 60, actual: 62 },
  { sprint: 'S23', planned: 58, actual: 53 },
  { sprint: 'S24', planned: 60, actual: null },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        // In production pass real projectId from context
        // const [t, m] = await Promise.all([taskAPI.getAll({}), meetingAPI.getAll({})]);
        // setTasks(t.data.tasks); setMeetings(m.data.meetings);
      } catch { toast.error('Failed to load dashboard'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const steps = ['Planning', 'Grooming', 'In Sprint', 'Review', 'Retro'];
  const activeStep = 2;

  return (
    <div>
      {/* Progress Steps */}
      <div style={{ display: 'flex', marginBottom: 24, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
        {steps.map((s, i) => (
          <div key={s} style={{
            flex: 1, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, fontWeight: 500, borderRight: i < steps.length - 1 ? '1px solid var(--border)' : 'none',
            background: i < activeStep ? 'rgba(34,197,94,.07)' : i === activeStep ? 'rgba(124,110,247,.1)' : 'var(--bg2)',
            color: i < activeStep ? 'var(--green2)' : i === activeStep ? 'var(--purple2)' : 'var(--text3)',
          }}>
            <i className={`ti ti-${i < activeStep ? 'check' : i === activeStep ? 'player-play' : 'circle'}`} />
            {s}
          </div>
        ))}
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        <KpiCard icon={<i className="ti ti-chart-pie" />} value="72%" label="Sprint Completion" delta="↑ 8%" deltaUp pct={72} color="var(--purple)" onClick={() => navigate('/board')} />
        <KpiCard icon={<i className="ti ti-bolt" />} value="58" label="Velocity (pts)" delta="↑ 3 pts" deltaUp pct={58} color="var(--cyan)" onClick={() => navigate('/analytics')} />
        <KpiCard icon={<i className="ti ti-alert-triangle" />} value="3" label="Active Risks" delta="2 new" pct={40} color="var(--amber)" onClick={() => navigate('/analytics')} />
        <KpiCard icon={<i className="ti ti-users" />} value="83%" label="Team Capacity" delta="↑ 5%" deltaUp pct={83} color="var(--green)" onClick={() => navigate('/team')} />
      </div>

      {/* AI Panel */}
      <AiPanel title="AI Insights" subtitle="Updated 2 min ago">
        <AiInsight icon={<i className="ti ti-robot" />} onClick={() => navigate('/ai-assign')}>
          <strong>3 tasks</strong> can be auto-assigned based on skills & workload. Ravi has 22% free capacity.
        </AiInsight>
        <AiInsight icon={<i className="ti ti-calendar-event" />} onClick={() => navigate('/meetings')}>
          <strong>Daily standup</strong> scheduled tomorrow 9:15 AM. AI found best slot with 100% team attendance.
        </AiInsight>
        <AiInsight icon={<i className="ti ti-trending-down" style={{ color: 'var(--amber2)' }} />} onClick={() => navigate('/analytics')}>
          <strong>Risk:</strong> Sprint may fall 12% short at current pace. Suggest moving 3 low-priority tasks to backlog.
        </AiInsight>
      </AiPanel>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card>
          <SectionHeader title="Velocity History" icon="chart-bar">
            <span style={{ fontSize: 11, color: 'var(--cyan2)', background: 'rgba(34,211,238,.1)', padding: '2px 8px', borderRadius: 20, border: '1px solid rgba(34,211,238,.2)' }}>Last 6 sprints</span>
          </SectionHeader>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={VELOCITY_DATA}>
              <defs>
                <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c6ef7" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#7c6ef7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="sprint" tick={{ fill: 'var(--text3)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text3)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="planned" stroke="#7c6ef7" strokeWidth={2} fill="url(#plannedGrad)" dot={false} name="Planned" />
              <Area type="monotone" dataKey="actual" stroke="#22d3ee" strokeWidth={2} fill="url(#actualGrad)" dot={{ fill: '#22d3ee', r: 3 }} name="Actual" connectNulls={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionHeader title="Today's Schedule" icon="calendar">
            <span style={{ fontSize: 11, color: 'var(--purple2)', background: 'rgba(124,110,247,.15)', padding: '2px 8px', borderRadius: 20, border: '1px solid rgba(124,110,247,.2)' }}>AI Scheduled</span>
          </SectionHeader>
          {[
            { time: '09:15', title: 'Daily Standup', sub: '6 attendees · 15 min', ai: true },
            { time: '14:00', title: 'Sprint Review Prep', sub: 'PM + Tech leads · 30 min', ai: true },
            { time: '16:30', title: 'Architecture Review', sub: 'Dev team · 45 min', ai: false },
          ].map((m, i) => (
            <div key={i} onClick={() => navigate('/meetings')} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px',
              background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8,
              marginBottom: 8, cursor: 'pointer', position: 'relative',
              borderLeft: m.ai ? '3px solid var(--purple)' : '1px solid var(--border)',
              transition: 'all .15s',
            }}>
              <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 11, color: 'var(--purple2)', background: 'rgba(124,110,247,.1)', padding: '3px 8px', borderRadius: 6, whiteSpace: 'nowrap' }}>{m.time}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{m.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{m.sub}</div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--cyan2)', background: 'rgba(34,211,238,.1)', padding: '3px 9px', borderRadius: 6, border: '1px solid rgba(34,211,238,.2)' }}>Join</span>
            </div>
          ))}
        </Card>
      </div>

      {/* Recent Tasks */}
      <Card>
        <SectionHeader title="Recent Activity" icon="activity">
          <button onClick={() => navigate('/board')} style={{ fontSize: 12, color: 'var(--purple2)', background: 'rgba(124,110,247,.12)', border: '1px solid rgba(124,110,247,.2)', borderRadius: 8, padding: '4px 12px', cursor: 'pointer' }}>View Board</button>
        </SectionHeader>
        {[
          { title: 'AI task assignment engine v2', status: 'in-progress', assignee: 'RK', pts: 13, ai: true },
          { title: 'Sprint burndown chart component', status: 'in-progress', assignee: 'SC', pts: 5, ai: true },
          { title: 'WebSocket real-time task updates', status: 'review', assignee: 'ML', pts: 8, ai: false },
          { title: 'User auth & JWT middleware', status: 'done', assignee: 'RK', pts: 5, ai: false },
        ].map((t, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderBottom: i < 3 ? '1px solid var(--border)' : 'none' }}>
            <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 10, fontWeight: 500, flexShrink: 0,
              background: t.status === 'done' ? 'rgba(34,197,94,.1)' : t.status === 'review' ? 'rgba(245,158,11,.1)' : 'rgba(124,110,247,.1)',
              color: t.status === 'done' ? 'var(--green2)' : t.status === 'review' ? 'var(--amber2)' : 'var(--purple2)',
              border: `1px solid ${t.status === 'done' ? 'rgba(34,197,94,.2)' : t.status === 'review' ? 'rgba(245,158,11,.2)' : 'rgba(124,110,247,.2)'}`,
            }}>{t.status}</span>
            <span style={{ flex: 1, fontSize: 13 }}>{t.title}</span>
            {t.ai && <span style={{ fontSize: 9, color: 'var(--purple2)', background: 'rgba(124,110,247,.12)', padding: '1px 5px', borderRadius: 8, border: '1px solid rgba(124,110,247,.2)' }}>✦ AI</span>}
            <span style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'DM Mono,monospace' }}>{t.pts}pt</span>
            <div style={{ width: 26, height: 26, borderRadius: 8, background: 'var(--purple3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>{t.assignee}</div>
          </div>
        ))}
      </Card>
    </div>
  );
}
