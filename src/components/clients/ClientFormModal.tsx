import { useEffect, useState, type FormEvent } from 'react';
import {
  CLIENT_STATUS_LABELS,
  TAXPAYER_TYPE_LABELS,
  type Client,
  type ClientStatus,
  type CreateClientInput,
  type TaxpayerType,
} from '../../types/domain';
import { Modal } from '../common/Modal';

interface ClientFormModalProps {
  open: boolean;
  editingClient: Client | null;
  onClose: () => void;
  onSubmit: (data: CreateClientInput) => Promise<void>;
}

const INITIAL_FORM = {
  name: '',
  taxId: '',
  taxpayerType: 'ORDINARIO' as TaxpayerType,
  status: 'ACTIVO' as ClientStatus,
  phone: '',
  email: '',
  monthlyFee: '',
  notes: '',
};

export function ClientFormModal({
  open,
  editingClient,
  onClose,
  onSubmit,
}: ClientFormModalProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingClient) {
      setForm({
        name: editingClient.name,
        taxId: editingClient.taxId,
        taxpayerType: editingClient.taxpayerType,
        status: editingClient.status,
        phone: editingClient.phone,
        email: editingClient.email,
        monthlyFee: String(editingClient.monthlyFee),
        notes: editingClient.notes,
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setError(null);
  }, [open, editingClient]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const taxId = form.taxId.trim().toUpperCase();
    const monthlyFee = Number(form.monthlyFee || 0);

    if (!name) {
      setError('La razón social o nombre del cliente es obligatorio.');
      return;
    }
    if (!taxId) {
      setError('El RIF / ID fiscal es obligatorio.');
      return;
    }
    if (!Number.isFinite(monthlyFee) || monthlyFee < 0) {
      setError('Ingresa un honorario mensual válido.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name,
        taxId,
        taxpayerType: form.taxpayerType,
        status: form.status,
        phone: form.phone.trim(),
        email: form.email.trim(),
        monthlyFee,
        notes: form.notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el cliente.',
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={editingClient ? 'Editar cliente' : 'Nuevo cliente'}
      subtitle={
        editingClient
          ? 'Actualiza los datos fiscales, de contacto y honorarios del cliente.'
          : 'Registra un nuevo expediente en el directorio de tu despacho.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="client-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Razón Social / Nombre *
            </label>
            <input
              id="client-name"
              type="text"
              required
              placeholder="Ej: Inversiones Andina Soluciones, C.A."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="client-taxid"
              className="block text-xs font-semibold text-slate-700"
            >
              RIF / ID Fiscal *
            </label>
            <input
              id="client-taxid"
              type="text"
              required
              placeholder="Ej: J-40518293-7"
              value={form.taxId}
              onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))}
              className={`${inputClass} font-mono uppercase`}
            />
          </div>

          <div>
            <label
              htmlFor="client-taxpayer"
              className="block text-xs font-semibold text-slate-700"
            >
              Tipo de contribuyente
            </label>
            <select
              id="client-taxpayer"
              value={form.taxpayerType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  taxpayerType: e.target.value as TaxpayerType,
                }))
              }
              className={inputClass}
            >
              {(['ORDINARIO', 'ESPECIAL', 'FORMAL'] as TaxpayerType[]).map(
                (type) => (
                  <option key={type} value={type}>
                    {TAXPAYER_TYPE_LABELS[type]}
                  </option>
                ),
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="client-phone"
              className="block text-xs font-semibold text-slate-700"
            >
              Teléfono / WhatsApp
            </label>
            <input
              id="client-phone"
              type="tel"
              placeholder="+58 412-555-0100"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="client-email"
              className="block text-xs font-semibold text-slate-700"
            >
              Correo electrónico
            </label>
            <input
              id="client-email"
              type="email"
              placeholder="administracion@empresa.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="client-fee"
              className="block text-xs font-semibold text-slate-700"
            >
              Honorario mensual acordado (USD)
            </label>
            <input
              id="client-fee"
              type="number"
              min="0"
              step="0.01"
              placeholder="250.00"
              value={form.monthlyFee}
              onChange={(e) =>
                setForm((f) => ({ ...f, monthlyFee: e.target.value }))
              }
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label
              htmlFor="client-status"
              className="block text-xs font-semibold text-slate-700"
            >
              Estatus
            </label>
            <select
              id="client-status"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({ ...f, status: e.target.value as ClientStatus }))
              }
              className={inputClass}
            >
              {(['ACTIVO', 'EN_PAUSA', 'INACTIVO'] as ClientStatus[]).map((st) => (
                <option key={st} value={st}>
                  {CLIENT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="client-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Notas generales
            </label>
            <textarea
              id="client-notes"
              rows={3}
              placeholder="Contacto principal, cierre fiscal, acuerdos de entrega de recaudos..."
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            id="btn-save-client"
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#0F3D3E] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] disabled:opacity-60"
          >
            {saving
              ? 'Guardando...'
              : editingClient
                ? 'Guardar cambios'
                : 'Registrar cliente'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
