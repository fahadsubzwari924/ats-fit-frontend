import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ButtonDirective, IconComponent, ScoreRingComponent, SpinnerComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { ChangeDecision, DiffBlockComponent } from '../../../components/diff-block/diff-block.component';
import { TrustBadgeComponent } from '../../../components/trust-badge/trust-badge.component';
import { TAILORING_STAGES } from '../../../constants/tailoring.constants';
import { ChangeEntry, PaperLine } from '../../../models/tailoring.model';
import { TailoringService } from '../../../services/tailoring.service';
import { JobPageStore } from '../job-page.store';

const STALL_SECONDS = 90;

/** Resume: honest progress while tailoring, then the tailored page, what changed and every edit to review. */
@Component({
  selector: 'app-job-resume-tab',
  standalone: true,
  imports: [ButtonDirective, IconComponent, ScoreRingComponent, SpinnerComponent, DiffBlockComponent, TrustBadgeComponent],
  templateUrl: './resume-tab.component.html',
  styleUrls: ['./tabs.scss', './resume-tab.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumeTabComponent implements OnInit, OnDestroy {
  protected readonly store = inject(JobPageStore);
  private readonly tailoringService = inject(TailoringService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);
  private clock: ReturnType<typeof setInterval> | null = null;

  protected readonly now = signal(Date.now());
  protected readonly highlight = signal(true);
  protected readonly busyChange = signal<string | null>(null);
  protected readonly rendering = signal(false);
  protected readonly detail = this.store.generation;

  protected readonly stages = computed(() => {
    const run = this.store.runJob();
    const active = run?.stage ?? this.store.summary()?.activeRun?.stage ?? null;
    const failed = run?.state === 'failed';
    const index = TAILORING_STAGES.findIndex((s) => s.id === active);
    return TAILORING_STAGES.map((stage, i) => ({
      ...stage,
      status: index === -1 ? 'pending' : i < index ? 'done' : i === index ? (failed ? 'failed' : 'active') : 'pending',
    }));
  });
  protected readonly elapsed = computed(() => {
    const run = this.store.runJob();
    const started = run?.startedAt ? new Date(run.startedAt).getTime() : this.store.runStartedAt();
    return started ? Math.max(0, Math.floor((this.now() - started) / 1000)) : 0;
  });
  protected readonly elapsedText = computed(() => {
    const s = this.elapsed();
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });
  protected readonly stalled = computed(() => this.store.isTailoring() && this.elapsed() > STALL_SECONDS);
  protected readonly errorText = computed(
    () => this.store.runJob()?.error?.message || 'Something went wrong while tailoring. Your credit wasn’t used.',
  );

  protected readonly changes = computed(() => this.detail()?.changes ?? []);
  protected readonly changeMap = computed(() => new Map(this.changes().map((c) => [c.id, c])));
  protected readonly summary = computed(() => {
    let bullets = 0;
    let numbers = 0;
    let summaryChanged = false;
    const keywords = new Set<string>();
    for (const c of this.changes()) {
      if (c.status === 'reverted') continue;
      if (c.kind === 'summary') summaryChanged = true;
      else bullets++;
      if (c.source === 'answer') numbers += c.numbersAdded.length;
      c.keywordsAdded.forEach((k) => keywords.add(k));
    }
    return { bullets, numbers, keywords: [...keywords], summaryChanged };
  });
  protected readonly pending = computed(() => this.changes().filter((c) => c.status === 'pending').length);

  constructor() {
    effect(() => {
      if (this.store.generationId() && !this.store.isTailoring()) this.store.loadGeneration();
    });
  }

  ngOnInit(): void {
    this.clock = setInterval(() => {
      if (this.store.isTailoring()) this.now.set(Date.now());
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.clock) clearInterval(this.clock);
  }

  protected join(parts: (string | null | undefined)[]): string {
    return parts.filter(Boolean).join(' · ');
  }

  protected marked(line: PaperLine | null | undefined): boolean {
    if (!this.highlight() || !line?.changeId) return false;
    const change = this.changeMap().get(line.changeId);
    return !!change && change.status !== 'reverted';
  }

  protected goTo(kind: 'bullets' | 'numbers' | 'keywords' | 'summary'): void {
    const first = this.changes().find((c: ChangeEntry) => {
      if (c.status === 'reverted') return false;
      if (kind === 'summary') return c.kind === 'summary';
      if (kind === 'numbers') return c.source === 'answer' && c.numbersAdded.length > 0;
      if (kind === 'keywords') return c.keywordsAdded.length > 0;
      return c.kind !== 'summary';
    });
    const el = first && document.getElementById(`change-${first.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus({ preventScroll: true });
  }

  protected decide(change: ChangeEntry, decision: ChangeDecision): void {
    const detail = this.detail();
    if (!detail) return;
    this.busyChange.set(change.id);
    this.tailoringService
      .decideChange(detail.id, change.id, decision.status, detail.decisions.version, decision.editedText)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.busyChange.set(null);
          this.store.setGeneration(updated);
        },
        error: (error) => {
          this.busyChange.set(null);
          if (error?.status === 409) {
            this.toast.error('This resume changed in another tab', 'We loaded the latest version. Try again.');
            this.store.loadGeneration(true);
          } else {
            this.toast.error('We couldn’t save that', this.apiError.parse(error).message);
          }
        },
      });
  }

  protected resetAll(): void {
    const detail = this.detail();
    if (!detail) return;
    this.tailoringService
      .resetChanges(detail.id, detail.decisions.version)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.store.setGeneration(updated);
          this.toast.success('Back to the tailored version');
        },
        error: (error) => this.toast.error('We couldn’t reset the changes', this.apiError.parse(error).message),
      });
  }

  /** Switching template re-renders the same text. No credit. */
  protected useTemplate(templateId: string): void {
    const detail = this.detail();
    if (!detail || templateId === detail.templateId) {
      this.store.templateId.set(templateId);
      return;
    }
    this.rendering.set(true);
    this.tailoringService
      .render(detail.id, templateId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.rendering.set(false);
          this.store.templateId.set(templateId);
          this.store.setGeneration({ ...detail, templateId });
          this.toast.success('Template changed', 'Your PDF uses the new layout. No credit used.');
        },
        error: (error) => {
          this.rendering.set(false);
          this.toast.error('We couldn’t change the template', this.apiError.parse(error).message);
        },
      });
  }
}
