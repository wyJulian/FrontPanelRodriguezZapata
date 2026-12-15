import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Role } from '../../entities/role/role';
import { User } from '../../entities/user/user';
import { RoleApi } from '../../services/role.api';
import { UsersApi } from '../../services/users.api';
import { MultiSelect } from '../../shared/ui/multi-select/multi-select';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { AuthStore } from '../../core/auth/auth.store';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-users-page',
  imports: [Skeleton, ReactiveFormsModule, DatePipe, PageHeader, MultiSelect, RowSelect, RowActions],
  templateUrl: './users-page.html',
  styleUrl: './users-page.css',
})
export class UsersPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(UsersApi);
  private readonly roleApi = inject(RoleApi);
  protected readonly auth = inject(AuthStore);

  protected readonly roles = signal<Role[]>([]);
  protected readonly users = signal<User[]>([]);
  protected readonly loading = signal(true);
  protected readonly formError = signal('');

  protected readonly selectedId = signal<number | null>(null);
  protected readonly resettingId = signal<number | null>(null);
  protected readonly roleIds = signal<number[]>([]);

  protected readonly editing = computed(
    () => this.users().find((u) => u.id === this.selectedId()) ?? null,
  );
  protected readonly roleOptions = computed(() =>
    this.roles().map((r) => ({ id: r.id, label: r.name })),
  );

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    firstName: ['', Validators.required],
    middleName: [''],
    lastName: ['', Validators.required],
    secondLastName: [''],
    phoneNumber: ['', Validators.pattern(/^\+?[0-9][0-9 ()\-]{5,28}$/)],
    password: [''],
    isActive: [true],
  });

  protected readonly resetForm = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.roles.set(await firstValueFrom(this.roleApi.getAll()));
      this.users.set(await firstValueFrom(this.api.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private clearMessages(): void {
    this.formError.set('');
  }

  private resetToCreate(): void {
    this.clearMessages();
    this.selectedId.set(null);
    this.roleIds.set([]);
    this.form.reset({ isActive: true });
    this.form.controls.email.enable();
    this.form.controls.password.enable();
  }

  private async canLeave(): Promise<boolean> {
    const user = this.editing();
    if (!user) return true;
    const saved = [...user.roleIds].sort((a, b) => a - b);
    const current = [...this.roleIds()].sort((a, b) => a - b);
    const rolesChanged =
      saved.length !== current.length || saved.some((id, i) => id !== current[i]);
    if (!this.form.dirty && !rolesChanged) return true;
    return this.dialogs.discardChanges();
  }

  protected async newUser(): Promise<void> {
    if (await this.canLeave()) this.resetToCreate();
  }

  protected async onRowClick(user: User): Promise<void> {
    if (user.id === this.selectedId() || !(await this.canLeave())) return;
    this.clearMessages();
    this.resettingId.set(null);
    this.selectedId.set(user.id);
    this.roleIds.set([...user.roleIds]);
    this.form.reset({
      email: user.email,
      firstName: user.firstName,
      middleName: user.middleName ?? '',
      lastName: user.lastName,
      secondLastName: user.secondLastName ?? '',
      phoneNumber: user.phoneNumber ?? '',
      password: '',
      isActive: user.isActive,
    });
    this.form.controls.email.disable();
    this.form.controls.password.disable();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async save(): Promise<void> {
    this.clearMessages();
    const editing = this.editing();
    const v = this.form.getRawValue();

    if (this.form.controls.firstName.invalid || this.form.controls.lastName.invalid) {
      return this.formError.set('El primer nombre y el primer apellido no pueden estar vacíos.');
    }
    if (!editing && (this.form.controls.email.invalid || v.password.length < 8)) {
      return this.formError.set(
        'Completa un correo válido y una contraseña de al menos 8 caracteres.',
      );
    }
    if (this.roleIds().length === 0) return this.formError.set('Elige al menos un rol.');

    const common = {
      firstName: v.firstName.trim(),
      middleName: orNull(v.middleName),
      lastName: v.lastName.trim(),
      secondLastName: orNull(v.secondLastName),
      phoneNumber: orNull(v.phoneNumber),
      roleIds: this.roleIds(),
    };

    try {
      if (editing) {
        await firstValueFrom(this.api.update(editing.id, { ...common, isActive: v.isActive }));
        await this.load();
        this.form.markAsPristine();
        this.toast.success('Cambios guardados.');
      } else {
        await firstValueFrom(
          this.api.create({ ...common, email: v.email.trim(), password: v.password }),
        );
        this.resetToCreate();
        await this.load();
        this.toast.success('Usuario creado.');
      }
    } catch (err) {
      this.formError.set(errorMessage(err));
    }
  }

  protected startReset(user: User): void {
    this.resettingId.set(user.id);
    this.resetForm.reset();
  }

  protected async saveReset(user: User): Promise<void> {
    this.clearMessages();
    if (this.resetForm.invalid)
      return this.toast.error('La contraseña nueva debe tener al menos 8 caracteres.');
    try {
      await firstValueFrom(this.api.resetPassword(user.id, this.resetForm.getRawValue().password));
      this.resettingId.set(null);
      this.toast.success(
        'Contraseña restablecida. Se cerró la sesión de ' +
          user.fullName +
          ' en todos sus equipos.',
      );
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
