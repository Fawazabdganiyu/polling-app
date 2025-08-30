import { PollCard } from '@/components/polls/poll-card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import Link from 'next/link';

// Mock data for demonstration
const mockPolls = [
  {
    id: '1',
    title: 'Favorite Programming Language',
    description:
      "What's your preferred programming language for web development?",
    question: 'Which programming language do you enjoy working with the most?',
    options: [
      { id: '1', text: 'JavaScript/TypeScript', votes: 45, pollId: '1' },
      { id: '2', text: 'Python', votes: 32, pollId: '1' },
      { id: '3', text: 'Java', votes: 18, pollId: '1' },
      { id: '4', text: 'Go', votes: 12, pollId: '1' },
    ],
    createdBy: 'user1',
    isActive: true,
    allowMultipleVotes: false,
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  },
  {
    id: '2',
    title: 'Best Pizza Topping',
    description: 'The age-old debate: what makes the perfect pizza?',
    question: "What's your favorite pizza topping?",
    options: [
      { id: '5', text: 'Pepperoni', votes: 67, pollId: '2' },
      { id: '6', text: 'Mushrooms', votes: 23, pollId: '2' },
      { id: '7', text: 'Pineapple', votes: 15, pollId: '2' },
      { id: '8', text: 'Extra Cheese', votes: 41, pollId: '2' },
    ],
    createdBy: 'user2',
    isActive: true,
    allowMultipleVotes: true,
    createdAt: new Date('2024-01-14'),
    updatedAt: new Date('2024-01-14'),
  },
];

export default function PollsPage() {
  const handleVote = (optionId: string) => {
    // TODO: Implement voting logic
    console.log('Voted for option:', optionId);
  };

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
        {mockPolls.map((poll) => (
          <PollCard
            key={poll.id}
            poll={poll}
            onVote={handleVote}
            showVoteButton={true}
          />
        ))}
      </div>

      {mockPolls.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No polls available yet.</p>
          <p className="text-gray-400 mt-2">Be the first to create a poll!</p>
        </div>
      )}
    </div>
  );
}
