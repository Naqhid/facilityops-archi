import type { Asset, AssetCreateRequest, AssetUpdateRequest } from '../types/asset';
import { createCrudApi } from './crud';

/** /api/assets. The list accepts the filters `buildingId`, `roomId`, `category` and `status`. */
export const assetApi = createCrudApi<Asset, AssetCreateRequest, AssetUpdateRequest>('/assets');
