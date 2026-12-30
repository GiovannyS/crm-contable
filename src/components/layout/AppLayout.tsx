import {
  Briefcase,
  ChevronRight,
  Cloud,
  Download,
  HardDrive,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  RefreshCw,
  Settings2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useCrm } from '../../context/CrmContext';
import type { BackupPayload } from '../../types/domain';
import { validateBackupPayload } from '../../utils/backup';
import { formatPeriodEs, getCurrentPeriod } from '../../utils/dates';
import { getInitials } from '../../utils/format';
import { ConfirmModal } from '../common/ConfirmModal';
import { Modal } from '../common/Modal';
import { ToastContainer } from './ToastContainer';

export type ActiveSection = 'dashboard' | 'clients' | 'dossier';

interface AppLayoutProps {
  activeSection: ActiveSection;
  breadcrumb: string[];
  onNavigateDashboard: () => void;
  onNavigateClients: () => void;
  onNavigateClient: (clientId: string) => void;
  children: ReactNode;
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return 'Sin sincronizar';
  try {
    return new Date(iso).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Sincronizado';
  }
}

export function AppLayout({
  activeSection,
  breadcrumb,
  onNavigateDashboard,
  onNavigateClients,
  onNavigateClient,
  children,
}: AppLayoutProps) {
  const {
    clients,
    connectionConfig,
    syncStatus,
    lastSyncedAt,
    syncError,
    isEncrypted,
    syncNow,
    openConnectScreen,
    disconnect,
    exportBackup,
    importBackup,
    notify,
  } = useCrm();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [connectionModalOpen, setConnectionModalOpen] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeClients = clients.filter((c) => c.status === 'ACTIVO').slice(0, 6);
  const isGitHubMode = connectionConfig?.mode === 'github';

  const handleTriggerImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validated = validateBackupPayload(parsed);
      setPendingBackup(validated);
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'El archivo seleccionado no es un JSON válido.',
        'error',
      );
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup) return;
    setImporting(true);
    try {
      await importBackup(pendingBackup);
      setPendingBackup(null);
      onNavigateDashboard();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'No se pudo importar el respaldo.',
        'error',
      );
    } finally {
      setImporting(false);
    }
  };

  const handleNavClick = (fn: () => void) => {
    setSidebarOpen(false);
    fn();
  };

  const navItemClass = (isActive: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-[#0F3D3E] text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const syncLabel =
    syncStatus === 'saving'
      ? 'Guardando...'
      : syncStatus === 'syncing'
        ? 'Sincronizando...'
        : syncStatus === 'error'
          ? 'Error de sync'
          : `Sinc. ${formatSyncTime(lastSyncedAt)}`;

  const syncDotClass =
    syncStatus === 'error'
      ? 'bg-rose-500'
      : syncStatus === 'saving' || syncStatus === 'syncing'
        ? 'bg-amber-500 animate-pulse'
        : 'bg-emerald-500';

  return (
    <div className="min-h-screen flex bg-[#F5F7F8]">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleFileSelected}
      />

      {/* Backdrop móvil */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <button
            type="button"
            onClick={() => handleNavClick(onNavigateDashboard)}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F3D3E] text-white shadow-sm">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-extrabold tracking-tight text-slate-900 leading-none">
                ContaDesk
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-500 leading-none">
                Despacho Contable
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          <div className="space-y-1">
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Principal
            </p>
            <button
              id="nav-dashboard"
              type="button"
              onClick={() => handleNavClick(onNavigateDashboard)}
              className={navItemClass(activeSection === 'dashboard')}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span>Dashboard</span>
            </button>
            <button
              id="nav-clients"
              type="button"
              onClick={() => handleNavClick(onNavigateClients)}
              className={navItemClass(
                activeSection === 'clients' || activeSection === 'dossier',
              )}
            >
              <Users className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">Clientes</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  activeSection === 'clients' || activeSection === 'dossier'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {clients.length}
              </span>
            </button>
          </div>

          {activeClients.length > 0 ? (
            <div className="space-y-1">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Acceso rápido
              </p>
              {activeClients.map((client) => (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => handleNavClick(() => onNavigateClient(client.id))}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6F6] text-[11px] font-bold text-[#0F3D3E]">
                    {getInitials(client.name)}
                  </span>
                  <span className="truncate font-medium">{client.name}</span>
                </button>
              ))}
            </div>
          ) : null}
        </nav>

        <div className="border-t border-slate-100 p-4 space-y-2.5">
          <div className="rounded-xl bg-[#EFF6F6] p-3 border border-[#DCECEB]">
            <p className="text-xs font-semibold text-[#0F3D3E]">
              Periodo en curso
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {formatPeriodEs(getCurrentPeriod())}
            </p>
          </div>
        </div>
      </aside>

      {/* Columna principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              {breadcrumb.map((item, index) => {
                const isLast = index === breadcrumb.length - 1;
                return (
                  <div key={`${item}-${index}`} className="flex min-w-0 items-center gap-1.5">
                    {index > 0 ? (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                    ) : null}
                    <span
                      className={
                        isLast
                          ? 'truncate font-semibold text-slate-900'
                          : 'hidden truncate text-slate-500 sm:inline'
                      }
                    >
                      {item}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isGitHubMode ? (
              <>
                <span
                  title={syncError ?? `Sincronizado con ${connectionConfig.owner}/${connectionConfig.repo}`}
                  className={`hidden xl:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${
                    syncStatus === 'error'
                      ? 'bg-rose-50 text-rose-700 ring-rose-600/20'
                      : 'bg-slate-50 text-slate-700 ring-slate-200'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${syncDotClass}`} />
                  {syncLabel}
                  {isEncrypted ? <Lock className="h-3 w-3 text-[#0F3D3E]" /> : null}
                </span>

                <button
                  id="btn-sync-now"
                  type="button"
                  disabled={syncStatus === 'syncing' || syncStatus === 'saving'}
                  onClick={() => void syncNow(false)}
                  title="Sincronizar ahora"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-slate-500 ${
                      syncStatus === 'syncing' || syncStatus === 'saving'
                        ? 'animate-spin'
                        : ''
                    }`}
                  />
                  <span className="hidden md:inline">Sincronizar</span>
                </button>

                <button
                  id="btn-connection-info"
                  type="button"
                  onClick={() => setConnectionModalOpen(true)}
                  title="Conexión del despacho"
                  aria-label="Conexión del despacho"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                >
                  <Settings2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/15 whitespace-nowrap">
                  <HardDrive className="h-3 w-3" />
                  Solo local
                </span>
                <button
                  id="btn-open-connect"
                  type="button"
                  onClick={openConnectScreen}
                  title="Conectar nube"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F3D3E]/25 bg-[#EFF6F6] px-2.5 py-2 text-xs font-semibold text-[#0F3D3E] hover:bg-[#DCECEB] transition-colors whitespace-nowrap"
                >
                  <Cloud className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Conectar nube</span>
                </button>
              </>
            )}

            <button
              id="btn-import-backup"
              type="button"
              onClick={handleTriggerImport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap"
              title="Importar Respaldo (JSON)"
            >
              <Upload className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden 2xl:inline">Importar Respaldo (JSON)</span>
              <span className="hidden md:inline 2xl:hidden">Importar</span>
            </button>
            <button
              id="btn-export-backup"
              type="button"
              onClick={() => void exportBackup()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F3D3E] px-2.5 sm:px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors whitespace-nowrap"
              title="Exportar Respaldo (JSON)"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden 2xl:inline">Exportar Respaldo (JSON)</span>
              <span className="hidden md:inline 2xl:hidden">Exportar</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Modal info de conexión GitHub */}
      <Modal
        open={connectionModalOpen}
        title="Conexión del despacho"
        subtitle="Resumen de la sincronización con el repositorio privado."
        onClose={() => setConnectionModalOpen(false)}
        size="md"
      >
        {isGitHubMode ? (
          <div className="space-y-4">
            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-slate-500">Repositorio</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900">
                  {connectionConfig.owner}/{connectionConfig.repo}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-slate-500">Archivo</dt>
                <dd className="font-mono text-xs text-slate-800">
                  {connectionConfig.filePath} ({connectionConfig.branch})
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-slate-500">Operador</dt>
                <dd className="text-xs font-medium text-slate-800">
                  {connectionConfig.operatorName || 'Despacho'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-slate-500">Cifrado AES-256-GCM</dt>
                <dd className="text-xs font-semibold">
                  {isEncrypted ? (
                    <span className="text-emerald-700">Activo</span>
                  ) : (
                    <span className="text-slate-500">No activado</span>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="text-slate-500">Última sincronización</dt>
                <dd className="text-xs text-slate-700">
                  {formatSyncTime(lastSyncedAt)}
                </dd>
              </div>
            </dl>

            {syncError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {syncError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setConnectionModalOpen(false);
                  openConnectScreen();
                }}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Editar conexión
              </button>
              <button
                type="button"
                onClick={() => {
                  setConnectionModalOpen(false);
                  disconnect();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Desconectar este navegador
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmModal
        open={pendingBackup !== null}
        variant="primary"
        title="Restaurar respaldo JSON"
        confirmLabel="Reemplazar datos actuales"
        busy={importing}
        description={
          pendingBackup ? (
            <div className="space-y-2">
              <p>
                Estás a punto de importar un respaldo que reemplazará todos los
                datos {isGitHubMode ? 'compartidos del despacho' : 'guardados en este navegador'}:
              </p>
              <ul className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-700 space-y-1 tabular-nums">
                <li>• {pendingBackup.data.clients.length} clientes</li>
                <li>• {pendingBackup.data.obligations.length} obligaciones fiscales</li>
                <li>• {pendingBackup.data.credentials.length} accesos en bóveda</li>
                <li>• {pendingBackup.data.fees.length} registros de honorarios</li>
              </ul>
            </div>
          ) : null
        }
        onConfirm={() => void handleConfirmImport()}
        onCancel={() => setPendingBackup(null)}
      />

      <ToastContainer />
    </div>
  );
}
