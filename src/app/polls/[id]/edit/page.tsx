import { notFound } from 'next/navigation';
import { getPollById } from '@/lib/actions/poll-actions';
import { EditPollForm } from '@/components/forms/edit-poll-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ProtectedRoute } from '@/components/auth/protected-route';

interface EditPollPageProps {
  params: Promise<{
    id: string;
  }>;
}

async function EditPollContent({ params }: EditPollPageProps) {
  // Get the poll data
  const { id } = await params;
  const poll = await getPollById(id);

  if (!poll) {
    notFound();
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>Edit Poll</CardTitle>
          <CardDescription>
            Update your poll details and options
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EditPollForm poll={poll} />
        </CardContent>
      </Card>
    </div>
  );
}

export default function EditPollPage({ params }: EditPollPageProps) {
  return (
    <ProtectedRoute>
      <EditPollContent params={params} />
    </ProtectedRoute>
  );
}
