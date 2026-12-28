import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_ROUTES } from '@core/constants/api.constant';
import { ApiResponse } from '@core/models/response/api-response.model';
import { DownloadedResume, extractDownloadedResume } from '@core/utils/download-response.util';
import {
  CoverLetterContent,
  CoverLetterView,
  GenerationDetail,
  ResumeTemplate,
  RunSnapshot,
  StartRunResult,
} from '../models/tailoring.model';

const route = API_ROUTES.createAPIRoute;
const T = API_ROUTES.TAILORING;

/** A low fit stops the run until the user says go on anyway. */
export interface LowFitWarning {
  type: string;
  jobs: { jobIndex: number; jobApplicationId: string | null; relevance: { score: number } }[];
}

export type StartRunOutcome = { kind: 'started'; run: StartRunResult } | { kind: 'low_fit'; warning: LowFitWarning };

/** Tailoring runs, the tailored resume (changes, render, download) and its cover letter. */
@Injectable({ providedIn: 'root' })
export class TailoringService {
  private readonly http = inject(HttpClient);

  templates(): Observable<ResumeTemplate[]> {
    return this.http
      .get<ApiResponse<ResumeTemplate[]>>(route(API_ROUTES.RESUME.TEMPLATE))
      .pipe(map((response) => (response.data ?? []) as ResumeTemplate[]));
  }

  /** Tailors saved jobs (uses one credit each once it finishes). */
  startRun(jobIds: string[], templateId: string, acknowledgeLowFit = false): Observable<StartRunOutcome> {
    const body = { jobs: jobIds.map((jobApplicationId) => ({ jobApplicationId })), templateId, acknowledgeLowFit };
    return this.http.post<ApiResponse<unknown>>(route(T.RUNS), body, { observe: 'response' }).pipe(
      map((response: HttpResponse<ApiResponse<unknown>>) => {
        const data = response.body?.data as Record<string, unknown>;
        if (data && 'runId' in data) return { kind: 'started', run: data as unknown as StartRunResult };
        return { kind: 'low_fit', warning: data as unknown as LowFitWarning };
      }),
    );
  }

  run(runId: string): Observable<RunSnapshot> {
    return this.http.get<ApiResponse<RunSnapshot>>(route(T.RUN(runId))).pipe(map((response) => response.data as RunSnapshot));
  }

  retryRunJob(runId: string, jobId: string): Observable<void> {
    return this.http.post(route(T.RUN_RETRY(runId, jobId)), {}).pipe(map(() => undefined));
  }

  generation(id: string): Observable<GenerationDetail> {
    return this.http.get<ApiResponse<GenerationDetail>>(route(T.GENERATION(id))).pipe(map((response) => response.data as GenerationDetail));
  }

  decideChange(
    id: string,
    changeId: string,
    status: 'accepted' | 'reverted' | 'edited',
    expectedVersion: number,
    editedText?: string,
  ): Observable<GenerationDetail> {
    return this.http
      .patch<ApiResponse<GenerationDetail>>(route(T.GENERATION_CHANGE(id, changeId)), { status, editedText, expectedVersion })
      .pipe(map((response) => response.data as GenerationDetail));
  }

  resetChanges(id: string, expectedVersion: number): Observable<GenerationDetail> {
    return this.http
      .post<ApiResponse<GenerationDetail>>(route(T.GENERATION_RESET(id)), { expectedVersion })
      .pipe(map((response) => response.data as GenerationDetail));
  }

  /** Re-renders the PDF in another template. No credit. */
  render(id: string, templateId: string): Observable<void> {
    return this.http.post(route(T.GENERATION_RENDER(id)), { templateId }).pipe(map(() => undefined));
  }

  download(id: string): Observable<DownloadedResume> {
    return this.http
      .get(route(`${API_ROUTES.RESUME.DOWNLOAD}/${id}`), { observe: 'response', responseType: 'blob' })
      .pipe(map((response) => extractDownloadedResume(response)));
  }

  /** Writes the letter of a tailored resume (once; a repeat returns it). */
  writeCoverLetter(generationId: string): Observable<CoverLetterView> {
    return this.http
      .post<ApiResponse<CoverLetterView>>(route(API_ROUTES.RESUME.COVER_LETTER), { resumeGenerationId: generationId })
      .pipe(map((response) => response.data as CoverLetterView));
  }

  coverLetter(generationId: string): Observable<CoverLetterView> {
    return this.http
      .get<ApiResponse<CoverLetterView>>(route(T.COVER_LETTER_ONE(generationId)))
      .pipe(map((response) => response.data as CoverLetterView));
  }

  saveCoverLetter(generationId: string, version: number, letter: Partial<CoverLetterContent>): Observable<CoverLetterView> {
    return this.http
      .patch<ApiResponse<CoverLetterView>>(route(T.COVER_LETTER_ONE(generationId)), { ...letter, version })
      .pipe(map((response) => response.data as CoverLetterView));
  }

  downloadCoverLetter(generationId: string): Observable<DownloadedResume> {
    return this.http
      .get(route(API_ROUTES.RESUME.COVER_LETTER_DOWNLOAD(generationId)), { observe: 'response', responseType: 'blob' })
      .pipe(map((response) => extractDownloadedResume(response)));
  }
}
