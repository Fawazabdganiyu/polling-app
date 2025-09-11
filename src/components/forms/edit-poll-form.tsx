'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, X } from 'lucide-react';
import { updatePoll } from '@/lib/actions/poll-actions';
import type { PollWithOptions } from '@/lib/types/poll-actions.types';
import { useAuth } from '@/contexts/auth-context';

interface EditPollFormProps {
  poll: PollWithOptions;
}

export function EditPollForm({ poll }: EditPollFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    title: poll.title,
    question: poll.question,
    description: poll.description || '',
    is_active: poll.is_active,
  });

  const [options, setOptions] = useState<{ id?: string; text: string }[]>(
    poll.poll_options.map((opt) => ({
      id: opt.id,
      text: opt.text,
    }))
  );

  // Check if user owns this poll
  if (!user || poll.created_by !== user.id) {
    return (
      <div className="text-center p-4">
        <p className="text-red-600">You can only edit your own polls.</p>
        <Button onClick={() => router.push('/dashboard')} className="mt-4">
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const addOption = () => {
    setOptions([...options, { text: '' }]);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, text: string) => {
    setOptions(options.map((opt, i) => (i === index ? { ...opt, text } : opt)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    const validOptions = options.filter((opt) => opt.text.trim() !== '');

    if (validOptions.length < 2) {
      setError('Please provide at least 2 options');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await updatePoll(poll.id, user.id, {
        title: formData.title,
        question: formData.question,
        description: formData.description || undefined,
        options: validOptions,
        is_active: formData.is_active,
      });

      // Redirect happens in the server action
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update poll');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium mb-2">
            Poll Title
          </label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            placeholder="Enter poll title"
            required
          />
        </div>

        <div>
          <label htmlFor="question" className="block text-sm font-medium mb-2">
            Question
          </label>
          <Input
            id="question"
            type="text"
            value={formData.question}
            onChange={(e) =>
              setFormData({ ...formData, question: e.target.value })
            }
            placeholder="What question do you want to ask?"
            required
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium mb-2"
          >
            Description (Optional)
          </label>
          <Input
            id="description"
            type="text"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="Add a description for your poll"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="is_active"
            type="checkbox"
            checked={formData.is_active}
            onChange={(e) =>
              setFormData({ ...formData, is_active: e.target.checked })
            }
            className="w-4 h-4"
          />
          <label htmlFor="is_active" className="text-sm font-medium">
            Poll is active (users can vote)
          </label>
        </div>
      </div>

      <div className="space-y-4">
        <label className="block text-sm font-medium">Options</label>

        {options.map((option, index) => (
          <Card key={index}>
            <CardContent className="p-4">
              <div className="flex gap-2">
                <Input
                  type="text"
                  value={option.text}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  required
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => removeOption(index)}
                  disabled={options.length <= 2}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        <Button
          type="button"
          variant="outline"
          onClick={addOption}
          disabled={options.length >= 10}
          className="w-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Option
        </Button>
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={loading} className="flex-1">
          {loading ? 'Updating...' : 'Update Poll'}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/dashboard')}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
