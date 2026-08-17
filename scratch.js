const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const comp = await prisma.evaluationComponent.findFirst();
  console.log("Before:", comp.weight);
  
  const updated = await prisma.evaluationComponent.update({
    where: { id: comp.id },
    data: { weight: 15.5 }
  });
  console.log("After update directly:", updated.weight);
  
  // What about via fetch?
  const res = await fetch(`http://localhost:3000/api/components/${comp.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...comp, weight: 20 })
  });
  
  if (!res.ok) {
    console.error("Fetch failed", await res.text());
  } else {
    const data = await res.json();
    console.log("After fetch update:", data.weight);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
