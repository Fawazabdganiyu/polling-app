/**
 * Database Service
 * Centralized data access layer for all database operations
 */

import { createServerComponentClient } from '@/lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

export class DatabaseError extends Error {
  constructor(
    message: string,
    public code: string,
    public originalError?: string
  ) {
    super(message);
    this.name = 'DatabaseError';
  }
}

export class DatabaseService {
  private static instance: SupabaseClient | null = null;

  /**
   * Get or create Supabase client instance (Singleton pattern)
   */
  static async getClient(): Promise<SupabaseClient> {
    if (!this.instance) {
      this.instance = await createServerComponentClient();
    }
    return this.instance;
  }

  /**
   * Execute a database operation with error handling
   */
  static async execute<T>(
    operation: (client: SupabaseClient) => Promise<{ data: T; error: unknown }>,
    errorMessage: string,
    errorCode: string
  ): Promise<T> {
    try {
      const client = await this.getClient();
      const { data, error } = await operation(client);

      if (error) {
        throw new DatabaseError(errorMessage, errorCode, String(error));
      }

      return data;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(errorMessage, errorCode, String(error));
    }
  }

  /**
   * Execute a database operation that may return null (like single record queries)
   */
  static async executeNullable<T>(
    operation: (
      client: SupabaseClient
    ) => Promise<{ data: T | null; error: unknown }>,
    errorMessage: string,
    errorCode: string,
    notFoundCode = 'PGRST116'
  ): Promise<T | null> {
    try {
      const client = await this.getClient();
      const { data, error } = await operation(client);

      if (error) {
        // Check if it's a "not found" error
        if (
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === notFoundCode
        ) {
          return null;
        }
        throw new DatabaseError(errorMessage, errorCode, String(error));
      }

      return data;
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error;
      }
      throw new DatabaseError(errorMessage, errorCode, String(error));
    }
  }

  /**
   * Reset singleton instance (useful for testing)
   */
  static resetInstance(): void {
    this.instance = null;
  }
}
