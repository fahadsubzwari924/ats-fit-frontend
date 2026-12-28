import { TailoringStage } from '../models/job.model';

/** What the server is doing, in the order it does it. */
export const TAILORING_STAGES: readonly { id: TailoringStage; label: string; detail: string }[] = [
  { id: 'reading_job', label: 'Reading the job', detail: 'Finding the skills and keywords it asks for.' },
  { id: 'rewriting', label: 'Rewriting your bullets', detail: 'Only from your resume and the numbers you gave us.' },
  { id: 'building_pdf', label: 'Building your PDF', detail: 'Laying it out in your template.' },
  { id: 'saving', label: 'Saving', detail: 'Keeping it with this job.' },
];

export function tailoringStageLabel(stage: TailoringStage | null | undefined): string {
  return TAILORING_STAGES.find((s) => s.id === stage)?.label ?? 'Waiting to start';
}

/** Polling while a resume is being tailored. */
export const RUN_POLL_MS = 2500;
/** Polling while a cover letter is being written. */
export const LETTER_POLL_MS = 3000;
/** Days until the follow-up reminder after marking a job applied. */
export const FOLLOW_UP_DAYS = 7;
/** Most jobs a list page asks for at once. */
export const JOBS_PAGE_SIZE = 50;
/** Rows on Home's "Your jobs" card. */
export const HOME_JOBS_LIMIT = 5;
/** The fewest characters the server takes as a job description. */
export const JOB_DESCRIPTION_MIN = 20;
export const JOB_DESCRIPTION_MAX = 20000;
