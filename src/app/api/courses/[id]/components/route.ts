import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/courses/[id]/components
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const components = await prisma.evaluationComponent.findMany({
    where: { courseId: id },
    orderBy: { category: "asc" },
  });

  return NextResponse.json(components);
}

// POST /api/courses/[id]/components
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const component = await prisma.evaluationComponent.create({
    data: {
      courseId: id,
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

  return NextResponse.json(component, { status: 201 });
}
