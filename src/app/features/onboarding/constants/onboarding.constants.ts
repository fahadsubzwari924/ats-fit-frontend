import { ResumeReadingFailureReason, ResumeReadingStage } from '../models/resume-paper.model';

/** How often to ask how the read (or the rewrite) is going. */
export const RESUME_POLL_INTERVAL_MS = 2000;
/** Stop asking after about 3 minutes and offer to check again. */
export const RESUME_POLL_MAX_ATTEMPTS = 90;

export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

/** Onboarding asks only the most useful few; the rest wait on Home. */
export const ONBOARDING_QUESTION_LIMIT = 3;

/** The setup sequence the header shows. */
export const SETUP_STEP_LABELS = ['Account', 'Resume', 'Your numbers (optional)', 'Ready'] as const;

/** The real stages of reading a resume, in order, with what each one does. */
export const READING_STAGES: readonly { id: ResumeReadingStage; label: string; detail: string }[] = [
  { id: 'reading_file', label: 'Reading the file', detail: 'Pulling the text out of your PDF' },
  { id: 'finding_roles', label: 'Finding your roles', detail: 'Roles, dates and bullets' },
  { id: 'spotting_lines', label: 'Spotting bullets that need numbers', detail: 'Checking each bullet for a missing number' },
];

/** What went wrong, and what to do about it. */
export const READING_FAILURE_COPY: Record<ResumeReadingFailureReason, { title: string; body: string; canRetry: boolean }> = {
  no_text: {
    title: "We couldn't find any text in this PDF",
    body: "It looks scanned or saved as an image. Export your resume as a PDF from Word, Google Docs or LinkedIn, then add that file.",
    canRetry: false,
  },
  extraction_failed: {
    title: "We couldn't read this resume",
    body: 'Something went wrong while reading it. Try again, or add a different file.',
    canRetry: true,
  },
  storage_error: {
    title: "We couldn't open your file",
    body: 'Something went wrong on our side. Try again, or add the file again.',
    canRetry: true,
  },
};
