import {
  ArrowLeft,
  CalendarCheck2,
  Copy,
  DollarSign,
  KeyRound,
  Mail,
  MessageCircle,
  Pencil,
} from 'lucide-react';
import { useMemo } from 'react';
import { useCrm } from '../../context/CrmContext';
import type { Client } from '../../types/domain';
import {
  buildWhatsAppUrl,
  copyToClipboard,
  formatCurrency,
  getInitials,
} from '../../utils/format';
import { EmptyState } from '../common/EmptyState';
import { ClientStatusBadge, TaxpayerBadge } from '../common/StatusBadge';
import { FeesTab } from './FeesTab';
import { ObligationsTab } from './ObligationsTab';
import { VaultTab } from './VaultTab';

export type DossierTab = 'obligaciones' | 'boveda' | 'honorarios';

interface ClientDossierViewProps {
  clientId: string;
  activeTab: DossierTab;
  onChangeTab: (tab: DossierTab) => void;
  onBack: () => void;
  onEditClient: (client: Client) => void;
}

export function ClientDossierView({
  clientId,
  activeTab,
  onChangeTab,
  onBack,
  onEditClient,
}: ClientDossierViewProps) {
  const { clients, obligations, credentials, fees, notify } = useCrm();

  const client = useMemo(
    () => clients.find((c) => c.id === clientId) ?? null,
    [clients, clientId],
  );

  const counts = useMemo(() => {
    return {
      openObligations: obligations.filter(
        (o) => o.clientId === clientId && o.status !== 'DECLARADO',
      ).length,
      credentials: credentials.filter((c) => c.clientId === clientId).length,
      pendingFees: fees.filter(
        (f) => f.clientId === clientId && f.status === 'PENDIENTE',
      ).length,
    };
  }, [obligations, credentials, fees, clientId]);

  if (!client) {
    return (
      <EmptyState
        icon={<CalendarCheck2 className="h-6 w-6" />}
        title="Cliente no encontrado"
        description="El expediente solicitado no existe o fue eliminado del directorio."
        action={
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al directorio
          </button>
        }
      />
    );
  }

  const waUrl = buildWhatsAppUrl(client.phone);

  const handleCopyTaxId = async () => {
    const ok = await copyToClipboard(client.taxId);
    if (ok) notify('RIF copiado al portapapeles.');
  };

  const tabs: {
    id: DossierTab;
    label: string;
    icon: typeof CalendarCheck2;
    badge?: number;
  }[] = [
    {
      id: 'obligaciones',
      label: 'Obligaciones Fiscales',
      icon: CalendarCheck2,
      badge: counts.openObligations,
    },
    {
      id: 'boveda',
      label: 'Bóveda de Accesos',
      icon: KeyRound,
      badge: counts.credentials,
    },
    {
      id: 'honorarios',
      label: 'Control de Honorarios',
      icon: DollarSign,
      badge: counts.pendingFees,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Cabecera del expediente */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="mt-1 rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 shrink-0"
              aria-label="Volver al directorio"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0F3D3E] text-sm font-bold text-white shadow-sm">
              {getInitials(client.name)}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight">
                  {client.name}
                </h1>
                <ClientStatusBadge status={client.status} />
                <TaxpayerBadge type={client.taxpayerType} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                <button
                  type="button"
                  onClick={() => void handleCopyTaxId()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-medium text-slate-800 hover:bg-slate-200/80 transition-colors"
                  title="Copiar RIF"
                >
                  <span>{client.taxId}</span>
                  <Copy className="h-3 w-3 text-slate-500" />
                </button>

                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  Iguala: {formatCurrency(client.monthlyFee)}/mes
                </span>

                {client.phone ? (
                  waUrl ? (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-emerald-700 font-medium hover:underline"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {client.phone}
                    </a>
                  ) : (
                    <span>{client.phone}</span>
                  )
                ) : null}

                {client.email ? (
                  <a
                    href={`mailto:${client.email}`}
                    className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[#0F3D3E] hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {client.email}
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEditClient(client)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shrink-0 self-start"
          >
            <Pencil className="h-4 w-4" />
            Editar cliente
          </button>
        </div>

        {client.notes ? (
          <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">Notas: </span>
            {client.notes}
          </div>
        ) : null}

        {/* Navegación por pestañas */}
        <div
          className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"
          role="tablist"
          aria-label="Secciones del expediente"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#0F3D3E] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600'
                    }`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido de la pestaña activa */}
      <div>
        {activeTab === 'obligaciones' ? (
          <ObligationsTab clientId={client.id} />
        ) : activeTab === 'boveda' ? (
          <VaultTab clientId={client.id} />
        ) : (
          <FeesTab client={client} />
        )}
      </div>
    </div>
  );
}
