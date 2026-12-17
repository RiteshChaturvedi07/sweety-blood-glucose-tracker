import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';
import { SweetyIcon } from './SweetyLogo';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F5F8F6] dark:bg-[#0B1512] flex flex-col items-center justify-center gap-3 px-4">
        <SweetyIcon className="h-10 w-10" />
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">Loading your Sweety workspace…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
