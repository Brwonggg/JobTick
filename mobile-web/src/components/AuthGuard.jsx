import { useEffect } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

function AuthGuard({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const getOrCreateUser = useMutation(api.users.getOrCreateUser);

  // Ensure the Convex user record exists for this Clerk user.
  // This is needed because the Clerk webhook may not be configured,
  // so we sync the user on every protected-route mount (idempotent).
  useEffect(() => {
    if (isSignedIn && user) {
      const email = user.emailAddresses?.[0]?.emailAddress || '';
      getOrCreateUser({ email }).catch(console.error);
    }
  }, [isSignedIn, user?.id]);

  if (!isLoaded) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default AuthGuard;
