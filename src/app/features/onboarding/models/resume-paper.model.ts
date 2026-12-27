/** GET /users/resume: the active resume as the paper shows it. */

export type ResumeReadingStage = 'queued' | 'reading_file' | 'finding_roles' | 'spotting_lines' | 'done' | 'failed';
export type ResumeReadingFailureReason = 'no_text' | 'extraction_failed' | 'storage_error';
export type ProfileQuestionsStatus = 'ok' | 'failed' | 'none_needed';
export type ResumeEnrichmentStatus = 'none' | 'queued' | 'processing' | 'done' | 'failed';

export interface ResumePaperFile {
  extractId: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number | null;
  uploadedAt: string;
}

export interface ResumePaperBullet {
  index: number;
  text: string;
  questionId: string | null;
  answered: boolean;
  skipped: boolean;
  answerText: string | null;
  /** The rewritten line, once the rewrite is done. */
  enrichedText: string | null;
}

export interface ResumePaperExperience {
  index: number;
  company: string;
  position: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  bullets: ResumePaperBullet[];
}

export interface ResumePaperContact {
  name: string | null;
  title: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  links: { label: string; url: string }[];
}

export interface ResumePaperEducation {
  institution: string;
  degree: string;
  major: string;
  startDate: string;
  endDate: string;
}

export interface ResumePaperQuestionCounts {
  total: number;
  withAnswer: number;
  skipped: number;
  unanswered: number;
}

/** While reading, or after a failed read. */
export interface ResumePaperReading {
  file: ResumePaperFile;
  stage: ResumeReadingStage;
  failureReason: ResumeReadingFailureReason | null;
}

/** Once `stage` is `done`. */
export interface ResumePaper extends ResumePaperReading {
  contact: ResumePaperContact;
  summary: string | null;
  experience: ResumePaperExperience[];
  skills: { flat: string[] };
  education: ResumePaperEducation[];
  questions: ResumePaperQuestionCounts;
  questionsStatus: ProfileQuestionsStatus | null;
  enrichment: { status: ResumeEnrichmentStatus; version: number | null; lastEnrichedAt: string | null };
}

export type ActiveResume = ResumePaperReading | ResumePaper;

export function isReadResume(resume: ActiveResume | null): resume is ResumePaper {
  return !!resume && resume.stage === 'done' && 'experience' in resume;
}
