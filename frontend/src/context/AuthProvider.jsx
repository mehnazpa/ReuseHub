import { useCallback, useEffect, useMemo, useState } from "react";

import { apiRequest } from "../utils/api";
import { AuthContext } from "./authContext";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [restricted, setRestricted] = useState(false);
  const [restrictionMessage, setRestrictionMessage] = useState("");
  const [initializing, setInitializing] = useState(true);

  const clearSession = useCallback(() => {
    setUser(null);
    setOrganization(null);
    setVerificationStatus(null);
    setRestricted(false);
    setRestrictionMessage("");
  }, []);

  const applySession = useCallback((payload) => {
    setUser(payload && payload.user ? payload.user : null);
    setOrganization(payload && payload.organization ? payload.organization : null);
    setVerificationStatus(
      payload && payload.verificationStatus ? payload.verificationStatus : null
    );
    setRestricted(Boolean(payload && payload.restricted));
    setRestrictionMessage(payload?.restricted ? payload.message : "");
  }, []);

  // Restore the session from the HTTP-only cookie whenever the app loads.
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const data = await apiRequest("/auth/me");

        if (!cancelled) {
          applySession(data);
        }
      } catch {
        if (!cancelled) {
          clearSession();
        }
      } finally {
        if (!cancelled) {
          setInitializing(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, [applySession, clearSession]);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest("/auth/me");
      applySession(data);
      return data;
    } catch {
      clearSession();
      return null;
    }
  }, [applySession, clearSession]);

  const logout = useCallback(async () => {
    await apiRequest("/auth/logout", { method: "POST" });
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      organization,
      verificationStatus,
      restricted,
      restrictionMessage,
      initializing,
      isAuthenticated: Boolean(user),
      applySession,
      clearSession,
      refresh,
      logout,
    }),
    [
      user,
      organization,
      verificationStatus,
      restricted,
      restrictionMessage,
      initializing,
      applySession,
      clearSession,
      refresh,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
