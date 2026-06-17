import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProjectProvider } from './context/ProjectContext';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BoardPage from './pages/BoardPage';
import BacklogPage from './pages/BacklogPage';
import AIAssignPage from './pages/AIAssignPage';
import MeetingsPage from './pages/MeetingsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import TeamPage from './pages/TeamPage';
import FeedbackPage from './pages/FeedbackPage';
import ProjectsPage from './pages/ProjectsPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'var(--bg)',color:'var(--purple2)',fontSize:15 }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:32,marginBottom:12 }}>⚡</div>
        <div>Loading SprintMind AI...</div>
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="dashboard" element={<DashboardPage />} />
      <Route path="board" element={<BoardPage />} />
      <Route path="backlog" element={<BacklogPage />} />
      <Route path="ai-assign" element={<AIAssignPage />} />
      <Route path="meetings" element={<MeetingsPage />} />
      <Route path="analytics" element={<AnalyticsPage />} />
      <Route path="team" element={<TeamPage />} />
      <Route path="feedback" element={<FeedbackPage />} />
      <Route path="projects" element={<ProjectsPage />} />
      <Route path="profile" element={<ProfilePage />} />
    </Route>
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <ProjectProvider>
        <BrowserRouter>
          <AppRoutes />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: { background: 'var(--bg2)', color: 'var(--text)', border: '1px solid var(--border2)', fontFamily: 'DM Sans, sans-serif', fontSize: 13 },
              success: { iconTheme: { primary: 'var(--green)', secondary: 'var(--bg2)' } },
              error: { iconTheme: { primary: 'var(--red)', secondary: 'var(--bg2)' } },
            }}
          />
        </BrowserRouter>
      </ProjectProvider>
    </AuthProvider>
  );
}
