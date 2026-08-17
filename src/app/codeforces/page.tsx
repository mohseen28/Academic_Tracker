"use client";

import { useEffect, useState, useCallback } from "react";
import Sidebar from "@/components/layout/Sidebar";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import {
  Trophy,
  TrendingUp,
  Target,
  BarChart3,
  Activity,
  RefreshCw,
  Star,
  Zap,
  AlertCircle,
} from "lucide-react";

interface CFUserInfo {
  handle: string;
  rating: number;
  maxRating: number;
  rank: string;
  maxRank: string;
  avatar: string;
  friendOfCount: number;
  contribution: number;
}

interface CFRatingChange {
  contestId: number;
  contestName: string;
  rank: number;
  oldRating: number;
  newRating: number;
  ratingUpdateTimeSeconds: number;
}

interface CFSubmission {
  id: number;
  contestId: number;
  creationTimeSeconds: number;
  problem: {
    contestId: number;
    index: string;
    name: string;
    rating?: number;
    tags: string[];
  };
  author: { participantType: string };
  verdict: string;
}

const RANK_COLORS: Record<string, string> = {
  newbie: "#808080",
  pupil: "#008000",
  specialist: "#03a89e",
  expert: "#0000ff",
  "candidate master": "#aa00aa",
  master: "#ff8c00",
  "international master": "#ff8c00",
  grandmaster: "#ff0000",
  "international grandmaster": "#ff0000",
  "legendary grandmaster": "#ff0000",
};

export default function CodeforcesPage() {
  const [userInfo, setUserInfo] = useState<CFUserInfo | null>(null);
  const [ratingHistory, setRatingHistory] = useState<CFRatingChange[]>([]);
  const [submissions, setSubmissions] = useState<CFSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "contests" | "problems">("overview");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/codeforces");
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to fetch");
      }
      const data = await res.json();
      setUserInfo(data.userInfo);
      setRatingHistory(data.ratingHistory || []);
      setSubmissions(data.submissions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Compute stats
  const solvedProblems = submissions.filter((s) => s.verdict === "OK");
  const uniqueSolved = new Map<string, CFSubmission>();
  solvedProblems.forEach((s) => {
    const key = `${s.problem.contestId}-${s.problem.index}`;
    if (!uniqueSolved.has(key)) uniqueSolved.set(key, s);
  });

  // Rating distribution
  const ratingBuckets: Record<string, number> = {};
  uniqueSolved.forEach((s) => {
    const r = s.problem.rating;
    if (r) {
      const bucket = `${Math.floor(r / 100) * 100}`;
      ratingBuckets[bucket] = (ratingBuckets[bucket] || 0) + 1;
    }
  });
  const ratingDistData = Object.entries(ratingBuckets)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([rating, count]) => ({ rating, count }));

  // Tags distribution
  const tagCounts: Record<string, number> = {};
  uniqueSolved.forEach((s) => {
    s.problem.tags.forEach((tag) => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const topTags = Object.entries(tagCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([tag, count]) => ({ tag, count, fullMark: Math.max(...Object.values(tagCounts)) }));

  // Rating chart data
  const ratingChartData = ratingHistory.map((r) => ({
    name: r.contestName.length > 25 ? r.contestName.substring(0, 25) + "..." : r.contestName,
    fullName: r.contestName,
    rating: r.newRating,
    delta: r.newRating - r.oldRating,
    rank: r.rank,
    date: new Date(r.ratingUpdateTimeSeconds * 1000).toLocaleDateString(),
  }));

  const rankColor = userInfo ? RANK_COLORS[userInfo.rank?.toLowerCase()] || "#808080" : "#808080";

  return (
    <>
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div className="page-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 className="page-title">Codeforces Analytics</h1>
              <p className="page-subtitle">Track your competitive programming progress</p>
            </div>
            <div className="page-header-actions" style={{ display: "flex", gap: 8 }}>
              <button className="btn-secondary" onClick={fetchData} disabled={loading}>
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>
            </div>
          </div>
          <hr className="page-header-divider" />
        </div>

        {error && (
          <div className="minimal-card animate-fade-in" style={{ padding: 20, marginBottom: 24, display: "flex", alignItems: "center", gap: 12, borderColor: "var(--danger-subtle)", background: "rgba(239, 68, 68, 0.05)" }}>
            <AlertCircle size={18} color="var(--danger)" />
            <div>
              <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 2, color: "var(--text-primary)" }}>Error fetching data</div>
              <div style={{ color: "var(--text-secondary)", fontSize: 12 }}>{error}. Go to Settings to set your Codeforces handle.</div>
            </div>
          </div>
        )}

        {loading && !userInfo ? (
          <div className="empty-state minimal-card" style={{ padding: 60 }}>
            <RefreshCw size={32} className="animate-spin" style={{ marginBottom: 16, color: "var(--text-tertiary)" }} />
            <h3>Loading Codeforces data...</h3>
            <p style={{ marginTop: 4 }}>Fetching your profile and submissions</p>
          </div>
        ) : userInfo ? (
          <>
            {/* Stats cards */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
              {/* Rating badge card */}
              <div className="minimal-card animate-fade-in" style={{ padding: 20, position: "relative", overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--bg-input)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Trophy size={18} style={{ color: rankColor }} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Current Rating</div>
                    <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: rankColor }}>{userInfo.rating}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: rankColor, fontWeight: 500, textTransform: "capitalize" }}>{userInfo.rank}</span>
                  <span style={{ color: "var(--text-tertiary)" }}>•</span>
                  <span style={{ color: "var(--text-primary)" }}>{userInfo.handle}</span>
                </div>
              </div>

              {/* Max rating */}
              <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--bg-input)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Star size={18} color="var(--warning)" />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Max Rating</div>
                    <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{userInfo.maxRating}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", textTransform: "capitalize" }}>{userInfo.maxRank}</div>
              </div>

              {/* Problems solved */}
              <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--bg-input)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Target size={18} color="var(--success)" />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Problems Solved</div>
                    <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{uniqueSolved.size}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{solvedProblems.length} total accepted</div>
              </div>

              {/* Contests */}
              <div className="minimal-card animate-fade-in stagger-3" style={{ padding: 20 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: "var(--radius-sm)", background: "var(--bg-input)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Zap size={18} color="var(--accent)" />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Contests</div>
                    <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{ratingHistory.length}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {ratingHistory.length > 0 && `Last: ${ratingHistory[ratingHistory.length - 1].contestName.substring(0, 30)}...`}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="tabs-container" style={{ marginBottom: 24 }}>
              {(["overview", "contests", "problems"] as const).map((tab) => (
                <button key={tab} className={`tab-btn ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)} style={{ textTransform: "capitalize" }}>
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div className="cf-overview-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                {/* Rating chart */}
                <div className="minimal-card animate-fade-in" style={{ padding: 24, gridColumn: "1 / -1" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
                    <TrendingUp size={16} color="var(--accent)" />
                    <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Rating Progression</h3>
                  </div>
                  <div style={{ height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={ratingChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-strong)" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dy={10} />
                        <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dx={-10} domain={["dataMin - 100", "dataMax + 100"]} />
                        <Tooltip
                          contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", fontSize: 12, boxShadow: "var(--shadow-sm)", color: "var(--text-primary)" }}
                          itemStyle={{ color: "var(--text-primary)" }}
                          formatter={(value: number, name: string) => {
                            if (name === "rating") return [value, "Rating"];
                            return [value, name];
                          }}
                          labelFormatter={(label) => label}
                        />
                        <Line type="monotone" dataKey="rating" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3, fill: "var(--bg-card)", strokeWidth: 2, stroke: "var(--accent)" }} activeDot={{ r: 5, fill: "var(--accent)", strokeWidth: 0 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Rating distribution */}
                <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
                    <BarChart3 size={16} color="var(--accent)" />
                    <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Rating Distribution</h3>
                  </div>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratingDistData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-strong)" vertical={false} />
                        <XAxis dataKey="rating" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dy={10} />
                        <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dx={-10} />
                        <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", fontSize: 12, boxShadow: "var(--shadow-sm)", color: "var(--text-primary)" }} itemStyle={{ color: "var(--accent)" }} />
                        <Bar dataKey="count" fill="var(--accent)" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Tags radar */}
                <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
                    <Activity size={16} color="var(--accent)" />
                    <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Tags Distribution</h3>
                  </div>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={topTags}>
                        <PolarGrid stroke="var(--border-strong)" />
                        <PolarAngleAxis dataKey="tag" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
                        <PolarRadiusAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                        <Radar name="Problems" dataKey="count" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.15} strokeWidth={2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "contests" && (
              <div className="minimal-card animate-fade-in" style={{ overflow: "hidden", padding: 0 }}>
                <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Contest</th>
                      <th>Rank</th>
                      <th>Old Rating</th>
                      <th>New Rating</th>
                      <th>Delta</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...ratingHistory].reverse().map((r) => (
                      <tr key={r.contestId}>
                        <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          <a href={`https://codeforces.com/contest/${r.contestId}`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", textDecoration: "none" }}>
                            {r.contestName}
                          </a>
                        </td>
                        <td style={{ fontWeight: 500 }}>{r.rank}</td>
                        <td style={{ color: "var(--text-secondary)" }}>{r.oldRating}</td>
                        <td style={{ fontWeight: 500, color: "var(--text-primary)" }}>{r.newRating}</td>
                        <td>
                          <span style={{ fontWeight: 500, color: r.newRating - r.oldRating >= 0 ? "var(--success)" : "var(--danger)" }}>
                            {r.newRating - r.oldRating >= 0 ? "+" : ""}{r.newRating - r.oldRating}
                          </span>
                        </td>
                        <td style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
                          {new Date(r.ratingUpdateTimeSeconds * 1000).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                {ratingHistory.length === 0 && (
                  <div className="empty-state" style={{ padding: 60 }}>
                    <Trophy size={32} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
                    <h3>No contest history</h3>
                    <p style={{ marginTop: 4 }}>Start participating in Codeforces contests to see your progress here</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "problems" && (
              <div className="cf-overview-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                {/* Problem velocity */}
                <div className="minimal-card animate-fade-in" style={{ padding: 24, gridColumn: "1 / -1" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)", marginBottom: 20 }}>Problem Solving Velocity</h3>
                  <div className="stats-grid">
                    <div style={{ padding: 20, background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Total Unique Solved</div>
                      <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{uniqueSolved.size}</div>
                    </div>
                    <div style={{ padding: 20, background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Last 30 Days</div>
                      <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                        {(() => {
                          const thirtyDaysAgo = Date.now() / 1000 - 30 * 86400;
                          const recent = new Set<string>();
                          solvedProblems.forEach((s) => {
                            if (s.creationTimeSeconds > thirtyDaysAgo) {
                              recent.add(`${s.problem.contestId}-${s.problem.index}`);
                            }
                          });
                          return recent.size;
                        })()}
                      </div>
                    </div>
                    <div style={{ padding: 20, background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Last 7 Days</div>
                      <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                        {(() => {
                          const sevenDaysAgo = Date.now() / 1000 - 7 * 86400;
                          const recent = new Set<string>();
                          solvedProblems.forEach((s) => {
                            if (s.creationTimeSeconds > sevenDaysAgo) {
                              recent.add(`${s.problem.contestId}-${s.problem.index}`);
                            }
                          });
                          return recent.size;
                        })()}
                      </div>
                    </div>
                    <div style={{ padding: 20, background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Avg. Rating</div>
                      <div style={{ fontSize: 24, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                        {(() => {
                          let sum = 0, cnt = 0;
                          uniqueSolved.forEach((s) => { if (s.problem.rating) { sum += s.problem.rating; cnt++; } });
                          return cnt > 0 ? Math.round(sum / cnt) : "—";
                        })()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full rating dist */}
                <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 24, gridColumn: "1 / -1" }}>
                  <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)", marginBottom: 24 }}>Problems by Rating</h3>
                  <div style={{ height: 260 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={ratingDistData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--border-strong)" vertical={false} />
                        <XAxis dataKey="rating" tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dy={10} />
                        <YAxis tick={{ fontSize: 10, fill: "var(--text-tertiary)" }} tickLine={false} axisLine={false} dx={-10} />
                        <Tooltip contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: "var(--radius-sm)", fontSize: 12, boxShadow: "var(--shadow-sm)", color: "var(--text-primary)" }} />
                        <Bar dataKey="count" radius={[2, 2, 0, 0]}>
                          {ratingDistData.map((entry, index) => {
                            const r = Number(entry.rating);
                            let color = "#808080";
                            if (r >= 2400) color = "#ff0000";
                            else if (r >= 2100) color = "#ff8c00";
                            else if (r >= 1900) color = "#aa00aa";
                            else if (r >= 1600) color = "#0000ff";
                            else if (r >= 1400) color = "#03a89e";
                            else if (r >= 1200) color = "#008000";
                            return <Bar key={index} dataKey="count" fill={color} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>
    </>
  );
}
