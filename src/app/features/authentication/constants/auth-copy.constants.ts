/** Field error messages for the auth forms. Plain, specific, no blame. */
export const AUTH_FIELD_ERRORS = {
  EMAIL_REQUIRED: 'Enter your email address.',
  EMAIL_INVALID: 'Enter an email like name@example.com.',
  PASSWORD_REQUIRED: 'Enter your password.',
  NEW_PASSWORD_REQUIRED: 'Choose a password.',
  NEW_PASSWORD_SHORT: 'Use 8 or more characters.',
} as const;

/** How long a reset link works, and how many a person can ask for. Mirrors the backend. */
export const RESET_LINK = {
  LIFETIME_LABEL: '1 hour',
  MAX_PER_WINDOW: 3,
  WINDOW_LABEL: '15 minutes',
} as const;

/** Router state key used to carry the email from Sign in to Forgot password. */
export const AUTH_EMAIL_STATE_KEY = 'email';
