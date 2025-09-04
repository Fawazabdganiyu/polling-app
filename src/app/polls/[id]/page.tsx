import { notFound } from 'next/navigation';
import { getPollById } from '@/lib/actions/poll-actions';
import { PollView } from '@/components/polls/poll-view';

interface PollPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function PollPage({ params }: PollPageProps) {
  const { id } = await params;
  const poll = await getPollById(id);

  if (!poll) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <PollView poll={poll} />
    </div>
  );
}
