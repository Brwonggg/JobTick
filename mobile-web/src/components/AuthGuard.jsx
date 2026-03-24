import { useEffect, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import * as Sentry from "@sentry/react";
import posthog from "posthog-js";

function AuthGuard({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const getOrCreateUser = useMutation(api.users.getOrCreateUser);
  const [clerkTimedOut, setClerkTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setClerkTimedOut(true), 10000);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  // Ensure the Convex user record exists for this Clerk user.
  // This is needed because the Clerk webhook may not be configured,
  // so we sync the user on every protected-route mount (idempotent).
  useEffect(() => {
    if (isSignedIn && user) {
      const email = user.emailAddresses?.[0]?.emailAddress || '';
      getOrCreateUser({ email }).catch(console.error);
      Sentry.setUser({ id: user.id, email });
      if (posthog.__loaded) posthog.identify(user.id, { email });
    }
  }, [isSignedIn, user?.id]);

  if (!isLoaded) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', gap: '12px' }}>
        <div className="spinner" />
        {clerkTimedOut && (
          <div style={{ textAlign: 'center', maxWidth: '300px' }}>
            <p style={{ fontSize: '13px', color: '#999', marginBottom: '12px' }}>
              Authentication is taking longer than expected.
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ padding: '8px 20px', borderRadius: '6px', border: '1px solid #ddd', background: '#fff', color: '#333', cursor: 'pointer', fontSize: '13px' }}
            >
              Refresh page
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default AuthGuard;
