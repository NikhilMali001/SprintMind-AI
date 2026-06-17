const fetch = global.fetch || require('node-fetch');
(async () => {
  try {
    const base = 'http://localhost:5000/api';
    const email = 'test.user@example.com';
    const password = 'Test1234!';

    const loginRes = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const loginData = await loginRes.json();
    if (!loginData.token) throw new Error('Login failed: ' + JSON.stringify(loginData));
    const token = loginData.token;
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

    const projectsRes = await fetch(`${base}/projects`, { headers });
    const projectsData = await projectsRes.json();
    let project = (projectsData.projects || projectsData)[0];
    if (!project) {
      const createProjectRes = await fetch(`${base}/projects`, {
        method: 'POST', headers, body: JSON.stringify({ name: 'Demo Project', key: 'DEMO', description: 'Auto-created for demo' }),
      });
      const createProjectData = await createProjectRes.json();
      project = createProjectData.project || createProjectData;
    }

    const sprintsRes = await fetch(`${base}/sprints?project=${project._id}`, { headers });
    const sprintsData = await sprintsRes.json();
    let sprint = (sprintsData.sprints || sprintsData)[0];
    if (!sprint) {
      const createSprintRes = await fetch(`${base}/sprints`, {
        method: 'POST', headers, body: JSON.stringify({ project: project._id, name: 'Demo Sprint', startDate: new Date().toISOString(), endDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString() }),
      });
      const createSprintData = await createSprintRes.json();
      sprint = createSprintData.sprint || createSprintData;
    }

    const today = new Date();
    today.setHours(18, 48, 0, 0);
    const end = new Date(today.getTime() + 30 * 60000);
    const meetingPayload = {
      title: 'Demo 6:48 PM Meeting',
      type: 'planning',
      project: project._id,
      sprint: sprint._id,
      startTime: today.toISOString(),
      endTime: end.toISOString(),
      agenda: 'Demo meeting created for reminder test',
      notes: 'Show join banner at 6:48 PM',
      attendees: [],
    };

    const meetingRes = await fetch(`${base}/meetings`, {
      method: 'POST', headers, body: JSON.stringify(meetingPayload),
    });
    const meetingData = await meetingRes.json();
    console.log(JSON.stringify({ project: { id: project._id, name: project.name }, sprint: { id: sprint._id, name: sprint.name || sprint.title || 'Demo Sprint' }, meeting: meetingData }, null, 2));
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
