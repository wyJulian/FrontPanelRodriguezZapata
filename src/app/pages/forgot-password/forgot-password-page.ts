import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/http/error-message';
import { AuthApi } from '../../services/auth.api';

@Component({
  selector: 'app-forgot-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password-page.html',
  styleUrl: './forgot-password-page.css',
})
export class ForgotPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AuthApi);

  protected readonly loading = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Escribe un correo válido.');
      return;
    }

    this.error.set('');
    this.loading.set(true);
    try {
      await firstValueFrom(this.api.forgotPassword(this.form.getRawValue().email.trim()));
      this.sent.set(true);
    } catch (err) {
      this.error.set(
        err instanceof HttpErrorResponse && err.status === 429
          ? 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.'
          : errorMessage(err),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
