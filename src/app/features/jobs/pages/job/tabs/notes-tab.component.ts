import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, IconComponent, SpinnerComponent, ToastService } from '@shared/design-system';
import { ApiErrorService } from '@shared/services/api-error.service';
import { JobNote } from '../../../models/job-activity.model';
import { JobsService } from '../../../services/jobs.service';
import { timeAgo } from '../../../utils/relative-time.util';
import { JobPageStore } from '../job-page.store';

const NOTE_MAX = 5000;

/** Notes: your own notes on this job, newest first. */
@Component({
  selector: 'app-job-notes-tab',
  standalone: true,
  imports: [FormsModule, ButtonDirective, IconComponent, SpinnerComponent],
  styleUrl: './tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .nt { max-width: 720px; }
    .nt__new { display: flex; flex-direction: column; gap: var(--space-2); textarea { width: 100%; box-sizing: border-box; } }
    .nt__list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: var(--space-3); }
    .nt__note { display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-4); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--surface);
      textarea { width: 100%; box-sizing: border-box; } }
    .nt__body { margin: 0; white-space: pre-wrap; }
    .nt__bar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  `,
  template: `
    <div class="tab nt">
      <section class="tl-card tab__card" aria-labelledby="nt-new">
        <h2 id="nt-new" class="tab__h2">Add a note</h2>
        <form class="nt__new" (ngSubmit)="add()">
          <label class="tl-sr-only" for="nt-body">Note</label>
          <div class="tl-textarea tl-textarea--md"><textarea class="tl-textarea__control"
            id="nt-body"
            rows="3"
            name="body"
            [maxlength]="max"
            placeholder="Questions to ask, who you spoke to, how it went."
            [ngModel]="draft()"
            (ngModelChange)="draft.set($event)"
          ></textarea></div>
          <div class="nt__bar">
            <span class="tab__muted tab__small">Only you see your notes.</span>
            <button appButton variant="primary" size="sm" type="submit" [loading]="saving()" [disabled]="!draft().trim()">Add note</button>
          </div>
        </form>
      </section>

      @if (notes() === null) {
        <div class="tab__center"><app-spinner [size]="20" label="Loading notes" /></div>
      } @else if (notes()!.length) {
        <ul class="nt__list" aria-label="Notes">
          @for (note of notes()!; track note.id) {
            <li class="nt__note">
              @if (editingId() === note.id) {
                <label class="tl-sr-only" [for]="'nt-edit-' + note.id">Edit note</label>
                <div class="tl-textarea tl-textarea--sm"><textarea class="tl-textarea__control" [id]="'nt-edit-' + note.id" rows="3" [maxlength]="max" [ngModel]="editText()" (ngModelChange)="editText.set($event)"></textarea></div>
                <div class="nt__bar">
                  <span></span>
                  <span class="tab__actions">
                    <button appButton variant="ghost" size="sm" type="button" (click)="editingId.set(null)">Cancel</button>
                    <button appButton variant="primary" size="sm" type="button" [loading]="saving()" [disabled]="!editText().trim()" (click)="saveEdit(note)">Save</button>
                  </span>
                </div>
              } @else {
                <p class="nt__body">{{ note.body }}</p>
                <div class="nt__bar">
                  <span class="tab__muted tab__small">{{ ago(note.updatedAt || note.createdAt) }}{{ note.updatedAt !== note.createdAt ? ' · edited' : '' }}</span>
                  <span class="tab__actions">
                    <button appButton variant="ghost" size="sm" type="button" (click)="startEdit(note)"><app-icon name="pencil" [size]="14" />Edit</button>
                    <button appButton variant="ghost" size="sm" type="button" (click)="remove(note)"><app-icon name="trash" [size]="14" />Delete</button>
                  </span>
                </div>
              }
            </li>
          }
        </ul>
      } @else {
        <p class="tab__muted">No notes yet.</p>
      }
    </div>
  `,
})
export class NotesTabComponent implements OnInit {
  private readonly store = inject(JobPageStore);
  private readonly jobsService = inject(JobsService);
  private readonly toast = inject(ToastService);
  private readonly apiError = inject(ApiErrorService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly max = NOTE_MAX;
  protected readonly notes = signal<JobNote[] | null>(null);
  protected readonly draft = signal('');
  protected readonly saving = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly editText = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected ago(iso: string): string {
    return timeAgo(iso);
  }

  protected add(): void {
    const body = this.draft().trim();
    if (!body) return;
    this.saving.set(true);
    this.jobsService
      .addNote(this.store.jobId(), body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.draft.set('');
          this.afterChange();
        },
        error: (error) => {
          this.saving.set(false);
          this.toast.error('We couldn’t add the note', this.apiError.parse(error).message);
        },
      });
  }

  protected startEdit(note: JobNote): void {
    this.editText.set(note.body);
    this.editingId.set(note.id);
  }

  protected saveEdit(note: JobNote): void {
    const body = this.editText().trim();
    if (!body) return;
    this.saving.set(true);
    this.jobsService
      .updateNote(this.store.jobId(), note.id, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editingId.set(null);
          this.load();
        },
        error: (error) => {
          this.saving.set(false);
          this.toast.error('We couldn’t save the note', this.apiError.parse(error).message);
        },
      });
  }

  protected remove(note: JobNote): void {
    this.jobsService
      .deleteNote(this.store.jobId(), note.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toast.success('Note deleted');
          this.afterChange();
        },
        error: (error) => this.toast.error('We couldn’t delete the note', this.apiError.parse(error).message),
      });
  }

  private afterChange(): void {
    this.load();
    this.store.refreshSummary().subscribe();
  }

  private load(): void {
    this.jobsService
      .notes(this.store.jobId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (notes) => this.notes.set(notes), error: () => this.notes.set([]) });
  }
}
