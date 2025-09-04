import { getPolls } from '@/lib/actions/poll-actions';
import { DashboardContent } from './dashboard-content';

export async function DashboardServer() {
  try {
    const polls = await getPolls();
    return <DashboardContent polls={polls} />;
  } catch (error) {
    console.error('Error fetching polls:', error);
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          Failed to load polls. Please try again later.
        </div>
      </div>
    );
  }
}
