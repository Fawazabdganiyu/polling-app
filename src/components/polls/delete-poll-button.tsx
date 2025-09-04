'use client';

import { useAuth } from '@/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deletePoll } from '@/lib/actions/poll-actions';

interface DeletePollButtonProps {
  pollId: string;
  title: string;
}

export function DeletePollButton({ pollId, title }: DeletePollButtonProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setIsDeleting(true);

    try {
      // Use the server action instead of duplicating logic
      await deletePoll(pollId, user.id);

      // Refresh the dashboard to show updated list
      router.refresh();
    } catch (error) {
      console.error('Error deleting poll:', error);
      alert(error instanceof Error ? error.message : 'Failed to delete poll');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Button
      size="sm"
      variant="destructive"
      onClick={handleDelete}
      disabled={isDeleting}
    >
      <Trash2 className="w-4 h-4 mr-2" />
      {isDeleting ? 'Deleting...' : 'Delete'}
    </Button>
  );
}
