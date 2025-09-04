import { ProtectedRoute } from '@/components/auth/protected-route';
import { DashboardServer } from '@/components/dashboard/dashboard-server';

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardServer />
    </ProtectedRoute>
  );
}
