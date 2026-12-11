import React, { createContext, useState, useEffect, useContext } from 'react';
import { onIdTokenChanged, signOut } from 'firebase/auth';
import { AppState } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { callBackend } from '../services/backend';
import { securePersistence } from '../services/securePersistence';
import { profileRole, requiresAdminEmailVerification, sessionExpiresAt } from '../services/sessionPolicy';

type Role = 'administrador' | 'editor' | 'visualizador';

interface UserProfile {
  uid: string;
  email: string | null;
  role: Role;
  requestStatus?: string;
  emailVerified?: boolean;
  requiresEmailVerification?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile = () => {};
    let stopExpiry = () => {};
    let authGeneration = 0;
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      const generation = ++authGeneration;
      unsubscribeProfile();
      stopExpiry();
      setUser(null);
      if (!firebaseUser) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { uid, email } = firebaseUser;
      const expiryKey = `promoweapp.session.expiry.${uid}`;
      const expiresAt = await firebaseUser.getIdTokenResult().then(async ({ claims }) => {
        const expiry = sessionExpiresAt(claims.auth_time);
        if (expiry) await securePersistence.setItem(expiryKey, String(expiry)).catch(() => undefined);
        return expiry;
      }).catch(async () => Number(await securePersistence.getItem(expiryKey).catch(() => null)) || 0);
      if (auth.currentUser?.uid !== uid || authGeneration !== generation) return;
      const expire = () => {
        if (Date.now() < expiresAt || auth.currentUser?.uid !== uid) return;
        setUser(null);
        setLoading(false);
        void signOut(auth);
      };
      if (Date.now() >= expiresAt) { expire(); return; }
      const timer = setTimeout(expire, expiresAt - Date.now());
      const foreground = AppState.addEventListener('change', (state) => { if (state === 'active') expire(); });
      stopExpiry = () => { clearTimeout(timer); foreground.remove(); };
      const editorKey = `promoweapp.editor.${uid}`;
      let profileVersion = 0;
      const showCachedEditor = async (version: number) => {
        const wasEditor = await securePersistence.getItem(editorKey).catch(() => null);
        if (auth.currentUser?.uid !== uid || authGeneration !== generation || profileVersion !== version) return;
        setUser({ uid, email, role: wasEditor === 'true' ? 'editor' : 'visualizador', emailVerified: firebaseUser.emailVerified });
        setLoading(false);
      };
      unsubscribeProfile = onSnapshot(doc(db, 'usersPublic', uid), { includeMetadataChanges: true }, async (snapshot) => {
        const version = ++profileVersion;
        if (snapshot.metadata.fromCache) {
          await showCachedEditor(version);
          return;
        }
        const profile = snapshot.data();
        const role: Role = profileRole(profile, firebaseUser.emailVerified);
        let effectiveRole = role;
        if (role !== 'visualizador') {
          try {
            let token = await firebaseUser.getIdTokenResult();
            if (token.claims.role !== role) {
              await callBackend('sincronizarMiRol');
              await firebaseUser.getIdToken(true);
              token = await firebaseUser.getIdTokenResult();
            }
            if (token.claims.role !== role) effectiveRole = 'visualizador';
          } catch { effectiveRole = 'visualizador'; }
        }
        if (effectiveRole === 'editor') void securePersistence.setItem(editorKey, 'true').catch(() => undefined);
        else void securePersistence.removeItem(editorKey).catch(() => undefined);
        if (auth.currentUser?.uid !== uid || authGeneration !== generation || profileVersion !== version) return;
        setUser({ uid, email, role: effectiveRole, emailVerified: firebaseUser.emailVerified,
          requiresEmailVerification: requiresAdminEmailVerification(profile, firebaseUser.emailVerified),
          requestStatus: typeof profile?.requestStatus === 'string' ? profile.requestStatus : undefined });
        setLoading(false);
      }, () => {
        void showCachedEditor(++profileVersion);
      });
    });
    return () => {
      unsubscribeProfile();
      stopExpiry();
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
