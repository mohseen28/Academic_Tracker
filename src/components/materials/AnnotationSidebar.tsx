"use client";

import { Trash2, FileText, StickyNote } from "lucide-react";
import { Annotation } from "./types";

interface AnnotationSidebarProps {
  annotations: Annotation[];
  onDelete: (id: string) => void;
  onClick: (pageNumber: number) => void;
}

export default function AnnotationSidebar({
  annotations,
  onDelete,
  onClick
}: AnnotationSidebarProps) {
  // Sort annotations by page number
  const sorted = [...annotations].sort((a, b) => a.page - b.page);

  return (
    <div style={{
      width: "280px",
      borderRight: "1px solid var(--border)",
      background: "var(--bg-surface)",
      display: "flex",
      flexDirection: "column",
      height: "100%",
    }}>
      <div style={{
        padding: "16px",
        borderBottom: "1px solid var(--border)",
        fontWeight: 600,
        fontSize: "14px",
        color: "var(--text-primary)"
      }}>
        ANNOTATIONS ({annotations.length})
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "12px" }}>
        {sorted.length === 0 ? (
          <div style={{ fontSize: "13px", color: "var(--text-tertiary)", textAlign: "center", marginTop: "24px" }}>
            No annotations yet.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {sorted.map((ann) => (
              <div
                key={ann.id}
                onClick={() => onClick(ann.page)}
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  borderRadius: "6px",
                  padding: "12px",
                  cursor: "pointer",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = "var(--border-strong)"}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border)"}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "var(--text-secondary)" }}>
                    {ann.type === "highlight" ? <FileText size={12} /> : <StickyNote size={12} />}
                    Page {ann.page}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(ann.id);
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--text-tertiary)",
                      cursor: "pointer",
                      padding: "4px",
                      borderRadius: "4px",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--bg-surface)";
                      e.currentTarget.style.color = "#f87171";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "var(--text-tertiary)";
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>

                {ann.type === "highlight" && (
                  <>
                    <div style={{
                      fontSize: "13px",
                      color: "var(--text-primary)",
                      fontStyle: "italic",
                      marginBottom: "6px",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden"
                    }}>
                      "{ann.content.text}"
                    </div>
                    {ann.comment ? (
                      <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                        {ann.comment}
                      </div>
                    ) : (
                      <div style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                        No note
                      </div>
                    )}
                  </>
                )}

                {ann.type === "note" && (
                  <div style={{
                    fontSize: "13px",
                    color: "var(--text-primary)",
                  }}>
                    {ann.content}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
