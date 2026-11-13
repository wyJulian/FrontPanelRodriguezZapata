import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/http/error-message';
import { AuthApi } from '../../services/auth.api';

function sameAs(a: string, b: string) {
  return (group: AbstractControl): ValidationErrors | null =>
    group.get(a)?.value === group.get(b)?.value ? null : { mismatch: true };
}

@Component({
  selector: 'app-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password-page.html',
  styleUrl: './reset-password-page.css',
})
export class ResetPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AuthApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly token = signal(this.route.snapshot.queryParamMap.get('token') ?? '');

  protected readonly loading = signal(false);
  protected readonly done = signal(false);
  protected readonly expired = signal(false);
  protected readonly error = signal('');
  protected readonly usable = computed(() => this.token() !== '' && !this.expired());

  protected readonly form = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
      repeat: ['', Validators.required],
    },
    { validators: sameAs('newPassword', 'repeat') },
  );

  constructor() {
    if (this.token()) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
  }

  protected async submit(): Promise<void> {
    if (this.form.controls.newPassword.invalid) {
      this.error.set('La contraseña nueva debe tener entre 8 y 100 caracteres.');
      return;
    }
    if (this.form.hasError('mismatch')) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    this.error.set('');
    this.loading.set(true);
    try {
      await firstValueFrom(
        this.api.recoverPassword({
          token: this.token(),
          newPassword: this.form.getRawValue().newPassword,
        }),
      );
      this.token.set('');
      this.done.set(true);
    } catch (err) {
      this.error.set(this.messageFor(err));
      this.form.reset();
    } finally {
      this.loading.set(false);
    }
  }

  private messageFor(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 429) return 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.';
      if (err.status === 400 && Array.isArray(err.error)) {
        if (err.error.some((e) => e?.propertyName === 'Token')) {
          this.expired.set(true);
          return 'El enlace no es válido o ya venció.';
        }
        if (err.error.some((e) => /same as the email/.test(e?.errorMessage ?? '')))
          return 'La contraseña no puede ser igual a tu correo.';
      }
    }
    return errorMessage(err);
  }
}
