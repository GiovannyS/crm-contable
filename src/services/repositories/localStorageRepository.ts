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
import { generateId } from '../../utils/format';
import type { IStorageService } from '../storage/StorageService';
import type {
  IClientRepository,
  ICredentialRepository,
  IDataRepository,
  IFeeRepository,
  IObligationRepository,
} from './interfaces';
import { buildSeedData } from './seedData';

const KEYS = {
  clients: 'clients',
  obligations: 'obligations',
  credentials: 'credentials',
  fees: 'fees',
} as const;

export class LocalStorageDataRepository implements IDataRepository {
  private readonly storage: IStorageService;

  readonly clients: IClientRepository;
  readonly obligations: IObligationRepository;
  readonly credentials: ICredentialRepository;
  readonly fees: IFeeRepository;

  constructor(storage: IStorageService) {
    this.storage = storage;

    this.clients = {
      list: async () => this.readList<Client>(KEYS.clients),
      getById: async (id) =>
        this.readList<Client>(KEYS.clients).find((c) => c.id === id) ?? null,
      create: async (input: CreateClientInput) => {
        const now = new Date().toISOString();
        const entity: Client = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        const items = this.readList<Client>(KEYS.clients);
        this.storage.set(KEYS.clients, [entity, ...items]);
        return entity;
      },
      update: async (id: string, input: UpdateClientInput) => {
        const items = this.readList<Client>(KEYS.clients);
        const idx = items.findIndex((c) => c.id === id);
        if (idx === -1) throw new Error('Cliente no encontrado.');
        const updated: Client = {
          ...items[idx],
          ...input,
          updatedAt: new Date().toISOString(),
        };
        items[idx] = updated;
        this.storage.set(KEYS.clients, items);
        return updated;
      },
      delete: async (id: string) => {
        this.storage.set(
          KEYS.clients,
          this.readList<Client>(KEYS.clients).filter((c) => c.id !== id),
        );
        // Eliminación en cascada de los registros asociados al cliente
        this.storage.set(
          KEYS.obligations,
          this.readList<Obligation>(KEYS.obligations).filter((o) => o.clientId !== id),
        );
        this.storage.set(
          KEYS.credentials,
          this.readList<Credential>(KEYS.credentials).filter((c) => c.clientId !== id),
        );
        this.storage.set(
          KEYS.fees,
          this.readList<FeeRecord>(KEYS.fees).filter((f) => f.clientId !== id),
        );
      },
    };

    this.obligations = {
      list: async () => this.readList<Obligation>(KEYS.obligations),
      listByClient: async (clientId) =>
        this.readList<Obligation>(KEYS.obligations).filter((o) => o.clientId === clientId),
      create: async (input: CreateObligationInput) => {
        const now = new Date().toISOString();
        const entity: Obligation = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        const items = this.readList<Obligation>(KEYS.obligations);
        this.storage.set(KEYS.obligations, [...items, entity]);
        return entity;
      },
      update: async (id: string, input: UpdateObligationInput) => {
        const items = this.readList<Obligation>(KEYS.obligations);
        const idx = items.findIndex((o) => o.id === id);
        if (idx === -1) throw new Error('Obligación no encontrada.');
        const updated: Obligation = {
          ...items[idx],
          ...input,
          updatedAt: new Date().toISOString(),
        };
        items[idx] = updated;
        this.storage.set(KEYS.obligations, items);
        return updated;
      },
      delete: async (id: string) => {
        this.storage.set(
          KEYS.obligations,
          this.readList<Obligation>(KEYS.obligations).filter((o) => o.id !== id),
        );
      },
    };

    this.credentials = {
      list: async () => this.readList<Credential>(KEYS.credentials),
      listByClient: async (clientId) =>
        this.readList<Credential>(KEYS.credentials).filter((c) => c.clientId === clientId),
      create: async (input: CreateCredentialInput) => {
        const now = new Date().toISOString();
        const entity: Credential = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        const items = this.readList<Credential>(KEYS.credentials);
        this.storage.set(KEYS.credentials, [...items, entity]);
        return entity;
      },
      update: async (id: string, input: UpdateCredentialInput) => {
        const items = this.readList<Credential>(KEYS.credentials);
        const idx = items.findIndex((c) => c.id === id);
        if (idx === -1) throw new Error('Credencial no encontrada.');
        const updated: Credential = {
          ...items[idx],
          ...input,
          updatedAt: new Date().toISOString(),
        };
        items[idx] = updated;
        this.storage.set(KEYS.credentials, items);
        return updated;
      },
      delete: async (id: string) => {
        this.storage.set(
          KEYS.credentials,
          this.readList<Credential>(KEYS.credentials).filter((c) => c.id !== id),
        );
      },
    };

    this.fees = {
      list: async () => this.readList<FeeRecord>(KEYS.fees),
      listByClient: async (clientId) =>
        this.readList<FeeRecord>(KEYS.fees).filter((f) => f.clientId === clientId),
      create: async (input: CreateFeeInput) => {
        const now = new Date().toISOString();
        const entity: FeeRecord = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        const items = this.readList<FeeRecord>(KEYS.fees);
        this.storage.set(KEYS.fees, [entity, ...items]);
        return entity;
      },
      update: async (id: string, input: UpdateFeeInput) => {
        const items = this.readList<FeeRecord>(KEYS.fees);
        const idx = items.findIndex((f) => f.id === id);
        if (idx === -1) throw new Error('Registro de honorario no encontrado.');
        const updated: FeeRecord = {
          ...items[idx],
          ...input,
          updatedAt: new Date().toISOString(),
        };
        items[idx] = updated;
        this.storage.set(KEYS.fees, items);
        return updated;
      },
      delete: async (id: string) => {
        this.storage.set(
          KEYS.fees,
          this.readList<FeeRecord>(KEYS.fees).filter((f) => f.id !== id),
        );
      },
    };
  }

  private readList<T>(key: string): T[] {
    const value = this.storage.get<T[]>(key);
    return Array.isArray(value) ? value : [];
  }

  /** Precarga datos de ejemplo únicamente cuando localStorage aún no ha sido inicializado. */
  async seedIfEmpty(): Promise<boolean> {
    if (this.storage.getRaw(KEYS.clients) !== null) {
      return false;
    }
    const seed = buildSeedData();
    this.storage.set(KEYS.clients, seed.clients);
    this.storage.set(KEYS.obligations, seed.obligations);
    this.storage.set(KEYS.credentials, seed.credentials);
    this.storage.set(KEYS.fees, seed.fees);
    return true;
  }

  async exportBackup(): Promise<BackupPayload> {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appName: 'ContaDesk',
      data: {
        clients: this.readList<Client>(KEYS.clients),
        obligations: this.readList<Obligation>(KEYS.obligations),
        credentials: this.readList<Credential>(KEYS.credentials),
        fees: this.readList<FeeRecord>(KEYS.fees),
      },
    };
  }

  async importBackup(payload: BackupPayload): Promise<void> {
    this.storage.set(KEYS.clients, payload.data.clients);
    this.storage.set(KEYS.obligations, payload.data.obligations);
    this.storage.set(KEYS.credentials, payload.data.credentials);
    this.storage.set(KEYS.fees, payload.data.fees);
  }
}
