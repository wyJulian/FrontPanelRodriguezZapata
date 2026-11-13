import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/http/error-message';

@Component({
  selector: 'app-confirm-email-page',
  imports: [RouterLink],
  templateUrl: './confirm-email-page.html',
  styleUrl: './confirm-email-page.css',
})
export class ConfirmEmailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly token = signal(this.route.snapshot.queryParamMap.get('token') ?? '');
  protected readonly auth = inject(AuthStore);

  protected readonly loading = signal(false);
  protected readonly done = signal(false);
  protected readonly failed = signal(false);
  protected readonly message = signal('');
  protected readonly hasToken = computed(() => this.token() !== '');
  protected readonly alreadyConfirmed = computed(() => this.auth.user()?.emailConfirmed === true);

  constructor() {
    if (this.token()) {
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
  }

  protected async confirm(): Promise<void> {
    this.loading.set(true);
    this.message.set('');
    try {
      await this.auth.confirmEmail(this.token());
      this.token.set('');
      this.done.set(true);
    } catch (err) {
      this.failed.set(true);
      this.message.set(this.messageFor(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected async resend(): Promise<void> {
    this.loading.set(true);
    const result = await this.auth.requestEmailConfirmation();
    this.message.set(result.message);
    this.loading.set(false);
  }

  private messageFor(err: unknown): string {
    if (err instanceof HttpErrorResponse && err.status === 400 && Array.isArray(err.error)) {
      if (err.error.some((e) => e?.propertyName === 'Token'))
        return 'El enlace no es válido, ya venció o es de otra cuenta.';
    }
    return errorMessage(err);
  }
}
