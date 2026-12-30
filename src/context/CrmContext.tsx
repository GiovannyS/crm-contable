import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { dataRepository } from '../services/repositories';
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

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface CrmContextValue {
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

const CrmContext = createContext<CrmContextValue | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = generateId();
      setToasts((prev) => [...prev, { id, type, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast],
  );

  const loadAll = useCallback(async () => {
    const [nextClients, nextObligations, nextCredentials, nextFees] = await Promise.all([
      dataRepository.clients.list(),
      dataRepository.obligations.list(),
      dataRepository.credentials.list(),
      dataRepository.fees.list(),
    ]);
    setClients(nextClients);
    setObligations(nextObligations);
    setCredentials(nextCredentials);
    setFees(nextFees);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await dataRepository.seedIfEmpty();
        if (!active) return;
        await loadAll();
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar los datos del despacho.',
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAll]);

  const createClient = useCallback(
    async (input: CreateClientInput) => {
      const created = await dataRepository.clients.create(input);
      setClients((prev) => [created, ...prev]);
      notify('Cliente registrado correctamente.');
      return created;
    },
    [notify],
  );

  const updateClient = useCallback(
    async (id: string, input: UpdateClientInput) => {
      const updated = await dataRepository.clients.update(id, input);
      setClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      notify('Datos del cliente actualizados.');
      return updated;
    },
    [notify],
  );

  const deleteClient = useCallback(
    async (id: string) => {
      await dataRepository.clients.delete(id);
      setClients((prev) => prev.filter((c) => c.id !== id));
      setObligations((prev) => prev.filter((o) => o.clientId !== id));
      setCredentials((prev) => prev.filter((cr) => cr.clientId !== id));
      setFees((prev) => prev.filter((f) => f.clientId !== id));
      notify('Cliente y su expediente eliminados.', 'info');
    },
    [notify],
  );

  const createObligation = useCallback(
    async (input: CreateObligationInput) => {
      const created = await dataRepository.obligations.create(input);
      setObligations((prev) => [...prev, created]);
      notify('Obligación fiscal agregada.');
      return created;
    },
    [notify],
  );

  const updateObligation = useCallback(
    async (id: string, input: UpdateObligationInput) => {
      const updated = await dataRepository.obligations.update(id, input);
      setObligations((prev) => prev.map((o) => (o.id === id ? updated : o)));
      notify('Obligación actualizada.');
      return updated;
    },
    [notify],
  );

  const deleteObligation = useCallback(
    async (id: string) => {
      await dataRepository.obligations.delete(id);
      setObligations((prev) => prev.filter((o) => o.id !== id));
      notify('Obligación eliminada.', 'info');
    },
    [notify],
  );

  const createCredential = useCallback(
    async (input: CreateCredentialInput) => {
      const created = await dataRepository.credentials.create(input);
      setCredentials((prev) => [...prev, created]);
      notify('Acceso guardado en la bóveda.');
      return created;
    },
    [notify],
  );

  const updateCredential = useCallback(
    async (id: string, input: UpdateCredentialInput) => {
      const updated = await dataRepository.credentials.update(id, input);
      setCredentials((prev) => prev.map((cr) => (cr.id === id ? updated : cr)));
      notify('Acceso actualizado.');
      return updated;
    },
    [notify],
  );

  const deleteCredential = useCallback(
    async (id: string) => {
      await dataRepository.credentials.delete(id);
      setCredentials((prev) => prev.filter((cr) => cr.id !== id));
      notify('Acceso eliminado de la bóveda.', 'info');
    },
    [notify],
  );

  const createFee = useCallback(
    async (input: CreateFeeInput) => {
      const created = await dataRepository.fees.create(input);
      setFees((prev) => [created, ...prev]);
      notify('Honorario registrado.');
      return created;
    },
    [notify],
  );

  const updateFee = useCallback(
    async (id: string, input: UpdateFeeInput) => {
      const updated = await dataRepository.fees.update(id, input);
      setFees((prev) => prev.map((f) => (f.id === id ? updated : f)));
      notify('Honorario actualizado.');
      return updated;
    },
    [notify],
  );

  const deleteFee = useCallback(
    async (id: string) => {
      await dataRepository.fees.delete(id);
      setFees((prev) => prev.filter((f) => f.id !== id));
      notify('Registro de honorario eliminado.', 'info');
    },
    [notify],
  );

  const exportBackup = useCallback(async () => {
    const payload = await dataRepository.exportBackup();
    downloadBackupJson(payload);
    notify(
      `Respaldo exportado (${payload.data.clients.length} cliente${payload.data.clients.length === 1 ? '' : 's'}).`,
    );
  }, [notify]);

  const importBackup = useCallback(
    async (payload: BackupPayload) => {
      await dataRepository.importBackup(payload);
      await loadAll();
      notify(
        `Respaldo restaurado: ${payload.data.clients.length} cliente${payload.data.clients.length === 1 ? '' : 's'}, ${payload.data.obligations.length} obligaciones.`,
      );
    },
    [loadAll, notify],
  );

  const value = useMemo<CrmContextValue>(
    () => ({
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
