import { NextResponse } from "next/server";
import { getContestList } from "@/lib/codeforces";

export async function GET() {
  try {
    const contests = await getContestList();
    // Filter to upcoming and recent contests
    const now = Math.floor(Date.now() / 1000);
    const upcoming = contests
      .filter((c) => c.phase === "BEFORE" || (c.startTimeSeconds && c.startTimeSeconds > now - 86400 * 7))
      .sort((a, b) => (a.startTimeSeconds || 0) - (b.startTimeSeconds || 0))
      .slice(0, 20);
    
    return NextResponse.json(upcoming);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch contests" },
      { status: 500 }
    );
  }
}
