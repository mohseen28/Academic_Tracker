"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Trophy,
  BookOpen,
  Calendar,
  Target,
  TrendingUp,
  Clock,
  ArrowRight,
  Code2,
  Zap,
  GraduationCap,
  AlertCircle,
} from "lucide-react";
import { format, parseISO } from "date-fns";

interface EvalComponent {
  id: string;
  category: string;
  title: string;
  weight: number;
  maxMarks: number;
  obtainedMarks: number | null;
  isCompleted: boolean;
}

interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  components: EvalComponent[];
}

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  priority: string;
  type: string;
  isCompleted: boolean;
}

interface CFData {
  userInfo: {
    handle: string;
    rating: number;
    maxRating: number;
    rank: string;
  } | null;
  ratingHistory: { newRating: number; contestName: string; ratingUpdateTimeSeconds: number }[];
}

const RANK_COLORS: Record<string, string> = {
  newbie: "var(--cf-newbie)",
  pupil: "var(--cf-pupil)",
  specialist: "var(--cf-specialist)",
  expert: "var(--cf-expert)",
  "candidate master": "var(--cf-candidate)",
  master: "var(--cf-master)",
  "international master": "var(--cf-master)",
  grandmaster: "var(--cf-grandmaster)",
  "international grandmaster": "var(--cf-grandmaster)",
  "legendary grandmaster": "var(--cf-grandmaster)",
};

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: "var(--danger)",
  MEDIUM: "var(--warning)",
  LOW: "var(--success)",
};

function computeAggregate(components: EvalComponent[]) {
  let totalWeight = 0;
  let earnedWeight = 0;
  components.forEach((c) => {
    if (c.obtainedMarks !== null && c.obtainedMarks !== undefined) {
      totalWeight += c.weight;
      earnedWeight += (c.obtainedMarks / c.maxMarks) * c.weight;
    }
  });
  return totalWeight > 0 ? (earnedWeight / totalWeight) * 100 : null;
}

export default function DashboardPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [cfData, setCfData] = useState<CFData>({ userInfo: null, ratingHistory: [] });
  const [cfError, setCfError] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [coursesRes, remindersRes] = await Promise.all([
        fetch("/api/courses"),
        fetch("/api/reminders"),
      ]);
      
      const coursesData = await coursesRes.json();
      const remindersData = await remindersRes.json();
      
      setCourses(Array.isArray(coursesData) ? coursesData : []);
      setReminders(Array.isArray(remindersData) ? remindersData : []);
    } catch {
      console.error("Failed to fetch data");
    }

    // CF data separately (may fail if no handle)
    try {
      const cfRes = await fetch("/api/codeforces");
      if (cfRes.ok) {
        const data = await cfRes.json();
        setCfData({ userInfo: data.userInfo, ratingHistory: data.ratingHistory || [] });
      } else {
        setCfError(true);
      }
    } catch {
      setCfError(true);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const now = new Date();
  const upcomingReminders = reminders
    .filter((r) => {
      try {
        return new Date(r.dueDate) >= now && !r.isCompleted;
      } catch {
        return false;
      }
    })
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const miniRatingData = cfData.ratingHistory.slice(-20).map((r) => ({
    rating: r.newRating,
    name: r.contestName,
  }));

  const rankColor = cfData.userInfo ? RANK_COLORS[cfData.userInfo.rank?.toLowerCase()] || "var(--cf-newbie)" : "var(--text-tertiary)";

  return (
    <>
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here&apos;s your overview.</p>
          <hr className="page-header-divider" />
        </div>

        {loading ? (
          <div className="empty-state minimal-card">
            <Zap size={32} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
            <h3>Loading your dashboard...</h3>
          </div>
        ) : (
          <>
            {/* Top stat cards */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
              {/* CF Rating */}
              <div className="minimal-card animate-fade-in" style={{ padding: 16 }}>
                {cfData.userInfo ? (
                  <>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>CF Rating</div>
                    <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: rankColor, marginBottom: 8, lineHeight: 1 }}>{cfData.userInfo.rating}</div>
                    <div style={{ fontSize: 11, color: "var(--text-tertiary)", textTransform: "capitalize" }}>
                      {cfData.userInfo.rank} • {cfData.userInfo.handle}
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Codeforces</div>
                    <div style={{ fontSize: 15, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 8 }}>Not connected</div>
                    <Link href="/settings" style={{ fontSize: 11, color: "var(--accent)", textDecoration: "none" }}>
                      Set up in Settings →
                    </Link>
                  </>
                )}
              </div>

              {/* Courses */}
              <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Active Courses</div>
                <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: "var(--text-primary)", marginBottom: 8, lineHeight: 1 }}>{courses.length}</div>
                <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
                  {courses.reduce((sum, c) => sum + c.credits, 0)} total credits
                </div>
              </div>

              {/* Pending tasks */}
              <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Pending Tasks</div>
                <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: "var(--text-primary)", marginBottom: 8, lineHeight: 1 }}>{reminders.filter((r) => !r.isCompleted).length}</div>
                <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
                  {reminders.filter((r) => r.isCompleted).length} completed
                </div>
              </div>

              {/* Avg score */}
              <div className="minimal-card animate-fade-in stagger-3" style={{ padding: 16 }}>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Avg. Score</div>
                <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: "var(--text-primary)", marginBottom: 8, lineHeight: 1 }}>
                  {(() => {
                    const aggs = courses.map((c) => computeAggregate(c.components)).filter((a): a is number => a !== null);
                    return aggs.length > 0 ? `${(aggs.reduce((s, a) => s + a, 0) / aggs.length).toFixed(1)}%` : "—";
                  })()}
                </div>
                <div style={{ fontSize: 11, color: "var(--text-tertiary)" }}>Across all courses</div>
              </div>
            </div>

            <div className="dashboard-content-grid" style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 24 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {/* Mini Rating Chart */}
                {cfData.userInfo && miniRatingData.length > 0 && (
                  <Link href="/codeforces" style={{ textDecoration: "none", color: "inherit" }}>
                    <div className="minimal-card animate-fade-in" style={{ padding: 20 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <TrendingUp size={16} color="var(--accent)" />
                          <h3 style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>Rating Trend</h3>
                        </div>
                        <ArrowRight size={14} color="var(--text-tertiary)" />
                      </div>
                      <div style={{ height: 140 }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={miniRatingData}>
                            <Tooltip
                              contentStyle={{ background: "var(--bg-elevated)", border: "1px solid var(--border-strong)", borderRadius: 6, fontSize: 12, padding: "4px 8px" }}
                              itemStyle={{ color: "var(--text-primary)" }}
                              formatter={(value: number) => [value, "Rating"]}
                            />
                            <Line type="step" dataKey="rating" stroke="var(--accent)" strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </Link>
                )}

                {/* Course overview */}
                <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <BookOpen size={16} color="var(--text-secondary)" />
                      <h3 style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>Course Progress</h3>
                    </div>
                    <Link href="/courses" style={{ fontSize: 11, color: "var(--accent)", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
                      View all <ArrowRight size={12} />
                    </Link>
                  </div>

                  {courses.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "24px 0" }}>
                      <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>No courses added yet</p>
                      <Link href="/courses" className="btn-primary" style={{ marginTop: 12 }}>
                        Add Course
                      </Link>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {courses.slice(0, 5).map((course) => {
                        const agg = computeAggregate(course.components);
                        return (
                          <Link key={course.id} href={`/courses/${course.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px", borderRadius: "var(--radius-sm)", background: "transparent", borderBottom: "1px solid var(--border)", transition: "all 0.15s", cursor: "pointer" }}
                              onMouseEnter={(e) => e.currentTarget.style.background = "var(--bg-input)"}
                              onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {course.name}
                                </div>
                                <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{course.code}</div>
                              </div>
                              <div style={{ textAlign: "right", flexShrink: 0 }}>
                                <div style={{ fontSize: 14, fontFamily: "var(--font-mono)", color: agg !== null ? (agg >= 80 ? "var(--success)" : agg >= 60 ? "var(--warning)" : "var(--danger)") : "var(--text-tertiary)" }}>
                                  {agg !== null ? `${agg.toFixed(1)}%` : "—"}
                                </div>
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right sidebar - upcoming / today */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {/* Today's agenda */}
                <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <Calendar size={14} color="var(--text-secondary)" />
                    <h3 style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>Today&apos;s Agenda</h3>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginBottom: 16 }}>
                    {format(now, "EEEE, MMMM d, yyyy")}
                  </div>

                  {(() => {
                    const todayReminders = reminders.filter((r) => {
                      try {
                        const due = parseISO(r.dueDate);
                        return due.toDateString() === now.toDateString() && !r.isCompleted;
                      } catch {
                        return false;
                      }
                    });

                    return todayReminders.length === 0 ? (
                      <p style={{ fontSize: 11, color: "var(--text-tertiary)", textAlign: "center", padding: "12px 0" }}>
                        No items for today
                      </p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {todayReminders.map((r) => (
                          <div key={r.id} style={{ padding: "8px 12px", borderRadius: "var(--radius-sm)", background: "var(--bg-input)", borderLeft: `2px solid ${PRIORITY_COLORS[r.priority]}` }}>
                            <div style={{ fontSize: 13, color: "var(--text-primary)" }}>{r.title}</div>
                            <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 2 }}>
                              {format(parseISO(r.dueDate), "h:mm a")}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Upcoming deadlines */}
                <div className="minimal-card animate-fade-in stagger-3" style={{ padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Clock size={14} color="var(--text-secondary)" />
                      <h3 style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)" }}>Upcoming</h3>
                    </div>
                    <Link href="/calendar" style={{ fontSize: 11, color: "var(--accent)", textDecoration: "none" }}>
                      View all →
                    </Link>
                  </div>

                  {upcomingReminders.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "16px 0" }}>
                      <p style={{ fontSize: 11, color: "var(--text-tertiary)" }}>No upcoming deadlines</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {upcomingReminders.map((r) => (
                        <div key={r.id} style={{ padding: "8px 12px", borderRadius: "var(--radius-sm)", background: "var(--bg-input)", borderLeft: `2px solid ${PRIORITY_COLORS[r.priority]}` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div style={{ fontSize: 13, color: "var(--text-primary)" }}>{r.title}</div>
                          </div>
                          <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>
                            {format(parseISO(r.dueDate), "MMM d, h:mm a")}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* CF error notice */}
                {cfError && (
                  <div className="minimal-card animate-fade-in stagger-4" style={{ padding: 12, borderLeft: "2px solid var(--warning)", background: "var(--warning-subtle)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <AlertCircle size={14} color="var(--warning)" />
                      <span style={{ fontSize: 12, color: "var(--warning)" }}>CF not connected</span>
                    </div>
                    <p style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                      Set your Codeforces handle in{" "}
                      <Link href="/settings" style={{ color: "var(--accent)", textDecoration: "none" }}>Settings</Link>.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
