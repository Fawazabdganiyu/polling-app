'use client';

import { Poll } from '@/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Vote } from 'lucide-react';

interface PollCardProps {
  poll: Poll;
  onVote?: (optionId: string) => void;
  showVoteButton?: boolean;
}

export function PollCard({
  poll,
  onVote,
  showVoteButton = true,
}: PollCardProps) {
  const totalVotes = poll.options.reduce(
    (sum, option) => sum + option.votes,
    0
  );

  const handleVote = (optionId: string) => {
    if (onVote) {
      onVote(optionId);
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">{poll.title}</CardTitle>
        {poll.description && (
          <CardDescription>{poll.description}</CardDescription>
        )}
        <p className="text-sm text-muted-foreground">{poll.question}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          {poll.options.map((option) => {
            const percentage =
              totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;

            return (
              <div key={option.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{option.text}</span>
                  <span className="text-sm text-muted-foreground">
                    {option.votes} votes ({percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                {showVoteButton && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleVote(option.id)}
                    className="w-full"
                  >
                    <Vote className="w-4 h-4 mr-2" />
                    Vote
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>Total votes: {totalVotes}</span>
            <span>Created {new Date(poll.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
