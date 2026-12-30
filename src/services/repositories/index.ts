import { LocalStorageService } from '../storage/StorageService';
import type { IDataRepository } from './interfaces';
import { LocalStorageDataRepository } from './localStorageRepository';

/**
 * Punto único de acceso a persistencia.
 * Para conectar un backend real (REST/GraphQL), sustituye esta instancia por
 * una clase HttpApiDataRepository que implemente IDataRepository.
 */
export const dataRepository: IDataRepository = new LocalStorageDataRepository(
  new LocalStorageService(),
);

export type { IDataRepository } from './interfaces';
