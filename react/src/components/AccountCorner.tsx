import { ReactNode } from 'react';
import { useAuth } from '@/lib/auth/AuthContext';
import GoogleAvatarBadge from '@/components/GoogleAvatarBadge';
import SignInIconButton from '@/components/SignInIconButton';
import styles from '@/components/AccountCorner.module.css';

interface AccountCornerProps {
  /** Shown before the avatar when signed in; `app/` passes the AAR bell. */
  notifications?: ReactNode;
}

/**
 * Site-wide account controls for the global header: the sign-in icon (Google
 * or Discord in a dialog) when signed out; the `notifications` slot and the
 * avatar menu when signed in.
 */
export default function AccountCorner({ notifications }: AccountCornerProps) {
  const auth = useAuth();

  if (!auth.email) {
    return <SignInIconButton />;
  }

  return (
    <div className={styles.corner}>
      {notifications}
      <GoogleAvatarBadge
        email={auth.email}
        picture={auth.picture}
        onSignOut={auth.signOut}
      />
    </div>
  );
}
