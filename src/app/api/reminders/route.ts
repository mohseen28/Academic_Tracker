import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/reminders
export async function GET() {
  const user = await prisma.user.findFirst();
  if (!user) return NextResponse.json([]);

  const reminders = await prisma.reminder.findMany({
    where: { userId: user.id },
    orderBy: { dueDate: "asc" },
  });

  return NextResponse.json(reminders);
}

// POST /api/reminders
export async function POST(request: Request) {
  const body = await request.json();
  let user = await prisma.user.findFirst();

  if (!user) {
    user = await prisma.user.create({
      data: { name: "Student", email: "student@iiitd.ac.in" },
    });
  }

  const reminder = await prisma.reminder.create({
    data: {
      userId: user.id,
      title: body.title,
      description: body.description || null,
      dueDate: new Date(body.dueDate),
      priority: body.priority || "MEDIUM",
      type: body.type || "GENERAL",
      isCompleted: false,
    },
  });

  return NextResponse.json(reminder, { status: 201 });
}
