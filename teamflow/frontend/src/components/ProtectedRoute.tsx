import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { SkeletonBlock } from './Skeleton';

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#111315] p-8 flex items-center justify-center">
        <div className="w-full max-w-md space-y-3">
          <SkeletonBlock className="h-6 w-40" />
          <SkeletonBlock className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
