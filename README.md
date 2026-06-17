# ⚡ SprintMind AI — Intelligent Sprint Planner

> A full-stack MERN application with Claude AI integration for automatic sprint planning, smart task assignment, meeting scheduling, burndown prediction, risk alerts, and sprint feedback analysis.

---

## 🗂️ Project Structure

```
sprintmind/
├── backend/                        # Node.js + Express API
│   ├── controllers/
│   │   ├── auth.controller.js      # Register, login, JWT
│   │   ├── ai.controller.js        # All AI endpoints
│   │   ├── sprint.controller.js    # Sprint CRUD + burndown
│   │   └── task.controller.js      # Task CRUD + bulk assign
│   ├── middleware/
│   │   ├── auth.middleware.js      # JWT protect + role guard
│   │   └── error.middleware.js     # Global error handler
│   ├── models/
│   │   ├── User.model.js           # Users with skills & capacity
│   │   ├── Project.model.js        # Projects with members
│   │   ├── Sprint.model.js         # Sprints with burndown data
│   │   ├── Task.model.js           # Tasks with AI assignment fields
│   │   ├── Meeting.model.js        # Meetings with AI scheduling
│   │   └── Feedback.model.js       # Sprint retrospective feedback
│   ├── routes/                     # Express routers
│   ├── services/
│   │   ├── ai.service.js           # 🤖 Anthropic Claude API integration
│   │   ├── cron.service.js         # Scheduled jobs (burndown, reminders)
│   │   └── email.service.js        # Nodemailer email service
│   ├── .env.example
│   ├── package.json
│   └── server.js                   # Entry point + Socket.io
│
├── frontend/                       # React 18 SPA
│   ├── public/index.html
│   └── src/
│       ├── components/
│       │   └── layout/
│       │       ├── Layout.jsx      # Sidebar + topbar shell
│       │       ├── Layout.module.css
│       │       └── UI.jsx          # Shared components (Card, Btn, Tag, Modal…)
│       ├── context/
│       │   ├── AuthContext.jsx     # JWT auth state
│       │   └── ProjectContext.jsx  # Active project/sprint state
│       ├── hooks/
│       │   └── useSocket.js        # Socket.io real-time hook
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   ├── DashboardPage.jsx   # KPIs, AI insights, velocity chart
│       │   ├── BoardPage.jsx       # Kanban with drag-and-drop (@dnd-kit)
│       │   ├── BacklogPage.jsx     # Backlog with AI sprint planner modal
│       │   ├── AIAssignPage.jsx    # AI task assignment with confidence scores
│       │   ├── MeetingsPage.jsx    # Smart meeting scheduler
│       │   ├── AnalyticsPage.jsx   # Burndown chart + risk alerts
│       │   ├── TeamPage.jsx        # Team workload & skills
│       │   └── FeedbackPage.jsx    # Sprint feedback + sentiment analysis
│       ├── services/api.js         # Axios + all API helpers
│       ├── App.jsx                 # Router setup
│       └── index.js
│
└── package.json                    # Root — concurrently dev script
```

---

## 🚀 Step-by-Step Setup Guide

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | v18 or higher | https://nodejs.org |
| MongoDB | v6+ (local) or Atlas | https://mongodb.com |
| npm | v9+ | Comes with Node |
| Git | any | https://git-scm.com |

---

### STEP 1 — Clone / Extract the Project

```bash
# If using the zip:
unzip sprintmind-ai.zip
cd sprintmind
```

---

### STEP 2 — Get Your Anthropic API Key

1. Go to https://console.anthropic.com
2. Click **API Keys** → **Create Key**
3. Copy the key — you'll need it in Step 4

---

### STEP 3 — Set Up MongoDB

**Option A — Local MongoDB:**
```bash
# macOS
brew tap mongodb/brew && brew install mongodb-community && brew services start mongodb-community

# Ubuntu
sudo apt install mongodb && sudo systemctl start mongod

# Windows — download installer from mongodb.com
```

**Option B — MongoDB Atlas (free cloud):**
1. Go to https://cloud.mongodb.com → Create free cluster
2. Click **Connect** → **Drivers** → copy the connection string
3. Replace `<password>` in the string with your DB password

---

### STEP 4 — Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in:

```env
PORT=5000
NODE_ENV=development

# Local MongoDB:
MONGO_URI=mongodb://localhost:27017/sprintmind
# OR Atlas:
MONGO_URI=mongodb+srv://youruser:yourpass@cluster.mongodb.net/sprintmind

JWT_SECRET=pick_any_long_random_string_here_abc123xyz
JWT_EXPIRES_IN=7d

# Your Anthropic key from Step 2:
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx

# Email (optional — for meeting reminders):
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=youremail@gmail.com
EMAIL_PASS=your_gmail_app_password

CLIENT_URL=http://localhost:3000
```

> **Gmail app password:** Go to Google Account → Security → 2-Step Verification → App Passwords → Generate

---

### STEP 5 — Install All Dependencies

From the **root** `sprintmind/` folder:

```bash
npm run install:all
```

This installs root deps + backend deps + frontend deps in one command.

**OR manually:**
```bash
# Root
npm install

# Backend
cd backend && npm install

# Frontend
cd ../frontend && npm install
```

---

### STEP 6 — Run the Application

From the **root** folder:

```bash
npm run dev
```

This starts both servers simultaneously:
- 🟢 **Backend** → http://localhost:5000
- 🔵 **Frontend** → http://localhost:3000

**OR run separately:**
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm start
```

---

### STEP 7 — Open the App

1. Visit **http://localhost:3000**
2. Click **Create Account** and register
3. You're in! Start creating your first project.

---

## 🤖 AI Features — How They Work

### 1. AI Sprint Planner
- Click **"AI Plan Sprint"** button (top right or Backlog page)
- AI analyses your backlog, team capacity, velocity history
- Returns recommended tasks + assignees + sprint goal
- **API:** `POST /api/ai/plan-sprint`

### 2. AI Task Assignment
- Go to **AI Assign** in the sidebar
- AI scores each team member (0–100) based on:
  - Skill match with task requirements
  - Current workload and available capacity
  - Past task completion history
- Accept or reassign suggestions
- **API:** `POST /api/ai/assign-task`

### 3. Smart Meeting Scheduler
- Go to **Smart Meetings** → click "AI Schedule"
- AI finds optimal slots for all Agile ceremonies
- Resolves calendar conflicts automatically
- Creates recurring standups
- **API:** `POST /api/ai/schedule-meetings`

### 4. Burndown Prediction & Risk Analysis
- Go to **Burndown & Risks**
- AI analyses burndown trend, blocked tasks, team load
- Predicts sprint completion % and flags risks
- Gives specific action recommendations
- **API:** `POST /api/ai/analyze-risks`

### 5. Sprint Feedback Analysis
- Go to **Sprint Feedback** → submit feedback after sprint
- Click "AI Summary" for sentiment analysis
- AI identifies patterns, action items, and improvement areas
- **API:** `POST /api/ai/analyze-feedback`

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login → returns JWT |
| GET | `/api/auth/me` | Get current user |

### Sprints
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/sprints?project=:id` | List sprints |
| POST | `/api/sprints` | Create sprint |
| POST | `/api/sprints/:id/start` | Start sprint |
| GET | `/api/sprints/:id/burndown` | Get burndown data |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks?project=&sprint=&status=` | Filter tasks |
| POST | `/api/tasks` | Create task |
| PATCH | `/api/tasks/:id/move` | Move on kanban |
| POST | `/api/tasks/bulk-assign` | Apply AI assignments |

### AI
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/plan-sprint` | AI sprint planning |
| POST | `/api/ai/assign-task` | AI task assignment |
| POST | `/api/ai/schedule-meetings` | AI meeting scheduler |
| POST | `/api/ai/analyze-risks` | Risk + burndown analysis |
| POST | `/api/ai/analyze-feedback` | Feedback sentiment |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6, Recharts, @dnd-kit |
| Backend | Node.js, Express 4, Socket.io |
| Database | MongoDB + Mongoose |
| AI | Anthropic Claude (claude-sonnet-4-20250514) |
| Auth | JWT + bcryptjs |
| Scheduling | node-cron |
| Email | Nodemailer |
| Real-time | Socket.io (WebSockets) |

---

## 🚢 Production Deployment

### Backend (Render / Railway / Heroku)
```bash
cd backend
# Set all .env vars in your platform's dashboard
# Start command:
npm start
```

### Frontend (Vercel / Netlify)
```bash
cd frontend
npm run build
# Upload the build/ folder
# Set REACT_APP_SERVER_URL=https://your-backend.com
```

### MongoDB Atlas
- Use your Atlas connection string in `MONGO_URI`
- Whitelist your server's IP in Atlas Network Access

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| `MongoDB connection failed` | Check `MONGO_URI` in `.env`, ensure MongoDB is running |
| `401 Unauthorized` | Check `JWT_SECRET` is set and token is being sent |
| `AI not responding` | Verify `ANTHROPIC_API_KEY` is valid and has credits |
| `Port 5000 in use` | Change `PORT` in `.env` or kill the process |
| `CORS error` | Ensure `CLIENT_URL` in backend `.env` matches your frontend URL |
| Frontend shows blank page | Run `npm run build` and check browser console for errors |

---

## 📄 License

MIT — free to use, modify, and deploy.

---

Built with ❤️ using MERN + Claude AI
