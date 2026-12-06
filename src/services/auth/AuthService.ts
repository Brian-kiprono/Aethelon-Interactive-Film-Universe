import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import type { UserProfileRecord } from '../../types/universe';
import { auth, isFirebaseConfigured } from '../firebase/firebaseClient';

export function mapFirebaseUser(user: User): UserProfileRecord {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email?.split('@')[0] || 'Explorer',
    email: user.email,
    emailVerified: user.emailVerified,
    favoriteWorldIds: [],
    updatedAt: Date.now(),
  };
}

export function subscribeAuthState(
  callback: (user: UserProfileRecord | null) => void,
): () => void {
  if (!auth || !isFirebaseConfigured) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (fbUser) => {
    callback(fbUser ? mapFirebaseUser(fbUser) : null);
  });
}

export async function signInWithGoogleAccount(): Promise<UserProfileRecord> {
  if (!auth || !isFirebaseConfigured) {
    throw new Error(
      'Firebase authentication is not configured. Add Firebase credentials in firebase-applet-config.json or .env to enable cloud sign-in.',
    );
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return mapFirebaseUser(cred.user);
}

export async function signOutAccount(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}
