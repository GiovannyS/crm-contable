import type {
  BackupDataSet,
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
import { validateBackupPayload } from '../../utils/backup';
import {
  base64ToUtf8,
  decryptPayload,
  encryptPayload,
  isEncryptedEnvelope,
  utf8ToBase64,
} from '../../utils/crypto';
import { generateId } from '../../utils/format';
import type { GitHubConnectionConfig } from '../storage/ConnectionConfig';
import type {
  IClientRepository,
  ICredentialRepository,
  IFeeRepository,
  IObligationRepository,
  ISyncableRepository,
} from './interfaces';
import { buildSeedData } from './seedData';

interface GitHubContentsResponse {
  sha?: string;
  content?: string;
  encoding?: string;
}

class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

const EMPTY_DATA: BackupDataSet = {
  clients: [],
  obligations: [],
  credentials: [],
  fees: [],
};

const MAX_CONFLICT_RETRIES = 3;

export class GitHubDataRepository implements ISyncableRepository {
  private readonly config: GitHubConnectionConfig;
  private cache: BackupDataSet = {
    clients: [],
    obligations: [],
    credentials: [],
    fees: [],
  };
  private currentSha: string | null = null;
  private lastSyncedAt: string | null = null;
  private loaded = false;
  private remoteWasEncrypted = false;
  private writeQueue: Promise<unknown> = Promise.resolve();

  readonly clients: IClientRepository;
  readonly obligations: IObligationRepository;
  readonly credentials: ICredentialRepository;
  readonly fees: IFeeRepository;

  constructor(config: GitHubConnectionConfig) {
    this.config = config;

    this.clients = {
      list: async () => {
        await this.ensureLoaded();
        return [...this.cache.clients];
      },
      getById: async (id) => {
        await this.ensureLoaded();
        return this.cache.clients.find((c) => c.id === id) ?? null;
      },
      create: async (input: CreateClientInput) => {
        const now = new Date().toISOString();
        const entity: Client = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        await this.mutate(`agregar cliente ${entity.name}`, (data) => ({
          ...data,
          clients: [entity, ...data.clients],
        }));
        return entity;
      },
      update: async (id: string, input: UpdateClientInput) => {
        let updatedEntity: Client | null = null;
        await this.mutate('actualizar cliente', (data) => {
          const idx = data.clients.findIndex((c) => c.id === id);
          if (idx === -1) throw new Error('Cliente no encontrado.');
          const next = [...data.clients];
          updatedEntity = {
            ...next[idx],
            ...input,
            updatedAt: new Date().toISOString(),
          };
          next[idx] = updatedEntity;
          return { ...data, clients: next };
        });
        return updatedEntity!;
      },
      delete: async (id: string) => {
        await this.mutate('eliminar cliente y expediente', (data) => ({
          clients: data.clients.filter((c) => c.id !== id),
          obligations: data.obligations.filter((o) => o.clientId !== id),
          credentials: data.credentials.filter((cr) => cr.clientId !== id),
          fees: data.fees.filter((f) => f.clientId !== id),
        }));
      },
    };

    this.obligations = {
      list: async () => {
        await this.ensureLoaded();
        return [...this.cache.obligations];
      },
      listByClient: async (clientId) => {
        await this.ensureLoaded();
        return this.cache.obligations.filter((o) => o.clientId === clientId);
      },
      create: async (input: CreateObligationInput) => {
        const now = new Date().toISOString();
        const entity: Obligation = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        await this.mutate(`agregar obligación ${entity.title}`, (data) => ({
          ...data,
          obligations: [...data.obligations, entity],
        }));
        return entity;
      },
      update: async (id: string, input: UpdateObligationInput) => {
        let updatedEntity: Obligation | null = null;
        await this.mutate('actualizar obligación', (data) => {
          const idx = data.obligations.findIndex((o) => o.id === id);
          if (idx === -1) throw new Error('Obligación no encontrada.');
          const next = [...data.obligations];
          updatedEntity = {
            ...next[idx],
            ...input,
            updatedAt: new Date().toISOString(),
          };
          next[idx] = updatedEntity;
          return { ...data, obligations: next };
        });
        return updatedEntity!;
      },
      delete: async (id: string) => {
        await this.mutate('eliminar obligación', (data) => ({
          ...data,
          obligations: data.obligations.filter((o) => o.id !== id),
        }));
      },
    };

    this.credentials = {
      list: async () => {
        await this.ensureLoaded();
        return [...this.cache.credentials];
      },
      listByClient: async (clientId) => {
        await this.ensureLoaded();
        return this.cache.credentials.filter((cr) => cr.clientId === clientId);
      },
      create: async (input: CreateCredentialInput) => {
        const now = new Date().toISOString();
        const entity: Credential = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        await this.mutate(`agregar acceso ${entity.portal}`, (data) => ({
          ...data,
          credentials: [...data.credentials, entity],
        }));
        return entity;
      },
      update: async (id: string, input: UpdateCredentialInput) => {
        let updatedEntity: Credential | null = null;
        await this.mutate('actualizar acceso en bóveda', (data) => {
          const idx = data.credentials.findIndex((cr) => cr.id === id);
          if (idx === -1) throw new Error('Credencial no encontrada.');
          const next = [...data.credentials];
          updatedEntity = {
            ...next[idx],
            ...input,
            updatedAt: new Date().toISOString(),
          };
          next[idx] = updatedEntity;
          return { ...data, credentials: next };
        });
        return updatedEntity!;
      },
      delete: async (id: string) => {
        await this.mutate('eliminar acceso en bóveda', (data) => ({
          ...data,
          credentials: data.credentials.filter((cr) => cr.id !== id),
        }));
      },
    };

    this.fees = {
      list: async () => {
        await this.ensureLoaded();
        return [...this.cache.fees];
      },
      listByClient: async (clientId) => {
        await this.ensureLoaded();
        return this.cache.fees.filter((f) => f.clientId === clientId);
      },
      create: async (input: CreateFeeInput) => {
        const now = new Date().toISOString();
        const entity: FeeRecord = { ...input, id: generateId(), createdAt: now, updatedAt: now };
        await this.mutate('registrar honorario', (data) => ({
          ...data,
          fees: [entity, ...data.fees],
        }));
        return entity;
      },
      update: async (id: string, input: UpdateFeeInput) => {
        let updatedEntity: FeeRecord | null = null;
        await this.mutate('actualizar honorario', (data) => {
          const idx = data.fees.findIndex((f) => f.id === id);
          if (idx === -1) throw new Error('Registro de honorario no encontrado.');
          const next = [...data.fees];
          updatedEntity = {
            ...next[idx],
            ...input,
            updatedAt: new Date().toISOString(),
          };
          next[idx] = updatedEntity;
          return { ...data, fees: next };
        });
        return updatedEntity!;
      },
      delete: async (id: string) => {
        await this.mutate('eliminar honorario', (data) => ({
          ...data,
          fees: data.fees.filter((f) => f.id !== id),
        }));
      },
    };
  }

  private get encodedPath(): string {
    return this.config.filePath
      .replace(/^\/+/, '')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  }

  private get contentsUrl(): string {
    const owner = encodeURIComponent(this.config.owner);
    const repo = encodeURIComponent(this.config.repo);
    return `https://api.github.com/repos/${owner}/${repo}/contents/${this.encodedPath}`;
  }

  private get headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  private mapHttpError(status: number, action: 'read' | 'write'): Error {
    if (status === 401) {
      return new Error(
        'Token de GitHub inválido o expirado. Genera un nuevo Fine-Grained Token y vuelve a conectar.',
      );
    }
    if (status === 403) {
      return new Error(
        action === 'write'
          ? 'Tu token no tiene permisos de escritura (Contents: Read and write) sobre el repositorio de datos.'
          : 'Acceso denegado. Verifica que el token tenga permiso de lectura sobre el repositorio privado de datos.',
      );
    }
    if (status === 404 && action === 'write') {
      return new Error(
        `No se encontró el repositorio "${this.config.owner}/${this.config.repo}" o el token no tiene acceso a él.`,
      );
    }
    if (status === 429) {
      return new Error('Se alcanzó temporalmente el límite de peticiones de GitHub. Intenta en unos segundos.');
    }
    return new Error(`Error al comunicarse con GitHub (HTTP ${status}).`);
  }

  private cloneData(data: BackupDataSet): BackupDataSet {
    return {
      clients: data.clients.map((c) => ({ ...c })),
      obligations: data.obligations.map((o) => ({ ...o })),
      credentials: data.credentials.map((cr) => ({ ...cr })),
      fees: data.fees.map((f) => ({ ...f })),
    };
  }

  private async ensureLoaded(): Promise<void> {
    if (!this.loaded) {
      await this.fetchRemote();
    }
  }

  private async fetchRemote(): Promise<void> {
    const url = `${this.contentsUrl}?ref=${encodeURIComponent(this.config.branch)}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: this.headers,
        cache: 'no-store',
      });
    } catch {
      throw new Error(
        'No se pudo conectar con GitHub. Revisa tu conexión a internet e intenta nuevamente.',
      );
    }

    if (response.status === 404) {
      this.currentSha = null;
      this.cache = this.cloneData(EMPTY_DATA);
      this.loaded = true;
      this.remoteWasEncrypted = false;
      this.lastSyncedAt = new Date().toISOString();
      return;
    }

    if (!response.ok) {
      throw this.mapHttpError(response.status, 'read');
    }

    const body = (await response.json()) as GitHubContentsResponse;
    if (!body.content || typeof body.content !== 'string') {
      this.currentSha = body.sha ?? null;
      this.cache = this.cloneData(EMPTY_DATA);
      this.loaded = true;
      this.remoteWasEncrypted = false;
      this.lastSyncedAt = new Date().toISOString();
      return;
    }

    const decoded = base64ToUtf8(body.content);
    let parsed: unknown;
    try {
      parsed = JSON.parse(decoded);
    } catch {
      throw new Error(
        `El archivo ${this.config.filePath} en el repositorio no contiene JSON válido.`,
      );
    }

    let payload: BackupPayload;
    if (isEncryptedEnvelope(parsed)) {
      this.remoteWasEncrypted = true;
      payload = await decryptPayload(parsed, this.config.passphrase ?? '');
    } else {
      this.remoteWasEncrypted = false;
      payload = validateBackupPayload(parsed);
    }

    this.cache = this.cloneData(payload.data);
    this.currentSha = body.sha ?? null;
    this.loaded = true;
    this.lastSyncedAt = new Date().toISOString();
  }

  private async putRemote(data: BackupDataSet, actionSummary: string): Promise<void> {
    const payload: BackupPayload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appName: 'ContaDesk',
      data,
    };

    const passphrase = this.config.passphrase?.trim();
    const contentObject = passphrase
      ? await encryptPayload(payload, passphrase)
      : payload;

    const jsonText = JSON.stringify(contentObject, null, 2);
    const operator = this.config.operatorName?.trim() || 'Despacho';
    const commitBody: Record<string, string> = {
      message: `sync(${operator}): ${actionSummary}`,
      content: utf8ToBase64(jsonText),
      branch: this.config.branch,
    };
    if (this.currentSha) {
      commitBody.sha = this.currentSha;
    }

    let response: Response;
    try {
      response = await fetch(this.contentsUrl, {
        method: 'PUT',
        headers: {
          ...this.headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(commitBody),
      });
    } catch {
      throw new Error(
        'No se pudieron guardar los cambios en GitHub. Verifica tu conexión a internet.',
      );
    }

    if (response.status === 409 || response.status === 422) {
      throw new ConflictError(
        'Otra persona actualizó los datos al mismo tiempo. Reintentando sincronización...',
      );
    }

    if (!response.ok) {
      throw this.mapHttpError(response.status, 'write');
    }

    const result = (await response.json()) as { content?: { sha?: string } };
    if (result.content?.sha) {
      this.currentSha = result.content.sha;
    }
    this.cache = this.cloneData(data);
    this.remoteWasEncrypted = Boolean(passphrase);
    this.loaded = true;
    this.lastSyncedAt = new Date().toISOString();
  }

  /** Serializa todas las escrituras y resuelve conflictos 409 automáticamente. */
  private mutate(
    actionSummary: string,
    updater: (current: BackupDataSet) => BackupDataSet,
  ): Promise<void> {
    const task = this.writeQueue.then(async () => {
      await this.ensureLoaded();
      for (let attempt = 1; attempt <= MAX_CONFLICT_RETRIES; attempt += 1) {
        const nextData = updater(this.cloneData(this.cache));
        try {
          await this.putRemote(nextData, actionSummary);
          return;
        } catch (err) {
          if (err instanceof ConflictError && attempt < MAX_CONFLICT_RETRIES) {
            await this.fetchRemote();
            continue;
          }
          throw err;
        }
      }
      throw new Error(
        'Hubo varios cambios simultáneos. Sincroniza la pantalla e intenta de nuevo.',
      );
    });

    this.writeQueue = task.catch(() => undefined);
    return task;
  }

  async testAndLoad(): Promise<void> {
    await this.fetchRemote();
  }

  async syncNow(): Promise<void> {
    await this.writeQueue;
    await this.fetchRemote();
  }

  getLastSyncedAt(): string | null {
    return this.lastSyncedAt;
  }

  isEncrypted(): boolean {
    return Boolean(this.config.passphrase?.trim()) || this.remoteWasEncrypted;
  }

  async seedIfEmpty(): Promise<boolean> {
    await this.ensureLoaded();
    if (this.currentSha !== null) {
      return false;
    }
    const seed = buildSeedData();
    await this.putRemote(seed, 'inicializar base de datos del despacho');
    return true;
  }

  async exportBackup(): Promise<BackupPayload> {
    await this.ensureLoaded();
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      appName: 'ContaDesk',
      data: this.cloneData(this.cache),
    };
  }

  async importBackup(payload: BackupPayload): Promise<void> {
    await this.mutate('restaurar respaldo JSON', () => this.cloneData(payload.data));
  }
}
