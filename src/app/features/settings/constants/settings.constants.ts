import { FeatureType } from '@core/enums/feature-type.enum';

/**
 * Monthly limits per plan, the same as the backend's rate-limit config.
 * Prices never live here: they come from `GET /subscriptions/plans`.
 */
export const PLAN_LIMITS = {
  free: { resumes: 3, letters: 1, fitChecks: 10, replacements: 'Once a month', history: 'The last 30 days' },
  pro: { resumes: 30, letters: 15, fitChecks: 100, replacements: '3 times a billing month', history: 'All of it' },
} as const;

/** Credits shown on the Plan tab, in this order, with what each one is. */
export const CREDIT_ROWS: readonly { feature: FeatureType; label: string; term: string; help: string }[] = [
  {
    feature: FeatureType.RESUME_GENERATION,
    label: 'Tailored resumes',
    term: 'Tailored resume',
    help: 'A copy of your resume rewritten for one job, using only what you told us. Each new one uses one credit.',
  },
  {
    feature: FeatureType.COVER_LETTER,
    label: 'Cover letters',
    term: 'Cover letter',
    help: 'A one-page letter for one job, written from your tailored resume. Each new one uses one credit.',
  },
  {
    feature: FeatureType.JOB_RELEVANCE_SCORE,
    label: 'Fit checks',
    term: 'Fit check',
    help: 'Shows how well you fit a job before you tailor: what matches, what is missing and why.',
  },
];

export const CONTACT_URL = 'https://tairly.com/contact';

/** Back from checkout: Creem returns to `/billing?payment=success`. */
export const PAYMENT_RETURN_PARAM = 'payment';
export const PAYMENT_RETURN_SUCCESS = 'success';
/** How often and how long we ask whether Pro is on, after checkout. */
export const ACTIVATION_POLL_MS = 2000;
export const ACTIVATION_SLOW_AFTER_MS = 60_000;

export const DELETE_CONFIRM_WORD = 'DELETE';
