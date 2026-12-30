import {
  CheckCircle2,
  DollarSign,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useCrm } from '../../context/CrmContext';
import type { Client, FeeRecord, FeeStatus } from '../../types/domain';
import {
  formatDateEs,
  formatPeriodEs,
  getCurrentPeriod,
  getTodayIso,
} from '../../utils/dates';
import { formatCurrency } from '../../utils/format';
import { ConfirmModal } from '../common/ConfirmModal';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';
import { FeeStatusBadge } from '../common/StatusBadge';

interface FeesTabProps {
  client: Client;
}

export function FeesTab({ client }: FeesTabProps) {
  const { fees, createFee, updateFee, deleteFee } = useCrm();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FeeRecord | null>(null);
  const [toDelete, setToDelete] = useState<FeeRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [period, setPeriod] = useState(getCurrentPeriod());
  const [concept, setConcept] = useState('Iguala mensual contable');
  const [amount, setAmount] = useState(String(client.monthlyFee));
  const [status, setStatus] = useState<FeeStatus>('PENDIENTE');
  const [paidDate, setPaidDate] = useState('');
  const [notes, setNotes] = useState('');

  const clientFees = useMemo(() => {
    return fees
      .filter((f) => f.clientId === client.id)
      .sort((a, b) => b.period.localeCompare(a.period));
  }, [fees, client.id]);

  const totals = useMemo(() => {
    const paid = clientFees
      .filter((f) => f.status === 'PAGADO')
      .reduce((acc, f) => acc + f.amount, 0);
    const pending = clientFees
      .filter((f) => f.status === 'PENDIENTE')
      .reduce((acc, f) => acc + f.amount, 0);
    return { paid, pending };
  }, [clientFees]);

  const openCreate = () => {
    setEditing(null);
    setPeriod(getCurrentPeriod());
    setConcept('Iguala mensual contable');
    setAmount(String(client.monthlyFee || ''));
    setStatus('PENDIENTE');
    setPaidDate('');
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: FeeRecord) => {
    setEditing(item);
    setPeriod(item.period);
    setConcept(item.concept);
    setAmount(String(item.amount));
    setStatus(item.status);
    setPaidDate(item.paidDate ?? '');
    setNotes(item.notes);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!period) {
      setFormError('Selecciona el mes y año correspondiente.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < 0) {
      setFormError('Ingresa un monto válido.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        clientId: client.id,
        period,
        concept: concept.trim() || 'Iguala mensual contable',
        amount: numericAmount,
        status,
        paidDate:
          status === 'PAGADO' ? paidDate || getTodayIso() : null,
        notes: notes.trim(),
      };
      if (editing) {
        await updateFee(editing.id, payload);
      } else {
        await createFee(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el honorario.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePaid = (fee: FeeRecord) => {
    if (fee.status === 'PAGADO') {
      void updateFee(fee.id, { status: 'PENDIENTE', paidDate: null });
    } else {
      void updateFee(fee.id, { status: 'PAGADO', paidDate: getTodayIso() });
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Cobrado
            </p>
            <p className="font-mono text-lg font-bold text-emerald-900 tabular-nums">
              {formatCurrency(totals.paid)}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
              Pendiente
            </p>
            <p className="font-mono text-lg font-bold text-rose-900 tabular-nums">
              {formatCurrency(totals.pending)}
            </p>
          </div>
        </div>

        <button
          id="btn-add-fee"
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Registrar honorario
        </button>
      </div>

      {clientFees.length === 0 ? (
        <EmptyState
          icon={<DollarSign className="h-6 w-6" />}
          title="Sin registros de honorarios"
          description="Lleva el control mensual de igualas y pagos recibidos de este cliente."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#165254]"
            >
              <Plus className="h-4 w-4" />
              Registrar primer honorario
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Mes / Año</th>
                  <th className="px-4 py-3.5">Concepto</th>
                  <th className="px-4 py-3.5 text-right">Monto</th>
                  <th className="px-4 py-3.5">Estado</th>
                  <th className="px-4 py-3.5">Fecha de pago</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {clientFees.map((fee) => (
                  <tr key={fee.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-4 font-semibold text-slate-900 whitespace-nowrap">
                      {formatPeriodEs(fee.period)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="text-slate-800">{fee.concept}</div>
                      {fee.notes ? (
                        <div className="text-xs text-slate-500 mt-0.5">
                          {fee.notes}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(fee.amount)}
                    </td>
                    <td className="px-4 py-4">
                      <FeeStatusBadge status={fee.status} />
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateEs(fee.paidDate)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePaid(fee)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                            fee.status === 'PAGADO'
                              ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {fee.status === 'PAGADO' ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reabrir
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Marcar pagado
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(fee)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                          aria-label={`Editar honorario ${formatPeriodEs(fee.period)}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setToDelete(fee)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Eliminar honorario ${formatPeriodEs(fee.period)}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar registro de honorario' : 'Registrar honorario'}
        subtitle={`Cliente: ${client.name}`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fee-period"
                className="block text-xs font-semibold text-slate-700"
              >
                Mes / Año *
              </label>
              <input
                id="fee-period"
                type="month"
                required
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="fee-amount"
                className="block text-xs font-semibold text-slate-700"
              >
                Monto (USD) *
              </label>
              <input
                id="fee-amount"
                type="number"
                required
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fee-concept"
              className="block text-xs font-semibold text-slate-700"
            >
              Concepto
            </label>
            <input
              id="fee-concept"
              type="text"
              placeholder="Ej: Iguala mensual contable o Certificación de ingresos"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="fee-status"
                className="block text-xs font-semibold text-slate-700"
              >
                Estado
              </label>
              <select
                id="fee-status"
                value={status}
                onChange={(e) => {
                  const next = e.target.value as FeeStatus;
                  setStatus(next);
                  if (next === 'PAGADO' && !paidDate) {
                    setPaidDate(getTodayIso());
                  }
                }}
                className={inputClass}
              >
                <option value="PENDIENTE">Pendiente</option>
                <option value="PAGADO">Pagado</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="fee-paid-date"
                className="block text-xs font-semibold text-slate-700"
              >
                Fecha de pago
              </label>
              <input
                id="fee-paid-date"
                type="date"
                disabled={status !== 'PAGADO'}
                value={status === 'PAGADO' ? paidDate : ''}
                onChange={(e) => setPaidDate(e.target.value)}
                className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="fee-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Notas / Método de pago
            </label>
            <textarea
              id="fee-notes"
              rows={2}
              placeholder="Referencia bancaria, recibo emitido, método de pago..."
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
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Registrar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        title="Eliminar registro de honorario"
        confirmLabel="Eliminar"
        description={
          toDelete ? (
            <p>
              ¿Deseas eliminar el honorario de{' '}
              <strong className="text-slate-900">
                {formatPeriodEs(toDelete.period)}
              </strong>{' '}
              por {formatCurrency(toDelete.amount)}?
            </p>
          ) : null
        }
        onConfirm={() => {
          if (toDelete) void deleteFee(toDelete.id);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
