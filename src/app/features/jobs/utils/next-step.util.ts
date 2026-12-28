import { TairlyIconName } from '@shared/design-system';
import { JobListItem } from '../models/job.model';
import { tailoringStageLabel } from '../constants/tailoring.constants';
import { dateTime, daysFromNow, dueIn, shortDate, timeAgo } from './relative-time.util';

export type NextStepAction = 'tailor' | 'open' | 'mark_applied' | 'follow_up' | 'interview' | 'decide';

export interface NextStepView {
  action: NextStepAction;
  /** Home: button text, empty when nothing is asked of the user. */
  label: string;
  /** Home: one muted line under the button. */
  line: string;
  emphasis: 'secondary' | 'ghost';
  /** Jobs table: icon, bold lead, the rest of the sentence and when. */
  icon: TairlyIconName;
  lead: string;
  rest: string;
  when: string;
  tone: 'due' | 'soon' | '';
}

/** Turns the server's next step into the words and buttons the tables show. */
export function nextStepView(job: JobListItem, now = new Date()): NextStepView {
  const step = job.nextStep;
  switch (step.kind) {
    case 'view_progress': {
      const run = job.activeRun;
      const stage = run ? `${tailoringStageLabel(run.stage)} · Step ${run.step} of ${run.steps}` : 'Starting';
      return {
        action: 'open', label: 'View progress', line: 'You can leave this page', emphasis: 'ghost',
        icon: 'loader', lead: 'Tailoring', rest: '', when: stage, tone: 'soon',
      };
    }
    case 'tailor':
      return {
        action: 'tailor', label: 'Tailor resume', line: 'About 1 minute · 1 credit', emphasis: 'secondary',
        icon: 'wand', lead: 'Tailor', rest: ' your resume', when: job.fit ? `Fit ${job.fit.score} · ${job.fit.bandLabel}` : 'About 1 minute',
        tone: '',
      };
    case 'apply': {
      const ready = job.latestGeneration ? `Tailored ${timeAgo(job.latestGeneration.createdAt, now)}` : '';
      return {
        action: 'mark_applied', label: 'Mark applied', line: ready || 'When you send it', emphasis: 'secondary',
        icon: 'arrow-right', lead: 'Apply', rest: ', your resume is ready', when: ready, tone: '',
      };
    }
    case 'follow_up': {
      const days = job.appliedAt ? -daysFromNow(job.appliedAt, now) : null;
      const due = step.dueAt ? daysFromNow(step.dueAt, now) <= 0 : false;
      return {
        action: 'follow_up', label: 'Follow up', line: step.dueAt ? `Due ${dueIn(step.dueAt, now)}` : `Applied ${timeAgo(job.appliedAt, now)}`,
        emphasis: 'secondary', icon: due ? 'alert-circle' : 'clock', lead: 'Follow up',
        rest: days !== null && days > 0 ? `, it's been ${days} ${days === 1 ? 'day' : 'days'}` : '',
        when: step.dueAt ? (due ? `Due ${dueIn(step.dueAt, now)}` : `${shortDate(step.dueAt, now)} · applied ${shortDate(job.appliedAt, now)}`) : '',
        tone: due ? 'due' : '',
      };
    }
    case 'prepare_interview': {
      const at = job.nextInterview?.scheduledAt;
      return {
        action: 'interview', label: 'Prepare', line: at ? `Interview ${dueIn(at, now)}` : 'Interview coming up', emphasis: 'secondary',
        icon: 'calendar', lead: 'Prepare', rest: ' for your interview', when: dateTime(at), tone: 'soon',
      };
    }
    case 'decide_offer':
      return {
        action: 'decide', label: 'Decide', line: job.decisionDeadline ? `Decide by ${shortDate(job.decisionDeadline, now)}` : 'Offer waiting on you',
        emphasis: 'secondary', icon: 'flag', lead: 'Decide', rest: ' on the offer',
        when: job.decisionDeadline ? `By ${shortDate(job.decisionDeadline, now)}` : '', tone: 'due',
      };
    default:
      return {
        action: 'open', label: '', line: waitingLine(job, now), emphasis: 'ghost',
        icon: 'clock', lead: '', rest: job.stage === 'closed' ? 'Kept for your records' : 'Waiting to hear back', when: waitingLine(job, now), tone: '',
      };
  }
}

function waitingLine(job: JobListItem, now: Date): string {
  if (job.stage === 'closed') return `Closed ${timeAgo(job.updatedAt, now)}`;
  if (job.appliedAt) return `Applied ${timeAgo(job.appliedAt, now)}`;
  return `Updated ${timeAgo(job.updatedAt, now)}`;
}

/** The score a job shows: the tailored match when there is one, else the fit. */
export function jobScore(job: JobListItem): { value: number | null; previous: number | null; kind: 'fit' | 'match' } {
  const match = job.latestGeneration?.matchScore;
  if (match) return { value: match.after, previous: match.before, kind: 'match' };
  return { value: job.fit?.score ?? null, previous: null, kind: 'fit' };
}
