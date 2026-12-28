import { TairlyIconName } from '../icon/tairly-icons.constants';
import { MenuTone } from '../menu/menu.model';

/** The 11 application statuses, as the backend names them. */
export type JobStatus =
  | 'wishlist'
  | 'interested'
  | 'applied'
  | 'screening'
  | 'technical_round'
  | 'interviewed'
  | 'offer_received'
  | 'accepted'
  | 'offer_declined'
  | 'rejected'
  | 'withdrawn';

/** The five stages the statuses are grouped into. */
export type JobStage = 'saved' | 'applied' | 'interviewing' | 'offer' | 'closed';

export interface JobStageInfo {
  id: JobStage;
  label: string;
  tone: MenuTone;
  icon: TairlyIconName;
  statuses: readonly JobStatus[];
  hint: string;
}

export interface JobStatusInfo {
  label: string;
  icon: TairlyIconName;
  tone: MenuTone;
  stage: JobStage;
}

export const JOB_STAGES: readonly JobStageInfo[] = [
  { id: 'saved', label: 'Saved', tone: 'neutral', icon: 'bookmark', statuses: ['wishlist', 'interested'], hint: 'Jobs you want. Tailored jobs land here by themselves.' },
  { id: 'applied', label: 'Applied', tone: 'info', icon: 'send', statuses: ['applied'], hint: 'You sent it. We remind you to follow up after a week.' },
  { id: 'interviewing', label: 'Interviewing', tone: 'progress', icon: 'message-square', statuses: ['screening', 'technical_round', 'interviewed'], hint: 'Screening calls, technical rounds and interviews.' },
  { id: 'offer', label: 'Offer', tone: 'success', icon: 'party', statuses: ['offer_received', 'accepted'], hint: 'Note the numbers and decide by the deadline.' },
  { id: 'closed', label: 'Closed', tone: 'muted', icon: 'inbox', statuses: ['rejected', 'offer_declined', 'withdrawn'], hint: 'It ended. Kept for your records.' },
];

export const JOB_STATUSES: Readonly<Record<JobStatus, JobStatusInfo>> = {
  wishlist: { label: 'Saved', icon: 'bookmark', tone: 'neutral', stage: 'saved' },
  interested: { label: 'Interested', icon: 'star', tone: 'neutral', stage: 'saved' },
  applied: { label: 'Applied', icon: 'send', tone: 'info', stage: 'applied' },
  screening: { label: 'Screening', icon: 'eye', tone: 'progress', stage: 'interviewing' },
  technical_round: { label: 'Technical round', icon: 'command', tone: 'progress', stage: 'interviewing' },
  interviewed: { label: 'Interviewed', icon: 'message-square', tone: 'progress', stage: 'interviewing' },
  offer_received: { label: 'Offer', icon: 'party', tone: 'success', stage: 'offer' },
  accepted: { label: 'Accepted', icon: 'check-circle', tone: 'success', stage: 'offer' },
  offer_declined: { label: 'Declined', icon: 'x', tone: 'muted', stage: 'closed' },
  rejected: { label: 'Rejected', icon: 'x-circle', tone: 'danger', stage: 'closed' },
  withdrawn: { label: 'Withdrawn', icon: 'log-out', tone: 'muted', stage: 'closed' },
};

export function jobStageInfo(stage: JobStage): JobStageInfo {
  return JOB_STAGES.find((info) => info.id === stage) ?? JOB_STAGES[0];
}

export function jobStatusInfo(status: JobStatus): JobStatusInfo {
  return JOB_STATUSES[status] ?? JOB_STATUSES.wishlist;
}
