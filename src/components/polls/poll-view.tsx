'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { submitVote, checkUserVote } from '@/lib/actions/poll-actions';
import type { PollWithOptions } from '@/lib/types/poll-actions.types';
import Link from 'next/link';
import { ArrowLeft, Edit, BarChart3 } from 'lucide-react';

interface PollViewProps {
  poll: PollWithOptions;
}

export function PollView({ poll }: PollViewProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isVoting, setIsVoting] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkingVoteStatus, setCheckingVoteStatus] = useState(false);

  const totalVotes = poll.poll_options.reduce(
    (sum, option) => sum + option.votes,
    0
  );
  const isOwner = user?.id === poll.created_by;

  // Check if user has already voted when component mounts
  useEffect(() => {
    const checkVoteStatus = async () => {
      if (!user || !poll.is_active) return;

      setCheckingVoteStatus(true);
      try {
        const hasUserVoted = await checkUserVote(poll.id);
        setHasVoted(hasUserVoted);
      } catch (error) {
        console.error('Error checking vote status:', error);
      } finally {
        setCheckingVoteStatus(false);
      }
    };

    checkVoteStatus();
  }, [user, poll.id, poll.is_active]);

  const handleVote = async () => {
    if (!user || !selectedOption || !poll.is_active || hasVoted) return;

    setIsVoting(true);
    setError(null);

    try {
      await submitVote(poll.id, selectedOption);
      setHasVoted(true);
      // Refresh the page to show updated vote counts
      router.refresh();
    } catch (error) {
      console.error('Error submitting vote:', error);
      setError(
        error instanceof Error ? error.message : 'Failed to submit vote'
      );
    } finally {
      setIsVoting(false);
    }
  };

  const getPercentage = (votes: number) => {
    if (totalVotes === 0) return 0;
    return Math.round((votes / totalVotes) * 100);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/polls"
            className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back to Polls
          </Link>

          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                {poll.title}
              </h1>
              {poll.description && (
                <p className="text-gray-600 text-lg">{poll.description}</p>
              )}
            </div>

            <div className="flex gap-2">
              <Badge variant={poll.is_active ? 'default' : 'secondary'}>
                {poll.is_active ? 'Active' : 'Closed'}
              </Badge>
              {isOwner && (
                <Link href={`/polls/${poll.id}/edit`}>
                  <Button size="sm" variant="outline">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Poll Content */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Voting Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  {hasVoted || !poll.is_active ? 'Results' : 'Cast Your Vote'}
                </CardTitle>
                <CardDescription>
                  {poll.is_active
                    ? hasVoted
                      ? 'Thank you for voting! Here are the current results.'
                      : 'Select an option below to cast your vote.'
                    : 'This poll has been closed. Here are the final results.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {checkingVoteStatus ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">Checking vote status...</p>
                  </div>
                ) : !user && poll.is_active ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">
                      Please{' '}
                      <Link
                        href="/auth"
                        className="text-blue-600 hover:underline"
                      >
                        sign in
                      </Link>{' '}
                      to vote on this poll.
                    </p>
                  </div>
                ) : (
                  <>
                    {poll.poll_options.map((option) => {
                      const percentage = getPercentage(option.votes);
                      const isSelected = selectedOption === option.id;

                      return (
                        <div
                          key={option.id}
                          className={`relative border rounded-lg p-4 cursor-pointer transition-all ${
                            hasVoted || !poll.is_active
                              ? 'cursor-default'
                              : isSelected
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                          onClick={() => {
                            if (!hasVoted && poll.is_active && user) {
                              setSelectedOption(option.id);
                            }
                          }}
                        >
                          {/* Progress bar background for results */}
                          {(hasVoted || !poll.is_active) && (
                            <div
                              className="absolute inset-0 bg-blue-100 rounded-lg transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          )}

                          <div className="relative flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              {!hasVoted && poll.is_active && user && (
                                <input
                                  type="radio"
                                  name="poll-option"
                                  checked={isSelected}
                                  onChange={() => setSelectedOption(option.id)}
                                  className="w-4 h-4 text-blue-600"
                                />
                              )}
                              <span className="font-medium text-gray-900">
                                {option.text}
                              </span>
                            </div>

                            {(hasVoted || !poll.is_active) && (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-700">
                                  {option.votes} votes
                                </span>
                                <span className="text-sm text-gray-500">
                                  ({percentage}%)
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Vote Button */}
                    {user && poll.is_active && !hasVoted && (
                      <div className="pt-4">
                        <Button
                          onClick={handleVote}
                          disabled={!selectedOption || isVoting}
                          className="w-full"
                        >
                          {isVoting ? 'Submitting Vote...' : 'Submit Vote'}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Stats Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Poll Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Votes:</span>
                  <span className="font-semibold">{totalVotes}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Options:</span>
                  <span className="font-semibold">
                    {poll.poll_options.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <Badge variant={poll.is_active ? 'default' : 'secondary'}>
                    {poll.is_active ? 'Active' : 'Closed'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Created:</span>
                  <span className="font-semibold">
                    {new Date(poll.created_at).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {isOwner && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Poll Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Link href={`/polls/${poll.id}/edit`} className="block">
                    <Button variant="outline" className="w-full">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Poll
                    </Button>
                  </Link>
                  <p className="text-sm text-gray-500">
                    As the poll creator, you can edit the poll details, add or
                    remove options, and close the poll.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
