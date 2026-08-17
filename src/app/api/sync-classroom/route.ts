import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

// ---------- helpers ----------

interface ClassroomCourse {
  id: string;
  name: string;
  section?: string;
  courseState?: string;
}

interface ClassroomDueDate {
  year: number;
  month: number;
  day: number;
}

interface ClassroomDueTime {
  hours?: number;
  minutes?: number;
}

interface ClassroomCourseWork {
  id: string;
  title: string;
  workType?: string;
  maxPoints?: number;
  dueDate?: ClassroomDueDate;
  dueTime?: ClassroomDueTime;
}

interface ClassroomSubmission {
  courseWorkId: string;
  assignedGrade?: number;
}

function mapCategory(workType: string | undefined, title: string): string {
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("lab")) return "Lab";
  if (lowerTitle.includes("project")) return "Project";

  switch (workType) {
    case "SHORT_ANSWER_QUESTION":
    case "MULTIPLE_CHOICE_QUESTION":
      return "Quiz";
    case "ASSIGNMENT":
    default:
      return "Assignment";
  }
}

function buildDueDate(
  dueDate?: ClassroomDueDate,
  dueTime?: ClassroomDueTime
): Date | null {
  if (!dueDate) return null;
  return new Date(
    dueDate.year,
    dueDate.month - 1,
    dueDate.day,
    dueTime?.hours ?? 23,
    dueTime?.minutes ?? 59
  );
}

async function refreshAccessToken(account: {
  id: string;
  refresh_token: string | null;
  access_token: string | null;
  expires_at: number | null;
}): Promise<string> {
  // Check if current token is still valid
  if (
    account.access_token &&
    account.expires_at &&
    account.expires_at > Math.floor(Date.now() / 1000)
  ) {
    return account.access_token;
  }

  if (!account.refresh_token) {
    throw new Error("No refresh token available — please re-connect Google.");
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: "refresh_token",
      refresh_token: account.refresh_token,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      `Token refresh failed: ${data.error_description || data.error}`
    );
  }

  // Update token in DB
  await prisma.account.update({
    where: { id: account.id },
    data: {
      access_token: data.access_token,
      expires_at: Math.floor(Date.now() / 1000) + data.expires_in,
    },
  });

  return data.access_token as string;
}

async function classroomFetch<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Classroom API error (${res.status}): ${err}`);
  }
  return res.json() as Promise<T>;
}

// ---------- route ----------

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Look up the Google account
  const account = await prisma.account.findFirst({
    where: { userId: session.user.id, provider: "google" },
  });

  if (!account) {
    return NextResponse.json(
      { error: "No Google account linked" },
      { status: 400 }
    );
  }

  let accessToken: string;
  try {
    accessToken = await refreshAccessToken(account);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to refresh token",
      },
      { status: 401 }
    );
  }

  let coursesImported = 0;
  let assignmentsSynced = 0;
  let gradesUpdated = 0;

  try {
    // 1. Fetch active courses
    const coursesRes = await classroomFetch<{ courses?: ClassroomCourse[] }>(
      "https://classroom.googleapis.com/v1/courses?courseStates=ACTIVE",
      accessToken
    );

    const classroomCourses = coursesRes.courses || [];

    for (const gc of classroomCourses) {
      // Upsert the course
      const existingCourse = await prisma.course.findFirst({
        where: { userId: session.user.id, classroomId: gc.id },
      });

      // Skip hidden courses — user explicitly chose to hide them
      if (existingCourse?.isHidden) {
        continue;
      }

      const courseData = {
        userId: session.user.id,
        name: gc.name,
        code: existingCourse?.code || gc.section || "",
        classroomId: gc.id,
      };

      let course;
      if (existingCourse) {
        course = await prisma.course.update({
          where: { id: existingCourse.id },
          data: { name: courseData.name },
        });
      } else {
        course = await prisma.course.create({ data: courseData });
        coursesImported++;
      }

      // 2. Fetch courseWork for this course
      let courseWorkItems: ClassroomCourseWork[] = [];
      try {
        const cwRes = await classroomFetch<{
          courseWork?: ClassroomCourseWork[];
        }>(
          `https://classroom.googleapis.com/v1/courses/${gc.id}/courseWork`,
          accessToken
        );
        courseWorkItems = cwRes.courseWork || [];
      } catch {
        // Some courses might have no courseWork — continue
        continue;
      }

      // 3. Fetch student submissions (all at once for this course)
      let submissions: ClassroomSubmission[] = [];
      try {
        const subRes = await classroomFetch<{
          studentSubmissions?: ClassroomSubmission[];
        }>(
          `https://classroom.googleapis.com/v1/courses/${gc.id}/courseWork/-/studentSubmissions?userId=me`,
          accessToken
        );
        submissions = subRes.studentSubmissions || [];
      } catch {
        // Submissions may not be available
      }

      // Build a map of courseWorkId → grade
      const gradeMap = new Map<string, number | undefined>();
      for (const sub of submissions) {
        if (sub.assignedGrade !== undefined) {
          gradeMap.set(sub.courseWorkId, sub.assignedGrade);
        }
      }

      // 4. Upsert each courseWork as an EvaluationComponent
      for (const cw of courseWorkItems) {
        const dueDate = buildDueDate(cw.dueDate, cw.dueTime);
        const category = mapCategory(cw.workType, cw.title);
        const grade = gradeMap.get(cw.id);

        const existingComp = await prisma.evaluationComponent.findFirst({
          where: { courseId: course.id, title: cw.title },
        });

        const compData = {
          courseId: course.id,
          category,
          title: cw.title,
          weight: 0.0,
          maxMarks: cw.maxPoints ?? 0,
          obtainedMarks: grade ?? null,
          dueDate,
          isCompleted: grade !== undefined,
        };

        if (existingComp) {
          const updateData: Record<string, unknown> = {
            category,
            maxMarks: compData.maxMarks,
            dueDate,
          };
          if (grade !== undefined) {
            updateData.obtainedMarks = grade;
            updateData.isCompleted = true;
            if (existingComp.obtainedMarks !== grade) {
              gradesUpdated++;
            }
          }
          await prisma.evaluationComponent.update({
            where: { id: existingComp.id },
            data: updateData,
          });
        } else {
          await prisma.evaluationComponent.create({ data: compData });
          assignmentsSynced++;
          if (grade !== undefined) gradesUpdated++;
        }

        // 5. Upsert reminder if due date exists
        if (dueDate) {
          const priority = (cw.maxPoints ?? 0) >= 20 ? "HIGH" : "MEDIUM";
          const reminderTitle = `${cw.title} — ${gc.name}`;

          const existingReminder = await prisma.reminder.findFirst({
            where: {
              userId: session.user.id,
              title: reminderTitle,
            },
          });

          const reminderData = {
            userId: session.user.id,
            title: reminderTitle,
            description: `Due: ${category} for ${gc.name}`,
            dueDate,
            priority,
            type: "ACADEMIC",
            isCompleted: grade !== undefined,
          };

          if (existingReminder) {
            await prisma.reminder.update({
              where: { id: existingReminder.id },
              data: reminderData,
            });
          } else {
            await prisma.reminder.create({ data: reminderData });
          }
        }
      }

      // Count courses that already existed as "imported" too on first sync
      if (existingCourse) coursesImported++;
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Sync failed",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    coursesImported,
    assignmentsSynced,
    gradesUpdated,
    lastSynced: new Date().toISOString(),
  });
}
