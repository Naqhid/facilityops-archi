import axios from 'axios';
import type { ApiErrorBody, ListQuery } from '../types/common';
import type { ExportFormat, ReportResponse, ReportSlug } from '../types/report';
import { saveBlob } from '../utils/download';
import { todayIso } from '../utils/format';
import client from './client';
import { cleanParams } from './crud';

/** Filters are sent as query parameters: buildingId, category, assetStatus, assignmentStatus, priority, requestStatus, workOrderStatus, from, to. */
export type ReportQuery = ListQuery;

export const reportApi = {
  /** GET /api/reports/{slug}: one page of rows plus totals for the whole filtered result. */
  fetch: <T>(slug: ReportSlug, query: ReportQuery): Promise<ReportResponse<T>> =>
    client.get<ReportResponse<T>>(`/reports/${slug}`, { params: cleanParams(query) }).then((res) => res.data),

  /**
   * GET /api/reports/{slug}/export: downloads the file. The request goes through the Axios client so the
   * JWT header is sent, which a plain link could not do. Errors are read from the blob body.
   */
  download: async (slug: ReportSlug, format: ExportFormat, filters: Record<string, string>): Promise<void> => {
    try {
      const response = await client.get<Blob>(`/reports/${slug}/export`, {
        params: cleanParams({ ...filters, format }),
        responseType: 'blob',
      });
      saveBlob(response.data, `${slug}-${todayIso()}.${format}`);
    } catch (error) {
      throw await readBlobError(error);
    }
  },
};

/** With responseType "blob", an error body arrives as a Blob. Turn it back into the API message. */
async function readBlobError(error: unknown): Promise<unknown> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const body = JSON.parse(await error.response.data.text()) as Partial<ApiErrorBody>;
      if (body.message) return new Error(body.message);
    } catch {
      // not JSON: fall through to the original error
    }
  }
  return error;
}
