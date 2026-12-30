import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { useCrm } from '../../context/CrmContext';
import type { Credential } from '../../types/domain';
import { copyToClipboard } from '../../utils/format';
import { ConfirmModal } from '../common/ConfirmModal';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

const PORTAL_SUGGESTIONS = [
  'SENIAT (Portal Fiscal)',
  'IVSS (Tiuna)',
  'BANAVIH (FAOV en Línea)',
  'Alcaldía (Patente Municipal)',
  'INCES',
];

interface VaultTabProps {
  clientId: string;
}

export function VaultTab({ clientId }: VaultTabProps) {
  const {
    credentials,
    createCredential,
    updateCredential,
    deleteCredential,
    notify,
  } = useCrm();

  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Credential | null>(null);
  const [toDelete, setToDelete] = useState<Credential | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [portal, setPortal] = useState('');
  const [portalUrl, setPortalUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);

  const clientCredentials = useMemo(
    () => credentials.filter((c) => c.clientId === clientId),
    [credentials, clientId],
  );

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (text: string, message: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      notify(message);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } else {
      notify('No se pudo copiar automáticamente.', 'error');
    }
  };

  const openCreate = () => {
    setEditing(null);
    setPortal('');
    setPortalUrl('');
    setUsername('');
    setPassword('');
    setNotes('');
    setShowFormPassword(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: Credential) => {
    setEditing(item);
    setPortal(item.portal);
    setPortalUrl(item.portalUrl);
    setUsername(item.username);
    setPassword(item.password);
    setNotes(item.notes);
    setShowFormPassword(false);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!portal.trim()) {
      setFormError('Indica el nombre del portal.');
      return;
    }
    if (!username.trim()) {
      setFormError('Indica el usuario de acceso.');
      return;
    }
    if (!password) {
      setFormError('Indica la contraseña de acceso.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        clientId,
        portal: portal.trim(),
        portalUrl: portalUrl.trim(),
        username: username.trim(),
        password,
        notes: notes.trim(),
      };
      if (editing) {
        await updateCredential(editing.id, payload);
      } else {
        await createCredential(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo guardar el acceso.',
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-700">
            Credenciales de portales fiscales y municipales
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Las contraseñas permanecen ocultas por defecto; usa los controles para ver o copiar.
          </p>
        </div>

        <button
          id="btn-add-credential"
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Nuevo acceso
        </button>
      </div>

      {clientCredentials.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="h-6 w-6" />}
          title="Bóveda vacía"
          description="Guarda aquí los usuarios y claves de SENIAT, IVSS, Alcaldía u otros portales del cliente."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#165254]"
            >
              <Plus className="h-4 w-4" />
              Guardar primer acceso
            </button>
          }
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Portal</th>
                  <th className="px-4 py-3.5">Usuario</th>
                  <th className="px-4 py-3.5">Contraseña</th>
                  <th className="px-4 py-3.5">Notas</th>
                  <th className="px-5 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {clientCredentials.map((cred) => {
                  const isRevealed = revealedIds.has(cred.id);
                  const userCopied = copiedKey === `u-${cred.id}`;
                  const passCopied = copiedKey === `p-${cred.id}`;
                  return (
                    <tr key={cred.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4 align-top">
                        <div className="font-semibold text-slate-900">
                          {cred.portal}
                        </div>
                        {cred.portalUrl ? (
                          <a
                            href={cred.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#0F3D3E] hover:underline"
                          >
                            Abrir portal
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                          <span className="font-mono text-xs text-slate-800 whitespace-nowrap">
                            {cred.username}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                cred.username,
                                'Usuario copiado al portapapeles.',
                                `u-${cred.id}`,
                              )
                            }
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-800"
                            title="Copiar usuario"
                            aria-label={`Copiar usuario de ${cred.portal}`}
                          >
                            {userCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5">
                          <span className="font-mono text-xs text-slate-800 whitespace-nowrap min-w-[110px]">
                            {isRevealed ? cred.password : '••••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleReveal(cred.id)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                            title={isRevealed ? 'Ocultar contraseña' : 'Ver contraseña'}
                            aria-label={
                              isRevealed
                                ? `Ocultar contraseña de ${cred.portal}`
                                : `Ver contraseña de ${cred.portal}`
                            }
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopy(
                                cred.password,
                                'Contraseña copiada al portapapeles.',
                                `p-${cred.id}`,
                              )
                            }
                            className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                            title="Copiar contraseña al portapapeles"
                            aria-label={`Copiar contraseña de ${cred.portal}`}
                          >
                            {passCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-top max-w-xs">
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {cred.notes || '—'}
                        </p>
                      </td>

                      <td className="px-5 py-4 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(cred)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                            aria-label={`Editar acceso ${cred.portal}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(cred)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Eliminar acceso ${cred.portal}`}
                          >
                            <Trash2 className="h-4 w-4" />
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
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar acceso' : 'Nuevo acceso en bóveda'}
        subtitle="Almacena usuario, contraseña y notas de acceso al portal."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          {!editing ? (
            <div className="flex flex-wrap gap-1.5">
              {PORTAL_SUGGESTIONS.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setPortal(name)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#EFF6F6] hover:text-[#0F3D3E]"
                >
                  {name}
                </button>
              ))}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="cred-portal"
              className="block text-xs font-semibold text-slate-700"
            >
              Portal *
            </label>
            <input
              id="cred-portal"
              type="text"
              required
              placeholder="Ej: SENIAT (Portal Fiscal)"
              value={portal}
              onChange={(e) => setPortal(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="cred-url"
              className="block text-xs font-semibold text-slate-700"
            >
              URL del portal (opcional)
            </label>
            <input
              id="cred-url"
              type="url"
              placeholder="https://declaraciones.seniat.gob.ve"
              value={portalUrl}
              onChange={(e) => setPortalUrl(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cred-user"
                className="block text-xs font-semibold text-slate-700"
              >
                Usuario *
              </label>
              <input
                id="cred-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label
                htmlFor="cred-pass"
                className="block text-xs font-semibold text-slate-700"
              >
                Contraseña *
              </label>
              <div className="relative mt-1">
                <input
                  id="cred-pass"
                  type={showFormPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-900 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowFormPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showFormPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="cred-notes"
              className="block text-xs font-semibold text-slate-700"
            >
              Notas / Preguntas de seguridad
            </label>
            <textarea
              id="cred-notes"
              rows={2}
              placeholder="Preguntas de seguridad, clave de correo asociado o recordatorios..."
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
              {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Guardar acceso'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={toDelete !== null}
        title="Eliminar acceso"
        confirmLabel="Eliminar"
        description={
          toDelete ? (
            <p>
              ¿Seguro que deseas eliminar las credenciales de{' '}
              <strong className="text-slate-900">{toDelete.portal}</strong>?
            </p>
          ) : null
        }
        onConfirm={() => {
          if (toDelete) void deleteCredential(toDelete.id);
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
