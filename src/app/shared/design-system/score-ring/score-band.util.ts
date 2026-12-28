import { TairlyIconName } from '../icon/tairly-icons.constants';

export type ScoreBandKey = 'strong' | 'good' | 'fair' | 'low';

export interface ScoreBand {
  key: ScoreBandKey;
  label: string;
  icon: TairlyIconName;
}

/** Score bands shared by every ring and score text: Strong 80+, Good 65+, Fair 45+, Low. */
export const SCORE_BANDS: readonly (ScoreBand & { min: number })[] = [
  { min: 80, key: 'strong', label: 'Strong', icon: 'check-circle' },
  { min: 65, key: 'good', label: 'Good', icon: 'trending-up' },
  { min: 45, key: 'fair', label: 'Fair', icon: 'alert-circle' },
  { min: 0, key: 'low', label: 'Low', icon: 'alert-triangle' },
];

export function scoreBandOf(score: number): ScoreBand {
  return SCORE_BANDS.find((band) => score >= band.min) ?? SCORE_BANDS[SCORE_BANDS.length - 1];
}
