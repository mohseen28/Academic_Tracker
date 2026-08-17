import { requireSession } from "@/lib/auth";
import MaterialsClient from "./MaterialsClient";
import Sidebar from "@/components/layout/Sidebar";

export default async function MaterialsPage() {
  await requireSession();
  
  return (
    <>
      <Sidebar />
      <main className="main-content">
        <MaterialsClient />
      </main>
    </>
  );
}
