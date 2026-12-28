import { ReplacementQuota } from '@core/models/resume-replacement.model';

/** A short-lived link to the user's own file (`.../download`). */
export interface ResumeDownloadLink {
  url: string;
  expiresAt: string;
  fileName: string;
}

/** One archived resume (`GET /users/past-resumes`). */
export interface PastResume {
  extractId: string;
  fileName: string;
  uploadedAt: string;
  archivedAt: string;
  restorableUntil: string;
  canRestore: boolean;
  deletesAt: string;
  fileSize: number | null;
  canDownload: boolean;
  pageCount: number | null;
  questionsAnswered: number;
  questionsTotal: number;
}

/** The parts of `GET /users/resume-profile-status` this page uses. */
export interface ResumeReplacementStatus {
  replacementInProgress: boolean;
  lastArchivedExtractId: string | null;
  quota: ReplacementQuota | null;
}

export type MyResumeTab = 'resume' | 'numbers' | 'past';
