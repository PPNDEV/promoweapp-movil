import React from "../vendor/react.js";
import { loadFirebaseAuth, useAuth } from "../recovered/App.jsx";
import { sessionRemainingMs } from "../lib/sessionPolicy.js";
export default function SessionExpiryGuard() {
  const { user, logout } = useAuth();
  const signOut = React.useRef(logout); signOut.current = logout;
  React.useEffect(() => {
    if (!user?.uid || !["editor", "administrador"].includes(user.role)) return;
    let disposed = false, timer;
    const check = async () => {
      try {
        const { auth } = await loadFirebaseAuth();
        if (disposed || auth.currentUser?.uid !== user.uid) return;
        const result = await auth.currentUser.getIdTokenResult();
        if (disposed) return;
        const remaining = sessionRemainingMs(result.claims.auth_time);
        if (remaining <= 0) { await signOut.current(); window.location.assign("/login?expired=1"); }
        else { clearTimeout(timer); timer = setTimeout(check, remaining); }
      } catch { /* Server-side authorization continues to enforce the limit. Retry on focus. */ }
    };
    const visible = () => { if (document.visibilityState === "visible") void check(); };
    void check(); document.addEventListener("visibilitychange", visible);
    return () => { disposed = true; clearTimeout(timer); document.removeEventListener("visibilitychange", visible); };
  }, [user?.uid, user?.role]);
  return null;
}
