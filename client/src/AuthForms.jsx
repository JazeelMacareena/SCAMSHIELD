import { useState } from "react";
import { Link } from "react-router-dom";

export function signInFields(form) {
  return { email: form.get("email").trim().toLowerCase(), password: form.get("password") };
}

export function signUpFields(form) {
  const password = form.get("password");
  if (password !== form.get("confirm-password")) throw new Error("Passwords do not match.");
  if (Array.from(password).length < 8) throw new Error("Use at least 8 characters.");
  if (new TextEncoder().encode(password).length > 72) throw new Error("Use a password with at most 72 bytes.");
  return { ...signInFields(form), name: form.get("name").trim() };
}

function useAuthSubmit(values, onSubmit) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const fields = values(new FormData(event.currentTarget));
      setPending(true);
      await onSubmit(fields);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }
  return { error, pending, submit };
}

export function SignIn({ onSubmit, notice, defaultEmail = "" }) {
  const { error, pending, submit } = useAuthSubmit(signInFields, onSubmit);
  return (
    <section className="auth-card" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title">Sign in</h1>
      <p className="intro">Access your account and contribute scam reports.</p>
      {notice && <p className="notice" role="status">{notice}</p>}
      <form onSubmit={submit}>
        <label htmlFor="signin-email">Email address</label>
        <input id="signin-email" name="email" type="email" autoComplete="username" defaultValue={defaultEmail} required />
        <label htmlFor="signin-password">Password</label>
        <input id="signin-password" name="password" type="password" autoComplete="current-password" required />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="form-footer">New to SCAMSHIELD? <Link to="/signup">Create an account</Link></p>
    </section>
  );
}

export function SignUp({ onSubmit }) {
  const { error, pending, submit } = useAuthSubmit(signUpFields, onSubmit);
  return (
    <section className="auth-card" aria-labelledby="sign-up-title">
      <h1 id="sign-up-title">Create an account</h1>
      <p className="intro">Join the community to share what you find.</p>
      <form onSubmit={submit}>
        <label htmlFor="signup-name">Full name</label>
        <input id="signup-name" name="name" autoComplete="name" maxLength={100} required />
        <label htmlFor="signup-email">Email address</label>
        <input id="signup-email" name="email" type="email" autoComplete="username" maxLength={254} required />
        <label htmlFor="signup-password">Password</label>
        <input id="signup-password" name="password" type="password" autoComplete="new-password" aria-describedby="password-help" minLength={8} required />
        <p id="password-help" className="field-help">Use at least 8 characters.</p>
        <label htmlFor="signup-confirm">Confirm password</label>
        <input id="signup-confirm" name="confirm-password" type="password" autoComplete="new-password" required />
        {error && <p role="alert" className="error">{error}</p>}
        <button className="primary" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="form-footer">Already have an account? <Link to="/signin">Sign in</Link></p>
    </section>
  );
}
