"use client";

import { useEffect, useState, useCallback, use } from "react";
import Sidebar from "@/components/layout/Sidebar";
import {
  ArrowLeft,
  Plus,
  X,
  Save,
  Calculator,
  Trash2,
  BookOpen,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import Link from "next/link";

interface EvalComponent {
  id: string;
  category: string;
  title: string;
  weight: number;
  maxMarks: number;
  obtainedMarks: number | null;
  bestNofM_N: number | null;
  bestNofM_M: number | null;
  dueDate: string | null;
  isCompleted: boolean;
}

interface Course {
  id: string;
  code: string;
  name: string;
  credits: number;
  instructor: string | null;
  targetGrade: string | null;
  components: EvalComponent[];
}

const CATEGORIES = ["Quiz", "Assignment", "Lab", "Midsem", "Endsem", "Project", "Attendance"];

const GRADE_THRESHOLDS: Record<string, number> = {
  "A+": 90, A: 85, "A-": 80,
  "B+": 75, B: 70, "B-": 65,
  "C+": 60, C: 55, D: 45,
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

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddComponent, setShowAddComponent] = useState(false);
  const [showWhatIf, setShowWhatIf] = useState(false);
  const [whatIfMarks, setWhatIfMarks] = useState<Record<string, number>>({});
  const [compForm, setCompForm] = useState({
    category: "Quiz",
    customCategory: "",
    title: "",
    weight: 0,
    maxMarks: 100,
    bestNofM_N: "",
    bestNofM_M: "",
    dueDate: "",
  });

  const fetchCourse = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/courses/${resolvedParams.id}`);
      const data = await res.json();
      setCourse(data);
    } catch {
      console.error("Failed to fetch course");
    } finally {
      setLoading(false);
    }
  }, [resolvedParams.id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  const addComponent = async () => {
    try {
      const finalCategory = compForm.category === "Custom" ? compForm.customCategory.trim() : compForm.category;
      if (compForm.category === "Custom" && !finalCategory) return;

      await fetch(`/api/courses/${resolvedParams.id}/components`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...compForm,
          category: finalCategory,
          bestNofM_N: compForm.bestNofM_N ? parseInt(compForm.bestNofM_N) : null,
          bestNofM_M: compForm.bestNofM_M ? parseInt(compForm.bestNofM_M) : null,
          dueDate: compForm.dueDate || null,
        }),
      });
      setShowAddComponent(false);
      setCompForm({ category: "Quiz", customCategory: "", title: "", weight: 0, maxMarks: 100, bestNofM_N: "", bestNofM_M: "", dueDate: "" });
      fetchCourse();
    } catch {
      console.error("Failed to add component");
    }
  };

  const updateMarks = async (compId: string, marks: number | null) => {
    try {
      const comp = course?.components.find((c) => c.id === compId);
      if (!comp) return;
      await fetch(`/api/components/${compId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...comp, obtainedMarks: marks, isCompleted: marks !== null }),
      });
      fetchCourse();
    } catch {
      console.error("Failed to update marks");
    }
  };

  const updateWeight = async (compId: string, weight: number) => {
    try {
      const comp = course?.components.find((c) => c.id === compId);
      if (!comp) return;
      await fetch(`/api/components/${compId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...comp, weight }),
      });
      fetchCourse();
    } catch {
      console.error("Failed to update weight");
    }
  };

  const deleteComponent = async (compId: string) => {
    try {
      await fetch(`/api/components/${compId}`, { method: "DELETE" });
      fetchCourse();
    } catch {
      console.error("Failed to delete component");
    }
  };

  if (loading || !course) {
    return (
      <>
        <Sidebar />
        <main className="main-content">
          <div className="empty-state minimal-card" style={{ padding: 60 }}>
            <BookOpen size={32} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
            <h3>Loading course...</h3>
          </div>
        </main>
      </>
    );
  }

  const aggregate = computeAggregate(course.components);
  const totalWeight = course.components.reduce((sum, c) => sum + c.weight, 0);
  const gradedComponents = course.components.filter((c) => c.obtainedMarks !== null);
  const ungradedComponents = course.components.filter((c) => c.obtainedMarks === null);

  // What-If calculation
  const whatIfAggregate = (() => {
    let totalW = 0;
    let earnedW = 0;
    course.components.forEach((c) => {
      const marks = c.obtainedMarks ?? whatIfMarks[c.id];
      if (marks !== undefined && marks !== null) {
        totalW += c.weight;
        earnedW += (marks / c.maxMarks) * c.weight;
      }
    });
    return totalW > 0 ? (earnedW / totalW) * 100 : null;
  })();

  // Compute "marks needed" for target grade
  const targetThreshold = course.targetGrade ? GRADE_THRESHOLDS[course.targetGrade] : null;

  // Group components by category
  const grouped = course.components.reduce<Record<string, EvalComponent[]>>((acc, c) => {
    if (!acc[c.category]) acc[c.category] = [];
    acc[c.category].push(c);
    return acc;
  }, {});

  return (
    <>
      <Sidebar />
      <main className="main-content">
        {/* Header */}
        <div className="page-header">
          <Link href="/courses" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text-secondary)", textDecoration: "none", fontSize: 13, marginBottom: 16 }}>
            <ArrowLeft size={14} /> Back to Courses
          </Link>
          <div className="page-header-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div style={{ fontSize: 13, color: "var(--accent)", fontWeight: 500, marginBottom: 4 }}>
                {course.code}
              </div>
              <h1 className="page-title">{course.name}</h1>
              <p className="page-subtitle">
                {course.credits} Credits{course.instructor ? ` • ${course.instructor}` : ""}
                {course.targetGrade ? ` • Target: ${course.targetGrade}` : ""}
              </p>
            </div>
            <div className="page-header-actions" style={{ display: "flex", gap: 8 }}>
              <button className="btn-secondary" onClick={() => setShowWhatIf(!showWhatIf)}>
                <Calculator size={14} /> What-If
              </button>
              <button className="btn-primary" onClick={() => setShowAddComponent(true)}>
                <Plus size={14} /> Add Component
              </button>
            </div>
          </div>
          <hr className="page-header-divider" />
        </div>

        {/* Stats overview */}
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <div className="minimal-card animate-fade-in" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Current Aggregate</div>
            <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: aggregate !== null ? (aggregate >= 80 ? "var(--success)" : aggregate >= 60 ? "var(--warning)" : "var(--danger)") : "var(--text-tertiary)" }}>
              {aggregate !== null ? `${aggregate.toFixed(1)}%` : "—"}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>Based on {gradedComponents.length} graded items</div>
          </div>

          <div className="minimal-card animate-fade-in stagger-1" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Total Weight</div>
            <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: Math.abs(totalWeight - 100) < 0.1 ? "var(--success)" : "var(--warning)" }}>
              {totalWeight.toFixed(1)}%
            </div>
            <div style={{ fontSize: 11, color: Math.abs(totalWeight - 100) < 0.1 ? "var(--success)" : "var(--warning)", marginTop: 4 }}>
              {Math.abs(totalWeight - 100) < 0.1 ? "✓ Balanced" : "Should sum to 100%"}
            </div>
          </div>

          <div className="minimal-card animate-fade-in stagger-2" style={{ padding: 20 }}>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Components</div>
            <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>{course.components.length}</div>
            <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>{gradedComponents.length} graded, {ungradedComponents.length} pending</div>
          </div>

          {targetThreshold && (
            <div className="minimal-card animate-fade-in stagger-3" style={{ padding: 20 }}>
              <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4 }}>Target: {course.targetGrade}</div>
              <div style={{ fontSize: 28, fontFamily: "var(--font-mono)", color: aggregate !== null && aggregate >= targetThreshold ? "var(--success)" : "var(--warning)" }}>
                {targetThreshold}%
              </div>
              <div style={{ fontSize: 11, color: "var(--text-tertiary)", marginTop: 4 }}>
                {aggregate !== null && aggregate >= targetThreshold ? "On track ✓" : `Need ${(targetThreshold - (aggregate || 0)).toFixed(1)}% more`}
              </div>
            </div>
          )}
        </div>

        {/* What-If Calculator */}
        {showWhatIf && (
          <div className="minimal-card animate-scale-in" style={{ padding: 24, marginBottom: 24, border: "1px solid var(--accent)", background: "var(--accent-subtle)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
              <Calculator size={16} color="var(--accent)" />
              <h3 style={{ fontSize: 14, fontWeight: 500, color: "var(--text-primary)" }}>What-If Calculator</h3>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 16 }}>
              Enter expected marks for ungraded components to see your projected aggregate.
            </p>

            <div className="whatif-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              {ungradedComponents.map((c) => (
                <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 12px", background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: "var(--text-primary)" }}>{c.title}</div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{c.weight}% • Max: {c.maxMarks}</div>
                  </div>
                  <input
                    className="input-field"
                    type="number"
                    min={0}
                    max={c.maxMarks}
                    placeholder="?"
                    style={{ width: 64, textAlign: "center", background: "var(--bg-input)" }}
                    value={whatIfMarks[c.id] ?? ""}
                    onChange={(e) => {
                      const val = e.target.value === "" ? undefined : parseFloat(e.target.value);
                      setWhatIfMarks({ ...whatIfMarks, [c.id]: val as number });
                    }}
                  />
                </div>
              ))}
            </div>

            {whatIfAggregate !== null && (
              <div style={{ padding: "12px 16px", background: "var(--bg-base)", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-strong)" }}>
                <div style={{ fontSize: 13, color: "var(--text-primary)", marginBottom: 4 }}>
                  Projected Aggregate: <span style={{ fontFamily: "var(--font-mono)", fontSize: 14, color: whatIfAggregate >= 80 ? "var(--success)" : whatIfAggregate >= 60 ? "var(--warning)" : "var(--danger)" }}>{whatIfAggregate.toFixed(1)}%</span>
                </div>
                {targetThreshold && (
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {whatIfAggregate >= targetThreshold
                      ? `✓ You would achieve your target grade of ${course.targetGrade}`
                      : `✗ ${(targetThreshold - whatIfAggregate).toFixed(1)}% below your target of ${course.targetGrade} (${targetThreshold}%)`}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Components by category */}
        {course.components.length === 0 ? (
          <div className="empty-state minimal-card" style={{ padding: 60 }}>
            <AlertTriangle size={32} color="var(--text-tertiary)" style={{ marginBottom: 16 }} />
            <h3>No evaluation components</h3>
            <p style={{ marginTop: 4 }}>Add quizzes, assignments, exams, and other grading components</p>
            <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => setShowAddComponent(true)}>
              <Plus size={14} /> Add Component
            </button>
          </div>
        ) : (
          Object.entries(grouped).map(([category, comps]) => (
            <div key={category} style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: 12, fontWeight: 500, color: "var(--text-tertiary)", marginBottom: 12, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {category}s ({comps.length})
              </h3>
              <div className="minimal-card" style={{ overflow: "hidden", padding: 0 }}>
                <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Weight</th>
                      <th>Max Marks</th>
                      <th>Obtained</th>
                      <th>Score %</th>
                      <th>Policy</th>
                      <th style={{ width: 40 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {comps.map((c) => (
                      <tr key={c.id}>
                        <td style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {c.obtainedMarks !== null ? (
                            <CheckCircle size={14} color="var(--success)" />
                          ) : (
                            <div style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid var(--border-strong)" }} />
                          )}
                          <span style={{ color: "var(--text-primary)" }}>{c.title}</span>
                        </td>
                        <td>
                          <input
                            className="input-field"
                            type="number"
                            min={0}
                            max={100}
                            step={0.5}
                            defaultValue={c.weight}
                            key={`weight-${c.id}-${c.weight}`}
                            placeholder="0"
                            style={{
                              width: 60,
                              textAlign: "center",
                              padding: "4px 8px",
                              height: 30,
                              color: c.weight === 0 ? "var(--warning)" : "var(--text-primary)",
                              borderColor: c.weight === 0 ? "var(--warning-subtle)" : "var(--border)",
                            }}
                            onBlur={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              if (val !== c.weight) {
                                updateWeight(c.id, val);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                (e.target as HTMLInputElement).blur();
                              }
                            }}
                          />
                        </td>
                        <td style={{ color: "var(--text-secondary)" }}>{c.maxMarks}</td>
                        <td>
                          <input
                            className="input-field"
                            type="number"
                            min={0}
                            max={c.maxMarks}
                            step={0.5}
                            value={c.obtainedMarks ?? ""}
                            placeholder="—"
                            style={{ width: 70, textAlign: "center", padding: "4px 8px", height: 30 }}
                            onChange={(e) => {
                              const val = e.target.value === "" ? null : parseFloat(e.target.value);
                              updateMarks(c.id, val);
                            }}
                          />
                        </td>
                        <td>
                          {c.obtainedMarks !== null ? (
                            <span style={{
                              fontFamily: "var(--font-mono)",
                              color: (c.obtainedMarks / c.maxMarks) * 100 >= 80 ? "var(--success)" :
                                (c.obtainedMarks / c.maxMarks) * 100 >= 60 ? "var(--warning)" : "var(--danger)"
                            }}>
                              {((c.obtainedMarks / c.maxMarks) * 100).toFixed(1)}%
                            </span>
                          ) : (
                            <span style={{ color: "var(--text-tertiary)" }}>—</span>
                          )}
                        </td>
                        <td style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                          {c.bestNofM_N && c.bestNofM_M ? `Best ${c.bestNofM_N} of ${c.bestNofM_M}` : "—"}
                        </td>
                        <td>
                          <button
                            onClick={() => deleteComponent(c.id)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-tertiary)", padding: 4 }}
                            onMouseEnter={(e) => e.currentTarget.style.color = "var(--danger)"}
                            onMouseLeave={(e) => e.currentTarget.style.color = "var(--text-tertiary)"}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          ))
        )}

        {/* Add Component Dialog */}
        {showAddComponent && (
          <div className="modal-overlay" onClick={() => setShowAddComponent(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <h2 className="page-title" style={{ fontSize: 18, marginBottom: 0 }}>Add Evaluation Component</h2>
                <button onClick={() => setShowAddComponent(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}>
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Category *</label>
                  <select className="input-field" style={{ appearance: "none", cursor: "pointer" }} value={compForm.category} onChange={(e) => setCompForm({ ...compForm, category: e.target.value })}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="Custom">Custom</option>
                  </select>
                  {compForm.category === "Custom" && (
                    <input
                      className="input-field"
                      placeholder="Enter custom category"
                      value={compForm.customCategory}
                      onChange={(e) => setCompForm({ ...compForm, customCategory: e.target.value })}
                      style={{ marginTop: 8 }}
                    />
                  )}
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Title *</label>
                  <input className="input-field" placeholder="e.g., Quiz 1, Lab 2: xv6 Threads" value={compForm.title} onChange={(e) => setCompForm({ ...compForm, title: e.target.value })} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Weight (%)</label>
                    <input className="input-field" type="number" min={0} max={100} step={0.5} value={compForm.weight || ""} onChange={(e) => setCompForm({ ...compForm, weight: parseFloat(e.target.value) || 0 })} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Max Marks</label>
                    <input className="input-field" type="number" min={1} value={compForm.maxMarks} onChange={(e) => setCompForm({ ...compForm, maxMarks: parseFloat(e.target.value) || 100 })} />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Best N (optional)</label>
                    <input className="input-field" type="number" min={1} placeholder="e.g., 4" value={compForm.bestNofM_N} onChange={(e) => setCompForm({ ...compForm, bestNofM_N: e.target.value })} />
                  </div>
                  <div>
                    <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>of M total (optional)</label>
                    <input className="input-field" type="number" min={1} placeholder="e.g., 5" value={compForm.bestNofM_M} onChange={(e) => setCompForm({ ...compForm, bestNofM_M: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Due Date (optional)</label>
                  <input className="input-field" type="datetime-local" value={compForm.dueDate} onChange={(e) => setCompForm({ ...compForm, dueDate: e.target.value })} />
                </div>
                <button className="btn-primary" onClick={addComponent} disabled={!compForm.title || compForm.weight <= 0 || (compForm.category === "Custom" && !compForm.customCategory.trim())} style={{ marginTop: 8, width: "100%", opacity: (!compForm.title || compForm.weight <= 0 || (compForm.category === "Custom" && !compForm.customCategory.trim())) ? 0.5 : 1 }}>
                  <Save size={14} /> Add Component
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
