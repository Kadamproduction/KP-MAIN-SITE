// src/app/admin/page.tsx
// Route entry only — the dashboard implementation lives in features/admin.
import { AdminDashboard } from "@/features/admin/AdminDashboard";

export default function AdminPage() {
  return <AdminDashboard />;
}
