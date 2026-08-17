"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Upload,
  FileArchive,
  CheckCircle2,
  AlertTriangle,
  X,
  ChevronDown,
  ChevronUp,
  Loader2,
  ArrowRight,
  Info,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import {
  parseClassroomExport,
  type ParsedCourse,
  type ParseResult,
} from "@/lib/classroom-parser";

type Step = "upload" | "parsing" | "review" | "importing" | "done";

interface ConflictInfo {
  courseName: string;
  existingId: string;
}

export default function ClassroomImport({
  onClose,
}: {
  onClose: () => void;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [dragOver, setDragOver] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [courses, setCourses] = useState<ParsedCourse[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [conflicts, setConflicts] = useState<ConflictInfo[]>([]);
  const [conflictResolutions, setConflictResolutions] = useState<
    Record<string, "merge" | "skip" | "replace">
  >({});
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    // Validate file type
    if (
      !file.name.toLowerCase().endsWith(".zip") &&
      file.type !== "application/zip" &&
      file.type !== "application/x-zip-compressed"
    ) {
      setError(
        "Please upload a .zip file. This doesn't appear to be a ZIP archive."
      );
      return;
    }

    setError(null);
    setStep("parsing");

    try {
      const buffer = await file.arrayBuffer();
      const result = await parseClassroomExport(buffer);
      setParseResult(result);

      if (result.errors.length > 0 && result.courses.length === 0) {
        setError(result.errors[0]);
        setStep("upload");
        return;
      }

      setCourses(result.courses);
      setStep("review");
    } catch {
      setError(
        "An unexpected error occurred while parsing the file. Please try again."
      );
      setStep("upload");
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const toggleCourse = (index: number) => {
    setCourses((prev) =>
      prev.map((c, i) =>
        i === index ? { ...c, selected: !c.selected } : c
      )
    );
  };

  const updateCourse = (
    index: number,
    field: keyof ParsedCourse,
    value: string | number
  ) => {
    setCourses((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const selectedCount = courses.filter((c) => c.selected).length;
  const activeCourses = courses.filter((c) => c.courseState === "ACTIVE");
  const archivedCourses = courses.filter(
    (c) => c.courseState !== "ACTIVE"
  );

  const handleImport = async () => {
    const selected = courses.filter((c) => c.selected);
    if (selected.length === 0) return;

    setStep("importing");
    setError(null);

    try {
      const payload: {
        courses: {
          name: string;
          code: string;
          credits: number;
          targetGrade: string;
          section: string;
        }[];
        conflictResolution?: Record<string, "merge" | "skip" | "replace">;
      } = {
        courses: selected.map((c) => ({
          name: c.name,
          code: c.code,
          credits: c.credits,
          targetGrade: c.targetGrade,
          section: c.section,
        })),
      };

      if (Object.keys(conflictResolutions).length > 0) {
        payload.conflictResolution = conflictResolutions;
      }

      const res = await fetch("/api/import-classroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.status === 409 && data.conflicts) {
        // Handle conflicts
        setConflicts(data.conflicts);
        setStep("review");
        return;
      }

      setImportResult({
        imported: data.imported || 0,
        skipped: data.skipped || 0,
        errors: data.errors || [],
      });
      setStep("done");
    } catch {
      setError("Failed to import courses. Please try again.");
      setStep("review");
    }
  };

  const resolveConflict = (
    courseName: string,
    resolution: "merge" | "skip" | "replace"
  ) => {
    setConflictResolutions((prev) => ({
      ...prev,
      [courseName]: resolution,
    }));
    setConflicts((prev) =>
      prev.filter((c) => c.courseName !== courseName)
    );
  };

  const handleGoToCourses = () => {
    onClose();
    router.push("/courses");
    router.refresh();
  };

  // Step indicator
  const steps: { key: Step; label: string }[] = [
    { key: "upload", label: "Upload" },
    { key: "parsing", label: "Parsing" },
    { key: "review", label: "Review" },
    { key: "done", label: "Import" },
  ];

  const stepIndex = steps.findIndex(
    (s) =>
      s.key === step ||
      (step === "importing" && s.key === "done")
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: step === "review" ? 780 : 560,
          width: "95%",
          transition: "max-width 0.3s ease",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "var(--radius-md)",
                background: "var(--gradient-accent)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Upload size={18} color="white" />
            </div>
            <div>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                Import from Google Classroom
              </h2>
              <p
                style={{
                  fontSize: 12,
                  color: "var(--text-tertiary)",
                  margin: 0,
                }}
              >
                Upload your Google Takeout ZIP
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-secondary)",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Step indicator */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 0,
            marginBottom: 24,
            padding: "12px 16px",
            background: "rgba(255,255,255,0.02)",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--glass-border)",
          }}
        >
          {steps.map((s, i) => (
            <div
              key={s.key}
              style={{
                display: "flex",
                alignItems: "center",
                flex: i < steps.length - 1 ? 1 : undefined,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    fontWeight: 600,
                    background:
                      i <= stepIndex
                        ? "var(--gradient-primary)"
                        : "rgba(255,255,255,0.06)",
                    color:
                      i <= stepIndex ? "white" : "var(--text-tertiary)",
                    transition: "all 0.3s",
                  }}
                >
                  {i < stepIndex ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: i === stepIndex ? 600 : 400,
                    color:
                      i <= stepIndex
                        ? "var(--text-primary)"
                        : "var(--text-tertiary)",
                  }}
                >
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background:
                      i < stepIndex
                        ? "var(--accent-primary)"
                        : "var(--glass-border)",
                    margin: "0 12px",
                    transition: "background 0.3s",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Error banner */}
        {error && (
          <div
            style={{
              padding: "12px 16px",
              background: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              borderRadius: "var(--radius-md)",
              marginBottom: 16,
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
              fontSize: 13,
              color: "#fca5a5",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <AlertTriangle
              size={16}
              style={{ flexShrink: 0, marginTop: 1 }}
              color="#ef4444"
            />
            <div>{error}</div>
          </div>
        )}

        {/* STEP: Upload */}
        {step === "upload" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${
                  dragOver
                    ? "var(--accent-primary)"
                    : "var(--glass-border)"
                }`,
                borderRadius: "var(--radius-lg)",
                padding: "48px 24px",
                textAlign: "center",
                cursor: "pointer",
                background: dragOver
                  ? "rgba(99, 102, 241, 0.05)"
                  : "rgba(255,255,255,0.01)",
                transition: "all 0.2s",
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                onChange={handleFileInput}
                style={{ display: "none" }}
              />
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "var(--radius-lg)",
                  background: dragOver
                    ? "var(--gradient-primary)"
                    : "rgba(99, 102, 241, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                  transition: "all 0.2s",
                }}
              >
                <FileArchive
                  size={26}
                  color={
                    dragOver ? "white" : "var(--accent-primary)"
                  }
                />
              </div>
              <p
                style={{
                  fontSize: 15,
                  fontWeight: 500,
                  marginBottom: 6,
                }}
              >
                {dragOver
                  ? "Drop your ZIP file here"
                  : "Drag & drop your Takeout ZIP"}
              </p>
              <p
                style={{
                  fontSize: 13,
                  color: "var(--text-tertiary)",
                }}
              >
                or click to browse • accepts .zip files only
              </p>
            </div>

            {/* How-to guide */}
            <div style={{ marginTop: 20 }}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowGuide(!showGuide);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "12px 14px",
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid var(--glass-border)",
                  borderRadius: "var(--radius-md)",
                  cursor: "pointer",
                  color: "var(--text-secondary)",
                  fontSize: 13,
                  fontWeight: 500,
                  fontFamily: "inherit",
                  transition: "all 0.2s",
                }}
              >
                <Info size={15} color="var(--accent-info)" />
                How to export from Google Classroom
                {showGuide ? (
                  <ChevronUp
                    size={14}
                    style={{ marginLeft: "auto" }}
                  />
                ) : (
                  <ChevronDown
                    size={14}
                    style={{ marginLeft: "auto" }}
                  />
                )}
              </button>

              {showGuide && (
                <div
                  style={{
                    marginTop: 8,
                    padding: "16px 18px",
                    background: "rgba(6, 182, 212, 0.04)",
                    border: "1px solid rgba(6, 182, 212, 0.15)",
                    borderRadius: "var(--radius-md)",
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: "var(--text-secondary)",
                    animation: "fadeIn 0.2s ease",
                  }}
                >
                  <ol
                    style={{
                      paddingLeft: 18,
                      margin: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <li>
                      Go to{" "}
                      <a
                        href="https://takeout.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          color: "var(--accent-info)",
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 3,
                        }}
                      >
                        takeout.google.com
                        <ExternalLink size={11} />
                      </a>
                    </li>
                    <li>
                      Click{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        &quot;Deselect all&quot;
                      </strong>
                      , then check only{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        Google Classroom
                      </strong>
                    </li>
                    <li>
                      Click{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        &quot;Next step&quot;
                      </strong>{" "}
                      →{" "}
                      <strong style={{ color: "var(--text-primary)" }}>
                        &quot;Create export&quot;
                      </strong>
                    </li>
                    <li>
                      Wait for the email with the download link
                      (usually a few minutes)
                    </li>
                    <li>
                      Download the{" "}
                      <code
                        style={{
                          background: "rgba(255,255,255,0.06)",
                          padding: "1px 6px",
                          borderRadius: 4,
                          fontSize: 12,
                        }}
                      >
                        .zip
                      </code>{" "}
                      file and drop it here
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP: Parsing */}
        {step === "parsing" && (
          <div
            style={{
              textAlign: "center",
              padding: "48px 0",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "var(--radius-lg)",
                background: "var(--gradient-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              <Loader2
                size={26}
                color="white"
                className="animate-spin"
                style={{
                  animation: "spin 1s linear infinite",
                }}
              />
            </div>
            <p style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>
              Parsing your export...
            </p>
            <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
              Extracting courses from Class_data.json files
            </p>
          </div>
        )}

        {/* STEP: Review */}
        {step === "review" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            {/* Warnings */}
            {parseResult &&
              parseResult.warnings.length > 0 && (
                <div
                  style={{
                    padding: "10px 14px",
                    background: "rgba(245, 158, 11, 0.08)",
                    border: "1px solid rgba(245, 158, 11, 0.2)",
                    borderRadius: "var(--radius-md)",
                    marginBottom: 16,
                    fontSize: 12,
                    color: "var(--accent-warning)",
                  }}
                >
                  {parseResult.warnings.map((w, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 6,
                        marginBottom:
                          i < parseResult.warnings.length - 1
                            ? 4
                            : 0,
                      }}
                    >
                      <AlertTriangle
                        size={12}
                        style={{ flexShrink: 0, marginTop: 2 }}
                      />
                      {w}
                    </div>
                  ))}
                </div>
              )}

            {/* No assignments info banner */}
            <div
              style={{
                padding: "12px 16px",
                background: "rgba(245, 158, 11, 0.06)",
                border: "1px solid rgba(245, 158, 11, 0.15)",
                borderRadius: "var(--radius-md)",
                marginBottom: 16,
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                fontSize: 13,
                color: "#fbbf24",
              }}
            >
              <AlertTriangle
                size={15}
                style={{ flexShrink: 0, marginTop: 1 }}
              />
              <div>
                <strong>
                  Assignments and grades are not included in Google
                  Takeout exports.
                </strong>{" "}
                You&apos;ll need to add evaluation components manually
                after import.
              </div>
            </div>

            {/* Conflict resolution modals */}
            {conflicts.length > 0 && (
              <div
                style={{
                  padding: "14px 16px",
                  background: "rgba(99, 102, 241, 0.08)",
                  border: "1px solid rgba(99, 102, 241, 0.2)",
                  borderRadius: "var(--radius-md)",
                  marginBottom: 16,
                  animation: "fadeIn 0.3s ease",
                }}
              >
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    marginBottom: 12,
                    color: "var(--accent-primary-light)",
                  }}
                >
                  Duplicate courses found
                </div>
                {conflicts.map((conflict) => (
                  <div
                    key={conflict.courseName}
                    style={{
                      padding: "10px 12px",
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: "var(--radius-sm)",
                      marginBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        marginBottom: 8,
                      }}
                    >
                      &quot;{conflict.courseName}&quot; already exists
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                      }}
                    >
                      <button
                        className="btn-secondary"
                        style={{
                          fontSize: 12,
                          padding: "6px 14px",
                        }}
                        onClick={() =>
                          resolveConflict(
                            conflict.courseName,
                            "merge"
                          )
                        }
                      >
                        Merge
                      </button>
                      <button
                        className="btn-secondary"
                        style={{
                          fontSize: 12,
                          padding: "6px 14px",
                        }}
                        onClick={() =>
                          resolveConflict(
                            conflict.courseName,
                            "skip"
                          )
                        }
                      >
                        Skip
                      </button>
                      <button
                        className="btn-danger"
                        style={{
                          fontSize: 12,
                          padding: "6px 14px",
                        }}
                        onClick={() =>
                          resolveConflict(
                            conflict.courseName,
                            "replace"
                          )
                        }
                      >
                        Replace
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Active courses table */}
            {activeCourses.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    marginBottom: 8,
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <CheckCircle2
                    size={14}
                    color="var(--accent-success)"
                  />
                  Active Courses ({activeCourses.length})
                </div>
                <div
                  style={{
                    border: "1px solid var(--glass-border)",
                    borderRadius: "var(--radius-md)",
                    overflow: "hidden",
                  }}
                >
                  <table className="data-table" style={{ width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}></th>
                        <th>Course Name</th>
                        <th>Section</th>
                        <th>Course Code</th>
                        <th style={{ width: 80 }}>Credits</th>
                        <th>Target Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((course, idx) => {
                        if (course.courseState !== "ACTIVE") return null;
                        return (
                          <tr key={idx}>
                            <td>
                              <input
                                type="checkbox"
                                checked={course.selected}
                                onChange={() => toggleCourse(idx)}
                                style={{
                                  width: 16,
                                  height: 16,
                                  accentColor:
                                    "var(--accent-primary)",
                                  cursor: "pointer",
                                }}
                              />
                            </td>
                            <td
                              style={{
                                fontWeight: 500,
                                maxWidth: 180,
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {course.name}
                            </td>
                            <td style={{ color: "var(--text-secondary)" }}>
                              {course.section || "—"}
                            </td>
                            <td>
                              <input
                                className="input-field"
                                value={course.code}
                                onChange={(e) =>
                                  updateCourse(
                                    idx,
                                    "code",
                                    e.target.value
                                  )
                                }
                                placeholder="e.g. CSE343"
                                style={{
                                  padding: "5px 8px",
                                  fontSize: 13,
                                  width: 110,
                                  background: !course.code
                                    ? "rgba(245, 158, 11, 0.06)"
                                    : undefined,
                                  borderColor: !course.code
                                    ? "rgba(245, 158, 11, 0.3)"
                                    : undefined,
                                }}
                              />
                            </td>
                            <td>
                              <input
                                className="input-field"
                                type="number"
                                min={1}
                                max={6}
                                value={course.credits}
                                onChange={(e) =>
                                  updateCourse(
                                    idx,
                                    "credits",
                                    parseInt(e.target.value) || 4
                                  )
                                }
                                style={{
                                  padding: "5px 8px",
                                  fontSize: 13,
                                  width: 60,
                                }}
                              />
                            </td>
                            <td>
                              <select
                                className="select-field"
                                value={course.targetGrade}
                                onChange={(e) =>
                                  updateCourse(
                                    idx,
                                    "targetGrade",
                                    e.target.value
                                  )
                                }
                                style={{
                                  padding: "5px 8px",
                                  fontSize: 13,
                                  width: 80,
                                }}
                              >
                                <option value="">—</option>
                                {[
                                  "A+",
                                  "A",
                                  "A-",
                                  "B+",
                                  "B",
                                  "B-",
                                  "C+",
                                  "C",
                                  "D",
                                ].map((g) => (
                                  <option key={g} value={g}>
                                    {g}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Archived courses */}
            {archivedCourses.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <button
                  onClick={() => setShowArchived(!showArchived)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    width: "100%",
                    padding: "10px 12px",
                    background: "rgba(255,255,255,0.02)",
                    border: "1px solid var(--glass-border)",
                    borderRadius: "var(--radius-md)",
                    cursor: "pointer",
                    color: "var(--text-secondary)",
                    fontSize: 13,
                    fontFamily: "inherit",
                  }}
                >
                  <AlertTriangle
                    size={13}
                    color="var(--text-tertiary)"
                  />
                  Archived Courses ({archivedCourses.length})
                  {showArchived ? (
                    <ChevronUp
                      size={14}
                      style={{ marginLeft: "auto" }}
                    />
                  ) : (
                    <ChevronDown
                      size={14}
                      style={{ marginLeft: "auto" }}
                    />
                  )}
                </button>

                {showArchived && (
                  <div
                    style={{
                      marginTop: 8,
                      border: "1px solid var(--glass-border)",
                      borderRadius: "var(--radius-md)",
                      overflow: "hidden",
                      animation: "fadeIn 0.2s ease",
                    }}
                  >
                    <table className="data-table" style={{ width: "100%" }}>
                      <thead>
                        <tr>
                          <th style={{ width: 40 }}></th>
                          <th>Course Name</th>
                          <th>Section</th>
                          <th>Course Code</th>
                          <th style={{ width: 80 }}>Credits</th>
                          <th>Target Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {courses.map((course, idx) => {
                          if (course.courseState === "ACTIVE")
                            return null;
                          return (
                            <tr key={idx}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={course.selected}
                                  onChange={() => toggleCourse(idx)}
                                  style={{
                                    width: 16,
                                    height: 16,
                                    accentColor:
                                      "var(--accent-primary)",
                                    cursor: "pointer",
                                  }}
                                />
                              </td>
                              <td
                                style={{
                                  fontWeight: 500,
                                  maxWidth: 180,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  opacity: 0.7,
                                }}
                              >
                                {course.name}
                              </td>
                              <td
                                style={{
                                  color: "var(--text-secondary)",
                                  opacity: 0.7,
                                }}
                              >
                                {course.section || "—"}
                              </td>
                              <td>
                                <input
                                  className="input-field"
                                  value={course.code}
                                  onChange={(e) =>
                                    updateCourse(
                                      idx,
                                      "code",
                                      e.target.value
                                    )
                                  }
                                  placeholder="e.g. CSE343"
                                  style={{
                                    padding: "5px 8px",
                                    fontSize: 13,
                                    width: 110,
                                  }}
                                />
                              </td>
                              <td>
                                <input
                                  className="input-field"
                                  type="number"
                                  min={1}
                                  max={6}
                                  value={course.credits}
                                  onChange={(e) =>
                                    updateCourse(
                                      idx,
                                      "credits",
                                      parseInt(e.target.value) || 4
                                    )
                                  }
                                  style={{
                                    padding: "5px 8px",
                                    fontSize: 13,
                                    width: 60,
                                  }}
                                />
                              </td>
                              <td>
                                <select
                                  className="select-field"
                                  value={course.targetGrade}
                                  onChange={(e) =>
                                    updateCourse(
                                      idx,
                                      "targetGrade",
                                      e.target.value
                                    )
                                  }
                                  style={{
                                    padding: "5px 8px",
                                    fontSize: 13,
                                    width: 80,
                                  }}
                                >
                                  <option value="">—</option>
                                  {[
                                    "A+",
                                    "A",
                                    "A-",
                                    "B+",
                                    "B",
                                    "B-",
                                    "C+",
                                    "C",
                                    "D",
                                  ].map((g) => (
                                    <option key={g} value={g}>
                                      {g}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Code warning */}
            {courses.some((c) => c.selected && !c.code) && (
              <div
                style={{
                  padding: "8px 14px",
                  background: "rgba(245, 158, 11, 0.06)",
                  border: "1px solid rgba(245, 158, 11, 0.15)",
                  borderRadius: "var(--radius-sm)",
                  marginBottom: 16,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                  color: "var(--accent-warning)",
                }}
              >
                <AlertTriangle size={13} />
                Some selected courses have no course code. You can fill
                them in now or later.
              </div>
            )}

            {/* Import button */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  color: "var(--text-secondary)",
                }}
              >
                {selectedCount} course
                {selectedCount !== 1 ? "s" : ""} selected
              </span>
              <button
                className="btn-primary"
                onClick={handleImport}
                disabled={selectedCount === 0}
                style={{
                  padding: "10px 24px",
                  opacity: selectedCount === 0 ? 0.4 : 1,
                  cursor:
                    selectedCount === 0
                      ? "not-allowed"
                      : "pointer",
                }}
              >
                Confirm Import
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* STEP: Importing */}
        {step === "importing" && (
          <div
            style={{
              textAlign: "center",
              padding: "48px 0",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: "var(--radius-lg)",
                background: "var(--gradient-primary)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              <Loader2
                size={26}
                color="white"
                style={{
                  animation: "spin 1s linear infinite",
                }}
              />
            </div>
            <p style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>
              Importing courses...
            </p>
            <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
              Creating {selectedCount} course
              {selectedCount !== 1 ? "s" : ""} in your account
            </p>
          </div>
        )}

        {/* STEP: Done */}
        {step === "done" && importResult && (
          <div
            style={{
              textAlign: "center",
              padding: "36px 0",
              animation: "fadeIn 0.3s ease",
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: "50%",
                background:
                  "linear-gradient(135deg, rgba(34, 197, 94, 0.2), rgba(6, 182, 212, 0.2))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              <Sparkles size={30} color="var(--accent-success)" />
            </div>
            <h3
              style={{
                fontSize: 18,
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              Import Complete!
            </h3>
            <p
              style={{
                fontSize: 14,
                color: "var(--text-secondary)",
                marginBottom: 24,
              }}
            >
              Successfully imported{" "}
              <strong style={{ color: "var(--accent-success)" }}>
                {importResult.imported}
              </strong>{" "}
              course{importResult.imported !== 1 ? "s" : ""}
              {importResult.skipped > 0 && (
                <>
                  {" "}
                  •{" "}
                  <span style={{ color: "var(--text-tertiary)" }}>
                    {importResult.skipped} skipped
                  </span>
                </>
              )}
            </p>

            {importResult.errors.length > 0 && (
              <div
                style={{
                  padding: "10px 14px",
                  background: "rgba(239, 68, 68, 0.08)",
                  borderRadius: "var(--radius-md)",
                  marginBottom: 20,
                  textAlign: "left",
                  fontSize: 12,
                  color: "#fca5a5",
                }}
              >
                {importResult.errors.map((err, i) => (
                  <div key={i} style={{ marginBottom: 2 }}>
                    • {err}
                  </div>
                ))}
              </div>
            )}

            <div
              style={{
                padding: "12px 16px",
                background: "rgba(99, 102, 241, 0.06)",
                border: "1px solid rgba(99, 102, 241, 0.15)",
                borderRadius: "var(--radius-md)",
                marginBottom: 24,
                fontSize: 13,
                color: "var(--accent-primary-light)",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Info size={15} />
              Add your grading components to start tracking marks →
            </div>

            <button
              className="btn-primary"
              onClick={handleGoToCourses}
              style={{ padding: "12px 32px" }}
            >
              Go to Courses
              <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
