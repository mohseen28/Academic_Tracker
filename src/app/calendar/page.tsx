"use client";

import { useEffect, useState, useCallback } from "react";
import Sidebar from "@/components/layout/Sidebar";
import {
  Calendar as CalendarIcon,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Clock,
  Save,
  CheckCircle,
  Circle,
  Trash2,
  BookOpen,
} from "lucide-react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  parseISO,
} from "date-fns";

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  priority: string;
  type: string;
  isCompleted: boolean;
}

interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  dueDate: string;
  priority: string;
  type: string;
  isCompleted: boolean;
  source: "reminder" | "deadline";
  courseCode?: string;
  courseName?: string;
}

interface EvalComponent {
  id: string;
  category: string;
  title: string;
  weight: number;
  maxMarks: number;
  obtainedMarks: number | null;
  dueDate: string | null;
  isCompleted: boolean;
}

interface CourseData {
  id: string;
  code: string;
  name: string;
  components: EvalComponent[];
}

export default function CalendarPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [deadlines, setDeadlines] = useState<CalendarEvent[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "MEDIUM",
    type: "ACADEMIC",
  });

  const fetchReminders = useCallback(async () => {
    try {
      const res = await fetch("/api/reminders");
      const data = await res.json();
      setReminders(data);
    } catch {
      console.error("Failed to fetch reminders");
    }
  }, []);

  const fetchDeadlines = useCallback(async () => {
    try {
      const res = await fetch("/api/courses");
      const courses: CourseData[] = await res.json();
      const events: CalendarEvent[] = [];
      courses.forEach((course) => {
        course.components.forEach((comp) => {
          if (comp.dueDate) {
            events.push({
              id: `deadline-${comp.id}`,
              title: `${comp.title}`,
              description: `${course.code} — ${comp.category} (Max: ${comp.maxMarks})`,
              dueDate: comp.dueDate,
              priority: "DEADLINE",
              type: "ACADEMIC",
              isCompleted: comp.obtainedMarks !== null,
              source: "deadline",
              courseCode: course.code,
              courseName: course.name,
            });
          }
        });
      });
      setDeadlines(events);
    } catch {
      console.error("Failed to fetch deadlines");
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchReminders(), fetchDeadlines()]).finally(() =>
      setLoading(false)
    );
  }, [fetchReminders, fetchDeadlines]);

  const allEvents: CalendarEvent[] = [
    ...reminders.map((r): CalendarEvent => ({ ...r, source: "reminder" })),
    ...deadlines,
  ];

  const addReminder = async () => {
    try {
      await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      setShowAddReminder(false);
      setFormData({ title: "", description: "", dueDate: "", priority: "MEDIUM", type: "ACADEMIC" });
      fetchReminders();
    } catch {
      console.error("Failed to add reminder");
    }
  };

  const toggleReminder = async (reminder: Reminder) => {
    try {
      await fetch(`/api/reminders/${reminder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...reminder, isCompleted: !reminder.isCompleted }),
      });
      fetchReminders();
    } catch {
      console.error("Failed to toggle reminder");
    }
  };

  const deleteReminder = async (id: string) => {
    try {
      await fetch(`/api/reminders/${id}`, { method: "DELETE" });
      fetchReminders();
    } catch {
      console.error("Failed to delete reminder");
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getEventsForDate = (date: Date) =>
    allEvents.filter((r) => {
      try {
        return isSameDay(parseISO(r.dueDate), date);
      } catch {
        return false;
      }
    });

  const selectedDateEvents = selectedDate ? getEventsForDate(selectedDate) : [];

  const now = new Date();
  const upcoming = allEvents
    .filter((r) => {
      try {
        const due = parseISO(r.dueDate);
        return due >= now && !r.isCompleted;
      } catch {
        return false;
      }
    })
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 10);

  const getEventColor = (priority: string, source: string) => {
    if (source === "deadline" || priority === "DEADLINE") return { color: "var(--accent)", bg: "var(--accent-subtle)", border: "var(--accent)" };
    if (priority === "HIGH") return { color: "var(--danger)", bg: "var(--danger-subtle)", border: "var(--danger)" };
    if (priority === "MEDIUM") return { color: "var(--warning)", bg: "var(--warning-subtle)", border: "var(--warning)" };
    return { color: "var(--success)", bg: "var(--success-subtle)", border: "var(--success)" };
  };

  return (
    <>
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div className="page-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 className="page-title">Calendar & Reminders</h1>
              <p className="page-subtitle">Track deadlines, contests, and important dates</p>
            </div>
            <div className="page-header-actions" style={{ display: "flex", gap: 8 }}>
              <button className="btn-primary" onClick={() => setShowAddReminder(true)}>
                <Plus size={14} /> Add Reminder
              </button>
            </div>
          </div>
          <hr className="page-header-divider" />
        </div>

        <div className="responsive-grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24 }}>
          {/* Calendar grid */}
          <div className="minimal-card animate-fade-in" style={{ padding: 24 }}>
            {/* Month nav */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <button className="btn-secondary" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} style={{ padding: "6px 10px" }}>
                <ChevronLeft size={16} />
              </button>
              <h2 style={{ fontSize: 16, fontWeight: 500, color: "var(--text-primary)" }}>
                {format(currentMonth, "MMMM yyyy")}
              </h2>
              <button className="btn-secondary" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} style={{ padding: "6px 10px" }}>
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Day headers */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginBottom: 8 }}>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="calendar-day-header" style={{ textAlign: "center", fontSize: 11, fontWeight: 500, color: "var(--text-tertiary)", padding: "4px 0", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar days */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
              {calendarDays.map((day) => {
                const dayReminders = getEventsForDate(day);
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const isSelected = selectedDate && isSameDay(day, selectedDate);
                const isTodayDate = isToday(day);

                return (
                  <button
                    key={day.toISOString()}
                    className="calendar-cell"
                    onClick={() => setSelectedDate(day)}
                    style={{
                      padding: "6px",
                      minHeight: 80,
                      background: isSelected
                        ? "var(--bg-elevated)"
                        : isTodayDate
                          ? "var(--bg-input)"
                          : "var(--bg-base)",
                      border: isSelected
                        ? "1px solid var(--accent)"
                        : "1px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                      cursor: "pointer",
                      textAlign: "left",
                      display: "flex",
                      flexDirection: "column",
                      color: "inherit",
                      transition: "all 0.1s ease",
                      overflow: "hidden",
                      minWidth: 0,
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.borderColor = "var(--border-strong)";
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.borderColor = "var(--border)";
                    }}
                  >
                    <span
                      className="calendar-cell-date"
                      style={{
                        fontSize: 12,
                        fontWeight: isTodayDate ? 600 : 400,
                        color: !isCurrentMonth
                          ? "var(--text-tertiary)"
                          : isTodayDate
                            ? "var(--bg-base)"
                            : "var(--text-secondary)",
                        marginBottom: 6,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: isTodayDate ? "var(--text-primary)" : "transparent",
                        flexShrink: 0,
                      }}
                    >
                      {format(day, "d")}
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: 3, width: "100%" }}>
                      {dayReminders.slice(0, 3).map((r) => {
                        const styleColors = getEventColor(r.priority, r.source);
                        return (
                          <div
                            key={r.id}
                            className="calendar-event-chip"
                            style={{
                              fontSize: 10,
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: styleColors.bg,
                              color: styleColors.color,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              textDecoration: r.isCompleted ? "line-through" : "none",
                              maxWidth: "100%",
                              border: `1px solid ${styleColors.color}20`,
                            }}
                          >
                            {r.source === "deadline" && r.courseCode ? `${r.courseCode}: ` : ""}{r.title}
                          </div>
                        );
                      })}
                      {dayReminders.length > 3 && (
                        <div style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 2, paddingLeft: 4 }}>
                          +{dayReminders.length - 3} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sidebar - selected date or upcoming */}
          <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Selected date reminders */}
            {selectedDate && (
              <div className="minimal-card animate-slide-in" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>
                    {format(selectedDate, "EEEE, MMM d")}
                  </h3>
                  <button onClick={() => setSelectedDate(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)" }}>
                    <X size={14} />
                  </button>
                </div>

                {selectedDateEvents.length === 0 ? (
                  <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>No events on this day</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {selectedDateEvents.map((r) => {
                      const styleColors = getEventColor(r.priority, r.source);
                      return (
                        <div key={r.id} style={{ padding: "12px", background: "var(--bg-input)", borderRadius: "var(--radius-sm)", borderLeft: `3px solid ${styleColors.color}`, display: "flex", alignItems: "flex-start", gap: 10 }}>
                          {r.source === "deadline" ? (
                            <div style={{ marginTop: 2, flexShrink: 0, color: styleColors.color }}>
                              <BookOpen size={14} />
                            </div>
                          ) : (
                            <button onClick={() => toggleReminder(r as Reminder)} style={{ background: "none", border: "none", cursor: "pointer", color: r.isCompleted ? "var(--success)" : "var(--text-tertiary)", marginTop: 2, flexShrink: 0, padding: 0 }}>
                              {r.isCompleted ? <CheckCircle size={14} /> : <Circle size={14} />}
                            </button>
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", textDecoration: r.isCompleted ? "line-through" : "none", opacity: r.isCompleted ? 0.6 : 1 }}>{r.title}</div>
                            {r.description && <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 4 }}>{r.description}</div>}
                            <div style={{ fontSize: 10, marginTop: 6, display: "flex", gap: 6, alignItems: "center" }}>
                              {r.source === "deadline" ? (
                                <span style={{ padding: "2px 6px", borderRadius: 4, fontSize: 9, fontWeight: 500, color: styleColors.color, background: styleColors.bg }}>
                                  📚 {r.courseCode}
                                </span>
                              ) : (
                                <>
                                  <span style={{ padding: "2px 6px", borderRadius: 4, fontSize: 9, fontWeight: 500, color: styleColors.color, background: styleColors.bg }}>{r.priority}</span>
                                  <span style={{ color: "var(--text-tertiary)" }}>{r.type}</span>
                                </>
                              )}
                            </div>
                          </div>
                          {r.source === "reminder" && (
                            <button onClick={() => deleteReminder(r.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)", flexShrink: 0, padding: 2 }} onMouseEnter={(e) => e.currentTarget.style.color = "var(--danger)"} onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-tertiary)"}>
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Upcoming */}
            <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                <Clock size={16} color="var(--accent)" />
                <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>Upcoming</h3>
              </div>

              {upcoming.length === 0 ? (
                <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>No upcoming events</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {upcoming.map((r) => {
                    const styleColors = getEventColor(r.priority, r.source);
                    return (
                      <div key={r.id} style={{ padding: "12px", background: "var(--bg-input)", borderRadius: "var(--radius-sm)", borderLeft: `3px solid ${styleColors.color}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text-primary)", flex: 1, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                            {r.source === "deadline" && r.courseCode ? `${r.courseCode}: ` : ""}{r.title}
                          </div>
                          {r.source === "deadline" ? (
                            <span style={{ padding: "2px 6px", borderRadius: 4, fontSize: 9, fontWeight: 500, color: styleColors.color, background: styleColors.bg, flexShrink: 0 }}>Deadline</span>
                          ) : (
                            <span style={{ padding: "2px 6px", borderRadius: 4, fontSize: 9, fontWeight: 500, color: styleColors.color, background: styleColors.bg, flexShrink: 0 }}>{r.priority}</span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 6, display: "flex", alignItems: "center", gap: 4 }}>
                          <CalendarIcon size={12} />
                          {format(parseISO(r.dueDate), "MMM d, h:mm a")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add reminder dialog */}
        {showAddReminder && (
          <div className="modal-overlay" onClick={() => setShowAddReminder(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <h2 className="page-title" style={{ fontSize: 18, marginBottom: 0 }}>Add Reminder</h2>
                <button onClick={() => setShowAddReminder(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}>
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Title *</label>
                  <input className="input-field" placeholder="e.g., OS Lab 3 submission" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Description</label>
                  <input className="input-field" placeholder="Optional details" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Due Date *</label>
                  <input className="input-field" type="datetime-local" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Priority</label>
                    <select className="input-field" style={{ appearance: "none", cursor: "pointer" }} value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Type</label>
                    <select className="input-field" style={{ appearance: "none", cursor: "pointer" }} value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}>
                      <option value="ACADEMIC">Academic</option>
                      <option value="CODEFORCES">Codeforces</option>
                      <option value="GENERAL">General</option>
                    </select>
                  </div>
                </div>
                <button className="btn-primary" onClick={addReminder} disabled={!formData.title || !formData.dueDate} style={{ marginTop: 8, width: "100%", opacity: (!formData.title || !formData.dueDate) ? 0.5 : 1 }}>
                  <Save size={14} /> Add Reminder
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
