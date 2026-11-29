import type { Metadata } from "next";
import AdminReports from "@/components/Admin/AdminReports";

export const metadata: Metadata = {
  title: "Helio — Reports admin",
  robots: { index: false, follow: false },
};

export default function AdminReportsPage() {
  return <AdminReports />;
}
