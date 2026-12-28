import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ButtonDirective, ContextHelpComponent, IconComponent } from '@shared/design-system';
import { type TairlyIconName } from '@shared/design-system';
import { ResumePaperComponent } from '@features/onboarding/components/resume-paper/resume-paper.component';
import { MyResumeStore } from './my-resume.store';
import { MyResumeTab } from './models/my-resume.model';
import { NumbersTabComponent } from './components/numbers-tab.component';
import { PastResumesTabComponent } from './components/past-resumes-tab.component';
import { ReplacePanelComponent } from './components/replace-panel.component';
import { ResumeReadingPanelComponent } from './components/reading-panel.component';
import { dayDate } from './utils/resume-dates.util';

const TABS: readonly MyResumeTab[] = ['resume', 'numbers', 'past'];

/** My resume: the one base resume every tailoring starts from. */
@Component({
  selector: 'app-my-resume',
  standalone: true,
  imports: [
    ButtonDirective,
    ContextHelpComponent,
    IconComponent,
    NumbersTabComponent,
    PastResumesTabComponent,
    ReplacePanelComponent,
    ResumePaperComponent,
    ResumeReadingPanelComponent,
  ],
  providers: [MyResumeStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-resume.component.html',
  styleUrl: './my-resume.component.scss',
})
export class MyResumeComponent implements OnInit {
  protected readonly store = inject(MyResumeStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly tab = this.store.tab;
  protected readonly paper = this.store.paper;
  protected readonly counts = this.store.counts;

  protected readonly tabs = computed(() => {
    const list: { id: MyResumeTab; label: string; icon: TairlyIconName; count?: string; srCount?: string }[] = [
      { id: 'resume', label: 'Resume', icon: 'file-text' },
    ];
    const c = this.counts();
    if (c.total) {
      list.push({
        id: 'numbers',
        label: 'Your numbers',
        icon: 'target',
        count: `${c.answered}/${c.total}`,
        srCount: `, ${c.answered} of ${c.total} answered`,
      });
    }
    if (this.store.past()?.length) list.push({ id: 'past', label: 'Past resumes', icon: 'archive' });
    return list;
  });

  protected readonly fileLine = computed(() => {
    const file = this.store.resume()?.file;
    if (!file) return '';
    const pages = file.pageCount ? `${file.pageCount} ${file.pageCount === 1 ? 'page' : 'pages'}` : '';
    const uploaded = dayDate(file.uploadedAt);
    return [file.fileName, pages, uploaded ? `uploaded ${uploaded}` : ''].filter(Boolean).join(' · ');
  });

  protected readonly status = computed(() => {
    if (this.store.readFailed()) return { tone: 'danger', label: 'We couldn’t read this file', pulse: false };
    if (this.store.isReading()) return { tone: 'primary', label: 'Reading your resume', pulse: true };
    return { tone: 'success', label: 'Ready for tailoring', pulse: false };
  });

  /** The aside shows the replace flow, the reading flow, or the numbers and what we read. */
  protected readonly aside = computed<'replace' | 'reading' | 'summary'>(() => {
    if (this.store.replacing()) return 'replace';
    if (this.store.isReading() || this.store.readFailed() || this.store.checkFound()) return 'reading';
    return 'summary';
  });

  protected readonly weakCount = computed(() => {
    const paper = this.paper();
    return paper ? paper.experience.reduce((n, r) => n + r.bullets.filter((b) => b.questionId && !b.answered).length, 0) : 0;
  });

  protected readonly readSummary = computed(() => {
    const paper = this.paper();
    if (!paper) return [];
    const skills = paper.skills.flat;
    const school = paper.education[0];
    return [
      {
        term: 'Roles',
        description: `${paper.experience.length} · ${paper.experience.map((r) => r.company).filter(Boolean).join(', ')}`,
      },
      {
        term: 'Skills',
        description: skills.length ? `${skills.length} · ${skills[0]} to ${skills[skills.length - 1]}` : 'None found',
      },
      {
        term: 'Education',
        description: school ? [school.degree, school.major, school.endDate].filter(Boolean).join(', ') : 'None found',
      },
    ];
  });

  ngOnInit(): void {
    const tab = this.route.snapshot.queryParamMap.get('tab') as MyResumeTab | null;
    if (tab && TABS.includes(tab)) this.tab.set(tab);
    this.store.load();
  }

  constructor() {
    // Keep ?tab= in step with the tab, whoever changed it.
    effect(() => {
      const id = this.tab();
      const tab = id === 'resume' ? null : id;
      if (this.route.snapshot.queryParamMap.get('tab') === tab) return;
      this.router.navigate([], { relativeTo: this.route, queryParams: { tab }, replaceUrl: true });
    });
  }

  protected selectTab(id: MyResumeTab): void {
    this.tab.set(id);
  }

  protected onTabKey(event: KeyboardEvent, index: number): void {
    const tabs = this.tabs();
    let next = -1;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    this.selectTab(tabs[next].id);
    document.getElementById(`mr-tab-${tabs[next].id}`)?.focus();
  }

  protected startReplace(): void {
    this.selectTab('resume');
    this.store.replacing.set(true);
  }
}
