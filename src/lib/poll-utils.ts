/**
 * Pure functions for poll business logic - easily testable without database
 */

import type { Poll } from "@/types";
import type { PollWithOptions } from "@/lib/repositories/poll.repository";

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface PollData {
  title: string;
  description?: string;
  options: string[];
}

/**
 * Validates poll creation data
 */
export function validatePollData(formData: FormData): PollData {
  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const optionsJson = formData.get("options") as string;

  if (!title?.trim()) {
    throw new Error("Poll title is required");
  }

  if (title.trim().length < 3) {
    throw new Error("Poll title must be at least 3 characters");
  }

  if (title.trim().length > 100) {
    throw new Error("Poll title must be less than 100 characters");
  }

  let options: string[];
  try {
    options = JSON.parse(optionsJson);
  } catch {
    throw new Error("Invalid options format");
  }

  if (!Array.isArray(options)) {
    throw new Error("Options must be an array");
  }

  const validOptions = options
    .map((opt) => opt?.trim())
    .filter((opt) => opt && opt.length > 0);

  if (validOptions.length < 2) {
    throw new Error("Poll must have at least 2 options");
  }

  if (validOptions.length > 10) {
    throw new Error("Poll cannot have more than 10 options");
  }

  // Check for duplicate options
  const uniqueOptions = [...new Set(validOptions)];
  if (uniqueOptions.length !== validOptions.length) {
    throw new Error("Poll options must be unique");
  }

  return {
    title: title.trim(),
    description: description?.trim() || undefined,
    options: validOptions,
  };
}

/**
 * Calculates poll results and percentages
 */
export function calculatePollResults(options: PollOption[]) {
  const totalVotes = options.reduce((sum, option) => sum + option.votes, 0);

  return options.map((option) => ({
    ...option,
    percentage:
      totalVotes > 0 ? Math.round((option.votes / totalVotes) * 100) : 0,
  }));
}

/**
 * Determines if a user can vote on a poll
 */
export function canUserVote(
  poll: {
    is_active: boolean;
    created_by: string;
  },
  userId: string | null,
  hasAlreadyVoted: boolean,
): {
  canVote: boolean;
  reason?: string;
} {
  if (!userId) {
    return { canVote: false, reason: "Authentication required" };
  }

  if (!poll.is_active) {
    return { canVote: false, reason: "Poll is no longer active" };
  }

  if (hasAlreadyVoted) {
    return { canVote: false, reason: "You have already voted in this poll" };
  }

  if (poll.created_by === userId) {
    return { canVote: false, reason: "You cannot vote on your own poll" };
  }

  return { canVote: true };
}

/**
 * Validates poll update data
 */
export function validatePollUpdateData(data: {
  title: string;
  question: string;
  description?: string;
  options: { id?: string; text: string }[];
  is_active: boolean;
}) {
  if (!data.title?.trim()) {
    throw new Error("Poll title is required");
  }

  if (!data.question?.trim()) {
    throw new Error("Poll question is required");
  }

  const validOptions = data.options.filter((opt) => opt.text?.trim());

  if (validOptions.length < 2) {
    throw new Error("Poll must have at least 2 options");
  }

  // Check for duplicate option texts
  const optionTexts = validOptions.map((opt) => opt.text.trim().toLowerCase());
  const uniqueTexts = [...new Set(optionTexts)];
  if (uniqueTexts.length !== optionTexts.length) {
    throw new Error("Poll options must be unique");
  }

  return {
    title: data.title.trim(),
    question: data.question.trim(),
    description: data.description?.trim() || null,
    options: validOptions.map((opt) => ({
      id: opt.id,
      text: opt.text.trim(),
    })),
    is_active: data.is_active,
  };
}

/**
 * Transform PollWithOptions to Poll type for component compatibility
 */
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
      pollId: pollWithOptions.id,
    })),
    createdBy: pollWithOptions.created_by,
    isActive: pollWithOptions.is_active,
    createdAt: new Date(pollWithOptions.created_at),
    updatedAt: new Date(pollWithOptions.created_at), // Using created_at as fallback
  };
}
