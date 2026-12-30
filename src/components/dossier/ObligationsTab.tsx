import {
  CalendarCheck2,
  Check,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useCrm } from '../../context/CrmContext';
import {
  OBLIGATION_CATEGORY_LABELS,
  OBLIGATION_STATUS_LABELS,
  type Obligation,
  type ObligationCategory,
  type ObligationStatus,
} from '../../types/domain';
import {
  formatDateEs,
  formatPeriodEs,
  getCurrentPeriod,
  getTodayIso,
  getTrafficLight,
} from '../../utils/dates';
import { ConfirmModal } from '../common/ConfirmModal';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { TrafficLightBadge } from '../common/StatusBadge';

const QUICK_TEMPLATES: { title: string; category: ObligationCategory }[] = [
  { title: 'Declaración de IVA Mensual', category: 'FISCAL_NACIONAL' },
  { title: 'Retenciones de IVA (Quincenal)', category: 'FISCAL_NACIONAL' },
  { title: 'Anticipo / Retenciones ISLR', category: 'FISCAL_NACIONAL' },
  { title: 'Patente Industria y Comercio', category: 'MUNICIPAL' },
  { title: 'Aporte Patronal IVSS', category: 'PARAFISCAL' },
  { title: 'Aporte FAOV / BANAVIH', category: 'PARAFISCAL' },
];

interface ObligationsTabProps {
  clientId: string;
}

export function ObligationsTab({ clientId }: ObligationsTabProps) {
  const {
    obligations,
    createObligation,
    updateObligation,
    deleteObligation,
  } = useCrm();

  const [statusFilter, setStatusFilter] = useState<'ALL' | ObligationStatus>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Obligation | null>(null);
  const [toDelete, setToDelete] = useState<Obligation | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ObligationCategory>('FISCAL_NACIONAL');
  const [period, setPeriod] = useState(getCurrentPeriod());
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [status, setStatus] = useState<ObligationStatus>('PENDIENTE');
  const [notes, setNotes] = useState('');

  const clientObligations = useMemo(() => {
    return obligations
      .filter((o) => o.clientId === clientId)
      .filter((o) => (statusFilter === 'ALL' ? true : o.status === statusFilter))
      .sort((a, b) => {
        const aDone = a.status === 'DECLARADO' ? 1 : 0;
        const bDone = b.status === 'DECLARADO' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [obligations, clientId, statusFilter]);

  const totalForClient = useMemo(
    () => obligations.filter((o) => o.clientId === clientId),
    [obligations, clientId],
  );

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('FISCAL_NACIONAL');
    setPeriod(getCurrentPeriod());
    setDueDate(getTodayIso());
    setStatus('PENDIENTE');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: Obligation) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
    setPeriod(item.period);
    setDueDate(item.dueDate);
    setStatus(item.status);
    setNotes(item.notes);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Indica el nombre de la obligación fiscal.');
      return;
    }
    if (!dueDate) {
      setFormError('Selecciona una fecha de vencimiento.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        clientId,
        title: title.trim(),
        category,
        period: period || dueDate.slice(0, 7),
        dueDate,
        status,
        notes: notes.trim(),
      };
      if (editing) {
        await updateObligation(editing.id, payload);
      } else {
        await createObligation(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar la obligación.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleDone = (item: Obligation) => {
    const nextStatus: ObligationStatus =
      item.status === 'DECLARADO' ? 'PENDIENTE' : 'DECLARADO';
    void updateObligation(item.id, { status: nextStatus });
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Todas' },
              { id: 'PENDIENTE', label: 'Pendiente' },
              { id: 'EN_PROCESO', label: 'En proceso' },
              { id: 'DECLARADO', label: 'Declarado' },
            ] as { id: 'ALL' | ObligationStatus; label: string }[]
          ).map((f) => {
            const count =
              f.id === 'ALL'
                ? totalForClient.length
                : totalForClient.filter((o) => o.status === f.id).length;
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#0F3D3E] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          id="btn-add-obligation"
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nueva obligación
        </button>
      </div>

      {clientObligations.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck2 className="h-6 w-6" />}
          title="Sin obligaciones en esta vista"
          description="Agrega tareas mensuales o declaraciones personalizadas para llevar el control de vencimientos."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#165254]"
            >
              <Plus className="h-4 w-4" />
              Agregar obligación
            </button>
          }
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
          {clientObligations.map((item) => {
            const traffic = getTrafficLight(item.dueDate, item.status);
            const isDone = item.status === 'DECLARADO';
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 p-4 hover:bg-slate-50/60 transition-colors md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => handleQuickToggleDone(item)}
                    aria-label={
                      isDone
                        ? `Marcar ${item.title} como pendiente`
                        : `Marcar ${item.title} como declarada`
                    }
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isDone
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white hover:border-[#0F3D3E]'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : null}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {OBLIGATION_CATEGORY_LABELS[item.category]}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>Periodo: {formatPeriodEs(item.period)}</span>
                      <span className="font-mono tabular-nums">
                        Vence: {formatDateEs(item.dueDate)}
                      </span>
                    </div>

                    {item.notes ? (
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {item.notes}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pl-8 md:pl-0 shrink-0">
                  <TrafficLightBadge info={traffic} />

                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    {(
                      ['PENDIENTE', 'EN_PROCESO', 'DECLARADO'] as ObligationStatus[]
                    ).map((st) => {
                      const active = item.status === st;
                      const activeStyles = {
                        PENDIENTE: 'bg-white text-slate-800 shadow-xs',
                        EN_PROCESO: 'bg-amber-500 text-white shadow-xs',
                        DECLARADO: 'bg-emerald-600 text-white shadow-xs',
                      }[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => void updateObligation(item.id, { status: st })}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-all whitespace-nowrap ${
                            active
                              ? activeStyles
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          {OBLIGATION_STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                    aria-label={`Editar ${item.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setToDelete(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Eliminar ${item.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar obligación fiscal' : 'Nueva obligación fiscal'}
        subtitle="Define la tarea, el periodo y su fecha de vencimiento."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          {!editing ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Plantillas rápidas
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => {
                      setTitle(tpl.title);
                      setCategory(tpl.category);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#0F3D3E]/40 hover:bg-[#EFF6F6] hover:text-[#0F3D3E] transition-colors"
                  >
                    + {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <label
              htmlFor="obl-title"
              className="block text-xs font-semibold text-slate-700"
            >
              Obligación / Tarea *
            </label>
            <input
              id="obl-title"
              type="text"
              required
              placeholder="Ej: Declaración de IVA Mensual"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="obl-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Categoría
              </label>
              <select
                id="obl-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ObligationCategory)}
                className={inputClass}
              >
                {(Object.keys(OBLIGATION_CATEGORY_LABELS) as ObligationCategory[]).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {OBLIGATION_CATEGORY_LABELS[cat]}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="obl-status"
                className="block text-xs font-semibold text-slate-700"
              >
                Estado
              </label>
              <select
                id="obl-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ObligationStatus)}
                className={inputClass}
              >
                {(['PENDIENTE', 'EN_PROCESO', 'DECLARADO'] as ObligationStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>
                      {OBLIGATION_STATUS_LABELS[st]}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="obl-period"
                className="block text-xs font-semibold text-slate-700"
              >
                Periodo (Mes/Año)
              </label>
              <input
                id="obl-period"
                type="month"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="obl-due"
                className="block text-xs font-semibold text-slate-700"
              >
                Fecha de vencimiento *
              </label>
              <input
                id="obl-due"
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="obl-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Notas
            </label>
            <textarea
              id="obl-notes"
              rows={2}
              placeholder="Detalles de recaudos pendientes, número de planilla o comentarios..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#0F3D3E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#165254] disabled:opacity-60"
            >
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Agregar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        title="Eliminar obligación"
        confirmLabel="Eliminar"
        description={
          toDelete ? (
            <p>
              ¿Deseas eliminar la obligación{' '}
              <strong className="text-slate-900">{toDelete.title}</strong>?
            </p>
          ) : null
        }
        onConfirm={() => {
          if (toDelete) void deleteObligation(toDelete.id);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
