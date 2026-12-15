import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DialogService } from '../../core/dialog/dialog.service';
import { errorMessage } from '../../core/http/error-message';
import { Client } from '../../entities/client/client';
import { ClientApi } from '../../services/client.api';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { ToastService } from '../../core/notification/toast.service';
import { DeleteBlockApi } from '../../services/delete-block.api';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-clients-page',
  imports: [Skeleton, ReactiveFormsModule, PageHeader, RowActions, RowSelect],
  templateUrl: './clients-page.html',
  styleUrl: './clients-page.css',
})
export class ClientsPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly deleteBlockApi = inject(DeleteBlockApi);
  private readonly dialogs = inject(DialogService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(ClientApi);

  protected readonly clients = signal<Client[]>([]);
  protected readonly loading = signal(true);
  protected readonly blocks = signal(new Map<number, string>());
  protected readonly selectedId = signal<number | null>(null);
  protected readonly editing = computed(
    () => this.clients().find((c) => c.id === this.selectedId()) ?? null,
  );

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    taxId: [''],
    phone: [''],
    email: ['', Validators.email],
    reportByMaterial: [false],
  });

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      this.blocks.set(await firstValueFrom(this.deleteBlockApi.get('Client')));
      this.clients.set(await firstValueFrom(this.api.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private clear(): void {
    this.selectedId.set(null);
    this.form.reset();
  }

  private async canLeave(): Promise<boolean> {
    if (!this.editing() || !this.form.dirty) return true;
    return this.dialogs.discardChanges();
  }

  protected async newClient(): Promise<void> {
    if (await this.canLeave()) this.clear();
  }

  protected async onRowClick(client: Client): Promise<void> {
    if (client.id === this.selectedId() || !(await this.canLeave())) return;
    this.selectedId.set(client.id);
    this.form.reset({
      name: client.name,
      taxId: client.taxId ?? '',
      phone: client.phone ?? '',
      email: client.email ?? '',
      reportByMaterial: client.reportByMaterial,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error('Escribe el nombre del cliente y, si pones correo, que sea válido.');
    const v = this.form.getRawValue();
    const input = {
      name: v.name.trim(),
      taxId: orNull(v.taxId),
      phone: orNull(v.phone),
      email: orNull(v.email),
      reportByMaterial: v.reportByMaterial,
    };
    const id = this.selectedId();
    try {
      await firstValueFrom(id ? this.api.update(id, input) : this.api.create(input));
      this.clear();
      this.toast.success(id ? 'Cambios guardados.' : 'Cliente creado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async remove(client: Client): Promise<void> {
    try {
      await firstValueFrom(this.api.delete(client.id));
      if (this.selectedId() === client.id) this.clear();
      this.toast.success('Cliente eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
