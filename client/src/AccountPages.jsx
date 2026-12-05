import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./auth";

const roleLabel = { user: "Member", moderator: "Moderator", admin: "Administrator" };

export function Profile() {
  const { user, request, setUser, clearAccount } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user.email);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const dialog = useRef(null);
  const emailChanged = email.trim().toLowerCase() !== user.email;

  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = { name: fields.get("name"), email };
    if (emailChanged) body.currentPassword = fields.get("currentPassword");
    setError("");
    setNotice("");
    setPending(true);
    try {
      const { user: updated } = await request("/api/users/me", { method: "PATCH", body });
      setUser(updated);
      setEmail(updated.email);
      setNotice("Profile updated.");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  async function remove(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setDeleteError("");
    setDeleting(true);
    try {
      await request("/api/users/me", {
        method: "DELETE",
        body: { currentPassword: fields.get("currentPassword") }
      });
      dialog.current.close();
      clearAccount();
      navigate("/signin", { replace: true, state: { notice: "Your account was deleted." } });
    } catch (failure) {
      setDeleteError(failure.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section className="settings" aria-labelledby="profile-title">
      <header className="page-heading">
        <p className="kicker">Account</p>
        <h1 id="profile-title">My Profile</h1>
        <p className="intro">Manage your name and sign-in email.</p>
      </header>
      <div className="settings-grid">
        <div className="panel">
          <div className="panel-heading"><h2>Account details</h2><span className="badge">{roleLabel[user.role]}</span></div>
          <form onSubmit={save}>
            <label htmlFor="profile-name">Full name</label>
            <input id="profile-name" name="name" defaultValue={user.name} autoComplete="name" maxLength={100} required />
            <label htmlFor="profile-email">Email address</label>
            <input id="profile-email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" maxLength={254} required />
            {emailChanged && <>
              <label htmlFor="profile-password">Current password</label>
              <input id="profile-password" name="currentPassword" type="password" autoComplete="current-password" required />
            </>}
            {notice && <p role="status" className="notice">{notice}</p>}
            {error && <p role="alert" className="error">{error}</p>}
            <button className="primary" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
          </form>
        </div>
        {user.role !== "admin" && <aside className="panel danger-panel">
          <h2>Delete your account</h2>
          <p>Permanently remove your account and end your sessions.</p>
          <button className="secondary danger" type="button" onClick={() => dialog.current.showModal()}>Delete account</button>
        </aside>}
      </div>
      {user.role !== "admin" && <dialog ref={dialog} aria-labelledby="delete-title" onClose={() => setDeleteError("")}
        onCancel={(event) => { if (deleting) event.preventDefault(); }}>
        <h2 id="delete-title">Delete your account?</h2>
        <p>Enter your current password to confirm.</p>
        <form onSubmit={remove}>
          <label htmlFor="delete-password">Current password</label>
          <input id="delete-password" type="password" name="currentPassword" autoComplete="current-password" required />
          {deleteError && <p role="alert" className="error">{deleteError}</p>}
          <div className="actions">
            <button className="secondary" type="button" disabled={deleting} onClick={(event) => {
              event.currentTarget.form.reset();
              dialog.current.close();
            }}>Cancel</button>
            <button className="danger primary" disabled={deleting}>{deleting ? "Deleting…" : "Delete my account"}</button>
          </div>
        </form>
      </dialog>}
    </section>
  );
}

export function Users() {
  const { request } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [target, setTarget] = useState(null);
  const [confirmError, setConfirmError] = useState("");
  const dialog = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    request("/api/users", { signal: controller.signal }).then(setUsers).catch((failure) => {
      if (failure.name !== "AbortError") setError(failure.message);
    });
    return () => controller.abort();
  }, []);

  async function changeRole(user, role) {
    setPending(true);
    setError("");
    setNotice("");
    try {
      const result = await request("/api/users/" + user._id + "/role", { method: "PATCH", body: { role } });
      setUsers((current) => current.map((entry) => entry._id === user._id ? { ...entry, role: result.user.role } : entry));
      setNotice(user.name + " is now a " + roleLabel[result.user.role].toLowerCase() + ".");
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  async function removeUser(event) {
    event.preventDefault();
    setPending(true);
    setConfirmError("");
    setNotice("");
    setError("");
    try {
      await request("/api/users/" + target._id, { method: "DELETE" });
      setUsers((current) => current.filter((entry) => entry._id !== target._id));
      setNotice(target.name + " was removed.");
      dialog.current.close();
    } catch (failure) {
      setConfirmError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="settings" aria-labelledby="users-title">
      <header className="page-heading">
        <p className="kicker">Administration</p>
        <h1 id="users-title">Users</h1>
        <p className="intro">Review accounts and manage member and moderator access.</p>
      </header>
      {notice && <p role="status" className="notice">{notice}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {users === null && !error && <p role="status">Loading users…</p>}
      {users?.length === 0 && <p>No accounts found.</p>}
      {users?.length > 0 && <div className="table-wrap"><table aria-label="User accounts">
        <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Actions</th></tr></thead>
        <tbody>{users.map((user) => <tr key={user._id}>
          <th scope="row">{user.name}</th><td>{user.email}</td>
          <td>{user.role === "admin" ? <span className="badge">Administrator</span> :
            <select aria-label={"Role for " + user.name} value={user.role} disabled={pending} onChange={(event) => changeRole(user, event.target.value)}>
              <option value="user">Member</option><option value="moderator">Moderator</option>
            </select>}</td>
          <td>{user.role !== "admin" && <button type="button" className="text-button danger" disabled={pending}
            aria-label={"Remove " + user.name} onClick={() => { setTarget(user); setConfirmError(""); dialog.current.showModal(); }}>Remove</button>}</td>
        </tr>)}</tbody>
      </table></div>}
      <dialog ref={dialog} aria-labelledby="remove-user-title" onCancel={(event) => { if (pending) event.preventDefault(); }}>
        <h2 id="remove-user-title">Remove {target?.name}?</h2>
        <p>This removes the account and ends its sessions.</p>
        {confirmError && <p role="alert" className="error">{confirmError}</p>}
        <form className="actions" onSubmit={removeUser}>
          <button type="button" className="secondary" disabled={pending} onClick={() => dialog.current.close()}>Cancel</button>
          <button className="primary danger" disabled={pending}>{pending ? "Removing…" : "Remove account"}</button>
        </form>
      </dialog>
    </section>
  );
}

export function NoAccess() {
  return <section className="auth-card">
    <h1>Access restricted</h1>
    <p className="intro">An administrator account is required to open user management.</p>
    <Link to="/profile" className="secondary">Back to My Profile</Link>
  </section>;
}
