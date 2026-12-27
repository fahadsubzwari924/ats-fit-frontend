import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FileDropzoneComponent, FileDropzoneStatus, IconComponent } from '@shared/design-system';
import { RESUME_MAX_BYTES } from '../../constants/onboarding.constants';

/** Step 2: add the resume. Says what we read and how the file is kept. */
@Component({
  selector: 'app-upload-panel',
  standalone: true,
  imports: [FileDropzoneComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../../styles/onboarding-panel.scss',
  template: `
    <div class="heading">
      <p class="eyebrow">Step 2 of 3 · about 1 minute</p>
      <h1 class="title">Add your resume</h1>
      <p class="muted">
        The one you'd send today. We read your roles, bullets and skills. Nothing changes until you say so.
      </p>
    </div>

    <app-file-dropzone
      title="Drop your resume here"
      buttonLabel="Choose file"
      [maxBytes]="maxBytes"
      [status]="status()"
      [file]="file()"
      [error]="error()"
      (fileChosen)="fileChosen.emit($event)"
    />

    <p class="note small muted">
      <app-icon name="lock" [size]="14" />
      <span>Stored securely, never shared. Delete it anytime.</span>
    </p>
    <p class="note small">
      <app-icon name="info" [size]="16" />
      <span>
        <strong>No PDF? Use your LinkedIn PDF.</strong>
        <span class="muted"> Open your LinkedIn profile, choose More, then Save to PDF.</span>
      </span>
    </p>
  `,
})
export class UploadPanelComponent {
  readonly status = input<FileDropzoneStatus>('idle');
  readonly file = input<File | null>(null);
  readonly error = input<string | null>(null);

  readonly fileChosen = output<File>();

  protected readonly maxBytes = RESUME_MAX_BYTES;
}
