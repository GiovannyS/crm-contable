import {
  CLIENT_STATUS_LABELS,
  FEE_STATUS_LABELS,
  OBLIGATION_STATUS_LABELS,
  TAXPAYER_TYPE_LABELS,
  type ClientStatus,
  type FeeStatus,
  type ObligationStatus,
  type TaxpayerType,
  type TrafficLightInfo,
} from '../../types/domain';

export function ClientStatusBadge({ status }: { status: ClientStatus }) {
  const styles: Record<ClientStatus, string> = {
    ACTIVO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    EN_PAUSA: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    INACTIVO: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  };
  const dots: Record<ClientStatus, string> = {
    ACTIVO: 'bg-emerald-500',
    EN_PAUSA: 'bg-amber-500',
    INACTIVO: 'bg-slate-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {CLIENT_STATUS_LABELS[status]}
    </span>
  );
}

export function TaxpayerBadge({ type }: { type: TaxpayerType }) {
  const styles: Record<TaxpayerType, string> = {
    ESPECIAL: 'bg-[#EFF6F6] text-[#0F3D3E] ring-[#0F3D3E]/20',
    ORDINARIO: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    FORMAL: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styles[type]}`}
    >
      {TAXPAYER_TYPE_LABELS[type]}
    </span>
  );
}

export function TrafficLightBadge({ info }: { info: TrafficLightInfo }) {
  const styles = {
    RED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    YELLOW: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    GREEN: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  }[info.color];

  const dot = {
    RED: 'bg-rose-600',
    YELLOW: 'bg-amber-500',
    GREEN: 'bg-emerald-600',
  }[info.color];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styles}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      {info.label}
    </span>
  );
}

export function ObligationStatusBadge({ status }: { status: ObligationStatus }) {
  const styles: Record<ObligationStatus, string> = {
    PENDIENTE: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    EN_PROCESO: 'bg-amber-50 text-amber-800 ring-amber-600/25',
    DECLARADO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styles[status]}`}
    >
      {OBLIGATION_STATUS_LABELS[status]}
    </span>
  );
}

export function FeeStatusBadge({ status }: { status: FeeStatus }) {
  const styles: Record<FeeStatus, string> = {
    PAGADO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    PENDIENTE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  };
  const dot: Record<FeeStatus, string> = {
    PAGADO: 'bg-emerald-500',
    PENDIENTE: 'bg-rose-500',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot[status]}`} />
      {FEE_STATUS_LABELS[status]}
    </span>
  );
}
