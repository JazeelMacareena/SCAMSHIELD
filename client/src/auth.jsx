import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api";

const AuthContext = createContext(null);
const sessionKey = "scamshield.session";

function readSession() {
  try {
    return sessionStorage.getItem(sessionKey);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const token = useRef(readSession());
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(Boolean(token.current));
  const [sessionMessage, setSessionMessage] = useState("");

  function storeSession(sessionToken, sessionUser) {
    token.current = sessionToken;
    setUser(sessionUser);
    setChecking(false);
    // A restricted browser can still use the session in memory.
    try {
      if (sessionToken) sessionStorage.setItem(sessionKey, sessionToken);
      else sessionStorage.removeItem(sessionKey);
    } catch {
      // Storage is optional.
    }
  }

  useEffect(() => {
    const activeToken = token.current;
    if (!activeToken) return;
    const request = new AbortController();
    api("/api/users/me", { token: activeToken, signal: request.signal })
      .then(({ user: currentUser }) => {
        if (token.current === activeToken) storeSession(activeToken, currentUser);
      })
      .catch((error) => {
        if (error.name !== "AbortError" && token.current === activeToken) {
          storeSession(null, null);
          setSessionMessage(error.message);
        }
      });
    return () => request.abort();
  }, []);

  async function signIn(credentials) {
    const session = await api("/auth/signin", { method: "POST", body: credentials });
    setSessionMessage("");
    storeSession(session.token, session.user);
    return session.user;
  }

  function signUp(fields) {
    return api("/auth/users", { method: "POST", body: fields });
  }

  async function request(path, options) {
    const activeToken = token.current;
    try {
      return await api(path, { ...options, token: activeToken });
    } catch (error) {
      if (activeToken && token.current === activeToken && error.status === 401) {
        storeSession(null, null);
        setSessionMessage(error.message);
      }
      throw error;
    }
  }

  async function signOut() {
    try {
      await request("/auth/signout", { method: "POST" });
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    storeSession(null, null);
    setSessionMessage("You signed out.");
  }

  function clearAccount() {
    storeSession(null, null);
    setSessionMessage("Your account was deleted.");
  }

  return (
    <AuthContext.Provider value={{ user, checking, sessionMessage, signIn, signUp, signOut, request, setUser, clearAccount }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
