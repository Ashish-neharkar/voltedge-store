import { liteClient as algoliasearch } from 'algoliasearch/lite';

const appId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'placeholder_app_id';
const apiKey =
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY ||
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY ||
  process.env.NEXT_PUBLIC_ALGOLIA_API_KEY ||
  'placeholder_api_key';

export const ALGOLIA_INDEX_NAME =
  process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'instant_search';
export const ALGOLIA_AGENT_ID = process.env.NEXT_PUBLIC_ALGOLIA_AGENT_ID || '';

export const searchClient = algoliasearch(appId, apiKey);

export interface ProductHit {
  objectID: string;
  name: string;
  description: string;
  brand: string;
  categories: string[];
  hierarchicalCategories?: {
    lvl0?: string;
    lvl1?: string;
    lvl2?: string;
  };
  type: string;
  price: number;
  price_range?: string;
  image: string;
  url?: string;
  free_shipping?: boolean;
  popularity?: number;
  rating?: number;
}