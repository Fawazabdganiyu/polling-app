/**
 * Authentication Service
 * Handles all user authentication operations
 */

import { createServerComponentClient } from "@/lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuthenticatedUser {
  id: string;
  email?: string;
}

export class AuthenticationError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class NetworkError extends Error {
  constructor(
    message: string,
    public cause?: Error,
  ) {
    super(message);
    this.name = "NetworkError";
    this.cause = cause;
  }
}

export class AuthService {
  constructor(private supabase: SupabaseClient) {}

  /**
   * Check if an error is network-related
   *
   * WHY: Differentiates network issues from auth failures for better UX.
   * CONNECTS TO: getCurrentUser(), NetworkError class, poll creation/voting.
   */
  private isNetworkError(error: unknown): boolean {
    // Check for common network error patterns
    const networkErrorPatterns = [
      "fetch failed",
      "UND_ERR_SOCKET",
      "other side closed",
      "network error",
      "connection error",
      "ECONNRESET",
      "ENOTFOUND",
      "ETIMEDOUT",
    ];

    // Type guards for error properties
    const errorMessage =
      error &&
      typeof error === "object" &&
      "message" in error &&
      typeof error.message === "string"
        ? error.message.toLowerCase()
        : "";
    const errorCode =
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : "";

    // Check cause property safely
    const cause =
      error && typeof error === "object" && "cause" in error
        ? error.cause
        : null;
    const causeMessage =
      cause &&
      typeof cause === "object" &&
      "message" in cause &&
      typeof cause.message === "string"
        ? cause.message.toLowerCase()
        : "";
    const causeCode =
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      typeof cause.code === "string"
        ? cause.code
        : "";

    return networkErrorPatterns.some(
      (pattern) =>
        errorMessage.includes(pattern.toLowerCase()) ||
        errorCode.includes(pattern) ||
        causeMessage.includes(pattern.toLowerCase()) ||
        causeCode.includes(pattern),
    );
  }

  /**
   * Get the currently authenticated user
   *
   * WHY: Security gatekeeper for protected actions (poll creation, voting).
   * CONNECTS TO: Server actions, Dashboard components.
   */
  async getCurrentUser(): Promise<AuthenticatedUser> {
    try {
      const {
        data: { user },
        error,
      } = await this.supabase.auth.getUser();

      if (error) {
        if (this.isNetworkError(error)) {
          throw new NetworkError(
            "Unable to verify authentication due to network connectivity issues. Please check your internet connection and try again.",
            error,
          );
        }
        throw new AuthenticationError(error.message, "AUTH_ERROR");
      }

      if (!user) {
        throw new AuthenticationError(
          "Authentication required",
          "AUTH_REQUIRED",
        );
      }

      return {
        id: user.id,
        email: user.email,
      };
    } catch (error) {
      // If it's already our custom error, re-throw it
      if (
        error instanceof AuthenticationError ||
        error instanceof NetworkError
      ) {
        throw error;
      }

      // Check if it's a network error
      if (this.isNetworkError(error)) {
        throw new NetworkError(
          "Unable to verify authentication due to network connectivity issues. Please check your internet connection and try again.",
          error as Error,
        );
      }

      // For other unexpected errors, wrap them as authentication errors
      throw new AuthenticationError(
        `Authentication check failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        "AUTH_ERROR",
      );
    }
  }

  /**
   * Check if user is authenticated without throwing
   * Returns null for network errors to avoid breaking the application
   *
   * WHY: For UI components to conditionally render elements without breaking the page.
   * CONNECTS TO: Navigation components, PollCard.
   */
  async isAuthenticated(): Promise<boolean | null> {
    try {
      await this.getCurrentUser();
      return true;
    } catch (error) {
      if (error instanceof NetworkError) {
        // Return null for network errors to indicate uncertain state
        return null;
      }
      return false;
    }
  }

  /**
   * Get user ID if authenticated, null otherwise
   * Returns null for both unauthenticated users and network errors
   *
   * WHY: Gets user ID for ownership checks and data filtering.
   * CONNECTS TO: Dashboard filtering, vote ownership, poll ownership, analytics.
   */
  async getUserId(): Promise<string | null> {
    try {
      const user = await this.getCurrentUser();
      return user.id;
    } catch (error) {
      // Log network errors for debugging but don't throw
      if (error instanceof NetworkError) {
        console.warn("Network error while getting user ID:", error.message);
      }
      return null;
    }
  }

  /**
   * Get current user with graceful error handling
   * Returns null for network errors instead of throwing
   *
   * WHY: Provides user data without crashing on network issues.
   * CONNECTS TO: Dashboard headers, profile components, navigation.
   */
  async getCurrentUserSafe(): Promise<AuthenticatedUser | null> {
    try {
      return await this.getCurrentUser();
    } catch (error) {
      if (error instanceof NetworkError) {
        console.warn(
          "Network error while getting current user:",
          error.message,
        );
        return null;
      }
      // Still throw authentication errors
      if (error instanceof AuthenticationError) {
        throw error;
      }
      return null;
    }
  }
}

/**
 * Factory function to create AuthService instance
 *
 * WHY: Centralizes Supabase client setup for server-side use.
 * CONNECTS TO: Server actions, dashboard, poll creation/voting, API routes.
 */
export async function createAuthService(): Promise<AuthService> {
  const supabase = await createServerComponentClient();
  return new AuthService(supabase);
}
