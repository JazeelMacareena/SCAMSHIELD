import { useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { SignIn, SignUp } from "./AuthForms";
import { NoAccess, Profile, Users } from "./AccountPages";
import "./styles.css";

function Shield() {
  return <span className="shield" aria-hidden="true"><span /></span>;
}

function Home() {
  const { user } = useAuth();
  return <section className="home">
    <div className="home-copy">
      <p className="kicker">Community fraud reporting</p>
      <h1>Spot a scam.<br />Help someone else see it.</h1>
      <p className="intro">SCAMSHIELD helps people share suspected scams. Sign in to manage your account or create one to get started.</p>
      <div className="actions">
        {user ? <Link className="primary" to="/profile">Open My Profile</Link> :
          <><Link className="primary" to="/signup">Create an account</Link><Link className="secondary" to="/signin">Sign in</Link></>}
      </div>
    </div>
    <div className="home-art" aria-hidden="true"><div /><div /><div /><Shield /></div>
  </section>;
}

function Navigation() {
  const { user, checking, signOut } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function exit() {
    setPending(true);
    setError("");
    try {
      await signOut();
      navigate("/signin", { replace: true, state: { notice: "You signed out." } });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }
  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="topbar">
      <nav className="site-nav" aria-label="Main navigation">
        <Link to="/" aria-label="SCAMSHIELD home" className="wordmark"><Shield />SCAMSHIELD</Link>
        <div className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          {!checking && (user ? <>
            {user.role === "admin" && <NavLink to="/users">Users</NavLink>}
            <NavLink to="/profile">My Profile</NavLink>
            <button className="secondary nav-action" type="button" disabled={pending} onClick={exit}>{pending ? "Signing out…" : "Sign out"}</button>
          </> : <>
            <NavLink to="/signin">Sign in</NavLink>
            <NavLink className="nav-action" to="/signup">Sign up</NavLink>
          </>)}
        </div>
      </nav>
    </header>
    {error && <p className="error nav-error" role="alert">{error}</p>}
  </>;
}

function Protect({ admin = false, children }) {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <p className="loading" role="status">Checking your session…</p>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== "admin") return <NoAccess />;
  return children;
}

function SignInPage() {
  const { user, checking, signIn, sessionMessage } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  if (checking) return <p className="loading" role="status">Checking your session…</p>;
  if (user) return <Navigate to={state?.from === "/users" && user.role === "admin" ? "/users" : "/profile"} replace />;
  return <SignIn defaultEmail={state?.email} notice={state?.notice || sessionMessage} onSubmit={async (values) => {
    const signedIn = await signIn(values);
    navigate(state?.from === "/users" && signedIn.role === "admin" ? "/users" : "/profile", { replace: true });
  }} />;
}

function SignUpPage() {
  const { user, checking, signUp } = useAuth();
  const navigate = useNavigate();
  if (checking) return <p className="loading" role="status">Checking your session…</p>;
  if (user) return <Navigate to="/profile" replace />;
  return <SignUp onSubmit={async (values) => {
    await signUp(values);
    navigate("/signin", { replace: true, state: { email: values.email, notice: "Account created. Sign in to continue." } });
  }} />;
}

function App() {
  return <BrowserRouter><AuthProvider>
    <Navigation />
    <main id="main">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/signin" element={<SignInPage />} />
        <Route path="/signup" element={<SignUpPage />} />
        <Route path="/profile" element={<Protect><Profile /></Protect>} />
        <Route path="/users" element={<Protect admin><Users /></Protect>} />
        <Route path="*" element={<section className="auth-card"><h1>Page not found</h1><Link to="/">Back to home</Link></section>} />
      </Routes>
    </main>
    <footer className="site-footer"><span>SCAMSHIELD</span><span className="footer-credit">COMP229 <img src="/team-nexora.png" alt="Team NEXORA" /></span></footer>
  </AuthProvider></BrowserRouter>;
}

createRoot(document.getElementById("root")).render(<App />);
