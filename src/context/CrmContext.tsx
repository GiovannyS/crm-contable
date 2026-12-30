import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createDataRepository,
  GitHubDataRepository,
  isSyncableRepository,
  type IDataRepository,
} from '../services/repositories';
import {
  clearConnectionConfig,
  loadConnectionConfig,
  saveConnectionConfig,
  type ConnectionConfig,
  type GitHubConnectionConfig,
} from '../services/storage/ConnectionConfig';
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
} from '../types/domain';
import { downloadBackupJson } from '../utils/backup';
import { generateId } from '../utils/format';

export type ToastType = 'success' | 'error' | 'info';

export type SyncStatus = 'idle' | 'syncing' | 'saving' | 'error';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface CrmContextValue {
  connectionConfig: ConnectionConfig | null;
  showConnectScreen: boolean;
  openConnectScreen: () => void;
  closeConnectScreen: () => void;
  connectGitHub: (config: GitHubConnectionConfig) => Promise<void>;
  useLocalMode: () => Promise<void>;
  disconnect: () => void;
  retryInitialLoad: () => void;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  isEncrypted: boolean;
  syncNow: (silent?: boolean) => Promise<void>;
  loading: boolean;
  error: string | null;
  clients: Client[];
  obligations: Obligation[];
  credentials: Credential[];
  fees: FeeRecord[];
  toasts: ToastItem[];
  notify: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
  createClient: (input: CreateClientInput) => Promise<Client>;
  updateClient: (id: string, input: UpdateClientInput) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;
  createObligation: (input: CreateObligationInput) => Promise<Obligation>;
  updateObligation: (id: string, input: UpdateObligationInput) => Promise<Obligation>;
  deleteObligation: (id: string) => Promise<void>;
  createCredential: (input: CreateCredentialInput) => Promise<Credential>;
  updateCredential: (id: string, input: UpdateCredentialInput) => Promise<Credential>;
  deleteCredential: (id: string) => Promise<void>;
  createFee: (input: CreateFeeInput) => Promise<FeeRecord>;
  updateFee: (id: string, input: UpdateFeeInput) => Promise<FeeRecord>;
  deleteFee: (id: string) => Promise<void>;
  exportBackup: () => Promise<void>;
  importBackup: (payload: BackupPayload) => Promise<void>;
}

const AUTO_SYNC_INTERVAL_MS = 45_000;

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [connectionConfig, setConnectionConfig] = useState<ConnectionConfig | null>(
    () => loadConnectionConfig(),
  );
  const [showConnectScreen, setShowConnectScreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isEncrypted, setIsEncrypted] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [reloadNonce, setReloadNonce] = useState(0);

  const repoRef = useRef<IDataRepository | null>(null);
  const syncInFlightRef = useRef(false);
  const pendingWritesRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = generateId();
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3800);
    },
    [dismissToast],
  );

  const loadFromRepo = useCallback(async (repo: IDataRepository) => {
    const [nextClients, nextObligations, nextCredentials, nextFees] = await Promise.all([
      repo.clients.list(),
      repo.obligations.list(),
      repo.credentials.list(),
      repo.fees.list(),
    ]);
    setClients(nextClients);
    setObligations(nextObligations);
    setCredentials(nextCredentials);
    setFees(nextFees);
    if (isSyncableRepository(repo)) {
      setLastSyncedAt(repo.getLastSyncedAt());
      setIsEncrypted(repo.isEncrypted());
    } else {
      setLastSyncedAt(null);
      setIsEncrypted(false);
    }
  }, []);

  const clearInMemoryState = useCallback(() => {
    setClients([]);
    setObligations([]);
    setCredentials([]);
    setFees([]);
    setLastSyncedAt(null);
    setSyncError(null);
    setSyncStatus('idle');
    setIsEncrypted(false);
    setError(null);
  }, []);

  useEffect(() => {
    if (!connectionConfig) {
      repoRef.current = null;
      clearInMemoryState();
      setLoading(false);
      return;
    }

    // Si ya inicializamos este mismo repositorio vía connectGitHub/useLocalMode, evitar doble fetch.
    if (repoRef.current && reloadNonce === 0) {
      setLoading(false);
      return;
    }

    let active = true;
    const repo = createDataRepository(connectionConfig);
    repoRef.current = repo;
    setLoading(true);
    setError(null);
    setSyncError(null);

    (async () => {
      try {
        await repo.seedIfEmpty();
        if (!active) return;
        await loadFromRepo(repo);
        if (!active) return;
        setSyncStatus('idle');
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los datos del despacho.';
        setError(message);
        setSyncError(message);
        setSyncStatus('error');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [connectionConfig, reloadNonce, loadFromRepo, clearInMemoryState]);

  const syncNow = useCallback(
    async (silent = false) => {
      const repo = repoRef.current;
      if (!repo || !isSyncableRepository(repo)) return;
      if (syncInFlightRef.current || pendingWritesRef.current > 0) return;

      syncInFlightRef.current = true;
      setSyncStatus('syncing');
      try {
        await repo.syncNow();
        await loadFromRepo(repo);
        setSyncError(null);
        setSyncStatus('idle');
        if (!silent) {
          notify('Datos sincronizados con el despacho.', 'info');
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Error al sincronizar datos.';
        setSyncError(message);
        setSyncStatus('error');
        if (!silent) {
          notify(message, 'error');
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [loadFromRepo, notify],
  );

  // Sincronización silenciosa automática en modo GitHub
  useEffect(() => {
    if (!connectionConfig || connectionConfig.mode !== 'github') return;
    if (error) return;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncNow(true);
      }
    }, AUTO_SYNC_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void syncNow(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [connectionConfig, error, syncNow]);

  const connectGitHub = useCallback(
    async (config: GitHubConnectionConfig) => {
      const repo = new GitHubDataRepository(config);
      await repo.testAndLoad();
      await repo.seedIfEmpty();
      saveConnectionConfig(config);
      repoRef.current = repo;
      setReloadNonce(0);
      setError(null);
      setSyncError(null);
      setSyncStatus('idle');
      setConnectionConfig(config);
      setShowConnectScreen(false);
      await loadFromRepo(repo);
      notify(
        repo.isEncrypted()
          ? 'Conectado al despacho compartido (cifrado AES-256 activo).'
          : 'Conectado al despacho compartido.',
      );
    },
    [loadFromRepo, notify],
  );

  const useLocalMode = useCallback(async () => {
    const config: ConnectionConfig = { mode: 'local' };
    const repo = createDataRepository(config);
    await repo.seedIfEmpty();
    saveConnectionConfig(config);
    repoRef.current = repo;
    setReloadNonce(0);
    setError(null);
    setSyncError(null);
    setSyncStatus('idle');
    setConnectionConfig(config);
    setShowConnectScreen(false);
    await loadFromRepo(repo);
    notify('Modo local activado en este navegador.', 'info');
  }, [loadFromRepo, notify]);

  const disconnect = useCallback(() => {
    clearConnectionConfig();
    repoRef.current = null;
    setReloadNonce(0);
    setShowConnectScreen(false);
    clearInMemoryState();
    setConnectionConfig(null);
    notify('Sesión desconectada de este navegador.', 'info');
  }, [clearInMemoryState, notify]);

  const retryInitialLoad = useCallback(() => {
    repoRef.current = null;
    setReloadNonce((n) => n + 1);
  }, []);

  const openConnectScreen = useCallback(() => {
    setShowConnectScreen(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);
  const closeConnectScreen = useCallback(() => {
    setShowConnectScreen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const runWrite = useCallback(
    async <T,>(operation: (repo: IDataRepository) => Promise<T>): Promise<T> => {
      const repo = repoRef.current;
      if (!repo) {
        throw new Error('No hay una fuente de datos conectada.');
      }
      const syncable = isSyncableRepository(repo);
      pendingWritesRef.current += 1;
      if (syncable) setSyncStatus('saving');

      try {
        const result = await operation(repo);
        if (syncable) {
          setLastSyncedAt(repo.getLastSyncedAt());
          setIsEncrypted(repo.isEncrypted());
          setSyncError(null);
          setSyncStatus('idle');
        }
        return result;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'No se pudieron guardar los cambios.';
        if (syncable) {
          setSyncError(message);
          setSyncStatus('error');
        }
        notify(message, 'error');
        throw err;
      } finally {
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
      }
    },
    [notify],
  );

  const createClient = useCallback(
    async (input: CreateClientInput) => {
      const created = await runWrite((repo) => repo.clients.create(input));
      setClients((prev) => [created, ...prev]);
      notify('Cliente registrado correctamente.');
      return created;
    },
    [runWrite, notify],
  );

  const updateClient = useCallback(
    async (id: string, input: UpdateClientInput) => {
      const updated = await runWrite((repo) => repo.clients.update(id, input));
      setClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      notify('Datos del cliente actualizados.');
      return updated;
    },
    [runWrite, notify],
  );

  const deleteClient = useCallback(
    async (id: string) => {
      await runWrite((repo) => repo.clients.delete(id));
      setClients((prev) => prev.filter((c) => c.id !== id));
      setObligations((prev) => prev.filter((o) => o.clientId !== id));
      setCredentials((prev) => prev.filter((cr) => cr.clientId !== id));
      setFees((prev) => prev.filter((f) => f.clientId !== id));
      notify('Cliente y su expediente eliminados.', 'info');
    },
    [runWrite, notify],
  );

  const createObligation = useCallback(
    async (input: CreateObligationInput) => {
      const created = await runWrite((repo) => repo.obligations.create(input));
      setObligations((prev) => [...prev, created]);
      notify('Obligación fiscal agregada.');
      return created;
    },
    [runWrite, notify],
  );

  const updateObligation = useCallback(
    async (id: string, input: UpdateObligationInput) => {
      const updated = await runWrite((repo) => repo.obligations.update(id, input));
      setObligations((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify('Obligación actualizada.');
      return updated;
    },
    [runWrite, notify],
  );

  const deleteObligation = useCallback(
    async (id: string) => {
      await runWrite((repo) => repo.obligations.delete(id));
      setObligations((prev) => prev.filter((o) => o.id !== id));
      notify('Obligación eliminada.', 'info');
    },
    [runWrite, notify],
  );

  const createCredential = useCallback(
    async (input: CreateCredentialInput) => {
      const created = await runWrite((repo) => repo.credentials.create(input));
      setCredentials((prev) => [...prev, created]);
      notify('Acceso guardado en la bóveda.');
      return created;
    },
    [runWrite, notify],
  );

  const updateCredential = useCallback(
    async (id: string, input: UpdateCredentialInput) => {
      const updated = await runWrite((repo) => repo.credentials.update(id, input));
      setCredentials((prev) => prev.map((cr) => (cr.id === id ? updated : cr)));
      notify('Acceso actualizado.');
      return updated;
    },
    [runWrite, notify],
  );

  const deleteCredential = useCallback(
    async (id: string) => {
      await runWrite((repo) => repo.credentials.delete(id));
      setCredentials((prev) => prev.filter((cr) => cr.id !== id));
      notify('Acceso eliminado de la bóveda.', 'info');
    },
    [runWrite, notify],
  );

  const createFee = useCallback(
    async (input: CreateFeeInput) => {
      const created = await runWrite((repo) => repo.fees.create(input));
      setFees((prev) => [created, ...prev]);
      notify('Honorario registrado.');
      return created;
    },
    [runWrite, notify],
  );

  const updateFee = useCallback(
    async (id: string, input: UpdateFeeInput) => {
      const updated = await runWrite((repo) => repo.fees.update(id, input));
      setFees((prev) => prev.map((f) => (f.id === id ? updated : f)));
      notify('Honorario actualizado.');
      return updated;
    },
    [runWrite, notify],
  );

  const deleteFee = useCallback(
    async (id: string) => {
      await runWrite((repo) => repo.fees.delete(id));
      setFees((prev) => prev.filter((f) => f.id !== id));
      notify('Registro de honorario eliminado.', 'info');
    },
    [runWrite, notify],
  );

  const exportBackup = useCallback(async () => {
    const repo = repoRef.current;
    if (!repo) return;
    try {
      const payload = await repo.exportBackup();
      downloadBackupJson(payload);
      notify(
        `Respaldo exportado (${payload.data.clients.length} cliente${payload.data.clients.length === 1 ? '' : 's'}).`,
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'No se pudo exportar el respaldo.',
        'error',
      );
    }
  }, [notify]);

  const importBackup = useCallback(
    async (payload: BackupPayload) => {
      await runWrite(async (repo) => {
        await repo.importBackup(payload);
        await loadFromRepo(repo);
      });
      notify(
        `Respaldo restaurado: ${payload.data.clients.length} cliente${payload.data.clients.length === 1 ? '' : 's'}, ${payload.data.obligations.length} obligaciones.`,
      );
    },
    [runWrite, loadFromRepo, notify],
  );

  const value = useMemo<CrmContextValue>(
    () => ({
      connectionConfig,
      showConnectScreen,
      openConnectScreen,
      closeConnectScreen,
      connectGitHub,
      useLocalMode,
      disconnect,
      retryInitialLoad,
      syncStatus,
      lastSyncedAt,
      syncError,
      isEncrypted,
      syncNow,
      loading,
      error,
      clients,
      obligations,
      credentials,
      fees,
      toasts,
      notify,
      dismissToast,
      createClient,
      updateClient,
      deleteClient,
      createObligation,
      updateObligation,
      deleteObligation,
      createCredential,
      updateCredential,
      deleteCredential,
      createFee,
      updateFee,
      deleteFee,
      exportBackup,
      importBackup,
    }),
    [
      connectionConfig,
      showConnectScreen,
      openConnectScreen,
      closeConnectScreen,
      connectGitHub,
      useLocalMode,
      disconnect,
      retryInitialLoad,
      syncStatus,
      lastSyncedAt,
      syncError,
      isEncrypted,
      syncNow,
      loading,
      error,
      clients,
      obligations,
      credentials,
      fees,
      toasts,
      notify,
      dismissToast,
      createClient,
      updateClient,
      deleteClient,
      createObligation,
      updateObligation,
      deleteObligation,
      createCredential,
      updateCredential,
      deleteCredential,
      createFee,
      updateFee,
      deleteFee,
      exportBackup,
      importBackup,
    ],
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm debe usarse dentro de un CrmProvider.');
  }
  return ctx;
}
