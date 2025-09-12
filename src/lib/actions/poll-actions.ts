"use server";

import {
  createAuthService,
  NetworkError,
  AuthenticationError,
} from "@/lib/services/auth.service";
import { PollService } from "@/lib/services/poll.service";
import { VotingService } from "@/lib/services/voting.service";
import { ValidationService } from "@/lib/services/validation.service";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ============================================================================
// SERVER ACTIONS - Clean and focused on Next.js specific concerns
// ============================================================================

/**
 * Server action for creating a new poll with authentication and validation
 *
 * WHY: Core content creation feature of the app.
 * CONNECTS TO: create poll form, AuthService, PollService.
 */
export async function createPoll(formData: FormData): Promise<void> {
  try {
    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    const result = await PollService.createPoll(formData, user.id);

    if (!result.success) {
      throw new Error(result.error);
    }

    revalidatePath("/dashboard");
    redirect(`/polls/${result.data!.pollId}`);
  } catch (error) {
    if (error instanceof NetworkError) {
      throw new Error(
        "Unable to create poll due to network connectivity issues. Please check your internet connection and try again.",
      );
    }
    if (error instanceof AuthenticationError) {
      throw new Error("Authentication failed. Please sign in again.");
    }
    throw error instanceof Error ? error : new Error("Failed to create poll");
  }
}

/**
 * Server action to retrieve all polls for public display
 *
 * WHY: Provides the data foundation for the main polls listing page.
 * CONNECTS TO: polls listing page, PollService, PollCard components.
 */
export async function getPolls() {
  const result = await PollService.getAllPolls();

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data!;
}

/**
 * Server action to retrieve polls created by a specific user
 *
 * WHY: Enables user-specific poll management in dashboard and profile areas.
 * CONNECTS TO: Dashboard components, PollService, ValidationService.
 */
export async function getUserPolls(userId: string) {
  ValidationService.validateUserId(userId);

  const result = await PollService.getUserPolls(userId);

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data!;
}

/**
 * Server action to retrieve a specific poll by its unique identifier
 *
 * WHY: Core data retrieval for poll detail pages and voting interfaces.
 * CONNECTS TO: Poll detail pages, PollService, ValidationService.
 */
export async function getPollById(id: string) {
  ValidationService.validatePollId(id);

  const result = await PollService.getPollById(id);

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

/**
 * Server action to delete a poll with ownership verification
 *
 * WHY: Enables poll creators to remove their content.
 * CONNECTS TO: Dashboard delete buttons, PollService, ValidationService.
 */
export async function deletePoll(pollId: string, userId: string) {
  ValidationService.validatePollId(pollId);
  ValidationService.validateUserId(userId);

  return PollService.deletePoll(pollId, userId);
}

/**
 * Server action to update poll content with authentication and ownership verification
 *
 * WHY: Enables poll creators to modify their polls after creation.
 * CONNECTS TO: Poll edit forms, Dashboard, PollService, ValidationService.
 */
export async function updatePoll(
  pollId: string,
  userId: string,
  data: {
    title: string;
    question: string;
    description?: string;
    options: { id?: string; text: string }[];
    is_active: boolean;
  },
): Promise<void> {
  try {
    ValidationService.validatePollId(pollId);
    ValidationService.validateUserId(userId);
    ValidationService.validateUpdatePollData(data);

    const result = await PollService.updatePoll(pollId, userId, data);

    if (!result.success) {
      throw new Error(result.error);
    }

    redirect("/dashboard");
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to update poll");
  }
}

/**
 * Server action to check if a user has already voted on a specific poll
 *
 * WHY: Prevents duplicate voting and enables conditional UI rendering.
 * CONNECTS TO: Voting components, Poll detail pages, VotingService, ValidationService.
 */
export async function checkUserVote(
  pollId: string,
  userId?: string,
): Promise<boolean> {
  ValidationService.validatePollId(pollId);
  return VotingService.checkUserVote(pollId, userId);
}

/**
 * Server action to submit a user vote for a poll option with authentication
 *
 * WHY: Core voting functionality that enables user participation in polls.
 * CONNECTS TO: Voting forms, Poll detail pages, AuthService, VotingService, ValidationService.
 */
export async function submitVote(pollId: string, optionId: string) {
  try {
    ValidationService.validatePollId(pollId);
    ValidationService.validateOptionId(optionId);

    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    return VotingService.submitVote(pollId, optionId, user.id);
  } catch (error) {
    let errorMessage = "Failed to submit vote";

    if (error instanceof NetworkError) {
      errorMessage =
        "Unable to submit vote due to network connectivity issues. Please check your internet connection and try again.";
    } else if (error instanceof AuthenticationError) {
      errorMessage = "Authentication failed. Please sign in to vote.";
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}
