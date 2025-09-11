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
   * WHY: Differentiates between network connectivity issues and actual authentication failures.
   * This is critical for the polling app's UX - users shouldn't see "authentication failed"
   * when their internet is down. Network errors need graceful handling to maintain app stability.
   *
   * CONTEXT: Works with Supabase auth responses and general network errors. The polling app
   * relies heavily on real-time data, so network issues are common and need special handling.
   *
   * ASSUMPTIONS:
   * - Network errors contain predictable patterns in message/code
   * - Error objects may have nested 'cause' properties
   * - Unknown error types should be handled gracefully
   *
   * EDGE CASES:
   * - Malformed error objects without message/code properties
   * - Custom error types that don't follow standard patterns
   * - Network errors that don't match known patterns (returns false for safety)
   *
   * CONNECTS TO:
   * - getCurrentUser(): Uses this to determine error type for proper user messaging
   * - NetworkError class: Determines when to throw NetworkError vs AuthenticationError
   * - Poll creation/voting: Prevents auth errors when network is unstable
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
   * WHY: Central authentication check for the entire polling app. Every protected action
   * (creating polls, voting, dashboard access) depends on this method. It's the security
   * gatekeeper that ensures only authenticated users can perform sensitive operations.
   *
   * CONTEXT: Uses Supabase session management with server-side cookies. This method is called
   * by server actions, dashboard components, and poll operations. It's the bridge between
   * Supabase auth and the app's business logic.
   *
   * ASSUMPTIONS:
   * - Supabase client is properly configured with valid credentials
   * - Session cookies are accessible in server components
   * - User object from Supabase contains 'id' and optionally 'email'
   * - Network connectivity exists (handles gracefully if not)
   *
   * EDGE CASES:
   * - Network connectivity issues -> throws NetworkError for graceful handling
   * - Expired/invalid sessions -> throws AuthenticationError for redirect to login
   * - Malformed user data -> wrapped as AuthenticationError
   * - Supabase service outages -> detected as network error
   *
   * CONNECTS TO:
   * - Poll creation: Validates user before allowing poll creation
   * - Voting system: Ensures only authenticated users can vote
   * - Dashboard: Displays user-specific data and controls
   * - Server actions: All protected routes use this for authorization
   * - Error boundaries: NetworkError/AuthenticationError trigger different UI responses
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
   *
   * WHY: Non-destructive authentication check for UI components that need to adapt
   * based on auth status without breaking the user experience. Critical for conditional
   * rendering (show login vs dashboard, voting buttons vs login prompts).
   *
   * CONTEXT: Used by navigation components, poll cards, and conditional UI elements.
   * Unlike getCurrentUser(), this won't throw exceptions that could crash components.
   * Perfect for React components that need auth-aware rendering.
   *
   * ASSUMPTIONS:
   * - Calling components can handle null return value (uncertain state)
   * - UI should degrade gracefully when auth status is uncertain
   * - Network issues are temporary and shouldn't break the interface
   *
   * EDGE CASES:
   * - Network errors -> returns null (uncertain state, show offline indicator)
   * - Authentication errors -> returns false (definitely not authenticated)
   * - Successful auth -> returns true (proceed with authenticated UI)
   *
   * RETURN VALUES:
   * - true: User is definitely authenticated
   * - false: User is definitely not authenticated
   * - null: Cannot determine due to network issues (show offline state)
   *
   * CONNECTS TO:
   * - Navigation components: Show different menus based on auth status
   * - Poll components: Show vote buttons vs login prompts
   * - Dashboard guards: Prevent access without breaking the app
   * - Offline handling: Null state triggers offline UI modes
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
   *
   * WHY: Lightweight method to get user identifier for operations that don't require
   * full user details. Common pattern in the polling app where we only need the user ID
   * for ownership checks, voting records, and data filtering.
   *
   * CONTEXT: Used by poll filtering (show user's polls), vote tracking, and ownership
   * validation. Avoids the overhead of full user object when only ID is needed.
   * Network errors are logged but don't throw to maintain app stability.
   *
   * ASSUMPTIONS:
   * - Calling code can handle null return values appropriately
   * - User ID is sufficient for most ownership and filtering operations
   * - Network errors should be logged but not break the flow
   *
   * EDGE CASES:
   * - Network errors -> logs warning, returns null (graceful degradation)
   * - Unauthenticated users -> returns null (expected behavior)
   * - Malformed user data -> returns null (safe fallback)
   *
   * CONNECTS TO:
   * - Dashboard filtering: Separate user's polls from others
   * - Vote ownership: Track which polls user has voted on
   * - Poll ownership: Determine if user can edit/delete polls
   * - Analytics: Associate actions with user IDs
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
   *
   * WHY: Hybrid approach between getCurrentUser() and isAuthenticated(). Provides full
   * user details when available but doesn't crash on network issues. Essential for
   * components that need user data but must remain functional during connectivity problems.
   *
   * CONTEXT: Used by dashboard components that display user email/details, profile
   * components, and any UI that benefits from user data but can function without it.
   * Bridges the gap between strict authentication and graceful degradation.
   *
   * ASSUMPTIONS:
   * - Components calling this can handle null returns gracefully
   * - Network issues are temporary and should be logged but not displayed to users
   * - Authentication errors still need to be thrown (user should log in)
   *
   * EDGE CASES:
   * - Network errors -> logs warning, returns null (show placeholder/offline state)
   * - Authentication errors -> still throws (redirect to login required)
   * - Valid user -> returns full user object (normal operation)
   *
   * BEHAVIOR DIFFERENCES:
   * - vs getCurrentUser(): Doesn't throw on network errors
   * - vs isAuthenticated(): Returns full user object, not just boolean
   * - vs getUserId(): Returns complete user data, not just ID
   *
   * CONNECTS TO:
   * - Dashboard headers: Show user email or placeholder
   * - Profile components: Display user info with fallback states
   * - Navigation: Show user context without breaking on network issues
   * - Offline-capable components: Maintain functionality during outages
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
 * WHY: Centralizes the complex setup of Supabase client with proper server-side
 * configuration. The polling app uses server components and actions extensively,
 * requiring properly configured Supabase clients with cookie handling for sessions.
 *
 * CONTEXT: Used by all server actions, page components, and API routes that need
 * authentication. Ensures consistent Supabase configuration across the application.
 * The async nature handles the Next.js cookie setup required for SSR.
 *
 * ASSUMPTIONS:
 * - createServerComponentClient() is properly configured with environment variables
 * - Server-side rendering context is available for cookie access
 * - Supabase project is active and accessible
 *
 * EDGE CASES:
 * - Missing environment variables -> Supabase client will fail to initialize
 * - Server context issues -> Cookie handling may fail
 * - Supabase service outages -> Subsequent auth calls will fail gracefully
 *
 * CONNECTS TO:
 * - Every server action that needs authentication
 * - Dashboard page authentication checks
 * - Poll creation and voting operations
 * - Protected route middleware
 * - API routes requiring user context
 */
export async function createAuthService(): Promise<AuthService> {
  const supabase = await createServerComponentClient();
  return new AuthService(supabase);
}
