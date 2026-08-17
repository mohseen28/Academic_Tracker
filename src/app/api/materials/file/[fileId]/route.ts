import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { refreshAccessToken } from "@/lib/drive";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const account = await prisma.account.findFirst({
    where: { userId: session.user.id, provider: "google" },
  });

  if (!account) {
    return new NextResponse("No Google account linked", { status: 400 });
  }

  let accessToken: string;
  try {
    accessToken = await refreshAccessToken(account);
  } catch (err) {
    return new NextResponse("Failed to refresh token", { status: 401 });
  }

  const driveUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  
  const driveRes = await fetch(driveUrl, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!driveRes.ok) {
    return new NextResponse(`Failed to fetch file from Drive: ${driveRes.statusText}`, { status: driveRes.status });
  }

  // Proxy the response stream directly back to the client
  // adding appropriate headers for PDF
  const headers = new Headers(driveRes.headers);
  headers.set("Content-Type", "application/pdf");
  headers.set("Content-Disposition", "inline");

  return new NextResponse(driveRes.body, {
    status: driveRes.status,
    headers,
  });
}
