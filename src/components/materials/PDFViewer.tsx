"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  PdfLoader,
  PdfHighlighter,
  Highlight,
  Popup,
  AreaHighlight,
} from "react-pdf-highlighter";
import type { IHighlight, NewHighlight } from "react-pdf-highlighter";
import { Annotation } from "./types";

interface PDFViewerProps {
  url: string;
  annotations: Annotation[];
  onAddAnnotation: (ann: Annotation) => void;
  onUpdateAnnotation: (id: string, ann: Partial<Annotation>) => void;
  onDeleteAnnotation: (id: string) => void;
  currentTool: "highlight" | "note";
  zoom: number;
  onPageChange: (page: number, total: number) => void;
  jumpToPage?: number;
}

const parseIdFromHash = () =>
  typeof window !== "undefined" ? window.location.hash.slice(1) : "";

const resetHash = () => {
  if (typeof window !== "undefined") {
    window.location.hash = "";
  }
};

export default function PDFViewer({
  url,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  currentTool,
  zoom,
  onPageChange,
  jumpToPage
}: PDFViewerProps) {
  const [highlights, setHighlights] = useState<IHighlight[]>([]);
  const scrollViewerTo = useRef<any>(null);

  useEffect(() => {
    // Map our Annotation model to react-pdf-highlighter's IHighlight model
    const mapped: IHighlight[] = annotations.map((ann) => {
      if (ann.type === "highlight") {
        return {
          id: ann.id,
          position: ann.position,
          content: ann.content,
          comment: {
            text: ann.comment || "",
            emoji: "",
          }
        } as IHighlight;
      }
      return {
        id: ann.id,
        position: {
          boundingRect: {
            x1: ann.position.x,
            y1: ann.position.y,
            x2: ann.position.x + 20,
            y2: ann.position.y + 20,
            width: 800, // mock width
            height: 1000,
          },
          rects: [],
          pageNumber: ann.position.pageNumber,
        },
        content: { text: "" },
        comment: {
          text: ann.content,
          emoji: "📌",
        }
      } as IHighlight;
    });
    setHighlights(mapped);
  }, [annotations]);

  useEffect(() => {
    if (jumpToPage && scrollViewerTo.current) {
      // Find the first highlight on that page, or just jump to page if supported
      const highlightOnPage = highlights.find(h => h.position.pageNumber === jumpToPage);
      if (highlightOnPage) {
        scrollViewerTo.current(highlightOnPage);
      }
    }
  }, [jumpToPage, highlights]);

  const addHighlight = (highlight: NewHighlight) => {
    const id = `ann_${Date.now()}`;
    if (currentTool === "highlight") {
      onAddAnnotation({
        id,
        type: "highlight",
        page: highlight.position.pageNumber,
        position: highlight.position,
        content: highlight.content as { text: string },
        comment: highlight.comment?.text,
        color: "#5b5bd6",
        createdAt: new Date().toISOString()
      });
    } else {
      onAddAnnotation({
        id,
        type: "note",
        page: highlight.position.pageNumber,
        position: {
          x: highlight.position.boundingRect.x1,
          y: highlight.position.boundingRect.y1,
          pageNumber: highlight.position.pageNumber
        },
        content: highlight.comment?.text || "Note",
        createdAt: new Date().toISOString()
      });
    }
  };

  return (
    <div style={{ height: "100%", width: "100%", position: "relative" }}>
      <PdfLoader
        url={url}
        beforeLoad={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: '#6b6b6b', fontSize: '13px' }}>Loading PDF...</div>}
        errorMessage={<div style={{ color: '#d97706', padding: '24px', textAlign: 'center' }}>Could not load this PDF.</div>}
      >
        {(pdfDocument) => (
          <PdfHighlighter
            pdfDocument={pdfDocument}
            enableAreaSelection={(event) => event.altKey}
            onScrollChange={() => {
              resetHash();
            }}
            onSelectionFinished={(
              position,
              content,
              hideTipAndSelection,
              transformSelection
            ) => (
              <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", padding: "12px", borderRadius: "6px", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (e.currentTarget.elements.namedItem("comment") as HTMLInputElement).value;
                    addHighlight({ content, position, comment: { text, emoji: "" } });
                    hideTipAndSelection();
                  }}
                >
                  <input
                    name="comment"
                    placeholder="Add a comment or note..."
                    autoFocus
                    style={{
                      width: "100%",
                      background: "var(--bg-elevated)",
                      border: "1px solid var(--border)",
                      color: "var(--text-primary)",
                      padding: "8px",
                      borderRadius: "4px",
                      marginBottom: "8px",
                      fontSize: "13px"
                    }}
                  />
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                    <button type="button" onClick={hideTipAndSelection} style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", padding: "4px 8px", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>Cancel</button>
                    <button type="submit" style={{ background: "var(--primary)", border: "none", color: "#fff", padding: "4px 8px", borderRadius: "4px", cursor: "pointer", fontSize: "12px" }}>Save</button>
                  </div>
                </form>
              </div>
            )}
            scrollRef={(scrollTo) => {
              scrollViewerTo.current = scrollTo;
            }}
            highlights={highlights}
            highlightTransform={(
              highlight,
              index,
              setTip,
              hideTip,
              viewportToScaled,
              screenshot,
              isScrolledTo
            ) => {
              const isTextHighlight = !highlight.comment?.emoji;
              
              const component = isTextHighlight ? (
                <Highlight
                  isScrolledTo={isScrolledTo}
                  position={highlight.position}
                  comment={highlight.comment}
                />
              ) : (
                <AreaHighlight
                  isScrolledTo={isScrolledTo}
                  highlight={highlight}
                  onChange={(boundingRect) => {
                    // Handle update
                  }}
                />
              );

              return (
                <Popup
                  popupContent={
                    <div style={{ background: "var(--bg-surface)", border: "1px solid var(--border)", padding: "12px", borderRadius: "6px", fontSize: "13px", color: "var(--text-primary)" }}>
                      <div style={{ marginBottom: "8px" }}>{highlight.comment?.text || "No note attached"}</div>
                      <button onClick={() => onDeleteAnnotation(highlight.id)} style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer", fontSize: "12px", padding: 0 }}>Delete</button>
                    </div>
                  }
                  onMouseOver={(popupContent) =>
                    setTip(highlight, (highlight) => popupContent)
                  }
                  onMouseOut={hideTip}
                  key={index}
                >
                  {component}
                </Popup>
              );
            }}
          />
        )}
      </PdfLoader>
    </div>
  );
}
