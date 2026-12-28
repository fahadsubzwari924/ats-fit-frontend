import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ButtonDirective, ContextHelpComponent, IconComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { OnboardingService } from '@features/onboarding/services/onboarding.service';
import { OnboardingQuestion } from '@features/onboarding/models/onboarding-question.model';
import { MyResumeStore } from '../my-resume.store';

interface QuestionGroup {
  company: string;
  questions: OnboardingQuestion[];
}

/**
 * Your numbers: one question at a time, saved one by one so the user can stop
 * anytime. The list never reorders; answered lines keep their place.
 */
@Component({
  selector: 'app-numbers-tab',
  standalone: true,
  imports: [ButtonDirective, ContextHelpComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './numbers-tab.component.html',
  styleUrl: './numbers-tab.component.scss',
})
export class NumbersTabComponent {
  protected readonly store = inject(MyResumeStore);
  private readonly onboarding = inject(OnboardingService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);

  protected readonly selectedId = signal<string | null>(null);
  protected readonly draft = signal('');
  protected readonly saving = signal(false);

  protected readonly questions = this.store.questions;
  protected readonly counts = this.store.counts;

  protected readonly groups = computed<QuestionGroup[]>(() => {
    const groups: QuestionGroup[] = [];
    for (const q of this.questions()) {
      const company = q.companyName || this.role(q)?.company || 'Other';
      const last = groups[groups.length - 1];
      if (last && last.company === company) last.questions.push(q);
      else groups.push({ company, questions: [q] });
    }
    return groups;
  });

  protected readonly open = computed(() => this.questions().filter((q) => !q.isAnswered));
  protected readonly selected = computed(
    () => this.questions().find((q) => q.id === this.selectedId()) ?? null,
  );
  protected readonly position = computed(() => {
    const current = this.selected();
    if (!current || current.isAnswered) return '';
    const open = this.open();
    const index = open.findIndex((q) => q.id === current.id);
    return `${index + 1} of ${open.length} left`;
  });
  protected readonly allDone = computed(() => this.counts().total > 0 && this.counts().open === 0);
  protected readonly preview = computed(() => this.draft().trim());

  constructor() {
    // Start on the first open question, and keep a selection once the list loads.
    effect(() => {
      const list = this.questions();
      const id = this.selectedId();
      if (!list.length || (id && list.some((q) => q.id === id))) return;
      this.select(list.find((q) => !q.isAnswered) ?? list[0]);
    });
  }

  protected role(question: OnboardingQuestion) {
    return this.store.paper()?.experience[question.workExperienceIndex] ?? null;
  }

  protected roleLine(question: OnboardingQuestion): string {
    const role = this.role(question);
    return [question.companyName || role?.company, role?.position].filter(Boolean).join(' · ');
  }

  protected stem(question: OnboardingQuestion): string {
    return question.originalBulletPoint.trim().replace(/[.;:]+$/, '');
  }

  protected select(question: OnboardingQuestion): void {
    this.selectedId.set(question.id);
    this.draft.set(question.userResponse ?? '');
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      this.save();
    }
  }

  protected save(): void {
    const question = this.selected();
    const text = this.draft().trim();
    if (!question || !text || this.saving()) return;
    const remaining = this.open().filter((q) => q.id !== question.id).length;
    this.submit(question, { questionId: question.id, response: text }, remaining === 0, {
      ...question,
      userResponse: text,
      isAnswered: true,
      isSkipped: false,
    });
  }

  protected skip(): void {
    const question = this.selected();
    if (!question || this.saving()) return;
    if (question.isAnswered) {
      this.next(question);
      return;
    }
    this.submit(question, { questionId: question.id, skip: true }, false, { ...question, isSkipped: true });
  }

  private submit(
    question: OnboardingQuestion,
    answer: { questionId: string; response?: string; skip?: boolean },
    complete: boolean,
    updated: OnboardingQuestion,
  ): void {
    this.saving.set(true);
    this.onboarding.saveAnswers([answer], complete).subscribe({
      next: () => {
        this.saving.set(false);
        this.store.setQuestion(updated);
        if (updated.isAnswered) this.store.refreshResume();
        this.next(question);
      },
      error: (error) => {
        this.saving.set(false);
        this.toast.error('Your answer wasn’t saved', this.apiError.parse(error).message);
      },
    });
  }

  /** The next open question after this one, wrapping round; none when all are answered. */
  private next(from: OnboardingQuestion): void {
    const list = this.questions();
    const start = list.findIndex((q) => q.id === from.id);
    for (let step = 1; step <= list.length; step++) {
      const candidate = list[(start + step) % list.length];
      if (!candidate.isAnswered && candidate.id !== from.id) {
        this.select(candidate);
        return;
      }
    }
    this.draft.set('');
  }
}
