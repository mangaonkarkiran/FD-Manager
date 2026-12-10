import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/auth/auth-session.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="auth-screen">
      <div class="auth-layout">
        <p class="screen-kicker">ACCOUNT VERIFICATION</p>
        <h1>{{ verifying() ? 'Verifying your email…' : verified() ? 'Email verified.' : 'Verification link unavailable.' }}</h1>
        <p role="status">{{ message() }}</p>
        @if (verified()) {
          <a class="primary-button button-wide" routerLink="/auth">Continue to sign in</a>
        } @else if (!verifying()) {
          <a class="primary-button button-wide" routerLink="/auth">Back to sign in</a>
        }
      </div>
    </section>
  `,
  styleUrl: './verify-email.component.scss',
})
export class VerifyEmailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(AuthSessionService);

  readonly verifying = signal(true);
  readonly verified = signal(false);
  readonly message = signal('Please wait while we verify your email address.');

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.verifying.set(false);
      this.message.set('The verification link is missing its token.');
      return;
    }

    void this.verify(token);
  }

  private async verify(token: string): Promise<void> {
    try {
      this.message.set(await this.session.verifyEmail(token));
      this.verified.set(true);
    } catch (error) {
      this.message.set(this.session.errorMessage(error));
    } finally {
      this.verifying.set(false);
    }
  }
}
