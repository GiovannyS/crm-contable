import type { ConnectionConfig } from '../storage/ConnectionConfig';
import { LocalStorageService } from '../storage/StorageService';
import { GitHubDataRepository } from './githubRepository';
import type { IDataRepository, ISyncableRepository } from './interfaces';
import { LocalStorageDataRepository } from './localStorageRepository';

export function createDataRepository(config: ConnectionConfig): IDataRepository {
  if (config.mode === 'github') {
    return new GitHubDataRepository(config);
  }
  return new LocalStorageDataRepository(new LocalStorageService());
}

export function isSyncableRepository(
  repo: IDataRepository,
): repo is ISyncableRepository {
  return typeof (repo as Partial<ISyncableRepository>).syncNow === 'function';
}

export { GitHubDataRepository } from './githubRepository';
export type { IDataRepository, ISyncableRepository } from './interfaces';
