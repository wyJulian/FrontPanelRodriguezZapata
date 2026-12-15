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

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-page-catalog-page',
  imports: [Skeleton, ReactiveFormsModule, PageHeader, RowActions, RowSelect],
  templateUrl: './page-catalog-page.html',
  styleUrl: './page-catalog-page.css',
})
export class PageCatalogPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly pageApi = inject(PageApi);
  private readonly roleApi = inject(RoleApi);

  protected readonly pages = signal<Page[]>([]);
  protected readonly roles = signal<Role[]>([]);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly selectedId = signal<number | null>(null);
  protected readonly editing = computed(
    () => this.pages().find((p) => p.id === this.selectedId()) ?? null,
  );

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    route: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      ],
    ],
    description: ['', Validators.maxLength(300)],
  });

  protected readonly rolesByPage = computed(() => {
    const map = new Map<number, string[]>();
    for (const page of this.pages()) {
      map.set(
        page.id,
        this.roles()
          .filter((r) => r.isSystem || r.pageIds.includes(page.id))
          .map((r) => r.name),
      );
    }
    return map;
  });

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Page')));
      const [pages, roles] = await Promise.all([
        firstValueFrom(this.pageApi.getAll()),
        firstValueFrom(this.roleApi.getAll()),
      ]);
      this.pages.set(pages);
      this.roles.set(roles);
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
  private clear(): void {
    this.selectedId.set(null);
    this.form.controls.route.enable();
    this.form.reset({ name: '', route: '', description: '' });
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editing() || !this.form.dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async newPage(): Promise<void> {
    if (await this.canLeave()) this.clear();
  }

  protected async onRowClick(page: Page): Promise<void> {
    if (page.id === this.selectedId() || !(await this.canLeave())) return;
    this.selectedId.set(page.id);
    this.form.reset({ name: page.name, route: page.route, description: page.description ?? '' });
    this.form.controls.route.disable();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      return this.toast.error(
        'Completa el nombre y la ruta. La ruta solo lleva minúsculas, números y guiones (por ejemplo: por-pagar).',
      );
    }
    const v = this.form.getRawValue();
    const input = { name: v.name.trim(), route: v.route, description: orNull(v.description) };
    const id = this.selectedId();
    try {
      await firstValueFrom(id ? this.pageApi.update(id, input) : this.pageApi.create(input));
      this.clear();
      this.toast.success(
        id
          ? 'Página actualizada.'
          : 'Página registrada. Nadie la ve todavía: asígnala a un rol en «Roles y permisos».',
      );
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(page: Page): Promise<void> {
    try {
      await firstValueFrom(this.pageApi.delete(page.id));
      if (this.selectedId() === page.id) this.clear();
      this.toast.success('Página eliminada del catálogo.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
