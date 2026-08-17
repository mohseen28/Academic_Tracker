"use client";

import { FileText, StickyNote, ZoomIn, ZoomOut, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

interface AnnotationToolbarProps {
  currentTool: "highlight" | "note";
  onToolChange: (tool: "highlight" | "note") => void;
  currentPage: number;
  totalPages: number;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  saveStatus: "saving" | "saved" | "error" | "idle";
  lastSaved: Date | null;
}

export default function AnnotationToolbar({
  currentTool,
  onToolChange,
  currentPage,
  totalPages,
  zoom,
  onZoomChange,
  saveStatus,
  lastSaved
}: AnnotationToolbarProps) {
  const getSaveStatusDisplay = () => {
    switch (saveStatus) {
      case "saving":
        return (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-tertiary)", fontSize: "12px" }}>
            <Loader2 size={12} className="animate-spin" /> Saving...
          </div>
        );
      case "error":
        return (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#d97706", fontSize: "12px" }}>
            <AlertCircle size={12} /> Unsaved changes
          </div>
        );
      case "saved":
        if (!lastSaved) return null;
        
        const now = new Date();
        const diffMs = now.getTime() - lastSaved.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        
        let timeStr = "just now";
        if (diffMins > 0) timeStr = `${diffMins}m ago`;
        
        return (
          <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#16a34a", fontSize: "12px" }}>
            <CheckCircle2 size={12} /> Saved {timeStr}
          </div>
        );
      default:
        return null;
    }
  };

  const ToolButton = ({ tool, icon: Icon, label }: { tool: "highlight" | "note", icon: any, label: string }) => {
    const isActive = currentTool === tool;
    return (
      <button
        onClick={() => onToolChange(tool)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "6px",
          border: isActive ? "1px solid var(--border-strong)" : "1px solid transparent",
          background: isActive ? "var(--bg-elevated)" : "transparent",
          color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
          cursor: "pointer",
          fontSize: "13px",
          fontWeight: isActive ? 500 : 400,
          transition: "all 0.15s"
        }}
      >
        <Icon size={14} color={isActive && tool === "highlight" ? "#5b5bd6" : isActive && tool === "note" ? "#eab308" : undefined} />
        {label}
      </button>
    );
  };

  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "8px 16px",
      borderBottom: "1px solid var(--border)",
      background: "var(--bg-surface)",
      height: "56px"
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <ToolButton tool="highlight" icon={FileText} label="Highlight" />
        <ToolButton tool="note" icon={StickyNote} label="Note" />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
        <div style={{ fontSize: "13px", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "12px" }}>
          <button 
            onClick={() => onZoomChange(Math.max(0.5, zoom - 0.25))}
            style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: "4px" }}
          >
            <ZoomOut size={14} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button 
            onClick={() => onZoomChange(Math.min(3, zoom + 0.25))}
            style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: "4px" }}
          >
            <ZoomIn size={14} />
          </button>
        </div>
        
        <div style={{ width: "1px", height: "24px", background: "var(--border)" }} />
        
        <div style={{ fontSize: "13px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>
          Page {currentPage} / {totalPages}
        </div>

        <div style={{ width: "1px", height: "24px", background: "var(--border)" }} />

        <div style={{ minWidth: "120px", display: "flex", justifyContent: "flex-end" }}>
          {getSaveStatusDisplay()}
        </div>
      </div>
    </div>
  );
}
