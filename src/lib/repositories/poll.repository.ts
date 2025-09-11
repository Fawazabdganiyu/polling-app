/**
 * Poll Repository
 * Data access layer specifically for poll-related database operations
 */

import { DatabaseService } from '../services/database.service';

export interface PollOption {
  id: string;
  text: string;
  votes: number;
}

export interface PollWithOptions {
  id: string;
  title: string;
  question: string;
  description?: string | null;
  created_by: string;
  is_active: boolean;
  created_at: string;
  poll_options: PollOption[];
}

export interface PollCreateData {
  title: string;
  description?: string | null;
  question: string;
  created_by: string;
  is_active?: boolean;
}

export interface PollUpdateData {
  title?: string;
  question?: string;
  description?: string | null;
  is_active?: boolean;
  updated_at?: string;
}

export class PollRepository {
  /**
   * Create a new poll
   */
  static async create(pollData: PollCreateData): Promise<{ id: string }> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('polls')
      .insert(pollData)
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create poll: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all polls with options
   */
  static async getAll(): Promise<PollWithOptions[]> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('polls')
      .select(
        `
        id,
        title,
        question,
        description,
        created_by,
        is_active,
        created_at,
        poll_options(id, text, votes)
      `
      )
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch polls: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get polls by user ID
   */
  static async getByUserId(userId: string): Promise<PollWithOptions[]> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('polls')
      .select(
        `
        id,
        title,
        question,
        description,
        created_by,
        is_active,
        created_at,
        poll_options(id, text, votes)
      `
      )
      .eq('created_by', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch user polls: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get poll by ID
   */
  static async getById(id: string): Promise<PollWithOptions | null> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('polls')
      .select(
        `
        id,
        title,
        question,
        description,
        created_by,
        is_active,
        created_at,
        poll_options(id, text, votes)
      `
      )
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Poll not found
      }
      throw new Error(`Failed to fetch poll: ${error.message}`);
    }

    return data;
  }

  /**
   * Get basic poll info (for ownership checks)
   */
  static async getBasicInfo(
    id: string
  ): Promise<{ created_by: string; is_active: boolean } | null> {
    const client = await DatabaseService.getClient();
    const { data, error } = await client
      .from('polls')
      .select('created_by, is_active')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to fetch poll info: ${error.message}`);
    }

    return data;
  }

  /**
   * Update poll
   */
  static async update(id: string, updates: PollUpdateData): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client.from('polls').update(updates).eq('id', id);

    if (error) {
      throw new Error(`Failed to update poll: ${error.message}`);
    }
  }

  /**
   * Delete poll
   */
  static async delete(id: string, userId: string): Promise<void> {
    const client = await DatabaseService.getClient();
    const { error } = await client
      .from('polls')
      .delete()
      .eq('id', id)
      .eq('created_by', userId);

    if (error) {
      throw new Error(`Failed to delete poll: ${error.message}`);
    }
  }
}
