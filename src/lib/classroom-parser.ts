import JSZip from "jszip";

export interface ParsedCourse {
  name: string;
  section: string;
  code: string; // blank — user fills in (e.g. "CSE343")
  credits: number; // default 4
  targetGrade: string; // default ""
  courseState: string; // "ACTIVE" | "ARCHIVED"
  calendarUrl?: string;
  driveFolderUrl?: string;
  selected: boolean; // UI checkbox state
}

export interface ParseResult {
  courses: ParsedCourse[];
  warnings: string[];
  errors: string[];
}

/**
 * Validate that a parsed JSON object has the required Class_data.json shape.
 */
function isValidClassData(
  obj: unknown
): obj is {
  name: string;
  version: number;
  courseState: string;
  section?: string;
  calendarUrl?: string;
  courseFolder?: { openUrl?: string };
} {
  if (typeof obj !== "object" || obj === null) return false;
  const o = obj as Record<string, unknown>;
  return (
    typeof o.name === "string" &&
    typeof o.version === "number" &&
    typeof o.courseState === "string"
  );
}

/**
 * Main parser: takes a ZIP file (as ArrayBuffer) and returns parsed courses.
 * Expects the Google Takeout Classroom export format:
 *   Takeout/Classroom/<CourseName>/Class_data.json
 */
export async function parseClassroomExport(
  zipBuffer: ArrayBuffer
): Promise<ParseResult> {
  const warnings: string[] = [];
  const errors: string[] = [];
  const courses: ParsedCourse[] = [];

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipBuffer);
  } catch {
    return {
      courses: [],
      warnings: [],
      errors: [
        "Failed to open ZIP file. Make sure you uploaded a valid .zip file.",
      ],
    };
  }

  // Find all Class_data.json / "Class data.json" files anywhere in the ZIP
  // Google Takeout may use either a space or underscore in the filename
  const classDataFiles: { path: string; file: JSZip.JSZipObject }[] = [];
  zip.forEach((relativePath, file) => {
    if (!file.dir) {
      const lower = relativePath.toLowerCase();
      if (
        lower.endsWith("class_data.json") ||
        lower.endsWith("class data.json")
      ) {
        classDataFiles.push({ path: relativePath, file });
      }
    }
  });

  if (classDataFiles.length === 0) {
    return {
      courses: [],
      warnings: [],
      errors: [
        'No Classroom data found. Make sure you selected Google Classroom in Takeout and downloaded the correct ZIP. Expected to find "Class_data.json" or "Class data.json" files inside the archive.',
      ],
    };
  }

  for (const { path, file } of classDataFiles) {
    try {
      const jsonStr = await file.async("string");
      let parsed: unknown;

      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        warnings.push(
          `Skipped "${path}": file contains invalid JSON.`
        );
        continue;
      }

      if (!isValidClassData(parsed)) {
        warnings.push(
          `Skipped "${path}": missing required fields (name, version, or courseState).`
        );
        continue;
      }

      const course: ParsedCourse = {
        name: parsed.name,
        section: parsed.section || "",
        code: "", // user fills this in during review
        credits: 4,
        targetGrade: "",
        courseState: parsed.courseState || "ACTIVE",
        calendarUrl: parsed.calendarUrl || undefined,
        driveFolderUrl: parsed.courseFolder?.openUrl || undefined,
        selected: parsed.courseState === "ACTIVE", // active courses selected by default
      };

      courses.push(course);
    } catch {
      warnings.push(`Could not read file: ${path}`);
    }
  }

  if (courses.length === 0) {
    errors.push(
      "No valid courses could be extracted from the ZIP. The Class_data.json files may be malformed."
    );
  }

  return { courses, warnings, errors };
}
