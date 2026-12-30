import {
  FolderOpen,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCrm } from '../../context/CrmContext';
import type { Client, ClientStatus } from '../../types/domain';
import { getTrafficLight } from '../../utils/dates';
import {
  buildWhatsAppUrl,
  formatCurrency,
  getInitials,
  normalizeSearchText,
  normalizeTaxId,
} from '../../utils/format';
import { ConfirmModal } from '../common/ConfirmModal';
import { EmptyState } from '../common/EmptyState';
import { ClientStatusBadge, TaxpayerBadge } from '../common/StatusBadge';

interface ClientListViewProps {
  initialStatusFilter?: 'ALL' | ClientStatus;
  onOpenClient: (clientId: string) => void;
  onNewClient: () => void;
  onEditClient: (client: Client) => void;
}

export function ClientListView({
  initialStatusFilter = 'ALL',
  onOpenClient,
  onNewClient,
  onEditClient,
}: ClientListViewProps) {
  const { clients, obligations, deleteClient } = useCrm();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ClientStatus>(
    initialStatusFilter,
  );
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  const clientObligationStats = useMemo(() => {
    const map = new Map<string, { open: number; overdue: number }>();
    for (const o of obligations) {
      if (o.status === 'DECLARADO') continue;
      const prev = map.get(o.clientId) ?? { open: 0, overdue: 0 };
      prev.open += 1;
      if (getTrafficLight(o.dueDate, o.status).color === 'RED') {
        prev.overdue += 1;
      }
      map.set(o.clientId, prev);
    }
    return map;
  }, [obligations]);

  const countsByStatus = useMemo(() => {
    return {
      ALL: clients.length,
      ACTIVO: clients.filter((c) => c.status === 'ACTIVO').length,
      EN_PAUSA: clients.filter((c) => c.status === 'EN_PAUSA').length,
      INACTIVO: clients.filter((c) => c.status === 'INACTIVO').length,
    };
  }, [clients]);

  const filteredClients = useMemo(() => {
    const qText = normalizeSearchText(search);
    const qTax = normalizeTaxId(search);
    return clients.filter((client) => {
      if (statusFilter !== 'ALL' && client.status !== statusFilter) return false;
      if (!qText && !qTax) return true;
      const matchName = normalizeSearchText(client.name).includes(qText);
      const matchTax = qTax.length > 0 && normalizeTaxId(client.taxId).includes(qTax);
      return matchName || matchTax;
    });
  }, [clients, search, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!clientToDelete) return;
    setDeleting(true);
    try {
      await deleteClient(clientToDelete.id);
      setClientToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Directorio de Clientes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gestiona la cartera del despacho y accede al expediente fiscal de cada empresa.
          </p>
        </div>

        <button
          id="btn-new-client"
          type="button"
          onClick={onNewClient}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo cliente
        </button>
      </div>

      {/* Buscador y filtros */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="input-search-clients"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por razón social o RIF..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D3E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Todos' },
              { id: 'ACTIVO', label: 'Activo' },
              { id: 'EN_PAUSA', label: 'En pausa' },
              { id: 'INACTIVO', label: 'Inactivo' },
            ] as { id: 'ALL' | ClientStatus; label: string }[]
          ).map((item) => {
            const active = statusFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#0F3D3E] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {countsByStatus[item.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Resultados */}
      {filteredClients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No se encontraron clientes"
          description={
            search || statusFilter !== 'ALL'
              ? 'Ajusta los filtros o el texto de búsqueda para ver otros resultados.'
              : 'Agrega tu primer cliente para comenzar a llevar sus obligaciones, claves y honorarios.'
          }
          action={
            search || statusFilter !== 'ALL' ? (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Limpiar filtros
              </button>
            ) : (
              <button
                type="button"
                onClick={onNewClient}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#165254]"
              >
                <Plus className="h-4 w-4" />
                Agregar cliente
              </button>
            )
          }
        />
      ) : (
        <>
          {/* Tabla desktop */}
          <div className="hidden md:block rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-3.5 py-3">Cliente</th>
                    <th className="px-2.5 py-3">RIF</th>
                    <th className="px-2.5 py-3">Contacto</th>
                    <th className="px-2.5 py-3 text-right">Honorario</th>
                    <th className="px-2.5 py-3">Fiscal</th>
                    <th className="px-2.5 py-3">Estatus</th>
                    <th className="px-3.5 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredClients.map((client) => {
                    const stats = clientObligationStats.get(client.id) ?? {
                      open: 0,
                      overdue: 0,
                    };
                    const waUrl = buildWhatsAppUrl(client.phone);
                    return (
                      <tr
                        key={client.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-3.5 py-3.5 max-w-[210px]">
                          <button
                            type="button"
                            onClick={() => onOpenClient(client.id)}
                            className="flex items-center gap-2.5 text-left group min-w-0 w-full"
                          >
                            <span className="hidden 2xl:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6F6] text-[11px] font-bold text-[#0F3D3E]">
                              {getInitials(client.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div
                                className="truncate text-[13px] font-semibold text-slate-900 group-hover:text-[#0F3D3E] group-hover:underline"
                                title={client.name}
                              >
                                {client.name}
                              </div>
                              <div className="mt-0.5">
                                <TaxpayerBadge type={client.taxpayerType} />
                              </div>
                            </div>
                          </button>
                        </td>
                        <td className="px-2.5 py-3.5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                          {client.taxId}
                        </td>
                        <td className="px-2.5 py-3.5 max-w-[155px]">
                          <div className="flex flex-col gap-0.5 text-xs">
                            {client.phone ? (
                              waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-emerald-700 hover:underline w-fit whitespace-nowrap"
                                >
                                  <MessageCircle className="h-3 w-3 shrink-0" />
                                  {client.phone}
                                </a>
                              ) : (
                                <span className="text-slate-600 whitespace-nowrap">{client.phone}</span>
                              )
                            ) : null}
                            {client.email ? (
                              <a
                                href={`mailto:${client.email}`}
                                title={client.email}
                                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 truncate"
                              >
                                <Mail className="h-3 w-3 shrink-0" />
                                <span className="truncate">{client.email}</span>
                              </a>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-2.5 py-3.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(client.monthlyFee)}
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          {stats.overdue > 0 ? (
                            <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                              {stats.overdue} vencida{stats.overdue === 1 ? '' : 's'}
                            </span>
                          ) : stats.open > 0 ? (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/25">
                              {stats.open} abierta{stats.open === 1 ? '' : 's'}
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-emerald-700">
                              Al día
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 whitespace-nowrap">
                          <ClientStatusBadge status={client.status} />
                        </td>
                        <td className="px-3.5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenClient(client.id)}
                              title="Abrir expediente"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EFF6F6] px-2.5 py-1.5 text-xs font-semibold text-[#0F3D3E] hover:bg-[#DCECEB] transition-colors"
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              <span className="hidden 2xl:inline">Expediente</span>
                              <span className="2xl:hidden">Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditClient(client)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              aria-label={`Editar ${client.name}`}
                              title="Editar cliente"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setClientToDelete(client)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Eliminar ${client.name}`}
                              title="Eliminar cliente"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tarjetas móvil */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredClients.map((client) => {
              const stats = clientObligationStats.get(client.id) ?? {
                open: 0,
                overdue: 0,
              };
              return (
                <div
                  key={client.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenClient(client.id)}
                      className="text-left"
                    >
                      <h3 className="text-sm font-bold text-slate-900">
                        {client.name}
                      </h3>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {client.taxId}
                      </p>
                    </button>
                    <ClientStatusBadge status={client.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <TaxpayerBadge type={client.taxpayerType} />
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {formatCurrency(client.monthlyFee)}/mes
                    </span>
                    {stats.overdue > 0 ? (
                      <span className="text-rose-700 font-medium">
                        • {stats.overdue} vencida{stats.overdue === 1 ? '' : 's'}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onEditClient(client)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setClientToDelete(client)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700"
                    >
                      Eliminar
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenClient(client.id)}
                      className="rounded-lg bg-[#0F3D3E] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Ver expediente
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ConfirmModal
        open={clientToDelete !== null}
        title="Eliminar cliente"
        confirmLabel="Sí, eliminar"
        busy={deleting}
        description={
          clientToDelete ? (
            <p>
              ¿Seguro que deseas eliminar a{' '}
              <strong className="text-slate-900">{clientToDelete.name}</strong>? Se
              eliminarán también todas sus obligaciones, accesos de bóveda e
              historial de honorarios.
            </p>
          ) : null
        }
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setClientToDelete(null)}
      />
    </div>
  );
}
