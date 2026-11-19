import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/http/error-message';
import { Company } from '../../entities/company/company';
import { CompanyApi } from '../../services/company.api';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const MAX_LOGO_SIDE = 400;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

const orNull = (value: string): string | null => value.trim() || null;

async function resizeImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_LOGO_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No se pudo preparar la imagen.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

@Component({
  selector: 'app-company-page',
  imports: [Skeleton, ReactiveFormsModule, PageHeader],
  templateUrl: './company-page.html',
  styleUrl: './company-page.css',
})
export class CompanyPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(CompanyApi);

  protected readonly company = signal<Company | null>(null);
  protected readonly logo = signal<string | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    taxId: ['', Validators.maxLength(30)],
    address: ['', Validators.maxLength(200)],
    city: ['', Validators.maxLength(100)],
    phones: ['', Validators.maxLength(100)],
    email: ['', [Validators.email, Validators.maxLength(150)]],
  });

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [first] = await firstValueFrom(this.api.getAll());
      this.company.set(first ?? null);
      this.logo.set(first?.logo ?? null);
      this.form.reset({
        name: first?.name ?? '',
        taxId: first?.taxId ?? '',
        address: first?.address ?? '',
        city: first?.city ?? '',
        phones: first?.phones ?? '',
        email: first?.email ?? '',
      });
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected async chooseLogo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/'))
      return this.toast.error('Elige una imagen (JPG, PNG o WebP).');
    if (file.size > MAX_FILE_BYTES) return this.toast.error('La imagen pesa más de 8 MB.');
    try {
      this.logo.set(await resizeImage(file));
    } catch {
      this.toast.error('No se pudo leer la imagen. Si es HEIC, expórtala como JPG.');
    }
  }

  protected removeLogo(): void {
    this.logo.set(null);
  }

  protected async save(): Promise<void> {
    if (this.form.invalid)
      return this.toast.error('Escribe el nombre de la empresa y, si pones correo, que sea válido.');

    const v = this.form.getRawValue();
    const input = {
      name: v.name.trim(),
      taxId: orNull(v.taxId),
      address: orNull(v.address),
      city: orNull(v.city),
      phones: orNull(v.phones),
      email: orNull(v.email),
      logo: this.logo(),
    };

    this.saving.set(true);
    try {
      const current = this.company();
      const saved = await firstValueFrom(
        current ? this.api.update(current.id, input) : this.api.create(input),
      );
      this.company.set(saved);
      this.toast.success('Datos de la empresa guardados.');
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }
}
