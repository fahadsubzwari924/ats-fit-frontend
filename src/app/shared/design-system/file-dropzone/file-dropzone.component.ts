import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ButtonDirective } from '../button/button.directive';
import { uniqueId } from '../util/unique-id.util';
import { formatFileSize } from './file-size.util';

export type FileDropzoneStatus = 'idle' | 'uploading' | 'error';

const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Drop or choose one file. Checks type and size before handing it over, and
 * shows the upload in place. The whole box is clickable; keyboard users get
 * the real button inside it.
 */
@Component({
  selector: 'app-file-dropzone',
  standalone: true,
  imports: [IconComponent, ButtonDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'tl-drop tl-drop--' + shown()",
    '[class.tl-drop--drag]': 'dragging()',
    '[class.tl-drop--disabled]': 'disabled()',
    '(click)': 'onBoxClick($event)',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': 'onDragOver($event)',
    '(dragleave)': 'onDragLeave()',
    '(drop)': 'onDrop($event)',
  },
  template: `
    <input
      #fileInput
      type="file"
      class="tl-sr-only"
      tabindex="-1"
      aria-hidden="true"
      [id]="inputId"
      [accept]="accept()"
      [disabled]="disabled()"
      (change)="onPicked($event)"
    />

    @switch (shown()) {
      @case ('uploading') {
        <div class="tl-drop__file">
          <span class="tl-drop__fileicon"><app-icon name="file-text" [size]="18" /></span>
          <div class="tl-drop__filemain">
            <div class="tl-drop__filerow">
              <span class="tl-drop__filename">{{ file()?.name ?? 'Uploading' }}</span>
              <span class="tl-drop__filemeta tl-num">Uploading</span>
            </div>
            <div
              class="tl-drop__bar tl-drop__bar--indeterminate"
              role="progressbar"
              [attr.aria-label]="'Uploading ' + (file()?.name ?? 'file')"
            >
              <div class="tl-drop__barfill"></div>
            </div>
            <span class="tl-drop__filemeta tl-num">{{ size(file()?.size) }}</span>
          </div>
        </div>
      }
      @case ('error') {
        <div class="tl-drop__center">
          <span class="tl-drop__badge tl-drop__badge--error"><app-icon name="alert-circle" [size]="20" /></span>
          <p class="tl-drop__title" role="alert">{{ shownError() }}</p>
          <div class="tl-drop__actions">
            <button appButton variant="secondary" size="sm" type="button" (click)="choose()">Choose another file</button>
          </div>
          <p class="tl-drop__hint" [id]="hintId">{{ hint() }}</p>
        </div>
      }
      @default {
        <div class="tl-drop__center">
          <span class="tl-drop__badge"><app-icon name="upload" [size]="20" /></span>
          <p class="tl-drop__title">{{ title() }}</p>
          <div class="tl-drop__actions">
            <span class="tl-drop__or">or</span>
            <button
              appButton
              variant="secondary"
              size="sm"
              type="button"
              [disabled]="disabled()"
              [attr.aria-describedby]="hintId"
              (click)="choose()"
            >
              {{ buttonLabel() }}
            </button>
          </div>
          <p class="tl-drop__hint" [id]="hintId">{{ hint() }}</p>
        </div>
      }
    }
    <span class="tl-sr-only" role="status" aria-live="polite">
      {{ shown() === 'uploading' ? 'Uploading ' + (file()?.name ?? 'file') : '' }}
    </span>
  `,
})
export class FileDropzoneComponent {
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

  readonly status = input<FileDropzoneStatus>('idle');
  /** Message for status `error` (the upload itself failed). */
  readonly error = input<string | null>(null);
  readonly file = input<File | null>(null);
  readonly title = input('Drop your file here');
  readonly buttonLabel = input('Choose file');
  readonly accept = input('.pdf,application/pdf');
  readonly typeLabel = input('PDF');
  readonly maxBytes = input(DEFAULT_MAX_BYTES);
  readonly disabled = input(false);

  readonly fileChosen = output<File>();

  protected readonly inputId = uniqueId('tl-drop');
  protected readonly hintId = `${this.inputId}-hint`;
  protected readonly dragging = signal(false);
  /** A file we refused before upload (wrong type, too big). */
  private readonly localError = signal<string | null>(null);
  private dragDepth = 0;

  protected readonly shown = computed<FileDropzoneStatus>(() =>
    this.localError() ? 'error' : this.status(),
  );
  protected readonly shownError = computed(
    () => this.localError() ?? this.error() ?? 'The upload failed. Try again.',
  );
  protected readonly hint = computed(() => `${this.typeLabel()}, up to ${formatFileSize(this.maxBytes())}`);
  protected readonly size = formatFileSize;

  private get busy(): boolean {
    return this.disabled() || this.status() === 'uploading';
  }

  protected choose(): void {
    if (this.busy) return;
    const input = this.fileInput().nativeElement;
    input.value = '';
    input.click();
  }

  protected onBoxClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (this.shown() !== 'uploading' && !target.closest('button,a,input')) this.choose();
  }

  protected onPicked(event: Event): void {
    this.take((event.target as HTMLInputElement).files);
  }

  protected onDragEnter(event: DragEvent): void {
    event.preventDefault();
    if (this.busy) return;
    this.dragDepth += 1;
    this.dragging.set(true);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = this.busy ? 'none' : 'copy';
  }

  protected onDragLeave(): void {
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (!this.dragDepth) this.dragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragDepth = 0;
    this.dragging.set(false);
    this.take(event.dataTransfer?.files ?? null);
  }

  private take(files: FileList | null): void {
    if (!files?.length || this.busy) return;
    const file = files[0];
    if (!this.accepts(file)) {
      this.localError.set(`“${file.name}” isn't a ${this.typeLabel()}. Choose a ${this.typeLabel()} file.`);
      return;
    }
    if (file.size > this.maxBytes()) {
      this.localError.set(
        `“${file.name}” is ${formatFileSize(file.size)}. Choose a file under ${formatFileSize(this.maxBytes())}.`,
      );
      return;
    }
    this.localError.set(null);
    this.fileChosen.emit(file);
  }

  private accepts(file: File): boolean {
    const name = file.name.toLowerCase();
    const type = (file.type || '').toLowerCase();
    return this.accept()
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .some((token) => {
        if (!token) return false;
        if (token.startsWith('.')) return name.endsWith(token);
        if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
        return type === token;
      });
  }
}
