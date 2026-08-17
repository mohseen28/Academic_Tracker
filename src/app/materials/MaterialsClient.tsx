"use client";

import { useState, useEffect } from "react";
import { RefreshCw, LogOut, ArrowRight, ListCollapse } from "lucide-react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import CourseSection from "@/components/materials/CourseSection";

export default function MaterialsClient() {
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const toggleSection = (courseId: string) => {
    setOpenSections(prev => ({
      ...prev,
      [courseId]: !prev[courseId]
    }));
  };

  const fetchMaterials = async (forceRefresh = false) => {
    if (forceRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await fetch(`/api/materials${forceRefresh ? "?refresh=true" : ""}`);
      if (!res.ok) {
        if (res.status === 403) {
          setError("403");
        } else {
          setError("error");
        }
        return;
      }
      const data = await res.json();
      setCourses(data);
      if (forceRefresh) {
        setLastUpdated(new Date());
      }
    } catch (err) {
      setError("error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: 600, color: "var(--text-primary)", letterSpacing: "-0.02em", margin: 0 }}>
            Materials
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px" }}>
            Browse your lecture slides, tutorials, and handouts
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {lastUpdated && (
            <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
              Updated just now
            </span>
          )}
          <button
            onClick={() => setOpenSections({})}
            title="Collapse All"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "transparent",
              color: "var(--text-secondary)",
              border: "1px solid transparent",
              borderRadius: "6px",
              width: "32px",
              height: "32px",
              cursor: "pointer",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--bg-elevated)";
              e.currentTarget.style.color = "var(--text-primary)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
              e.currentTarget.style.color = "var(--text-secondary)";
            }}
          >
            <ListCollapse size={16} />
          </button>
          <button
            onClick={() => fetchMaterials(true)}
            disabled={loading || refreshing}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              background: "transparent",
              color: "var(--text-primary)",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              padding: "0 12px",
              height: "32px",
              fontSize: "13px",
              fontWeight: 400,
              cursor: (loading || refreshing) ? "wait" : "pointer",
              transition: "all 0.15s",
            }}
            onMouseEnter={(e) => {
              if (!loading && !refreshing) {
                e.currentTarget.style.background = "var(--bg-elevated)";
                e.currentTarget.style.borderColor = "var(--border-strong)";
              }
            }}
            onMouseLeave={(e) => {
              if (!loading && !refreshing) {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.borderColor = "var(--border)";
              }
            }}
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div style={{ borderBottom: "1px solid var(--border)", margin: "16px 0" }} />

      {error === "403" && (
        <div style={{ borderLeft: "3px solid #5b5bd6", background: "#0a0a1f", padding: "12px 16px", borderRadius: "6px", marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-primary)", marginBottom: "8px" }}>
            <span>ℹ</span>
            <span>To access materials, sign out and sign back in once to grant the required permission.</span>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/auth/signin" })}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "transparent",
              border: "none",
              color: "#6e6ede",
              fontSize: "13px",
              padding: 0,
              cursor: "pointer",
            }}
          >
            Sign out now <ArrowRight size={14} />
          </button>
        </div>
      )}

      {error === "error" && (
        <div style={{ textAlign: "center", padding: "40px", fontSize: "13px", color: "var(--text-tertiary)" }}>
          <p style={{ marginBottom: "12px" }}>Could not load materials. Try refreshing.</p>
          <button
            onClick={() => fetchMaterials(true)}
            style={{
              background: "transparent",
              color: "var(--text-primary)",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              padding: "0 12px",
              height: "32px",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <RefreshCw size={14} /> Refresh
            </div>
          </button>
        </div>
      )}

      {loading && !error && (
        <div>
          {[1, 2].map((i) => (
            <div key={i} style={{ marginBottom: "24px" }}>
              <div style={{ height: "24px", width: "200px", background: "var(--bg-elevated)", borderRadius: "4px", marginBottom: "16px", animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" }} />
              {[1, 2, 3].map((j) => (
                <div key={j} style={{ height: "64px", background: "var(--bg-elevated)", borderRadius: "6px", marginBottom: "8px", animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" }} />
              ))}
            </div>
          ))}
        </div>
      )}

      {!loading && !error && courses.length === 0 && (
        <div style={{ textAlign: "center", padding: "40px 0" }}>
          <p style={{ fontSize: "13px", color: "var(--text-tertiary)", marginBottom: "16px" }}>
            No synced courses found.<br />
            Sync your Google Classroom courses first in Settings.
          </p>
          <Link
            href="/settings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              color: "var(--text-primary)",
              textDecoration: "none",
              fontSize: "13px",
              border: "1px solid var(--border)",
              padding: "8px 16px",
              borderRadius: "6px",
            }}
          >
            Go to Settings <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {!loading && !error && courses.length > 0 && (
        <div>
          {courses.map((course) => (
            <CourseSection 
              key={course.courseId} 
              course={course} 
              isOpen={!!openSections[course.courseId]}
              onToggle={() => toggleSection(course.courseId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
