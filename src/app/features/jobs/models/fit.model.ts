/** The saved fit check of a job (backend `JobRelevanceResult`). */
export type FitVerdict = 'low' | 'medium' | 'high' | 'unavailable';
export type FitDimensionLabel = 'Mismatch' | 'Partial' | 'Aligned';
export type ServerScoreBand = 'strong' | 'good' | 'not_recommended';

export interface FitDimension {
  score: number;
  label: FitDimensionLabel;
  reason?: string;
}

export interface FitGap {
  name: string;
  mustHave: boolean;
  inProfile: boolean;
}

export interface FitResult {
  score: number;
  verdict: FitVerdict;
  band?: ServerScoreBand | null;
  bandLabel?: string | null;
  dimensions: {
    techStack: FitDimension;
    roleType: FitDimension;
    experienceLevel: FitDimension;
  };
  gaps: string[];
  gapDetails?: FitGap[];
  strengths: string[];
  computedAt: string;
}

export type FitUnavailableReason = 'limit_reached' | 'failed' | 'no_resume';
