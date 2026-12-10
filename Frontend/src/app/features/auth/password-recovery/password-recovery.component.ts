import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/auth/auth-session.service';

@Component({
  selector: 'app-password-recovery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './password-recovery.component.html',
  styleUrl: '../sign-in/auth.component.scss',
})
export class PasswordRecoveryComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly session = inject(AuthSessionService);

  readonly resetting = this.route.snapshot.url[0]?.path === 'reset-password';
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  readonly sending = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly message = signal<string | null>(null);

  readonly requestForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  readonly resetForm = this.formBuilder.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    confirmPassword: ['', Validators.required],
  });

  async requestReset(): Promise<void> {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.errorMessage.set(null);
    try {
      this.message.set(
        await this.session.requestPasswordReset(this.requestForm.controls.email.value),
      );
    } catch (error) {
      this.errorMessage.set(this.session.errorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  async resetPassword(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }
    if (!this.token) {
      this.errorMessage.set('The password reset link is missing its token.');
      return;
    }
    const { password, confirmPassword } = this.resetForm.getRawValue();
    if (password !== confirmPassword) {
      this.errorMessage.set('The passwords do not match.');
      return;
    }

    this.sending.set(true);
    this.errorMessage.set(null);
    try {
      this.message.set(await this.session.resetPassword(this.token, password));
    } catch (error) {
      this.errorMessage.set(this.session.errorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }
}
