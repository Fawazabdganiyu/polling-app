# Auth Service Network Error Fix

## Problem Description

The original `auth.service.ts` was throwing `AuthenticationError` for all types of errors, including network connectivity issues. This caused the application to fail with misleading error messages when users experienced network problems, making it appear as an authentication issue when it was actually a connectivity problem.

**Original Error Stack:**
```
TypeError: fetch failed
  at async _handleRequest (../../../src/lib/fetch.ts:184:14)
  ...
  [cause]: [Error [SocketError]: other side closed] {
    code: 'UND_ERR_SOCKET',
    ...
  }
}
Error [AuthenticationError]: fetch failed
  at AuthService.getCurrentUser (src/lib/services/auth.service.ts:34:13)
```

## Solution Overview

1. **Added `NetworkError` class** - New error type specifically for network-related issues
2. **Enhanced error detection** - Improved logic to distinguish between network and authentication errors
3. **Graceful error handling** - Added safe methods that don't throw on network errors
4. **Updated server actions** - Better error messages for users based on error type

## Key Changes

### 1. New Error Classes

```typescript
export class NetworkError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = "NetworkError";
    this.cause = cause;
  }
}

export class AuthenticationError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "AuthenticationError";
  }
}
```

### 2. Network Error Detection

Added `isNetworkError()` method that checks for common network error patterns:
- "fetch failed"
- "UND_ERR_SOCKET" 
- "other side closed"
- "ECONNRESET", "ENOTFOUND", "ETIMEDOUT"

### 3. Enhanced AuthService Methods

#### `getCurrentUser()` - Now properly differentiates errors
- Throws `NetworkError` for connectivity issues
- Throws `AuthenticationError` for auth-related problems
- Provides clearer error messages

#### `getCurrentUserSafe()` - New method for graceful handling
- Returns `null` for network errors instead of throwing
- Still throws `AuthenticationError` for auth issues
- Useful for non-critical operations

#### `isAuthenticated()` - Enhanced return type
- Returns `boolean | null` (null for network errors)
- Allows UI to handle uncertain states appropriately

### 4. Updated Server Actions

Server actions now provide user-friendly error messages:
- Network errors: "Unable to [action] due to network connectivity issues..."
- Auth errors: "Authentication failed. Please sign in again."

## Usage Examples

### Basic Error Handling
```typescript
try {
  const authService = await createAuthService();
  const user = await authService.getCurrentUser();
  // Proceed with authenticated user
} catch (error) {
  if (error instanceof NetworkError) {
    // Show network connectivity message
    console.log("Check your internet connection");
  } else if (error instanceof AuthenticationError) {
    // Redirect to login
    redirect('/login');
  }
}
```

### Graceful Degradation
```typescript
const authService = await createAuthService();
const user = await authService.getCurrentUserSafe();

if (user) {
  // User is authenticated
  return <AuthenticatedView user={user} />;
} else {
  // User not authenticated OR network error
  return <GuestView />;
}
```

### Conditional Authentication Check
```typescript
const authStatus = await authService.isAuthenticated();

if (authStatus === true) {
  // Definitely authenticated
} else if (authStatus === false) {
  // Definitely not authenticated
} else {
  // Network error - uncertain state
  // Show "offline" indicator or retry option
}
```

## Benefits

1. **Better User Experience** - Users see appropriate messages for network vs auth issues
2. **Graceful Degradation** - App doesn't break when network is unreliable
3. **Accurate Error Reporting** - Developers can distinguish between error types
4. **Improved Reliability** - Less likely to crash on temporary network issues

## Migration Notes

- All existing code using `getCurrentUser()` will work the same way
- New `NetworkError` imports may be needed where specific error handling is desired
- Server actions now provide more user-friendly error messages
- Consider using `getCurrentUserSafe()` for non-critical authentication checks

## Files Modified

- `src/lib/services/auth.service.ts` - Main auth service fixes
- `src/lib/actions/poll-actions.ts` - Updated error handling in server actions
- `src/lib/polling/index.ts` - Export new error classes
- `src/lib/examples/auth-error-handling.ts` - Usage examples

## Testing

The fix handles common network error scenarios:
- Socket connection failures
- DNS resolution issues
- Timeout errors  
- Connection resets
- Supabase service connectivity issues

These are now properly categorized as `NetworkError` instead of `AuthenticationError`, allowing for appropriate user messaging and error recovery strategies.