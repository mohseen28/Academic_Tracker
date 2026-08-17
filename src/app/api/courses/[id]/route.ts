import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/courses/[id]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const course = await prisma.course.findUnique({
    where: { id },
    include: { components: { orderBy: { category: "asc" } } },
  });

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json(course);
}

// PUT /api/courses/[id]
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const course = await prisma.course.update({
    where: { id },
    data: {
      code: body.code,
      name: body.name,
      credits: body.credits,
      instructor: body.instructor,
      targetGrade: body.targetGrade,
    },
    include: { components: true },
  });

  return NextResponse.json(course);
}

// PATCH /api/courses/[id] — toggle isHidden
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const course = await prisma.course.update({
    where: { id },
    data: { isHidden: body.isHidden },
  });

  return NextResponse.json(course);
}

// DELETE /api/courses/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.course.delete({ where: { id } });
  return NextResponse.json({ message: "Course deleted" });
}
