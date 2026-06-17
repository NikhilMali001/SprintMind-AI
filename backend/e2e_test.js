// Use global fetch to avoid adding dependencies
(async () => {
  try {
    const base = 'http://localhost:5000/api';
    const email = 'test.user@example.com';
    const password = 'Test1234!';

    console.log('Logging in...');
    let res = await fetch(`${base}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
    });
    if (!res.ok) throw new Error('Login failed: ' + res.status);
    const loginData = await res.json();
    const token = loginData.token;
    if (!token) throw new Error('No auth token returned');
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    console.log('Fetching projects...');
    res = await fetch(`${base}/projects`, { headers });
    if (!res.ok) throw new Error('Projects fetch failed: ' + res.status);
    const projectsData = await res.json();
    let projects = projectsData.projects || projectsData || [];
    let project;
    if (!projects.length) {
      console.log('No projects found, creating one...');
      res = await fetch(`${base}/projects`, { method: 'POST', headers, body: JSON.stringify({ name: 'E2E Project', key: 'E2E', description: 'Auto-created for E2E test' }) });
      if (!res.ok) throw new Error('Project create failed: ' + res.status);
      const created = await res.json();
      project = created.project || created;
    } else {
      project = projects[0];
    }

    console.log('Fetching sprints for project', project._id);
    const sprintsUrl = new URL(`${base}/sprints`, 'http://localhost');
    sprintsUrl.searchParams.append('project', project._id);
    res = await fetch(sprintsUrl.toString(), { headers });
    if (!res.ok) throw new Error('Sprints fetch failed: ' + res.status);
    const sprintsData = await res.json();
    let sprint = (sprintsData.sprints && sprintsData.sprints[0]) || (sprintsData && sprintsData[0]);

    if (!sprint) {
      console.log('No sprint found, creating one...');
      res = await fetch(`${base}/sprints`, { method: 'POST', headers, body: JSON.stringify({ project: project._id, name: 'E2E Test Sprint', startDate: new Date(), endDate: new Date(Date.now() + 7 * 24 * 3600 * 1000) }) });
      if (!res.ok) throw new Error('Sprint create failed: ' + res.status);
      const createData = await res.json();
      sprint = createData.sprint || createData;
    }

    console.log('Using project', project._id, 'sprint', sprint._id);

    console.log('Ensuring backlog tasks exist for planning...');
    let backlogRes = await fetch(`${base}/tasks?project=${project._id}&status=backlog`, { headers });
    if (!backlogRes.ok) throw new Error('Backlog fetch failed: ' + backlogRes.status);
    const backlogData = await backlogRes.json();
    const backlogTasks = backlogData.tasks || backlogData || [];
    if (!backlogTasks.length) {
      console.log('Creating sample backlog tasks for AI planning...');
      const createNames = ['Feature discovery workflow', 'AI planner integration', 'Sprint review dashboard'];
      for (const title of createNames) {
        await fetch(`${base}/tasks`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ title, project: project._id, description: 'Auto-created backlog task for E2E', storyPoints: 5, status: 'backlog' }),
        });
      }
    }

    console.log('Calling AI plan-sprint...');
    res = await fetch(`${base}/ai/plan-sprint`, { method: 'POST', headers, body: JSON.stringify({ projectId: project._id, sprintId: sprint._id, sprintCapacity: 60 }) });
    const planData = await res.json();
    console.log('Plan response:', !!planData.plan, 'tasks:', planData.plan?.selectedTasks?.length || 0);

    console.log('Checking for tasks to submit feedback...');
    const tasksUrl = new URL(`${base}/tasks`, 'http://localhost');
    tasksUrl.searchParams.append('project', project._id);
    tasksUrl.searchParams.append('sprint', sprint._id);
    res = await fetch(tasksUrl.toString(), { headers });
    if (!res.ok) throw new Error('Tasks fetch failed: ' + res.status);
    const tasksData = await res.json();
    let tasks = tasksData.tasks || tasksData || [];
    if (!tasks.length) {
      console.log('No tasks found for current sprint/project, creating sample tasks...');
      const createNames = ['E2E feedback task 1', 'E2E feedback task 2'];
      for (const title of createNames) {
        const createRes = await fetch(`${base}/tasks`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ title, project: project._id, sprint: sprint._id, description: 'Auto-created for feedback loop', storyPoints: 5 }),
        });
        if (!createRes.ok) throw new Error('Task create failed: ' + createRes.status);
        const createdData = await createRes.json();
        tasks.push(createdData.task || createdData);
      }
    }

    if (tasks.length) {
      const feedbackPayload = tasks.slice(0, 2).map((task, index) => ({
        taskId: task._id,
        accepted: index === 0,
        rating: index === 0 ? 5 : 3,
        comment: index === 0 ? `This assignment looks good for ${task.title}` : `Please re-evaluate ${task.title}`,
      }));
      res = await fetch(`${base}/ai/assignment-feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ feedbacks: feedbackPayload }),
      });
      const feedbackData = await res.json();
      if (!res.ok) throw new Error(`Assignment feedback failed: ${res.status} ${JSON.stringify(feedbackData)}`);
      console.log('Assignment feedback submitted:', feedbackData.savedCount || 0, 'analysis:', feedbackData.analysis?.summary || 'none');
    }

    console.log('Calling AI schedule-meetings...');
    res = await fetch(`${base}/ai/schedule-meetings`, { method: 'POST', headers, body: JSON.stringify({ projectId: project._id, sprintId: sprint._id }) });
    const schedData = await res.json();
    console.log('Scheduled meetings:', (schedData.meetings || []).length);

    console.log('E2E test completed successfully');
  } catch (err) {
    console.error('E2E error:', err.message || err);
    process.exit(1);
  }
})();
