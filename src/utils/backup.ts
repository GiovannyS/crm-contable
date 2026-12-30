import type {
  BackupPayload,
  Client,
  ClientStatus,
  Credential,
  FeeRecord,
  FeeStatus,
  Obligation,
  ObligationCategory,
  ObligationStatus,
  TaxpayerType,
} from '../types/domain';
import { getTodayIso } from './dates';

const CLIENT_STATUSES: ClientStatus[] = ['ACTIVO', 'EN_PAUSA', 'INACTIVO'];
const TAXPAYER_TYPES: TaxpayerType[] = ['ORDINARIO', 'ESPECIAL', 'FORMAL'];
const OBLIGATION_STATUSES: ObligationStatus[] = ['PENDIENTE', 'EN_PROCESO', 'DECLARADO'];
const OBLIGATION_CATEGORIES: ObligationCategory[] = [
  'FISCAL_NACIONAL',
  'MUNICIPAL',
  'PARAFISCAL',
  'CONTABLE',
  'OTRO',
];
const FEE_STATUSES: FeeStatus[] = ['PAGADO', 'PENDIENTE'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function validateClient(item: unknown, idx: number): Client {
  if (!isRecord(item)) {
    throw new Error(`Cliente inválido en la posición ${idx + 1}.`);
  }
  const id = asString(item.id).trim();
  const name = asString(item.name).trim();
  const taxId = asString(item.taxId).trim();
  if (!id || !name || !taxId) {
    throw new Error(`El cliente #${idx + 1} no contiene id, razón social o RIF.`);
  }
  const nowIso = new Date().toISOString();
  const statusRaw = asString(item.status) as ClientStatus;
  const taxpayerRaw = asString(item.taxpayerType) as TaxpayerType;
  return {
    id,
    name,
    taxId,
    taxpayerType: TAXPAYER_TYPES.includes(taxpayerRaw) ? taxpayerRaw : 'ORDINARIO',
    phone: asString(item.phone),
    email: asString(item.email),
    monthlyFee: asNumber(item.monthlyFee, 0),
    status: CLIENT_STATUSES.includes(statusRaw) ? statusRaw : 'ACTIVO',
    notes: asString(item.notes),
    createdAt: asString(item.createdAt, nowIso),
    updatedAt: asString(item.updatedAt, nowIso),
  };
}

function validateObligation(item: unknown, idx: number): Obligation {
  if (!isRecord(item)) {
    throw new Error(`Obligación inválida en la posición ${idx + 1}.`);
  }
  const id = asString(item.id).trim();
  const clientId = asString(item.clientId).trim();
  const title = asString(item.title).trim();
  const dueDate = asString(item.dueDate).trim();
  if (!id || !clientId || !title || !dueDate) {
    throw new Error(`La obligación #${idx + 1} tiene campos obligatorios vacíos.`);
  }
  const nowIso = new Date().toISOString();
  const statusRaw = asString(item.status) as ObligationStatus;
  const categoryRaw = asString(item.category) as ObligationCategory;
  return {
    id,
    clientId,
    title,
    category: OBLIGATION_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'FISCAL_NACIONAL',
    period: asString(item.period, dueDate.slice(0, 7)),
    dueDate,
    status: OBLIGATION_STATUSES.includes(statusRaw) ? statusRaw : 'PENDIENTE',
    notes: asString(item.notes),
    createdAt: asString(item.createdAt, nowIso),
    updatedAt: asString(item.updatedAt, nowIso),
  };
}

function validateCredential(item: unknown, idx: number): Credential {
  if (!isRecord(item)) {
    throw new Error(`Credencial inválida en la posición ${idx + 1}.`);
  }
  const id = asString(item.id).trim();
  const clientId = asString(item.clientId).trim();
  const portal = asString(item.portal).trim();
  if (!id || !clientId || !portal) {
    throw new Error(`La credencial #${idx + 1} no contiene id, cliente o portal.`);
  }
  const nowIso = new Date().toISOString();
  return {
    id,
    clientId,
    portal,
    portalUrl: asString(item.portalUrl),
    username: asString(item.username),
    password: asString(item.password),
    notes: asString(item.notes),
    createdAt: asString(item.createdAt, nowIso),
    updatedAt: asString(item.updatedAt, nowIso),
  };
}

function validateFee(item: unknown, idx: number): FeeRecord {
  if (!isRecord(item)) {
    throw new Error(`Registro de honorario inválido en la posición ${idx + 1}.`);
  }
  const id = asString(item.id).trim();
  const clientId = asString(item.clientId).trim();
  const period = asString(item.period).trim();
  if (!id || !clientId || !period) {
    throw new Error(`El honorario #${idx + 1} no contiene id, cliente o periodo.`);
  }
  const nowIso = new Date().toISOString();
  const statusRaw = asString(item.status) as FeeStatus;
  const paidDate = typeof item.paidDate === 'string' && item.paidDate.trim() ? item.paidDate.trim() : null;
  return {
    id,
    clientId,
    period,
    concept: asString(item.concept, 'Iguala mensual contable'),
    amount: asNumber(item.amount, 0),
    status: FEE_STATUSES.includes(statusRaw) ? statusRaw : 'PENDIENTE',
    paidDate,
    notes: asString(item.notes),
    createdAt: asString(item.createdAt, nowIso),
    updatedAt: asString(item.updatedAt, nowIso),
  };
}

export function validateBackupPayload(raw: unknown): BackupPayload {
  if (!isRecord(raw) || !isRecord(raw.data)) {
    throw new Error('El archivo JSON no tiene la estructura esperada de respaldo ContaDesk.');
  }

  const { clients, obligations, credentials, fees } = raw.data;
  if (
    !Array.isArray(clients) ||
    !Array.isArray(obligations) ||
    !Array.isArray(credentials) ||
    !Array.isArray(fees)
  ) {
    throw new Error(
      'Faltan colecciones requeridas (clients, obligations, credentials o fees) en el archivo.',
    );
  }

  const validatedClients = clients.map(validateClient);
  const clientIds = new Set(validatedClients.map((c) => c.id));

  const validatedObligations = obligations
    .map(validateObligation)
    .filter((o) => clientIds.has(o.clientId));
  const validatedCredentials = credentials
    .map(validateCredential)
    .filter((c) => clientIds.has(c.clientId));
  const validatedFees = fees
    .map(validateFee)
    .filter((f) => clientIds.has(f.clientId));

  return {
    schemaVersion: 1,
    exportedAt: asString(raw.exportedAt, new Date().toISOString()),
    appName: 'ContaDesk',
    data: {
      clients: validatedClients,
      obligations: validatedObligations,
      credentials: validatedCredentials,
      fees: validatedFees,
    },
  };
}

export function downloadBackupJson(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `contadesk-respaldo-${getTodayIso()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
