import { ProgressStep } from '@shared/design-system';
import { ResumePaperReading } from '../models/resume-paper.model';
import { READING_STAGES } from './onboarding.constants';

/** The server's reading stages as progress steps, with no percentage. */
export function readingSteps(reading: ResumePaperReading | null): ProgressStep[] {
  const stage = reading?.stage ?? 'queued';
  const failed = stage === 'failed';
  const current = READING_STAGES.findIndex((s) => s.id === stage);
  return READING_STAGES.map((s, i) => {
    if (failed) return { id: s.id, label: s.label, status: 'pending' as const };
    if (stage === 'done' || i < current) return { id: s.id, label: s.label, status: 'done' as const };
    // Queued: the first stage is about to start.
    const isActive = i === current || (current === -1 && i === 0);
    return isActive
      ? { id: s.id, label: s.label, status: 'active' as const, detail: s.detail }
      : { id: s.id, label: s.label, status: 'pending' as const };
  });
}
