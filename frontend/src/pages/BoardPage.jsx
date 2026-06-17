import React, { useState, useEffect } from 'react';
import { DndContext, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SectionHeader, Tag, Btn, Modal, Spinner } from '../components/layout/UI';
import { taskAPI } from '../services/api';
import toast from 'react-hot-toast';

const COLUMNS = [
  { id: 'backlog', label: 'Backlog', color: '#5a6080' },
  { id: 'todo', label: 'To Do', color: '#7c6ef7' },
  { id: 'in-progress', label: 'In Progress', color: '#22d3ee' },
  { id: 'review', label: 'Review', color: '#f59e0b' },
  { id: 'done', label: 'Done', color: '#22c55e' },
];

const PRIORITY_COLOR = { critical: 'red', high: 'amber', medium: 'purple', low: 'green' };
const TYPE_ICON = { story: 'book', bug: 'bug', task: 'checkbox', epic: 'bolt', spike: 'flask' };

const DEMO_TASKS = [
  { _id: '1', title: 'AI task assignment engine v2', status: 'in-progress', priority: 'high', type: 'story', storyPoints: 13, assignee: { name: 'Ravi Kumar', initials: 'RK' }, aiAssigned: true, labels: ['AI'] },
  { _id: '2', title: 'Sprint burndown chart component', status: 'in-progress', priority: 'medium', type: 'story', storyPoints: 5, assignee: { name: 'Sara Chen', initials: 'SC' }, aiAssigned: true, labels: ['Frontend'] },
  { _id: '3', title: 'Meeting conflict resolver', status: 'in-progress', priority: 'high', type: 'task', storyPoints: 8, assignee: { name: 'Ananya Iyer', initials: 'AI' }, aiAssigned: true, labels: ['AI'] },
  { _id: '4', title: 'WebSocket real-time updates', status: 'review', priority: 'medium', type: 'story', storyPoints: 8, assignee: { name: 'Marcus Lee', initials: 'ML' }, aiAssigned: false, labels: ['Backend'] },
  { _id: '5', title: 'Team velocity analytics API', status: 'review', priority: 'low', type: 'task', storyPoints: 5, assignee: { name: 'Ananya Iyer', initials: 'AI' }, aiAssigned: false, labels: ['API'] },
  { _id: '6', title: 'Project setup & CI/CD pipeline', status: 'done', priority: 'high', type: 'task', storyPoints: 3, assignee: { name: 'Marcus Lee', initials: 'ML' }, aiAssigned: false, labels: ['DevOps'] },
  { _id: '7', title: 'User auth & JWT middleware', status: 'done', priority: 'critical', type: 'story', storyPoints: 5, assignee: { name: 'Ravi Kumar', initials: 'RK' }, aiAssigned: false, labels: ['Auth'] },
  { _id: '8', title: 'MongoDB schema design', status: 'done', priority: 'medium', type: 'task', storyPoints: 3, assignee: { name: 'Ananya Iyer', initials: 'AI' }, aiAssigned: false, labels: ['DB'] },
  { _id: '9', title: 'OAuth2 Google SSO integration', status: 'backlog', priority: 'high', type: 'story', storyPoints: 8, assignee: null, aiAssigned: false, labels: ['Auth'] },
  { _id: '10', title: 'Responsive mobile layout', status: 'todo', priority: 'medium', type: 'story', storyPoints: 5, assignee: { name: 'Sara Chen', initials: 'SC' }, aiAssigned: false, labels: ['UI'] },
];

function TaskCard({ task, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task._id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}
      onClick={() => onClick(task)}
      style={{ ...style, background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 10, padding: '11px 12px', cursor: 'pointer', transition: 'all .15s', marginBottom: 8, position: 'relative' }}
      onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.transform = (CSS.Transform.toString(transform) || '') + ' translateY(-1px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = CSS.Transform.toString(transform) || ''; }}
    >
      {task.aiAssigned && (
        <span style={{ position: 'absolute', top: 8, right: 8, fontSize: 9, color: 'var(--purple2)', background: 'rgba(124,110,247,.15)', padding: '1px 5px', borderRadius: 8, border: '1px solid rgba(124,110,247,.2)' }}>✦ AI</span>
      )}
      <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 8, paddingRight: task.aiAssigned ? 36 : 0, lineHeight: 1.4 }}>{task.title}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
        <Tag color={PRIORITY_COLOR[task.priority]}>{task.priority}</Tag>
        {task.labels?.map(l => <Tag key={l} color="cyan">{l}</Tag>)}
        <span style={{ fontFamily: 'DM Mono,monospace', fontSize: 10, color: 'var(--text3)', background: 'var(--bg4)', padding: '1px 5px', borderRadius: 5, marginLeft: 'auto' }}>{task.storyPoints}pt</span>
        {task.assignee && (
          <div style={{ width: 22, height: 22, borderRadius: 6, background: 'var(--purple3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700 }}>
            {task.assignee.name?.split(' ').map(n => n[0]).join('').slice(0,2)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function BoardPage() {
  const [tasks, setTasks] = useState(DEMO_TASKS);
  const [selected, setSelected] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragEnd = async ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const task = tasks.find(t => t._id === active.id);
    const targetCol = COLUMNS.find(c => c.id === over.id);
    if (!task || !targetCol) return;

    setTasks(prev => prev.map(t => t._id === active.id ? { ...t, status: targetCol.id } : t));
    try {
      // await taskAPI.move(active.id, { status: targetCol.id });
      toast.success(`Moved to ${targetCol.label}`);
    } catch { toast.error('Failed to move task'); }
  };

  const colTasks = (colId) => tasks.filter(t => t.status === colId);

  return (
    <div>
      <SectionHeader title="Sprint 24 — Kanban Board" icon="layout-kanban">
        <Btn variant="ghost"><i className="ti ti-filter" /> Filter</Btn>
        <Btn variant="ai" onClick={() => toast.success('AI sorted tasks by priority and skill match!')}><i className="ti ti-sparkles" /> AI Sort</Btn>
        <Btn variant="primary" onClick={() => { setSelected(null); setShowModal(true); }}><i className="ti ti-plus" /> Add Task</Btn>
      </SectionHeader>

      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, alignItems: 'start' }}>
          {COLUMNS.map(col => (
            <div key={col.id} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: col.color }} />
                  {col.label}
                </div>
                <span style={{ fontSize: 11, color: 'var(--text3)', background: 'var(--bg3)', padding: '1px 7px', borderRadius: 10 }}>{colTasks(col.id).length}</span>
              </div>
              <div style={{ padding: 10, minHeight: 200 }}>
                <SortableContext items={colTasks(col.id).map(t => t._id)} strategy={verticalListSortingStrategy}>
                  {colTasks(col.id).map(task => (
                    <TaskCard key={task._id} task={task} onClick={(t) => { setSelected(t); setShowModal(true); }} />
                  ))}
                </SortableContext>
              </div>
              <button onClick={() => { setSelected({ status: col.id }); setShowModal(true); }}
                style={{ margin: '0 10px 10px', padding: 7, width: 'calc(100% - 20px)', borderRadius: 8, fontSize: 12, color: 'var(--text3)', border: '1px dashed var(--border)', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <i className="ti ti-plus" style={{ fontSize: 13 }} /> Add task
              </button>
            </div>
          ))}
        </div>
      </DndContext>

      {/* Task Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={selected?._id && !selected.status?.length < 5 ? 'Task Details' : 'New Task'}>
        <TaskForm task={selected} onClose={() => setShowModal(false)} onSave={(t) => {
          if (t._id) setTasks(prev => prev.map(p => p._id === t._id ? t : p));
          else setTasks(prev => [...prev, { ...t, _id: Date.now().toString() }]);
          setShowModal(false);
          toast.success(t._id ? 'Task updated!' : 'Task created!');
        }} />
      </Modal>
    </div>
  );
}

function TaskForm({ task, onClose, onSave }) {
  const [form, setForm] = useState({ title: '', description: '', priority: 'medium', type: 'story', storyPoints: 3, status: 'backlog', labels: [], ...task });

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Title *</label>
        <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Task title..." />
      </div>
      <div style={{ marginBottom: 12 }}>
        <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Description</label>
        <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} placeholder="Describe the task..." style={{ resize: 'vertical' }} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
        <div>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Priority</label>
          <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
            {['critical','high','medium','low'].map(p => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Type</label>
          <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
            {['story','bug','task','epic','spike'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>Story Points</label>
          <input type="number" min={0} max={100} value={form.storyPoints} onChange={e => setForm(f => ({ ...f, storyPoints: +e.target.value }))} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
        <Btn variant="primary" onClick={() => onSave(form)}><i className="ti ti-check" /> {form._id ? 'Update' : 'Create'} Task</Btn>
      </div>
    </div>
  );
}
