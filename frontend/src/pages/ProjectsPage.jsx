import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Card, SectionHeader, Btn, Modal, Empty } from '../components/layout/UI';
import { useProject } from '../context/ProjectContext';

const defaultForm = {
  name: '',
  key: '',
  description: '',
  methodology: 'scrum',
  sprintDuration: 14,
};

export default function ProjectsPage() {
  const { projects, currentProject, selectProject, createProject } = useProject();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!projects.length) return;
    // keep the page reactive when project list is loaded elsewhere
  }, [projects.length]);

  const handleCreateProject = async () => {
    if (!form.name || !form.key) {
      toast.error('Project name and key are required');
      return;
    }

    setSaving(true);
    try {
      await createProject(form);
      toast.success('Project created and selected');
      setShowCreate(false);
      setForm(defaultForm);
      navigate('/dashboard');
    } catch (err) {
      toast.error('Unable to create project');
      console.error('ProjectsPage: create project failed', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <SectionHeader title="Projects" icon="folder">
        <Btn variant="primary" onClick={() => setShowCreate(true)}>
          <i className="ti ti-plus" /> New Project
        </Btn>
      </SectionHeader>

      {projects.length === 0 ? (
        <Empty message="No projects available yet. Create a new project to get started." />
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {projects.map((project) => (
            <Card key={project._id} style={{ border: project._id === currentProject?._id ? '1px solid var(--purple)' : undefined }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>{project.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>{project.description || 'No description available.'}</div>
                </div>
                <Btn variant="ghost" onClick={() => { selectProject(project); navigate('/dashboard'); }}>
                  Select
                </Btn>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New Project">
        <div style={{ display: 'grid', gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Project Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Enter a project name"
              style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Project Key</label>
            <input
              value={form.key}
              onChange={(e) => setForm((prev) => ({ ...prev, key: e.target.value }))}
              placeholder="PROJ123"
              style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6, display: 'block' }}>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Describe the project"
              rows={4}
              style={{ width: '100%', padding: 12, borderRadius: 12, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <Btn variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Btn>
            <Btn variant="primary" onClick={handleCreateProject} disabled={saving}>
              {saving ? 'Saving...' : 'Create Project'}
            </Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
