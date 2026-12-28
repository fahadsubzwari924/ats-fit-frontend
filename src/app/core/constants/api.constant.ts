import { environment } from '@env/environment';

export const API_ROUTES = {
  AUTH: {
    SIGNIN: 'auth/signin',
    SIGNUP: 'auth/signup',
    GOOGLE_LOGIN: 'auth/google/login',
    FORGOT_PASSWORD: 'auth/forgot-password',
    RESET_PASSWORD: 'auth/reset-password',
    VALIDATE_RESET_TOKEN: 'auth/reset-password/validate',
  },
  RESUME: {
    GENERATE: 'resume-tailoring/generate',
    RELEVANCE: 'resume-tailoring/relevance',
    TEMPLATE: 'resume-tailoring/templates',
    HISTORY: 'resume-tailoring/history',
    DOWNLOAD: 'resume-tailoring/download',
    DIFF: 'resume-tailoring/diff',
    COVER_LETTER: 'resume-tailoring/cover-letter',
    COVER_LETTER_DOWNLOAD: (generationId: string) =>
      `resume-tailoring/cover-letter/${generationId}/download`,
    BATCH_GENERATE: 'resume-tailoring/batch-generate',
    BATCH_V2_RETRY_JOB: (batchId: string, jobId: string) =>
      `resume-tailoring/batch/v2/${batchId}/jobs/${jobId}/retry`,
  },
  JOBS: {
    APPLICATIONS: 'job-applications',
    STATS: 'job-applications/stats',
    TAGS: 'job-applications/tags',
    INTERVIEWS: (jobApplicationId: string) =>
      `job-applications/${jobApplicationId}/interviews`,
    INTERVIEW: (jobApplicationId: string, interviewId: string) =>
      `job-applications/${jobApplicationId}/interviews/${interviewId}`,
    LIST: 'jobs',
    ONE: (id: string) => `jobs/${id}`,
    FIT: (id: string) => `jobs/${id}/fit`,
    RECORD: (id: string) => `job-applications/${id}`,
    STATUS: (id: string) => `job-applications/${id}/status`,
    STATUS_UNDO: (id: string) => `job-applications/${id}/status/undo`,
    ARCHIVE: (id: string) => `job-applications/${id}/archive`,
    UNARCHIVE: (id: string) => `job-applications/${id}/unarchive`,
    TIMELINE: (id: string) => `job-applications/${id}/timeline`,
    EVENTS: (id: string) => `job-applications/${id}/events`,
    NOTES: (id: string) => `job-applications/${id}/notes`,
    NOTE: (id: string, noteId: string) => `job-applications/${id}/notes/${noteId}`,
  },
  TAILORING: {
    RUNS: 'resume-tailoring/runs',
    RUN: (runId: string) => `resume-tailoring/runs/${runId}`,
    RUN_RETRY: (runId: string, jobId: string) => `resume-tailoring/runs/${runId}/jobs/${jobId}/retry`,
    RUN_DISMISS: (runId: string) => `resume-tailoring/runs/${runId}/dismiss`,
    GENERATION: (id: string) => `resume-tailoring/generations/${id}`,
    GENERATION_CHANGE: (id: string, changeId: string) => `resume-tailoring/generations/${id}/changes/${changeId}`,
    GENERATION_RESET: (id: string) => `resume-tailoring/generations/${id}/changes/reset`,
    GENERATION_RENDER: (id: string) => `resume-tailoring/generations/${id}/render`,
    COVER_LETTER_ONE: (generationId: string) => `resume-tailoring/cover-letter/${generationId}`,
  },
  USER: {
    ME: 'users/me',
    UPLOAD_RESUME: 'users/upload-resume',
    DELETE_RESUME: 'users/delete-resume',
    REPLACE_RESUME: 'users/replace-resume',
    RESTORE_ARCHIVED_RESUME: 'users/restore-archived-resume',
    FEATURE_USAGE: 'users/feature-usage',
    RESUME_PROFILE_STATUS: 'users/resume-profile-status',
    ONBOARDING_COMPLETE: 'users/onboarding/complete',
    ONBOARDING_STEP: 'users/onboarding',
    ONBOARDING_RESUME: 'users/onboarding/resume',
    ACTIVE_RESUME: 'users/resume',
    ACTIVE_RESUME_DOWNLOAD: 'users/resumes/active/download',
    PAST_RESUMES: 'users/past-resumes',
    PAST_RESUME_DOWNLOAD: (extractId: string) => `users/past-resumes/${extractId}/download`,
    RETRY_RESUME_READ: (extractId: string) => `users/processed-resumes/${extractId}/retry`,
  },
  PROFILE: {
    QUESTIONS: 'resume-tailoring/profile-questions',
    ANSWER: 'resume-tailoring/profile-questions/answer',
    COMPLETE: 'resume-tailoring/profile-questions/complete',
    ANSWERS: 'resume-tailoring/profile-questions/answers',
  },
  SUBSCRIPTIONS: {
    PLANS: 'subscriptions/plans',
    CHECKOUT: 'subscriptions/checkout',
    USER_SUBSCRIPTION: 'subscriptions/user/subscriptions',
    PAYMENT_HISTORY: 'subscriptions/payment-history',
    CANCEL_SUBSCRIPTION: 'subscriptions',
    OVERVIEW: 'subscriptions/me',
    CUSTOMER_PORTAL: 'subscriptions/customer-portal',
    CANCEL: (subscriptionId: string) => `subscriptions/${subscriptionId}/cancel`,
  },

  BETA: {
    REDEEM: 'beta/redeem',
    STATUS: 'beta/status',
  },

  createAPIRoute: (api: string) => {
    return `${environment.baseUrl}${api}`;
  },
};
