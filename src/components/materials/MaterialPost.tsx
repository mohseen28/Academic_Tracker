import { FileText, Monitor, ExternalLink, ClipboardList, File, ArrowUpRight } from "lucide-react";

export interface MaterialAttachment {
  type: "pdf" | "link" | "slides" | "video" | "form" | "other";
  title: string;
  url: string;
  driveFileId?: string;
  thumbnailUrl?: string;
}

export interface MaterialPostData {
  id: string;
  title: string;
  topicId: string | null;
  topicName: string;
  postedAt: string;
  updatedAt: string;
  attachments: MaterialAttachment[];
}

interface MaterialPostProps {
  post: MaterialPostData;
  courseId?: string;
}

export default function MaterialPost({ post, courseId }: MaterialPostProps) {
  const getIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return <FileText size={14} color="#f87171" />;
      case "slides":
        return <Monitor size={14} color="#facc15" />;
      case "link":
        return <ExternalLink size={14} color="#60a5fa" />;
      case "form":
        return <ClipboardList size={14} color="#4ade80" />;
      default:
        return <File size={14} color="#6b6b6b" />;
    }
  };

  const formattedDate = new Date(post.postedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <div
      style={{
        background: "var(--bg-surface)",
        border: "1px solid var(--border)",
        borderRadius: "6px",
        padding: "14px 16px",
        marginBottom: "8px",
      }}
    >
      <div style={{ fontSize: "14px", fontWeight: 500, color: "var(--text-primary)", marginBottom: "4px" }}>
        {post.title}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-secondary)" }}>
        <span>Posted {formattedDate}</span>
        <span>{post.attachments.length} attachment{post.attachments.length !== 1 ? "s" : ""}</span>
      </div>

      {post.attachments.length > 0 && (
        <div style={{ borderTop: "1px solid var(--border)", margin: "10px 0" }} />
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
        {post.attachments.map((attachment, idx) => (
          <div
            key={idx}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              height: "36px",
              borderRadius: "6px",
              padding: "0 8px",
              margin: "0 -8px",
              transition: "background 0.15s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--bg-elevated)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent";
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
              {getIcon(attachment.type)}
              <span
                style={{
                  fontSize: "13px",
                  color: "var(--text-primary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {attachment.title}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexShrink: 0,
                marginLeft: "12px",
              }}
            >
              {attachment.type === "pdf" && attachment.driveFileId && courseId && (
                <a
                  href={`/materials/${courseId}/${attachment.driveFileId}?title=${encodeURIComponent(attachment.title)}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    textDecoration: "none",
                    color: "var(--text-secondary)",
                    fontSize: "12px",
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    padding: "2px 8px",
                    borderRadius: "4px",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--bg-elevated)";
                    e.currentTarget.style.color = "var(--text-primary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "var(--bg-surface)";
                    e.currentTarget.style.color = "var(--text-secondary)";
                  }}
                >
                  <FileText size={12} />
                  Annotate
                </a>
              )}
              <a
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  textDecoration: "none",
                  color: "var(--text-secondary)",
                  fontSize: "12px",
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  padding: "2px 8px",
                  borderRadius: "4px",
                  transition: "all 0.15s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--bg-elevated)";
                  e.currentTarget.style.color = "var(--text-primary)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--bg-surface)";
                  e.currentTarget.style.color = "var(--text-secondary)";
                }}
              >
                <ArrowUpRight size={12} />
                Open
              </a>
            </div>
          </div>

        ))}
      </div>
    </div>
  );
}
