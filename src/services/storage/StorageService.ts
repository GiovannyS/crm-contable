export interface IStorageService {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  getRaw(key: string): string | null;
  remove(key: string): void;
  clearAll(): void;
}

const DEFAULT_PREFIX = 'contadesk_v1_';

export class LocalStorageService implements IStorageService {
  private readonly prefix: string;

  constructor(prefix = DEFAULT_PREFIX) {
    this.prefix = prefix;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  getRaw(key: string): string | null {
    try {
      return window.localStorage.getItem(this.fullKey(key));
    } catch {
      return null;
    }
  }

  get<T>(key: string): T | null {
    const raw = this.getRaw(key);
    if (raw === null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(this.fullKey(key), JSON.stringify(value));
    } catch (error) {
      throw new Error(
        error instanceof Error && error.name === 'QuotaExceededError'
          ? 'No hay espacio suficiente en el almacenamiento del navegador. Exporta un respaldo JSON y libera espacio.'
          : 'No se pudo guardar la información en el navegador.',
      );
    }
  }

  remove(key: string): void {
    try {
      window.localStorage.removeItem(this.fullKey(key));
    } catch {
      // Ignorar si storage no está disponible
    }
  }

  clearAll(): void {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(this.prefix)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Ignorar si storage no está disponible
    }
  }
}
