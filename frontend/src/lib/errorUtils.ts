/**
 * Utility to format Firebase/Firestore error messages into human-readable user messages.
 */
export function getFriendlyErrorMessage(error: any, fallbackMessage: string = 'An unexpected error occurred'): string {
  if (!error) return fallbackMessage;

  const rawMessage = typeof error === 'string' ? error : error.message || error.code || '';
  const code = error.code || '';

  // Firestore permission errors
  if (code === 'permission-denied' || rawMessage.includes('permission-denied') || rawMessage.includes('Missing or insufficient permissions')) {
    return 'Access denied by Firestore security rules. Please check your user permissions or sign in again.';
  }

  // Firestore network/offline errors
  if (code === 'unavailable' || rawMessage.includes('unavailable') || rawMessage.includes('Failed to get document because the client is offline')) {
    return 'Unable to connect to Firestore server. Please verify your internet connection and try again.';
  }

  // Firestore missing index errors
  if (code === 'failed-precondition' || rawMessage.includes('failed-precondition') || rawMessage.includes('index')) {
    return 'The requested database query requires an index or configuration that is currently missing in Firestore.';
  }

  // Firestore unauthenticated errors
  if (code === 'unauthenticated' || rawMessage.includes('unauthenticated')) {
    return 'Your session has expired or is unauthenticated. Please sign in again.';
  }

  // Firestore object not found
  if (code === 'not-found' || rawMessage.includes('not-found')) {
    return 'The requested resource was not found in the database.';
  }

  // Auth errors
  if (rawMessage.includes('auth/email-already-in-use')) {
    return 'This email is already registered. Please sign in instead.';
  }
  if (rawMessage.includes('auth/invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (rawMessage.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (rawMessage.includes('auth/user-not-found') || rawMessage.includes('auth/wrong-password') || rawMessage.includes('auth/invalid-credential')) {
    return 'Invalid email or password.';
  }
  if (rawMessage.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please try again in a few minutes.';
  }

  // Generic fallback with rawMessage if clean
  return rawMessage || fallbackMessage;
}
