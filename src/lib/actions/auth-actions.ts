"use server";

import { createServerComponentClient } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/**
 * Server action for user authentication via email/password
 *
 * WHY: Primary authentication entry point for the polling app. Enables users to access
 * protected features like creating polls, voting, and dashboard management. Uses Supabase
 * auth with secure server-side session handling for persistent login state.
 *
 * CONTEXT: Called from login forms, triggered by form submissions. Integrates with Next.js
 * App Router server actions for seamless authentication flow. Establishes user session
 * that persists across page navigations and enables access to protected routes.
 *
 * ASSUMPTIONS:
 * - FormData contains valid 'email' and 'password' fields
 * - Supabase auth service is operational and properly configured
 * - User has a valid account in the Supabase auth system
 * - Browser supports cookies for session persistence
 *
 * EDGE CASES:
 * - Invalid credentials -> throws Error with Supabase message
 * - Network issues -> throws Error, caught by form error boundaries
 * - Already authenticated user -> overwrites existing session
 * - Disabled/unconfirmed accounts -> Supabase returns appropriate error
 *
 * FLOW:
 * 1. Extract credentials from form submission
 * 2. Authenticate with Supabase auth service
 * 3. On success: revalidate layout cache and redirect to dashboard
 * 4. On failure: throw error for form error handling
 *
 * CONNECTS TO:
 * - Login forms: Receives form submissions and handles authentication
 * - Dashboard: Redirects successful logins to user dashboard
 * - Protected routes: Establishes session for authorization checks
 * - Navigation: Triggers layout revalidation for updated auth state
 * - Error boundaries: Throws errors caught by form error handling
 */
export async function signIn(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Server action for user registration via email/password
 *
 * WHY: Enables new users to create accounts and join the polling community. Essential
 * for user onboarding flow, creating the foundation for poll creation, voting, and
 * dashboard access. Uses Supabase auth for secure account creation with email verification.
 *
 * CONTEXT: Called from registration forms during new user onboarding. Part of the
 * authentication flow that leads to email confirmation before full access. Creates
 * user records in Supabase auth system with proper security measures.
 *
 * ASSUMPTIONS:
 * - FormData contains valid 'email' and 'password' fields
 * - Email format is valid and deliverable for confirmation
 * - Password meets minimum security requirements
 * - Supabase email confirmation flow is configured properly
 *
 * EDGE CASES:
 * - Email already exists -> Supabase returns conflict error
 * - Invalid email format -> Supabase validation error
 * - Weak password -> Supabase security policy error
 * - Email delivery issues -> User won't receive confirmation
 * - Network issues -> throws Error for form handling
 *
 * FLOW:
 * 1. Extract email/password from form submission
 * 2. Create new user account via Supabase auth
 * 3. On success: revalidate layout and redirect with confirmation message
 * 4. On failure: throw error for form error handling
 * 5. User receives email confirmation link (handled by Supabase)
 *
 * CONNECTS TO:
 * - Registration forms: Handles new user account creation
 * - Email confirmation: Triggers Supabase email verification flow
 * - Login page: Redirects with confirmation message
 * - Dashboard: User gains access after email confirmation
 * - Error boundaries: Form error handling for registration issues
 */
export async function signUp(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/auth?message=Check your email to confirm your account");
}

/**
 * Server action for user logout and session termination
 *
 * WHY: Provides secure logout functionality to terminate user sessions and clear
 * authentication state. Critical for security, especially on shared devices, and
 * enables users to switch accounts or protect their polling activity.
 *
 * CONTEXT: Called from logout buttons in navigation, dashboard, or profile areas.
 * Clears server-side session cookies and invalidates authentication tokens.
 * Part of complete security lifecycle management in the polling app.
 *
 * ASSUMPTIONS:
 * - User has an active session to sign out from
 * - Supabase auth service is accessible for session termination
 * - Browser supports cookie manipulation for session clearing
 * - No sensitive operations are in progress that could be interrupted
 *
 * EDGE CASES:
 * - Already signed out user -> Supabase handles gracefully, no error
 * - Network issues during signout -> throws Error, but local session cleared
 * - Concurrent signout requests -> Supabase handles idempotently
 * - Session already expired -> No error, just clears local state
 *
 * FLOW:
 * 1. Call Supabase auth.signOut() to invalidate server session
 * 2. Clear authentication cookies and tokens
 * 3. Revalidate layout cache to update authentication state
 * 4. Redirect to home page for public access
 * 5. On error: throw for handling but session likely still cleared
 *
 * CONNECTS TO:
 * - Navigation components: Logout buttons trigger this action
 * - Dashboard: Provides secure exit from user area
 * - Home page: Redirects logged-out users to public area
 * - Layout cache: Updates to reflect unauthenticated state
 * - Protected routes: User loses access after logout
 */
export async function signOut() {
  const supabase = await createServerComponentClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/", "layout");
  redirect("/");
}

/**
 * Server action to retrieve current authenticated user information
 *
 * WHY: Provides user data for server components that need to display user information
 * or make user-specific decisions. Unlike the AuthService methods, this is a simple
 * server action that can be called directly from components for user data retrieval.
 *
 * CONTEXT: Used by server components that need user information for rendering decisions,
 * dashboard personalization, or user-specific content filtering. Provides direct access
 * to Supabase user object without going through the AuthService abstraction layer.
 *
 * ASSUMPTIONS:
 * - Server context allows Supabase client initialization
 * - User may or may not be authenticated (graceful handling)
 * - Calling components can handle null return values
 * - Network connectivity exists for Supabase communication
 *
 * EDGE CASES:
 * - Unauthenticated user -> returns null (expected behavior)
 * - Network/Supabase errors -> logs error, returns null (graceful degradation)
 * - Expired session -> returns null, user needs to re-authenticate
 * - Malformed user data -> logs error, returns null (safe fallback)
 *
 * FLOW:
 * 1. Initialize Supabase client with server component configuration
 * 2. Call getUser() to retrieve current authenticated user
 * 3. On success: return user object for component use
 * 4. On error: log error and return null for graceful handling
 *
 * CONNECTS TO:
 * - Server components: Direct user data access for rendering decisions
 * - Dashboard components: User-specific content and personalization
 * - Navigation: Conditional rendering based on user presence
 * - Profile areas: Display user information and settings
 * - Error logging: Captures auth issues for debugging
 */
export async function getUser() {
  const supabase = await createServerComponentClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    console.error("Error getting user:", error);
    return null;
  }

  return user;
}
