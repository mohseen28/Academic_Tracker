"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import MaterialPost, { MaterialPostData } from "./MaterialPost";
import TopicTabs from "./TopicTabs";

interface CourseMaterials {
  courseId: string;
  classroomId: string;
  courseName: string;
  materials: MaterialPostData[];
  topics: string[];
}

interface CourseSectionProps {
  course: CourseMaterials;
  isOpen: boolean;
  onToggle: () => void;
}

export default function CourseSection({ course, isOpen, onToggle }: CourseSectionProps) {
  // Set default active topic to the first available topic, or "General" if none
  const [activeTopic, setActiveTopic] = useState<string>(
    course.topics.length > 0 ? course.topics[0] : "General"
  );

  const filteredMaterials = course.materials.filter(
    (material) => material.topicName === activeTopic
  );

  return (
    <div style={{ marginBottom: "24px" }}>
      <button
        onClick={onToggle}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "transparent",
          border: "none",
          padding: "8px 0",
          cursor: "pointer",
          borderBottom: "1px solid var(--border)",
          marginBottom: isOpen ? "16px" : "0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {isOpen ? <ChevronDown size={16} color="var(--text-secondary)" /> : <ChevronRight size={16} color="var(--text-secondary)" />}
          <span style={{ fontSize: "15px", fontWeight: 600, color: "var(--text-primary)" }}>
            {course.courseName}
          </span>
        </div>
        <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {course.materials.length} material{course.materials.length !== 1 ? "s" : ""}
        </span>
      </button>

      {isOpen && (
        <div>
          {course.materials.length > 0 ? (
            <>
              {course.topics.length > 0 && (
                <TopicTabs
                  topics={course.topics}
                  activeTopic={activeTopic}
                  onSelect={setActiveTopic}
                />
              )}
              
              {filteredMaterials.length > 0 ? (
                <div>
                  {filteredMaterials.map((material) => (
                    <MaterialPost key={material.id} post={material} courseId={course.courseId} />
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: "13px", color: "var(--text-tertiary)", padding: "24px", textAlign: "center" }}>
                  No materials found for this topic.
                </div>
              )}
            </>
          ) : (
            <div style={{ fontSize: "13px", color: "var(--text-tertiary)", padding: "24px", textAlign: "center" }}>
              No materials posted yet for this course.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
