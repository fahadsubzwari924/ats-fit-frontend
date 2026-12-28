import { RunJobState, TailoringStage } from './job.model';

export interface RunJobSnapshot {
  id: string;
  index: number;
  jobApplicationId: string | null;
  jobPosition: string;
  companyName: string;
  state: RunJobState;
  stage: TailoringStage | null;
  step: number;
  steps: number;
  stageStartedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  generationId: string | null;
  retryCount: number;
  error?: { code?: string; message: string } | null;
}

export interface RunSnapshot {
  runId: string;
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  status: string;
  templateId: string;
  jobs: RunJobSnapshot[];
}

export interface StartRunResult {
  runId: string;
  jobs: { id: string; jobApplicationId: string }[];
}

export interface ChangeEntry {
  id: string;
  kind: 'summary' | 'bullet' | 'skills' | 'title' | 'removed';
  section: string;
  experienceIndex?: number;
  original: string;
  tailored: string;
  source: 'answer' | 'reworded';
  sourceDetail?: string;
  keywordsAdded: string[];
  numbersAdded: string[];
  status: 'pending' | 'accepted' | 'reverted' | 'edited';
  editedText?: string;
}

export interface PaperLine {
  text: string;
  changeId?: string;
}

export interface GenerationResume {
  name: string | null;
  headline: PaperLine | null;
  contact: {
    email: string | null;
    phone: string | null;
    location: string | null;
    links?: { label: string; url: string }[];
  } | null;
  summary: PaperLine | null;
  experience: {
    company: string;
    role: string;
    roleChangeId?: string;
    location?: string | null;
    dates?: string | null;
    bullets: PaperLine[];
  }[];
  skills: { flat: string[]; grouped?: { label: string; items: string[] }[] | null } | null;
  education: { school?: string; degree?: string; dates?: string }[] | null;
  certifications?: { name?: string; issuer?: string; date?: string }[] | null;
}

export interface GenerationDetail {
  id: string;
  jobApplicationId: string | null;
  templateId: string | null;
  jobPosition: string;
  companyName: string;
  pageCount: number | null;
  resume: GenerationResume;
  matchScore: { before: number | null; after: number; delta: number | null; bandLabel?: string } | null;
  keywordCoverage: {
    target: string[];
    matchedBefore: string[];
    added: string[];
    stillMissing: string[];
    locked: string[];
  } | null;
  changes: ChangeEntry[];
  counts: {
    total: number;
    keywordsAdded: number;
    numbersAdded: number;
    linesWithNewNumbers: number;
    sectionsChanged: number;
  };
  decisions: {
    version: number;
    accepted: number;
    reverted: number;
    edited: number;
    pending: number;
    isChangedByYou: boolean;
  };
  missing: string[];
}

export interface CoverLetterContent {
  greeting: string;
  opening: string;
  body: string[];
  closing: string;
  signoff: string;
  candidateName: string;
}

export interface CoverLetterChecks {
  numbersFound: { text: string; kind: string; inResume: boolean }[];
  numbersNotInResume: string[];
  keywordsNotMentioned: string[];
  experienceYears: number | null;
}

export type CoverLetterView =
  | {
      status: 'ready';
      generationId: string;
      coverLetter: CoverLetterContent;
      original: CoverLetterContent;
      isEdited: boolean;
      version: number;
      metadata: { wordCount: number };
      checks: CoverLetterChecks;
      downloadedAt: string | null;
    }
  | { status: 'writing' | 'failed'; generationId: string; startedAt: string | null };

export interface ResumeTemplate {
  id: string;
  name: string;
  key: string;
  description: string;
}
