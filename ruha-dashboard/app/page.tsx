import Dashboard from "@/components/Dashboard";

export const revalidate = 60; // ISR: refresca cada 60s

export default function Page() {
  return <Dashboard />;
}
