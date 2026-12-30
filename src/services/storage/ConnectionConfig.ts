export interface GitHubConnectionConfig {
  mode: 'github';
  owner: string;
  repo: string;
  branch: string;
  filePath: string;
  token: string;
  passphrase?: string;
  operatorName?: string;
}

export interface LocalConnectionConfig {
  mode: 'local';
}

export type ConnectionConfig = GitHubConnectionConfig | LocalConnectionConfig;

export const DEFAULT_GITHUB_TARGET = {
  owner: 'GiovannyS',
  repo: 'crm-contable-data',
  branch: 'main',
  filePath: 'data/db.json',
} as const;

const CONNECTION_STORAGE_KEY = 'contadesk_v1_connection';

export function loadConnectionConfig(): ConnectionConfig | null {
  try {
    const raw = window.localStorage.getItem(CONNECTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const obj = parsed as Record<string, unknown>;
    if (obj.mode === 'local') {
      return { mode: 'local' };
    }
    if (
      obj.mode === 'github' &&
      typeof obj.owner === 'string' &&
      typeof obj.repo === 'string' &&
      typeof obj.token === 'string' &&
      obj.owner.trim() &&
      obj.repo.trim() &&
      obj.token.trim()
    ) {
      return {
        mode: 'github',
        owner: obj.owner.trim(),
        repo: obj.repo.trim(),
        branch:
          typeof obj.branch === 'string' && obj.branch.trim()
            ? obj.branch.trim()
            : DEFAULT_GITHUB_TARGET.branch,
        filePath:
          typeof obj.filePath === 'string' && obj.filePath.trim()
            ? obj.filePath.trim()
            : DEFAULT_GITHUB_TARGET.filePath,
        token: obj.token.trim(),
        passphrase:
          typeof obj.passphrase === 'string' && obj.passphrase.length > 0
            ? obj.passphrase
            : undefined,
        operatorName:
          typeof obj.operatorName === 'string' && obj.operatorName.trim()
            ? obj.operatorName.trim()
            : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveConnectionConfig(config: ConnectionConfig): void {
  try {
    window.localStorage.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(config));
  } catch {
    throw new Error('No se pudo guardar la configuración en este navegador.');
  }
}

export function clearConnectionConfig(): void {
  try {
    window.localStorage.removeItem(CONNECTION_STORAGE_KEY);
  } catch {
    // Ignorar si storage no está disponible
  }
}
