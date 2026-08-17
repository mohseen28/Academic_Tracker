import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserInfo, getUserRating, getUserStatus, clearCache } from "@/lib/codeforces";

// GET /api/codeforces?handle=xxx
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  let handle = searchParams.get("handle");

  // If no handle provided, get from user settings
  if (!handle) {
    const user = await prisma.user.findFirst();
    handle = user?.cfHandle || null;
  }

  if (!handle) {
    return NextResponse.json({ error: "No Codeforces handle configured" }, { status: 400 });
  }

  try {
    const [userInfo, ratingHistory, submissions] = await Promise.all([
      getUserInfo(handle),
      getUserRating(handle),
      getUserStatus(handle),
    ]);

    return NextResponse.json({
      userInfo,
      ratingHistory,
      submissions,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch Codeforces data" },
      { status: 500 }
    );
  }
}

// DELETE /api/codeforces - clear cache
export async function DELETE() {
  await clearCache();
  return NextResponse.json({ message: "Cache cleared" });
}
