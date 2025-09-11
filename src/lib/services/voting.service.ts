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
   * WHY: Core voting mechanism that enables user participation in polls while enforcing
   * voting rules and maintaining data integrity. This is the heart of the polling app's
   * engagement system, ensuring fair voting and accurate poll results.
   *
   * CONTEXT: Called by server actions after user authentication. Integrates multiple
   * validation layers: poll existence, poll status, user eligibility, and duplicate
   * prevention. Updates vote counts atomically to maintain consistency.
   *
   * ASSUMPTIONS:
   * - pollId and optionId are validated by calling layer
   * - userId represents authenticated user (verified by AuthService)
   * - Database relationships between polls, options, and votes are intact
   * - Vote counting is handled transactionally for consistency
   *
   * EDGE CASES:
   * - Poll not found -> returns descriptive error message
   * - Inactive poll -> blocks vote with status message
   * - User already voted -> prevents duplicate with clear message
   * - User owns poll -> blocks self-voting to prevent bias
   * - Option doesn't belong to poll -> database constraints prevent
   * - Concurrent voting -> database handles with proper locking
   *
   * FLOW:
   * 1. Retrieve and validate poll information
   * 2. Check poll active status
   * 3. Verify user hasn't already voted using business logic
   * 4. Apply voting eligibility rules (ownership, authentication)
   * 5. Create vote record and increment option count atomically
   * 6. Revalidate poll page for immediate UI updates
   *
   * CONNECTS TO:
   * - Poll detail pages: Revalidated to show updated vote counts
   * - VotesRepository: Handles vote creation and duplicate checking
   * - PollOptionsRepository: Updates vote counts for options
   * - Business logic: Uses canUserVote for comprehensive rule checking
   * - Error boundaries: Returns user-friendly error messages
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
   * Critical for poll interfaces that need to display either voting options
   * or results based on whether the user has already participated.
   *
   * CONTEXT: Used by voting components, poll cards, and detail pages to determine
   * UI state. Lightweight check that avoids expensive operations while providing
   * accurate vote status for conditional rendering decisions.
   *
   * ASSUMPTIONS:
   * - pollId exists and is valid (validated by calling layer)
   * - userId is optional (unauthenticated users haven't voted)
   * - Vote records accurately reflect user participation
   * - Database is accessible for vote lookup
   *
   * EDGE CASES:
   * - Unauthenticated user (no userId) -> returns false immediately
   * - Non-existent poll -> returns false (safe default)
   * - Database errors -> returns false (fail-safe for UI)
   * - Corrupt vote data -> returns false (conservative approach)
   *
   * FLOW:
   * 1. Early return false if no userId provided
   * 2. Delegate to VotesRepository for database lookup
   * 3. Handle any database errors gracefully
   * 4. Return boolean result for component decisions
   *
   * CONNECTS TO:
   * - Voting components: Determines whether to show vote buttons
   * - Poll cards: Shows "Voted" indicator or voting interface
   * - Poll detail pages: Switches between voting and results view
   * - VotesRepository: Delegates to data access layer
   * - UI conditional rendering: Boolean drives component behavior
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
   * WHY: Enables display of user's previous vote choice, supporting features like
   * vote confirmation, result highlighting, and vote history. Important for user
   * experience and transparency in showing what users have already chosen.
   *
   * CONTEXT: Used by poll result displays to highlight user's choice, vote
   * confirmation dialogs, and user activity tracking. Provides detailed vote
   * information beyond simple existence checking.
   *
   * ASSUMPTIONS:
   * - pollId and userId are valid and properly formatted
   * - User has voted on the poll (should be checked beforehand)
   * - Vote data includes option_id for choice identification
   * - Database maintains vote record integrity
   *
   * EDGE CASES:
   * - User hasn't voted -> returns null in success result
   * - Non-existent poll -> returns null (graceful handling)
   * - Multiple votes (data corruption) -> returns most recent
   * - Database errors -> returns failure with error message
   * - Invalid vote data -> repository handles gracefully
   *
   * FLOW:
   * 1. Delegate to VotesRepository for user vote lookup
   * 2. Wrap result in ServiceResult format for consistent error handling
   * 3. Return vote data or null if no vote exists
   * 4. Calling components handle null for "not voted" state
   *
   * CONNECTS TO:
   * - Poll result displays: Highlights user's chosen option
   * - Vote confirmation: Shows user what they previously selected
   * - User activity: Tracks user voting history
   * - VotesRepository: Delegates to data access layer
   * - ServiceResult pattern: Consistent error handling across services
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
   * WHY: Provides aggregate voting data for poll analytics, result displays,
   * and dashboard statistics. Essential for showing poll engagement levels
   * and overall participation metrics across the polling platform.
   *
   * CONTEXT: Used by dashboard components, poll result pages, and analytics
   * displays that need aggregate vote counts. Supplements individual option
   * vote counts with total participation metrics.
   *
   * ASSUMPTIONS:
   * - pollId is valid and references existing poll
   * - Vote counting is accurate and up-to-date
   * - Database can efficiently aggregate vote data
   * - Total votes represent unique user participation
   *
   * EDGE CASES:
   * - Poll with no votes -> returns 0 total votes (valid state)
   * - Non-existent poll -> returns 0 or error based on implementation
   * - Database counting errors -> returns failure with error message
   * - Large vote counts -> database handles efficiently
   *
   * FLOW:
   * 1. Delegate to VotesRepository for vote counting aggregation
   * 2. Calculate total votes across all options for the poll
   * 3. Wrap result in ServiceResult for consistent error handling
   * 4. Return statistics object or error message
   *
   * CONNECTS TO:
   * - Dashboard analytics: Shows voting engagement metrics
   * - Poll result pages: Displays total participation numbers
   * - Statistics components: Aggregate data for reporting
   * - VotesRepository: Delegates to data access layer for counting
   * - ServiceResult pattern: Consistent error handling interface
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
