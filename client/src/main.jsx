
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter, Link, Navigate, NavLink, Route, Routes,
  useLocation, useNavigate
} from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import { SignIn, SignUp } from "./AuthForms";
import { NoAccess, Profile, Users } from "./AccountPages";
import { EditReport, ReportDetails, ReportList, isStaff } from "./ReportPages";
import "./styles.css";

const categories = [
  ["phishing_link", "Phishing link"],
  ["fake_job", "Fake job"],
  ["suspicious_message", "Suspicious message"],
  ["online_shopping", "Online shopping"],
  ["investment", "Investment scam"],
  ["other", "Other"]
];

const roles = {
  user: "Member",
  moderator: "Moderator",
  admin: "Administrator"
};

const getMessage = e =>
  e?.message || "Something went wrong. Please try again.";

function Shield() {
  return <span className="shield" aria-hidden="true"><span /></span>;
}

function Heading({ eyebrow, title, description }) {
  return (
    <header className="page-heading">
      <p className="kicker">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="intro">{description}</p>
    </header>
  );
}

function Stat({ label, value, detail }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

function Home() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="dashboard-page">
      <section className="lux-hero">
        <div className="hero-copy">
          <p className="kicker">NEXORA SECURITY INTELLIGENCE</p>
          <h1>
            See the threat.<br />
            <em>Stop the damage.</em>
          </h1>
          <p className="intro">
            A smarter community defence against digital fraud.
            Analyse suspicious content, share intelligence and
            help protect others.
          </p>

          {user ? (
            <div className="actions">
              <Link className="primary" to="/checker">
                Analyse a threat <span>↗</span>
              </Link>
              <Link className="secondary" to="/report">
                Submit a report
              </Link>
            </div>
          ) : (
            <div className="actions">
              <Link className="primary" to="/signup">
                Create an account <span>↗</span>
              </Link>
              <Link className="secondary" to="/signin">
                Sign in
              </Link>
            </div>
          )}

          <p className="hero-note">
            <span className="live-dot" />
            COMMUNITY-POWERED FRAUD INTELLIGENCE
          </p>
        </div>

        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="hero-emblem">
            <Shield />
            <span>SS</span>
          </div>
          <div className="visual-caption">PROTECTION / 24—7</div>
        </div>
      </section>

      {location.state?.notice && <p className="notice">{location.state.notice}</p>}

      {/* Everyone: verified reports */}
      <ReportList />

      {/* Signed-in users: their own reports with status */}
      {user && <ReportList mine />}

      {/* Admins and moderators only: full report statistics */}
      {isStaff(user) && <ReportAnalysis />}

      <section className="quick-grid">
        <Link to="/checker" className="quick-card">
          <span className="quick-number">01 / ANALYSE</span>
          <h3>Scam checker</h3>
          <p>Screen messages, URLs, emails and phone numbers.</p>
          <b>Open scanner ↗</b>
        </Link>

        <Link to="/community" className="quick-card">
          <span className="quick-number">02 / DISCOVER</span>
          <h3>Threat community</h3>
          <p>Explore reports and learn from shared experiences.</p>
          <b>Explore reports ↗</b>
        </Link>

        <Link to="/report" className="quick-card">
          <span className="quick-number">03 / CONTRIBUTE</span>
          <h3>Report a scam</h3>
          <p>Share evidence and help protect the community.</p>
          <b>Create report ↗</b>
        </Link>
      </section>
    </div>
  );
}

// Staff-only dashboard: counts for every status and the indicator database.
function ReportAnalysis() {
  const { user, request } = useAuth();
  const [reports, setReports] = useState([]);
  const [indicators, setIndicators] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;

    Promise.all([
      (async () => {
        const first = await request("/api/reports?page=1");
        const allReports = [...(first.reports || [])];
        const pages = first.pagination?.totalPages || 1;
        for (let page = 2; page <= pages; page += 1) {
          const next = await request(`/api/reports?page=${page}`);
          allReports.push(...(next.reports || []));
        }
        return allReports;
      })(),
      request("/api/indicators")
    ])
      .then(([allReports, i]) => {
        if (live) {
          setReports(allReports);
          setIndicators(Array.isArray(i) ? i : []);
        }
      })
      .catch(e => {
        if (live) setError(getMessage(e));
      });

    return () => {
      live = false;
    };
  }, []);

  const verified = reports.filter(r => r.status === "verified").length;
  const pending = reports.filter(r => r.status === "pending").length;

  return (
    <>
      {error && <p className="error">{error}</p>}

      <div className="section-title">
        <div>
          <p className="kicker">INTELLIGENCE OVERVIEW</p>
          <h2>Moderation dashboard</h2>
        </div>
        <span className="role-pill">
          {roles[user.role]}
        </span>
      </div>

      <div className="stats-grid">
        <Stat
          label="COMMUNITY REPORTS"
          value={reports.length}
          detail="Reports submitted"
        />
        <Stat
          label="VERIFIED THREATS"
          value={verified}
          detail="Confirmed by moderators"
        />
        <Stat
          label="UNDER REVIEW"
          value={pending}
          detail="Awaiting moderation"
        />
        <Stat
          label="ACTIVE INDICATORS"
          value={indicators.length}
          detail="Detection database"
        />
      </div>

      <section className="analysis-section">
        <div className="section-title analysis-heading">
          <div>
            <p className="kicker">REPORT INTELLIGENCE / LIVE DATABASE</p>
            <h2>Overall report analysis</h2>
            <p className="analysis-subtitle">
              Totals for every report, including pending and rejected ones.
            </p>
          </div>
          <span className="analysis-total">{reports.length} total records</span>
        </div>

        {(() => {
          const statusCounts = ["pending", "verified", "rejected"].map(status => ({
            status,
            count: reports.filter(r => r.status === status).length
          }));
          const categoryCounts = categories.map(([key, label]) => ({
            key, label, count: reports.filter(r => r.scamType === key).length
          })).sort((a, b) => b.count - a.count);
          const maxCategory = Math.max(1, ...categoryCounts.map(c => c.count));
          const monthly = Array.from({ length: 6 }, (_, index) => {
            const date = new Date();
            date.setDate(1);
            date.setMonth(date.getMonth() - (5 - index));
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
            return {
              key,
              label: date.toLocaleDateString(undefined, { month: "short" }),
              count: reports.filter(r => r.createdAt && new Date(r.createdAt).toISOString().slice(0, 7) === key).length
            };
          });
          const maxMonth = Math.max(1, ...monthly.map(m => m.count));
          const verifiedRate = reports.length ? Math.round((verified / reports.length) * 100) : 0;
          return (
            <>
              <div className="analysis-kpis">
                <article className="analysis-kpi">
                  <span>VERIFIED RATE</span><strong>{verifiedRate}%</strong>
                  <small>Verified / all reports</small>
                </article>
                <article className="analysis-kpi">
                  <span>PENDING REVIEW</span><strong>{pending}</strong>
                  <small>Awaiting a decision</small>
                </article>
                <article className="analysis-kpi">
                  <span>REJECTED REPORTS</span><strong>{statusCounts.find(x => x.status === "rejected")?.count || 0}</strong>
                  <small>Not accepted as verified</small>
                </article>
                <article className="analysis-kpi">
                  <span>TOP CATEGORY</span><strong className="top-category">{categoryCounts[0]?.count ? categoryCounts[0].label : "—"}</strong>
                  <small>{categoryCounts[0]?.count || 0} submitted reports</small>
                </article>
              </div>

              <div className="analysis-charts">
                <article className="analysis-card">
                  <div className="analysis-card-head">
                    <div><p className="kicker">STATUS DISTRIBUTION</p><h3>Report outcomes</h3></div>
                    <span>{reports.length} reports</span>
                  </div>
                  {statusCounts.map(item => (
                    <div className="bar-row" key={item.status}>
                      <div><span>{item.status}</span><b>{item.count}</b></div>
                      <div className="bar-track"><i className={`bar-fill bar-${item.status}`} style={{ width: `${reports.length ? item.count / reports.length * 100 : 0}%` }} /></div>
                    </div>
                  ))}
                </article>

                <article className="analysis-card">
                  <div className="analysis-card-head">
                    <div><p className="kicker">CATEGORY BREAKDOWN</p><h3>Reported scam types</h3></div>
                    <span>{categoryCounts.filter(c => c.count > 0).length} active categories</span>
                  </div>
                  {categoryCounts.map(item => (
                    <div className="bar-row" key={item.key}>
                      <div><span>{item.label}</span><b>{item.count}</b></div>
                      <div className="bar-track"><i className="bar-fill bar-category" style={{ width: `${item.count / maxCategory * 100}%` }} /></div>
                    </div>
                  ))}
                </article>

                <article className="analysis-card monthly-card">
                  <div className="analysis-card-head">
                    <div><p className="kicker">SUBMISSION ACTIVITY</p><h3>Last six months</h3></div>
                    <span>By creation date</span>
                  </div>
                  <div className="month-chart">
                    {monthly.map(item => (
                      <div className="month-column" key={item.key}>
                        <strong>{item.count}</strong>
                        <div className="month-track"><i style={{ height: `${item.count / maxMonth * 100}%` }} /></div>
                        <span>{item.label}</span>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            </>
          );
        })()}
      </section>

    </>
  );
}

function ScamChecker() {
  const { request } = useAuth();
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);

    try {
      setResult(
        await request("/api/verify", {
          method: "POST",
          body: { text, link }
        })
      );
    } catch (x) {
      setError(getMessage(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-page">
      <Heading
        eyebrow="THREAT ANALYSIS / 01"
        title="Scam intelligence scanner"
        description="Submit suspicious content for a rules-based check against known threat indicators and verified report evidence."
      />

      <div className="content-grid">
        <form className="lux-panel" onSubmit={submit}>
          <p className="kicker">INPUT / CONTENT</p>

          <label htmlFor="scan-text">
            Message or suspicious content
          </label>
          <textarea
            id="scan-text"
            rows="7"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste the suspicious message, email or text here..."
          />

          <label htmlFor="scan-link">
            Website URL <span className="optional">OPTIONAL</span>
          </label>
          <input
            id="scan-link"
            value={link}
            onChange={e => setLink(e.target.value)}
            placeholder="https://example.com"
          />

          <p className="field-help">
            Do not open suspicious links. Paste them here for analysis.
          </p>

          {error && <p className="error">{error}</p>}

          <button
            className="primary"
            disabled={busy || (!text.trim() && !link.trim())}
          >
            {busy ? "Analysing…" : "Run threat analysis ↗"}
          </button>
        </form>

        <aside className="lux-panel scan-aside">
          <p className="kicker">HOW IT WORKS</p>
          <h2>Layered signal review</h2>
          <ol>
            <li>
              <b>Content parsing</b>
              <span>
                Extracts URLs, domains, email addresses and phone numbers.
              </span>
            </li>
            <li>
              <b>Indicator matching</b>
              <span>
                Compares content against known threat indicators.
              </span>
            </li>
            <li>
              <b>Risk scoring</b>
              <span>
                Assigns a risk level based on matched evidence.
              </span>
            </li>
          </ol>
          <p className="field-help">
            A low score does not guarantee that content is safe.
            This tool is indicator-based, not an AI detector.
          </p>
        </aside>
      </div>

      {result && (
        <section className="lux-panel result-panel">
          <p className="kicker">ANALYSIS COMPLETE</p>

          <div className="result-top">
            <div>
              <span className="field-help">RISK CLASSIFICATION</span>
              <h2 className={`risk-${result.risk}`}>
                {String(result.risk).toUpperCase()} RISK
              </h2>
            </div>

            <div className="score-ring">
              <strong>{result.score}</strong>
              <span>SCORE</span>
            </div>
          </div>

          <h3>Matched signals</h3>

          {result.reasons?.length ? (
            <div className="signal-list">
              {result.reasons.map((r, i) => (
                <div className="signal-row" key={i}>
                  <span>{r.kind}</span>
                  <b>{r.value}</b>
                  <p>{r.explanation}</p>
                </div>
              ))}
            </div>
          ) : (
            <p>
              No known indicators matched. Remain cautious and
              verify independently.
            </p>
          )}
        </section>
      )}
    </section>
  );
}

function ReportForm() {
  const { request } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: "",
    scamType: "phishing_link",
    description: "",
    evidence: ""
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      await request("/api/reports", {
        method: "POST",
        body: form
      });

      navigate("/", {
        state: {
          notice: "Your report has been submitted for review. You can follow it under My reports."
        }
      });
    } catch (x) {
      setError(getMessage(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-page">
      <Heading
        eyebrow="COMMUNITY INTELLIGENCE / 02"
        title="Submit a threat report"
        description="Document a suspicious interaction. Your report enters the moderation queue before it is marked as verified."
      />

      <form className="lux-panel form-panel" onSubmit={submit}>
        <p className="kicker">REPORT DETAILS</p>

        <label htmlFor="report-title">Report title</label>
        <input
          id="report-title"
          name="title"
          maxLength="150"
          required
          value={form.title}
          onChange={update}
          placeholder="e.g. Fake delivery payment request"
        />

        <label htmlFor="report-type">Threat category</label>
        <select
          id="report-type"
          name="scamType"
          value={form.scamType}
          onChange={update}
        >
          {categories.map(([v, l]) => (
            <option value={v} key={v}>{l}</option>
          ))}
        </select>

        <label htmlFor="report-description">What happened?</label>
        <textarea
          id="report-description"
          name="description"
          rows="6"
          required
          value={form.description}
          onChange={update}
          placeholder="Describe what happened, what was requested and why it seemed suspicious..."
        />

        <label htmlFor="report-evidence">
          Evidence or suspicious indicators
          <span className="optional">OPTIONAL</span>
        </label>
        <textarea
          id="report-evidence"
          name="evidence"
          rows="3"
          value={form.evidence}
          onChange={update}
          placeholder="Paste a URL, email address, phone number or other evidence..."
        />

        {error && <p className="error">{error}</p>}

        <button className="primary" disabled={busy}>
          {busy ? "Submitting…" : "Submit report ↗"}
        </button>
      </form>
    </section>
  );
}

function Community() {
  const { request } = useAuth();
  const location = useLocation();

  const [reports, setReports] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [comments, setComments] = useState({});
  const [drafts, setDrafts] = useState({});

  async function load(q = query) {
    try {
      const data = await request(
        "/api/reports?q=" + encodeURIComponent(q)
      );
      setReports(data.reports || []);
      setError("");
    } catch (e) {
      setError(getMessage(e));
    }
  }

  useEffect(() => {
    load("");
  }, []);

  async function showComments(id) {
    try {
      const data = await request(`/api/reports/${id}/comments`);
      setComments(old => ({ ...old, [id]: data }));
    } catch (e) {
      setError(getMessage(e));
    }
  }

  async function addComment(id) {
    try {
      await request(`/api/reports/${id}/comments`, {
        method: "POST",
        body: { text: drafts[id] || "" }
      });

      setDrafts(old => ({ ...old, [id]: "" }));
      showComments(id);
    } catch (e) {
      setError(getMessage(e));
    }
  }

  return (
    <section className="content-page">
      <Heading
        eyebrow="COMMUNITY / 03"
        title="Shared threat intelligence"
        description="Explore reported scams, review verified experiences and contribute information that helps others stay alert."
      />

      {location.state?.notice && (
        <p className="notice">{location.state.notice}</p>
      )}

      <form
        className="search-bar"
        onSubmit={e => {
          e.preventDefault();
          load();
        }}
      >
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search reports by title or description…"
        />
        <button className="primary">Search</button>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="report-grid">
        {reports.map(r => (
          <article className="lux-panel report-item" key={r._id}>
            <div className="report-meta">
              <span>
                {(categories.find(c => c[0] === r.scamType) ||
                  [null, r.scamType])[1]}
              </span>
              <span className={`status status-${r.status}`}>
                {r.status}
              </span>
            </div>

            <h2>{r.title}</h2>
            <p>{r.description}</p>

            {r.evidence && (
              <div className="evidence">
                <small>SUBMITTED EVIDENCE</small>
                <p>{r.evidence}</p>
              </div>
            )}

            <div className="report-by">
              {r.reportedBy?.name || "Community member"} ·{" "}
              {r.createdAt
                ? new Date(r.createdAt).toLocaleDateString()
                : ""}
            </div>

            <Link className="text-button" to={`/reports/${r._id}`}>
              View details / edit ↗
            </Link>

            <button
              type="button"
              className="text-button"
              onClick={() => showComments(r._id)}
            >
              {comments[r._id]
                ? "Refresh comments"
                : "View / add comments"} ↗
            </button>

            {comments[r._id] && (
              <div className="comments">
                {comments[r._id].map(c => (
                  <p key={c._id}>
                    <b>{c.author?.name || "Member"}</b> {c.text}
                  </p>
                ))}

                <textarea
                  rows="2"
                  value={drafts[r._id] || ""}
                  onChange={e =>
                    setDrafts(old => ({
                      ...old,
                      [r._id]: e.target.value
                    }))
                  }
                  placeholder="Add a constructive comment…"
                />

                <button
                  type="button"
                  className="secondary"
                  disabled={!(drafts[r._id] || "").trim()}
                  onClick={() => addComment(r._id)}
                >
                  Post comment
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {!reports.length && !error && (
        <div className="lux-panel empty-state">
          No reports found. Be the first to share a threat report.
        </div>
      )}
    </section>
  );
}

function Moderation() {
  const { request } = useAuth();
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    try {
      const data = await request("/api/moderation/reports");
      setReports(Array.isArray(data) ? data : []);
      setError("");
    } catch (e) {
      setError(getMessage(e));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(id, status) {
    try {
      await request(`/api/moderation/reports/${id}/status`, {
        method: "PATCH",
        body: { status }
      });

      setNotice(`Report ${status}.`);
      load();
    } catch (e) {
      setError(getMessage(e));
    }
  }

  return (
    <section className="content-page">
      <Heading
        eyebrow="TRUST & SAFETY / 04"
        title="Moderation workspace"
        description="Review pending community reports and make a moderation decision."
      />

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}

      <div className="report-grid">
        {reports.map(r => (
          <article className="lux-panel report-item" key={r._id}>
            <span className="status status-pending">
              PENDING REVIEW
            </span>
            <h2>{r.title}</h2>
            <p>{r.description}</p>
            <p className="report-by">
              {r.scamType} · {r.reportedBy?.name || "Member"}
            </p>

            {r.evidence && (
              <div className="evidence">
                <small>EVIDENCE</small>
                <p>{r.evidence}</p>
              </div>
            )}

            <div className="actions">
              <button
                className="primary"
                onClick={() => decide(r._id, "verified")}
              >
                Verify report
              </button>
              <button
                className="secondary danger"
                onClick={() => decide(r._id, "rejected")}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>

      {!reports.length && !error && (
        <div className="lux-panel empty-state">
          The moderation queue is clear.
        </div>
      )}
    </section>
  );
}

function Indicators() {
  const { request, user } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    kind: "keyword",
    value: "",
    weight: 3,
    explanation: ""
  });

  async function load() {
    try {
      const data = await request("/api/indicators");
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(getMessage(e));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function add(e) {
    e.preventDefault();

    try {
      await request("/api/indicators", {
        method: "POST",
        body: {
          ...form,
          weight: Number(form.weight)
        }
      });

      setForm({
        kind: "keyword",
        value: "",
        weight: 3,
        explanation: ""
      });

      setNotice("Indicator created.");
      setError("");
      load();
    } catch (x) {
      setError(getMessage(x));
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this threat indicator?")) return;

    try {
      await request(`/api/indicators/${id}`, {
        method: "DELETE"
      });

      setItems(old => old.filter(i => i._id !== id));
      setNotice("Indicator deleted.");
    } catch (e) {
      setError(getMessage(e));
    }
  }

  return (
    <section className="content-page">
      <Heading
        eyebrow="DETECTION DATABASE / 05"
        title="Threat indicators"
        description="Browse the signals used by the scanner. Administrators can add and remove known indicators."
      />

      {notice && <p className="notice">{notice}</p>}
      {error && <p className="error">{error}</p>}

      {user?.role === "admin" && (
        <form className="lux-panel indicator-form" onSubmit={add}>
          <p className="kicker">ADMINISTRATOR / ADD INDICATOR</p>

          <label>Indicator type</label>
          <select
            value={form.kind}
            onChange={e =>
              setForm({ ...form, kind: e.target.value })
            }
          >
            {["keyword", "domain", "phone", "email"].map(k => (
              <option key={k}>{k}</option>
            ))}
          </select>

          <label>Value</label>
          <input
            required
            value={form.value}
            onChange={e =>
              setForm({ ...form, value: e.target.value })
            }
            placeholder="Suspicious keyword, domain, phone or email"
          />

          <label>Weight</label>
          <select
            value={form.weight}
            onChange={e =>
              setForm({ ...form, weight: e.target.value })
            }
          >
            {[1, 2, 3, 4, 5].map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>

          <label>Explanation</label>
          <input
            required
            value={form.explanation}
            onChange={e =>
              setForm({ ...form, explanation: e.target.value })
            }
            placeholder="Why this indicator is suspicious"
          />

          <button className="primary">Add indicator ↗</button>
        </form>
      )}

      <div className="indicator-grid">
        {items.map(i => (
          <article className="lux-panel indicator-item" key={i._id}>
            <div className="report-meta">
              <span>{i.kind}</span>
              <b>WEIGHT {i.weight}/5</b>
            </div>

            <h3>{i.value}</h3>
            <p>{i.explanation}</p>

            {user?.role === "admin" && (
              <button
                className="text-button"
                onClick={() => remove(i._id)}
              >
                Delete indicator
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function Navigation() {
  const { user, checking, signOut } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function exit() {
    try {
      await signOut();
      navigate("/signin", { replace: true });
    } catch (e) {
      setError(getMessage(e));
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="topbar">
        <nav className="site-nav" aria-label="Main navigation">
          <Link to="/" className="wordmark">
            <Shield />
            SCAMSHIELD
            <span className="brand-divider">/</span>
            <small>FRAUD INTELLIGENCE</small>
          </Link>

          <div className="nav-links">
            <NavLink to="/" end>Overview</NavLink>

            {!checking && user && (
              <>
                <NavLink to="/checker">Scanner</NavLink>
                <NavLink to="/report">Report</NavLink>
                <NavLink to="/community">Community</NavLink>

                {isStaff(user) && (
                  <>
                    <NavLink to="/indicators">Indicators</NavLink>
                    <NavLink to="/moderation">Moderation</NavLink>
                  </>
                )}

                {user.role === "admin" && (
                  <NavLink to="/users">Users</NavLink>
                )}

                <NavLink to="/profile">Account</NavLink>
                <button className="nav-signout" onClick={exit}>
                  Sign out
                </button>
              </>
            )}

            {!checking && !user && (
              <>
                <NavLink to="/signin">Sign in</NavLink>
                <NavLink to="/signup">Create account</NavLink>
              </>
            )}
          </div>
        </nav>
      </header>

      {error && <p className="error nav-error">{error}</p>}
    </>
  );
}

function Protect({ roles: allowed, children }) {
  const { user, checking } = useAuth();
  const loc = useLocation();

  if (checking) {
    return <p className="loading">Restoring your secure session…</p>;
  }

  if (!user) {
    return (
      <Navigate
        to="/signin"
        replace
        state={{ from: loc.pathname }}
      />
    );
  }

  if (allowed && !allowed.includes(user.role)) {
    return <NoAccess />;
  }

  return children;
}

function SignInPage() {
  const { user, checking, signIn, sessionMessage } = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();

  if (checking) return <p className="loading">Checking session…</p>;
  if (user) return <Navigate to="/" replace />;

  return (
    <SignIn
      defaultEmail={state?.email}
      notice={state?.notice || sessionMessage}
      onSubmit={async values => {
        await signIn(values);
        navigate(state?.from || "/", { replace: true });
      }}
    />
  );
}

function SignUpPage() {
  const { user, checking, signUp } = useAuth();
  const navigate = useNavigate();

  if (checking) return <p className="loading">Checking session…</p>;
  if (user) return <Navigate to="/" replace />;

  return (
    <SignUp
      onSubmit={async values => {
        await signUp(values);
        navigate("/signin", {
          replace: true,
          state: {
            email: values.email,
            notice: "Account created. Sign in to continue."
          }
        });
      }}
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navigation />

        <main id="main">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/reports/:id" element={<ReportDetails />} />
            <Route
              path="/reports/:id/edit"
              element={<Protect><EditReport /></Protect>}
            />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/signup" element={<SignUpPage />} />

            <Route
              path="/checker"
              element={<Protect><ScamChecker /></Protect>}
            />
            <Route
              path="/report"
              element={<Protect><ReportForm /></Protect>}
            />
            <Route
              path="/community"
              element={<Protect><Community /></Protect>}
            />
            <Route
              path="/indicators"
              element={
                <Protect roles={["admin", "moderator"]}>
                  <Indicators />
                </Protect>
              }
            />
            <Route
              path="/moderation"
              element={
                <Protect roles={["admin", "moderator"]}>
                  <Moderation />
                </Protect>
              }
            />
            <Route
              path="/profile"
              element={<Protect><Profile /></Protect>}
            />
            <Route
              path="/users"
              element={
                <Protect roles={["admin"]}>
                  <Users />
                </Protect>
              }
            />
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </main>

        <footer className="site-footer">
          <span>
            SCAMSHIELD <small>SECURE TOGETHER.</small>
          </span>
          <span className="footer-credit">
            A NEXORA PROJECT
            <img src="/team-nexora.png" alt="Team NEXORA" width="79" height="20" />
          </span>
        </footer>
      </AuthProvider>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
