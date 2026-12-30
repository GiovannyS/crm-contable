import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  DollarSign,
  Plus,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCrm } from '../../context/CrmContext';
import {
  OBLIGATION_STATUS_LABELS,
  type ClientStatus,
  type ObligationStatus,
} from '../../types/domain';
import {
  formatDateEs,
  formatPeriodEs,
  getCurrentPeriod,
  getTodayIso,
  getTrafficLight,
  isDateInCurrentMonth,
} from '../../utils/dates';
import { formatCurrency } from '../../utils/format';
import { EmptyState } from '../common/EmptyState';
import { TrafficLightBadge } from '../common/StatusBadge';

type DueFilter = 'OPEN' | 'OVERDUE' | 'ALL';

interface DashboardViewProps {
  onOpenClients: (statusFilter?: 'ALL' | ClientStatus) => void;
  onOpenClientDossier: (
    clientId: string,
    tab?: 'obligaciones' | 'boveda' | 'honorarios',
  ) => void;
  onNewClient: () => void;
}

export function DashboardView({
  onOpenClients,
  onOpenClientDossier,
  onNewClient,
}: DashboardViewProps) {
  const { clients, obligations, fees, updateObligation, updateFee } = useCrm();
  const [dueFilter, setDueFilter] = useState<DueFilter>('OPEN');

  const clientMap = useMemo(() => {
    return new Map(clients.map((c) => [c.id, c]));
  }, [clients]);

  const metrics = useMemo(() => {
    const activeClientsCount = clients.filter((c) => c.status === 'ACTIVO').length;
    const currentPeriod = getCurrentPeriod();
    const openObligations = obligations.filter((o) => o.status !== 'DECLARADO');
    const pendingThisMonthCount = openObligations.filter(
      (o) => o.period === currentPeriod || isDateInCurrentMonth(o.dueDate),
    ).length;
    const overdueCount = openObligations.filter(
      (o) => getTrafficLight(o.dueDate, o.status).color === 'RED',
    ).length;
    const dueSoonCount = openObligations.filter(
      (o) => getTrafficLight(o.dueDate, o.status).color === 'YELLOW',
    ).length;
    const pendingFees = fees.filter((f) => f.status === 'PENDIENTE');
    const pendingFeesTotal = pendingFees.reduce((sum, f) => sum + f.amount, 0);

    return {
      activeClientsCount,
      totalClientsCount: clients.length,
      pendingThisMonthCount,
      totalOpenObligations: openObligations.length,
      overdueCount,
      dueSoonCount,
      pendingFees,
      pendingFeesTotal,
    };
  }, [clients, obligations, fees]);

  const sortedObligations = useMemo(() => {
    const filtered = obligations.filter((o) => {
      if (dueFilter === 'OPEN') return o.status !== 'DECLARADO';
      if (dueFilter === 'OVERDUE') {
        return getTrafficLight(o.dueDate, o.status).color === 'RED';
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const aDone = a.status === 'DECLARADO' ? 1 : 0;
      const bDone = b.status === 'DECLARADO' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [obligations, dueFilter]);

  const handleQuickStatusChange = (id: string, status: ObligationStatus) => {
    void updateObligation(id, { status });
  };

  const handleQuickMarkPaid = (id: string) => {
    void updateFee(id, { status: 'PAGADO', paidDate: getTodayIso() });
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Resumen del Despacho
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Control operativo de vencimientos, clientes y honorarios para{' '}
            <span className="font-medium text-slate-700">
              {formatPeriodEs(getCurrentPeriod())}
            </span>
            .
          </p>
        </div>

        <button
          id="btn-dashboard-new-client"
          type="button"
          onClick={onNewClient}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo cliente
        </button>
      </div>

      {/* Tarjetas resumen */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onOpenClients('ACTIVO')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all hover:border-[#0F3D3E]/30 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Clientes activos
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF6F6] text-[#0F3D3E]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.activeClientsCount}
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
            <span>{metrics.totalClientsCount} en directorio total</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F3D3E]" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setDueFilter('OPEN')}
          className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all hover:border-amber-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Pendientes del mes
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <CalendarClock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.pendingThisMonthCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {metrics.dueSoonCount > 0
              ? `${metrics.dueSoonCount} próxima(s) en ≤ 3 días`
              : `${metrics.totalOpenObligations} abiertas en total`}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setDueFilter('OVERDUE')}
          className={`group rounded-2xl border p-5 text-left shadow-xs transition-all hover:shadow-md ${
            metrics.overdueCount > 0
              ? 'border-rose-200 bg-rose-50/40 hover:border-rose-300'
              : 'border-slate-200 bg-white hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Obligaciones vencidas
            </span>
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                metrics.overdueCount > 0
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {metrics.overdueCount > 0 ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
            </span>
          </div>
          <div
            className={`mt-3 text-3xl font-bold tabular-nums ${
              metrics.overdueCount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {metrics.overdueCount}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {metrics.overdueCount > 0
              ? 'Requieren atención inmediata'
              : 'Todo al día sin atrasos'}
          </div>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Honorarios por cobrar
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <DollarSign className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 text-3xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(metrics.pendingFeesTotal)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {metrics.pendingFees.length} cobro
            {metrics.pendingFees.length === 1 ? '' : 's'} pendiente
            {metrics.pendingFees.length === 1 ? '' : 's'}
          </div>
        </div>
      </section>

      {/* Contenido principal */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Lista rápida de próximos vencimientos */}
        <section className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Próximos vencimientos
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ordenados cronológicamente con semáforo de urgencia.
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start sm:self-auto">
              {(
                [
                  { id: 'OPEN', label: 'Abiertas' },
                  { id: 'OVERDUE', label: 'Vencidas' },
                  { id: 'ALL', label: 'Todas' },
                ] as { id: DueFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDueFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    dueFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {sortedObligations.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-emerald-600" />}
                title="No hay vencimientos en esta vista"
                description={
                  dueFilter === 'OVERDUE'
                    ? 'Excelente: no tienes obligaciones vencidas pendientes.'
                    : 'Agrega nuevas obligaciones desde el expediente de cualquier cliente.'
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {sortedObligations.map((obligation) => {
                const client = clientMap.get(obligation.clientId);
                const traffic = getTrafficLight(
                  obligation.dueDate,
                  obligation.status,
                );
                return (
                  <div
                    key={obligation.id}
                    className="flex flex-col gap-3 px-5 py-4 hover:bg-slate-50/70 transition-colors sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            traffic.color === 'RED'
                              ? 'bg-rose-600'
                              : traffic.color === 'YELLOW'
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                          }`}
                          aria-hidden="true"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onOpenClientDossier(obligation.clientId, 'obligaciones')
                          }
                          className="min-w-0 flex-1 text-sm font-semibold text-slate-900 hover:text-[#0F3D3E] hover:underline text-left leading-snug"
                        >
                          {obligation.title}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-4 text-xs text-slate-500">
                        {client ? (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenClientDossier(client.id, 'obligaciones')
                            }
                            className="font-medium text-slate-600 hover:text-[#0F3D3E]"
                          >
                            {client.name}
                          </button>
                        ) : null}
                        <span className="font-mono tabular-nums">
                          Vence: {formatDateEs(obligation.dueDate)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pl-4 sm:pl-0">
                      <TrafficLightBadge info={traffic} />
                      <select
                        aria-label={`Estado de ${obligation.title}`}
                        value={obligation.status}
                        onChange={(e) =>
                          handleQuickStatusChange(
                            obligation.id,
                            e.target.value as ObligationStatus,
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15"
                      >
                        {(
                          ['PENDIENTE', 'EN_PROCESO', 'DECLARADO'] as ObligationStatus[]
                        ).map((status) => (
                          <option key={status} value={status}>
                            {OBLIGATION_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Panel lateral de honorarios pendientes */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden flex flex-col">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">
              Cobranza pendiente
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Registra pagos recibidos en un solo clic.
            </p>
          </div>

          {metrics.pendingFees.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<DollarSign className="h-6 w-6 text-emerald-600" />}
                title="Sin cobros pendientes"
                description="Todos los honorarios registrados se encuentran marcados como pagados."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {metrics.pendingFees.map((fee) => {
                const client = clientMap.get(fee.clientId);
                return (
                  <div key={fee.id} className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenClientDossier(fee.clientId, 'honorarios')
                          }
                          className="truncate block w-full text-sm font-semibold text-slate-900 hover:text-[#0F3D3E] hover:underline text-left"
                          title={client ? client.name : 'Cliente'}
                        >
                          {client ? client.name : 'Cliente'}
                        </button>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {formatPeriodEs(fee.period)} · {fee.concept}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatCurrency(fee.amount)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenClientDossier(fee.clientId, 'honorarios')
                        }
                        className="text-xs font-medium text-slate-500 hover:text-[#0F3D3E]"
                      >
                        Ver expediente
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickMarkPaid(fee.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Marcar pagado
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">Total pendiente</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {formatCurrency(metrics.pendingFeesTotal)}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
