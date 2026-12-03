// src/components/ProtectedRoute.jsx
import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getDashboardPathForRole, normalizeRole } from "../utils/roleRoutes";

/**
 * Wrap a route element with this component to require authentication.
 * If the user is not logged in, they are redirected to /login.
 */
const ProtectedRoute = ({
  children,
  adminOnly = false,
  allowedRoles = null,
  requireVerifiedAgency = false,
}) => {
  const { currentUser, isAuthenticated } = useAuth();
  const location = useLocation();

  if (currentUser === undefined) {
    return (
      <div className="min-h-screen bg-[#F7F5EF] flex items-center justify-center text-sm text-gray-600">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    // Not logged in or unverified – redirect admin routes to /admin gate, others to /login
    return <Navigate to={adminOnly ? "/admin" : "/login"} state={{ from: location }} replace />;
  }

  const normalizedRole = normalizeRole(currentUser?.role);

  if (adminOnly && normalizedRole !== "ADMIN") {
    // Logged in but not admin – redirect to own role dashboard
    return <Navigate to={getDashboardPathForRole(normalizedRole)} replace />;
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(normalizedRole)) {
    return <Navigate to={getDashboardPathForRole(normalizedRole)} replace />;
  }

  if (
    requireVerifiedAgency &&
    normalizedRole === "AGENCY" &&
    currentUser?.agencyVerificationStatus !== "VERIFIED"
  ) {
    return <Navigate to="/agency/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
