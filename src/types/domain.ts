export type ClientStatus = 'ACTIVO' | 'EN_PAUSA' | 'INACTIVO';

export type TaxpayerType = 'ORDINARIO' | 'ESPECIAL' | 'FORMAL';

export interface Client {
  id: string;
  name: string;
  taxId: string;
  taxpayerType: TaxpayerType;
  phone: string;
  email: string;
  monthlyFee: number;
  status: ClientStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type ObligationStatus = 'PENDIENTE' | 'EN_PROCESO' | 'DECLARADO';

export type ObligationCategory =
  | 'FISCAL_NACIONAL'
  | 'MUNICIPAL'
  | 'PARAFISCAL'
  | 'CONTABLE'
  | 'OTRO';

export interface Obligation {
  id: string;
  clientId: string;
  title: string;
  category: ObligationCategory;
  /** Formato YYYY-MM */
  period: string;
  /** Formato YYYY-MM-DD */
  dueDate: string;
  status: ObligationStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Credential {
  id: string;
  clientId: string;
  portal: string;
  portalUrl: string;
  username: string;
  password: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type FeeStatus = 'PAGADO' | 'PENDIENTE';

export interface FeeRecord {
  id: string;
  clientId: string;
  /** Formato YYYY-MM */
  period: string;
  concept: string;
  amount: number;
  status: FeeStatus;
  /** Formato YYYY-MM-DD o null */
  paidDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackupDataSet {
  clients: Client[];
  obligations: Obligation[];
  credentials: Credential[];
  fees: FeeRecord[];
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  appName: 'ContaDesk';
  data: BackupDataSet;
}

export type TrafficLight = 'RED' | 'YELLOW' | 'GREEN';

export interface TrafficLightInfo {
  color: TrafficLight;
  label: string;
  diffDays: number;
}

export type CreateClientInput = Omit<Client, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateClientInput = Partial<CreateClientInput>;

export type CreateObligationInput = Omit<Obligation, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateObligationInput = Partial<CreateObligationInput>;

export type CreateCredentialInput = Omit<Credential, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateCredentialInput = Partial<CreateCredentialInput>;

export type CreateFeeInput = Omit<FeeRecord, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateFeeInput = Partial<CreateFeeInput>;

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  ACTIVO: 'Activo',
  EN_PAUSA: 'En pausa',
  INACTIVO: 'Inactivo',
};

export const TAXPAYER_TYPE_LABELS: Record<TaxpayerType, string> = {
  ORDINARIO: 'Ordinario',
  ESPECIAL: 'Especial',
  FORMAL: 'Formal',
};

export const OBLIGATION_STATUS_LABELS: Record<ObligationStatus, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En proceso',
  DECLARADO: 'Declarado',
};

export const OBLIGATION_CATEGORY_LABELS: Record<ObligationCategory, string> = {
  FISCAL_NACIONAL: 'Fiscal Nacional',
  MUNICIPAL: 'Municipal',
  PARAFISCAL: 'Parafiscal',
  CONTABLE: 'Contable',
  OTRO: 'Otro',
};

export const FEE_STATUS_LABELS: Record<FeeStatus, string> = {
  PAGADO: 'Pagado',
  PENDIENTE: 'Pendiente',
};
