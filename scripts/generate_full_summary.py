#!/usr/bin/env python3
import os
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem, Preformatted
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.units import inch

root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
out_path = os.path.join(root, 'project-summary-full.pdf')

# Helper to read a file safely
def read_snippet(path, max_lines=60):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            lines = f.readlines()
        snippet = ''.join(lines[:max_lines])
        return snippet
    except Exception as e:
        return f'Unable to read {path}: {e}'

files_to_snip = [
    os.path.join(root, 'README.md'),
    os.path.join(root, 'backend', 'server.js'),
    os.path.join(root, 'frontend', 'src', 'context', 'ProjectContext.jsx'),
    os.path.join(root, 'frontend', 'src', 'components', 'layout', 'Layout.jsx'),
    os.path.join(root, 'frontend', 'src', 'pages', 'AllPages.jsx'),
    os.path.join(root, 'frontend', 'src', 'services', 'api.js'),
]

styles = getSampleStyleSheet()
try:
    styles.add(ParagraphStyle(name='TitleCenter', parent=styles['Title'], alignment=TA_CENTER, leading=28))
except Exception:
    pass
try:
    styles.add(ParagraphStyle(name='SectionHeader', parent=styles['Heading2'], spaceBefore=12, spaceAfter=6))
except Exception:
    pass
try:
    styles.add(ParagraphStyle(name='BodyText', parent=styles['Normal'], leading=14, spaceAfter=6))
except Exception:
    pass

story = []
story.append(Paragraph('SprintMind AI — Full Project Summary', styles['TitleCenter']))
story.append(Spacer(1, 0.15*inch))
story.append(Paragraph('Auto-generated summary including architecture, key files, and the working flow of the application.', styles['BodyText']))

# Overview
story.append(Paragraph('Overview', styles['SectionHeader']))
story.append(Paragraph('SprintMind AI is a MERN stack application with AI-assisted sprint planning, task assignment, meeting scheduling, and analytics. The following sections document the repo layout, backend and frontend architectures, working flow, and snippets of important files.', styles['BodyText']))

# Repo Layout
story.append(Paragraph('Repository Layout', styles['SectionHeader']))
repo_lines = [
    'backend/ — Express API, controllers, models, routes, services (AI, email, cron).',
    'frontend/ — React SPA with context providers, pages, layout, and API client.',
    'package.json — root scripts to install and run both servers together.',
]
story.append(ListFlowable([ListItem(Paragraph(l, styles['BodyText'])) for l in repo_lines], bulletType='bullet'))

# Working Flow
story.append(Paragraph('Working Flow', styles['SectionHeader']))
workflow = [
    '1. User authentication: register/login via /api/auth; JWT stored in frontend localStorage.',
    '2. Load projects: frontend requests /api/projects and stores list in ProjectContext.',
    '3. Project selection: user selects a project from topbar; ProjectContext loads sprints for that project and sets current sprint.',
    '4. Backlog & Board: users view backlog, create tasks, or move tasks into the active sprint (task API handles moves).',
    '5. AI planning: user triggers AI Plan; frontend sends projectId and sprintId to /api/ai/plan-sprint; backend calls Claude and returns assignments and a sprint goal.',
    '6. Meetings: MeetingsPage creates meetings tied to project/sprint; reminders and live notifications use frontend timers and socket events.',
    '7. Cron jobs: backend cron records daily burndown points and sends reminder emails as configured.',
]
story.append(ListFlowable([ListItem(Paragraph(l, styles['BodyText'])) for l in workflow], bulletType='bullet'))

# Key files snippets
story.append(Paragraph('Key File Snippets (first 60 lines)', styles['SectionHeader']))
for f in files_to_snip:
    story.append(Paragraph(os.path.relpath(f, root), styles['Heading3']))
    snippet = read_snippet(f)
    # Use Preformatted for code-like blocks
    story.append(Preformatted(snippet, styles['BodyText']))
    story.append(Spacer(1, 0.1*inch))

# Diagrams / Textual Flow (simple ASCII)
story.append(Paragraph('Textual Working Flow Diagram', styles['SectionHeader']))
ascii_flow = '''
[User] -> Login/Register -> [Frontend]
[Frontend] -> /api/projects -> [Backend: Projects]
[User selects project] -> ProjectContext -> load sprints -> select current sprint
[Backlog / Board] <-> Tasks API (create/move/assign)
[AI Plan] -> POST /api/ai/plan-sprint -> Claude -> plan -> Frontend shows assignments
[Meetings] -> POST /api/meetings (project,sprint,startTime...) -> Backend stores and notifies
[Cron jobs] -> record burndown, send reminders
'''
story.append(Preformatted(ascii_flow, styles['BodyText']))

story.append(Paragraph('How to Run (development)', styles['SectionHeader']))
run_cmds = [
    'npm run install:all',
    'npm run dev (from project root) — starts backend and frontend',
    'Or: cd backend && npm run dev ; cd frontend && npm start',
]
story.append(ListFlowable([ListItem(Paragraph(c, styles['BodyText'])) for c in run_cmds], bulletType='bullet'))

story.append(Paragraph('Notes and Next Steps', styles['SectionHeader']))
story.append(Paragraph('This summary was generated from repository files. If you want project-specific business context (goals, stakeholders, timeline, team members, KPIs), provide those details and I will update the PDF accordingly.', styles['BodyText']))

# Build
os.makedirs(os.path.dirname(out_path), exist_ok=True)
doc = SimpleDocTemplate(out_path, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
doc.build(story)
print('WROTE', out_path)
