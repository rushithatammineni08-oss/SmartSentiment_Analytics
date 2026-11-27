
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, BarChart3, BrainCircuit, CheckCircle2, Clock3,
  FileDown, FileSpreadsheet, LayoutDashboard, Menu, MessageSquareText,
  RefreshCw, Search, Send, Sparkles, Upload, X, Zap
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

import {
  getDashboardStats, getHistory, analyzeText,
  analyzeBatch, getBatchHistory, downloadBatchCSV, downloadBatchPDF
} from "./services/api";

import "./App.css";

const COLORS = ["#8B5CF6", "#F43F5E", "#F59E0B"];

function unwrap(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function App() {
  const [page, setPage] = useState("Dashboard");
  const [stats, setStats] = useState({});
  const [history, setHistory] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [batchFile, setBatchFile] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, historyResponse, batchResponse] =
        await Promise.all([
          getDashboardStats(),
          getHistory(),
          getBatchHistory()
        ]);

      setStats(unwrap(statsResponse));
      const h = unwrap(historyResponse);
      const b = unwrap(batchResponse);

      setHistory(Array.isArray(h) ? h : h?.analyses ?? h?.history ?? []);
      setBatches(Array.isArray(b) ? b : b?.batches ?? b?.history ?? []);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Unable to load dashboard. Check that the Flask server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const distribution = stats?.sentiment_distribution ?? {};
  const total = Number(stats?.total_analyses ?? 0);
  const positive = Number(distribution?.Positive ?? distribution?.positive ?? 0);
  const negative = Number(distribution?.Negative ?? distribution?.negative ?? 0);
  const neutral = Number(distribution?.Neutral ?? distribution?.neutral ?? 0);

  const chartData = [
    { name: "Positive", value: positive },
    { name: "Negative", value: negative },
    { name: "Neutral", value: neutral }
  ];

  const filteredHistory = useMemo(() => {
    const term = search.toLowerCase();
    return history.filter((item) =>
      String(item.text ?? "").toLowerCase().includes(term) ||
      String(item.sentiment ?? "").toLowerCase().includes(term)
    );
  }, [history, search]);

  async function handleAnalyze(event) {
    event.preventDefault();
    if (!text.trim()) return;

    setAnalyzing(true);
    setError("");
    setResult(null);

    try {
      const response = await analyzeText(text.trim());
      const payload = response?.data ?? {};
      setResult(payload.data ?? payload);
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.message || "Text analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleBatch(event) {
    event.preventDefault();
    if (!batchFile) {
      setError("Please select a CSV file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", batchFile);

    setBatchLoading(true);
    setError("");
    setBatchResult(null);

    try {
      const response = await analyzeBatch(formData);
      setBatchResult(response?.data?.data ?? response?.data ?? {});
      await loadDashboard();
    } catch (err) {
      setError(err?.response?.data?.message || "Batch analysis failed.");
    } finally {
      setBatchLoading(false);
    }
  }

  async function downloadReport(id, type) {
    try {
      const response = type === "pdf"
        ? await downloadBatchPDF(id)
        : await downloadBatchCSV(id);

      const blob = new Blob([response.data], {
        type: type === "pdf" ? "application/pdf" : "text/csv"
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `sentiment-report-${id}.${type}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      setError(`Unable to download ${type.toUpperCase()} report.`);
    }
  }

  const navItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Analyse Text", icon: MessageSquareText },
    { name: "Batch Analysis", icon: FileSpreadsheet },
    { name: "History", icon: Clock3 }
  ];

  function navigate(name) {
    setPage(name);
    setMobileMenu(false);
    setError("");
  }

  function sentimentClass(value) {
    const v = String(value ?? "").toLowerCase();
    if (v === "positive") return "positive";
    if (v === "negative") return "negative";
    return "neutral";
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  }

  function StatCard({ label, value, icon: Icon, tone, detail }) {
    return (
      <div className="stat-card">
        <div className={`stat-icon ${tone}`}><Icon size={21} /></div>
        <div className="stat-copy">
          <span>{label}</span>
          <strong>{Number(value ?? 0).toLocaleString()}</strong>
          <small>{detail}</small>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><BrainCircuit size={25} /></div>
          <div>
            <strong>SmartSentiment</strong>
            <span>ANALYTICS PLATFORM</span>
          </div>
          <button className="mobile-close" onClick={() => setMobileMenu(false)}>
            <X size={19} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => navigate(name)}
            >
              <Icon size={19} />
              <span>{name}</span>
              {page === name && <span className="active-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-heading">
              <span className="status-dot" /> System status
            </div>
            <p>Analytics workspace</p>
            <small>Connected to local backend</small>
          </div>
          <div className="sidebar-footer">
            <div className="avatar">SA</div>
            <div><strong>Sentiment Admin</strong><span>Project workspace</span></div>
          </div>
        </div>
      </aside>

      {mobileMenu && <button className="mobile-overlay" onClick={() => setMobileMenu(false)} />}

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu" onClick={() => setMobileMenu(true)}>
              <Menu size={21} />
            </button>
            <div>
              <div className="breadcrumb">Workspace <span>/</span> {page}</div>
              <h2>{page}</h2>
            </div>
          </div>
          <div className="topbar-actions">
            <div className="live-status"><span className="status-dot" /> Live workspace</div>
            <button className="icon-button" title="Refresh data" onClick={loadDashboard}>
              <RefreshCw size={18} />
            </button>
          </div>
        </header>

        <div className="content-area">
          {error && (
            <div className="alert-error">
              <span>{error}</span>
              <button onClick={() => setError("")}><X size={17} /></button>
            </div>
          )}

          {page === "Dashboard" && (
            <>
              <section className="welcome-banner">
                <div className="banner-orb orb-one" />
                <div className="banner-orb orb-two" />
                <div className="banner-content">
                  <div className="eyebrow"><Sparkles size={14} /> SENTIMENT INTELLIGENCE</div>
                  <h1>Understand every <span>customer voice.</span></h1>
                  <p>Turn feedback into meaningful insights with sentiment analytics.</p>
                  <button className="banner-button" onClick={() => navigate("Analyse Text")}>
                    Analyse feedback <Send size={16} />
                  </button>
                </div>
                <div className="banner-art"><BrainCircuit size={112} strokeWidth={1.1} /></div>
              </section>

              <div className="section-heading">
                <div><h3>Performance overview</h3><p>Your sentiment analytics at a glance</p></div>
                <span className="updated-label"><Activity size={14} /> Live data</span>
              </div>

              <section className="stats-grid">
                <StatCard label="Total analyses" value={total} icon={BarChart3} tone="purple" detail="All recorded analyses" />
                <StatCard label="Positive feedback" value={positive} icon={CheckCircle2} tone="green" detail="Positive sentiment" />
                <StatCard label="Negative feedback" value={negative} icon={Zap} tone="red" detail="Needs attention" />
                <StatCard label="Neutral feedback" value={neutral} icon={Activity} tone="amber" detail="Neutral sentiment" />
              </section>

              <section className="dashboard-grid">
                <div className="panel chart-panel">
                  <div className="panel-heading">
                    <div><h3>Sentiment distribution</h3><p>Breakdown of analysed feedback</p></div>
                    <span className="panel-tag">OVERVIEW</span>
                  </div>
                  {total > 0 ? (
                    <div className="donut-layout">
                      <div className="donut-chart">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={67} outerRadius={94} paddingAngle={5} stroke="none">
                              {chartData.map((entry, index) => <Cell key={entry.name} fill={COLORS[index]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: "#171A2E", border: "1px solid #30334B", borderRadius: 10, color: "#fff" }} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center"><strong>{total}</strong><span>ANALYSES</span></div>
                      </div>
                      <div className="legend-list">
                        {chartData.map((item, index) => (
                          <div className="legend-item" key={item.name}>
                            <span className="legend-dot" style={{ background: COLORS[index] }} />
                            <span>{item.name}</span><strong>{item.value}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : <div className="empty-chart">Your sentiment distribution will appear here after your first analysis.</div>}
                </div>

                <div className="panel insight-panel">
                  <div className="panel-heading"><div><h3>Quick insights</h3><p>Workspace summary</p></div><Sparkles size={19} className="purple-text" /></div>
                  <div className="insight-highlight">
                    <div className="insight-icon"><BrainCircuit size={21} /></div>
                    <div><strong>{total ? "Analytics are building" : "Ready for your first insight"}</strong><p>{total ? `${total} feedback entries have been recorded.` : "Submit feedback to start discovering sentiment patterns."}</p></div>
                  </div>
                  <div className="insight-row"><span>Positive share</span><strong>{total ? `${Math.round(positive / total * 100)}%` : "0%"}</strong></div>
                  <div className="progress-track"><div style={{ width: `${total ? positive / total * 100 : 0}%` }} /></div>
                  <div className="insight-row"><span>Negative share</span><strong>{total ? `${Math.round(negative / total * 100)}%` : "0%"}</strong></div>
                  <div className="progress-track red-track"><div style={{ width: `${total ? negative / total * 100 : 0}%` }} /></div>
                  <button className="text-action" onClick={() => navigate("History")}>Explore analysis history →</button>
                </div>
              </section>

              <section className="panel recent-panel">
                <div className="panel-heading">
                  <div><h3>Recent analyses</h3><p>Latest customer feedback processed</p></div>
                  <button className="text-action" onClick={() => navigate("History")}>View all →</button>
                </div>
                <HistoryTable items={history.slice(0, 5)} sentimentClass={sentimentClass} formatDate={formatDate} />
              </section>
              {loading && <div className="loading-line">Refreshing workspace data…</div>}
            </>
          )}

          {page === "Analyse Text" && (
            <section className="analysis-layout">
              <div className="page-intro">
                <div className="eyebrow purple-eyebrow"><Sparkles size={14} /> TEXT INTELLIGENCE</div>
                <h1>Analyse customer feedback</h1>
                <p>Enter a review, comment or message to identify its sentiment.</p>
              </div>
              <div className="panel analyzer-panel">
                <div className="panel-heading"><div><h3>Text sentiment analyser</h3><p>Enter the feedback you want to analyse</p></div><MessageSquareText size={22} className="purple-text" /></div>
                <form onSubmit={handleAnalyze}>
                  <label className="field-label">YOUR TEXT</label>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Example: I absolutely love this product. The quality is excellent and delivery was very fast..." rows={7} maxLength={5000} />
                  <div className="textarea-footer"><span>{text.length} / 5000 characters</span><button type="button" className="clear-button" onClick={() => { setText(""); setResult(null); }}>Clear text</button></div>
                  <button className="primary-button" type="submit" disabled={analyzing || !text.trim()}>
                    {analyzing ? <><RefreshCw size={17} className="spin" /> Analysing…</> : <><Sparkles size={17} /> Analyse sentiment</>}
                  </button>
                </form>
              </div>

              {result && (
                <div className="panel result-panel">
                  <div className="panel-heading"><div><h3>Analysis result</h3><p>Your feedback has been processed</p></div><CheckCircle2 size={22} className="green-text" /></div>
                  <div className="result-main">
                    <div className={`result-badge ${sentimentClass(result.sentiment)}`}>{result.sentiment ?? "Unknown"}</div>
                    <div><strong>Detected sentiment</strong><p>Classification based on the text polarity analysis.</p></div>
                  </div>
                  {result.scores && (
                    <div className="score-grid">
                      {["positive", "negative", "neutral", "compound"].map((key) => (
                        <div className="score-card" key={key}><span>{key}</span><strong>{result.scores[key] ?? "—"}</strong></div>
                      ))}
                    </div>
                  )}
                  <div className="result-note">Polarity scores describe the sentiment expressed in the text. They are not model confidence or accuracy percentages.</div>
                </div>
              )}
            </section>
          )}

          {page === "Batch Analysis" && (
            <section className="analysis-layout">
              <div className="page-intro"><div className="eyebrow purple-eyebrow"><FileSpreadsheet size={14} /> BULK PROCESSING</div><h1>Batch sentiment analysis</h1><p>Analyse multiple customer reviews from a CSV file.</p></div>
              <div className="panel analyzer-panel">
                <div className="panel-heading"><div><h3>Upload your dataset</h3><p>Select a CSV file containing a text column</p></div><Upload size={22} className="purple-text" /></div>
                <form onSubmit={handleBatch}>
                  <label className="upload-zone">
                    <input type="file" accept=".csv,text/csv" onChange={(e) => setBatchFile(e.target.files?.[0] ?? null)} />
                    <div className="upload-icon"><Upload size={25} /></div>
                    <strong>{batchFile ? batchFile.name : "Drop your CSV file here"}</strong>
                    <span>{batchFile ? `${(batchFile.size / 1024).toFixed(1)} KB · Selected` : "or click to browse · CSV format"}</span>
                  </label>
                  <button className="primary-button" type="submit" disabled={batchLoading || !batchFile}>
                    {batchLoading ? <><RefreshCw size={17} className="spin" /> Processing…</> : <><Zap size={17} /> Run batch analysis</>}
                  </button>
                </form>
              </div>
              {batchResult && (
                <div className="panel result-panel">
                  <div className="panel-heading"><div><h3>Batch completed</h3><p>Batch processing response</p></div><CheckCircle2 size={22} className="green-text" /></div>
                  <div className="stats-grid compact-stats">
                    <StatCard label="Rows analysed" value={batchResult.analyzed_count ?? batchResult.total_rows ?? 0} icon={FileSpreadsheet} tone="purple" detail="Processed records" />
                    <StatCard label="Positive" value={batchResult.positive_count ?? batchResult.positive ?? 0} icon={CheckCircle2} tone="green" detail="Positive results" />
                    <StatCard label="Negative" value={batchResult.negative_count ?? batchResult.negative ?? 0} icon={Zap} tone="red" detail="Negative results" />
                    <StatCard label="Neutral" value={batchResult.neutral_count ?? batchResult.neutral ?? 0} icon={Activity} tone="amber" detail="Neutral results" />
                  </div>
                  <p className="result-note">Batch ID: {batchResult.batch_id ?? "Check batch history for details."}</p>
                </div>
              )}
              <div className="panel recent-panel"><div className="panel-heading"><div><h3>Batch history</h3><p>Previously processed datasets</p></div></div>
                <div className="batch-list">
                  {batches.length ? batches.map((batch, index) => {
                    const id = batch.batch_id ?? batch._id;
                    return <div className="batch-row" key={id ?? index}><div className="batch-file-icon"><FileSpreadsheet size={20} /></div><div className="batch-info"><strong>Batch {String(id ?? "").slice(-8) || index + 1}</strong><span>{formatDate(batch.created_at)} · {batch.analyzed_count ?? 0} records</span></div><div className="batch-actions"><button onClick={() => downloadReport(id, "csv")} title="Download CSV"><FileDown size={17} /> CSV</button><button onClick={() => downloadReport(id, "pdf")} title="Download PDF"><FileDown size={17} /> PDF</button></div></div>;
                  }) : <div className="empty-chart">No batch reports yet. Upload a CSV to get started.</div>}
                </div>
              </div>
            </section>
          )}

          {page === "History" && (
            <section className="analysis-layout">
              <div className="page-intro"><div className="eyebrow purple-eyebrow"><Clock3 size={14} /> ACTIVITY LOG</div><h1>Analysis history</h1><p>Search and review your previously analysed feedback.</p></div>
              <div className="panel recent-panel">
                <div className="history-toolbar"><div><h3>All analyses</h3><p>{history.length} recorded entries</p></div><div className="search-box"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search feedback…" /></div></div>
                <HistoryTable items={filteredHistory} sentimentClass={sentimentClass} formatDate={formatDate} />
              </div>
            </section>
          )}

          <footer className="app-footer"><span>SmartSentiment Analytics</span><span>Sentiment intelligence workspace · Built for insight</span></footer>
        </div>
      </main>
    </div>
  );
}

function HistoryTable({ items, sentimentClass, formatDate }) {
  if (!items?.length) return <div className="empty-chart">No analysis records found yet.</div>;

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>FEEDBACK TEXT</th><th>SENTIMENT</th><th>DATE & TIME</th></tr></thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.analysis_id ?? item._id ?? index}>
              <td className="feedback-cell">{item.text ?? "—"}</td>
              <td><span className={`sentiment-pill ${sentimentClass(item.sentiment)}`}>{item.sentiment ?? "Unknown"}</span></td>
              <td className="date-cell">{formatDate(item.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
