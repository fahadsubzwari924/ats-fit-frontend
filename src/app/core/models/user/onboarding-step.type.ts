/**
 * Where a user is in onboarding; mirrors the backend `OnboardingStep`.
 * Saved on the server, so leaving halfway resumes on the same screen.
 */
export type OnboardingStep = 'upload' | 'reading' | 'review' | 'numbers' | 'ready' | 'done';

/** From here on onboarding counts as complete on the server. */
export const ONBOARDING_FINISHED_STEPS: readonly OnboardingStep[] = ['numbers', 'ready', 'done'];

export const ONBOARDING_STEPS: readonly OnboardingStep[] = ['upload', 'reading', 'review', 'numbers', 'ready', 'done'];
