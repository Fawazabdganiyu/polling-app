/**
 * Poll Service
 * Business logic layer for poll operations
 */

import {
  PollRepository,
  type PollWithOptions,
} from '../repositories/poll.repository';
import {
  PollOptionsRepository,
  type PollOptionCreateData,
} from '../repositories/poll-options.repository';
import { VotesRepository } from '../repositories/votes.repository';
import { validatePollData } from '../poll-utils';
import { revalidatePath } from 'next/cache';

export interface ServiceResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface UpdatePollRequest {
  title: string;
  question: string;
  description?: string;
  options: { id?: string; text: string }[];
  is_active: boolean;
}

export class PollService {
  /**
   * Create a new poll with options
   */
  static async createPoll(
    formData: FormData,
    userId: string
  ): Promise<ServiceResult<{ pollId: string }>> {
    try {
      // Validate input data
      const pollData = validatePollData(formData);

      // Create the poll
      const poll = await PollRepository.create({
        title: pollData.title,
        description: pollData.description || null,
        question: pollData.title, // Using title as question for now
        created_by: userId,
        is_active: true,
      });

      // Create poll options
      const optionInserts: PollOptionCreateData[] = pollData.options.map(
        (option) => ({
          poll_id: poll.id,
          text: option,
          votes: 0,
        })
      );

      await PollOptionsRepository.createBatch(optionInserts);

      return { success: true, data: { pollId: poll.id } };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create poll',
      };
    }
  }

  /**
   * Get all polls
   */
  static async getAllPolls(): Promise<ServiceResult<PollWithOptions[]>> {
    try {
      const polls = await PollRepository.getAll();
      return { success: true, data: polls };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch polls',
      };
    }
  }

  /**
   * Get user's polls
   */
  static async getUserPolls(
    userId: string
  ): Promise<ServiceResult<PollWithOptions[]>> {
    try {
      const polls = await PollRepository.getByUserId(userId);
      return { success: true, data: polls };
    } catch (error) {
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to fetch user polls',
      };
    }
  }

  /**
   * Get poll by ID
   */
  static async getPollById(
    id: string
  ): Promise<ServiceResult<PollWithOptions | null>> {
    try {
      const poll = await PollRepository.getById(id);
      return { success: true, data: poll };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch poll',
      };
    }
  }

  /**
   * Delete a poll (with ownership check)
   */
  static async deletePoll(
    pollId: string,
    userId: string
  ): Promise<ServiceResult<void>> {
    try {
      // Verify ownership
      const pollInfo = await PollRepository.getBasicInfo(pollId);
      if (!pollInfo) {
        return { success: false, error: 'Poll not found' };
      }

      if (pollInfo.created_by !== userId) {
        return {
          success: false,
          error: 'Unauthorized: You can only delete your own polls',
        };
      }

      await PollRepository.delete(pollId, userId);
      revalidatePath('/dashboard');

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete poll',
      };
    }
  }

  /**
   * Update a poll (with ownership check)
   */
  static async updatePoll(
    pollId: string,
    userId: string,
    updateData: UpdatePollRequest
  ): Promise<ServiceResult<void>> {
    try {
      // Verify ownership
      const pollInfo = await PollRepository.getBasicInfo(pollId);
      if (!pollInfo) {
        return { success: false, error: 'Poll not found' };
      }

      if (pollInfo.created_by !== userId) {
        return {
          success: false,
          error: 'Unauthorized: You can only edit your own polls',
        };
      }

      // Update the poll
      await PollRepository.update(pollId, {
        title: updateData.title,
        question: updateData.question,
        description: updateData.description,
        is_active: updateData.is_active,
        updated_at: new Date().toISOString(),
      });

      // Handle poll options updates
      await this.updatePollOptions(pollId, updateData.options);

      revalidatePath('/dashboard');
      revalidatePath(`/polls/${pollId}`);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update poll',
      };
    }
  }

  /**
   * Handle poll options updates
   */
  private static async updatePollOptions(
    pollId: string,
    newOptions: { id?: string; text: string }[]
  ): Promise<void> {
    // Get existing options
    const existingOptions = await PollOptionsRepository.getByPollId(pollId);
    const existingOptionIds = existingOptions.map((opt) => opt.id);
    const updatedOptionIds = newOptions
      .filter((opt) => opt.id)
      .map((opt) => opt.id!);

    // Delete removed options
    const optionsToDelete = existingOptionIds.filter(
      (id) => !updatedOptionIds.includes(id)
    );
    if (optionsToDelete.length > 0) {
      await PollOptionsRepository.deleteByIds(optionsToDelete);
    }

    // Update existing and create new options
    for (const option of newOptions) {
      if (option.id) {
        // Update existing option
        await PollOptionsRepository.updateText(option.id, option.text);
      } else {
        // Create new option
        await PollOptionsRepository.createBatch([
          {
            poll_id: pollId,
            text: option.text,
            votes: 0,
          },
        ]);
      }
    }
  }

  /**
   * Check if user has voted on a poll
   */
  static async checkUserVote(
    pollId: string,
    userId?: string
  ): Promise<boolean> {
    if (!userId) return false;

    try {
      return await VotesRepository.hasUserVoted(pollId, userId);
    } catch {
      return false;
    }
  }
}
