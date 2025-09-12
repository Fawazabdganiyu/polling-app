/**
 * Voting Service
 * Business logic layer for voting operations
 */

import { VotesRepository } from "../repositories/votes.repository";
import { PollRepository } from "../repositories/poll.repository";
import { PollOptionsRepository } from "../repositories/poll-options.repository";
import { canUserVote } from "../poll-utils";
import { revalidatePath } from "next/cache";

export interface ServiceResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export class VotingService {
  /**
   * Submit a vote for a poll option with comprehensive validation and business logic
   *
   * WHY: Core voting mechanism, enforcing rules and maintaining data integrity.
   * CONNECTS TO: submitVote action, canUserVote utility, database repositories.
   */
  static async submitVote(
    pollId: string,
    optionId: string,
    userId: string,
  ): Promise<ServiceResult<void>> {
    try {
      // Get poll info
      const pollInfo = await PollRepository.getBasicInfo(pollId);
      if (!pollInfo) {
        return { success: false, error: "Poll not found" };
      }

      if (!pollInfo.is_active) {
        return { success: false, error: "This poll is no longer active" };
      }

      // Check if user has already voted
      const hasVoted = await VotesRepository.hasUserVoted(pollId, userId);

      // Use business logic to determine if user can vote
      const canVote = canUserVote(pollInfo, userId, hasVoted);
      if (!canVote.canVote) {
        return { success: false, error: canVote.reason || "Cannot vote" };
      }

      // Submit the vote
      await VotesRepository.create({
        poll_id: pollId,
        option_id: optionId,
        user_id: userId,
      });

      // Update vote count
      await PollOptionsRepository.incrementVotes(optionId);

      // Revalidate the poll page
      revalidatePath(`/polls/${pollId}`);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to submit vote",
      };
    }
  }

  /**
   * Check if user has voted on a poll for conditional UI rendering
   *
   * WHY: Enables components to show appropriate UI based on user participation.
   * CONNECTS TO: Voting components, Poll cards, Poll detail pages.
   */
  static async checkUserVote(
    pollId: string,
    userId?: string,
  ): Promise<boolean> {
    if (!userId) return false;

    try {
      return await VotesRepository.hasUserVoted(pollId, userId);
    } catch {
      return false;
    }
  }

  /**
   * Retrieve user's specific vote choice for a poll with error handling
   *
   * WHY: Enables display of user's previous vote choice.
   * CONNECTS TO: Poll result displays, Vote confirmation, User activity.
   */
  static async getUserVote(
    pollId: string,
    userId: string,
  ): Promise<ServiceResult<{ option_id: string } | null>> {
    try {
      const vote = await VotesRepository.getUserVote(pollId, userId);
      return { success: true, data: vote };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to get user vote",
      };
    }
  }

  /**
   * Calculate comprehensive vote statistics for poll analytics and display
   *
   * WHY: Provides aggregate voting data for analytics and result displays.
   * CONNECTS TO: Dashboard analytics, Poll result pages, Statistics components.
   */
  static async getPollVoteStats(
    pollId: string,
  ): Promise<ServiceResult<{ totalVotes: number }>> {
    try {
      const totalVotes = await VotesRepository.getVoteCountByPoll(pollId);
      return { success: true, data: { totalVotes } };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to get vote statistics",
      };
    }
  }
}
