import type { ListQuery, PageResponse } from '../types/common';
import client from './client';

/** Drops empty filters so they are not sent as "buildingId=". */
export function cleanParams(query: Record<string, unknown>): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === '') return;
    if (Array.isArray(value) && value.length === 0) return;
    params[key] = value;
  });
  return params;
}

/**
 * Builds the five standard calls for a master-data endpoint:
 * GET list, GET by id, POST, PUT, DELETE. Paths are relative to API_BASE_URL.
 */
export function createCrudApi<T, CreateRequest, UpdateRequest = CreateRequest>(basePath: string) {
  return {
    list: (query: ListQuery): Promise<PageResponse<T>> =>
      client.get<PageResponse<T>>(basePath, { params: cleanParams(query) }).then((res) => res.data),

    get: (id: number): Promise<T> => client.get<T>(`${basePath}/${id}`).then((res) => res.data),

    create: (body: CreateRequest): Promise<T> => client.post<T>(basePath, body).then((res) => res.data),

    update: (id: number, body: UpdateRequest): Promise<T> =>
      client.put<T>(`${basePath}/${id}`, body).then((res) => res.data),

    remove: (id: number): Promise<void> => client.delete(`${basePath}/${id}`).then(() => undefined),
  };
}
