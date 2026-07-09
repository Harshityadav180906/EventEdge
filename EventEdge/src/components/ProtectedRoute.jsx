import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // Assuming you have this context

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();

  // 1. If still checking authentication, show a loader
  if (loading) {
    return <div>Loading...</div>;
  }

  // 2. If not logged in, redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 3. If role is restricted and user doesn't match, redirect to unauthorized/dashboard
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }

  // 4. If everything is fine, render the protected component
  return children;
};

export default ProtectedRoute;