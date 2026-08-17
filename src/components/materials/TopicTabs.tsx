"use client";

interface TopicTabsProps {
  topics: string[];
  activeTopic: string;
  onSelect: (topic: string) => void;
}

export default function TopicTabs({ topics, activeTopic, onSelect }: TopicTabsProps) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" }}>
      {topics.map((topic) => {
        const isActive = activeTopic === topic;
        return (
          <button
            key={topic}
            onClick={() => onSelect(topic)}
            style={{
              background: isActive ? "var(--accent-subtle)" : "transparent",
              color: isActive ? "var(--accent-hover)" : "var(--text-secondary)",
              border: `1px solid ${isActive ? "#2a2a5e" : "var(--border)"}`,
              fontSize: "12px",
              padding: "4px 10px",
              borderRadius: "4px",
              cursor: "pointer",
              transition: "all 0.1s",
            }}
          >
            {topic}
          </button>
        );
      })}
    </div>
  );
}
