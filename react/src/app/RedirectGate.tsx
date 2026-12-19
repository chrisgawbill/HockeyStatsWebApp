import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { buildRedirectTarget, getRedirectPath } from '@/config/appRoutes';

export interface RedirectGateProps {
  children: ReactNode;
}

/**
 * Sends an old or unknown address to its current page (see
 * `getRedirectPath`), keeping the query and hash and replacing the history
 * entry. It sits above the league and season providers so their URL upkeep
 * never runs on the old address and races the redirect.
 */
export default function RedirectGate({ children }: RedirectGateProps) {
  const location = useLocation();
  const redirectPath = getRedirectPath(location.pathname);
  if (redirectPath) {
    return (
      <Navigate to={buildRedirectTarget(redirectPath, location)} replace />
    );
  }
  return children;
}
