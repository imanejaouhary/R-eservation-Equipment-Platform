// src/components/ProtectedRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Wrap a route element with this component to require authentication.
 * If the user is not logged in, they are redirected to /login.
 */
const ProtectedRoute = ({ children, adminOnly = false, allowedRoles = null }) => {
  const { currentUser } = useAuth();
  const location = useLocation();

  console.log('currentUser:', currentUser);

  if (currentUser === undefined) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center text-sm text-gray-600">
        Loading...
      </div>
    );
  }

  if (!currentUser) {
    // Not logged in – send to login page, preserve intended location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const normalizedRole = String(currentUser?.role ?? '').replace('ROLE_', '').toUpperCase();

  if (adminOnly && normalizedRole !== "ADMIN") {
    // Logged in but not admin – redirect to profile
    return <Navigate to="/profile" replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(normalizedRole)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
