# Poll Data Transformation Guide

## Overview

This document explains how poll data is transformed from the database format (`PollWithOptions`) to the component format (`Poll`) in the polling application.

## Data Structure Differences

### Database Format (`PollWithOptions`)
```typescript
interface PollWithOptions {
  id: string;
  title: string;
  question: string;
  description?: string | null;
  created_by: string;        // snake_case
  is_active: boolean;        // snake_case
  created_at: string;        // snake_case, ISO string
  poll_options: PollOption[]; // snake_case, nested array
}

interface PollOption {
  id: string;
  text: string;
  votes: number;
}
```

### Component Format (`Poll`)
```typescript
interface Poll {
  id: string;
  title: string;
  description?: string;
  question: string;
  options: PollOption[];     // renamed from poll_options
  createdBy: string;         // camelCase
  isActive: boolean;         // camelCase
  createdAt: Date;           // camelCase, Date object
  updatedAt: Date;           // camelCase, Date object
}

interface PollOption {
  id: string;
  text: string;
  votes: number;
  pollId: string;            // added pollId reference
}
```

## Transformation Function

The `transformPollWithOptionsToPoll` function handles the conversion:

```typescript
export function transformPollWithOptionsToPoll(
  pollWithOptions: PollWithOptions,
): Poll {
  return {
    id: pollWithOptions.id,
    title: pollWithOptions.title,
    description: pollWithOptions.description || undefined,
    question: pollWithOptions.question,
    options: pollWithOptions.poll_options.map((option) => ({
      id: option.id,
      text: option.text,
      votes: option.votes,
      pollId: pollWithOptions.id, // Add poll reference
    })),
    createdBy: pollWithOptions.created_by,
    isActive: pollWithOptions.is_active,
    createdAt: new Date(pollWithOptions.created_at),
    updatedAt: new Date(pollWithOptions.created_at), // Fallback to created_at
  };
}
```

## Example Transformation

### Input (Database Format)
```json
{
  "id": "poll-123",
  "title": "Favorite Programming Language",
  "question": "Which language do you prefer?",
  "description": "A survey about programming languages",
  "created_by": "user-456",
  "is_active": true,
  "created_at": "2024-01-15T10:30:00Z",
  "poll_options": [
    {
      "id": "opt-1",
      "text": "JavaScript",
      "votes": 45
    },
    {
      "id": "opt-2", 
      "text": "Python",
      "votes": 32
    }
  ]
}
```

### Output (Component Format)
```json
{
  "id": "poll-123",
  "title": "Favorite Programming Language",
  "question": "Which language do you prefer?",
  "description": "A survey about programming languages",
  "createdBy": "user-456",
  "isActive": true,
  "createdAt": "2024-01-15T10:30:00.000Z",
  "updatedAt": "2024-01-15T10:30:00.000Z",
  "options": [
    {
      "id": "opt-1",
      "text": "JavaScript", 
      "votes": 45,
      "pollId": "poll-123"
    },
    {
      "id": "opt-2",
      "text": "Python",
      "votes": 32,
      "pollId": "poll-123"
    }
  ]
}
```

## Usage in Components

### In Server Components (App Router)
```typescript
import { getPolls } from "@/lib/actions/poll-actions";
import { transformPollWithOptionsToPoll } from "@/lib/poll-utils";

export default async function PollsPage() {
  const pollsData = await getPolls(); // Returns PollWithOptions[]
  const polls = pollsData.map(transformPollWithOptionsToPoll); // Convert to Poll[]
  
  return (
    <div>
      {polls.map((poll) => (
        <PollCard key={poll.id} poll={poll} />
      ))}
    </div>
  );
}
```

### In Client Components
```typescript
'use client';

import { useState, useEffect } from 'react';
import { transformPollWithOptionsToPoll } from "@/lib/poll-utils";

export function PollList() {
  const [polls, setPolls] = useState<Poll[]>([]);
  
  useEffect(() => {
    async function fetchPolls() {
      const response = await fetch('/api/polls');
      const pollsData: PollWithOptions[] = await response.json();
      const transformedPolls = pollsData.map(transformPollWithOptionsToPoll);
      setPolls(transformedPolls);
    }
    
    fetchPolls();
  }, []);
  
  return (
    <div>
      {polls.map((poll) => (
        <PollCard key={poll.id} poll={poll} />
      ))}
    </div>
  );
}
```

## Key Benefits

1. **Type Safety**: Ensures components receive data in the expected format
2. **Consistency**: Maintains camelCase naming convention in frontend
3. **Flexibility**: Allows database schema to differ from component interface
4. **Maintainability**: Centralized transformation logic in one place
5. **Error Prevention**: Catches type mismatches at compile time

## Related Files

- `/src/lib/poll-utils.ts` - Contains the transformation function
- `/src/types/index.ts` - Defines the `Poll` interface
- `/src/lib/repositories/poll.repository.ts` - Defines `PollWithOptions` interface
- `/src/app/polls/page.tsx` - Example usage in a page component
- `/src/components/polls/poll-card.tsx` - Component that expects `Poll` type

## Notes

- The `updatedAt` field uses `created_at` as a fallback since the database doesn't currently track updates separately
- The `pollId` is added to each option for easier component handling
- Null descriptions are converted to `undefined` for optional prop compatibility
- Date strings are converted to proper Date objects for consistent handling