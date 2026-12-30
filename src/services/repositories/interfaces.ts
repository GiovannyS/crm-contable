import type {
  BackupPayload,
  Client,
  CreateClientInput,
  CreateCredentialInput,
  CreateFeeInput,
  CreateObligationInput,
  Credential,
  FeeRecord,
  Obligation,
  UpdateClientInput,
  UpdateCredentialInput,
  UpdateFeeInput,
  UpdateObligationInput,
} from '../../types/domain';

export interface IClientRepository {
  list(): Promise<Client[]>;
  getById(id: string): Promise<Client | null>;
  create(input: CreateClientInput): Promise<Client>;
  update(id: string, input: UpdateClientInput): Promise<Client>;
  delete(id: string): Promise<void>;
}

export interface IObligationRepository {
  list(): Promise<Obligation[]>;
  listByClient(clientId: string): Promise<Obligation[]>;
  create(input: CreateObligationInput): Promise<Obligation>;
  update(id: string, input: UpdateObligationInput): Promise<Obligation>;
  delete(id: string): Promise<void>;
}

export interface ICredentialRepository {
  list(): Promise<Credential[]>;
  listByClient(clientId: string): Promise<Credential[]>;
  create(input: CreateCredentialInput): Promise<Credential>;
  update(id: string, input: UpdateCredentialInput): Promise<Credential>;
  delete(id: string): Promise<void>;
}

export interface IFeeRepository {
  list(): Promise<FeeRecord[]>;
  listByClient(clientId: string): Promise<FeeRecord[]>;
  create(input: CreateFeeInput): Promise<FeeRecord>;
  update(id: string, input: UpdateFeeInput): Promise<FeeRecord>;
  delete(id: string): Promise<void>;
}

/**
 * Contrato principal de datos (patrón Repository).
 * Permite intercambiar almacenamiento local, GitHub privado o API REST/GraphQL
 * sin modificar los componentes de la interfaz.
 */
export interface IDataRepository {
  clients: IClientRepository;
  obligations: IObligationRepository;
  credentials: ICredentialRepository;
  fees: IFeeRepository;
  seedIfEmpty(): Promise<boolean>;
  exportBackup(): Promise<BackupPayload>;
  importBackup(payload: BackupPayload): Promise<void>;
}

export interface ISyncableRepository extends IDataRepository {
  syncNow(): Promise<void>;
  getLastSyncedAt(): string | null;
  isEncrypted(): boolean;
}
