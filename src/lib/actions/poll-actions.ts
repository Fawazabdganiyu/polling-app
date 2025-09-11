"use server";

import {
  createAuthService,
  NetworkError,
  AuthenticationError,
} from "@/lib/services/auth.service";
import { PollService } from "@/lib/services/poll.service";
import { VotingService } from "@/lib/services/voting.service";
import { ValidationService } from "@/lib/services/validation.service";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

// ============================================================================
// SERVER ACTIONS - Clean and focused on Next.js specific concerns
// ============================================================================

/**
 * Server action for creating a new poll with authentication and validation
 *
 * WHY: Core functionality of the polling app - enables authenticated users to create
 * polls for community voting. This is the primary content creation mechanism that
 * drives user engagement and provides the foundation for the voting ecosystem.
 *
 * CONTEXT: Called from poll creation forms via form submission. Integrates multiple
 * services (auth, validation, database) to ensure secure poll creation. Part of the
 * complete poll lifecycle from creation to voting to results.
 *
 * ASSUMPTIONS:
 * - FormData contains valid poll data (title, description, options)
 * - User is authenticated (checked during execution)
 * - Poll options are provided as JSON string in FormData
 * - Network connectivity exists for database operations
 *
 * EDGE CASES:
 * - Unauthenticated user -> throws AuthenticationError, redirects to login
 * - Network issues -> throws NetworkError with user-friendly message
 * - Invalid poll data -> throws validation error with specific issue
 * - Database constraints -> throws error caught by form error boundaries
 * - Duplicate poll titles -> handled by database/validation layer
 *
 * FLOW:
 * 1. Authenticate user via AuthService
 * 2. Validate and process form data via PollService
 * 3. Create poll and options in database transaction
 * 4. Revalidate dashboard cache for immediate UI update
 * 5. Redirect to newly created poll page
 *
 * CONNECTS TO:
 * - Poll creation forms: Receives form submissions with poll data
 * - Dashboard: Revalidated to show new poll immediately
 * - Poll detail page: Redirects to new poll for immediate feedback
 * - AuthService: Validates user authentication before proceeding
 * - PollService: Handles business logic and database operations
 * - Error boundaries: Form-level error handling for user feedback
 */
export async function createPoll(formData: FormData): Promise<void> {
  try {
    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    const result = await PollService.createPoll(formData, user.id);

    if (!result.success) {
      throw new Error(result.error);
    }

    revalidatePath("/dashboard");
    redirect(`/polls/${result.data!.pollId}`);
  } catch (error) {
    if (error instanceof NetworkError) {
      throw new Error(
        "Unable to create poll due to network connectivity issues. Please check your internet connection and try again.",
      );
    }
    if (error instanceof AuthenticationError) {
      throw new Error("Authentication failed. Please sign in again.");
    }
    throw error instanceof Error ? error : new Error("Failed to create poll");
  }
}

/**
 * Server action to retrieve all polls for public display
 *
 * WHY: Provides the data foundation for the main polls listing page where users
 * discover and browse available polls. Essential for community engagement and
 * poll visibility across the platform.
 *
 * CONTEXT: Used by the polls listing page (/polls) to display all available polls
 * to users. No authentication required as this shows public poll data. Transforms
 * database format to component-friendly format for consistent UI rendering.
 *
 * ASSUMPTIONS:
 * - Database is accessible and responsive
 * - PollService returns data in PollWithOptions format
 * - Calling components can handle the returned poll array
 * - Network connectivity exists for database queries
 *
 * EDGE CASES:
 * - Database connection issues -> throws Error, caught by error boundaries
 * - Empty poll list -> returns empty array, handled by UI components
 * - Large number of polls -> no pagination implemented, could cause performance issues
 * - Invalid poll data -> PollService handles data validation
 *
 * FLOW:
 * 1. Call PollService.getAllPolls() for database query
 * 2. Check service result for success/failure
 * 3. Return poll data array or throw error
 * 4. Calling component transforms data for UI compatibility
 *
 * CONNECTS TO:
 * - Polls listing page: Primary data source for poll discovery
 * - PollService: Delegates to service layer for business logic
 * - PollCard components: Data flows to individual poll displays
 * - Error boundaries: Service errors caught at component level
 * - Data transformation: Used with transformPollWithOptionsToPoll utility
 */
export async function getPolls() {
  const result = await PollService.getAllPolls();

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data!;
}

/**
 * Server action to retrieve polls created by a specific user
 *
 * WHY: Enables user-specific poll management in dashboard and profile areas.
 * Critical for poll ownership, editing capabilities, and user content management.
 * Supports the "My Polls" functionality that users need to track their content.
 *
 * CONTEXT: Called by dashboard components to show user's created polls, enabling
 * poll management actions like editing, deleting, and viewing statistics.
 * Filtered results ensure users only see polls they own and can modify.
 *
 * ASSUMPTIONS:
 * - userId parameter is valid and properly formatted
 * - User exists in the system (validation happens at service layer)
 * - Polls have proper ownership tracking via created_by field
 * - Network connectivity exists for database operations
 *
 * EDGE CASES:
 * - Invalid userId format -> ValidationService throws descriptive error
 * - Non-existent user -> returns empty array (user has no polls)
 * - Database issues -> throws Error for component error handling
 * - User with no polls -> returns empty array, handled by UI
 *
 * FLOW:
 * 1. Validate userId format via ValidationService
 * 2. Query user's polls via PollService
 * 3. Return filtered poll array or throw service errors
 * 4. Component uses data for user-specific poll management
 *
 * CONNECTS TO:
 * - Dashboard components: Shows user's poll collection
 * - Poll management UI: Enables edit/delete actions
 * - ValidationService: Ensures userId parameter integrity
 * - PollService: Delegates database operations and filtering
 * - Error boundaries: Handles validation and service errors
 */
export async function getUserPolls(userId: string) {
  ValidationService.validateUserId(userId);

  const result = await PollService.getUserPolls(userId);

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data!;
}

/**
 * Server action to retrieve a specific poll by its unique identifier
 *
 * WHY: Core data retrieval for poll detail pages, voting interfaces, and poll
 * management operations. Enables users to view, vote on, edit, and analyze
 * individual polls throughout the application.
 *
 * CONTEXT: Used by poll detail pages ([id]/page.tsx), edit forms, voting components,
 * and any UI that needs complete poll information including options and metadata.
 * Returns null for non-existent polls to trigger 404 handling.
 *
 * ASSUMPTIONS:
 * - pollId parameter is a valid UUID or poll identifier format
 * - Poll may or may not exist (graceful null handling)
 * - Database relationships (poll_options) are properly maintained
 * - Network connectivity exists for database queries
 *
 * EDGE CASES:
 * - Invalid pollId format -> ValidationService throws format error
 * - Non-existent poll -> returns null, triggers 404 in components
 * - Deleted poll -> returns null, proper error handling needed
 * - Database corruption -> throws Error, caught by error boundaries
 * - Poll without options -> service handles gracefully
 *
 * FLOW:
 * 1. Validate pollId format via ValidationService
 * 2. Query poll data including options via PollService
 * 3. Return poll object or null for non-existent polls
 * 4. Components handle null for 404/not found scenarios
 *
 * CONNECTS TO:
 * - Poll detail pages: Primary data source for individual poll display
 * - Voting components: Provides poll options for vote submission
 * - Edit forms: Pre-populates form data for poll modifications
 * - ValidationService: Ensures pollId parameter integrity
 * - PollService: Delegates complex poll retrieval with relationships
 * - 404 handling: Null return triggers not found behavior
 */
export async function getPollById(id: string) {
  ValidationService.validatePollId(id);

  const result = await PollService.getPollById(id);

  if (!result.success) {
    throw new Error(result.error);
  }

  return result.data;
}

/**
 * Server action to delete a poll with ownership verification
 *
 * WHY: Enables poll creators to remove their content, supporting content lifecycle
 * management and user control over their created polls. Critical for user autonomy
 * and content management in the polling platform.
 *
 * CONTEXT: Called from dashboard delete buttons and poll management interfaces.
 * Includes ownership verification to ensure only poll creators can delete their
 * polls. Part of complete CRUD operations for poll management.
 *
 * ASSUMPTIONS:
 * - pollId and userId parameters are valid and properly formatted
 * - User making request owns the poll (verified by service layer)
 * - Poll exists and is accessible for deletion
 * - Database supports cascading deletes for related data (votes, options)
 *
 * EDGE CASES:
 * - Invalid pollId/userId format -> ValidationService throws format error
 * - Non-existent poll -> service returns appropriate error message
 * - Unauthorized deletion attempt -> service blocks with ownership error
 * - Poll with active votes -> deletion proceeds (destructive operation)
 * - Concurrent deletion requests -> database handles race conditions
 *
 * FLOW:
 * 1. Validate pollId and userId parameters
 * 2. Delegate to PollService for ownership check and deletion
 * 3. Return service result (success/failure with error message)
 * 4. Calling component handles result for UI feedback
 *
 * CONNECTS TO:
 * - Dashboard delete buttons: Triggered by user delete actions
 * - PollService: Handles ownership verification and database deletion
 * - ValidationService: Ensures parameter integrity before processing
 * - Database cascading: Automatically removes related votes and options
 * - UI feedback: Service result drives success/error messaging
 */
export async function deletePoll(pollId: string, userId: string) {
  ValidationService.validatePollId(pollId);
  ValidationService.validateUserId(userId);

  return PollService.deletePoll(pollId, userId);
}

/**
 * Server action to update poll content with authentication and ownership verification
 *
 * WHY: Enables poll creators to modify their polls after creation, supporting
 * content refinement, correction of errors, and poll lifecycle management.
 * Essential for maintaining poll quality and creator control.
 *
 * CONTEXT: Called from poll edit forms with updated poll data. Integrates
 * authentication, ownership verification, validation, and database updates
 * in a secure transaction. Redirects to dashboard on successful update.
 *
 * ASSUMPTIONS:
 * - pollId and userId are valid and properly formatted
 * - User owns the poll being updated (verified by service)
 * - Update data contains valid poll structure with options
 * - Poll exists and is accessible for modification
 *
 * EDGE CASES:
 * - Invalid parameters -> ValidationService throws descriptive errors
 * - Unauthorized update -> service blocks with ownership error
 * - Non-existent poll -> service returns not found error
 * - Invalid update data -> validation throws specific field errors
 * - Concurrent updates -> database handles with appropriate locking
 * - Option deletion -> removes options no longer in update data
 *
 * FLOW:
 * 1. Validate pollId, userId, and update data structure
 * 2. Delegate to PollService for ownership check and update processing
 * 3. Service handles poll updates and option modifications atomically
 * 4. Revalidate dashboard cache for immediate UI reflection
 * 5. Redirect to dashboard for user feedback and navigation
 *
 * CONNECTS TO:
 * - Poll edit forms: Receives form submissions with updated data
 * - Dashboard: Redirects after successful update
 * - PollService: Handles complex update logic and database operations
 * - ValidationService: Ensures all parameters and data are valid
 * - Cache revalidation: Updates dashboard to reflect changes immediately
 */
export async function updatePoll(
  pollId: string,
  userId: string,
  data: {
    title: string;
    question: string;
    description?: string;
    options: { id?: string; text: string }[];
    is_active: boolean;
  },
): Promise<void> {
  try {
    ValidationService.validatePollId(pollId);
    ValidationService.validateUserId(userId);
    ValidationService.validateUpdatePollData(data);

    const result = await PollService.updatePoll(pollId, userId, data);

    if (!result.success) {
      throw new Error(result.error);
    }

    redirect("/dashboard");
  } catch (error) {
    throw error instanceof Error ? error : new Error("Failed to update poll");
  }
}

/**
 * Server action to check if a user has already voted on a specific poll
 *
 * WHY: Prevents duplicate voting and enables conditional UI rendering based on
 * vote status. Critical for voting system integrity and user experience
 * optimization (show results vs voting interface).
 *
 * CONTEXT: Used by voting components to determine whether to show vote buttons
 * or poll results. Supports the one-vote-per-user rule and enables different
 * UI states based on user participation history.
 *
 * ASSUMPTIONS:
 * - pollId parameter is valid (validated before processing)
 * - userId is optional (unauthenticated users haven't voted)
 * - Vote tracking is accurate in the database
 * - Network connectivity exists for database queries
 *
 * EDGE CASES:
 * - Invalid pollId -> ValidationService throws format error
 * - Unauthenticated user (no userId) -> returns false (can't have voted)
 * - Non-existent poll -> voting service handles gracefully
 * - Database inconsistency -> returns false for safety
 * - Network issues -> throws error, handled by calling components
 *
 * FLOW:
 * 1. Validate pollId parameter format
 * 2. Delegate to VotingService for vote existence check
 * 3. Return boolean indicating vote status
 * 4. Components use result for conditional rendering decisions
 *
 * CONNECTS TO:
 * - Voting components: Determines UI state (vote buttons vs results)
 * - Poll detail pages: Shows appropriate interface based on vote status
 * - VotingService: Delegates to voting business logic layer
 * - ValidationService: Ensures pollId parameter integrity
 * - Conditional rendering: Boolean result drives UI decisions
 */
export async function checkUserVote(
  pollId: string,
  userId?: string,
): Promise<boolean> {
  ValidationService.validatePollId(pollId);
  return VotingService.checkUserVote(pollId, userId);
}

/**
 * Server action to submit a user vote for a poll option with authentication
 *
 * WHY: Core voting functionality that enables user participation in polls.
 * The primary interaction mechanism that drives poll engagement and data
 * collection. Includes authentication, validation, and duplicate prevention.
 *
 * CONTEXT: Called from voting forms and poll interaction components when users
 * select and submit their vote choice. Integrates authentication checking,
 * vote validation, and database updates with comprehensive error handling.
 *
 * ASSUMPTIONS:
 * - pollId and optionId parameters are valid and properly formatted
 * - User is authenticated (checked during execution)
 * - Poll exists and is active for voting
 * - Option belongs to the specified poll
 * - User hasn't already voted on this poll
 *
 * EDGE CASES:
 * - Unauthenticated user -> returns AuthenticationError message
 * - Network issues -> returns user-friendly connectivity error
 * - Invalid parameters -> ValidationService throws format errors
 * - Duplicate vote attempt -> VotingService prevents with error message
 * - Inactive poll -> voting service blocks with status error
 * - Non-existent poll/option -> service returns not found error
 *
 * FLOW:
 * 1. Validate pollId and optionId parameters
 * 2. Authenticate user via AuthService
 * 3. Delegate vote submission to VotingService
 * 4. Service handles business logic (duplicate prevention, poll status)
 * 5. Update vote counts and revalidate poll page
 * 6. Return success result or detailed error message
 *
 * CONNECTS TO:
 * - Voting forms: Receives vote submissions from user interactions
 * - Poll detail pages: Revalidated to show updated results immediately
 * - AuthService: Validates user authentication before vote processing
 * - VotingService: Handles complex voting business logic and rules
 * - ValidationService: Ensures parameter integrity before processing
 * - Error handling: Comprehensive error messages for different failure modes
 */
export async function submitVote(pollId: string, optionId: string) {
  try {
    ValidationService.validatePollId(pollId);
    ValidationService.validateOptionId(optionId);

    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    return VotingService.submitVote(pollId, optionId, user.id);
  } catch (error) {
    let errorMessage = "Failed to submit vote";

    if (error instanceof NetworkError) {
      errorMessage =
        "Unable to submit vote due to network connectivity issues. Please check your internet connection and try again.";
    } else if (error instanceof AuthenticationError) {
      errorMessage = "Authentication failed. Please sign in to vote.";
    } else if (error instanceof Error) {
      errorMessage = error.message;
    }

    return {
      success: false,
      error: errorMessage,
    };
  }
}
