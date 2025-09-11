import { PollCard } from "@/components/polls/poll-card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import Link from "next/link";
import { getPolls } from "@/lib/actions/poll-actions";
import { transformPollWithOptionsToPoll } from "@/lib/poll-utils";

export default async function PollsPage() {
  const pollsData = await getPolls();
  const polls = pollsData.map(transformPollWithOptionsToPoll);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">All Polls</h1>
          <p className="text-gray-600 mt-2">
            Discover and vote on polls created by the community
          </p>
        </div>
        <Link href="/polls/create">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Create Poll
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {polls.map((poll) => (
          <Link key={poll.id} href={`/polls/${poll.id}`} className="block">
            <PollCard poll={poll} showVoteButton={false} isVotingPage={false} />
          </Link>
        ))}
      </div>

      {polls.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No polls available yet.</p>
          <p className="text-gray-400 mt-2">Be the first to create a poll!</p>
        </div>
      )}
    </div>
  );
}
