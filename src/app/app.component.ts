import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AppearanceService } from '@core/services/appearance.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'resume-maker-fe';
  /** Applies the saved light or dark appearance at start. */
  private readonly appearance = inject(AppearanceService);
}
