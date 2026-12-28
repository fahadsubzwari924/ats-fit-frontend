import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, IconComponent, SpinnerComponent, TairlyIconName, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { MarkAppliedChoice, MarkAppliedComponent } from '../../../components/mark-applied/mark-applied.component';
import { JobTimelineEvent } from '../../../models/job-activity.model';
import { JobContact, JobContactRole } from '../../../models/job.model';
import { JobStatusService } from '../../../services/job-status.service';
import { JobsService } from '../../../services/jobs.service';
import { nextStepView } from '../../../utils/next-step.util';
import { dateTime, shortDate, toDateInput } from '../../../utils/relative-time.util';
import { JobPageStore } from '../job-page.store';

const EVENT_LOOK: Record<string, { icon: TairlyIconName; tone: string }> = {
  saved: { icon: 'bookmark', tone: 'neutral' },
  created: { icon: 'plus', tone: 'neutral' },
  status_changed: { icon: 'arrow-right', tone: 'info' },
  tailored: { icon: 'wand', tone: 'primary' },
  resume_downloaded: { icon: 'download', tone: 'success' },
  cover_letter_written: { icon: 'mail', tone: 'primary' },
  cover_letter_downloaded: { icon: 'download', tone: 'success' },
  interview_reminder: { icon: 'bell', tone: 'warning' },
  interview: { icon: 'calendar', tone: 'info' },
  note_added: { icon: 'pencil', tone: 'neutral' },
};

const NEXT_TITLES: Record<string, { title: string; why: string }> = {
  tailor: { title: 'Tailor your resume for this job', why: 'About 1 minute. You see every change before you download.' },
  apply: { title: 'Apply, your resume is ready', why: 'Send it, then mark it applied so we can remind you to follow up.' },
  follow_up: { title: 'Send a short follow-up', why: 'A polite note a week after applying keeps you on their radar. We don’t send anything for you.' },
  prepare_interview: { title: 'Prepare for your interview', why: 'Look over the job and your tailored resume before you talk.' },
  decide_offer: { title: 'Decide on the offer', why: 'Note the numbers and reply before the deadline.' },
  view_progress: { title: 'Your resume is being tailored', why: 'You can leave this page. We’ll keep working.' },
  waiting: { title: 'Waiting to hear back', why: 'Nothing to do right now. Add an update when you hear from them.' },
};

export const CONTACT_ROLES: readonly { id: JobContactRole; label: string }[] = [
  { id: 'recruiter', label: 'Recruiter' },
  { id: 'hiring_manager', label: 'Hiring manager' },
  { id: 'interviewer', label: 'Interviewer' },
  { id: 'other', label: 'Other' },
];

const PRIORITIES = [
  { id: '', label: 'Not set' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'top_choice', label: 'Top choice' },
];

const SOURCES = [
  { id: '', label: 'Not set' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'indeed', label: 'Indeed' },
  { id: 'glassdoor', label: 'Glassdoor' },
  { id: 'wellfound', label: 'Wellfound' },
  { id: 'company_site', label: 'Company site' },
  { id: 'referral', label: 'Referral' },
  { id: 'recruiter_outreach', label: 'Recruiter reached out' },
  { id: 'other', label: 'Other' },
];

/** Application: the next step, what happened so far, what you sent, people and more details. */
@Component({
  selector: 'app-job-application-tab',
  standalone: true,
  imports: [FormsModule, ButtonDirective, IconComponent, SpinnerComponent, MarkAppliedComponent],
  templateUrl: './application-tab.component.html',
  styleUrls: ['./tabs.scss', './application-tab.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApplicationTabComponent implements OnInit {
  protected readonly store = inject(JobPageStore);
  private readonly jobsService = inject(JobsService);
  private readonly jobStatus = inject(JobStatusService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly roles = CONTACT_ROLES;
  protected readonly priorities = PRIORITIES;
  protected readonly sources = SOURCES;
  protected readonly today = toDateInput(new Date());
  protected readonly events = signal<JobTimelineEvent[] | null>(null);
  protected readonly addingUpdate = signal(false);
  protected readonly updateTitle = signal('');
  protected readonly updateDate = signal(this.today);
  protected readonly updateNote = signal('');
  protected readonly savingUpdate = signal(false);
  protected readonly addingPerson = signal(false);
  protected readonly person = signal<JobContact>({ role: 'recruiter', name: '' });
  protected readonly savingPeople = signal(false);
  protected readonly priority = signal('');
  protected readonly source = signal('');
  protected readonly salaryMin = signal<number | null>(null);
  protected readonly salaryMax = signal<number | null>(null);
  protected readonly currency = signal('');
  protected readonly savingDetails = signal(false);

  protected readonly next = computed(() => {
    const job = this.store.summary();
    if (!job) return null;
    const view = nextStepView(job);
    const copy = NEXT_TITLES[job.nextStep.kind] ?? NEXT_TITLES['waiting'];
    return { ...copy, view, kind: job.nextStep.kind };
  });
  protected readonly contacts = computed(() => this.store.record()?.contacts ?? []);
  protected readonly detailsDirty = computed(() => {
    const r = this.store.record();
    if (!r) return false;
    return (
      this.priority() !== (r.priority ?? '') ||
      this.source() !== (r.jobBoardSource ?? '') ||
      this.salaryMin() !== r.salaryMin ||
      this.salaryMax() !== r.salaryMax ||
      this.currency() !== (r.salaryCurrency ?? '')
    );
  });

  constructor() {
    effect(() => {
      const r = this.store.record();
      if (!r) return;
      this.priority.set(r.priority ?? '');
      this.source.set(r.jobBoardSource ?? '');
      this.salaryMin.set(r.salaryMin);
      this.salaryMax.set(r.salaryMax);
      this.currency.set(r.salaryCurrency ?? '');
    });
  }

  ngOnInit(): void {
    this.loadTimeline();
  }

  protected look(event: JobTimelineEvent): { icon: TairlyIconName; tone: string } {
    return EVENT_LOOK[event.kind] ?? { icon: 'circle', tone: 'neutral' };
  }

  protected when(iso: string): string {
    return dateTime(iso);
  }

  protected date(iso: string | null | undefined): string {
    return shortDate(iso);
  }

  protected roleLabel(role: JobContactRole): string {
    return CONTACT_ROLES.find((r) => r.id === role)?.label ?? 'Contact';
  }

  protected markApplied(choice: MarkAppliedChoice): void {
    this.jobStatus
      .change(this.store.jobId(), 'applied', choice, () => this.refresh())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (record) => {
          this.store.setRecord(record);
          this.refresh();
        },
        error: (error) => this.toast.error('We couldn’t change the status', this.apiError.parse(error).message),
      });
  }

  protected addUpdate(): void {
    const title = this.updateTitle().trim();
    if (!title) return;
    const [y, m, d] = this.updateDate().split('-').map(Number);
    this.savingUpdate.set(true);
    this.jobsService
      .addEvent(this.store.jobId(), title, new Date(y, m - 1, d, 12).toISOString(), this.updateNote().trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingUpdate.set(false);
          this.addingUpdate.set(false);
          this.updateTitle.set('');
          this.updateNote.set('');
          this.updateDate.set(this.today);
          this.loadTimeline();
        },
        error: (error) => {
          this.savingUpdate.set(false);
          this.toast.error('We couldn’t add the update', this.apiError.parse(error).message);
        },
      });
  }

  protected setPerson(field: keyof JobContact, value: string): void {
    this.person.update((p) => ({ ...p, [field]: value }));
  }

  protected addPerson(): void {
    const p = this.person();
    if (!p.name.trim()) return;
    const contact: JobContact = { role: p.role, name: p.name.trim() };
    if (p.email?.trim()) contact.email = p.email.trim();
    if (p.linkedin_url?.trim()) contact.linkedin_url = p.linkedin_url.trim();
    this.saveContacts([...this.contacts(), contact], () => {
      this.addingPerson.set(false);
      this.person.set({ role: 'recruiter', name: '' });
    });
  }

  protected removePerson(index: number): void {
    this.saveContacts(this.contacts().filter((_, i) => i !== index));
  }

  protected saveDetails(): void {
    const min = this.salaryMin();
    const max = this.salaryMax();
    if (min !== null && max !== null && min > max) {
      this.toast.error('Check the salary', 'The lowest is more than the highest.');
      return;
    }
    this.savingDetails.set(true);
    this.store
      .saveDetails({
        priority: this.priority() || null,
        jobBoardSource: this.source() || null,
        salaryMin: min,
        salaryMax: max,
        salaryCurrency: this.currency().trim().toUpperCase() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingDetails.set(false);
          this.toast.success('Details saved');
        },
        error: (error) => {
          this.savingDetails.set(false);
          this.toast.error('We couldn’t save the details', this.apiError.parse(error).message);
        },
      });
  }

  private saveContacts(contacts: JobContact[], done?: () => void): void {
    this.savingPeople.set(true);
    this.store
      .saveDetails({ contacts })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.savingPeople.set(false);
          done?.();
        },
        error: (error) => {
          this.savingPeople.set(false);
          this.toast.error('We couldn’t save people', this.apiError.parse(error).message);
        },
      });
  }

  private refresh(): void {
    this.store.refreshSummary().subscribe();
    this.loadTimeline();
  }

  private loadTimeline(): void {
    this.jobsService
      .timeline(this.store.jobId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (events) => this.events.set(events), error: () => this.events.set([]) });
  }
}
