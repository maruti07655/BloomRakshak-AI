import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTranslation } from 'react-i18next';
import { SkeletonCard } from './SkeletonLoader.jsx';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, initializing } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="min-h-screen bg-[#F7F8F2] p-6 max-w-4xl mx-auto space-y-4">
        <p className="text-sm text-[#123D2B] font-medium">{t('common.loading')}</p>
        <SkeletonCard lines={4} />
        <SkeletonCard lines={3} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
