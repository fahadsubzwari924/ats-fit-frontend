export type JobTimelineKind = string;

export interface JobTimelineEvent {
  id: string;
  kind: JobTimelineKind;
  occurredAt: string;
  title: string;
  detail?: string;
  refs: Record<string, unknown>;
}

export interface JobNote {
  id: string;
  jobApplicationId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}
