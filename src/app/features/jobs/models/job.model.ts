import { JobStage, JobStatus } from '@shared/design-system';
import { FitResult, FitUnavailableReason, FitVerdict, ServerScoreBand } from './fit.model';

export type JobNextStepKind =
  | 'view_progress'
  | 'prepare_interview'
  | 'follow_up'
  | 'decide_offer'
  | 'apply'
  | 'tailor'
  | 'waiting';

export interface JobNextStep {
  kind: JobNextStepKind;
  dueAt?: string;
  interviewId?: string;
  reminderAt?: string;
  reminderDue?: boolean;
}

export interface JobMatchScore {
  before: number | null;
  after: number;
  delta: number | null;
  band: ServerScoreBand;
  bandLabel: string;
}

export interface JobLatestGeneration {
  id: string;
  createdAt: string;
  templateId: string | null;
  matchScore: JobMatchScore | null;
  hasCoverLetter: boolean;
  pdfDownloadedAt: string | null;
  coverLetterGeneratedAt: string | null;
  coverLetterDownloadedAt: string | null;
}

export type TailoringStage = 'reading_job' | 'rewriting' | 'building_pdf' | 'saving';
export type RunJobState = 'queued' | 'analyzing' | 'optimizing' | 'finalizing' | 'completed' | 'failed' | 'cancelled';

export interface JobActiveRun {
  batchJobId: string;
  runId: string;
  status: RunJobState;
  stage: TailoringStage | null;
  step: number;
  steps: number;
}

export interface JobInterview {
  id: string;
  stage: string;
  scheduledAt: string;
  interviewerName: string | null;
  reminderAt: string | null;
}

/** One job as `GET /jobs` and `GET /jobs/:id` return it. */
export interface JobListItem {
  id: string;
  jobPosition: string;
  companyName: string;
  jobUrl: string | null;
  workMode: string | null;
  location: string | null;
  status: JobStatus;
  stage: JobStage;
  createdAt: string;
  updatedAt: string;
  appliedAt: string | null;
  followUpDate: string | null;
  decisionDeadline: string | null;
  archivedAt: string | null;
  fit: { score: number; verdict: FitVerdict; band: ServerScoreBand; bandLabel: string } | null;
  latestGeneration: JobLatestGeneration | null;
  nextInterview: JobInterview | null;
  lastInterview: { stage: string; at: string; outcome: string } | null;
  activeRun: JobActiveRun | null;
  notesCount: number;
  latestNote: { id: string; body: string; isTruncated: boolean; createdAt: string } | null;
  needsYou: boolean;
  nextStep: JobNextStep;
  nextStepAt: string | null;
}

export interface JobListStats {
  byStatus: Record<JobStatus, number>;
  byStage: Record<JobStage, number>;
  needsYouCount: number;
}

export interface JobListPage {
  items: JobListItem[];
  total: number;
  stats: JobListStats;
}

export type JobListSort = 'next_step' | 'updated_at' | 'created_at' | 'fit' | 'match';

export interface JobListQuery {
  q?: string;
  stage?: JobStage[];
  needsYou?: boolean;
  includeArchived?: boolean;
  sort?: JobListSort;
  limit?: number;
  offset?: number;
}

export type JobContactRole = 'recruiter' | 'hiring_manager' | 'interviewer' | 'other';

export interface JobContact {
  role: JobContactRole;
  name: string;
  email?: string;
  phone?: string;
  linkedin_url?: string;
  notes?: string;
}

/** The full job record (`GET /job-applications/:id`), in camelCase. */
export interface JobRecord {
  id: string;
  companyName: string;
  jobPosition: string;
  jobDescription: string;
  jobUrl: string;
  jobLocation: string;
  workMode: string | null;
  status: JobStatus;
  priority: string | null;
  tags: string[];
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  jobBoardSource: string | null;
  appliedVia: string | null;
  appliedAt: string | null;
  followUpDate: string | null;
  decisionDeadline: string | null;
  contacts: JobContact[];
  recruiterName: string | null;
  recruiterEmail: string | null;
  hiringManagerName: string | null;
  hiringManagerEmail: string | null;
  fitResult: FitResult | null;
  fitCheckedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** What saving a pasted job returns: the job and its first fit check. */
export interface JobWithFit {
  job: JobRecord;
  fit: FitResult | null;
  fitUnavailableReason?: FitUnavailableReason;
  fitCheckUsed: boolean;
  fitChecksRemaining: number | null;
  detailsFromDescription: { jobPosition: boolean; companyName: boolean };
  detailsNeeded: boolean;
}

export interface NewJobInput {
  jobDescription: string;
  jobPosition?: string;
  companyName?: string;
  jobUrl?: string;
}

/** For a job applied to elsewhere ("Track a job"). */
export interface TrackJobInput {
  companyName: string;
  jobPosition: string;
  status: JobStatus;
  appliedAt?: string;
  followUpDate?: string;
  jobUrl?: string;
  jobDescription?: string;
}

export interface JobDetailsPatch {
  jobPosition?: string;
  companyName?: string;
  jobDescription?: string;
  jobUrl?: string;
  priority?: string | null;
  tags?: string[];
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  jobBoardSource?: string | null;
  appliedVia?: string | null;
  contacts?: JobContact[];
}
