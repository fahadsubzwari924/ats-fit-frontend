import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/design-system';

/** Sign up, left side: one real-looking bullet before and after an answer. */
@Component({
  selector: 'app-signup-showcase',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-showcase.scss',
  template: `
    <div class="intro">
      <p class="eyebrow">Honest resume tailoring</p>
      <p class="headline">See what one answer does to your resume.</p>
      <p class="lede">
        Tairly asks short questions about your work, then writes your answers into your bullets.
        Here's an example line, before and after.
      </p>
    </div>

    <div class="card">
      <span class="small muted inline-icon"><app-icon name="message-square" [size]="14" />Tairly asks</span>
      <p><strong>How many people used the tracking dashboard, and how fast was it?</strong></p>
      <p class="muted">Alex answers: <span class="answer">“About 1,200 a day. p95 was around 180 ms.”</span></p>
    </div>

    <div class="arrow" aria-hidden="true"><app-icon name="arrow-down" [size]="20" /></div>

    <article class="tl-paper tl-paper--resume" aria-label="Example resume bullet, before and after">
      <div class="tl-paper__role">
        <strong>Software Engineer · Brightline Logistics</strong>
        <span class="tl-paper__muted">2022 – Present</span>
      </div>
      <p class="struck">Built REST APIs in Node.js and Express for the shipment tracking dashboard.</p>
      <p class="bullet">
        <span class="tl-paper__pin tl-paper__pin--ok" aria-hidden="true"><app-icon name="check" [size]="12" /></span>
        Built REST APIs in Node.js and Express for the shipment tracking dashboard,
        <span class="tl-paper__mark">serving 1,200 daily users at 180 ms p95</span>.
      </p>
      <span class="note">The number came from Alex's answer. We never invent numbers or tools.</span>
    </article>

    <ol class="steps" aria-label="What happens next">
      <li><span class="tl-paper__pin tl-paper__pin--on">1</span>Upload your resume <span class="muted">about 1 min</span></li>
      <li aria-hidden="true" class="muted"><app-icon name="arrow-right" [size]="14" /></li>
      <li><span class="tl-paper__pin muted">2</span>Add a few numbers <span class="muted">optional</span></li>
      <li aria-hidden="true" class="muted"><app-icon name="arrow-right" [size]="14" /></li>
      <li><span class="tl-paper__pin muted">3</span>Tailor for a job</li>
    </ol>
  `,
})
export class SignupShowcaseComponent {}
