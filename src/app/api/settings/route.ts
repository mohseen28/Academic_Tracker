import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/settings
export async function GET() {
  let user = await prisma.user.findFirst();
  if (!user) {
    user = await prisma.user.create({
      data: { name: "Student", email: "student@iiitd.ac.in" },
    });
  }
  return NextResponse.json(user);
}

// PUT /api/settings
export async function PUT(request: Request) {
  const body = await request.json();
  let user = await prisma.user.findFirst();

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: body.name || "Student",
        email: body.email || "student@iiitd.ac.in",
        cfHandle: body.cfHandle || null,
      },
    });
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: body.name,
        email: body.email,
        cfHandle: body.cfHandle,
      },
    });
  }

  return NextResponse.json(user);
}
