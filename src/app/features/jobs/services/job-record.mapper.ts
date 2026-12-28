import { JobStatus } from '@shared/design-system';
import { FitResult } from '../models/fit.model';
import { JobContact, JobDetailsPatch, JobRecord } from '../models/job.model';

type Raw = Record<string, unknown>;

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const orNull = <T>(value: unknown): T | null => (value === undefined || value === null ? null : (value as T));

/** The job record from the API (snake_case) as the app uses it. */
export function toJobRecord(raw: Raw): JobRecord {
  return {
    id: text(raw['id']),
    companyName: text(raw['company_name']),
    jobPosition: text(raw['job_position']),
    jobDescription: text(raw['job_description']),
    jobUrl: text(raw['job_url']),
    jobLocation: text(raw['job_location']),
    workMode: orNull(raw['work_mode']),
    status: (raw['status'] as JobStatus) ?? 'wishlist',
    priority: orNull(raw['priority']),
    tags: (raw['tags'] as string[]) ?? [],
    salaryMin: orNull(raw['salary_min']),
    salaryMax: orNull(raw['salary_max']),
    salaryCurrency: orNull(raw['salary_currency']),
    jobBoardSource: orNull(raw['job_board_source']),
    appliedVia: orNull(raw['applied_via']),
    appliedAt: orNull(raw['applied_at']),
    followUpDate: orNull(raw['follow_up_date']),
    decisionDeadline: orNull(raw['decision_deadline']),
    contacts: (raw['contacts'] as JobContact[]) ?? [],
    recruiterName: orNull(raw['recruiter_name']),
    recruiterEmail: orNull(raw['recruiter_email']),
    hiringManagerName: orNull(raw['hiring_manager_name']),
    hiringManagerEmail: orNull(raw['hiring_manager_email']),
    fitResult: orNull<FitResult>(raw['fit_result']),
    fitCheckedAt: orNull(raw['fit_checked_at']),
    archivedAt: orNull(raw['archived_at']),
    createdAt: text(raw['created_at']),
    updatedAt: text(raw['updated_at']),
  };
}

/** Only the fields that were given, in the API's names. */
export function toJobRecordBody(patch: JobDetailsPatch): Raw {
  const names: Record<keyof JobDetailsPatch, string> = {
    jobPosition: 'job_position',
    companyName: 'company_name',
    jobDescription: 'job_description',
    jobUrl: 'job_url',
    priority: 'priority',
    tags: 'tags',
    salaryMin: 'salary_min',
    salaryMax: 'salary_max',
    salaryCurrency: 'salary_currency',
    jobBoardSource: 'job_board_source',
    appliedVia: 'applied_via',
    contacts: 'contacts',
  };
  const body: Raw = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) body[names[key as keyof JobDetailsPatch]] = value;
  }
  return body;
}
