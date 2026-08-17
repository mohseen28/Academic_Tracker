import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";

async function refreshAccessToken(account: {
  id: string;
  refresh_token: string | null;
  access_token: string | null;
  expires_at: number | null;
}): Promise<string> {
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

function detectType(driveFile?: any, link?: any): "pdf" | "link" | "slides" | "video" | "form" | "other" {
  if (link) return "link";
  if (!driveFile) return "other";
  const title = driveFile.title?.toLowerCase() || "";
  if (title.endsWith(".pdf")) return "pdf";
  if (driveFile.alternateLink?.includes("presentation")) return "slides";
  if (driveFile.alternateLink?.includes("forms")) return "form";
  if (driveFile.alternateLink?.includes("document")) return "link";
  return "other";
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "true";
  const cacheKey = `materials:${session.user.id}`;

  if (!forceRefresh) {
    const cached = await prisma.cFCache.findUnique({
      where: { key: cacheKey },
    });
    if (cached) {
      const ageHours = (Date.now() - cached.updatedAt.getTime()) / (1000 * 60 * 60);
      if (ageHours < 1) {
        return NextResponse.json(JSON.parse(cached.data));
      }
    }
  }

  const account = await prisma.account.findFirst({
    where: { userId: session.user.id, provider: "google" },
  });

  if (!account) {
    return NextResponse.json(
      { error: "No Google account linked" },
      { status: 400 }
    );
  }

  if (!account.scope || !account.scope.includes("classroom.courseworkmaterials.readonly")) {
    return NextResponse.json(
      { error: "Missing classroom permissions. Please re-authenticate." },
      { status: 403 }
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

  try {
    const courses = await prisma.course.findMany({
      where: { userId: session.user.id, isHidden: false },
    });

    const results = [];

    for (const course of courses) {
      if (!course.classroomId) continue;

      let topicsMap = new Map<string, string>();
      let topicsList: string[] = [];
      try {
        const topicsRes = await classroomFetch<any>(
          `https://classroom.googleapis.com/v1/courses/${course.classroomId}/topics`,
          accessToken
        );
        if (topicsRes.topic) {
          for (const t of topicsRes.topic) {
            topicsMap.set(t.topicId, t.name);
            topicsList.push(t.name);
          }
        }
      } catch (err) {
        // May not have topics or permission
      }

      let materialsRes: any = {};
      try {
        materialsRes = await classroomFetch<any>(
          `https://classroom.googleapis.com/v1/courses/${course.classroomId}/courseWorkMaterials?courseWorkMaterialStates=PUBLISHED`,
          accessToken
        );
      } catch (err) {
        // Since we verified the user has the scope, this is just a per-course permission error (e.g. archived)
        continue;
      }

      const rawMaterials = materialsRes.courseWorkMaterial || [];
      const materials = [];

      const extractAttachments = (materialsArray: any[]) => {
        const attachments = [];
        if (materialsArray) {
          for (const mat of materialsArray) {
            const driveFile = mat.driveFile?.driveFile;
            const link = mat.link;

            const type = detectType(driveFile, link);

            let title = "Unknown";
            let url = "";
            let driveFileId = undefined;
            let thumbnailUrl = undefined;

            if (driveFile) {
              title = driveFile.title || "File";
              url = driveFile.alternateLink || "";
              driveFileId = driveFile.id;
              thumbnailUrl = driveFile.thumbnailUrl;
            } else if (link) {
              title = link.title || "Link";
              url = link.url || "";
            }

            if (url) {
              attachments.push({ type, title, url, driveFileId, thumbnailUrl });
            }
          }
        }
        return attachments;
      };

      for (const m of rawMaterials) {
        const attachments = extractAttachments(m.materials);

        let topicName = "General";
        if (m.topicId && topicsMap.has(m.topicId)) {
          topicName = topicsMap.get(m.topicId)!;
        } else {
          // Also add "General" to topicsList if not present
          if (!topicsList.includes("General")) {
            topicsList.push("General");
          }
        }

        if (attachments.length > 0) {
          materials.push({
            id: m.id,
            title: m.title || "Untitled Material",
            topicId: m.topicId || null,
            topicName,
            postedAt: m.creationTime,
            updatedAt: m.updateTime,
            attachments,
          });
        }
      }

      let announcementsRes: any = {};
      try {
        announcementsRes = await classroomFetch<any>(
          `https://classroom.googleapis.com/v1/courses/${course.classroomId}/announcements?announcementStates=PUBLISHED`,
          accessToken
        );
      } catch (err) {
        // Permissions or no announcements available
      }

      const rawAnnouncements = announcementsRes.announcements || [];
      for (const a of rawAnnouncements) {
        const attachments = extractAttachments(a.materials);

        if (attachments.length > 0) {
          if (!topicsList.includes("Stream")) {
            topicsList.push("Stream");
          }
          
          let title = "Stream Announcement";
          if (a.text && a.text.trim().length > 0) {
            title = a.text.length > 50 ? a.text.substring(0, 47) + "..." : a.text;
          }

          materials.push({
            id: a.id,
            title,
            topicId: null,
            topicName: "Stream",
            postedAt: a.creationTime,
            updatedAt: a.updateTime,
            attachments,
          });
        }
      }

      if (materials.length > 0) {
        results.push({
          courseId: course.id,
          classroomId: course.classroomId,
          courseName: course.name,
          materials,
          topics: topicsList,
        });
      }
    }

    await prisma.cFCache.upsert({
      where: { key: cacheKey },
      update: { data: JSON.stringify(results), updatedAt: new Date() },
      create: { key: cacheKey, data: JSON.stringify(results) },
    });

    return NextResponse.json(results);
  } catch (err: any) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch materials" },
      { status: 500 }
    );
  }
}
