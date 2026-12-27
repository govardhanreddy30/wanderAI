import React from 'react';

export default function ProtectedRoute({ children, user, setPage }: { children: React.ReactNode, user: any, setPage: (p: string) => void }) {
  if (!user) {
    setPage('login');
    return null;
  }
  return <>{children}</>;
}
