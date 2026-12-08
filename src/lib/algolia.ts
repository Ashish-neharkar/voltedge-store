import { liteClient as algoliasearch } from 'algoliasearch/lite';

export const ALGOLIA_APP_ID =
  process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'hcd0kosczw';

export const ALGOLIA_API_KEY =
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY ||
  process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY ||
  process.env.NEXT_PUBLIC_ALGOLIA_API_KEY ||
  '';

export const ALGOLIA_INDEX_NAME =
  process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'instant_search';

export const ALGOLIA_AGENT_ID =
  process.env.NEXT_PUBLIC_ALGOLIA_AGENT_ID || '';

export const ALGOLIA_PROMPT_SUGGESTIONS_ID =
  process.env.NEXT_PUBLIC_ALGOLIA_PROMPT_SUGGESTIONS_ID ||
  'algolia_prompt_suggestions_test';

export const searchClient = algoliasearch(ALGOLIA_APP_ID, ALGOLIA_API_KEY);

export function getAgentCompletionsUrl(): string {
  const host = `${ALGOLIA_APP_ID.toLowerCase()}.algolia.net`;
  return `https://${host}/agent-studio/1/agents/${ALGOLIA_AGENT_ID}/completions?compatibilityMode=ai-sdk-5`;
}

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