import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_ROUTES } from '@core/constants/api.constant';
import { ApiResponse } from '@core/models/response/api-response.model';
import { User } from '@core/models/user/user.model';
import { OnboardingStep } from '@core/models/user/onboarding-step.type';
import { ActiveResume } from '../models/resume-paper.model';
import { OnboardingAnswer, OnboardingQuestion } from '../models/onboarding-question.model';

const IDEMPOTENCY_HEADER = 'Idempotency-Key';

@Injectable({ providedIn: 'root' })
export class OnboardingService {
  private readonly http = inject(HttpClient);

  /** Saves the screen the user is on. The server may keep a later step; the reply says which. */
  moveToStep(step: OnboardingStep): Observable<User> {
    return this.http
      .patch<ApiResponse<unknown>>(API_ROUTES.createAPIRoute(API_ROUTES.USER.ONBOARDING_STEP), { step })
      .pipe(map((response) => new User(response.data)));
  }

  /** Adds (or, during setup, swaps) the resume. A repeat with the same key is safe. */
  uploadResume(file: File, idempotencyKey: string): Observable<void> {
    const body = new FormData();
    body.append('resumeFile', file);
    return this.http
      .post<ApiResponse<unknown>>(API_ROUTES.createAPIRoute(API_ROUTES.USER.ONBOARDING_RESUME), body, {
        headers: new HttpHeaders({ [IDEMPOTENCY_HEADER]: idempotencyKey }),
      })
      .pipe(map(() => undefined));
  }

  getActiveResume(): Observable<ActiveResume> {
    return this.http
      .get<ApiResponse<ActiveResume>>(API_ROUTES.createAPIRoute(API_ROUTES.USER.ACTIVE_RESUME))
      .pipe(map((response) => response.data as ActiveResume));
  }

  retryRead(extractId: string): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(API_ROUTES.createAPIRoute(API_ROUTES.USER.RETRY_RESUME_READ(extractId)), {})
      .pipe(map(() => undefined));
  }

  getQuestions(): Observable<OnboardingQuestion[]> {
    return this.http
      .get<ApiResponse<OnboardingQuestion[]>>(API_ROUTES.createAPIRoute(API_ROUTES.PROFILE.QUESTIONS))
      .pipe(map((response) => (response.data ?? []) as OnboardingQuestion[]));
  }

  /** `complete` queues the rewrite of the answered lines now. */
  saveAnswers(answers: OnboardingAnswer[], complete: boolean): Observable<void> {
    return this.http
      .post<ApiResponse<unknown>>(API_ROUTES.createAPIRoute(API_ROUTES.PROFILE.ANSWERS), { answers, complete })
      .pipe(map(() => undefined));
  }
}
