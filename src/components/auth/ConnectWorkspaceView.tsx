import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Cloud,
  Eye,
  EyeOff,
  HardDrive,
  HelpCircle,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  DEFAULT_GITHUB_TARGET,
  type GitHubConnectionConfig,
} from '../../services/storage/ConnectionConfig';

interface ConnectWorkspaceViewProps {
  onConnectGitHub: (config: GitHubConnectionConfig) => Promise<void>;
  onUseLocalMode: () => Promise<void>;
  onCancel?: () => void;
  initialConfig?: GitHubConnectionConfig | null;
}

export function ConnectWorkspaceView({
  onConnectGitHub,
  onUseLocalMode,
  onCancel,
  initialConfig,
}: ConnectWorkspaceViewProps) {
  const [operatorName, setOperatorName] = useState(
    initialConfig?.operatorName ?? '',
  );
  const [token, setToken] = useState(initialConfig?.token ?? '');
  const [passphrase, setPassphrase] = useState(initialConfig?.passphrase ?? '');
  const [owner, setOwner] = useState(
    initialConfig?.owner ?? DEFAULT_GITHUB_TARGET.owner,
  );
  const [repo, setRepo] = useState(
    initialConfig?.repo ?? DEFAULT_GITHUB_TARGET.repo,
  );
  const [branch, setBranch] = useState(
    initialConfig?.branch ?? DEFAULT_GITHUB_TARGET.branch,
  );
  const [filePath, setFilePath] = useState(
    initialConfig?.filePath ?? DEFAULT_GITHUB_TARGET.filePath,
  );

  const [showToken, setShowToken] = useState(false);
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localBusy, setLocalBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanToken = token.trim();
    const cleanOwner = owner.trim();
    const cleanRepo = repo.trim();
    const cleanBranch = branch.trim() || DEFAULT_GITHUB_TARGET.branch;
    const cleanPath = filePath.trim() || DEFAULT_GITHUB_TARGET.filePath;

    if (!cleanToken) {
      setError('Ingresa el token de acceso para conectar con el repositorio privado.');
      return;
    }
    if (!cleanOwner || !cleanRepo) {
      setError('Indica el propietario y el nombre del repositorio de datos.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onConnectGitHub({
        mode: 'github',
        owner: cleanOwner,
        repo: cleanRepo,
        branch: cleanBranch,
        filePath: cleanPath,
        token: cleanToken,
        passphrase: passphrase.length > 0 ? passphrase : undefined,
        operatorName: operatorName.trim() || undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el repositorio privado.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocal = async () => {
    setLocalBusy(true);
    setError(null);
    try {
      await onUseLocalMode();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo abrir el modo local.',
      );
    } finally {
      setLocalBusy(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15';

  return (
    <div className="min-h-screen bg-[#F5F7F8] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al panel
          </button>
        ) : null}

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F3D3E] text-white shadow-sm">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-slate-900 leading-tight">
                  Conectar Despacho Contable
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sincroniza clientes, obligaciones, claves y honorarios con el repositorio privado compartido.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            ) : null}

            <div>
              <label
                htmlFor="connect-operator"
                className="block text-xs font-semibold text-slate-700"
              >
                Tu nombre (opcional, para historial de cambios)
              </label>
              <input
                id="connect-operator"
                type="text"
                placeholder="Ej: María / Ana"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="connect-token"
                className="block text-xs font-semibold text-slate-700"
              >
                Token de acceso (GitHub Fine-Grained PAT) *
              </label>
              <div className="relative mt-1">
                <input
                  id="connect-token"
                  type={showToken ? 'text' : 'password'}
                  required
                  autoComplete="off"
                  placeholder="github_pat_..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showToken ? 'Ocultar token' : 'Ver token'}
                >
                  {showToken ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Se guarda únicamente en este navegador para no volver a pedirlo.
              </p>
            </div>

            <div>
              <label
                htmlFor="connect-passphrase"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Lock className="h-3.5 w-3.5 text-[#0F3D3E]" />
                <span>Clave de cifrado del despacho (opcional)</span>
              </label>
              <div className="relative mt-1">
                <input
                  id="connect-passphrase"
                  type={showPassphrase ? 'text' : 'password'}
                  autoComplete="off"
                  placeholder="Déjalo vacío si aún no usan cifrado adicional"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D3E] focus:outline-none focus:ring-2 focus:ring-[#0F3D3E]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassphrase((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label={showPassphrase ? 'Ocultar clave' : 'Ver clave'}
                >
                  {showPassphrase ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Si escriben una frase, todos los datos se cifrarán con AES-256-GCM antes de subirse. Ambas personas deberán usar la misma clave.
              </p>
            </div>

            {/* Acordeón configuración avanzada */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100/70 transition-colors"
              >
                <span>Configuración del repositorio</span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 font-mono">
                  <span className="hidden sm:inline">{owner}/{repo}</span>
                  {showAdvanced ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
              </button>

              {showAdvanced ? (
                <div className="grid grid-cols-1 gap-3 border-t border-slate-200 bg-white p-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="connect-owner"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Usuario / Organización
                    </label>
                    <input
                      id="connect-owner"
                      type="text"
                      value={owner}
                      onChange={(e) => setOwner(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-[#0F3D3E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="connect-repo"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Repositorio de datos
                    </label>
                    <input
                      id="connect-repo"
                      type="text"
                      value={repo}
                      onChange={(e) => setRepo(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-[#0F3D3E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="connect-branch"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Rama
                    </label>
                    <input
                      id="connect-branch"
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-[#0F3D3E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="connect-path"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      Ruta del archivo JSON
                    </label>
                    <input
                      id="connect-path"
                      type="text"
                      value={filePath}
                      onChange={(e) => setFilePath(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-slate-800 focus:border-[#0F3D3E] focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            <button
              id="btn-connect-github"
              type="submit"
              disabled={submitting || localBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D3E] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#165254] transition-colors disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Conectando y verificando...
                </>
              ) : (
                <>
                  <Cloud className="h-4 w-4" />
                  Conectar y sincronizar
                </>
              )}
            </button>

            <div className="pt-1 text-center">
              <button
                id="btn-use-local-mode"
                type="button"
                disabled={submitting || localBusy}
                onClick={() => void handleLocal()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
              >
                <HardDrive className="h-3.5 w-3.5" />
                {localBusy
                  ? 'Abriendo modo local...'
                  : 'Continuar solo en este navegador (modo local)'}
              </button>
            </div>
          </form>

          {/* Ayuda rápida token */}
          <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-1.5">
                <HelpCircle className="h-3.5 w-3.5 text-[#0F3D3E]" />
                ¿Cómo crear el token en GitHub?
              </span>
              {showHelp ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showHelp ? (
              <ol className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-slate-600 list-decimal list-inside">
                <li>
                  Abre GitHub → <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong>.
                </li>
                <li>
                  En <strong>Repository access</strong> elige <em>Only select repositories</em> y marca <strong>{repo}</strong>.
                </li>
                <li>
                  En <strong>Repository permissions → Contents</strong> selecciona <strong>Read and write</strong>.
                </li>
                <li>
                  Genera el token, cópialo y pégalo aquí una sola vez en cada dispositivo.
                </li>
              </ol>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Ningún dato real se publica en el código de la web.</span>
        </div>
      </div>
    </div>
  );
}
