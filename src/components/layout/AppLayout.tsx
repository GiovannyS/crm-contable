import {
  Briefcase,
  ChevronRight,
  Download,
  LayoutDashboard,
  Menu,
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

export function AppLayout({
  activeSection,
  breadcrumb,
  onNavigateDashboard,
  onNavigateClients,
  onNavigateClient,
  children,
}: AppLayoutProps) {
  const { clients, exportBackup, importBackup, notify } = useCrm();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeClients = clients.filter((c) => c.status === 'ACTIVO').slice(0, 6);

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

        <div className="border-t border-slate-100 p-4">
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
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

          <div className="flex shrink-0 items-center gap-2">
            <button
              id="btn-import-backup"
              type="button"
              onClick={handleTriggerImport}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              title="Importar Respaldo (JSON)"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              <span className="hidden md:inline">Importar Respaldo (JSON)</span>
              <span className="md:hidden">Importar</span>
            </button>
            <button
              id="btn-export-backup"
              type="button"
              onClick={() => void exportBackup()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F3D3E] px-3 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors"
              title="Exportar Respaldo (JSON)"
            >
              <Download className="h-4 w-4" />
              <span className="hidden md:inline">Exportar Respaldo (JSON)</span>
              <span className="md:hidden">Exportar</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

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
                datos guardados actualmente en este navegador:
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
