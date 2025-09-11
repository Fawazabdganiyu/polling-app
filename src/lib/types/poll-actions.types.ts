/**
 * Types for Poll Actions
 * Separate file for types since server actions can only export async functions
 */

// Re-export types from repositories and services
export type {
  PollWithOptions,
  PollOption,
} from '@/lib/repositories/poll.repository';

export type { ServiceResult } from '@/lib/services/poll.service';
export type { AuthenticatedUser } from '@/lib/services/auth.service';

// Common result type for server actions
export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
