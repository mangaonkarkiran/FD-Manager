import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthSessionService } from '../../core/auth/auth-session.service';
import { DepositsService } from '../../features/deposits/deposits.service';

type HeaderContext =
  | 'overview'
  | 'deposits'
  | 'maturity'
  | 'insights'
  | 'add-deposit'
  | 'deposit-detail'
  | 'reports'
  | 'settings';

interface HeaderMenuItem {
  label: string;
  route: string;
}

const HEADER_MENU_ITEMS: HeaderMenuItem[] = [
  { label: 'Reports', route: '/reports' },
  { label: 'Settings', route: '/settings' },
];

@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatMenuModule, MatSnackBarModule, RouterLink],
  templateUrl: './page-header.component.html',
  styleUrl: './page-header.component.scss',
})
export class PageHeaderComponent {
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);
  private readonly depositsService = inject(DepositsService);
  private readonly snackBar = inject(MatSnackBar);

  @Input() context: HeaderContext = 'reports';
  @Input() title = '';
  @Input() kicker = '';
  @Input() subtitle = '';
  @Input() backLink: string | null = null;
  @Input() backLabel = 'Back';

  get menuItems(): readonly HeaderMenuItem[] {
    return HEADER_MENU_ITEMS;
  }

  async logOut(): Promise<void> {
    try {
      await this.session.signOut();
      this.depositsService.reset();
      await this.router.navigate(['/auth']);
    } catch (error) {
      this.snackBar.open(
        error instanceof Error ? error.message : 'Could not log out. Please try again.',
        'Dismiss',
        { duration: 4000 },
      );
    }
  }
}
