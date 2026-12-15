import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { todayIso } from '../../core/date';
import { errorMessage } from '../../core/http/error-message';
import {
  BillingStatement,
  ClientStatement,
  ClientStatementDetail,
  InvoicePayment,
  PORTFOLIO_STATE_LABELS,
  Portfolio,
  PortfolioInvoice,
} from '../../entities/billing/billing';
import { Client } from '../../entities/client/client';
import { Trip } from '../../entities/trip/trip';
import {
  BillingStatementApi,
  InvoiceApi,
  InvoicePaymentApi,
  PortfolioApi,
} from '../../services/billing.api';
import { fileNameFrom, saveBlob, showInNewTab } from '../../core/http/file';
import { ClientApi } from '../../services/client.api';
import { PdfApi } from '../../services/pdf.api';
import { PdfAttachment } from '../../shared/ui/pdf-attachment/pdf-attachment';
import { TripApi } from '../../services/trip.api';
import { ConfirmButton } from '../../shared/ui/confirm-button/confirm-button';
import { RowActions } from '../../shared/ui/row-actions/row-actions';
import { Modal } from '../../shared/ui/modal/modal';
import { RowSelect } from '../../shared/ui/row-select/row-select';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { ToastService } from '../../core/notification/toast.service';
import { Skeleton } from '../../shared/ui/skeleton/skeleton';

const normalize = (text: string): string => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const orNull = (value: string): string | null => value.trim() || null;

@Component({
  selector: 'app-portfolio-page',
  imports: [
    Skeleton,
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    PageHeader,
    ConfirmButton,
    RowActions,
    PdfAttachment,
    Modal,
    RowSelect,
  ],
  templateUrl: './portfolio-page.html',
  styleUrl: './portfolio-page.css',
})
export class PortfolioPage implements OnInit {
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly portfolioApi = inject(PortfolioApi);
  private readonly invoiceApi = inject(InvoiceApi);
  private readonly paymentApi = inject(InvoicePaymentApi);
  private readonly statementApi = inject(BillingStatementApi);
  private readonly tripApi = inject(TripApi);
  private readonly clientApi = inject(ClientApi);
  private readonly pdfApi = inject(PdfApi);

  protected readonly pdfBusyId = signal<number | null>(null);
  protected readonly stateLabels = PORTFOLIO_STATE_LABELS;

  protected readonly portfolio = signal<Portfolio | null>(null);
  protected readonly statements = signal<BillingStatement[]>([]);
  protected readonly trips = signal<Trip[]>([]);
  protected readonly clients = signal<Client[]>([]);
  protected readonly loading = signal(true);
  protected readonly stateFilter = signal<'open' | 'paid' | 'all'>('all');
  protected readonly search = signal('');

  protected readonly clientStatements = signal<ClientStatement[]>([]);
  protected readonly openClient = signal<ClientStatement | null>(null);
  protected readonly clientDetail = signal<ClientStatementDetail | null>(null);
  protected readonly downloading = signal(false);

  protected readonly issuing = signal(false);
  protected readonly issueClient = signal(0);
  protected readonly selectedStatements = signal<number[]>([]);
  protected readonly selectedTrips = signal<number[]>([]);

  protected readonly payingId = signal<number | null>(null);
  protected readonly viewingId = signal<number | null>(null);
  protected readonly payments = signal<InvoicePayment[]>([]);

  protected readonly issueForm = this.fb.nonNullable.group({
    number: ['', [Validators.required, Validators.maxLength(30)]],
    clientId: [0, Validators.min(1)],
    issueDate: [todayIso(), Validators.required],
  });

  protected readonly payForm = this.fb.nonNullable.group({
    date: [todayIso(), Validators.required],
    amount: [0, Validators.min(0.01)],
    note: [''],
  });

  protected readonly rows = computed(() => {
    const text = normalize(this.search().trim());
    return (this.portfolio()?.invoices ?? [])
      .filter(
        (i) =>
          this.stateFilter() === 'all' || (this.stateFilter() === 'paid') === (i.state === 'paid'),
      )
      .filter(
        (i) =>
          !text || normalize(i.number).includes(text) || normalize(i.clientName).includes(text),
      );
  });

  protected readonly payingInvoice = computed(
    () => this.portfolio()?.invoices.find((i) => i.id === this.payingId()) ?? null,
  );
  protected readonly viewingInvoice = computed(
    () => this.portfolio()?.invoices.find((i) => i.id === this.viewingId()) ?? null,
  );

  protected readonly availableStatements = computed(() =>
    this.statements().filter((s) => s.clientId === this.issueClient() && s.invoiceId === null),
  );
  protected readonly availableTrips = computed(() =>
    this.trips().filter(
      (t) =>
        t.clientId === this.issueClient() && t.invoiceId === null && t.billingStatementId === null,
    ),
  );

  protected readonly statementTotals = computed(() => {
    const totals = new Map<number, number>();
    for (const trip of this.trips()) {
      if (trip.billingStatementId !== null)
        totals.set(
          trip.billingStatementId,
          (totals.get(trip.billingStatementId) ?? 0) + trip.total,
        );
    }
    return totals;
  });

  protected readonly issueTotal = computed(() => {
    const statements = new Set(this.selectedStatements());
    const loose = new Set(this.selectedTrips());
    return this.trips()
      .filter(
        (t) =>
          (t.billingStatementId !== null && statements.has(t.billingStatementId)) ||
          loose.has(t.id),
      )
      .reduce((sum, t) => sum + t.total, 0);
  });

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    try {
      this.clients.set(await firstValueFrom(this.clientApi.getAll()));
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [portfolio, clientStatements, statements, trips] = await Promise.all([
        firstValueFrom(this.portfolioApi.get()),
        firstValueFrom(this.portfolioApi.clients()),
        firstValueFrom(this.statementApi.getAll()),
        firstValueFrom(this.tripApi.getAll()),
      ]);
      this.portfolio.set(portfolio);
      this.clientStatements.set(clientStatements);
      this.statements.set(statements);
      this.trips.set(trips);
      if (this.viewingId() !== null) await this.loadPayments();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  protected async showClient(client: ClientStatement): Promise<void> {
    this.openClient.set(client);
    this.clientDetail.set(null);
    try {
      this.clientDetail.set(await firstValueFrom(this.portfolioApi.client(client.clientId)));
    } catch (err) {
      this.openClient.set(null);
      this.toast.error(errorMessage(err));
    }
  }

  protected closeClient(): void {
    this.openClient.set(null);
    this.clientDetail.set(null);
  }

  protected async downloadClientExcel(): Promise<void> {
    const client = this.openClient();
    if (!client) return;
    this.downloading.set(true);
    try {
      const response = await firstValueFrom(this.portfolioApi.clientExcel(client.clientId));
      saveBlob(
        response.body!,
        fileNameFrom(
          response.headers.get('Content-Disposition'),
          `Estado_de_cuenta_${client.clientName}.xlsx`,
        ),
      );
      this.toast.success(`Excel del estado de cuenta de ${client.clientName} descargado.`);
    } catch {
      this.toast.error('No se pudo generar el Excel. Intenta de nuevo.');
    } finally {
      this.downloading.set(false);
    }
  }

  private async loadPayments(): Promise<void> {
    const id = this.viewingId();
    this.payments.set(
      id === null ? [] : await firstValueFrom(this.paymentApi.getAll({ invoiceId: id })),
    );
  }

  protected startIssue(): void {
    this.payingId.set(null);
    this.issueClient.set(0);
    this.selectedStatements.set([]);
    this.selectedTrips.set([]);
    this.issueForm.reset({ number: '', clientId: 0, issueDate: todayIso() });
    this.issuing.set(true);
  }

  protected changeIssueClient(): void {
    this.issueClient.set(Number(this.issueForm.getRawValue().clientId));
    this.selectedStatements.set([]);
    this.selectedTrips.set([]);
  }

  protected toggle(list: 'statements' | 'trips', id: number): void {
    const target = list === 'statements' ? this.selectedStatements : this.selectedTrips;
    target.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected async issue(): Promise<void> {
    if (this.issueForm.invalid)
      return this.toast.error('Escribe el número de la factura, el cliente y la fecha.');
    if (this.selectedStatements().length + this.selectedTrips().length === 0)
      return this.toast.error('Elige al menos una relación o un viaje para facturar.');

    const v = this.issueForm.getRawValue();
    try {
      const invoice = await firstValueFrom(
        this.invoiceApi.issue({
          number: v.number.trim(),
          clientId: Number(v.clientId),
          issueDate: v.issueDate,
          billingStatementIds: this.selectedStatements(),
          tripIds: this.selectedTrips(),
        }),
      );
      this.issuing.set(false);
      this.toast.success(
        `Factura ${invoice.number} registrada por ${Math.round(invoice.amount).toLocaleString('es-CO')} pesos.`,
      );
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected startPay(invoice: PortfolioInvoice): void {
    this.issuing.set(false);
    this.payForm.reset({ date: todayIso(), amount: invoice.balance, note: '' });
    this.payingId.set(invoice.id);
  }

  protected async confirmPay(): Promise<void> {
    const id = this.payingId();
    if (id === null) return;
    if (this.payForm.invalid)
      return this.toast.error('Escribe la fecha y un valor mayor que cero.');

    const v = this.payForm.getRawValue();
    try {
      await firstValueFrom(
        this.paymentApi.create({
          invoiceId: id,
          date: v.date,
          amount: Number(v.amount),
          note: orNull(v.note),
        }),
      );
      this.payingId.set(null);
      this.toast.success('Abono registrado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async showPayments(invoice: PortfolioInvoice): Promise<void> {
    this.viewingId.set(invoice.id);
    try {
      await this.loadPayments();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async removePayment(payment: InvoicePayment): Promise<void> {
    try {
      await firstValueFrom(this.paymentApi.delete(payment.id));
      this.toast.success('Abono eliminado.');
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async markPaid(invoice: PortfolioInvoice): Promise<void> {
    try {
      await firstValueFrom(this.invoiceApi.markPaid(invoice.id, todayIso()));
      this.toast.success(`Factura ${invoice.number} marcada como pagada.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }

  protected async attachPdf(invoice: PortfolioInvoice, file: File): Promise<void> {
    this.pdfBusyId.set(invoice.id);
    try {
      await firstValueFrom(this.pdfApi.upload('InvoicePdf', invoice.id, file));
      this.toast.success(`PDF guardado en la factura ${invoice.number}.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.pdfBusyId.set(null);
    }
  }

  protected async viewPdf(invoice: PortfolioInvoice): Promise<void> {
    try {
      await showInNewTab(() => firstValueFrom(this.pdfApi.view('InvoicePdf', invoice.id)));
    } catch (err) {
      this.toast.error(
        err instanceof Error && err.message === 'blocked'
          ? 'El navegador bloqueó la pestaña. Permite las ventanas emergentes de este sitio.'
          : 'No se encontró el PDF.',
      );
    }
  }

  protected async removePdf(invoice: PortfolioInvoice): Promise<void> {
    this.pdfBusyId.set(invoice.id);
    try {
      await firstValueFrom(this.pdfApi.remove('InvoicePdf', invoice.id));
      this.toast.success(`PDF quitado de la factura ${invoice.number}.`);
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    } finally {
      this.pdfBusyId.set(null);
    }
  }

  protected async remove(invoice: PortfolioInvoice): Promise<void> {
    try {
      await firstValueFrom(this.invoiceApi.delete(invoice.id));
      if (this.viewingId() === invoice.id) this.viewingId.set(null);
      this.toast.success(
        `Factura ${invoice.number} eliminada; sus viajes y relaciones quedaron sin facturar.`,
      );
      await this.load();
    } catch (err) {
      this.toast.error(errorMessage(err));
    }
  }
}
