'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CreatePollData } from '@/types';

interface CreatePollFormProps {
  onSubmit: (data: CreatePollData) => void;
  isLoading?: boolean;
}

export function CreatePollForm({
  onSubmit,
  isLoading = false,
}: CreatePollFormProps) {
  const [formData, setFormData] = useState<CreatePollData>({
    title: '',
    description: '',
    question: '',
    options: ['', ''],
    allowMultipleVotes: false,
    expiresAt: undefined,
  });

  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, ''],
    }));
  };

  const updateOption = (index: number, value: string) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.map((option, i) => (i === index ? value : option)),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validOptions = formData.options.filter(
      (option) => option.trim() !== ''
    );

    if (validOptions.length < 2) {
      alert('Please provide at least 2 options');
      return;
    }

    onSubmit({
      ...formData,
      options: validOptions,
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Poll Details</CardTitle>
        <CardDescription>
          Fill in the details to create a new poll
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="title" className="text-sm font-medium">
              Poll Title *
            </label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              placeholder="What's your poll about?"
              required
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="question" className="text-sm font-medium">
              Question *
            </label>
            <Input
              id="question"
              value={formData.question}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, question: e.target.value }))
              }
              placeholder="What would you like to ask?"
              required
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Poll Options *</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addOption}
              >
                Add Option
              </Button>
            </div>

            <div className="space-y-3">
              {formData.options.map((option, index) => (
                <Input
                  key={index}
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                  required
                />
              ))}
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'Creating...' : 'Create Poll'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
