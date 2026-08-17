"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import { BookOpen, Plus, X, GraduationCap, Percent, Layers, Upload, CloudDownload, AlertTriangle, EyeOff, Eye, ArchiveRestore } from "lucide-react";

const ClassroomImport = dynamic(
  () => import("@/components/classroom-import/ClassroomImport"),
  { ssr: false }
);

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
  instructor: string | null;
  targetGrade: string | null;
  classroomId: string | null;
  isHidden: boolean;
  components: EvalComponent[];
}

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

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [hiddenCourses, setHiddenCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    credits: 4,
    instructor: "",
    targetGrade: "",
  });

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const [visibleRes, hiddenRes] = await Promise.all([
        fetch("/api/courses"),
        fetch("/api/courses?hiddenOnly=true"),
      ]);
      const visibleData = await visibleRes.json();
      const hiddenData = await hiddenRes.json();
      setCourses(Array.isArray(visibleData) ? visibleData : []);
      setHiddenCourses(Array.isArray(hiddenData) ? hiddenData : []);
    } catch {
      console.error("Failed to fetch courses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const addCourse = async () => {
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setShowAddDialog(false);
        setFormData({ code: "", name: "", credits: 4, instructor: "", targetGrade: "" });
        fetchCourses();
      }
    } catch {
      console.error("Failed to add course");
    }
  };

  const deleteCourse = async (id: string) => {
    if (!confirm("Delete this course and all its components?")) return;
    try {
      await fetch(`/api/courses/${id}`, { method: "DELETE" });
      fetchCourses();
    } catch {
      console.error("Failed to delete course");
    }
  };

  const hideCourse = async (id: string) => {
    try {
      await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: true }),
      });
      fetchCourses();
    } catch {
      console.error("Failed to hide course");
    }
  };

  const unhideCourse = async (id: string) => {
    try {
      await fetch(`/api/courses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: false }),
      });
      fetchCourses();
    } catch {
      console.error("Failed to unhide course");
    }
  };

  // Count components with unset weights across all synced courses
  const unsetWeightCount = courses.reduce(
    (sum, course) =>
      sum + course.components.filter((c) => c.weight === 0).length,
    0
  );

  return (
    <>
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div className="page-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <h1 className="page-title">Course Management</h1>
              <p className="page-subtitle">Manage your academic courses and track grades</p>
            </div>
            <div className="page-header-actions" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                className="btn-secondary"
                onClick={() => setShowImport(true)}
              >
                <Upload size={14} /> Import Classroom
              </button>
              <button className="btn-primary" onClick={() => setShowAddDialog(true)}>
                <Plus size={14} /> Add Course
              </button>
            </div>
          </div>
          <hr className="page-header-divider" />
        </div>

        {/* Unset weights banner */}
        {unsetWeightCount > 0 && (
          <div
            style={{
              padding: "12px 16px",
              background: "var(--warning-subtle)",
              border: "1px solid var(--warning)",
              borderRadius: "var(--radius-md)",
              marginBottom: 24,
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 13,
              color: "var(--warning)",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>
              <strong>{unsetWeightCount} component{unsetWeightCount !== 1 ? "s" : ""}</strong>{" "}
              need weightage set before grade calculations work
            </span>
          </div>
        )}

        {loading ? (
          <div className="empty-state minimal-card" style={{ padding: 60 }}>
            <BookOpen size={32} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
            <h3>Loading courses...</h3>
          </div>
        ) : courses.length === 0 ? (
          <div className="empty-state minimal-card" style={{ padding: 60 }}>
            <GraduationCap size={40} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
            <h3>No courses yet</h3>
            <p style={{ marginTop: 4 }}>Add your first course to start tracking grades and managing evaluations</p>
            <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => setShowAddDialog(true)}>
              <Plus size={14} /> Add Course
            </button>
          </div>
        ) : (
          <div className="cards-grid">
            {courses.map((course, i) => {
              const aggregate = computeAggregate(course.components);
              const completedCount = course.components.filter((c) => c.obtainedMarks !== null).length;
              const totalWeight = course.components.reduce((sum, c) => sum + c.weight, 0);
              const zeroWeightCount = course.components.filter((c) => c.weight === 0).length;

              return (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div
                    className={`minimal-card animate-fade-in stagger-${(i % 5) + 1}`}
                    style={{ padding: 20, cursor: "pointer", position: "relative" }}
                  >
                    {/* Card actions */}
                    <div
                      style={{
                        position: "absolute",
                        top: 12,
                        right: 12,
                        display: "flex",
                        gap: 2,
                      }}
                    >
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          hideCourse(course.id);
                        }}
                        title="Hide course"
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--text-tertiary)",
                          padding: 4,
                          borderRadius: "var(--radius-sm)",
                          transition: "color 0.15s",
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.color = "var(--text-primary)"}
                        onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-tertiary)"}
                      >
                        <EyeOff size={14} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          deleteCourse(course.id);
                        }}
                        title="Delete course"
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "var(--text-tertiary)",
                          padding: 4,
                          borderRadius: "var(--radius-sm)",
                          transition: "color 0.15s",
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.color = "var(--danger)"}
                        onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-tertiary)"}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Course header */}
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-input)",
                          border: "1px solid var(--border)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <BookOpen size={18} color="var(--text-primary)" />
                      </div>
                      <div style={{ overflow: "hidden", paddingRight: 40 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 11, color: "var(--accent)", fontWeight: 500 }}>
                            {course.code}
                          </span>
                          {/* Synced from Classroom badge */}
                          {course.classroomId && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 3,
                                padding: "1px 6px",
                                borderRadius: 4,
                                fontSize: 10,
                                fontWeight: 500,
                                color: "var(--text-secondary)",
                                background: "var(--bg-elevated)",
                                border: "1px solid var(--border-strong)",
                              }}
                            >
                              <CloudDownload size={10} /> Synced
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>
                          {course.name}
                        </div>
                      </div>
                    </div>

                    {/* Stats */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
                      <div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Credits</div>
                        <div style={{ fontSize: 15, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{course.credits}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Components</div>
                        <div style={{ fontSize: 15, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{course.components.length}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Graded</div>
                        <div style={{ fontSize: 15, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{completedCount}/{course.components.length}</div>
                      </div>
                    </div>

                    {/* Progress */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ fontSize: 11, color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: 4 }}>
                          <Percent size={10} /> Aggregate
                        </span>
                        <span style={{ fontSize: 13, fontFamily: "var(--font-mono)", color: aggregate !== null ? (aggregate >= 80 ? "var(--success)" : aggregate >= 60 ? "var(--warning)" : "var(--danger)") : "var(--text-tertiary)" }}>
                          {aggregate !== null ? `${aggregate.toFixed(1)}%` : "—"}
                        </span>
                      </div>
                      <div className="progress-bar-container" style={{ background: "var(--bg-input)" }}>
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: aggregate !== null ? `${Math.min(aggregate, 100)}%` : "0%",
                            background: aggregate !== null ? (aggregate >= 80 ? "var(--success)" : aggregate >= 60 ? "var(--warning)" : "var(--danger)") : "var(--border-strong)",
                          }}
                        />
                      </div>
                    </div>

                    {/* Weight total warning */}
                    {totalWeight > 0 && Math.abs(totalWeight - 100) > 0.1 && (
                      <div style={{ fontSize: 11, color: "var(--warning)", display: "flex", alignItems: "center", gap: 4 }}>
                        <Layers size={10} />
                        Weights sum to {totalWeight.toFixed(1)}% (should be 100%)
                      </div>
                    )}

                    {/* Zero weight inline prompt */}
                    {zeroWeightCount > 0 && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--warning)",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 4,
                          padding: "4px 8px",
                          background: "var(--warning-subtle)",
                          borderRadius: "var(--radius-sm)",
                        }}
                      >
                        <AlertTriangle size={10} />
                        {zeroWeightCount} component{zeroWeightCount !== 1 ? "s" : ""} — set weight
                      </div>
                    )}

                    {course.targetGrade && (
                      <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 8 }}>
                        Target: <span style={{ fontWeight: 500, color: "var(--accent)" }}>{course.targetGrade}</span>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Hidden courses section */}
        {hiddenCourses.length > 0 && (
          <div style={{ marginTop: 32 }}>
            <button
              onClick={() => setShowHidden(!showHidden)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--text-secondary)",
                fontSize: 13,
                fontWeight: 500,
                fontFamily: "inherit",
                padding: "8px 0",
                marginBottom: 12,
              }}
            >
              {showHidden ? <Eye size={14} /> : <EyeOff size={14} />}
              Hidden Courses ({hiddenCourses.length})
              <span style={{ fontSize: 10, color: "var(--text-tertiary)" }}>
                {showHidden ? "▼" : "▶"}
              </span>
            </button>

            {showHidden && (
              <div className="cards-grid" style={{ opacity: 0.8 }}>
                {hiddenCourses.map((course, i) => (
                  <div
                    key={course.id}
                    className={`minimal-card animate-fade-in stagger-${(i % 5) + 1}`}
                    style={{ padding: 16, position: "relative" }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-input)",
                          border: "1px solid var(--border)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <EyeOff size={14} color="var(--text-tertiary)" />
                      </div>
                      <div style={{ overflow: "hidden" }}>
                        <div style={{ fontSize: 11, color: "var(--text-tertiary)", fontWeight: 500 }}>
                          {course.code}
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-primary)" }}>
                          {course.name}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => unhideCourse(course.id)}
                        className="btn-secondary"
                        style={{ flex: 1 }}
                      >
                        <ArchiveRestore size={14} /> Restore
                      </button>
                      <button
                        onClick={() => deleteCourse(course.id)}
                        className="btn-danger"
                      >
                        <X size={14} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Add course dialog */}
        {showAddDialog && (
          <div className="modal-overlay" onClick={() => setShowAddDialog(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <h2 className="page-title" style={{ fontSize: 18, marginBottom: 0 }}>Add New Course</h2>
                <button onClick={() => setShowAddDialog(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}>
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Course Code *</label>
                    <input className="input-field" placeholder="e.g., CSE231" value={formData.code} onChange={(e) => setFormData({ ...formData, code: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Credits</label>
                    <input className="input-field" type="number" min={1} max={6} value={formData.credits} onChange={(e) => setFormData({ ...formData, credits: parseInt(e.target.value) || 4 })} />
                  </div>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Course Name *</label>
                  <input className="input-field" placeholder="e.g., Operating Systems" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Instructor</label>
                  <input className="input-field" placeholder="e.g., Dr. Sharma" value={formData.instructor} onChange={(e) => setFormData({ ...formData, instructor: e.target.value })} />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Target Grade</label>
                  <select className="input-field" style={{ appearance: "none", cursor: "pointer" }} value={formData.targetGrade} onChange={(e) => setFormData({ ...formData, targetGrade: e.target.value })}>
                    <option value="">Select grade</option>
                    {["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "D"].map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <button className="btn-primary" onClick={addCourse} disabled={!formData.code || !formData.name} style={{ marginTop: 8, width: "100%", opacity: (!formData.code || !formData.name) ? 0.5 : 1 }}>
                  <Plus size={14} /> Add Course
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Classroom Import Modal */}
        {showImport && (
          <ClassroomImport
            onClose={() => {
              setShowImport(false);
              fetchCourses();
            }}
          />
        )}
      </main>
    </>
  );
}
