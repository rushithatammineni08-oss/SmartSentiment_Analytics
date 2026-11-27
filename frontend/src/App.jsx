
import React, {
  useCallback, useEffect, useMemo, useRef, useState
} from "react";

import {
  Activity, AudioLines, BarChart3, BrainCircuit, CheckCircle2,
  Clock3, Download, FileSpreadsheet, FileText, LayoutDashboard,
  Menu, MessageSquareText, Mic, MicOff, RefreshCw, Search,
  Settings, Sparkles, Upload, X, Zap, AlertCircle, Smile, Frown,
  Meh, Play, Trash2, ChevronRight, Database, Target,
  WandSparkles, History as HistoryIcon, Save, ShieldCheck
} from "lucide-react";

import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

import {
  getDashboardStats, getHistory, analyzeText, analyzeBatch,
  getBatchHistory, downloadBatchCSV, downloadBatchPDF,
  getEvaluationRecords, verifyEvaluationRecord, getEvaluationMetrics
} from "./services/api";

import "./App.css";

const NAV_ITEMS = [
  { name: "Dashboard", icon: LayoutDashboard, group: "Workspace" },
  { name: "AI Studio", icon: Sparkles, group: "Workspace" },
  { name: "Analyse Text", icon: MessageSquareText, group: "Workspace" },
  { name: "Voice Analysis", icon: AudioLines, group: "Workspace" },
  { name: "Batch Analysis", icon: FileSpreadsheet, group: "Workspace" },
  { name: "History", icon: HistoryIcon, group: "Manage" },
  { name: "Model Evaluation", icon: BarChart3, group: "Manage" },
  { name: "Reports", icon: FileText, group: "Manage" },
  { name: "Settings", icon: Settings, group: "System" }
];

const COLORS = {
  Positive: "#16a779",
  Negative: "#e35b70",
  Neutral: "#8290a6"
};

const LABELS = ["Positive", "Negative", "Neutral"];

const SAMPLE_PROMPTS = [
  "The product quality is excellent and delivery was very fast.",
  "I am extremely disappointed with the poor customer service.",
  "The package arrived today and the product is as described."
];

function getPayload(response) {
  return response?.data?.data ?? response?.data ?? response ?? {};
}

function getSentiment(result) {
  const raw = result?.sentiment ?? result?.prediction ?? result?.label ?? "";
  const value = String(raw).toLowerCase();

  if (value.includes("positive")) return "Positive";
  if (value.includes("negative")) return "Negative";
  if (value.includes("neutral")) return "Neutral";
  return "Unknown";
}

function getScores(result) {
  const scores = result?.scores ?? result?.sentiment_scores ?? {};

  return {
    positive: Number(scores.positive ?? result?.positive ?? 0),
    negative: Number(scores.negative ?? result?.negative ?? 0),
    neutral: Number(scores.neutral ?? result?.neutral ?? 0),
    compound: Number(scores.compound ?? result?.compound ?? 0)
  };
}

function formatDate(value) {
  if (!value) return "—";

  let dateValue = value;

  if (typeof value === "string") {
    const trimmed = value.trim();

    // Treat timestamps without a timezone as UTC.
    const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
    dateValue = hasTimezone ? trimmed : `${trimmed}Z`;
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function MetricCard({ title, value, detail, icon: Icon, tone = "blue" }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${tone}`}>
          <Icon size={19} />
        </div>
        <small>{title}</small>
      </div>
      <h3>{value}</h3>
      <p>{detail}</p>
    </div>
  );
}

function SentimentBadge({ sentiment }) {
  const normalized = getSentiment({ sentiment });
  return (
    <span className={`sentiment-badge sentiment-${normalized.toLowerCase()}`}>
      {normalized}
    </span>
  );
}

function ScoreBar({ label, value, tone }) {
  const safeValue = Math.max(0, Math.min(1, Number(value) || 0));

  return (
    <div className="score-row">
      <div className="score-label">
        <span>{label}</span>
        <strong>{(safeValue * 100).toFixed(1)}%</strong>
      </div>
      <div className="score-track">
        <div
          className={`score-fill ${tone}`}
          style={{ width: `${safeValue * 100}%` }}
        />
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon = Activity, title, description }) {
  return (
    <div className="result-empty">
      <Icon />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

function App() {
  const [page, setPage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [stats, setStats] = useState({
    total_analyses: 0,
    positive: 0,
    negative: 0,
    neutral: 0
  });

  const [history, setHistory] = useState([]);
  const [batchHistory, setBatchHistory] = useState([]);

  const [text, setText] = useState("");
  const [textResult, setTextResult] = useState(null);

  const [studioText, setStudioText] = useState("");
  const [studioResult, setStudioResult] = useState(null);
  const [studioLoading, setStudioLoading] = useState(false);

  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState(null);
  const recognitionRef = useRef(null);

  const [batchFile, setBatchFile] = useState(null);
  const [batchResult, setBatchResult] = useState(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const [historySearch, setHistorySearch] = useState("");
  const [historyFilter, setHistoryFilter] = useState("All");

  // MongoDB model evaluation state
  const [evaluationRecords, setEvaluationRecords] = useState([]);
  const [evaluationMetrics, setEvaluationMetrics] = useState(null);
  const [evaluationLoading, setEvaluationLoading] = useState(false);
  const [savingRecord, setSavingRecord] = useState("");
  const [actualLabels, setActualLabels] = useState({});
  const [evaluationSearch, setEvaluationSearch] = useState("");
  const [evaluationFilter, setEvaluationFilter] = useState("All");

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, historyResponse, batchesResponse] =
        await Promise.allSettled([
          getDashboardStats(),
          getHistory(),
          getBatchHistory()
        ]);

      if (statsResponse.status === "fulfilled") {
        setStats(getPayload(statsResponse.value));
      }

      if (historyResponse.status === "fulfilled") {
        const payload = getPayload(historyResponse.value);
        setHistory(
          Array.isArray(payload)
            ? payload
            : payload?.history ?? payload?.results ?? []
        );
      }

      if (batchesResponse.status === "fulfilled") {
        const payload = getPayload(batchesResponse.value);
        setBatchHistory(
          Array.isArray(payload)
            ? payload
            : payload?.data ?? payload?.batches ?? []
        );
      }

      if (
        statsResponse.status === "rejected" &&
        historyResponse.status === "rejected" &&
        batchesResponse.status === "rejected"
      ) {
        throw new Error(
          "Unable to connect to the backend. Check that Flask is running."
        );
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Unable to load dashboard data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Load MongoDB records and backend-calculated evaluation metrics.
  const loadEvaluation = useCallback(async () => {
    setEvaluationLoading(true);
    setError("");

    try {
      const [recordsResponse, metricsResponse] = await Promise.all([
        getEvaluationRecords(500),
        getEvaluationMetrics()
      ]);

      const recordsData = recordsResponse?.data ?? {};
      const metricsData = metricsResponse?.data?.data ??
        metricsResponse?.data ?? {};

      const records = Array.isArray(recordsData.data)
        ? recordsData.data
        : [];

      setEvaluationRecords(records);
      setEvaluationMetrics(metricsData);

      setActualLabels((previous) => {
        const next = { ...previous };

        records.forEach((record) => {
          const id = record.analysis_id;
          if (id && record.actual_sentiment) {
            next[id] = record.actual_sentiment;
          } else if (id && !next[id]) {
            next[id] = "";
          }
        });

        return next;
      });
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Unable to load MongoDB evaluation records."
      );
    } finally {
      setEvaluationLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (page === "Model Evaluation") {
      loadEvaluation();
    }
  }, [page, loadEvaluation]);

  useEffect(() => {
    if (!success) return undefined;
    const timeout = setTimeout(() => setSuccess(""), 3500);
    return () => clearTimeout(timeout);
  }, [success]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, []);

  const distribution = useMemo(() => [
    { name: "Positive", value: Number(stats.positive ?? 0), color: COLORS.Positive },
    { name: "Negative", value: Number(stats.negative ?? 0), color: COLORS.Negative },
    { name: "Neutral", value: Number(stats.neutral ?? 0), color: COLORS.Neutral }
  ], [stats]);

  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const sentiment = getSentiment(item);
      const matchesFilter =
        historyFilter === "All" || sentiment === historyFilter;

      const search = historySearch.toLowerCase();

      const matchesSearch =
        String(item.text ?? "").toLowerCase().includes(search) ||
        sentiment.toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    });
  }, [history, historyFilter, historySearch]);

  const chartData = useMemo(() => [
    { name: "Positive", count: Number(stats.positive ?? 0) },
    { name: "Negative", count: Number(stats.negative ?? 0) },
    { name: "Neutral", count: Number(stats.neutral ?? 0) }
  ], [stats]);

  const runTextAnalysis = async (value, target = "text") => {
    const cleanText = String(value ?? "").trim();

    if (!cleanText) {
      setError("Please enter some text before analysing.");
      return null;
    }

    setError("");
    setSuccess("");

    if (target === "studio") setStudioLoading(true);
    else setLoading(true);

    try {
      const response = await analyzeText(cleanText);
      const payload = getPayload(response);

      const result = {
        ...payload,
        text: payload.text ?? cleanText,
        sentiment: getSentiment(payload),
        scores: getScores(payload)
      };

      if (target === "studio") setStudioResult(result);
      if (target === "text") setTextResult(result);
      if (target === "voice") setVoiceResult(result);

      await refreshData();
      return result;
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Text analysis failed."
      );
      return null;
    } finally {
      if (target === "studio") setStudioLoading(false);
      else setLoading(false);
    }
  };

  const handleTextAnalyze = () => runTextAnalysis(text, "text");
  const handleStudioAnalyze = () => runTextAnalysis(studioText, "studio");

  const handleVoiceAnalyze = () => {
    if (!voiceTranscript.trim()) {
      setError("Please record or enter a voice transcript first.");
      return;
    }
    runTextAnalysis(voiceTranscript, "voice");
  };

  const startVoiceRecognition = () => {
    setError("");
    setSuccess("");

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Speech recognition is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => setVoiceListening(true);

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += transcript + " ";
        else interimText += transcript;
      }

      if (finalText) {
        setVoiceTranscript((previous) =>
          `${previous} ${finalText}`.trim()
        );
      } else if (interimText) {
        setVoiceTranscript((previous) =>
          previous.trim() ? previous : interimText
        );
      }
    };

    recognition.onerror = (event) => {
      setVoiceListening(false);
      setError(`Speech recognition error: ${event.error}`);
    };

    recognition.onend = () => setVoiceListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoiceRecognition = () => {
    recognitionRef.current?.stop();
    setVoiceListening(false);
  };

  const handleBatchAnalyze = async () => {
    if (!batchFile) {
      setError("Please select a CSV file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", batchFile);

    setBatchLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await analyzeBatch(formData);
      const payload = getPayload(response);

      const batchPayload = {
        ...payload,
        batch_id: response?.data?.batch_id ?? payload.batch_id
      };

      setBatchResult(batchPayload);
      setSuccess("Batch analysis completed successfully.");
      await refreshData();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Batch analysis failed."
      );
    } finally {
      setBatchLoading(false);
    }
  };

  const exportBatch = async (type, batchId) => {
    if (!batchId) {
      setError("Batch ID is not available for this report.");
      return;
    }

    try {
      setError("");

      const response = type === "csv"
        ? await downloadBatchCSV(batchId)
        : await downloadBatchPDF(batchId);

      downloadBlob(
        response.data,
        `smart-sentiment-batch-${batchId}.${type}`
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        `Unable to download ${type.toUpperCase()} report.`
      );
    }
  };

  // Save the human-verified actual label for a MongoDB record.
  const handleVerifyRecord = async (record) => {
    const id = record.analysis_id;
    const actualSentiment = actualLabels[id];

    if (!actualSentiment || !LABELS.includes(actualSentiment)) {
      setError("Please select the actual sentiment before saving.");
      return;
    }

    setSavingRecord(id);
    setError("");
    setSuccess("");

    try {
      await verifyEvaluationRecord(id, actualSentiment);
      setSuccess("Actual sentiment saved successfully.");

      // Reload records and metrics from MongoDB.
      await loadEvaluation();
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Unable to save the verified sentiment."
      );
    } finally {
      setSavingRecord("");
    }
  };

  const changePage = (name) => {
    setPage(name);
    setSidebarOpen(false);
    setError("");
    setSuccess("");
  };

  const evaluationSummary = evaluationMetrics ?? {};

  const filteredEvaluationRecords = useMemo(() => {
    return evaluationRecords.filter((record) => {
      const predicted = getSentiment(record);
      const verified = Boolean(record.actual_sentiment);

      const matchesFilter =
        evaluationFilter === "All" ||
        (evaluationFilter === "Verified" && verified) ||
        (evaluationFilter === "Pending" && !verified) ||
        predicted === evaluationFilter;

      const search = evaluationSearch.toLowerCase();

      const matchesSearch =
        String(record.text ?? "").toLowerCase().includes(search) ||
        predicted.toLowerCase().includes(search) ||
        String(record.actual_sentiment ?? "").toLowerCase().includes(search);

      return matchesFilter && matchesSearch;
    });
  }, [evaluationRecords, evaluationFilter, evaluationSearch]);

  const renderDashboard = () => (
    <>
      <div className="welcome-banner fade-in">
        <div className="banner-tag">
          <Sparkles size={13} /> AI-powered sentiment intelligence
        </div>
        <h2>Understand every customer voice.</h2>
        <p>
          Transform customer feedback into meaningful insights with intelligent
          sentiment analysis, real-time text processing and batch analytics.
        </p>
      </div>

      <div className="stats-grid">
        <MetricCard
          title="Total Analyses"
          value={stats.total_analyses ?? 0}
          detail="All processed text records"
          icon={Activity}
          tone="blue"
        />
        <MetricCard
          title="Positive"
          value={stats.positive ?? 0}
          detail="Positive sentiment records"
          icon={Smile}
          tone="green"
        />
        <MetricCard
          title="Negative"
          value={stats.negative ?? 0}
          detail="Negative sentiment records"
          icon={Frown}
          tone="red"
        />
        <MetricCard
          title="Neutral"
          value={stats.neutral ?? 0}
          detail="Neutral sentiment records"
          icon={Meh}
          tone="cyan"
        />
      </div>

      <div className="dashboard-grid">
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3>Sentiment distribution</h3>
              <p>Overview of analysed customer feedback</p>
            </div>
            <span className="sentiment-badge sentiment-neutral">Live data</span>
          </div>

          <div className="chart-container">
            {Number(stats.total_analyses ?? 0) > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={distribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={65}
                    outerRadius={94}
                    paddingAngle={4}
                  >
                    {distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={30} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={BarChart3}
                title="No analysis data yet"
                description="Analyse your first review to populate the dashboard charts."
              />
            )}
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3>Sentiment overview</h3>
              <p>Number of records by sentiment</p>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#edf1f7"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#8290a6" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#8290a6" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar dataKey="count" radius={[7, 7, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[entry.name]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-header">
          <div>
            <h3>Recent analyses</h3>
            <p className="section-subtitle">Your latest processed feedback</p>
          </div>
          <button
            className="outline-btn"
            onClick={() => changePage("History")}
          >
            View all <ChevronRight size={14} />
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Review text</th>
                <th>Sentiment</th>
                <th>Date analysed</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 5).map((item, index) => (
                <tr key={item.analysis_id ?? item._id ?? index}>
                  <td>
                    {String(item.text ?? "").slice(0, 85)}
                    {String(item.text ?? "").length > 85 ? "…" : ""}
                  </td>
                  <td><SentimentBadge sentiment={item.sentiment} /></td>
                  <td>{formatDate(item.created_at)}</td>
                </tr>
              ))}
              {!history.length && (
                <tr>
                  <td colSpan="3" className="table-empty">
                    No analyses available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const renderStudio = () => (
    <>
      <div className="studio-hero fade-in">
        <div className="banner-tag">
          <WandSparkles size={13} /> SmartSentiment AI Studio
        </div>
        <h2>Your intelligent feedback workspace.</h2>
        <p>
          Analyse customer language, understand sentiment polarity and turn
          unstructured feedback into clear, actionable information.
        </p>
      </div>

      <div className="studio-layout">
        <section className="studio-card">
          <h3><MessageSquareText size={17} /> Analysis workspace</h3>
          <p>Enter customer feedback below or choose an example to get started.</p>

          <textarea
            className="studio-input"
            value={studioText}
            onChange={(event) => setStudioText(event.target.value)}
            placeholder="Paste a customer review, product feedback or service comment here..."
          />

          <div className="studio-examples">
            {SAMPLE_PROMPTS.map((prompt, index) => (
              <button key={index} onClick={() => setStudioText(prompt)}>
                Example {index + 1}
              </button>
            ))}
          </div>

          <button
            className="primary-btn"
            onClick={handleStudioAnalyze}
            disabled={studioLoading || !studioText.trim()}
          >
            {studioLoading
              ? <RefreshCw size={15} className="spin" />
              : <Sparkles size={15} />}
            {studioLoading ? "Analysing..." : "Analyse with AI"}
          </button>
        </section>

        <section className="studio-card">
          <h3><BrainCircuit size={17} /> Intelligence results</h3>
          <p>Sentiment classification and polarity scores returned by your backend.</p>

          {studioResult ? (
            <div className="studio-result fade-in">
              <div className="studio-result-header">
                <h4>Classification result</h4>
                <SentimentBadge sentiment={studioResult.sentiment} />
              </div>
              <div className="result-text">{studioResult.text}</div>

              <div className="studio-score-grid">
                <div className="studio-score-item">
                  <small>Positive</small>
                  <strong>{(studioResult.scores.positive * 100).toFixed(1)}%</strong>
                </div>
                <div className="studio-score-item">
                  <small>Negative</small>
                  <strong>{(studioResult.scores.negative * 100).toFixed(1)}%</strong>
                </div>
                <div className="studio-score-item">
                  <small>Neutral</small>
                  <strong>{(studioResult.scores.neutral * 100).toFixed(1)}%</strong>
                </div>
              </div>

              <ScoreBar label="Positive polarity" value={studioResult.scores.positive} tone="positive" />
              <ScoreBar label="Negative polarity" value={studioResult.scores.negative} tone="negative" />
              <ScoreBar label="Neutral polarity" value={studioResult.scores.neutral} tone="neutral" />

              <div className="evaluation-note">
                These are sentiment polarity scores from the configured VADER
                sentiment engine, not model confidence or accuracy.
              </div>
            </div>
          ) : (
            <EmptyState
              icon={BrainCircuit}
              title="Your results will appear here"
              description="Submit text to see the sentiment classification and polarity scores."
            />
          )}
        </section>
      </div>
    </>
  );

  const renderTextAnalysis = () => (
    <>
      <div className="page-heading">
        <h2>Analyse Text</h2>
        <p>Classify individual customer reviews and feedback.</p>
      </div>

      <div className="analysis-layout">
        <section className="analysis-input-card">
          <h3 className="section-title">Input text</h3>
          <p className="section-subtitle">Enter the feedback you want to analyse.</p>

          <div className="form-group">
            <label htmlFor="review-text">Customer review</label>
            <textarea
              id="review-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Type or paste customer feedback here..."
              rows={8}
            />
            <div className="form-hint">{text.length} characters</div>
          </div>

          <button
            className="primary-btn"
            onClick={handleTextAnalyze}
            disabled={loading || !text.trim()}
          >
            {loading ? <RefreshCw size={15} /> : <Zap size={15} />}
            {loading ? "Processing..." : "Analyse sentiment"}
          </button>

          <button
            className="outline-btn"
            style={{ marginLeft: 9 }}
            onClick={() => {
              setText("");
              setTextResult(null);
            }}
          >
            Clear
          </button>
        </section>

        <section className="analysis-result-card">
          <h3 className="section-title">Analysis result</h3>
          <p className="section-subtitle">Classification and sentiment polarity scores.</p>

          {textResult ? (
            <div className="fade-in">
              <SentimentBadge sentiment={textResult.sentiment} />
              <div className="result-text">{textResult.text}</div>
              <ScoreBar label="Positive" value={textResult.scores.positive} tone="positive" />
              <ScoreBar label="Negative" value={textResult.scores.negative} tone="negative" />
              <ScoreBar label="Neutral" value={textResult.scores.neutral} tone="neutral" />
              <div className="evaluation-note">
                Compound score: {textResult.scores.compound.toFixed(4)}.
                VADER uses compound-score thresholds to classify sentiment.
              </div>
            </div>
          ) : (
            <EmptyState
              icon={MessageSquareText}
              title="Waiting for your text"
              description="Your sentiment result and polarity breakdown will appear here."
            />
          )}
        </section>
      </div>
    </>
  );

  const renderVoice = () => (
    <>
      <div className="page-heading">
        <h2>Voice Analysis</h2>
        <p>Convert spoken feedback into text and analyse its sentiment.</p>
      </div>

      <div className="grid two-column">
        <section className="voice-card">
          <div className={`voice-orb ${voiceListening ? "listening" : ""}`}>
            {voiceListening ? <AudioLines /> : <Mic />}
          </div>
          <h3 className="section-title">Speech recognition</h3>
          <p className="section-subtitle">
            {voiceListening
              ? "Listening... Speak clearly into your microphone."
              : "Start speaking to transcribe your feedback."}
          </p>

          <div className="voice-actions">
            {!voiceListening ? (
              <button className="primary-btn" onClick={startVoiceRecognition}>
                <Mic size={15} /> Start recording
              </button>
            ) : (
              <button className="danger-btn" onClick={stopVoiceRecognition}>
                <MicOff size={15} /> Stop recording
              </button>
            )}

            <button
              className="outline-btn"
              onClick={() => {
                setVoiceTranscript("");
                setVoiceResult(null);
              }}
            >
              Clear
            </button>
          </div>

          <p className="form-hint">
            Microphone permission is required. Speech recognition availability depends on your browser.
          </p>
        </section>

        <section className="card">
          <h3 className="section-title">Transcription</h3>
          <p className="section-subtitle">
            Review or edit the recognised speech before analysis.
          </p>

          <textarea
            value={voiceTranscript}
            onChange={(event) => setVoiceTranscript(event.target.value)}
            placeholder="Your recognised speech will appear here. You can also type directly..."
            rows={8}
          />

          <button
            className="primary-btn"
            style={{ marginTop: 14 }}
            onClick={handleVoiceAnalyze}
            disabled={loading || !voiceTranscript.trim()}
          >
            <Sparkles size={15} /> Analyse transcript
          </button>

          {voiceResult && (
            <div className="notice notice-success" style={{ marginTop: 16 }}>
              Transcript sentiment: <strong>{voiceResult.sentiment}</strong>
            </div>
          )}
        </section>
      </div>

      <div className="evaluation-note" style={{ marginTop: 18 }}>
        Voice Analysis currently analyses the speech-to-text transcript using
        the text sentiment engine. It does not analyse vocal tone, pitch or
        acoustic emotion.
      </div>
    </>
  );

  const renderBatch = () => (
    <>
      <div className="page-heading">
        <h2>Batch Analysis</h2>
        <p>Process multiple customer reviews from a CSV file.</p>
      </div>

      <div className="batch-layout">
        <section className="card">
          <h3 className="section-title">Upload dataset</h3>
          <p className="section-subtitle">
            Select a CSV file containing a text or review column.
          </p>

          <div className="upload-zone">
            <Upload size={34} />
            <h3>{batchFile ? batchFile.name : "Upload your CSV dataset"}</h3>
            <p>CSV format supported. Maximum size depends on backend configuration.</p>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                setBatchFile(event.target.files?.[0] ?? null);
                setBatchResult(null);
              }}
            />
          </div>

          <div className="batch-actions">
            <button
              className="primary-btn"
              onClick={handleBatchAnalyze}
              disabled={batchLoading || !batchFile}
            >
              {batchLoading ? <RefreshCw size={15} /> : <Play size={15} />}
              {batchLoading ? "Processing dataset..." : "Run batch analysis"}
            </button>

            <button
              className="outline-btn"
              onClick={() => {
                setBatchFile(null);
                setBatchResult(null);
              }}
            >
              <Trash2 size={14} /> Clear
            </button>
          </div>
        </section>

        <section className="card">
          <h3 className="section-title">Batch results</h3>
          <p className="section-subtitle">Summary returned by the backend.</p>

          {batchResult ? (
            <>
              <div className="batch-summary">
                <div className="batch-summary-item">
                  <strong>{batchResult.total_rows ?? batchResult.analyzed_count ?? 0}</strong>
                  <small>Total rows</small>
                </div>
                <div className="batch-summary-item">
                  <strong>{batchResult.positive ?? 0}</strong>
                  <small>Positive</small>
                </div>
                <div className="batch-summary-item">
                  <strong>{batchResult.negative ?? 0}</strong>
                  <small>Negative</small>
                </div>
              </div>

              <div className="batch-summary">
                <div className="batch-summary-item">
                  <strong>{batchResult.neutral ?? 0}</strong>
                  <small>Neutral</small>
                </div>
                <div className="batch-summary-item">
                  <strong>{batchResult.analyzed_count ?? 0}</strong>
                  <small>Analysed</small>
                </div>
                <div className="batch-summary-item">
                  <strong>{batchResult.filename ? "Ready" : "Saved"}</strong>
                  <small>Report status</small>
                </div>
              </div>

              <div className="batch-actions">
                <button
                  className="secondary-btn"
                  onClick={() => exportBatch("csv", batchResult.batch_id)}
                >
                  <Download size={14} /> Export CSV
                </button>
                <button
                  className="outline-btn"
                  onClick={() => exportBatch("pdf", batchResult.batch_id)}
                >
                  <FileText size={14} /> Download PDF
                </button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={FileSpreadsheet}
              title="No batch results yet"
              description="Upload a CSV file and run batch analysis to see your summary."
            />
          )}
        </section>
      </div>

      {batchResult?.results?.length > 0 && (
        <div className="table-card" style={{ marginTop: 20 }}>
          <div className="table-header"><h3>Batch preview</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Text</th><th>Sentiment</th></tr>
              </thead>
              <tbody>
                {batchResult.results.slice(0, 10).map((item, index) => (
                  <tr key={index}>
                    <td>{String(item.text ?? "").slice(0, 110)}</td>
                    <td><SentimentBadge sentiment={item.sentiment} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {batchHistory.length > 0 && (
        <div className="table-card" style={{ marginTop: 20 }}>
          <div className="table-header"><h3>Previous batch jobs</h3></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Filename</th><th>Analysed</th><th>Created</th><th>Batch ID</th>
                </tr>
              </thead>
              <tbody>
                {batchHistory.slice(0, 8).map((item, index) => (
                  <tr key={item.batch_id ?? item._id ?? index}>
                    <td>{item.filename ?? "CSV dataset"}</td>
                    <td>{item.analyzed_count ?? 0}</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td>{String(item.batch_id ?? item._id ?? "—").slice(0, 12)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );

  const renderHistory = () => (
    <>
      <div className="page-heading">
        <h2>Analysis History</h2>
        <p>Search and review your previously analysed feedback.</p>
      </div>

      <div className="history-toolbar">
        <div className="history-search">
          <Search size={15} />
          <input
            type="search"
            value={historySearch}
            onChange={(event) => setHistorySearch(event.target.value)}
            placeholder="Search reviews or sentiment..."
          />
        </div>

        <select
          value={historyFilter}
          onChange={(event) => setHistoryFilter(event.target.value)}
        >
          <option>All</option>
          <option>Positive</option>
          <option>Negative</option>
          <option>Neutral</option>
        </select>

        <button className="outline-btn" onClick={refreshData}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="table-card">
        <div className="table-header">
          <div>
            <h3>All analyses</h3>
            <p className="section-subtitle">{filteredHistory.length} records found</p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Review text</th>
                <th>Sentiment</th>
                <th>Compound</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((item, index) => {
                const scores = getScores(item);

                return (
                  <tr key={item.analysis_id ?? item._id ?? index}>
                    <td>
                      {String(item.text ?? "").slice(0, 120)}
                      {String(item.text ?? "").length > 120 ? "…" : ""}
                    </td>
                    <td><SentimentBadge sentiment={item.sentiment} /></td>
                    <td>{scores.compound.toFixed(3)}</td>
                    <td>{formatDate(item.created_at)}</td>
                  </tr>
                );
              })}

              {!filteredHistory.length && (
                <tr>
                  <td colSpan="4" className="table-empty">
                    No matching analysis records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // MongoDB-based model evaluation page
  const renderEvaluation = () => {
    const matrix = evaluationSummary.matrix ?? [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0]
    ];

    const labels = evaluationSummary.labels ?? LABELS;
    const classMetricsData = evaluationSummary.class_metrics ?? [];
    const classMetrics = Array.isArray(classMetricsData)
      ? classMetricsData
      : Object.entries(classMetricsData).map(([label, metrics]) => ({
          label,
          ...metrics
        }));

    const verifiedCount = Number(evaluationSummary.total_verified ?? 0);
    const totalRecords = Number(evaluationSummary.total_database_records ?? evaluationRecords.length);
    const pendingCount = Number(
      evaluationSummary.unverified_records ??
      Math.max(0, totalRecords - verifiedCount)
    );

    const accuracy = Number(evaluationSummary.accuracy ?? 0);
    const correct = Number(evaluationSummary.correct_predictions ?? 0);
    const incorrect = Number(evaluationSummary.incorrect_predictions ?? 0);

    return (
      <>
        <div className="page-heading">
          <h2>Model Evaluation</h2>
          <p>
            Evaluate sentiment predictions using actual labels verified from
            your MongoDB records.
          </p>
        </div>

        <div className="evaluation-upload">
          <div className="table-header">
            <div>
              <h3>
                <Target size={18} style={{ marginRight: 7, verticalAlign: "middle" }} />
                MongoDB Evaluation Workspace
              </h3>
              <p>
                Review saved analysis records, assign their actual sentiment,
                and generate evaluation metrics automatically.
              </p>
            </div>

            <button
              className="outline-btn"
              onClick={loadEvaluation}
              disabled={evaluationLoading}
            >
              <RefreshCw
                size={14}
                className={evaluationLoading ? "spin" : ""}
              />
              Refresh records
            </button>
          </div>

          <div className="evaluation-note" style={{ marginTop: 12 }}>
            <ShieldCheck size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
            Only human-verified actual labels are used to calculate the
            confusion matrix and classification metrics. Predicted sentiment
            is not treated as ground truth.
          </div>
        </div>

        <div className="evaluation-metrics" style={{ marginTop: 20 }}>
          <div className="metric-card">
            <small>Database records</small>
            <strong>{totalRecords}</strong>
            <p>Records retrieved from MongoDB</p>
          </div>

          <div className="metric-card">
            <small>Verified records</small>
            <strong>{verifiedCount}</strong>
            <p>Records included in evaluation</p>
          </div>

          <div className="metric-card">
            <small>Pending verification</small>
            <strong>{pendingCount}</strong>
            <p>Records awaiting actual labels</p>
          </div>

          <div className="metric-card">
            <small>Accuracy</small>
            <strong>
              {verifiedCount ? `${(accuracy * 100).toFixed(2)}%` : "—"}
            </strong>
            <p>Calculated from verified records</p>
          </div>
        </div>

        <div className="table-card" style={{ marginTop: 20 }}>
          <div className="table-header">
            <div>
              <h3>Verify analysis records</h3>
              <p className="section-subtitle">
                Select the actual sentiment for each review and save it.
              </p>
            </div>
          </div>

          <div className="history-toolbar" style={{ padding: "0 18px 15px" }}>
            <div className="history-search">
              <Search size={15} />
              <input
                type="search"
                value={evaluationSearch}
                onChange={(event) => setEvaluationSearch(event.target.value)}
                placeholder="Search stored reviews..."
              />
            </div>

            <select
              value={evaluationFilter}
              onChange={(event) => setEvaluationFilter(event.target.value)}
            >
              <option value="All">All records</option>
              <option value="Pending">Pending verification</option>
              <option value="Verified">Verified records</option>
              <option value="Positive">Predicted Positive</option>
              <option value="Negative">Predicted Negative</option>
              <option value="Neutral">Predicted Neutral</option>
            </select>
          </div>

          {evaluationLoading ? (
            <EmptyState
              icon={RefreshCw}
              title="Loading MongoDB records..."
              description="Retrieving your saved sentiment analysis records."
            />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Review text</th>
                    <th>Predicted</th>
                    <th>Actual sentiment</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredEvaluationRecords.map((record) => {
                    const id = record.analysis_id;
                    const verified = Boolean(record.actual_sentiment);
                    const selected = actualLabels[id] ?? "";

                    return (
                      <tr key={id}>
                        <td style={{ minWidth: 220, maxWidth: 340 }}>
                          {String(record.text ?? "").slice(0, 160)}
                          {String(record.text ?? "").length > 160 ? "…" : ""}
                        </td>

                        <td>
                          <SentimentBadge sentiment={record.sentiment} />
                        </td>

                        <td style={{ minWidth: 155 }}>
                          <select
                            value={selected}
                            onChange={(event) =>
                              setActualLabels((previous) => ({
                                ...previous,
                                [id]: event.target.value
                              }))
                            }
                            aria-label={`Actual sentiment for record ${id}`}
                            style={{
                              width: "100%",
                              minWidth: 135,
                              padding: "9px 10px",
                              border: "1px solid #dce3ed",
                              borderRadius: 8,
                              background: "#fff"
                            }}
                          >
                            <option value="">Select actual label</option>
                            {LABELS.map((label) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td>
                          {verified ? (
                            <span className="sentiment-badge sentiment-positive">
                              <CheckCircle2 size={12} style={{ marginRight: 4 }} />
                              Verified
                            </span>
                          ) : (
                            <span className="sentiment-badge sentiment-neutral">
                              Pending
                            </span>
                          )}
                        </td>

                        <td>
                          <button
                            className="primary-btn"
                            style={{
                              padding: "8px 12px",
                              fontSize: 12,
                              whiteSpace: "nowrap"
                            }}
                            disabled={
                              !selected ||
                              savingRecord === id ||
                              (verified && selected === record.actual_sentiment)
                            }
                            onClick={() => handleVerifyRecord(record)}
                          >
                            {savingRecord === id ? (
                              <RefreshCw size={13} className="spin" />
                            ) : (
                              <Save size={13} />
                            )}
                            {savingRecord === id
                              ? "Saving..."
                              : verified
                                ? "Update label"
                                : "Save label"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {!filteredEvaluationRecords.length && (
                    <tr>
                      <td colSpan="5" className="table-empty">
                        {evaluationRecords.length
                          ? "No records match your search or filter."
                          : "No analysis records found in MongoDB. Analyse some text first."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="evaluation-metrics" style={{ marginTop: 20 }}>
          <div className="metric-card">
            <small>Correct predictions</small>
            <strong>{verifiedCount ? correct : "—"}</strong>
            <p>Matching actual and predicted labels</p>
          </div>

          <div className="metric-card">
            <small>Incorrect predictions</small>
            <strong>{verifiedCount ? incorrect : "—"}</strong>
            <p>Different actual and predicted labels</p>
          </div>

          <div className="metric-card">
            <small>Macro precision</small>
            <strong>
              {verifiedCount
                ? `${(Number(evaluationSummary.macro_precision ?? 0) * 100).toFixed(2)}%`
                : "—"}
            </strong>
            <p>Average precision across classes</p>
          </div>

          <div className="metric-card">
            <small>Macro F1-score</small>
            <strong>
              {verifiedCount
                ? `${(Number(evaluationSummary.macro_f1_score ?? 0) * 100).toFixed(2)}%`
                : "—"}
            </strong>
            <p>Average F1-score across classes</p>
          </div>
        </div>

        <div className="grid two-column" style={{ marginTop: 20 }}>
          <section className="confusion-card">
            <h3>Confusion Matrix</h3>
            <p>
              Rows represent actual labels. Columns represent predicted labels.
            </p>

            {verifiedCount > 0 ? (
              <>
                <div className="table-wrap">
                  <table className="confusion-matrix">
                    <thead>
                      <tr>
                        <th>Actual ↓ / Predicted →</th>
                        {labels.map((label) => (
                          <th key={label}>{label}</th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {matrix.map((row, rowIndex) => (
                        <tr key={labels[rowIndex]}>
                          <th>{labels[rowIndex]}</th>
                          {row.map((value, colIndex) => (
                            <td
                              key={colIndex}
                              className={`${rowIndex === colIndex ? "diagonal" : ""} ${value === 0 ? "zero" : ""}`}
                            >
                              {value}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="matrix-caption">
                  Diagonal cells show correct classifications.
                </div>
              </>
            ) : (
              <EmptyState
                icon={Target}
                title="No verified records yet"
                description="Verify at least one MongoDB record to generate the confusion matrix."
              />
            )}
          </section>

          <section className="classification-card">
            <h3>Classification Report</h3>
            <p>Per-class precision, recall, F1-score and support.</p>

            {verifiedCount > 0 ? (
              <div className="table-wrap">
                <table className="classification-report">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Precision</th>
                      <th>Recall</th>
                      <th>F1</th>
                      <th>Support</th>
                    </tr>
                  </thead>

                  <tbody>
                    {classMetrics.map((item) => (
                      <tr key={item.label}>
                        <td>{item.label}</td>
                        <td>{Number(item.precision ?? 0).toFixed(1)}%</td>
                        <td>{Number(item.recall ?? 0).toFixed(1)}%</td>
                        <td>{Number(item.f1_score ?? item.f1 ?? 0).toFixed(1)}%</td>
                        <td>{item.support ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={BarChart3}
                title="Report not available"
                description="Classification metrics will appear after records are verified."
              />
            )}
          </section>
        </div>

        <div className="evaluation-note" style={{ marginTop: 18 }}>
          <ShieldCheck size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
          Evaluation uses the VADER sentiment engine's stored predictions and
          human-verified actual labels. These metrics evaluate the existing
          sentiment engine; they do not represent model training results.
        </div>
      </>
    );
  };

  const renderReports = () => (
    <>
      <div className="page-heading">
        <h2>Reports & Exports</h2>
        <p>Download analysis data and review saved batch reports.</p>
      </div>

      <div className="report-grid">
        <div className="report-card">
          <div className="stat-icon"><FileSpreadsheet size={19} /></div>
          <h3>Batch CSV export</h3>
          <p>Export the complete results of a previously processed batch as a CSV file.</p>
          <button className="primary-btn" onClick={() => changePage("Batch Analysis")}>
            Open batch reports <ChevronRight size={14} />
          </button>
        </div>

        <div className="report-card">
          <div className="stat-icon cyan"><FileText size={19} /></div>
          <h3>Batch PDF report</h3>
          <p>Download a PDF summary for a batch that has already been analysed.</p>
          <button className="secondary-btn" onClick={() => changePage("Batch Analysis")}>
            View available reports <ChevronRight size={14} />
          </button>
        </div>

        <div className="report-card">
          <div className="stat-icon green"><Database size={19} /></div>
          <h3>Analysis history</h3>
          <p>Review stored text analyses and their sentiment classifications.</p>
          <button className="outline-btn" onClick={() => changePage("History")}>
            View history <ChevronRight size={14} />
          </button>
        </div>

        <div className="report-card">
          <div className="stat-icon purple"><BarChart3 size={19} /></div>
          <h3>Evaluation results</h3>
          <p>Generate a confusion matrix and classification metrics from verified MongoDB records.</p>
          <button className="outline-btn" onClick={() => changePage("Model Evaluation")}>
            Open evaluation <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </>
  );

  const renderSettings = () => (
    <>
      <div className="page-heading">
        <h2>Settings</h2>
        <p>Application information and system configuration.</p>
      </div>

      <div className="settings-layout">
        <section className="settings-card">
          <h3>Application profile</h3>
          <p>SmartSentiment Analytics workspace information.</p>

          <div className="setting-row">
            <div><strong>Application</strong><span>SmartSentiment Analytics</span></div>
            <Sparkles size={19} color="#3568f5" />
          </div>
          <div className="setting-row">
            <div><strong>Frontend</strong><span>React + Vite</span></div>
            <CheckCircle2 size={18} color="#16a779" />
          </div>
          <div className="setting-row">
            <div><strong>Backend</strong><span>Flask REST API</span></div>
            <CheckCircle2 size={18} color="#16a779" />
          </div>
          <div className="setting-row">
            <div><strong>Database</strong><span>MongoDB</span></div>
            <Database size={18} color="#16a779" />
          </div>
        </section>

        <section className="settings-card">
          <h3>Sentiment engine</h3>
          <p>Current analysis method and application behaviour.</p>

          <div className="setting-row">
            <div><strong>Configured engine</strong><span>VADER Sentiment Analysis</span></div>
            <BrainCircuit size={18} color="#8065ed" />
          </div>
          <div className="setting-row">
            <div><strong>Positive threshold</strong><span>Compound score ≥ 0.05</span></div>
            <Smile size={18} color="#16a779" />
          </div>
          <div className="setting-row">
            <div><strong>Negative threshold</strong><span>Compound score ≤ -0.05</span></div>
            <Frown size={18} color="#e35b70" />
          </div>
          <div className="setting-row">
            <div><strong>Neutral range</strong><span>Compound score between -0.05 and 0.05</span></div>
            <Meh size={18} color="#8290a6" />
          </div>
        </section>
      </div>

      <section className="settings-card" style={{ marginTop: 18 }}>
        <h3>Connection status</h3>
        <p>Refresh the application data to check the API connection.</p>

        <div className="system-card">
          <div className="stat-icon green"><Activity size={18} /></div>
          <div>
            <strong>Backend data refresh</strong>
            <small>Reload dashboard statistics, history and batch records.</small>
          </div>
          <button
            className="outline-btn"
            style={{ marginLeft: "auto" }}
            onClick={refreshData}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </section>
    </>
  );

  const renderPage = () => {
    switch (page) {
      case "Dashboard": return renderDashboard();
      case "AI Studio": return renderStudio();
      case "Analyse Text": return renderTextAnalysis();
      case "Voice Analysis": return renderVoice();
      case "Batch Analysis": return renderBatch();
      case "History": return renderHistory();
      case "Model Evaluation": return renderEvaluation();
      case "Reports": return renderReports();
      case "Settings": return renderSettings();
      default: return renderDashboard();
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><BrainCircuit size={23} /></div>
          <div>
            <h1>SmartSentiment</h1>
            <p>Analytics platform</p>
          </div>
        </div>

        <div className="sidebar-label">Workspace</div>
        <nav>
          {NAV_ITEMS.filter((item) => item.group === "Workspace").map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={page === item.name ? "active" : ""}
                onClick={() => changePage(item.name)}
              >
                <Icon size={18} />
                {item.name}
                {item.name === "AI Studio" && <span className="nav-new">NEW</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-label" style={{ marginTop: 25 }}>Manage</div>
        <nav>
          {NAV_ITEMS.filter((item) => item.group === "Manage").map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={page === item.name ? "active" : ""}
                onClick={() => changePage(item.name)}
              >
                <Icon size={18} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-label" style={{ marginTop: 25 }}>System</div>
        <nav>
          {NAV_ITEMS.filter((item) => item.group === "System").map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={page === item.name ? "active" : ""}
                onClick={() => changePage(item.name)}
              >
                <Icon size={18} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-profile">
            <div className="avatar">SA</div>
            <div>
              <strong>Analytics Workspace</strong>
              <small>Sentiment intelligence</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>

            <div>
              <h2>{page}</h2>
              <p>SmartSentiment Analytics / {page}</p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className="outline-btn"
              onClick={page === "Model Evaluation" ? loadEvaluation : refreshData}
              title="Refresh application data"
            >
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        {error && (
          <div className="alert alert-error">
            <AlertCircle
              size={15}
              style={{ verticalAlign: "middle", marginRight: 7 }}
            />
            {error}
            <button
              onClick={() => setError("")}
              style={{
                float: "right",
                border: 0,
                background: "transparent",
                color: "inherit"
              }}
              aria-label="Dismiss error"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle2
              size={15}
              style={{ verticalAlign: "middle", marginRight: 7 }}
            />
            {success}
          </div>
        )}

        <div className="content-area fade-in">
          {renderPage()}
        </div>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} SmartSentiment Analytics</span>
          <span>AI-powered sentiment intelligence</span>
        </footer>
      </main>
    </div>
  );
}

export default App;


