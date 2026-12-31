import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { AuthSessionService } from '../../../core/auth/auth-session.service';
import { PageHeaderComponent } from '../../../shared/page-header/page-header.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  readonly remindersEnabled = signal(localStorage.getItem('nestegg.reminders') !== 'off');
  readonly notificationsEnabled = signal(localStorage.getItem('nestegg.notifications') !== 'off');
  readonly profile: ReturnType<AuthSessionService['getUserProfile']>;

  constructor(private readonly session: AuthSessionService) {
    this.profile = this.session.getUserProfile();
  }

  toggleReminders(): void {
    this.remindersEnabled.update((enabled) => !enabled);
    localStorage.setItem('nestegg.reminders', this.remindersEnabled() ? 'on' : 'off');
  }

  toggleNotifications(): void {
    this.notificationsEnabled.update((enabled) => !enabled);
    localStorage.setItem('nestegg.notifications', this.notificationsEnabled() ? 'on' : 'off');
  }

}
