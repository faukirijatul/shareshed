import { Dashboard } from "@/components/dashboard/dashboard";

export default function DashboardPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 p-8">
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
      <Dashboard />
    </main>
  );
}
