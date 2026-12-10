import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../../../core/auth/auth-session.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.scss',
})
export class AuthComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly session = inject(AuthSessionService);

  readonly registering = signal(false);
  readonly sending = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly message = signal<string | null>(null);

  readonly loginForm = this.formBuilder.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(32)]],
    password: ['', [Validators.required, Validators.maxLength(128)]],
  });

  readonly registrationForm = this.formBuilder.nonNullable.group({
    fullName: ['', [Validators.required, Validators.maxLength(120)]],
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(32),
        Validators.pattern(/^[a-zA-Z0-9_.-]+$/),
      ],
    ],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
    agreed: [false, Validators.requiredTrue],
  });

  async submitLogin(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    this.errorMessage.set(null);
    try {
      const { username, password } = this.loginForm.getRawValue();
      await this.session.login(username, password);
      await this.router.navigate(['/dashboard']);
    } catch (error) {
      this.errorMessage.set(this.session.errorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  async submitRegistration(): Promise<void> {
    if (this.registrationForm.invalid) {
      this.registrationForm.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    this.errorMessage.set(null);
    this.message.set(null);
    try {
      const { fullName, username, email, password } =
        this.registrationForm.getRawValue();
      const message = await this.session.register({
        fullName,
        username,
        email,
        password,
      });
      this.registrationForm.reset();
      this.registering.set(false);
      this.message.set(message);
    } catch (error) {
      this.errorMessage.set(this.session.errorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  toggleMode(): void {
    this.registering.update((value) => !value);
    this.errorMessage.set(null);
    this.message.set(null);
  }
}
