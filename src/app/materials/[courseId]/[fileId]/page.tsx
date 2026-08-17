"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import AnnotationSidebar from "@/components/materials/AnnotationSidebar";
import AnnotationToolbar from "@/components/materials/AnnotationToolbar";
import PDFViewer from "@/components/materials/PDFViewer";
import { Annotation } from "@/components/materials/types";

// Setup pdfjs worker
import { pdfjs } from "react-pdf";
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const AUTOSAVE_INTERVAL = 30_000; // 30 seconds

export default function MaterialViewerPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const courseId = params.courseId as string;
  const fileId = params.fileId as string;
  const title = searchParams.get("title") || "Document";

  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [currentTool, setCurrentTool] = useState<"highlight" | "note">("highlight");
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [jumpToPage, setJumpToPage] = useState<number | undefined>();
  
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Load initial annotations
  useEffect(() => {
    const loadAnnotations = async () => {
      try {
        const res = await fetch(`/api/materials/annotations/${fileId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.annotations) {
            setAnnotations(data.annotations);
            setLastSaved(new Date());
            setSaveStatus("saved");
          }
        }
      } catch (err) {
        console.error("Failed to load annotations:", err);
      }
    };
    loadAnnotations();
  }, [fileId]);

  const saveAnnotations = useCallback(async (annsToSave: Annotation[]) => {
    setSaveStatus("saving");
    try {
      const res = await fetch(`/api/materials/annotations/${fileId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          annotations: annsToSave,
          courseId,
          title,
        }),
      });

      if (res.ok) {
        setSaveStatus("saved");
        setLastSaved(new Date());
        setIsDirty(false);
      } else {
        setSaveStatus("error");
      }
    } catch (err) {
      console.error("Failed to save annotations:", err);
      setSaveStatus("error");
    }
  }, [fileId, courseId, title]);

  // Auto-save effect
  useEffect(() => {
    if (!isDirty) return;

    const timer = setTimeout(() => {
      saveAnnotations(annotations);
    }, AUTOSAVE_INTERVAL);

    return () => clearTimeout(timer);
  }, [annotations, isDirty, saveAnnotations]);

  // Handle page unload save
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        saveAnnotations(annotations);
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, annotations, saveAnnotations]);

  const handleAddAnnotation = (ann: Annotation) => {
    setAnnotations((prev) => [...prev, ann]);
    setIsDirty(true);
    setSaveStatus("error"); // indicates unsaved changes until saved
  };

  const handleUpdateAnnotation = (id: string, updates: Partial<Annotation>) => {
    setAnnotations((prev) => prev.map((a) => a.id === id ? { ...a, ...updates } as Annotation : a));
    setIsDirty(true);
    setSaveStatus("error");
  };

  const handleDeleteAnnotation = (id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    setIsDirty(true);
    setSaveStatus("error");
  };

  const pdfUrl = `/api/materials/file/${fileId}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "var(--bg-default)", overflow: "hidden" }}>
      {/* Header */}
      <header style={{
        height: "56px",
        borderBottom: "1px solid var(--border)",
        background: "var(--bg-surface)",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        gap: "16px"
      }}>
        <button
          onClick={() => router.back()}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            background: "transparent",
            border: "none",
            color: "var(--text-secondary)",
            cursor: "pointer",
            fontSize: "13px",
            padding: "4px 8px",
            borderRadius: "4px",
            transition: "all 0.15s"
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
          <ArrowLeft size={16} /> Back to Materials
        </button>
        <div style={{ width: "1px", height: "24px", background: "var(--border)" }} />
        <div style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>
          {title}
        </div>
      </header>

      {/* Main Content */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Sidebar */}
        <AnnotationSidebar
          annotations={annotations}
          onDelete={handleDeleteAnnotation}
          onClick={(pageNum) => setJumpToPage(pageNum)}
        />

        {/* PDF Area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#e5e7eb" }}>
          <AnnotationToolbar
            currentTool={currentTool}
            onToolChange={setCurrentTool}
            currentPage={currentPage}
            totalPages={totalPages}
            zoom={zoom}
            onZoomChange={setZoom}
            saveStatus={saveStatus}
            lastSaved={lastSaved}
          />
          <div style={{ flex: 1, overflow: "auto", position: "relative" }}>
            <PDFViewer
              url={pdfUrl}
              annotations={annotations}
              onAddAnnotation={handleAddAnnotation}
              onUpdateAnnotation={handleUpdateAnnotation}
              onDeleteAnnotation={handleDeleteAnnotation}
              currentTool={currentTool}
              zoom={zoom}
              onPageChange={(page, total) => {
                setCurrentPage(page);
                setTotalPages(total);
              }}
              jumpToPage={jumpToPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
