"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Plus, Pencil, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { DeletePollButton } from "@/components/polls/delete-poll-button";
import type { PollWithOptions } from "@/lib/types/poll-actions.types";

interface DashboardContentProps {
  polls: PollWithOptions[];
}

/**
 * Main dashboard content component for authenticated users
 *
 * WHY: Provides the primary user interface for poll management and overview.
 * This is the central hub where users manage their polling activity, view
 * statistics, and navigate to poll creation/editing. Essential for user
 * engagement and content management workflows.
 *
 * CONTEXT: Rendered within the dashboard page after successful authentication.
 * Integrates with auth context for user identification and displays both
 * user-owned polls and community polls. Serves as the main navigation hub
 * for poll-related activities.
 *
 * ASSUMPTIONS:
 * - User is authenticated (auth context provides valid user data)
 * - Polls array contains properly formatted PollWithOptions data
 * - Auth context is available and properly initialized
 * - Poll ownership is determined by created_by field matching user.id
 *
 * EDGE CASES:
 * - Empty polls array -> displays appropriate empty state messages
 * - User with no created polls -> shows "no polls yet" message
 * - No active community polls -> shows "no other polls" message
 * - Auth context loading -> may show undefined user temporarily
 * - Network issues -> relies on server component error handling
 *
 * PERFORMANCE CONSIDERATIONS:
 * - Uses useMemo for expensive filtering operations
 * - Memoizes userPolls and otherPolls to prevent unnecessary recalculations
 * - Vote counting is computed on-demand but could benefit from caching
 *
 * CONNECTS TO:
 * - Auth context: Gets current user for poll ownership filtering
 * - Poll creation: Links to /polls/create for new poll creation
 * - Poll editing: Links to /polls/[id]/edit for poll modifications
 * - Poll viewing: Links to /polls/[id] for poll detail pages
 * - Delete functionality: Integrates DeletePollButton for poll removal
 * - Dashboard server: Receives polls data from server component
 */
export function DashboardContent({ polls }: DashboardContentProps) {
  const { user } = useAuth();

  /**
   * Memoized computation of polls created by the current user
   *
   * WHY: Separates user-owned polls for management interface, enabling
   * edit/delete actions and ownership-based UI. Critical for poll
   * management workflows and user content organization.
   *
   * PERFORMANCE: Uses useMemo to prevent recalculation on every render,
   * only recalculates when polls array or user ID changes.
   */
  const userPolls = useMemo(
    () => polls.filter((p) => p.created_by === user?.id),
    [polls, user?.id],
  );

  /**
   * Memoized computation of active community polls (not owned by user)
   *
   * WHY: Shows available polls for voting and community engagement.
   * Filters out user's own polls and inactive polls to show only
   * relevant voting opportunities.
   *
   * PERFORMANCE: Memoized to avoid expensive filtering on every render.
   */
  const otherPolls = useMemo(
    () => polls.filter((p) => p.created_by !== user?.id && p.is_active),
    [polls, user?.id],
  );

  /**
   * Utility function to calculate total votes across all poll options
   *
   * WHY: Provides aggregate vote count for poll engagement metrics.
   * Used in dashboard statistics and poll summaries.
   *
   * EDGE CASES: Handles undefined votes with nullish coalescing (??).
   */
  const totalVotes = (options: { votes: number }[]) =>
    options.reduce((sum, o) => sum + (o.votes ?? 0), 0);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome back, {user?.email}</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Polls</CardTitle>
            <Plus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{polls.length}</div>
            <p className="text-xs text-muted-foreground">All polls</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Your Polls</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{userPolls.length}</div>
            <p className="text-xs text-muted-foreground">Owned by you</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Votes (yours)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {userPolls.reduce(
                (sum, p) => sum + totalVotes(p.poll_options),
                0,
              )}
            </div>
            <p className="text-xs text-muted-foreground">Across your polls</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Your Polls</h2>
        <Link href="/polls/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" /> Create New Poll
          </Button>
        </Link>
      </div>

      <div className="space-y-3 mb-10">
        {userPolls.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You have not created any polls yet.
          </p>
        ) : (
          userPolls.map((poll) => (
            <div
              key={poll.id}
              className="flex items-center justify-between p-4 border rounded-lg"
            >
              <div>
                <h4 className="font-medium">{poll.title}</h4>
                <p className="text-sm text-muted-foreground">
                  {totalVotes(poll.poll_options)} votes •{" "}
                  {poll.is_active ? "Active" : "Closed"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/polls/${poll.id}/edit`}>
                  <Button size="sm" variant="outline">
                    <Pencil className="w-4 h-4 mr-2" /> Edit
                  </Button>
                </Link>
                <DeletePollButton pollId={poll.id} title={poll.title} />
                <Link href={`/polls/${poll.id}`}>
                  <Button size="sm" variant="outline">
                    View
                  </Button>
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      <h2 className="text-xl font-semibold mb-4">All Active Polls</h2>
      <div className="space-y-3">
        {otherPolls.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No other active polls available.
          </p>
        ) : (
          otherPolls.map((poll) => (
            <div
              key={poll.id}
              className="flex items-center justify-between p-4 border rounded-lg"
            >
              <div>
                <h4 className="font-medium">{poll.title}</h4>
                <p className="text-sm text-muted-foreground">
                  {totalVotes(poll.poll_options)} votes •{" "}
                  {poll.is_active ? "Active" : "Closed"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/polls/${poll.id}`}>
                  <Button size="sm" variant="outline">
                    View
                  </Button>
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
