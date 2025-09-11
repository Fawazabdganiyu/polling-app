/**
 * Example demonstrating proper error handling for the AuthService
 * This shows how to handle different types of errors gracefully
 */

import {
  createAuthService,
  NetworkError,
  AuthenticationError,
} from "@/lib/services/auth.service";

/**
 * Example 1: Basic error handling with specific error types
 */
export async function handleAuthenticationExample() {
  try {
    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    console.log("User authenticated:", user.id);
    return { success: true, user };
  } catch (error) {
    if (error instanceof NetworkError) {
      // Handle network connectivity issues
      console.error("Network connectivity issue:", error.message);
      return {
        success: false,
        error: "network",
        message: "Please check your internet connection and try again.",
      };
    }

    if (error instanceof AuthenticationError) {
      // Handle authentication failures
      console.error("Authentication failed:", error.message);
      return {
        success: false,
        error: "auth",
        message: "Please sign in to continue.",
      };
    }

    // Handle unexpected errors
    console.error("Unexpected error:", error);
    return {
      success: false,
      error: "unknown",
      message: "An unexpected error occurred.",
    };
  }
}

/**
 * Example 2: Using safe methods for non-critical operations
 */
export async function checkAuthStatusExample() {
  const authService = await createAuthService();

  // Use getCurrentUserSafe for operations where network errors shouldn't break the flow
  const user = await authService.getCurrentUserSafe();

  if (user) {
    console.log("User is authenticated:", user.id);
    return { authenticated: true, user };
  } else {
    console.log("User is not authenticated or network error occurred");
    return { authenticated: false, user: null };
  }
}

/**
 * Example 3: Checking authentication status with null handling
 */
export async function conditionalAuthExample() {
  const authService = await createAuthService();

  // isAuthenticated returns boolean | null (null for network errors)
  const authStatus = await authService.isAuthenticated();

  if (authStatus === true) {
    console.log("User is definitely authenticated");
    return "authenticated";
  } else if (authStatus === false) {
    console.log("User is definitely not authenticated");
    return "not_authenticated";
  } else {
    console.log("Cannot determine auth status due to network issues");
    return "unknown";
  }
}

/**
 * Example 4: Graceful degradation in UI components
 */
export async function getUserDisplayNameExample() {
  try {
    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    return user.email || "Anonymous User";
  } catch (error) {
    if (error instanceof NetworkError) {
      // Show a placeholder when network is down
      return "User (Offline)";
    }

    if (error instanceof AuthenticationError) {
      return "Guest";
    }

    return "Unknown User";
  }
}

/**
 * Example 5: Server Action pattern with proper error propagation
 */
export async function serverActionExample(data: FormData) {
  try {
    const authService = await createAuthService();
    const user = await authService.getCurrentUser();

    // Proceed with authenticated action
    console.log("Processing action for user:", user.id);
    console.log("Form data received:", data.get("title"));

    return { success: true, data: "Action completed" };
  } catch (error) {
    // Provide user-friendly error messages
    if (error instanceof NetworkError) {
      throw new Error(
        "Unable to complete action due to network connectivity issues. Please check your internet connection and try again.",
      );
    }

    if (error instanceof AuthenticationError) {
      throw new Error("Authentication failed. Please sign in again.");
    }

    throw new Error("Failed to complete action. Please try again.");
  }
}
