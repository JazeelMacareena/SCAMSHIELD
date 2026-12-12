import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "./auth";

// Report categories used by the backend (models/Report.js)
export const categories = [
  ["phishing_link", "Phishing link"],
  ["fake_job", "Fake job"],
  ["suspicious_message", "Suspicious message"],
  ["online_shopping", "Online shopping"],
  ["investment", "Investment scam"],
  ["other", "Other"]
];

export const categoryLabel = key =>
  (categories.find(c => c[0] === key) || [null, key])[1];

const getMessage = e => e?.message || "Something went wrong. Please try again.";

// Admins and moderators are "staff". They can see every report status.
export const isStaff = user => ["admin", "moderator"].includes(user?.role);

// A user can edit or delete a report if they created it or they are an admin.
export function canManage(report, user) {
  if (!report || !user) return false;
  const ownerId = report.reportedBy?._id || report.reportedBy;
  return user.role === "admin" || String(ownerId) === String(user.id);
}

/* ---------- READ (list): reports list with search + filters ----------
   Default: public list (guests and users get verified reports only).
   mine:    the signed-in user's own reports, with their status.        */
export function ReportList({ mine = false }) {
  const { request, user } = useAuth();
  const showStatusFilter = mine || isStaff(user);
  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(nextPage = 1) {
    setLoading(true);
    const params = new URLSearchParams({ page: String(nextPage) });
    if (mine) params.set("mine", "true");
    if (query.trim()) params.set("q", query.trim());
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    try {
      const data = await request(`/api/reports?${params}`);
      setReports(data.reports || []);
      setPage(data.pagination?.page || nextPage);
      setTotalPages(Math.max(1, data.pagination?.totalPages || 1));
      setError("");
    } catch (e) {
      setError(getMessage(e));
    } finally {
      setLoading(false);
    }
  }

  // Reload when a filter dropdown changes
  useEffect(() => {
    load(1);
  }, [type, status]);

  return (
    <section className="report-list-section">
      <div className="section-title">
        <div>
          <p className="kicker">{mine ? "YOUR ACTIVITY" : "LATEST REPORTS"}</p>
          <h2>{mine ? "My reports" : isStaff(user) ? "All reports" : "Verified scam reports"}</h2>
        </div>
      </div>

      <form
        className={`filter-bar${showStatusFilter ? "" : " no-status"}`}
        onSubmit={e => {
          e.preventDefault();
          load(1);
        }}
      >
        <input
          aria-label={mine ? "Search my reports" : "Search reports"}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by title or description…"
        />
        <select aria-label="Filter by category" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All categories</option>
          {categories.map(([v, l]) => (
            <option value={v} key={v}>{l}</option>
          ))}
        </select>
        {showStatusFilter && (
          <select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        )}
        <button className="primary">Search</button>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="report-grid">
        {reports.map(r => (
          <article className="lux-panel report-item" key={r._id}>
            <div className="report-meta">
              <span>{categoryLabel(r.scamType)}</span>
              <span className={`status status-${r.status}`}>{r.status}</span>
            </div>
            <h2>{r.title}</h2>
            <p className="clamp">{r.description}</p>
            <div className="report-by">
              {mine ? "You" : r.reportedBy?.name || "Community member"} ·{" "}
              {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ""}
            </div>
            <Link className="text-button" to={`/reports/${r._id}`}>
              View details ↗
            </Link>
          </article>
        ))}
      </div>

      {!loading && !reports.length && !error && (
        <div className="lux-panel empty-state">
          {mine ? "You have not submitted any reports yet." : "No reports match your search."}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pager">
          <button type="button" className="secondary" disabled={page <= 1} onClick={() => load(page - 1)}>
            ← Previous
          </button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="secondary" disabled={page >= totalPages} onClick={() => load(page + 1)}>
            Next →
          </button>
        </div>
      )}
    </section>
  );
}

/* ---------- READ (one) + DELETE: report details page ---------- */
export function ReportDetails() {
  const { id } = useParams();
  const { request, user } = useAuth();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    request(`/api/reports/${id}`)
      .then(setReport)
      .catch(e => setError(getMessage(e)));
  }, [id]);

  async function remove() {
    if (!window.confirm("Delete this report? This cannot be undone.")) return;
    setBusy(true);
    try {
      await request(`/api/reports/${id}`, { method: "DELETE" });
      navigate("/", { replace: true, state: { notice: "Report deleted." } });
    } catch (e) {
      setError(getMessage(e));
      setBusy(false);
    }
  }

  if (error && !report) {
    return (
      <section className="content-page">
        <p className="error">{error}</p>
        <Link className="secondary" to="/">Back to reports</Link>
      </section>
    );
  }

  if (!report) return <p className="loading">Loading report…</p>;

  return (
    <section className="content-page">
      <Link className="text-button back-link" to="/">← Back to reports</Link>

      <article className="lux-panel detail-panel">
        <div className="report-meta">
          <span>{categoryLabel(report.scamType)}</span>
          <span className={`status status-${report.status}`}>{report.status}</span>
        </div>

        <h1>{report.title}</h1>
        <p className="detail-text">{report.description}</p>

        {report.evidence && (
          <div className="evidence">
            <small>SUBMITTED EVIDENCE</small>
            <p>{report.evidence}</p>
          </div>
        )}

        <dl className="detail-facts">
          <div><dt>Reported by</dt><dd>{report.reportedBy?.name || "Community member"}</dd></div>
          <div><dt>Created</dt><dd>{new Date(report.createdAt).toLocaleString()}</dd></div>
          <div><dt>Last updated</dt><dd>{new Date(report.updatedAt).toLocaleString()}</dd></div>
        </dl>

        {error && <p className="error">{error}</p>}

        {canManage(report, user) && (
          <div className="actions">
            <Link className="primary" to={`/reports/${id}/edit`}>Edit report</Link>
            <button type="button" className="secondary danger" disabled={busy} onClick={remove}>
              {busy ? "Deleting…" : "Delete report"}
            </button>
          </div>
        )}
      </article>
    </section>
  );
}

/* ---------- UPDATE: edit report page ---------- */
export function EditReport() {
  const { id } = useParams();
  const { request, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [allowed, setAllowed] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    request(`/api/reports/${id}`)
      .then(r => {
        setAllowed(canManage(r, user));
        setForm({
          title: r.title || "",
          scamType: r.scamType || "other",
          description: r.description || "",
          evidence: r.evidence || ""
        });
      })
      .catch(e => setError(getMessage(e)));
  }, [id]);

  function update(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request(`/api/reports/${id}`, { method: "PUT", body: form });
      navigate(`/reports/${id}`, { replace: true });
    } catch (x) {
      setError(getMessage(x));
      setBusy(false);
    }
  }

  if (error && !form) return <section className="content-page"><p className="error">{error}</p></section>;
  if (!form) return <p className="loading">Loading report…</p>;

  if (!allowed) {
    return (
      <section className="content-page">
        <p className="error">You can only edit reports you created.</p>
        <Link className="secondary" to={`/reports/${id}`}>Back to report</Link>
      </section>
    );
  }

  return (
    <section className="content-page">
      <header className="page-heading">
        <p className="kicker">EDIT REPORT</p>
        <h1>Update your report</h1>
        <p className="intro">Change the details below and save.</p>
      </header>

      <form className="lux-panel form-panel" onSubmit={submit}>
        <label htmlFor="edit-title">Report title</label>
        <input id="edit-title" name="title" maxLength="150" required value={form.title} onChange={update} />

        <label htmlFor="edit-type">Threat category</label>
        <select id="edit-type" name="scamType" value={form.scamType} onChange={update}>
          {categories.map(([v, l]) => (
            <option value={v} key={v}>{l}</option>
          ))}
        </select>

        <label htmlFor="edit-description">What happened?</label>
        <textarea id="edit-description" name="description" rows="6" required value={form.description} onChange={update} />

        <label htmlFor="edit-evidence">
          Evidence <span className="optional">OPTIONAL</span>
        </label>
        <textarea id="edit-evidence" name="evidence" rows="3" value={form.evidence} onChange={update} />

        {error && <p className="error">{error}</p>}

        <div className="actions">
          <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          <Link className="secondary" to={`/reports/${id}`}>Cancel</Link>
        </div>
      </form>
    </section>
  );
}
