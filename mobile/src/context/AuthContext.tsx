import React, { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { callBackend } from '../services/backend';
import { securePersistence } from '../services/securePersistence';

type Role = 'administrador' | 'editor' | 'visualizador';

interface UserProfile {
  uid: string;
  email: string | null;
  role: Role;
  requestStatus?: string;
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
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      unsubscribeProfile();
      setUser(null);
      if (!firebaseUser) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { uid, email } = firebaseUser;
      const editorKey = `promoweapp.editor.${uid}`;
      let profileVersion = 0;
      const showCachedEditor = async (version: number) => {
        const wasEditor = await securePersistence.getItem(editorKey).catch(() => null);
        if (auth.currentUser?.uid !== uid || profileVersion !== version) return;
        setUser({ uid, email, role: wasEditor === 'true' ? 'editor' : 'visualizador' });
        setLoading(false);
      };
      unsubscribeProfile = onSnapshot(doc(db, 'usersPublic', uid), { includeMetadataChanges: true }, async (snapshot) => {
        const version = ++profileVersion;
        if (snapshot.metadata.fromCache) {
          await showCachedEditor(version);
          return;
        }
        const profile = snapshot.data();
        const role: Role = profile?.active === true && ['editor', 'administrador'].includes(profile.role)
          ? profile.role
          : 'visualizador';
        if (role === 'editor') void securePersistence.setItem(editorKey, 'true').catch(() => undefined);
        else void securePersistence.removeItem(editorKey).catch(() => undefined);
        if (role !== 'visualizador') {
          await firebaseUser.getIdTokenResult().then(async ({ claims }) => {
            if (claims.role !== role) {
              await callBackend('sincronizarMiRol');
              await firebaseUser.getIdToken(true);
            }
          }).catch(() => undefined);
        }
        if (auth.currentUser?.uid !== uid || profileVersion !== version) return;
        setUser({ uid, email, role, requestStatus: typeof profile?.requestStatus === 'string' ? profile.requestStatus : undefined });
        setLoading(false);
      }, () => {
        void showCachedEditor(++profileVersion);
      });
    });
    return () => {
      unsubscribeProfile();
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
