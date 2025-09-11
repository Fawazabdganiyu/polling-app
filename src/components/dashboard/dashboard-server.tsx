import { getPolls } from "@/lib/actions/poll-actions";
import { DashboardContent } from "./dashboard-content";

/**
 * Server component wrapper for dashboard data fetching and error handling
 *
 * WHY: Separates server-side data fetching from client-side interactivity in the
 * dashboard architecture. This pattern allows the dashboard to leverage React Server
 * Components for efficient data loading while maintaining client-side features like
 * filtering and real-time updates.
 *
 * CONTEXT: Acts as the data layer between the dashboard page and the DashboardContent
 * client component. Fetches all polls from the database and handles server-side
 * errors gracefully. Part of the Next.js App Router server component pattern.
 *
 * ASSUMPTIONS:
 * - getPolls() server action is available and properly configured
 * - Database connectivity exists for poll data retrieval
 * - Error boundaries at higher levels can catch unhandled errors
 * - DashboardContent component can handle the polls array format
 *
 * EDGE CASES:
 * - Database connection failures -> shows user-friendly error message
 * - Network timeouts -> caught by try-catch, displays error state
 * - Empty polls array -> passed to DashboardContent for empty state handling
 * - Authentication issues -> error bubbles up to auth boundaries
 * - Malformed poll data -> DashboardContent handles with graceful degradation
 *
 * ERROR HANDLING STRATEGY:
 * - Catches all server-side errors to prevent dashboard crashes
 * - Logs errors for debugging while showing user-friendly messages
 * - Provides fallback UI that maintains dashboard layout
 * - Allows users to retry by refreshing the page
 *
 * PERFORMANCE CONSIDERATIONS:
 * - Server component executes on server, reducing client bundle size
 * - Data fetching happens during SSR for faster initial page loads
 * - Error states are pre-rendered for immediate feedback
 * - No client-side loading states needed for initial data
 *
 * CONNECTS TO:
 * - Dashboard page: Called by /dashboard/page.tsx for data + UI rendering
 * - DashboardContent: Passes polls data to client component for interactivity
 * - getPolls action: Uses server action for database poll retrieval
 * - Error boundaries: Provides graceful error handling within dashboard flow
 * - Auth protection: Relies on page-level auth guards for access control
 */
export async function DashboardServer() {
  try {
    const polls = await getPolls();
    return <DashboardContent polls={polls} />;
  } catch (error) {
    console.error("Error fetching polls:", error);
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          Failed to load polls. Please try again later.
        </div>
      </div>
    );
  }
}
