import { Dashboard } from "@/components/dashboard/dashboard";
import { Container } from "@/components/ui/container";

export default function DashboardPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Container className="flex-1 py-10">
        <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
        <Dashboard />
      </Container>
    </main>
  );
}
