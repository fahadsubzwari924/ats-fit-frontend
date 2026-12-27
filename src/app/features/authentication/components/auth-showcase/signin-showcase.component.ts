import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconComponent } from '@shared/design-system';

interface ExampleBullet {
  text: string;
  added: string;
}

/** Sign in, left side: an example resume with every number filled in. */
@Component({
  selector: 'app-signin-showcase',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './auth-showcase.scss',
  template: `
    <div class="tl-paper-caption">
      <span class="tl-paper-caption__title"><app-icon name="file-text" />A resume with its numbers in</span>
      <span>Example</span>
    </div>

    <article class="tl-paper tl-paper--resume" aria-label="Example tailored resume">
      <div>
        <p class="name">Alex Rivera</p>
        <p class="tl-paper__muted">Backend Engineer · Chicago, IL</p>
      </div>
      <section>
        <h3 class="section-label">Experience</h3>
        <div class="tl-paper__role">
          <strong>Software Engineer · Brightline Logistics</strong>
          <span class="tl-paper__muted">2022 – Present</span>
        </div>
        <ul class="bullets">
          @for (bullet of bullets; track bullet.added) {
            <li>
              <span class="tl-paper__pin tl-paper__pin--ok" aria-hidden="true"><app-icon name="check" [size]="12" /></span>
              {{ bullet.text }} <span class="tl-paper__mark">{{ bullet.added }}</span>.
            </li>
          }
        </ul>
      </section>
      <span class="note">Every highlighted number came from an answer. We never invent numbers or tools.</span>
    </article>
  `,
})
export class SigninShowcaseComponent {
  protected readonly bullets: readonly ExampleBullet[] = [
    {
      text: 'Built REST APIs in Node.js and Express for the shipment tracking dashboard,',
      added: 'serving 1,200 daily users at 180 ms p95',
    },
    {
      text: 'Moved report generation to background jobs with Redis queues,',
      added: 'cutting report time from about 4 minutes to 20 seconds',
    },
    {
      text: 'Migrated the orders service from MongoDB to PostgreSQL',
      added: 'with zero downtime across 3.2M records',
    },
  ];
}
