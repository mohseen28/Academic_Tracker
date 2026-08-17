import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

interface ImportCourse {
  name: string;
  code: string;
  credits: number;
  targetGrade: string;
  section: string;
}

interface ImportRequest {
  courses: ImportCourse[];
  conflictResolution?: Record<string, "merge" | "skip" | "replace">;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ImportRequest;

  let user = await prisma.user.findFirst();
  if (!user) {
    user = await prisma.user.create({
      data: { name: "Student", email: "student@iiitd.ac.in" },
    });
  }

  const results: {
    courseName: string;
    action: string;
  }[] = [];

  const conflicts: { courseName: string; existingId: string }[] = [];

  let imported = 0;
  let skipped = 0;
  const importErrors: string[] = [];

  for (const courseData of body.courses) {
    try {
      // Check for existing course with same name
      const existing = await prisma.course.findFirst({
        where: {
          userId: user.id,
          name: courseData.name,
        },
      });

      const resolution = body.conflictResolution?.[courseData.name];

      if (existing && !resolution) {
        // Return conflict info so the client can ask the user
        conflicts.push({
          courseName: courseData.name,
          existingId: existing.id,
        });
        continue;
      }

      if (existing && resolution === "skip") {
        results.push({
          courseName: courseData.name,
          action: "skipped",
        });
        skipped++;
        continue;
      }

      if (existing && resolution === "replace") {
        // Delete existing course and recreate
        await prisma.course.delete({ where: { id: existing.id } });
      }

      if (existing && resolution === "merge") {
        // Update existing course metadata
        await prisma.course.update({
          where: { id: existing.id },
          data: {
            code: courseData.code || existing.code,
            credits: courseData.credits || existing.credits,
            targetGrade: courseData.targetGrade || existing.targetGrade,
          },
        });
        results.push({
          courseName: courseData.name,
          action: "merged",
        });
        imported++;
        continue;
      }

      // Create new course (fresh or after replace)
      await prisma.course.create({
        data: {
          userId: user.id,
          code: courseData.code || "",
          name: courseData.name,
          credits: courseData.credits || 4,
          instructor: courseData.section ? `Section ${courseData.section}` : null,
          targetGrade: courseData.targetGrade || null,
        },
      });

      results.push({
        courseName: courseData.name,
        action: existing ? "replaced" : "created",
      });
      imported++;
    } catch (err) {
      importErrors.push(
        `Failed to import "${courseData.name}": ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
    }
  }

  // If there are conflicts, return them for the user to resolve
  if (conflicts.length > 0) {
    return NextResponse.json(
      { conflicts, results, imported, skipped, errors: importErrors },
      { status: 409 }
    );
  }

  return NextResponse.json(
    { results, imported, skipped, errors: importErrors },
    { status: 200 }
  );
}
