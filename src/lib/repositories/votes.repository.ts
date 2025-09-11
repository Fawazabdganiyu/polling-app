/**
 * Votes Repository
 * Data access layer for voting operations
 */

import { DatabaseService } from '../services/database.service';

export interface VoteCreateData {
  poll_id: string;
  option_id: string;
  user_id: string;
}

export class VotesRepository {
  /**
   * Create a new vote
   */
  static async create(voteData: VoteCreateData): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client.from('votes').insert(voteData);

    if (error) {
      throw new Error(`Failed to submit vote: ${error.message}`);
    }
  }

  /**
   * Check if user has voted on a poll
   */
  static async hasUserVoted(pollId: string, userId: string): Promise<boolean> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('votes')
      .select('id')
      .eq('poll_id', pollId)
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Failed to check user vote: ${error.message}`);
    }

    return !!data;
  }

  /**
   * Get user's vote for a poll
   */
  static async getUserVote(
    pollId: string,
    userId: string
  ): Promise<{ option_id: string } | null> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('votes')
      .select('option_id')
      .eq('poll_id', pollId)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // No vote found
      }
      throw new Error(`Failed to get user vote: ${error.message}`);
    }

    return data;
  }

  /**
   * Get vote count for a poll
   */
  static async getVoteCountByPoll(pollId: string): Promise<number> {
    const client = await DatabaseService.getClient();
    const { count, error } = await client
      .from('votes')
      .select('*', { count: 'exact', head: true })
      .eq('poll_id', pollId);

    if (error) {
      throw new Error(`Failed to get vote count: ${error.message}`);
    }

    return count || 0;
  }

  /**
   * Get vote count for an option
   */
  static async getVoteCountByOption(optionId: string): Promise<number> {
    const client = await DatabaseService.getClient();
    const { count, error } = await client
      .from('votes')
      .select('*', { count: 'exact', head: true })
      .eq('option_id', optionId);

    if (error) {
      throw new Error(`Failed to get option vote count: ${error.message}`);
    }

    return count || 0;
  }

  /**
   * Delete votes for a poll (for cleanup)
   */
  static async deleteByPollId(pollId: string): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client.from('votes').delete().eq('poll_id', pollId);

    if (error) {
      throw new Error(`Failed to delete poll votes: ${error.message}`);
    }
  }
}
