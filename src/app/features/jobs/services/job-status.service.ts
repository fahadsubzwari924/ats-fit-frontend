import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { JobStatus, jobStatusInfo, ToastService } from '@shared/design-system';
import { JobRecord } from '../models/job.model';
import { FOLLOW_UP_DAYS } from '../constants/tailoring.constants';
import { addDays } from '../utils/relative-time.util';
import { JobsService } from './jobs.service';

export interface StatusChangeOptions {
  /** When the user applied; today when left out. */
  appliedAt?: Date;
  /** Remind to follow up this many days after applying; `null` for no reminder. */
  followUpDays?: number | null;
}

/** Moves a job to a new status and offers Undo in a toast. */
@Injectable({ providedIn: 'root' })
export class JobStatusService {
  private readonly jobsService = inject(JobsService);
  private readonly toast = inject(ToastService);

  change(jobId: string, status: JobStatus, options: StatusChangeOptions = {}, onUndone?: () => void): Observable<JobRecord> {
    let appliedAt: string | undefined;
    let followUp: string | null | undefined;
    if (status === 'applied') {
      const applied = options.appliedAt ?? new Date();
      appliedAt = applied.toISOString();
      const days = options.followUpDays === undefined ? FOLLOW_UP_DAYS : options.followUpDays;
      followUp = days === null ? null : addDays(applied, days).toISOString();
    }
    return this.jobsService.changeStatus(jobId, status, appliedAt, followUp).pipe(
      tap(() =>
        this.toast.success(`Moved to ${jobStatusInfo(status).label}`, undefined, {
          label: 'Undo',
          run: () =>
            this.jobsService.undoStatus(jobId).subscribe({
              next: () => onUndone?.(),
              error: () => this.toast.error('We couldn’t undo that', 'Change the status again from the job.'),
            }),
        }),
      ),
    );
  }
}
