import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import StudentDashboard from './pages/dashboard/StudentDashboard';
import MyEvents from './pages/dashboard/MyEvents';  // ← Added
import CoordinatorDashboard from './pages/dashboard/CoordinatorDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import ProfilePage from './pages/profile/ProfilePage';
import Login from './pages/auth/Login';
import './assets/global.css';

const App = () => {
  const { user, role, logout, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading application...</div>;
  }

  return (
    <Router>
      {user && <Navbar userRole={role} onLogout={logout} />}

      <main className="main-content">
        <Routes>
          <Route 
            path="/login" 
            element={!user ? <Login /> : <Navigate to="/dashboard" replace />} 
          />

          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute allowedRoles={['student', 'coordinator', 'admin']}>
                <StudentDashboard />
              </ProtectedRoute>
            } 
          />

          {/* ← Added My Events route */}
          <Route 
            path="/my-events" 
            element={
              <ProtectedRoute allowedRoles={['student', 'coordinator', 'admin']}>
                <MyEvents />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/coordinator" 
            element={
              <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                <CoordinatorDashboard />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/admin" 
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />

          <Route 
            path="/profile" 
            element={
              <ProtectedRoute allowedRoles={['student', 'coordinator', 'admin']}>
                <ProfilePage />
              </ProtectedRoute>
            } 
          />

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </Router>
  );
};

export default App;