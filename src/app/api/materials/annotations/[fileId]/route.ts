import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { refreshAccessToken, getOrCreateFolder, uploadJsonToDrive, updateJsonInDrive } from "@/lib/drive";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const materialFile = await prisma.materialFile.findUnique({
    where: {
      userId_driveFileId: {
        userId: session.user.id,
        driveFileId: fileId,
      }
    }
  });

  if (!materialFile || !materialFile.annotationDriveFileId) {
    return NextResponse.json({ annotations: [] });
  }

  const account = await prisma.account.findFirst({
    where: { userId: session.user.id, provider: "google" },
  });

  if (!account) {
    return NextResponse.json({ error: "No Google account linked" }, { status: 400 });
  }

  let accessToken: string;
  try {
    accessToken = await refreshAccessToken(account);
  } catch (err) {
    return NextResponse.json({ error: "Failed to refresh token" }, { status: 401 });
  }

  const driveUrl = `https://www.googleapis.com/drive/v3/files/${materialFile.annotationDriveFileId}?alt=media`;
  
  const driveRes = await fetch(driveUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!driveRes.ok) {
    return NextResponse.json({ error: "Failed to fetch annotations from Drive" }, { status: driveRes.status });
  }

  const data = await driveRes.json();
  return NextResponse.json(data);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { annotations, courseId, title, courseName } = body;

  if (!courseId || !title) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const account = await prisma.account.findFirst({
    where: { userId: session.user.id, provider: "google" },
  });

  if (!account) {
    return NextResponse.json({ error: "No Google account linked" }, { status: 400 });
  }

  let accessToken: string;
  try {
    accessToken = await refreshAccessToken(account);
  } catch (err) {
    return NextResponse.json({ error: "Failed to refresh token" }, { status: 401 });
  }

  const fileContent = {
    version: 1,
    driveFileId: fileId,
    title,
    lastModified: new Date().toISOString(),
    annotations: annotations || []
  };

  let materialFile = await prisma.materialFile.findUnique({
    where: {
      userId_driveFileId: {
        userId: session.user.id,
        driveFileId: fileId,
      }
    }
  });

  if (!materialFile) {
    materialFile = await prisma.materialFile.create({
      data: {
        userId: session.user.id,
        driveFileId: fileId,
        courseId,
        title,
      }
    });
  }

  try {
    if (!materialFile.annotationDriveFileId) {
      // Create folder structure
      const rootFolderId = await getOrCreateFolder(accessToken, "IIITD Tracker");
      const cName = courseName || "Unknown Course";
      const courseFolderId = await getOrCreateFolder(accessToken, cName, rootFolderId);
      
      const fileName = `${title}.annotations.json`;
      const annotationFileId = await uploadJsonToDrive(accessToken, fileName, courseFolderId, fileContent);
      
      await prisma.materialFile.update({
        where: { id: materialFile.id },
        data: {
          annotationDriveFileId: annotationFileId,
          annotationDriveFolderId: courseFolderId,
          lastSyncedAt: new Date()
        }
      });
    } else {
      // Update existing file
      await updateJsonInDrive(accessToken, materialFile.annotationDriveFileId, fileContent);
      
      await prisma.materialFile.update({
        where: { id: materialFile.id },
        data: {
          lastSyncedAt: new Date()
        }
      });
    }

    return NextResponse.json({ success: true, savedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Failed to save annotations:", error);
    return NextResponse.json({ error: "Failed to save annotations" }, { status: 500 });
  }
}
