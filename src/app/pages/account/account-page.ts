import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/http/error-message';
import { AuthApi } from '../../services/auth.api';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';

function sameAs(a: string, b: string) {
  return (group: AbstractControl): ValidationErrors | null => (group.get(a)?.value === group.get(b)?.value ? null : { mismatch: true });
}

@Component({
  selector: 'app-account-page',
  imports: [ReactiveFormsModule, PageHeader],
  templateUrl: './account-page.html',
  styleUrl: './account-page.css',
})
export class AccountPage {
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(AuthApi);
  protected readonly auth = inject(AuthStore);

  protected readonly saving = signal(false);
  protected readonly armed = signal(false);
  protected readonly sendingEmail = signal(false);

  protected readonly form = this.fb.nonNullable.group(
    {
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      repeat: ['', Validators.required],
    },
    { validators: sameAs('newPassword', 'repeat') },
  );

  protected async changePassword(): Promise<void> {
    if (this.form.controls.newPassword.invalid) return this.toast.error('La contraseña nueva debe tener al menos 8 caracteres.');
    if (this.form.hasError('mismatch')) return this.toast.error('Las contraseñas nuevas no coinciden.');
    if (this.form.invalid) return this.toast.error('Llena todos los campos.');

    this.saving.set(true);
    try {
      const { currentPassword, newPassword } = this.form.getRawValue();
      const result = await firstValueFrom(this.api.changePassword({ currentPassword, newPassword }));
      this.auth.setSession(result);
      this.form.reset();
      this.toast.success('Contraseña cambiada. Las demás sesiones se cerraron.');
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }

  protected async sendConfirmation(): Promise<void> {
    this.sendingEmail.set(true);
    const result = await this.auth.requestEmailConfirmation();
    if (result.ok) this.toast.success(result.message);
    else this.toast.error(result.message);
    this.sendingEmail.set(false);
  }

  protected async logoutEverywhere(): Promise<void> {
    if (!this.armed()) {
      this.armed.set(true);
      setTimeout(() => this.armed.set(false), 3000);
      return;
    }
    await this.auth.logoutEverywhere();
  }
}
