import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Loader2, AlertCircle } from 'lucide-react';
import { verifyAdminAccessCode } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import { normalizeRole } from '../utils/roleRoutes';
import { ADMIN_GATE_STORAGE_KEY } from './AdminAccessPage';

const DEFAULT_ADMIN_ACCESS_CODE =
  import.meta.env.VITE_ADMIN_ACCESS_CODE || 'AgriLocAdmin2025';

export default function AdminTokenGatePage() {
  const { currentUser, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    verifyAdminAccessCode(DEFAULT_ADMIN_ACCESS_CODE)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res;
        if (data?.adminGateToken) {
          const expiresInMs = Number(data.expiresInSeconds || 600) * 1000;
          sessionStorage.setItem(
            ADMIN_GATE_STORAGE_KEY,
            JSON.stringify({
              token: data.adminGateToken,
              expiresAt: Date.now() + expiresInMs,
            })
          );
          navigate('/admin/login', { replace: true });
        } else {
          setError('Unable to unlock admin login.');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err?.response?.data?.message ||
            'Admin portal temporarily unavailable. Please try again.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (isAuthenticated && normalizeRole(currentUser?.role) === 'ADMIN') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-[#090F0B] px-4">
      <div className="max-w-sm w-full rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111713] p-6 text-center space-y-3">
        {error ? (
          <>
            <AlertCircle className="w-7 h-7 text-red-500 mx-auto" />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              Admin access error
            </p>
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
          </>
        ) : (
          <>
            <Loader2 className="w-6 h-6 text-[#1B6B3A] dark:text-emerald-400 animate-spin mx-auto" />
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Opening admin sign-in...
            </p>
          </>
        )}
      </div>
    </div>
  );
}
