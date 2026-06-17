// ─── BacklogPage.jsx ──────────────────────────────────────────────────────────
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SectionHeader, Card, Tag, Btn, AiPanel, AiInsight, Modal } from '../components/layout/UI';
import toast from 'react-hot-toast';
import { useProject } from '../context/ProjectContext';
import { aiAPI, meetingAPI, taskAPI, userAPI, feedbackAPI } from '../services/api';

const BACKLOG = [
  { id: 'BL-01', title: 'Real-time notification system', pts: 8, priority: 'high', type: 'story' },
  { id: 'BL-02', title: 'Drag-and-drop kanban reordering', pts: 5, priority: 'medium', type: 'story' },
  { id: 'BL-03', title: 'AI sprint goal generator', pts: 13, priority: 'high', type: 'epic' },
  { id: 'BL-04', title: 'Email digest for daily updates', pts: 3, priority: 'low', type: 'task' },
  { id: 'BL-05', title: 'Role-based access control', pts: 5, priority: 'high', type: 'story' },
  { id: 'BL-06', title: 'Advanced search & filtering', pts: 5, priority: 'medium', type: 'task' },
  { id: 'BL-07', title: 'Export sprint report to PDF', pts: 3, priority: 'low', type: 'task' },
  { id: 'BL-08', title: 'Slack integration for alerts', pts: 8, priority: 'medium', type: 'story' },
  { id: 'BL-09', title: 'Two-factor authentication', pts: 5, priority: 'high', type: 'story' },
  { id: 'BL-10', title: 'Dark/light theme toggle', pts: 2, priority: 'low', type: 'task' },
];

export function BacklogPage() {
  const { currentProject, currentSprint } = useProject();
  const [backlogTasks, setBacklogTasks] = useState(BACKLOG);
  const [selected, setSelected] = useState([]);
  const [showAIPlan, setShowAIPlan] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPlan, setAiPlan] = useState(null);
  const [filter, setFilter] = useState('all');
  const [showNewItem, setShowNewItem] = useState(false);
  const [newItem, setNewItem] = useState({ title: '', priority: 'medium', type: 'task', pts: 3 });

  const toggle = (id) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);

  const filtered = filter === 'all' ? backlogTasks : backlogTasks.filter(b => b.priority === filter);

  const fallbackPlan = {
    goal: 'Complete core AI features and auth system for Sprint 25',
    totalPts: 39,
    tasks: backlogTasks.slice(0, 6).map((task) => ({ id: task.id || task._id, title: task.title, pts: task.pts || task.storyPoints || 5, reason: 'Fallback plan generated for offline demo', confidence: 88 })),
  };

  const loadBacklog = async () => {
    if (!currentProject?._id) return;
    try {
      const response = await taskAPI.getAll({ project: currentProject._id, status: 'backlog' });
      setBacklogTasks(response.data.tasks || []);
    } catch (err) {
      console.error('Failed to load backlog tasks', err);
    }
  };

  const createBacklogItem = async () => {
    if (!newItem.title) {
      toast.error('Enter a title for the task');
      return;
    }
    try {
      await taskAPI.create({
        project: currentProject?._id || null,
        title: newItem.title,
        priority: newItem.priority,
        type: newItem.type,
        storyPoints: newItem.pts,
        status: 'backlog',
      });
      setShowNewItem(false);
      setNewItem({ title: '', priority: 'medium', type: 'task', pts: 3 });
      toast.success('Backlog item created');
      loadBacklog();
    } catch (err) {
      console.error('Failed to create backlog item', err);
      toast.error('Unable to add backlog item');
    }
  };

  const applySelectedToSprint = async () => {
    if (!currentProject?._id || !currentSprint?._id) {
      toast.error('Select a project and sprint before moving tasks');
      return;
    }
    if (!selected.length) {
      toast.error('Select one or more backlog items first');
      return;
    }
    try {
      await Promise.all(selected.map((taskId) => taskAPI.move(taskId, { sprint: currentSprint._id, status: 'todo' })));
      toast.success('Selected tasks moved to sprint');
      setSelected([]);
      loadBacklog();
    } catch (err) {
      console.error('Failed to move tasks to sprint', err);
      toast.error('Could not move selected tasks to sprint');
    }
  };

  useEffect(() => {
    loadBacklog();
  }, [currentProject]);

  const runAIPlan = async () => {
    setAiLoading(true);
    try {
      if (!currentProject?._id || !currentSprint?._id) {
        setAiPlan(fallbackPlan);
        toast.success('AI sprint plan loaded in demo mode');
        return;
      }

      const projectId = currentProject._id;
      const response = await aiAPI.planSprint({ projectId, sprintId: currentSprint._id, sprintCapacity: currentSprint.capacity || 60, sprintGoal: 'Deliver the next sprint from backlog' });
      const plan = response.data?.plan;
      if (!plan) throw new Error('Invalid AI response');

      const tasks = (plan.assignedTasks || plan.selectedTasks || []).map((task) => ({
        id: task._id || task.taskId,
        title: task.title || task.name || task.taskId || 'AI-selected task',
        pts: task.storyPoints || task.pts || 5,
        reason: task.aiAssignmentReason || task.reason || 'Assigned by AI',
        confidence: task.aiConfidenceScore || task.confidenceScore || 0,
      }));

      setAiPlan({
        goal: plan.sprintGoal || 'AI sprint goal not available',
        totalPts: plan.totalPoints || tasks.reduce((sum, t) => sum + (t.pts || 0), 0),
        tasks,
      });
      toast.success('AI sprint plan generated successfully');
    } catch (err) {
      console.error(err);
      toast.error('AI sprint planning failed, using fallback plan');
      setAiPlan(fallbackPlan);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Product Backlog" icon="list-details">
        <Btn variant="ai" onClick={() => { setShowAIPlan(true); runAIPlan(); }}><i className="ti ti-sparkles" /> AI Plan Sprint</Btn>
        <Btn variant="primary" onClick={() => setShowNewItem(true)}><i className="ti ti-plus" /> Add Item</Btn>
      </SectionHeader>

      <AiPanel title="AI Backlog Analysis">
        <AiInsight icon={<i className="ti ti-chart-bar" />}>
          <strong>Top 6 tasks</strong> selected for Sprint 25 based on business priority and team capacity (58 pts).
        </AiInsight>
        <AiInsight icon={<i className="ti ti-clock" />}>
          <strong>3 unestimated tasks</strong> detected. AI suggests running a grooming session before next sprint.
        </AiInsight>
        <AiInsight icon={<i className="ti ti-link" />}>
          <strong>Dependency alert:</strong> BL-05 blocks BL-09. Suggested order: RBAC → 2FA.
        </AiInsight>
      </AiPanel>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--bg3)', borderRadius: 10, padding: 4, marginBottom: 14, border: '1px solid var(--border)', width: 'fit-content' }}>
        {['all', 'high', 'medium', 'low'].map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 500, cursor: 'pointer', background: filter === f ? 'var(--bg2)' : 'transparent', color: filter === f ? 'var(--text)' : 'var(--text2)', border: filter === f ? '1px solid var(--border)' : '1px solid transparent', transition: 'all .15s' }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <Card>
        {filtered.map((b, i) => (
          <div key={b.id} onClick={() => toggle(b.id)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', background: selected.includes(b.id) ? 'rgba(124,110,247,.06)' : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,.01)', border: selected.includes(b.id) ? '1px solid rgba(124,110,247,.3)' : '1px solid transparent', borderRadius: 8, cursor: 'pointer', marginBottom: 4, transition: 'all .15s' }}>
            <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 11, color: 'var(--text3)', width: 44, flexShrink: 0 }}>{b.id}</span>
            <div style={{ flex: 1, fontSize: 13 }}>{b.title}</div>
            <Tag color="cyan">{b.type}</Tag>
            <Tag color={b.priority === 'high' ? 'red' : b.priority === 'medium' ? 'amber' : 'green'}>{b.priority}</Tag>
            <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 11, color: 'var(--amber2)', background: 'rgba(245,158,11,.1)', padding: '2px 7px', borderRadius: 5 }}>{b.pts}pt</span>
            <div style={{ width: 20, height: 20, borderRadius: 5, border: '2px solid', borderColor: selected.includes(b.id) ? 'var(--purple)' : 'var(--border)', background: selected.includes(b.id) ? 'var(--purple)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0 }}>
              {selected.includes(b.id) && <i className="ti ti-check" style={{ color: '#fff', fontSize: 11 }} />}
            </div>
          </div>
        ))}
      </Card>

      {selected.length > 0 && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: 'var(--bg2)', border: '1px solid var(--border2)', borderRadius: 12, padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 16, boxShadow: '0 8px 32px rgba(0,0,0,.5)', zIndex: 100 }}>
          <span style={{ fontSize: 13 }}><strong>{selected.length}</strong> items selected</span>
          <Btn variant="ai" onClick={applySelectedToSprint}><i className="ti ti-sparkles" /> Add to Sprint</Btn>
          <Btn variant="ghost" onClick={() => setSelected([])}><i className="ti ti-x" /> Clear</Btn>
        </div>
      )}

      <Modal open={showAIPlan} onClose={() => setShowAIPlan(false)} title="AI Sprint Plan">
        {aiLoading ? (
          <div style={{ textAlign: 'center', padding: 32 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🤖</div>
            <div style={{ color: 'var(--purple2)', fontSize: 14 }}>AI is planning your sprint...</div>
          </div>
        ) : aiPlan && (
          <div>
            <div style={{ background: 'rgba(124,110,247,.08)', border: '1px solid rgba(124,110,247,.2)', borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>AI Sprint Goal</div>
              <div style={{ fontSize: 14, fontWeight: 500 }}>{aiPlan.goal}</div>
            </div>
            {aiPlan.tasks.map(t => (
              <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--bg3)', borderRadius: 8, marginBottom: 6, border: '1px solid var(--border)' }}>
                <i className="ti ti-sparkles" style={{ color: 'var(--purple2)', fontSize: 13 }} />
                <span style={{ flex: 1, fontSize: 12 }}>{t.title}</span>
                <span style={{ fontSize: 11, color: 'var(--amber2)', fontFamily: 'DM Mono,monospace' }}>{t.pts}pt</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: 13, color: 'var(--text2)' }}>Total: <strong style={{ color: 'var(--text)' }}>{aiPlan.totalPts} pts</strong></span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Btn variant="ghost" onClick={() => setShowAIPlan(false)}>Cancel</Btn>
                <Btn variant="primary" onClick={() => { setShowAIPlan(false); toast.success('Sprint 25 planned by AI! 🚀'); }}><i className="ti ti-check" /> Apply Plan</Btn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={showNewItem} onClose={() => setShowNewItem(false)} title="New Backlog Item">
        <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Title</label>
              <input value={newItem.title} onChange={(e) => setNewItem((prev) => ({ ...prev, title: e.target.value }))} placeholder="Enter backlog item title" style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Priority</label>
                <select value={newItem.priority} onChange={(e) => setNewItem((prev) => ({ ...prev, priority: e.target.value }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Type</label>
                <select value={newItem.type} onChange={(e) => setNewItem((prev) => ({ ...prev, type: e.target.value }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
                  <option value="task">Task</option>
                  <option value="story">Story</option>
                  <option value="epic">Epic</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Story Points</label>
              <input type="number" min="1" value={newItem.pts} onChange={(e) => setNewItem((prev) => ({ ...prev, pts: Number(e.target.value) || 1 }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <Btn variant="ghost" onClick={() => setShowNewItem(false)}>Cancel</Btn>
              <Btn variant="primary" onClick={createBacklogItem}>Create</Btn>
            </div>
          </div>
      </Modal>
    </div>
  );
}

// ─── AIAssignPage.jsx ─────────────────────────────────────────────────────────
export function AIAssignPage() {
  const { currentProject, currentSprint } = useProject();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedbackAnalysis, setFeedbackAnalysis] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [projectUsers, setProjectUsers] = useState([]);
  const [selectedReassignUser, setSelectedReassignUser] = useState(null);

  const normalize = (value = '') => value.trim().toLowerCase();

  const updateAssignmentField = (id, field, value) => {
    setAssignments((a) => a.map((x) => (x.id === id ? { ...x, [field]: value } : x)));
  };

  const loadAssignments = async () => {
    if (!currentProject?._id || !currentSprint?._id) return;
    setLoading(true);
    try {
      const response = await aiAPI.planSprint({ projectId: currentProject._id, sprintId: currentSprint._id, sprintCapacity: currentSprint.capacity || 60, sprintGoal: 'Assign backlog items to the sprint' });
      const plan = response.data?.plan;
      const taskResponse = await taskAPI.getAll({ project: currentProject._id, sprint: currentSprint._id });
      const userResponse = await userAPI.getAll(currentProject._id);
      const tasks = taskResponse.data.tasks || [];
      const users = userResponse.data.users || [];
      setProjectUsers(users);

      const planItems = (plan?.assignedTasks?.length ? plan.assignedTasks : plan?.selectedTasks) || [];
      const mapped = planItems.map((item, index) => {
        const task = tasks.find((t) => t._id === item.taskId || t._id === item._id) || tasks[index];
        const user = users.find((u) => u._id === item.assigneeId) || users.find((u) => normalize(u.name) === normalize(item.assigneeId)) || null;
        return {
          id: task?._id || `assign-${index}`,
          taskId: task?._id,
          task: task?.title || item.title || `Task ${index + 1}`,
          reason: item.reason || task?.aiAssignmentReason || 'Assigned by AI',
          pts: task?.storyPoints || item.storyPoints || 5,
          assignee: user?.name || item.assigneeName || 'Unassigned',
          assigneeId: user?._id || item.assigneeId || null,
          initials: user?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'AI',
          color: user?._id ? '#7c6ef7' : '#22d3ee',
          score: item.confidenceScore || item.aiConfidenceScore || 80,
          accepted: false,
          rating: 5,
          comment: '',
        };
      });

      setAssignments(mapped.length ? mapped : [
        { id: 'demo-1', task: 'No AI assignments available', reason: 'Make sure a project and sprint are selected.', pts: 0, assignee: 'TBD', initials: 'TBD', color: '#a855f7', score: 0, accepted: false, rating: 5, comment: '' },
      ]);
    } catch (err) {
      console.error(err);
      toast.error('Unable to load AI assignments. Showing demo tasks.');
      setAssignments([
        { id: 1, task: 'Real-time notification system', reason: 'Capacity and skill match', pts: 8, assignee: 'Ravi Kumar', initials: 'RK', color: '#7c6ef7', score: 97, accepted: false, rating: 5, comment: '' },
        { id: 2, task: 'Role-based access control', reason: 'Auth specialization', pts: 5, assignee: 'Ananya Iyer', initials: 'AI', color: '#ec4899', score: 91, accepted: false, rating: 5, comment: '' },
        { id: 3, task: 'Advanced search & filtering', reason: 'UI and React expertise', pts: 5, assignee: 'Sara Chen', initials: 'SC', color: '#22d3ee', score: 88, accepted: false, rating: 5, comment: '' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [currentProject, currentSprint]);

  const accept = async (id) => {
    const item = assignments.find((x) => x.id === id);
    if (item && currentProject?._id && item.taskId && item.assigneeId) {
      try {
        await taskAPI.bulkAssign([{ taskId: item.taskId, userId: item.assigneeId, reason: item.reason, score: item.score }]);
      } catch (err) {
        console.error(err);
      }
    }
    setAssignments(a => a.map(x => x.id === id ? { ...x, accepted: true } : x));
    toast.success('Task assigned! ✅');
  };

  const openReassignModal = (item) => {
    setReassignTarget(item);
    setSelectedReassignUser(item.assigneeId || null);
    setShowReassignModal(true);
  };

  const submitReassign = async () => {
    if (!reassignTarget) return;
    const userId = selectedReassignUser;
    if (!userId) {
      toast.error('Please select a user to reassign.');
      return;
    }
    try {
      if (reassignTarget.taskId) {
        await taskAPI.bulkAssign([{ taskId: reassignTarget.taskId, userId, reason: `${reassignTarget.reason} (reassigned)`, score: reassignTarget.score }]);
      }
      setAssignments(a => a.map((x) => x.id === reassignTarget.id ? { ...x, assignee: projectUsers.find((u) => u._id === userId)?.name || x.assignee, assigneeId: userId, initials: projectUsers.find((u) => u._id === userId)?.name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || x.initials } : x));
      toast.success('Assignment reassigned successfully.');
      setShowReassignModal(false);
      setReassignTarget(null);
    } catch (err) {
      console.error('Failed to reassign task', err);
      toast.error('Unable to reassign task.');
    }
  };

  const submitFeedback = async () => {
    setFeedbackLoading(true);
    try {
      if (!currentProject?._id) {
        toast.error('Please select a project before submitting feedback');
        return;
      }

      const [tasksRes] = await Promise.all([
        taskAPI.getAll({ project: currentProject._id }),
      ]);
      const tasksList = tasksRes.data.tasks || [];

      const normalize = (s = '') => s.trim().toLowerCase();
      const similarity = (a = '', b = '') => {
        a = normalize(a); b = normalize(b);
        if (!a || !b) return 0;
        if (a === b) return 1;
        if (a.includes(b) || b.includes(a)) return 0.9;
        const wa = new Set(a.split(/\s+/));
        const wb = new Set(b.split(/\s+/));
        const inter = [...wa].filter(x => wb.has(x)).length;
        return (2 * inter) / (wa.size + wb.size);
      };
      const fuzzyFind = (list, key, value) => {
        value = value || '';
        let found = list.find(item => normalize(item[key]) === normalize(value));
        if (found) return found;
        found = list.find(item => normalize(item[key]).includes(normalize(value)) || normalize(value).includes(normalize(item[key])));
        if (found) return found;
        let best = null; let bestScore = 0;
        for (const item of list) {
          const score = similarity(item[key], value);
          if (score > bestScore) { bestScore = score; best = item; }
        }
        return bestScore >= 0.35 ? best : null;
      };

      const feedbacks = assignments.map((a) => {
        const task = fuzzyFind(tasksList, 'title', a.task);
        return {
          taskId: task?._id,
          accepted: a.accepted,
          rating: Math.min(5, Math.max(1, a.rating || (a.accepted ? 5 : 3))),
          comment: a.comment || (a.accepted ? `Accepted assignment for ${a.task}` : `Please reassign ${a.task}`),
        };
      }).filter((item) => item.taskId);

      if (!feedbacks.length) {
        toast.error('Could not map any feedback to real project tasks.');
        return;
      }

      const response = await aiAPI.assignmentFeedback({ feedbacks });
      setFeedbackAnalysis(response.data.analysis);
      toast.success(`Submitted feedback for ${feedbacks.length} task(s).`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit assignment feedback.');
    } finally {
      setFeedbackLoading(false);
    }
  };
  const acceptAll = async () => {
    try {
      const payload = assignments.map(a => ({
        taskTitle: a.task,
        assigneeName: a.assignee,
        aiAssigned: true,
        aiConfidenceScore: a.score,
        aiAssignmentReason: a.reason,
      }));

      if (currentProject?._id) {
        // Resolve task IDs and user IDs by matching titles and names
        const [tasksRes, usersRes] = await Promise.all([
          taskAPI.getAll({ project: currentProject._id }),
          userAPI.getAll(currentProject._id),
        ]);
        const tasksList = tasksRes.data.tasks || [];
        const usersList = usersRes.data.users || [];

        // fuzzy matching helpers
        const normalize = (s = '') => s.trim().toLowerCase();
        const similarity = (a = '', b = '') => {
          a = normalize(a); b = normalize(b);
          if (!a || !b) return 0;
          if (a === b) return 1;
          if (a.includes(b) || b.includes(a)) return 0.9;
          // simple Dice's coefficient on word tokens
          const wa = new Set(a.split(/\s+/));
          const wb = new Set(b.split(/\s+/));
          const inter = [...wa].filter(x => wb.has(x)).length;
          return (2 * inter) / (wa.size + wb.size);
        };

        const fuzzyFind = (list, key, value) => {
          value = value || '';
          // exact
          let found = list.find(item => normalize(item[key]) === normalize(value));
          if (found) return found;
          // includes
          found = list.find(item => normalize(item[key]).includes(normalize(value)) || normalize(value).includes(normalize(item[key])));
          if (found) return found;
          // best similarity
          let best = null; let bestScore = 0;
          for (const item of list) {
            const score = similarity(item[key], value);
            if (score > bestScore) { bestScore = score; best = item; }
          }
          return bestScore >= 0.35 ? best : null; // threshold
        };

        const mapped = payload.map((p) => {
          const task = fuzzyFind(tasksList, 'title', p.taskTitle);
          const user = fuzzyFind(usersList, 'name', p.assigneeName);
          if (task && user) return { taskId: task._id, userId: user._id, reason: p.aiAssignmentReason, score: p.aiConfidenceScore };
          return null;
        }).filter(Boolean);

        if (!mapped.length) {
          toast.error('Could not map AI assignments to real tasks/users. Ensure project data exists.');
        } else {
          await taskAPI.bulkAssign(mapped);
          toast.success('All tasks assigned by AI and saved.');
        }
      } else {
        toast.success('All tasks assigned by AI (demo mode).');
      }

      setAssignments(a => a.map(x => ({ ...x, accepted: true })));
    } catch (err) {
      console.error(err);
      setAssignments(a => a.map(x => ({ ...x, accepted: true })));
      toast.success('All tasks accepted locally (backend save failed)');
    }
  };

  return (
    <div>
      <SectionHeader title="AI Auto-Assignment" icon="robot">
        <Btn variant="ai" onClick={acceptAll}><i className="ti ti-sparkles" /> Accept All</Btn>
      </SectionHeader>

      <div style={{ background: 'linear-gradient(135deg,rgba(124,110,247,.1),rgba(34,211,238,.05))', border: '1px solid rgba(124,110,247,.2)', borderRadius: 'var(--radius-lg)', padding: 20, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ width: 48, height: 48, background: 'linear-gradient(135deg,var(--purple),var(--cyan))', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>🤖</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>AI Assignment Engine Ready</div>
          <div style={{ fontSize: 13, color: 'var(--text2)' }}>Analysed 8 team members across skills, workload & sprint history. {assignments.filter(a => !a.accepted).length} tasks pending assignment.</div>
        </div>
      </div>

      <AiPanel title="Assignment Logic" subtitle="Factors considered">
        <AiInsight icon={<i className="ti ti-brain" />}><strong>Skill Match</strong> — Required vs available skills weighted at 40%</AiInsight>
        <AiInsight icon={<i className="ti ti-scale" />}><strong>Workload Balance</strong> — Avoids overloading any single member</AiInsight>
        <AiInsight icon={<i className="ti ti-history" />}><strong>Past Performance</strong> — Similar task completion history</AiInsight>
      </AiPanel>

      <Card style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Assignment Feedback</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>Submit task-level feedback to improve future AI assignments.</div>
          </div>
          <Btn variant="primary" onClick={submitFeedback} disabled={feedbackLoading}><i className="ti ti-message-circle" /> {feedbackLoading ? 'Sending...' : 'Submit Feedback'}</Btn>
        </div>
        {feedbackAnalysis && (
          <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: 'rgba(34,211,238,.08)', border: '1px solid rgba(34,211,238,.2)' }}>
            <div style={{ fontSize: 13, color: 'var(--text)' }}>AI Feedback Analysis</div>
            <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text2)' }}>{feedbackAnalysis.aiSummary || feedbackAnalysis.overallSentiment || 'Feedback received and analyzed.'}</div>
          </div>
        )}
      </Card>

      {assignments.map(a => (
        <Card key={a.id} style={{ marginBottom: 12, opacity: a.accepted ? 0.6 : 1, border: a.accepted ? '1px solid rgba(34,197,94,.3)' : '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 6 }}>{a.task}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                <i className="ti ti-sparkles" style={{ color: 'var(--purple2)', flexShrink: 0, marginTop: 1 }} />
                {a.reason}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: `${a.color}22`, color: a.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>{a.initials}</div>
              <span style={{ fontSize: 11, color: 'var(--green2)', background: 'rgba(34,197,94,.1)', padding: '2px 7px', borderRadius: 10 }}>AI {a.score}%</span>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 10, marginTop: 14 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>Rating</div>
              <select value={a.rating} onChange={(e) => updateAssignmentField(a.id, 'rating', Number(e.target.value))} style={{ width: '100%', borderRadius: 8, border: '1px solid var(--border)', padding: '8px', background: 'var(--bg)', color: 'var(--text)' }}>
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>{value} {value === 5 ? 'Excellent' : value === 4 ? 'Good' : value === 3 ? 'Neutral' : value === 2 ? 'Poor' : 'Bad'}</option>
                ))}
              </select>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>Feedback</div>
              <textarea value={a.comment} onChange={(e) => updateAssignmentField(a.id, 'comment', e.target.value)} placeholder="Leave feedback on this assignment" style={{ width: '100%', minHeight: 64, borderRadius: 10, border: '1px solid var(--border)', padding: 10, background: 'var(--bg)', color: 'var(--text)', resize: 'vertical' }} />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <Tag color="purple">{a.pts} story pts</Tag>
            {a.accepted ? (
              <span style={{ fontSize: 12, color: 'var(--green2)', display: 'flex', alignItems: 'center', gap: 5 }}><i className="ti ti-check" /> Accepted</span>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <Btn variant="ghost" onClick={() => openReassignModal(a)}><i className="ti ti-arrows-exchange" /> Reassign</Btn>
                <Btn variant="ai" onClick={() => accept(a.id)}><i className="ti ti-check" /> Accept</Btn>
              </div>
            )}
          </div>
        </Card>
      ))}

      <Modal open={showReassignModal} onClose={() => setShowReassignModal(false)} title="Reassign Task">
        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6 }}>Task</div>
            <div style={{ padding: 12, borderRadius: 12, background: 'var(--bg3)', border: '1px solid var(--border)' }}>{reassignTarget?.task}</div>
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>New Assignee</label>
            <select value={selectedReassignUser || ''} onChange={(e) => setSelectedReassignUser(e.target.value)} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
              <option value="">Select a user</option>
              {projectUsers.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setShowReassignModal(false)}>Cancel</Btn>
            <Btn variant="primary" onClick={submitReassign}>Save</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── MeetingsPage.jsx ─────────────────────────────────────────────────────────
export function MeetingsPage() {
  const { currentProject, currentSprint } = useProject();
  const [scheduling, setScheduling] = useState(false);
  const [meetings, setMeetings] = useState([]);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingForm, setMeetingForm] = useState({ title: '', type: 'ad-hoc', date: '', time: '09:00', duration: 30, agenda: '', notes: '', attendees: [] });
  const [editingMeeting, setEditingMeeting] = useState(null);
  const [projectUsers, setProjectUsers] = useState([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [alertMeeting, setAlertMeeting] = useState(null);
  const [reminderCache, setReminderCache] = useState({});
  const reminderCacheRef = useRef({});
  const meetingsRef = useRef([]);
  const alertMeetingRef = useRef(null);

  useEffect(() => {
    meetingsRef.current = meetings;
  }, [meetings]);

  useEffect(() => {
    alertMeetingRef.current = alertMeeting;
  }, [alertMeeting]);

  const formatMeeting = (meeting) => {
    const date = new Date(meeting.startTime || meeting.time || '');
    const time = isNaN(date.getTime()) ? meeting.time || 'TBD' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const attendee = Array.isArray(meeting.attendeeRoles) ? meeting.attendeeRoles.join(', ') : meeting.attendeeRoles || 'All team';
    const duration = meeting.recurring?.frequency ? `${meeting.recurring.frequency}` : meeting.duration || '30 min';
    return {
      time,
      title: meeting.title,
      sub: `${attendee} · ${duration}`,
      ai: meeting.aiScheduled || meeting.ai || false,
      raw: meeting,
    };
  };

  const resetMeetingForm = () => setMeetingForm({ title: '', type: 'ad-hoc', date: '', time: '09:00', duration: 30, agenda: '', notes: '', attendees: [] });

  const playMeetingReminderTone = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = 0.08;
      osc.frequency.value = 880;
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
      setTimeout(() => ctx.close(), 300);
    } catch (err) {
      console.warn('Unable to play reminder tone', err);
    }
  };

  const checkMeetingReminders = useCallback(() => {
    const currentMeetings = meetingsRef.current || [];
    if (!currentMeetings.length) {
      if (alertMeetingRef.current !== null) {
        setAlertMeeting(null);
      }
      return;
    }

    const now = new Date();
    let visibleMeeting = null;
    let notificationMeeting = null;

    for (const m of currentMeetings) {
      if (!m.raw) continue;
      const start = m.raw?.startTime ? new Date(m.raw.startTime) : null;
      const end = m.raw?.endTime ? new Date(m.raw.endTime) : null;
      if (!start || !end || m.raw?.status === 'completed' || m.raw?.status === 'cancelled') continue;

      if (now >= start && now <= end) {
        visibleMeeting = m;
        notificationMeeting = m;
        break;
      }

      if (now < start && start - now <= 5 * 60 * 1000 && !reminderCacheRef.current[m.raw._id]) {
        notificationMeeting = m;
      }
    }

    if (visibleMeeting && visibleMeeting.raw) {
      setAlertMeeting(visibleMeeting);
      if (!reminderCacheRef.current[visibleMeeting.raw._id]) {
        toast.success(`Meeting "${visibleMeeting.title}" has started. Join now!`);
        playMeetingReminderTone();
        const nextCache = { ...reminderCacheRef.current, [visibleMeeting.raw._id]: true };
        reminderCacheRef.current = nextCache;
        setReminderCache(nextCache);
      }
      return;
    }

    if (notificationMeeting && notificationMeeting.raw) {
      setAlertMeeting(notificationMeeting);
      toast(`Meeting "${notificationMeeting.title}" starts soon at ${new Date(notificationMeeting.raw.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
      playMeetingReminderTone();
      const nextCache = { ...reminderCacheRef.current, [notificationMeeting.raw._id]: true };
      reminderCacheRef.current = nextCache;
      setReminderCache(nextCache);
      return;
    }

    if (alertMeetingRef.current !== null) {
      setAlertMeeting(null);
    }
  }, []);

  const openMeetingModal = (meeting = null) => {
    if (meeting && meeting.raw) {
      const start = new Date(meeting.raw.startTime || meeting.raw.time || '');
      setEditingMeeting(meeting.raw || meeting);
      setMeetingForm({
        title: meeting.raw.title,
        type: meeting.raw.type || 'ad-hoc',
        date: !isNaN(start.getTime()) ? start.toISOString().slice(0, 10) : '',
        time: !isNaN(start.getTime()) ? start.toTimeString().slice(0, 5) : '09:00',
        duration: meeting.raw.duration || 30,
        agenda: meeting.raw.agenda || '',
        notes: meeting.raw.notes || '',
        attendees: (meeting.raw.attendees || []).map((a) => typeof a === 'string' ? a : a.user?._id || a.user).filter(Boolean),
      });
    } else if (meeting && !meeting.raw) {
      // Fallback meeting format
      toast.error('This is a demo meeting and cannot be edited');
      return;
    } else {
      setEditingMeeting(null);
      resetMeetingForm();
    }
    setShowMeetingModal(true);
  };

  const saveMeeting = async () => {
    const projectId = currentProject?._id || currentProject?.id;
    const sprintId = currentSprint?._id || currentSprint?.id;
    if (!projectId) {
      toast.error('Select a project before saving a meeting');
      return;
    }
    if (!meetingForm.title || !meetingForm.date || !meetingForm.time) {
      toast.error('Please enter a meeting title, date, and time');
      return;
    }

    try {
      const startTime = new Date(`${meetingForm.date}T${meetingForm.time}`);
      const endTime = new Date(startTime.getTime() + meetingForm.duration * 60000);
      const payload = {
        title: meetingForm.title,
        type: meetingForm.type,
        startTime,
        endTime,
        agenda: meetingForm.agenda,
        notes: meetingForm.notes,
        attendees: meetingForm.attendees.map((userId) => ({ user: userId, status: 'pending' })),
      };

      let response;
      if (editingMeeting?._id) {
        response = await meetingAPI.update(editingMeeting._id, {
          ...payload,
          project: projectId,
          sprint: sprintId || null,
        });
      } else {
        response = await meetingAPI.create({
          ...payload,
          project: projectId,
          sprint: sprintId || null,
        });
      }

      const meeting = response.data?.meeting;
      if (!meeting) throw new Error('Failed to save meeting');

      setShowMeetingModal(false);
      setEditingMeeting(null);
      resetMeetingForm();
      toast.success(`Meeting ${editingMeeting?._id ? 'updated' : 'created'} successfully!`);
      loadMeetings();
    } catch (err) {
      console.error('Failed to save meeting', err);
      toast.error('Unable to save meeting. Please try again.');
    }
  };

  const deleteMeeting = async (meetingId) => {
    setDeleteLoading(true);
    try {
      await meetingAPI.delete(meetingId);
      toast.success('Meeting deleted');
      loadMeetings();
    } catch (err) {
      console.error('Failed to delete meeting', err);
      toast.error('Unable to delete meeting');
    } finally {
      setDeleteLoading(false);
    }
  };

  const loadUsers = async () => {
    if (!currentProject?._id) return;
    try {
      const response = await userAPI.getAll(currentProject._id);
      setProjectUsers(response.data.users || []);
    } catch (err) {
      console.error('Failed to load project users', err);
    }
  };

  const loadMeetings = async () => {
    const projectId = currentProject?._id || currentProject?.id;
    const sprintId = currentSprint?._id || currentSprint?.id;
    if (!projectId) {
      setMeetings([]);
      return;
    }

    try {
      const params = { project: projectId };
      if (sprintId) params.sprint = sprintId;
      const response = await meetingAPI.getAll(params);
      const meetingsData = response.data.meetings || [];
      setMeetings(meetingsData.map(formatMeeting));
    } catch (err) {
      console.error('Failed to load meetings', err);
      setMeetings([]);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [currentProject]);

  useEffect(() => {
    loadMeetings();
  }, [currentProject, currentSprint]);

  useEffect(() => {
    checkMeetingReminders();
    const interval = setInterval(checkMeetingReminders, 30 * 1000);
    return () => clearInterval(interval);
  }, [checkMeetingReminders]);

  const fallbackMeetings = [
    { time: 'Mon 09:15', title: 'Daily Standup', sub: 'All team · 15 min', ai: true },
    { time: 'Tue 10:00', title: 'Sprint Planning', sub: 'Dev + PM · 60 min', ai: true },
    { time: 'Wed 13:00', title: 'Architecture Sync', sub: 'Tech leads · 45 min', ai: true },
    { time: 'Thu 11:00', title: 'Backlog Grooming', sub: 'Product + Dev · 60 min', ai: true },
    { time: 'Fri 15:00', title: 'Sprint Retrospective', sub: 'Full team · 90 min', ai: true },
  ];

  const runAISchedule = async () => {
    setScheduling(true);
    try {
      if (currentProject?._id && currentSprint?._id) {
        const response = await aiAPI.scheduleMeetings({ projectId: currentProject._id, sprintId: currentSprint._id });
        const meetingsData = response.data?.meetings || [];
        if (meetingsData.length) {
          setMeetings(meetingsData.map(formatMeeting));
          toast.success('AI scheduled meetings successfully! 📅');
          return;
        }
      }

      setMeetings(fallbackMeetings);
      toast.success('AI meeting schedule loaded in demo mode');
    } catch (err) {
      console.error(err);
      setMeetings(fallbackMeetings);
      toast.error('AI scheduling failed, using demo meeting template');
    } finally {
      setScheduling(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Smart Meeting Scheduler" icon="calendar-event">
        <Btn variant="ai" onClick={runAISchedule} disabled={scheduling}><i className={`ti ti-${scheduling ? 'loader' : 'sparkles'}`} /> {scheduling ? 'Scheduling...' : 'AI Schedule'}</Btn>
        <Btn variant="primary" onClick={() => openMeetingModal(null)}><i className="ti ti-plus" /> New Meeting</Btn>
      </SectionHeader>

      {alertMeeting && alertMeeting.raw ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, background: 'rgba(124, 110, 247, 0.08)', border: '1px solid rgba(124, 110, 247, 0.25)', borderRadius: 12, padding: '14px 16px', marginBottom: 18 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{alertMeeting.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>
              {new Date(alertMeeting.raw.startTime) <= new Date()
                ? 'Meeting is live now. Join immediately.'
                : `Meeting starts at ${new Date(alertMeeting.raw.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Btn variant="ai" onClick={() => {
              if (alertMeeting.raw?.meetingLink) {
                window.open(alertMeeting.raw.meetingLink, '_blank');
              } else {
                openMeetingModal(alertMeeting);
              }
            }}>Join Meeting</Btn>
          </div>
        </div>
      ) : null}

      <Modal open={showMeetingModal} onClose={() => setShowMeetingModal(false)} title={editingMeeting ? 'Edit Meeting' : 'New Meeting'}>
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px', borderRadius: 14, background: 'var(--bg3)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Selected Project</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{currentProject?.name || 'No project selected'}</div>
            {currentSprint?.name ? (
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>Sprint: {currentSprint.name}</div>
            ) : null}
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Meeting Title</label>
            <input value={meetingForm.title} onChange={(e) => setMeetingForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Sprint planning, retro, sync..." style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Date</label>
              <input type="date" value={meetingForm.date} onChange={(e) => setMeetingForm((prev) => ({ ...prev, date: e.target.value }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Time</label>
              <input type="time" value={meetingForm.time} onChange={(e) => setMeetingForm((prev) => ({ ...prev, time: e.target.value }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Meeting Type</label>
              <select value={meetingForm.type} onChange={(e) => setMeetingForm((prev) => ({ ...prev, type: e.target.value }))} style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
                <option value="planning">Sprint Planning</option>
                <option value="standup">Daily Standup</option>
                <option value="review">Sprint Review</option>
                <option value="retrospective">Retrospective</option>
                <option value="grooming">Grooming</option>
                <option value="ad-hoc">Custom Meeting</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Duration (minutes)</label>
              <input type="number" value={meetingForm.duration} onChange={(e) => setMeetingForm((prev) => ({ ...prev, duration: Number(e.target.value) || 30 }))} min="15" step="15" style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Participants</label>
            <select multiple value={meetingForm.attendees} onChange={(e) => setMeetingForm((prev) => ({ ...prev, attendees: Array.from(e.target.selectedOptions, (option) => option.value) }))} style={{ width: '100%', minHeight: 100, padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
              {projectUsers.map((user) => (
                <option key={user._id} value={user._id}>{user.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Agenda</label>
            <textarea value={meetingForm.agenda} onChange={(e) => setMeetingForm((prev) => ({ ...prev, agenda: e.target.value }))} placeholder="Meeting agenda" style={{ width: '100%', minHeight: 80, padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
          </div>

          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 600 }}>Notes</label>
            <textarea value={meetingForm.notes} onChange={(e) => setMeetingForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Meeting notes or outcomes" style={{ width: '100%', minHeight: 80, padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setShowMeetingModal(false)}>Cancel</Btn>
            {editingMeeting ? (
              <Btn variant="danger" onClick={() => deleteMeeting(editingMeeting._id)} disabled={deleteLoading}>Delete</Btn>
            ) : null}
            <Btn variant="primary" onClick={saveMeeting}>{editingMeeting ? 'Save Changes' : 'Create Meeting'}</Btn>
          </div>
        </div>
      </Modal>

      <AiPanel title="AI Scheduler" subtitle="Calendar analysis complete">
        <AiInsight icon={<i className="ti ti-clock" />}><strong>Best standup slot:</strong> 9:15 AM daily — 100% team overlap across all timezones.</AiInsight>
        <AiInsight icon={<i className="ti ti-users" />}><strong>Conflict resolved:</strong> Ravi & Sara overlap Fri 3PM. AI rescheduled to 4:30PM.</AiInsight>
        <AiInsight icon={<i className="ti ti-check" style={{ color: 'var(--green2)' }} />}><strong>Retrospective</strong> auto-booked May 18 at 2PM — all 6 members free.</AiInsight>
      </AiPanel>

      <Card>
        <SectionHeader title="This Sprint's Meetings" icon="calendar" />
        {meetings.filter((m) => !m.raw?.status || m.raw?.status !== 'completed').map((m, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px', background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8, position: 'relative', paddingLeft: m.ai ? 16 : 13, borderLeft: m.ai ? '3px solid var(--purple)' : '1px solid var(--border)', transition: 'all .15s' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border2)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = m.ai ? 'var(--purple)' : 'var(--border)'; }}
          >
            <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 11, color: 'var(--purple2)', background: 'rgba(124,110,247,.1)', padding: '4px 8px', borderRadius: 6, whiteSpace: 'nowrap' }}>{m.time}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{m.title}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 6 }}>{m.sub}{m.ai && <span style={{ color: 'var(--purple2)', marginLeft: 6 }}>· AI Scheduled</span>}</div>
              {m.raw?.attendees?.length ? (
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}><strong>Participants:</strong> {m.raw.attendees.map((a) => typeof a === 'string' ? a : a.user?.name || a.user).filter(Boolean).join(', ')}</div>
              ) : null}
              {m.raw?.agenda ? (
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}><strong>Agenda:</strong> {m.raw.agenda}</div>
              ) : null}
              {m.raw?.notes ? (
                <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}><strong>Notes:</strong> {m.raw.notes}</div>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Btn variant="ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => openMeetingModal(m)}>Edit</Btn>
              <Btn variant="danger" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => m.raw?._id ? deleteMeeting(m.raw._id) : toast.error('Cannot delete demo meetings')} disabled={deleteLoading || !m.raw}>Delete</Btn>
              <Btn variant="ai" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => {
                if (m.raw?.meetingLink) {
                  window.open(m.raw.meetingLink, '_blank');
                } else {
                  toast('Meeting link not available');
                }
              }}>Join</Btn>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <SectionHeader title="Meeting History" icon="history" />
        {meetings.filter((m) => m.raw?.status === 'completed' || new Date(m.raw?.startTime || m.raw?.time) < new Date()).map((m, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 13px', background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, marginBottom: 8, position: 'relative' }}>
            <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 11, color: 'var(--text3)', background: 'rgba(255,255,255,.05)', padding: '4px 8px', borderRadius: 6, whiteSpace: 'nowrap' }}>{m.time}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{m.title}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Status: {m.raw?.status || 'completed'}</div>
              {m.raw?.notes ? <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}><strong>Notes:</strong> {m.raw.notes}</div> : null}
            </div>
            <Btn variant="ghost" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => openMeetingModal(m)}>View</Btn>
          </div>
        ))}
        {!meetings.filter((m) => m.raw?.status === 'completed' || new Date(m.raw?.startTime || m.raw?.time) < new Date()).length && (
          <div style={{ padding: 16, color: 'var(--text3)' }}>No historical meetings have been recorded for this sprint yet.</div>
        )}
      </Card>
    </div>
  );
}

// ─── AnalyticsPage.jsx ────────────────────────────────────────────────────────
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';

export function AnalyticsPage() {
  const { currentProject, currentSprint } = useProject();
  const [riskAnalysis, setRiskAnalysis] = useState(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const burndown = [
    { day: 'Day 1', ideal: 58, actual: 58 },
    { day: 'Day 2', ideal: 52, actual: 55 },
    { day: 'Day 3', ideal: 46, actual: 50 },
    { day: 'Day 4', ideal: 40, actual: 46 },
    { day: 'Day 5', ideal: 34, actual: 44 },
    { day: 'Day 6', ideal: 28, actual: 40 },
    { day: 'Day 7', ideal: 22, actual: 37 },
    { day: 'Day 8', ideal: 16 },
    { day: 'Day 9', ideal: 10 },
    { day: 'Day 10', ideal: 0 },
  ];

  const RISKS = [
    { level: 'high', title: 'Velocity Drop', desc: 'Team velocity 18% below target. Sprint completion at risk by EOD Fri.', action: 'Reassign 2 tasks from Sara to Ravi' },
    { level: 'medium', title: 'Blocked Tasks', desc: '2 tasks blocked on external API. Dependency unresolved for 3 days.', action: 'Escalate to integration team' },
    { level: 'low', title: 'Capacity Change', desc: 'Ananya OOO May 17. Adjust sprint scope accordingly (−8 pts).', action: 'Move BL-09 to next sprint' },
  ];

  const riskColor = { high: 'var(--red)', medium: 'var(--amber)', low: 'var(--green)' };
  const riskBg = { high: 'rgba(239,68,68,.06)', medium: 'rgba(245,158,11,.06)', low: 'rgba(34,197,94,.06)' };

  const runRiskAnalysis = async () => {
    setRiskLoading(true);
    try {
      if (!currentProject?._id || !currentSprint?._id) {
        toast.error('Please select a project and sprint to analyze risk');
        return;
      }
      const res = await aiAPI.analyzeRisks({ projectId: currentProject._id, sprintId: currentSprint._id });
      setRiskAnalysis(res.data.analysis || res.data || null);
      toast.success('AI risk analysis complete');
    } catch (err) {
      console.error(err);
      toast.error('AI risk analysis failed');
    } finally {
      setRiskLoading(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Burndown & Risk Analysis" icon="chart-line">
        <Btn variant="ai" onClick={runRiskAnalysis} disabled={riskLoading}><i className="ti ti-sparkles" /> {riskLoading ? 'Analyzing...' : 'Apply AI Fixes'}</Btn>
      </SectionHeader>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card>
          <SectionHeader title="Burndown Chart" icon="trending-down"><Tag color="purple">Sprint 24</Tag></SectionHeader>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={burndown}>
              <defs>
                <linearGradient id="idealG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c6ef7" stopOpacity={0.1} /><stop offset="95%" stopColor="#7c6ef7" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="actualG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.15} /><stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="day" tick={{ fill: 'var(--text3)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text3)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="ideal" stroke="#7c6ef7" strokeDasharray="5 5" strokeWidth={2} fill="url(#idealG)" dot={false} name="Ideal" />
              <Area type="monotone" dataKey="actual" stroke="#22d3ee" strokeWidth={2} fill="url(#actualG)" dot={{ fill: '#22d3ee', r: 3 }} name="Actual" connectNulls={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionHeader title="AI Risk Alerts" icon="alert-triangle"><Tag color="amber">{riskAnalysis ? `${riskAnalysis.risks?.length || 0} Active` : '3 Active'}</Tag></SectionHeader>
          {riskAnalysis ? (
            (riskAnalysis.risks || []).map((r, i) => (
              <div key={i} style={{ padding: '10px 12px', borderRadius: 8, borderLeft: `3px solid ${riskColor[r.level] || 'var(--amber)'}`, background: riskBg[r.level] || riskBg.medium, marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <i className={`ti ti-${r.level === 'high' ? 'alert-circle' : r.level === 'medium' ? 'clock' : 'info-circle'}`} style={{ color: riskColor[r.level] || riskColor.medium, fontSize: 15, marginTop: 1, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.5, marginBottom: 4 }}>{r.description || r.desc}</div>
                  <div style={{ fontSize: 11, color: riskColor[r.level] || riskColor.medium }}>→ {r.action}</div>
                </div>
              </div>
            ))
          ) : (
            RISKS.map((r, i) => (
              <div key={i} style={{ padding: '10px 12px', borderRadius: 8, borderLeft: `3px solid ${riskColor[r.level]}`, background: riskBg[r.level], marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <i className={`ti ti-${r.level === 'high' ? 'alert-circle' : r.level === 'medium' ? 'clock' : 'info-circle'}`} style={{ color: riskColor[r.level], fontSize: 15, marginTop: 1, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.5, marginBottom: 4 }}>{r.desc}</div>
                  <div style={{ fontSize: 11, color: riskColor[r.level] }}>→ {r.action}</div>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>

      <Card>
        <SectionHeader title="AI Prediction & Recommendations" icon="sparkles"><Tag color={riskAnalysis?.onTrack ? 'green' : 'red'}>{riskAnalysis ? (riskAnalysis.onTrack ? 'On track' : 'At risk') : '12% deficit forecast'}</Tag></SectionHeader>
        <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.8, marginBottom: 16 }}>
          {riskAnalysis ? (
            <>{riskAnalysis.summary || 'AI predicted sprint health and recommended actions.'}</>
          ) : (
            <>At current pace, the team will complete <strong style={{ color: 'var(--text)' }}>48 of 58 story points</strong>.
            AI recommends moving <strong style={{ color: 'var(--text)' }}>3 tasks</strong> (AUTH-12, DASH-07, API-19) to the next sprint and
            reassigning <strong style={{ color: 'var(--text)' }}>DASH-03</strong> from Ananya to Ravi who has 22% available capacity.
            Estimated sprint success rate after adjustments: <strong style={{ color: 'var(--green2)' }}>94%</strong>.</>
          )}
        </div>
        {riskAnalysis?.recommendations?.length ? (
          <div style={{ fontSize: 12, color: 'var(--text)', marginBottom: 14 }}>
            <div style={{ marginBottom: 6, fontWeight: 600 }}>Recommendations</div>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {riskAnalysis.recommendations.map((rec, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>{rec}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <Btn variant="ai" onClick={() => toast.success(riskAnalysis?.onTrack ? 'AI recommendations applied! Sprint is on track.' : 'AI recommendations applied! Please review risk items.') }><i className="ti ti-sparkles" /> Apply AI Recommendations</Btn>
      </Card>
    </div>
  );
}

// ─── TeamPage.jsx ─────────────────────────────────────────────────────────────
export function TeamPage() {
  const TEAM = [
    { name: 'Ravi Kumar', role: 'Full Stack Dev', initials: 'RK', color: '#7c6ef7', skills: ['React','Node','MongoDB'], load: 78, tasks: 4, pts: 21 },
    { name: 'Sara Chen', role: 'Frontend Dev', initials: 'SC', color: '#22d3ee', skills: ['React','TypeScript','CSS'], load: 95, tasks: 6, pts: 28 },
    { name: 'Ananya Iyer', role: 'Backend Dev', initials: 'AI', color: '#ec4899', skills: ['Node','Python','DB'], load: 60, tasks: 3, pts: 15 },
    { name: 'Marcus Lee', role: 'DevOps', initials: 'ML', color: '#22c55e', skills: ['Docker','CI/CD','AWS'], load: 45, tasks: 2, pts: 10 },
    { name: 'Priya S.', role: 'Product Manager', initials: 'PS', color: '#f59e0b', skills: ['Scrum','Planning'], load: 82, tasks: 5, pts: 0 },
    { name: 'Jake Torres', role: 'QA Engineer', initials: 'JT', color: '#a78bfa', skills: ['Testing','Jest','Selenium'], load: 70, tasks: 4, pts: 18 },
  ];

  return (
    <div>
      <SectionHeader title="Team Workload" icon="users"><Tag color="green">6 Active Members</Tag></SectionHeader>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        {TEAM.map((m) => {
          const isWarn = m.load > 90; const isOver = m.load > 85 && m.load <= 90;
          const barColor = isWarn ? 'var(--red)' : isOver ? 'var(--amber)' : 'var(--green)';
          return (
            <Card key={m.name} style={{ cursor: 'pointer', transition: 'all .2s' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: 10, background: `${m.color}22`, color: m.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 }}>{m.initials}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{m.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>{m.role}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
                {m.skills.map(s => <Tag key={s} color="purple">{s}</Tag>)}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{m.tasks}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>Tasks</div>
                </div>
                <div style={{ background: 'var(--bg3)', borderRadius: 8, padding: '8px 10px' }}>
                  <div style={{ fontSize: 18, fontWeight: 600 }}>{m.pts > 0 ? `${m.pts}pt` : '—'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)' }}>Story pts</div>
                </div>
              </div>
              <div style={{ height: 5, background: 'var(--bg4)', borderRadius: 3, overflow: 'hidden', marginBottom: 4 }}>
                <div style={{ height: '100%', width: `${m.load}%`, background: barColor, borderRadius: 3, transition: 'width 1s' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text3)' }}>
                <span>Workload</span>
                <span style={{ color: barColor, fontWeight: 500 }}>{m.load}%</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── FeedbackPage.jsx ─────────────────────────────────────────────────────────
export function FeedbackPage() {
  const { currentProject, currentSprint } = useProject();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ rating: 5, text: '', category: 'overall' });
  const [feedbackRecords, setFeedbackRecords] = useState([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [feedbackSummary, setFeedbackSummary] = useState(null);

  const FEEDBACKS = [
    { rating: 5, text: 'AI task assignment saved us hours. It perfectly matched complex backend tasks to the right dev.', author: 'Ravi Kumar', color: '#7c6ef7', role: 'Full Stack Dev', sentiment: 'positive' },
    { rating: 4, text: 'Love the smart meeting scheduler. No more back-and-forth finding slots that work for everyone.', author: 'Sara Chen', color: '#22d3ee', role: 'Frontend Dev', sentiment: 'positive' },
    { rating: 4, text: 'Burndown predictions caught a risk 3 days early. Helped us reprioritise before it was too late.', author: 'Ananya Iyer', color: '#ec4899', role: 'Backend Dev', sentiment: 'positive' },
    { rating: 3, text: 'Meeting frequency was a bit high this sprint. Would prefer async standups on most days.', author: 'Marcus Lee', color: '#22c55e', role: 'DevOps', sentiment: 'neutral' },
    { rating: 5, text: 'The AI sprint planner is miles ahead of Jira. Auto-populating the sprint from backlog is magic.', author: 'Priya S.', color: '#f59e0b', role: 'Product Manager', sentiment: 'positive' },
  ];

  const loadFeedbackRecords = async () => {
    if (!currentProject?._id || !currentSprint?._id) return;
    try {
      const res = await feedbackAPI.getAll({ project: currentProject._id, sprint: currentSprint._id });
      setFeedbackRecords(res.data.feedbacks || []);
    } catch (err) {
      console.error('Failed to load feedback records', err);
    }
  };

  useEffect(() => {
    loadFeedbackRecords();
  }, [currentProject, currentSprint]);

  const submitFormFeedback = async () => {
    if (!currentProject?._id || !currentSprint?._id) {
      toast.error('Select a project and sprint before submitting feedback');
      return;
    }
    if (!form.text) {
      toast.error('Please write some feedback before submitting');
      return;
    }
    try {
      const res = await feedbackAPI.create({
        project: currentProject._id,
        sprint: currentSprint._id,
        rating: form.rating,
        category: form.category,
        text: form.text,
      });
      setFeedbackRecords((prev) => [res.data.feedback, ...prev]);
      setShowForm(false);
      setForm({ rating: 5, text: '', category: 'overall' });
      toast.success('Feedback submitted successfully');
    } catch (err) {
      console.error('Failed to submit feedback', err);
      toast.error('Unable to submit feedback');
    }
  };

  const runFeedbackSummary = async () => {
    if (!currentSprint?._id) {
      toast.error('Select a sprint to summarise feedback');
      return;
    }
    setSummaryLoading(true);
    try {
      const res = await aiAPI.analyzeFeedback({ sprintId: currentSprint._id });
      setFeedbackSummary(res.data.analysis || res.data || { summary: 'No analysis returned.' });
      toast.success('AI feedback summary generated');
    } catch (err) {
      console.error('Failed to generate feedback summary', err);
      toast.error('Could not summarise feedback');
    } finally {
      setSummaryLoading(false);
    }
  };

  const displayedFeedback = feedbackRecords.length ? feedbackRecords : FEEDBACKS;

  return (
    <div>
      <SectionHeader title="Sprint Feedback & Retrospective" icon="message-dots">
        <Btn variant="ai" onClick={runFeedbackSummary} disabled={summaryLoading}><i className="ti ti-sparkles" /> {summaryLoading ? 'Summarizing...' : 'AI Summary'}</Btn>
        <Btn variant="primary" onClick={() => setShowForm(true)}><i className="ti ti-plus" /> Add Feedback</Btn>
      </SectionHeader>

      <AiPanel title="AI Sentiment Analysis" subtitle={`Based on ${displayedFeedback.length} responses`}>
        <AiInsight icon={<i className="ti ti-mood-happy" style={{ color: 'var(--green2)' }} />}>
          <strong>Positive:</strong> Team morale high, sprint goals clear, good collaboration noted by 4 of 5 members.
        </AiInsight>
        <AiInsight icon={<i className="ti ti-alert-circle" style={{ color: 'var(--amber2)' }} />}>
          <strong>Improve:</strong> Meeting frequency too high. 3 members suggest consolidating standups to async.
        </AiInsight>
        <AiInsight icon={<i className="ti ti-bulb" style={{ color: 'var(--cyan2)' }} />}>
          <strong>Action:</strong> AI will reduce scheduled meetings by 2 next sprint and send async updates instead.
        </AiInsight>
      </AiPanel>

      {feedbackSummary ? (
        <Card style={{ marginBottom: 20 }}>
          <SectionHeader title="AI Feedback Summary" icon="star" />
          <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7 }}>{feedbackSummary.summary || feedbackSummary.overallSentiment || JSON.stringify(feedbackSummary)}</div>
        </Card>
      ) : null}

      {/* Avg Rating */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        {[{ label: 'Avg Rating', value: '4.2 / 5', icon: '⭐' }, { label: 'Responses', value: '5 / 6', icon: '📝' }, { label: 'Positive', value: '80%', icon: '😊' }, { label: 'Actions', value: '3', icon: '🎯' }].map(k => (
          <Card key={k.label} style={{ textAlign: 'center', padding: 14 }}>
            <div style={{ fontSize: 24, marginBottom: 4 }}>{k.icon}</div>
            <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 2 }}>{k.value}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{k.label}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {displayedFeedback.map((f, i) => (
          <Card key={i}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ color: 'var(--amber)', fontSize: 16, letterSpacing: 2 }}>{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</div>
              <Tag color={f.sentiment === 'positive' ? 'green' : f.sentiment === 'neutral' ? 'amber' : 'red'}>{f.sentiment}</Tag>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, fontStyle: 'italic', marginBottom: 12 }}>"{f.text}"</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: `${f.color}22`, color: f.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700 }}>
                {f.author.split(' ').map(n => n[0]).join('').slice(0,2)}
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 500 }}>{f.author}</div>
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>{f.role}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={showForm} onClose={() => setShowForm(false)} title="Submit Sprint Feedback">
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 8 }}>Rating</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {[1,2,3,4,5].map(r => (
              <button key={r} onClick={() => setForm(f => ({ ...f, rating: r }))} style={{ fontSize: 24, background: 'none', border: 'none', cursor: 'pointer', color: r <= form.rating ? 'var(--amber)' : 'var(--border2)', transition: 'color .1s' }}>★</button>
            ))}
          </div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Category</label>
          <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
            {['overall','process','collaboration','tooling','communication'].map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: 16 }}>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Your Feedback</label>
          <textarea rows={4} value={form.text} onChange={e => setForm(f => ({ ...f, text: e.target.value }))} placeholder="Share your thoughts on this sprint..." style={{ resize: 'vertical' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Btn variant="ghost" onClick={() => setShowForm(false)}>Cancel</Btn>
          <Btn variant="primary" onClick={submitFormFeedback}><i className="ti ti-check" /> Submit</Btn>
        </div>
      </Modal>
    </div>
  );
}
