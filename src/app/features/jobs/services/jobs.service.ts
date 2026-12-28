import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_ROUTES } from '@core/constants/api.constant';
import { ApiResponse } from '@core/models/response/api-response.model';
import { JobStatus } from '@shared/design-system';
import { JobNote, JobTimelineEvent } from '../models/job-activity.model';
import {
  JobDetailsPatch,
  JobListItem,
  JobListPage,
  JobListQuery,
  JobRecord,
  JobWithFit,
  NewJobInput,
  TrackJobInput,
} from '../models/job.model';
import { toJobRecord, toJobRecordBody } from './job-record.mapper';

const route = API_ROUTES.createAPIRoute;
const JOBS = API_ROUTES.JOBS;

/** Jobs: the list, one job, saving pasted jobs, status, notes and timeline. */
@Injectable({ providedIn: 'root' })
export class JobsService {
  private readonly http = inject(HttpClient);

  list(query: JobListQuery = {}): Observable<JobListPage> {
    let params = new HttpParams();
    if (query.q) params = params.set('q', query.q);
    if (query.stage?.length) params = params.set('stage', query.stage.join(','));
    if (query.needsYou !== undefined) params = params.set('needs_you', String(query.needsYou));
    if (query.includeArchived) params = params.set('include_archived', 'true');
    if (query.sort) params = params.set('sort', query.sort);
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.offset) params = params.set('offset', String(query.offset));
    return this.http
      .get<ApiResponse<JobListPage>>(route(JOBS.LIST), { params })
      .pipe(map((response) => response.data as JobListPage));
  }

  /** Fit, latest tailored resume, active run and next step of one job. */
  getSummary(id: string): Observable<JobListItem> {
    return this.http.get<ApiResponse<JobListItem>>(route(JOBS.ONE(id))).pipe(map((response) => response.data as JobListItem));
  }

  /** The full record: description, people, dates and more details. */
  getRecord(id: string): Observable<JobRecord> {
    return this.http
      .get<ApiResponse<Record<string, unknown>>>(route(JOBS.RECORD(id)))
      .pipe(map((response) => toJobRecord(response.data as Record<string, unknown>)));
  }

  /** Saves a pasted job and runs its first fit check (free; uses a fit check). */
  create(input: NewJobInput): Observable<JobWithFit> {
    return this.http.post<ApiResponse<Record<string, unknown>>>(route(JOBS.LIST), input).pipe(map((response) => toJobWithFit(response.data)));
  }

  recheckFit(id: string): Observable<JobWithFit> {
    return this.http.post<ApiResponse<Record<string, unknown>>>(route(JOBS.FIT(id)), {}).pipe(map((response) => toJobWithFit(response.data)));
  }

  /** A job applied to elsewhere. Only company and position are needed. */
  track(input: TrackJobInput): Observable<JobRecord> {
    const body = {
      application_source: 'direct_apply',
      company_name: input.companyName,
      job_position: input.jobPosition,
      status: input.status,
      applied_at: input.appliedAt,
      follow_up_date: input.followUpDate,
      job_url: input.jobUrl || undefined,
      job_description: input.jobDescription || undefined,
    };
    return this.http
      .post<ApiResponse<Record<string, unknown>>>(route(JOBS.APPLICATIONS), body)
      .pipe(map((response) => toJobRecord(response.data as Record<string, unknown>)));
  }

  update(id: string, patch: JobDetailsPatch): Observable<JobRecord> {
    return this.http
      .put<ApiResponse<Record<string, unknown>>>(route(JOBS.RECORD(id)), toJobRecordBody(patch))
      .pipe(map((response) => toJobRecord(response.data as Record<string, unknown>)));
  }

  /** Mark as Applied (with a date and an optional follow-up) or any other status. */
  changeStatus(id: string, status: JobStatus, appliedAt?: string, followUpDate?: string | null): Observable<JobRecord> {
    const body = { status, applied_at: appliedAt, follow_up_date: followUpDate };
    return this.http
      .patch<ApiResponse<Record<string, unknown>>>(route(JOBS.STATUS(id)), body)
      .pipe(map((response) => toJobRecord(response.data as Record<string, unknown>)));
  }

  undoStatus(id: string): Observable<JobRecord> {
    return this.http
      .post<ApiResponse<Record<string, unknown>>>(route(JOBS.STATUS_UNDO(id)), {})
      .pipe(map((response) => toJobRecord(response.data as Record<string, unknown>)));
  }

  archive(id: string): Observable<void> {
    return this.http.post(route(JOBS.ARCHIVE(id)), {}).pipe(map(() => undefined));
  }

  unarchive(id: string): Observable<void> {
    return this.http.post(route(JOBS.UNARCHIVE(id)), {}).pipe(map(() => undefined));
  }

  timeline(id: string): Observable<JobTimelineEvent[]> {
    return this.http
      .get<ApiResponse<{ events: JobTimelineEvent[] }>>(route(JOBS.TIMELINE(id)))
      .pipe(map((response) => (response.data as { events: JobTimelineEvent[] }).events ?? []));
  }

  /** "Add an update": the user's own dated line on the timeline. */
  addEvent(id: string, title: string, occurredAt: string, note?: string): Observable<void> {
    return this.http
      .post(route(JOBS.EVENTS(id)), { title, occurred_at: occurredAt, note: note || undefined })
      .pipe(map(() => undefined));
  }

  notes(id: string): Observable<JobNote[]> {
    return this.http
      .get<ApiResponse<{ items: JobNote[] }>>(route(JOBS.NOTES(id)))
      .pipe(map((response) => (response.data as { items: JobNote[] }).items ?? []));
  }

  addNote(id: string, body: string): Observable<JobNote> {
    return this.http.post<ApiResponse<JobNote>>(route(JOBS.NOTES(id)), { body }).pipe(map((response) => response.data as JobNote));
  }

  updateNote(id: string, noteId: string, body: string): Observable<JobNote> {
    return this.http.put<ApiResponse<JobNote>>(route(JOBS.NOTE(id, noteId)), { body }).pipe(map((response) => response.data as JobNote));
  }

  deleteNote(id: string, noteId: string): Observable<void> {
    return this.http.delete(route(JOBS.NOTE(id, noteId))).pipe(map(() => undefined));
  }
}

function toJobWithFit(data: unknown): JobWithFit {
  const raw = data as Record<string, unknown>;
  return { ...(raw as unknown as JobWithFit), job: toJobRecord(raw['job'] as Record<string, unknown>) };
}
