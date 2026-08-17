const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  // Check if user already exists
  const existingUser = await prisma.user.findFirst();
  if (existingUser) {
    console.log("Seed data already exists, skipping...");
    return;
  }

  console.log("Seeding database...");

  // Create default user
  const user = await prisma.user.create({
    data: {
      name: "Student",
      email: "student@iiitd.ac.in",
      cfHandle: null,
    },
  });

  // Create sample courses
  const os = await prisma.course.create({
    data: {
      userId: user.id,
      code: "CSE231",
      name: "Operating Systems",
      credits: 4,
      instructor: "Dr. Vivek Kumar",
      targetGrade: "A",
    },
  });

  const dm = await prisma.course.create({
    data: {
      userId: user.id,
      code: "MTH100",
      name: "Discrete Mathematics",
      credits: 4,
      instructor: "Dr. Rajiv Raman",
      targetGrade: "A-",
    },
  });

  const ml = await prisma.course.create({
    data: {
      userId: user.id,
      code: "CSE343",
      name: "Machine Learning",
      credits: 4,
      instructor: "Dr. Jainendra Shukla",
      targetGrade: "A",
    },
  });

  const mvc = await prisma.course.create({
    data: {
      userId: user.id,
      code: "MTH201",
      name: "Multivariable Calculus",
      credits: 4,
      instructor: "Dr. Subhashree Patel",
      targetGrade: "B+",
    },
  });

  // OS components
  await prisma.evaluationComponent.createMany({
    data: [
      { courseId: os.id, category: "Lab", title: "Lab 1: xv6 System Calls", weight: 5, maxMarks: 50, obtainedMarks: 42, isCompleted: true },
      { courseId: os.id, category: "Lab", title: "Lab 2: xv6 Scheduling", weight: 5, maxMarks: 50, obtainedMarks: 38, isCompleted: true },
      { courseId: os.id, category: "Lab", title: "Lab 3: xv6 Virtual Memory", weight: 5, maxMarks: 50 },
      { courseId: os.id, category: "Quiz", title: "Quiz 1", weight: 5, maxMarks: 20, obtainedMarks: 17, isCompleted: true },
      { courseId: os.id, category: "Quiz", title: "Quiz 2", weight: 5, maxMarks: 20, obtainedMarks: 15, isCompleted: true },
      { courseId: os.id, category: "Midsem", title: "Mid-Semester Exam", weight: 25, maxMarks: 100, obtainedMarks: 78, isCompleted: true },
      { courseId: os.id, category: "Endsem", title: "End-Semester Exam", weight: 35, maxMarks: 100 },
      { courseId: os.id, category: "Project", title: "Course Project", weight: 15, maxMarks: 100 },
    ],
  });

  // DM components
  await prisma.evaluationComponent.createMany({
    data: [
      { courseId: dm.id, category: "Quiz", title: "Quiz 1", weight: 4, maxMarks: 20, obtainedMarks: 18, isCompleted: true },
      { courseId: dm.id, category: "Quiz", title: "Quiz 2", weight: 4, maxMarks: 20, obtainedMarks: 16, isCompleted: true },
      { courseId: dm.id, category: "Quiz", title: "Quiz 3", weight: 4, maxMarks: 20, obtainedMarks: 14, isCompleted: true },
      { courseId: dm.id, category: "Quiz", title: "Quiz 4", weight: 4, maxMarks: 20, bestNofM_N: 3, bestNofM_M: 4 },
      { courseId: dm.id, category: "Assignment", title: "HW 1", weight: 5, maxMarks: 30, obtainedMarks: 27, isCompleted: true },
      { courseId: dm.id, category: "Assignment", title: "HW 2", weight: 5, maxMarks: 30, obtainedMarks: 25, isCompleted: true },
      { courseId: dm.id, category: "Midsem", title: "Mid-Semester Exam", weight: 30, maxMarks: 100, obtainedMarks: 82, isCompleted: true },
      { courseId: dm.id, category: "Endsem", title: "End-Semester Exam", weight: 44, maxMarks: 100 },
    ],
  });

  // ML components
  await prisma.evaluationComponent.createMany({
    data: [
      { courseId: ml.id, category: "Assignment", title: "HW 1: Linear Regression", weight: 5, maxMarks: 100, obtainedMarks: 92, isCompleted: true },
      { courseId: ml.id, category: "Assignment", title: "HW 2: Logistic Regression", weight: 5, maxMarks: 100, obtainedMarks: 88, isCompleted: true },
      { courseId: ml.id, category: "Assignment", title: "HW 3: Neural Networks", weight: 5, maxMarks: 100 },
      { courseId: ml.id, category: "Quiz", title: "Quiz 1", weight: 5, maxMarks: 20, obtainedMarks: 18, isCompleted: true },
      { courseId: ml.id, category: "Midsem", title: "Mid-Semester Exam", weight: 25, maxMarks: 100 },
      { courseId: ml.id, category: "Endsem", title: "End-Semester Exam", weight: 35, maxMarks: 100 },
      { courseId: ml.id, category: "Project", title: "Course Project", weight: 20, maxMarks: 100 },
    ],
  });

  // MVC components
  await prisma.evaluationComponent.createMany({
    data: [
      { courseId: mvc.id, category: "Quiz", title: "Quiz 1", weight: 5, maxMarks: 15, obtainedMarks: 12, isCompleted: true },
      { courseId: mvc.id, category: "Quiz", title: "Quiz 2", weight: 5, maxMarks: 15, obtainedMarks: 10, isCompleted: true },
      { courseId: mvc.id, category: "Assignment", title: "Tutorial Sheet 1", weight: 5, maxMarks: 30, obtainedMarks: 24, isCompleted: true },
      { courseId: mvc.id, category: "Midsem", title: "Mid-Semester Exam", weight: 30, maxMarks: 100, obtainedMarks: 71, isCompleted: true },
      { courseId: mvc.id, category: "Endsem", title: "End-Semester Exam", weight: 45, maxMarks: 100 },
      { courseId: mvc.id, category: "Attendance", title: "Attendance & Participation", weight: 10, maxMarks: 100 },
    ],
  });

  // Create sample reminders
  const today = new Date();
  await prisma.reminder.createMany({
    data: [
      {
        userId: user.id,
        title: "OS Lab 3: xv6 Virtual Memory",
        description: "Implement page table modifications in xv6",
        dueDate: new Date(today.getTime() + 2 * 86400000),
        priority: "HIGH",
        type: "ACADEMIC",
      },
      {
        userId: user.id,
        title: "ML HW 3: Neural Networks",
        description: "Complete backpropagation implementation",
        dueDate: new Date(today.getTime() + 5 * 86400000),
        priority: "HIGH",
        type: "ACADEMIC",
      },
      {
        userId: user.id,
        title: "DM Quiz 4",
        description: "Topics: Graph Theory, Combinatorics",
        dueDate: new Date(today.getTime() + 7 * 86400000),
        priority: "MEDIUM",
        type: "ACADEMIC",
      },
      {
        userId: user.id,
        title: "Codeforces Round #950 (Div. 2)",
        description: "Competitive programming contest",
        dueDate: new Date(today.getTime() + 3 * 86400000),
        priority: "MEDIUM",
        type: "CODEFORCES",
      },
      {
        userId: user.id,
        title: "Practice DP problems",
        description: "Solve at least 5 DP problems rated 1400+",
        dueDate: new Date(today.getTime() + 4 * 86400000),
        priority: "LOW",
        type: "CODEFORCES",
      },
    ],
  });

  console.log("Database seeded successfully!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
