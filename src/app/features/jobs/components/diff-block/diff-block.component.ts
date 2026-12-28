import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, IconComponent } from '@shared/design-system';
import { ChangeEntry } from '../../models/tailoring.model';
import { diffWords } from '../../utils/word-diff.util';

export interface ChangeDecision {
  status: 'accepted' | 'reverted' | 'edited';
  editedText?: string;
}

const SECTION: Record<ChangeEntry['kind'], string> = {
  summary: 'Summary',
  bullet: 'Experience',
  skills: 'Skills',
  title: 'Headline',
  removed: 'Removed line',
};

/** One tailored line: before and after, where it came from, and Accept / Edit / Revert (design system `DiffBlock`). */
@Component({
  selector: 'app-diff-block',
  standalone: true,
  imports: [FormsModule, ButtonDirective, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: `
    @let c = change();
    @let reverted = c.status === 'reverted';
    <article
      [id]="'change-' + c.id"
      tabindex="-1"
      [attr.aria-label]="sectionLabel() + ', ' + stateText()"
      [class]="'tl-diff tl-diff--' + (c.status === 'edited' ? 'accepted' : c.status)"
      [class.tl-diff--editing]="editing()"
    >
      <header class="tl-diff__head">
        <span class="tl-diff__section">{{ sectionLabel() }}</span>
        <span [class]="'tl-src tl-src--' + source()">
          <app-icon [name]="source() === 'answer' ? 'message-square' : source() === 'edited' ? 'pencil' : 'wand'" [size]="12" [strokeWidth]="2" />
          {{ source() === 'answer' ? 'From your answer' : source() === 'edited' ? 'Edited by you' : 'Reworded' }}
          @if (source() === 'answer' && c.sourceDetail) {
            <span class="tl-src__detail">{{ c.sourceDetail }}</span>
          }
        </span>
        @if (c.keywordsAdded.length && !reverted) {
          <span class="tl-diff__kws">
            @for (keyword of c.keywordsAdded; track keyword) {
              <span class="tl-kw tl-kw--added tl-kw--sm"><app-icon name="sparkles" [size]="12" [strokeWidth]="2" class="tl-kw__icon" /><span class="tl-kw__text">{{ keyword }}</span></span>
            }
          </span>
        }
        <span class="tl-diff__state" role="status">
          @if (c.status === 'accepted' || c.status === 'edited') {
            <span class="tl-badge tl-badge--success"><app-icon name="check" [size]="12" />{{ c.status === 'edited' ? 'Edited' : 'Accepted' }}</span>
          } @else if (reverted) {
            <span class="tl-badge tl-badge--neutral"><app-icon name="undo" [size]="12" />Kept original</span>
          }
        </span>
      </header>
      <div class="tl-diff__body">
        <div class="tl-diff__line tl-diff__line--before" [class.tl-diff__line--current]="reverted">
          <span class="tl-diff__gutter">Before</span>
          <p class="tl-diff__text">
            @if (reverted) {
              {{ c.original }}
            } @else {
              @for (run of diff().before; track $index) {
                @if (run.changed) {
                  <span class="tl-diff__del">{{ run.text }}</span>{{ ' ' }}
                } @else {
                  {{ run.text + ' ' }}
                }
              }
            }
          </p>
        </div>
        @if (editing()) {
          <div class="tl-diff__line tl-diff__line--edit">
            <label class="tl-diff__gutter" [for]="'edit-' + c.id">Your edit</label>
            <div class="tl-diff__editor">
              <textarea
                #area
                [id]="'edit-' + c.id"
                class="tl-diff__area"
                rows="3"
                [ngModel]="draft()"
                (ngModelChange)="draft.set($event)"
                (keydown)="onEditKey($event)"
              ></textarea>
              <p class="tl-diff__hint">Keep it true. Press Ctrl+Enter to save or Esc to cancel.</p>
            </div>
          </div>
        } @else {
          <div class="tl-diff__line tl-diff__line--after" [class.tl-diff__line--dropped]="reverted">
            <span class="tl-diff__gutter">After</span>
            <p class="tl-diff__text">
              @if (reverted) {
                {{ current() }}
              } @else {
                @for (run of diff().after; track $index) {
                  @if (run.changed) {
                    <span class="tl-diff__ins">{{ run.text }}</span>{{ ' ' }}
                  } @else {
                    {{ run.text + ' ' }}
                  }
                }
              }
            </p>
          </div>
        }
      </div>
      <footer class="tl-diff__actions">
        @if (editing()) {
          <button appButton size="sm" variant="primary" type="button" [disabled]="busy() || !draft().trim()" (click)="saveEdit()"><app-icon name="check" [size]="14" />Save edit</button>
          <button appButton size="sm" variant="ghost" type="button" (click)="editing.set(false)">Cancel</button>
        } @else if (c.status === 'pending') {
          <button appButton size="sm" type="button" [disabled]="busy()" (click)="decided.emit({ status: 'accepted' })"><app-icon name="check" [size]="14" />Accept</button>
          <button appButton size="sm" variant="ghost" type="button" [disabled]="busy()" (click)="startEdit()"><app-icon name="pencil" [size]="14" />Edit</button>
          <button appButton size="sm" variant="ghost" type="button" [disabled]="busy()" (click)="decided.emit({ status: 'reverted' })"><app-icon name="undo" [size]="14" />Revert</button>
        } @else if (!reverted) {
          <button appButton size="sm" variant="ghost" type="button" [disabled]="busy()" (click)="startEdit()"><app-icon name="pencil" [size]="14" />Edit</button>
          <button appButton size="sm" variant="ghost" type="button" [disabled]="busy()" (click)="decided.emit({ status: 'reverted' })"><app-icon name="undo" [size]="14" />Revert</button>
        } @else {
          <button appButton size="sm" type="button" [disabled]="busy()" (click)="decided.emit({ status: 'accepted' })"><app-icon name="rotate-ccw" [size]="14" />Use tailored version</button>
        }
      </footer>
    </article>
  `,
})
export class DiffBlockComponent {
  readonly change = input.required<ChangeEntry>();
  readonly busy = input(false);
  readonly decided = output<ChangeDecision>();

  protected readonly editing = signal(false);
  protected readonly draft = signal('');
  private readonly area = viewChild<ElementRef<HTMLTextAreaElement>>('area');

  protected readonly current = computed(() => {
    const c = this.change();
    return c.status === 'edited' && c.editedText ? c.editedText : c.tailored;
  });
  protected readonly source = computed(() => (this.change().status === 'edited' ? 'edited' : this.change().source));
  protected readonly diff = computed(() => diffWords(this.change().original, this.current()));
  protected readonly sectionLabel = computed(() => {
    const c = this.change();
    return c.section || SECTION[c.kind];
  });
  protected readonly stateText = computed(() => {
    const status = this.change().status;
    return status === 'pending' ? 'waiting for review' : status === 'reverted' ? 'kept original' : 'accepted';
  });

  protected startEdit(): void {
    this.draft.set(this.current());
    this.editing.set(true);
    setTimeout(() => {
      const area = this.area()?.nativeElement;
      area?.focus();
      area?.select();
    });
  }

  protected saveEdit(): void {
    const text = this.draft().trim();
    if (!text) return;
    this.editing.set(false);
    this.decided.emit({ status: 'edited', editedText: text });
  }

  protected onEditKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      this.editing.set(false);
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      this.saveEdit();
    }
  }
}
