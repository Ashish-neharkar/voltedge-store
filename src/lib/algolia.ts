import { liteClient as algoliasearch } from 'algoliasearch/lite';

export const ALGOLIA_APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || '';
export const ALGOLIA_SEARCH_KEY = process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY || '';
export const ALGOLIA_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || '';
export const ALGOLIA_AGENT_ID = process.env.NEXT_PUBLIC_ALGOLIA_AGENT_ID || '';

export const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_KEY);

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