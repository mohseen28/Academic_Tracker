import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PUT /api/weekly-goals/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const goal = await prisma.weeklyGoal.update({
    where: { id },
    data: {
      title: body.title,
      targetCount: body.targetCount,
      currentCount: body.currentCount,
      minRating: body.minRating,
      isCompleted: body.isCompleted,
    },
  });

  return NextResponse.json(goal);
}

// DELETE /api/weekly-goals/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.weeklyGoal.delete({ where: { id } });
  return NextResponse.json({ message: "Goal deleted" });
}
