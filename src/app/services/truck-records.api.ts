import { Injectable } from '@angular/core';
import {
  DocumentExpiration,
  DocumentExpirationInput,
  Incident,
  Maintenance,
  MaintenanceInput,
  IncidentInput,
  MonthlyOperation,
  MonthlyOperationInput,
  ScheduledMaintenance,
  ScheduledMaintenanceInput,
  Tire,
  TireInput,
} from '../entities/truck/truck-records';
import { CrudApi } from './crud.api';

@Injectable({ providedIn: 'root' })
export class DocumentExpirationApi extends CrudApi<DocumentExpiration, DocumentExpirationInput> {
  protected readonly resource = 'DocumentExpiration';
}

@Injectable({ providedIn: 'root' })
export class ScheduledMaintenanceApi extends CrudApi<
  ScheduledMaintenance,
  ScheduledMaintenanceInput
> {
  protected readonly resource = 'TruckScheduledMaintenance';
}

@Injectable({ providedIn: 'root' })
export class TireApi extends CrudApi<Tire, TireInput> {
  protected readonly resource = 'TruckTire';
}

@Injectable({ providedIn: 'root' })
export class MonthlyOperationApi extends CrudApi<MonthlyOperation, MonthlyOperationInput> {
  protected readonly resource = 'MonthlyOperation';
}

@Injectable({ providedIn: 'root' })
export class IncidentApi extends CrudApi<Incident, IncidentInput> {
  protected readonly resource = 'Incident';
}

@Injectable({ providedIn: 'root' })
export class MaintenanceApi extends CrudApi<Maintenance, MaintenanceInput> {
  protected readonly resource = 'Maintenance';
}
