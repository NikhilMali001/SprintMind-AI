import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { projectAPI, sprintAPI } from '../services/api';

const ProjectContext = createContext(null);

export const ProjectProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [currentSprint, setCurrentSprint] = useState(null);

  const selectProject = async (project) => {
    const normalizedProject = project ? { ...project, _id: String(project._id || project.id) } : null;
    setCurrentProject(normalizedProject);
    if (normalizedProject?.currentSprint) {
      setCurrentSprint({ ...normalizedProject.currentSprint, _id: String(normalizedProject.currentSprint._id || normalizedProject.currentSprint.id) });
      return;
    }

    if (!normalizedProject?._id) {
      setCurrentSprint(null);
      return;
    }

    try {
      const sprintRes = await sprintAPI.getAll(normalizedProject._id);
      const sprints = (sprintRes.data?.sprints || []).map((sprint) => ({
        ...sprint,
        _id: String(sprint._id || sprint.id),
      }));
      setCurrentSprint(sprints[0] || null);
    } catch (err) {
      console.error('ProjectContext: failed to load sprints for selected project', err?.message || err);
      setCurrentSprint(null);
    }
  };

  const createProject = async (projectData) => {
    try {
      const response = await projectAPI.create(projectData);
      const created = response.data?.project;
      if (!created) throw new Error('Project creation failed');

      const normalizedProject = {
        ...created,
        _id: String(created._id || created.id),
        currentSprint: created.currentSprint ? { ...created.currentSprint, _id: String(created.currentSprint._id || created.currentSprint.id) } : null,
      };

      const updatedProjects = [normalizedProject, ...projects];
      setProjects(updatedProjects);
      await selectProject(normalizedProject);
      return normalizedProject;
    } catch (err) {
      console.error('ProjectContext: failed to create project', err?.message || err);
      throw err;
    }
  };

  useEffect(() => {
    let mounted = true;
    const loadProjects = async () => {
      if (authLoading) return;
      if (!user) {
        setProjects([]);
        setCurrentProject(null);
        setCurrentSprint(null);
        return;
      }

      try {
        const res = await projectAPI.getAll();
        const loaded = (res.data?.projects || []).map((project) => ({
          ...project,
          _id: String(project._id || project.id),
          currentSprint: project.currentSprint ? { ...project.currentSprint, _id: String(project.currentSprint._id || project.currentSprint.id) } : project.currentSprint,
        }));
        if (!mounted) return;
        setProjects(loaded);
        if (!currentProject && loaded.length) {
          await selectProject(loaded[0]);
        }
      } catch (err) {
        if (!mounted) return;
        console.error('ProjectContext: failed to load projects', err.message);
        setProjects([]);
        setCurrentProject(null);
        setCurrentSprint(null);
      }
    };

    loadProjects();
    return () => { mounted = false; };
  }, [authLoading, user]);

  return (
    <ProjectContext.Provider value={{ projects, currentProject, currentSprint, selectProject, createProject, setCurrentProject, setCurrentSprint }}>
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used inside ProjectProvider');
  return ctx;
};
