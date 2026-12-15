import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Page } from '../../entities/page/page';
import { Role } from '../../entities/role/role';
import { PageApi } from '../../services/page.api';
import { RoleApi } from '../../services/role.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { DeleteBlockApi } from '../../services/delete-block.api';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

@Component({
  selector: 'app-roles-page',
  imports: [Skeleton, ReactiveFormsModule, PageHeader, RowActions, RowSelect],
  templateUrl: './roles-page.html',
  styleUrl: './roles-page.css',
})
export class RolesPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly roleApi = inject(RoleApi);
  private readonly pageApi = inject(PageApi);

  protected readonly roles = signal<Role[]>([]);
  protected readonly pages = signal<Page[]>([]);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly saving = signal(false);
  protected readonly selectedId = signal<number | null>(null);
  protected readonly draft = signal<number[]>([]);

  protected readonly selected = computed(
    () => this.roles().find((r) => r.id === this.selectedId()) ?? null,
  );

  protected readonly editable = computed(() => {
    const role = this.selected();
    return role !== null && !role.isSystem;
  });

  protected readonly dirty = computed(() => {
    const role = this.selected();
    if (!role) return false;
    const saved = [...role.pageIds].sort((a, b) => a - b);
    const current = [...this.draft()].sort((a, b) => a - b);
    return saved.length !== current.length || saved.some((id, i) => id !== current[i]);
  });

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Role')));
      const [roles, pages] = await Promise.all([
        firstValueFrom(this.roleApi.getAll()),
        firstValueFrom(this.pageApi.getAll()),
      ]);
      this.roles.set(roles);
      this.pages.set(pages);
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private async canLeave(): Promise<boolean> {
    if (!this.selected() || !(this.form.dirty || this.dirty())) return true;
    return this.dialogs.discardChanges();
  }

  private open(role: Role): void {
    this.selectedId.set(role.id);
    this.draft.set([...role.pageIds]);
    this.form.reset({ name: role.name });
    if (role.isSystem) this.form.disable();
    else this.form.enable();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private clear(): void {
    this.selectedId.set(null);
    this.draft.set([]);
    this.form.enable();
    this.form.reset({ name: '' });
  }

  protected async onRowClick(role: Role): Promise<void> {
    if (role.id === this.selectedId() || !(await this.canLeave())) return;
    this.open(role);
  }

  protected async newRole(): Promise<void> {
    if (await this.canLeave()) this.clear();
  }

  protected async saveName(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error('Escribe el nombre del rol (máximo 100 caracteres).');
    const name = this.form.getRawValue().name.trim();
    const current = this.selected();
    const editing = current !== null && !current.isSystem;
    try {
      const saved = await firstValueFrom(
        editing ? this.roleApi.update(current.id, { name }) : this.roleApi.create({ name }),
      );
      this.toast.success(
        editing ? 'Rol actualizado.' : 'Rol creado. Elige sus páginas y guarda los permisos.',
      );
      await this.load();
      if (editing) this.form.reset({ name: saved.name });
      else this.open(this.roles().find((r) => r.id === saved.id) ?? saved);
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected toggle(pageId: number): void {
    this.draft.update((ids) =>
      ids.includes(pageId) ? ids.filter((x) => x !== pageId) : [...ids, pageId],
    );
  }

  protected setAll(all: boolean): void {
    this.draft.set(all ? this.pages().map((p) => p.id) : []);
  }

  protected async saveAccess(): Promise<void> {
    const role = this.selected();
    if (!role) return;
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(this.roleApi.setPages(role.id, this.draft()));
      await this.load();
      this.draft.set([...updated.pageIds]);
      this.toast.success(
        `Permisos de «${updated.name}» guardados. Las cuentas con este rol los ven al volver a entrar.`,
      );
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }

  protected async remove(role: Role): Promise<void> {
    try {
      await firstValueFrom(this.roleApi.delete(role.id));
      if (this.selectedId() === role.id) this.clear();
      this.toast.success('Rol eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
