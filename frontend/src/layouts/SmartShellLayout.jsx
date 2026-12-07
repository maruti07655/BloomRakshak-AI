import React from 'react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { PublicLayout } from './PublicLayout.jsx';
import { DashboardLayout } from './DashboardLayout.jsx';

export function SmartShellLayout() {
  const { isAuthenticated, initializing } = useAuth();
  if (!initializing && isAuthenticated) {
    return <DashboardLayout />;
  }
  return <PublicLayout />;
}
