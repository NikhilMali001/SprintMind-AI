const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const MODEL = 'claude-sonnet-4-20250514';

// ─── 1. AI SPRINT PLANNER ────────────────────────────────────────────────────
// Given backlog tasks + team data → returns recommended sprint tasks + assignments
const planSprint = async ({ backlogTasks, teamMembers, sprintCapacity, sprintGoal, velocityHistory }) => {
  const prompt = `You are an expert Agile coach and sprint planner AI.

## Team Members
${teamMembers.map(m => `- ${m.name} (${m.role}) | Skills: ${m.skills.join(', ')} | Available capacity: ${m.availablePoints} story points`).join('\n')}

## Velocity History (last 5 sprints)
${(velocityHistory||[]).map((v, i) => `Sprint ${i + 1}: ${v} pts`).join(', ')}

## Sprint Capacity: ${sprintCapacity} story points
## Sprint Goal: ${sprintGoal || 'Not specified'}

## Backlog Tasks (ordered by priority)
${(backlogTasks||[]).map(t => `- [${t._id}] "${t.title}" | ${t.storyPoints||0}pts | Priority: ${t.priority} | Skills needed: ${(t.requiredSkills || []).join(', ') || 'general'}`).join('\n')}

## Your Task
1. Select tasks from the backlog that best fit the sprint capacity (do not exceed by more than 5%)
2. Assign each selected task to the most suitable team member based on skills, workload balance, and capacity
3. Generate a clear sprint goal
4. Identify any risks

Respond ONLY with this exact JSON (no markdown, no preamble):
{
  "sprintGoal": "string",
  "selectedTasks": [
    {
      "taskId": "string",
      "assigneeId": "string",
      "reason": "string (1 sentence why this person)",
      "confidenceScore": 0-100
    }
  ],
  "totalPoints": number,
  "risks": ["risk1", "risk2"],
  "summary": "string (2-3 sentences)"
}`;

  // Try AI first, but provide a deterministic fallback for reliable E2E tests and offline mode
  try {
    const response = await client.messages.create({ model: MODEL, max_tokens: 1500, messages: [{ role: 'user', content: prompt }] });
    const text = response.content[0].text.trim();
    try {
      const parsed = JSON.parse(text);
      if (parsed && Array.isArray(parsed.selectedTasks) && parsed.selectedTasks.length) return parsed;
      // if parsed but empty, fall through to deterministic fallback
    } catch (parseErr) {
      console.warn('AI planner returned non-JSON or unparsable result, falling back:', parseErr.message);
    }
  } catch (aiErr) {
    console.warn('AI planner error, using fallback planner:', aiErr.message);
  }

  // Deterministic fallback planner: greedy by priority and simple skill match
  const priorityScore = (p) => (p === 'high' ? 3 : p === 'medium' ? 2 : 1);
  const backlog = (backlogTasks || []).slice().sort((a, b) => (priorityScore(b.priority || 'low') - priorityScore(a.priority || 'low')) || ((b.storyPoints||0) - (a.storyPoints||0)));

  let remaining = sprintCapacity || 60;
  const selected = [];

  for (const t of backlog) {
    const pts = t.storyPoints || 1;
    if (pts > remaining + Math.ceil(0.05 * sprintCapacity)) continue;

    // find best team member: skills intersection + availablePoints
    let best = null; let bestScore = -1;
    for (const m of teamMembers) {
      const skillMatch = (t.requiredSkills || []).filter(s => (m.skills || []).map(x => x.toLowerCase()).includes((s||'').toLowerCase())).length;
      const avail = m.availablePoints || 0;
      const score = (skillMatch * 10) + Math.max(0, avail);
      if (score > bestScore) { bestScore = score; best = m; }
    }
    const assigneeId = best ? best._id : (teamMembers[0] && teamMembers[0]._id) || null;
    const reason = best ? `Auto-assigned to ${best.name} by fallback heuristic (skill match ${Math.max(0,(bestScore - (best.availablePoints||0))/10)})` : 'Auto-assigned by fallback';
    const confidence = Math.min(95, 60 + Math.floor((bestScore || 0) / 5));

    selected.push({ taskId: t._id.toString(), assigneeId: assigneeId ? assigneeId.toString() : null, reason, confidenceScore: confidence });
    remaining -= pts;
    if (remaining <= 0) break;
  }

  return {
    sprintGoal: sprintGoal || 'Deliver highest priority items',
    selectedTasks: selected,
    totalPoints: (sprintCapacity || 60) - remaining,
    risks: [],
    summary: 'Fallback plan generated using deterministic heuristics.'
  };
};

// ─── 2. AI TASK ASSIGNMENT ────────────────────────────────────────────────────
// Assign a single unassigned task to the best team member
const assignTask = async ({ task, teamMembers, existingAssignments }) => {
  const prompt = `You are an AI sprint planner specialising in smart task assignment.

## Task to Assign
- Title: "${task.title}"
- Description: "${task.description || 'N/A'}"
- Story Points: ${task.storyPoints}
- Required Skills: ${(task.requiredSkills || []).join(', ') || 'general'}
- Priority: ${task.priority}

## Available Team Members
${teamMembers.map(m => `
- ID: ${m._id}
  Name: ${m.name} | Role: ${m.role}
  Skills: ${m.skills.join(', ')}
  Current Load: ${m.currentLoad} pts | Capacity: ${m.capacity} pts
  Existing Tasks This Sprint: ${(existingAssignments[m._id] || []).join(', ') || 'none'}
`).join('')}

Select the BEST assignee. Respond ONLY with JSON:
{
  "assigneeId": "string",
  "reason": "string (1-2 sentences)",
  "confidenceScore": 0-100,
  "alternativeId": "string (second best)"
}`;

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }],
  });

  return JSON.parse(response.content[0].text.trim());
};

// ─── 3. SMART MEETING SCHEDULER ───────────────────────────────────────────────
const scheduleMeetings = async ({ sprint, teamAvailability, existingMeetings, meetingTypes }) => {
  const prompt = `You are an AI meeting scheduler for an Agile team.

## Sprint Details
- Name: ${sprint.name}
- Start: ${sprint.startDate}
- End: ${sprint.endDate}
- Duration: ${sprint.sprintDuration || 14} days

## Team Availability Windows (UTC)
${teamAvailability.map(m => `- ${m.name}: Available ${m.availableHours} (timezone: ${m.timezone || 'UTC+5:30'})`).join('\n')}

## Existing Meetings
${existingMeetings.length ? existingMeetings.map(m => `- ${m.title}: ${m.startTime}`).join('\n') : 'None'}

## Required Meeting Types
${meetingTypes.join(', ')}

Schedule all required Agile ceremonies + daily standups. Avoid conflicts. Find slots where all (or max) attendees are free.

Respond ONLY with JSON array:
[
  {
    "title": "string",
    "type": "standup|planning|review|retrospective|grooming",
    "startTime": "ISO8601",
    "endTime": "ISO8601",
    "recurring": { "enabled": boolean, "frequency": "daily|weekly" },
    "attendeeRoles": ["all" or specific roles],
    "reason": "string"
  }
]`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].text.trim().replace(/```json|```/g, '');
    return JSON.parse(text);
  } catch (err) {
    console.warn('AI scheduler failed, using deterministic fallback:', err.message);
  }

  const start = new Date(sprint.startDate);
  const end = new Date(sprint.endDate);
  const dayMs = 24 * 60 * 60 * 1000;
  const days = Math.max(1, Math.round((end - start) / dayMs));
  const at = (date, hours, minutes) => {
    const d = new Date(date);
    d.setUTCHours(hours, minutes, 0, 0);
    return d.toISOString();
  };

  const schedule = [];
  for (let i = 0; i < Math.min(5, days); i += 1) {
    const day = new Date(start.getTime() + i * dayMs);
    schedule.push({
      title: 'Daily Standup',
      type: 'standup',
      startTime: at(day, 9, 15),
      endTime: at(day, 9, 30),
      recurring: { enabled: true, frequency: 'daily' },
      attendeeRoles: ['all'],
      reason: 'Regular team sync for the sprint',
    });
  }

  schedule.push({
    title: 'Sprint Planning',
    type: 'planning',
    startTime: at(start, 10, 0),
    endTime: at(start, 11, 0),
    recurring: { enabled: false, frequency: 'weekly' },
    attendeeRoles: ['all'],
    reason: 'Sprint planning to align the team',
  });

  const midPoint = new Date(start.getTime() + Math.floor(days / 2) * dayMs);
  schedule.push({
    title: 'Backlog Grooming',
    type: 'grooming',
    startTime: at(midPoint, 11, 0),
    endTime: at(midPoint, 12, 0),
    recurring: { enabled: false, frequency: 'weekly' },
    attendeeRoles: ['all'],
    reason: 'Mid-sprint backlog refinement',
  });

  schedule.push({
    title: 'Sprint Review',
    type: 'review',
    startTime: at(new Date(end.getTime() - dayMs), 15, 0),
    endTime: at(new Date(end.getTime() - dayMs), 16, 0),
    recurring: { enabled: false, frequency: 'weekly' },
    attendeeRoles: ['all'],
    reason: 'Review sprint progress and demos',
  });

  schedule.push({
    title: 'Sprint Retrospective',
    type: 'retrospective',
    startTime: at(end, 16, 0),
    endTime: at(end, 17, 0),
    recurring: { enabled: false, frequency: 'weekly' },
    attendeeRoles: ['all'],
    reason: 'Reflect on improvements for the next sprint',
  });

  return schedule;
};

// ─── 4. BURNDOWN PREDICTION & RISK ANALYSIS ───────────────────────────────────
const analyzeRisks = async ({ sprint, burndownData, tasks, teamLoad }) => {
  const prompt = `You are an Agile risk analyst AI.

## Sprint: ${sprint.name}
- Start: ${sprint.startDate} | End: ${sprint.endDate}
- Planned: ${sprint.plannedPoints} pts | Completed: ${sprint.completedPoints} pts
- Days remaining: ${sprint.daysRemaining}

## Burndown Trend
${burndownData.map(p => `${new Date(p.date).toLocaleDateString()}: ${p.remainingPoints} pts remaining`).join('\n')}

## Task Status
- Blocked: ${tasks.filter(t => t.blockedBy?.length > 0).length}
- In Progress: ${tasks.filter(t => t.status === 'in-progress').length}
- Not Started: ${tasks.filter(t => t.status === 'todo' || t.status === 'backlog').length}
- Done: ${tasks.filter(t => t.status === 'done').length}

## Team Load
${teamLoad.map(m => `- ${m.name}: ${m.currentLoad}/${m.capacity} pts (${Math.round(m.currentLoad/m.capacity*100)}%)`).join('\n')}

Analyse sprint health and predict completion. Respond ONLY with JSON:
{
  "predictedCompletionPercent": number,
  "onTrack": boolean,
  "risks": [
    { "level": "high|medium|low", "title": "string", "description": "string", "action": "string" }
  ],
  "recommendations": ["string"],
  "summary": "string"
}`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    });
    return JSON.parse(response.content[0].text.trim());
  } catch (err) {
    console.warn('AI risk analysis failed, using fallback:', err.message);
  }

  const blockedCount = tasks.filter(t => t.blockedBy?.length > 0).length;
  const notStarted = tasks.filter(t => t.status === 'todo' || t.status === 'backlog').length;
  const completionPercent = Math.max(20, Math.min(95, Math.round(100 - (notStarted * 4) - (blockedCount * 8))));
  return {
    predictedCompletionPercent: completionPercent,
    onTrack: completionPercent >= 70,
    risks: [
      {
        level: blockedCount > 2 ? 'high' : notStarted > 5 ? 'medium' : 'low',
        title: blockedCount > 2 ? 'Blocking dependencies' : 'Backlog uncertainty',
        description: blockedCount > 2 ? `${blockedCount} blocked tasks may delay delivery` : `${notStarted} items remain unstarted`,
        action: blockedCount > 2 ? 'Resolve blockers and reassign work' : 'Focus team on top priorities',
      },
    ],
    recommendations: [
      blockedCount > 2 ? 'Resolve blocked tasks immediately' : 'Refine top-priority backlog items',
    ],
    summary: `Fallback risk analysis estimates ${completionPercent}% completion with ${blockedCount} blocked tasks and ${notStarted} unstarted tasks.`, 
  };
};

// ─── 5. SPRINT FEEDBACK ANALYSIS ─────────────────────────────────────────────
const analyzeFeedback = async (feedbackList) => {
  const prompt = `You are an Agile retrospective facilitator AI.

## Sprint Feedback (${feedbackList.length} responses)
${feedbackList.map((f, i) => `${i + 1}. Rating: ${f.rating}/5 | "${f.text}"`).join('\n')}

Analyse the feedback, identify patterns, and generate actionable insights.
Respond ONLY with JSON:
{
  "overallSentiment": "positive|neutral|negative",
  "avgRating": number,
  "positiveThemes": ["string"],
  "improvementAreas": ["string"],
  "actionItems": ["string"],
  "aiSummary": "string (3-4 sentences)"
}`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    });
    return JSON.parse(response.content[0].text.trim());
  } catch (err) {
    console.warn('AI feedback analysis failed, using fallback:', err.message);
  }

  const avgRating = feedbackList.reduce((sum, f) => sum + (f.rating || 3), 0) / Math.max(1, feedbackList.length);
  const sentiment = avgRating >= 4 ? 'positive' : avgRating >= 3 ? 'neutral' : 'negative';
  const positiveThemes = feedbackList.filter((f) => (f.rating || 0) >= 4).map((f) => f.text).slice(0, 3);
  const improvementAreas = feedbackList.filter((f) => (f.rating || 0) <= 3).map((f) => f.text).slice(0, 3);

  return {
    overallSentiment: sentiment,
    avgRating: Number(avgRating.toFixed(1)),
    positiveThemes: positiveThemes.length ? positiveThemes : ['More clarity on assignments'],
    improvementAreas: improvementAreas.length ? improvementAreas : ['Provide clearer task expectations'],
    actionItems: ['Collect follow-up details on low-rated assignments', 'Review assignment decisions with the team'],
    aiSummary: `Fallback analysis: average rating is ${avgRating.toFixed(1)}. ${sentiment === 'positive' ? 'The feedback is generally positive.' : sentiment === 'neutral' ? 'Feedback is mixed.' : 'Improvements are recommended.'}`,
  };
};

module.exports = { planSprint, assignTask, scheduleMeetings, analyzeRisks, analyzeFeedback };
