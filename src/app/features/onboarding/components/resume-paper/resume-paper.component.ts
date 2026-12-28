import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/design-system';
import { ActiveResume, isReadResume, ResumePaperBullet, ResumePaperEducation } from '../../models/resume-paper.model';

/** What the paper is showing, which decides the marks on each line. */
export type ResumePaperMode = 'empty' | 'reading' | 'found' | 'numbers' | 'ready' | 'base';

/**
 * The user's resume as a printed page, centre stage through onboarding.
 * It only ever shows what was read from their file and what they typed:
 * - found: lines that could use a number get a numbered pin;
 * - numbers: the lines being asked about are tinted, answers appear inline;
 * - ready: answered lines show the rewrite (or the answer while it runs).
 * - base (My resume): answered lines are tinted, lines that could still use a
 *   number get a dashed underline, and the summary shows.
 */
@Component({
  selector: 'app-resume-paper',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './resume-paper.component.html',
  styleUrl: './resume-paper.component.scss',
})
export class ResumePaperComponent {
  readonly resume = input<ActiveResume | null>(null);
  readonly mode = input<ResumePaperMode>('empty');
  /** numbers mode: question id → its number in the task panel. */
  readonly focus = input<ReadonlyMap<string, number>>(new Map());
  /** numbers mode: what the user has typed so far, by question id. */
  readonly answers = input<Readonly<Record<string, string>>>({});

  protected readonly paper = computed(() => {
    const resume = this.resume();
    return isReadResume(resume) ? resume : null;
  });

  protected readonly contactLine = computed(() => {
    const contact = this.paper()?.contact;
    if (!contact) return '';
    return [contact.title, contact.email, contact.location].filter(Boolean).join(' · ');
  });

  /** found mode numbers every line that has a question, in reading order. */
  protected readonly foundNumbers = computed(() => {
    const numbers = new Map<string, number>();
    let next = 1;
    for (const role of this.paper()?.experience ?? []) {
      for (const bullet of role.bullets) {
        if (bullet.questionId) numbers.set(bullet.questionId, next++);
      }
    }
    return numbers;
  });

  protected readonly skeletonRows = [36, 58, 20, 94, 86, 90, 72, 50, 88, 30, 80];

  protected dates(start: string | null, end: string | null): string {
    if (!start && !end) return '';
    return `${start ?? ''} – ${end ?? 'Present'}`;
  }

  protected schoolLine(school: ResumePaperEducation): string {
    const degree = [school.degree, school.major].filter(Boolean).join(', ');
    return [degree, school.institution, school.endDate].filter(Boolean).join(' · ');
  }

  protected pinNumber(bullet: ResumePaperBullet): number | null {
    if (!bullet.questionId) return null;
    if (this.mode() === 'found') return this.foundNumbers().get(bullet.questionId) ?? null;
    if (this.mode() === 'numbers') return this.focus().get(bullet.questionId) ?? null;
    return null;
  }

  protected typedAnswer(bullet: ResumePaperBullet): string {
    return bullet.questionId ? (this.answers()[bullet.questionId] ?? '').trim() : '';
  }

  protected isImproved(bullet: ResumePaperBullet): boolean {
    const mode = this.mode();
    return (mode === 'ready' || mode === 'base') && bullet.answered && !!(bullet.enrichedText || bullet.answerText);
  }

  /** base mode: a line we ask about that has no answer yet. */
  protected isWeak(bullet: ResumePaperBullet): boolean {
    return this.mode() === 'base' && !!bullet.questionId && !bullet.answered;
  }
}
