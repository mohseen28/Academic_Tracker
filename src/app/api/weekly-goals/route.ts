import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/weekly-goals
export async function GET() {
  const user = await prisma.user.findFirst();
  if (!user) return NextResponse.json([]);

  const goals = await prisma.weeklyGoal.findMany({
    where: { userId: user.id },
    orderBy: { weekStart: "desc" },
  });

  return NextResponse.json(goals);
}

// POST /api/weekly-goals
export async function POST(request: Request) {
  const body = await request.json();
  let user = await prisma.user.findFirst();

  if (!user) {
    user = await prisma.user.create({
      data: { name: "Student", email: "student@iiitd.ac.in" },
    });
  }

  const goal = await prisma.weeklyGoal.create({
    data: {
      userId: user.id,
      title: body.title,
      targetCount: body.targetCount,
      currentCount: body.currentCount || 0,
      minRating: body.minRating || null,
      weekStart: new Date(body.weekStart),
      weekEnd: new Date(body.weekEnd),
    },
  });

  return NextResponse.json(goal, { status: 201 });
}
