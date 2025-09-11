/**
 * Poll Options Repository
 * Data access layer for poll options and voting operations
 */

import { DatabaseService } from '../services/database.service';

export interface PollOptionCreateData {
  poll_id: string;
  text: string;
  votes?: number;
}

export interface PollOptionUpdateData {
  text?: string;
  votes?: number;
}

export class PollOptionsRepository {
  /**
   * Create poll options in batch
   */
  static async createBatch(options: PollOptionCreateData[]): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client.from('poll_options').insert(options);

    if (error) {
      throw new Error(`Failed to create poll options: ${error.message}`);
    }
  }

  /**
   * Get options for a poll
   */
  static async getByPollId(
    pollId: string
  ): Promise<{ id: string; text: string; votes: number }[]> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('poll_options')
      .select('id, text, votes')
      .eq('poll_id', pollId);

    if (error) {
      throw new Error(`Failed to fetch poll options: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update option text
   */
  static async updateText(optionId: string, text: string): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client
      .from('poll_options')
      .update({ text })
      .eq('id', optionId);

    if (error) {
      throw new Error(`Failed to update option: ${error.message}`);
    }
  }

  /**
   * Increment vote count
   */
  static async incrementVotes(optionId: string): Promise<void> {
    const client = await DatabaseService.getClient();

    // First get current count
    const { data: option, error: fetchError } = await client
      .from('poll_options')
      .select('votes')
      .eq('id', optionId)
      .single();

    if (fetchError || !option) {
      throw new Error(
        `Failed to fetch option for vote update: ${fetchError?.message}`
      );
    }

    // Then update with incremented count
    const { error: updateError } = await client
      .from('poll_options')
      .update({ votes: option.votes + 1 })
      .eq('id', optionId);

    if (updateError) {
      throw new Error(`Failed to update vote count: ${updateError.message}`);
    }
  }

  /**
   * Delete options by IDs
   */
  static async deleteByIds(optionIds: string[]): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client
      .from('poll_options')
      .delete()
      .in('id', optionIds);

    if (error) {
      throw new Error(`Failed to delete options: ${error.message}`);
    }
  }

  /**
   * Delete all options for a poll
   */
  static async deleteByPollId(pollId: string): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client
      .from('poll_options')
      .delete()
      .eq('poll_id', pollId);

    if (error) {
      throw new Error(`Failed to delete poll options: ${error.message}`);
    }
  }
}
