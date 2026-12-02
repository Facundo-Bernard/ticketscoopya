import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { authService } from '../../SERVICES/authService';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredModule?: 'tickets' | 'recordatorios';
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredModule,
}) => {
  const location = useLocation();

  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredModule === 'tickets' && !authService.hasTicketsAccess()) {
    return <Navigate to={authService.hasRemindersAccess() ? '/recordatorios' : '/login'} replace />;
  }

  if (requiredModule === 'recordatorios' && !authService.hasRemindersAccess()) {
    return <Navigate to={authService.hasTicketsAccess() ? '/' : '/login'} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
