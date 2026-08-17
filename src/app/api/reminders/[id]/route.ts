import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PUT /api/reminders/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const reminder = await prisma.reminder.update({
    where: { id },
    data: {
      title: body.title,
      description: body.description,
      dueDate: body.dueDate ? new Date(body.dueDate) : undefined,
      priority: body.priority,
      type: body.type,
      isCompleted: body.isCompleted,
    },
  });

  return NextResponse.json(reminder);
}

// DELETE /api/reminders/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.reminder.delete({ where: { id } });
  return NextResponse.json({ message: "Reminder deleted" });
}
