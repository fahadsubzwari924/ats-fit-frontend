import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_ROUTES } from '@core/constants/api.constant';
import { ApiResponse } from '@core/models/response/api-response.model';
import { ReplaceResumeResponse, RestoreArchivedResumeResponse } from '@core/models/resume-replacement.model';
import { PastResume, ResumeDownloadLink, ResumeReplacementStatus } from '../models/my-resume.model';

const IDEMPOTENCY_HEADER = 'Idempotency-Key';
const route = API_ROUTES.createAPIRoute;
const U = API_ROUTES.USER;

/** My resume: the active file, past files, replacing, restoring and downloading. */
@Injectable({ providedIn: 'root' })
export class MyResumeService {
  private readonly http = inject(HttpClient);

  replacementStatus(): Observable<ResumeReplacementStatus> {
    return this.http
      .get<ApiResponse<ResumeReplacementStatus>>(route(U.RESUME_PROFILE_STATUS))
      .pipe(map((response) => response.data as ResumeReplacementStatus));
  }

  pastResumes(): Observable<PastResume[]> {
    return this.http
      .get<ApiResponse<{ items: PastResume[] }>>(route(U.PAST_RESUMES))
      .pipe(map((response) => (response.data as { items: PastResume[] }).items ?? []));
  }

  /** A presigned link to the active resume, valid for a few minutes. */
  activeDownload(): Observable<ResumeDownloadLink> {
    return this.http
      .get<ApiResponse<ResumeDownloadLink>>(route(U.ACTIVE_RESUME_DOWNLOAD))
      .pipe(map((response) => response.data as ResumeDownloadLink));
  }

  pastDownload(extractId: string): Observable<ResumeDownloadLink> {
    return this.http
      .get<ApiResponse<ResumeDownloadLink>>(route(U.PAST_RESUME_DOWNLOAD(extractId)))
      .pipe(map((response) => response.data as ResumeDownloadLink));
  }

  /** A repeat with the same key is safe. */
  replace(file: File, idempotencyKey: string): Observable<ReplaceResumeResponse> {
    const body = new FormData();
    body.append('file', file);
    return this.http
      .post<ApiResponse<ReplaceResumeResponse>>(route(U.REPLACE_RESUME), body, {
        headers: new HttpHeaders({ [IDEMPOTENCY_HEADER]: idempotencyKey }),
      })
      .pipe(map((response) => response.data as ReplaceResumeResponse));
  }

  restore(archivedExtractId: string): Observable<RestoreArchivedResumeResponse> {
    return this.http
      .post<ApiResponse<RestoreArchivedResumeResponse>>(route(U.RESTORE_ARCHIVED_RESUME), { archivedExtractId })
      .pipe(map((response) => response.data as RestoreArchivedResumeResponse));
  }
}
