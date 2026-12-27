/** GET resume-tailoring/profile-questions item. */
export interface OnboardingQuestion {
  id: string;
  workExperienceIndex: number;
  bulletPointIndex: number;
  originalBulletPoint: string;
  questionText: string;
  userResponse: string | null;
  isAnswered: boolean;
  isSkipped: boolean;
  exampleAnswer: string | null;
  orderIndex: number;
  companyName: string | null;
}

/** One answer of POST profile-questions/answers: text answers it, skip keeps it on the to-do list. */
export interface OnboardingAnswer {
  questionId: string;
  response?: string;
  skip?: boolean;
}
