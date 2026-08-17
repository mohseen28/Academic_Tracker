import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PUT /api/components/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const component = await prisma.evaluationComponent.update({
    where: { id },
    data: {
      category: body.category,
      title: body.title,
      weight: body.weight,
      maxMarks: body.maxMarks,
      obtainedMarks: body.obtainedMarks ?? null,
      bestNofM_N: body.bestNofM_N ?? null,
      bestNofM_M: body.bestNofM_M ?? null,
      dueDate: body.dueDate ? new Date(body.dueDate) : null,
      isCompleted: body.isCompleted ?? false,
    },
  });

  return NextResponse.json(component);
}

// DELETE /api/components/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.evaluationComponent.delete({ where: { id } });
  return NextResponse.json({ message: "Component deleted" });
}
