import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// GET /api/courses
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) return NextResponse.json([]);

  const { searchParams } = new URL(request.url);
  const showHidden = searchParams.get("showHidden") === "true";
  const hiddenOnly = searchParams.get("hiddenOnly") === "true";

  const courses = await prisma.course.findMany({
    where: {
      userId: user.id,
      ...(hiddenOnly ? { isHidden: true } : showHidden ? {} : { isHidden: false }),
    },
    include: { components: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(courses);
}

// POST /api/courses
export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const body = await request.json();
  const course = await prisma.course.create({
    data: {
      userId: user.id,
      code: body.code,
      name: body.name,
      credits: body.credits || 4,
      instructor: body.instructor || null,
      targetGrade: body.targetGrade || null,
    },
    include: { components: true },
  });

  return NextResponse.json(course, { status: 201 });
}