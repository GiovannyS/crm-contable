import { AlertCircle, LogOut, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConnectWorkspaceView } from './components/auth/ConnectWorkspaceView';
import { ClientFormModal } from './components/clients/ClientFormModal';
import { ClientListView } from './components/clients/ClientListView';
import { DashboardView } from './components/dashboard/DashboardView';
import {
  ClientDossierView,
  type DossierTab,
} from './components/dossier/ClientDossierView';
import { AppLayout, type ActiveSection } from './components/layout/AppLayout';
import { ToastContainer } from './components/layout/ToastContainer';
import { CrmProvider, useCrm } from './context/CrmContext';
import type { Client, ClientStatus, CreateClientInput } from './types/domain';

type RouteState =
  | { view: 'dashboard' }
  | { view: 'clients' }
  | { view: 'dossier'; clientId: string; tab: DossierTab };

function parseHashRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = cleaned.split('?');

  if (pathPart === '/clientes') {
    return { view: 'clients' };
  }

  const dossierMatch = pathPart.match(/^\/clientes\/([^/]+)$/);
  if (dossierMatch) {
    const params = new URLSearchParams(queryPart || '');
    const tabParam = params.get('tab');
    const tab: DossierTab =
      tabParam === 'boveda' || tabParam === 'honorarios'
        ? tabParam
        : 'obligaciones';
    return {
      view: 'dossier',
      clientId: decodeURIComponent(dossierMatch[1]),
      tab,
    };
  }

  return { view: 'dashboard' };
}

function buildHash(route: RouteState): string {
  if (route.view === 'dashboard') return '#/';
  if (route.view === 'clients') return '#/clientes';
  return `#/clientes/${encodeURIComponent(route.clientId)}?tab=${route.tab}`;
}

function ContaDeskShell() {
  const {
    connectionConfig,
    showConnectScreen,
    closeConnectScreen,
    connectGitHub,
    useLocalMode,
    disconnect,
    retryInitialLoad,
    loading,
    error,
    clients,
    createClient,
    updateClient,
  } = useCrm();
  const [route, setRoute] = useState<RouteState>(() =>
    parseHashRoute(window.location.hash),
  );
  const [clientListFilter, setClientListFilter] = useState<'ALL' | ClientStatus>(
    'ALL',
  );
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    const nextHash = buildHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(next);
  }, []);

  const handleOpenClients = useCallback(
    (statusFilter: 'ALL' | ClientStatus = 'ALL') => {
      setClientListFilter(statusFilter);
      navigate({ view: 'clients' });
    },
    [navigate],
  );

  const handleOpenClientDossier = useCallback(
    (clientId: string, tab: DossierTab = 'obligaciones') => {
      navigate({ view: 'dossier', clientId, tab });
    },
    [navigate],
  );

  const handleNewClient = useCallback(() => {
    setEditingClient(null);
    setClientModalOpen(true);
  }, []);

  const handleEditClient = useCallback((client: Client) => {
    setEditingClient(client);
    setClientModalOpen(true);
  }, []);

  const handleSaveClient = async (data: CreateClientInput) => {
    if (editingClient) {
      await updateClient(editingClient.id, data);
    } else {
      await createClient(data);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F8]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#0F3D3E]/20 border-t-[#0F3D3E]" />
          <p className="text-sm font-medium text-slate-600">
            Cargando datos del despacho...
          </p>
        </div>
      </div>
    );
  }

  if (!connectionConfig || showConnectScreen) {
    return (
      <>
        <ConnectWorkspaceView
          onConnectGitHub={connectGitHub}
          onUseLocalMode={useLocalMode}
          onCancel={connectionConfig ? closeConnectScreen : undefined}
          initialConfig={
            connectionConfig?.mode === 'github' ? connectionConfig : null
          }
        />
        <ToastContainer />
      </>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F8] p-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto h-9 w-9 text-rose-600" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            No se pudo conectar con los datos
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">{error}</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={retryInitialLoad}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#165254]"
            >
              <RefreshCw className="h-4 w-4" />
              Reintentar
            </button>
            <button
              type="button"
              onClick={disconnect}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Cambiar token / Desconectar
            </button>
          </div>
        </div>
        <ToastContainer />
      </div>
    );
  }

  const activeSection: ActiveSection = route.view;
  const activeClientName =
    route.view === 'dossier'
      ? clients.find((c) => c.id === route.clientId)?.name ?? 'Expediente'
      : '';

  const breadcrumb =
    route.view === 'dashboard'
      ? ['ContaDesk', 'Dashboard']
      : route.view === 'clients'
        ? ['ContaDesk', 'Directorio de Clientes']
        : ['ContaDesk', 'Clientes', activeClientName];

  return (
    <>
      <AppLayout
        activeSection={activeSection}
        breadcrumb={breadcrumb}
        onNavigateDashboard={() => navigate({ view: 'dashboard' })}
        onNavigateClients={() => handleOpenClients('ALL')}
        onNavigateClient={(id) => handleOpenClientDossier(id, 'obligaciones')}
      >
        {route.view === 'dashboard' ? (
          <DashboardView
            onOpenClients={handleOpenClients}
            onOpenClientDossier={handleOpenClientDossier}
            onNewClient={handleNewClient}
          />
        ) : route.view === 'clients' ? (
          <ClientListView
            key={clientListFilter}
            initialStatusFilter={clientListFilter}
            onOpenClient={(id) => handleOpenClientDossier(id, 'obligaciones')}
            onNewClient={handleNewClient}
            onEditClient={handleEditClient}
          />
        ) : (
          <ClientDossierView
            clientId={route.clientId}
            activeTab={route.tab}
            onChangeTab={(tab) =>
              navigate({ view: 'dossier', clientId: route.clientId, tab })
            }
            onBack={() => handleOpenClients('ALL')}
            onEditClient={handleEditClient}
          />
        )}
      </AppLayout>

      <ClientFormModal
        open={clientModalOpen}
        editingClient={editingClient}
        onClose={() => setClientModalOpen(false)}
        onSubmit={handleSaveClient}
      />
    </>
  );
}

export function App() {
  return (
    <CrmProvider>
      <ContaDeskShell />
    </CrmProvider>
  );
}
