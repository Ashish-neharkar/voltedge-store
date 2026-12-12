import { NextRequest, NextResponse } from 'next/server';
import { algoliasearch } from 'algoliasearch';
import { z } from 'zod';

const appId = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || '';
const searchKey = process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY || '';
const indexName = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || '';
const agentId =
  process.env.ALGOLIA_AGENT_ID || process.env.NEXT_PUBLIC_ALGOLIA_AGENT_ID || '';

const DEBUG = true;
function logDebug(stage: string, payload: unknown) {
  if (!DEBUG) return;
  console.log(`\n[VOLT_DEBUG] === ${stage} ===`);
  console.log(typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2));
}

/* ---------- Types ---------- */

interface ChatTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

interface AlgoliaProductRecord {
  objectID: string;
  name: string;
  description?: string;
  brand?: string;
  categories?: string[];
  hierarchicalCategories?: Record<string, string>;
  price: number;
  image?: string;
  free_shipping?: boolean;
  rating?: number;
  popularity?: number;
  type?: string;
}

interface Suggestion {
  label: string;
  prompt: string;
}

interface Catalog {
  departments: string[];
  categories: string[];
  brands: string[];
}

const MemorySchema = z.object({
  category: z.string().catch(''),
  need: z.string().catch(''),
  budget: z.string().catch(''),
  brand: z.string().catch(''),
  mustHaves: z.array(z.string()).catch([]),
  favoriteObjectID: z.string().catch(''),
});
type Memory = z.infer<typeof MemorySchema>;

const EMPTY_MEMORY: Memory = {
  category: '',
  need: '',
  budget: '',
  brand: '',
  mustHaves: [],
  favoriteObjectID: '',
};

interface ClientState {
  memory?: Partial<Memory>;
  shownObjectIDs?: string[];
  lastProducts?: Array<{
    objectID: string;
    name: string;
    brand?: string;
    price: number;
    rating?: number;
  }>;
  lastIntent?: string;
}

const INTENTS = [
  'greeting',
  'discovery',
  'product_search',
  'refine',
  'compare',
  'question',
  'accessory',
  'objection',
  'ready_to_buy',
  'offtopic',
] as const;

const SuggestionSchema = z.union([
  z.string().transform((s): Suggestion => ({ label: s, prompt: s })),
  z.object({ label: z.string(), prompt: z.string() }),
]);

const PlanSchema = z.object({
  intent: z.enum(INTENTS).catch('question'),
  readiness: z.number().catch(0),
  show_products: z.boolean().catch(false),
  show_accessories: z.boolean().catch(false),
  message: z.string().catch(''),
  department: z.string().catch(''),
  categoryFilter: z.string().catch(''),
  brandFilter: z.string().catch(''),
  productKind: z.enum(['device', 'accessory', 'any']).catch('any'),
  primaryQuery: z.string().catch(''),
  requiredTerms: z.array(z.string()).catch([]),
  fallbackQuery: z.string().catch(''),
  accessoryQuery: z.string().catch(''),
  accessoryLabel: z.string().catch(''),
  facetFilters: z.array(z.string()).catch([]),
  numericFilters: z.array(z.string()).catch([]),
  memory: MemorySchema.catch(EMPTY_MEMORY),
  suggestions: z.array(SuggestionSchema).catch([]),
});
type Plan = z.infer<typeof PlanSchema>;

/* ---------- Catalog facets (cached) ---------- */

type AlgoliaClient = ReturnType<typeof algoliasearch>;

let catalogCache: { at: number; data: Catalog } | null = null;
const CATALOG_TTL_MS = 60 * 60 * 1000;

async function getCatalog(client: AlgoliaClient): Promise<Catalog> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
    return catalogCache.data;
  }
  try {
    const r = await client.search({
      requests: [
        {
          indexName,
          query: '',
          hitsPerPage: 0,
          facets: ['hierarchicalCategories.lvl0', 'categories', 'brand'],
          maxValuesPerFacet: 100,
        },
      ],
    });
    const facets =
      ((r.results[0] as { facets?: Record<string, Record<string, number>> })
        ?.facets as Record<string, Record<string, number>>) || {};
    const top = (obj?: Record<string, number>, n = 50) =>
      Object.entries(obj || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([k]) => k);
    const data: Catalog = {
      departments: top(facets['hierarchicalCategories.lvl0'], 30),
      categories: top(facets['categories'], 80),
      brands: top(facets['brand'], 80),
    };
    catalogCache = { at: Date.now(), data };
    return data;
  } catch (err) {
    console.error('[VOLT_DEBUG] Catalog facet fetch failed:', err);
    return { departments: [], categories: [], brands: [] };
  }
}

/* ---------- Helpers ---------- */

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&#8250;/g, '›')
    .replace(/&#38;|&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripConversationalFiller(raw: string): string {
  return raw
    .replace(
      /^(hey\s+volt[,!]?\s*)?(do\s+(we|you)\s+(have|carry|sell|stock)|show\s+me(\s+a|\s+an|\s+the|\s+some)?|i'?m\s+looking\s+for|looking\s+for|i\s+want(\s+to\s+buy|\s+a|\s+an)?|find\s+me(\s+a|\s+an)?|search\s+for|can\s+i\s+get(\s+a|\s+an)?)\s+/i,
      ''
    )
    .replace(/[?!.]+$/g, '')
    .trim();
}

function extractJson(raw: string): unknown | null {
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function buildStateBlock(state: ClientState, catalog: Catalog): string {
  return `CONVERSATION_STATE
${JSON.stringify(
  {
    memory: { ...EMPTY_MEMORY, ...(state.memory || {}) },
    lastIntent: state.lastIntent || '',
    lastProducts: (state.lastProducts || []).slice(0, 6),
    shownObjectIDs: (state.shownObjectIDs || []).slice(-30),
    catalog,
  },
  null,
  1
)}`;
}

async function callAgent(
  userText: string,
  history: ChatTurnInput[] = [],
  retries = 1
): Promise<string> {
  if (!appId || !searchKey || !agentId) {
    throw new Error('Missing Algolia app id, search key or agent id');
  }

  const endpoint = `https://${appId}.algolia.net/agent-studio/1/agents/${agentId}/completions?compatibilityMode=ai-sdk-5&stream=false`;
  const guardedPrompt = `${userText}\n\n[Respond with plain-text JSON only starting with {. Do not call any tool or function.]`;

  const messages = [
    ...history.slice(-10).map((t, i) => ({
      id: `t-${i}`,
      role: t.role,
      parts: [{ type: 'text', text: t.content }],
    })),
    { id: 'latest', role: 'user', parts: [{ type: 'text', text: guardedPrompt }] },
  ];

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-algolia-application-id': appId,
      'x-algolia-api-key': searchKey,
    },
    body: JSON.stringify({ messages }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    logDebug(`AgentStudio HTTP ${res.status}`, errText.slice(0, 400));
    if (res.status === 424 && retries > 0) {
      return callAgent(userText, history, retries - 1);
    }
    throw new Error(`AgentStudio ${res.status}: ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const raw: string =
    data?.text ||
    data?.choices?.[0]?.message?.content ||
    data?.parts?.find((p: { type?: string }) => p.type === 'text')?.text ||
    data?.content?.find?.((p: { type?: string }) => p.type === 'text')?.text ||
    '';

  if (!raw) logDebug('AgentStudio Empty Output', JSON.stringify(data).slice(0, 500));
  return raw;
}

async function planTurn(
  message: string,
  history: ChatTurnInput[],
  state: ClientState,
  catalog: Catalog,
  note = ''
): Promise<Plan | null> {
  try {
    const raw = await callAgent(
      `${buildStateBlock(state, catalog)}\n\nCUSTOMER: ${message}${note ? `\n\n${note}` : ''}`,
      history
    );
    logDebug(note ? 'PLAN_REPLAN_RAW' : 'PLAN_RAW', raw);
    if (!raw) return null;

    const json = extractJson(raw);
    if (json) {
      const parsed = PlanSchema.safeParse(json);
      if (parsed.success) {
        const data = parsed.data;
        if (!data.message.trim()) {
          data.message =
            data.intent === 'ready_to_buy'
              ? 'Great choice! Tap **Add** on the product card to add it to your cart—would you like to check any accessories for it?'
              : 'Tell me a bit more about what detail you would like to check on that product.';
        }
        return data;
      }
      logDebug('PLAN_ZOD_ERROR', parsed.error.flatten());
    }

    const trimmed = raw.trim();
    const safeMessage =
      trimmed.startsWith('{') || trimmed.startsWith('[')
        ? 'Could you clarify what detail you would like to check on that product?'
        : trimmed.slice(0, 500);

    return {
      intent: 'question',
      readiness: 0,
      show_products: false,
      show_accessories: false,
      message: safeMessage,
      department: '',
      categoryFilter: '',
      brandFilter: '',
      productKind: 'any',
      primaryQuery: '',
      requiredTerms: [],
      fallbackQuery: '',
      accessoryQuery: '',
      accessoryLabel: '',
      facetFilters: [],
      numericFilters: [],
      memory: { ...EMPTY_MEMORY, ...(state.memory || {}) },
      suggestions: [],
    };
  } catch (err) {
    console.error('[VOLT_DEBUG] Planner error:', err);
    return null;
  }
}

/* ---------- Intent & Specificity Guards ---------- */

const SPECIFIC_REQUEST_RE =
  /(\$\d+|\d+\s?(gb|tb|inch|"|mm|w|oz|cu\.?\s?ft)|network\s+card|gift\s+card|playstation|xbox|nintendo|iphone|galaxy|macbook|surface|thinkpad|yoga|ipad|airpods|beats|bose|sonos|canon|nikon|gopro)/i;

const AVAILABILITY_QUERY_RE =
  /\b(do\s+(we|you)\s+(have|carry|sell|stock)|is\s+.+\s+(available|in\s+stock)|show\s+me|looking\s+for|search\s+for|find\s+me)\b/i;

function normalizePlanForSpecificQueries(
  plan: Plan,
  rawMessage: string,
  catalog: Catalog
): Plan {
  const cleaned = stripConversationalFiller(rawMessage);
  const tokens = extractSignificantTokens(cleaned);
  const matchedBrand =
    catalog.brands.find((b) => cleaned.toLowerCase().includes(b.toLowerCase())) ||
    plan.brandFilter;

  const hasSpecificSignal =
    SPECIFIC_REQUEST_RE.test(cleaned) || tokens.length >= 3 || Boolean(matchedBrand && tokens.length >= 2);

  // If user asked for a specific item ("do we have Sony - $10 PlayStation Network Card?" or "Show me a $10 PlayStation Network Card")
  // force product_search and boost readiness so searchedTooEarly never blocks it into discovery!
  if (
    hasSpecificSignal &&
    ['discovery', 'question', 'product_search'].includes(plan.intent)
  ) {
    const cleanPrimary = stripConversationalFiller(plan.primaryQuery || cleaned) || cleaned;
    return {
      ...plan,
      intent: 'product_search',
      readiness: Math.max(plan.readiness, tokens.length >= 3 ? 4 : 3),
      show_products: true,
      brandFilter: matchedBrand,
      productKind: /card|game|software|code|voucher/i.test(cleaned)
        ? 'any'
        : plan.productKind,
      primaryQuery: cleanPrimary,
      fallbackQuery: stripConversationalFiller(plan.fallbackQuery || cleanPrimary) || cleanPrimary,
      memory: {
        ...plan.memory,
        brand: plan.memory.brand || matchedBrand,
        category: plan.memory.category || cleaned,
      },
    };
  }

  // Also catch explicit "do we have X?" even if short
  if (
    plan.intent === 'question' &&
    !plan.show_products &&
    AVAILABILITY_QUERY_RE.test(rawMessage) &&
    cleaned.length >= 2
  ) {
    return {
      ...plan,
      intent: 'product_search',
      readiness: Math.max(plan.readiness, 2),
      show_products: true,
      brandFilter: matchedBrand,
      primaryQuery: cleaned,
      fallbackQuery: cleaned,
    };
  }

  return plan;
}

function searchedTooEarly(plan: Plan, state: ClientState): boolean {
  if (plan.intent !== 'product_search') return false;
  const prevCategory = (state.memory?.category || '').toLowerCase().trim();
  const newCategory = (plan.memory.category || '').toLowerCase().trim();
  const hasShown = (state.lastProducts?.length ?? 0) > 0;
  const newTopic = !prevCategory || prevCategory !== newCategory;
  return (!hasShown || newTopic) && plan.readiness < 2;
}

/* ---------- Search & Top-Pick Scoring ---------- */

const ACCESSORY_RE =
  /accessor|\b(case|cases|cover|covers|cable|cables|charger|chargers|armband|mount|holder|adapter|adapters|bumper|skin|sleeve|stand|protector|strap|dock|bag|bags|ink|toner|cartridge|cartridges|filter|filters|stands)\b/i;

const ALLOWED_FACET_PREFIXES = [
  'brand:',
  'categories:',
  'hierarchicalCategories.lvl0:',
  'free_shipping:',
  'type:',
];

function isAccessoryHit(h: AlgoliaProductRecord): boolean {
  const text = [h.name, h.type, ...(h.categories || [])].filter(Boolean).join(' | ');
  return ACCESSORY_RE.test(text);
}

function matchCI(list: string[], value: string): string {
  const v = value.trim().toLowerCase();
  return list.find((x) => x.toLowerCase() === v) || '';
}

function sanitizeFacetFilters(rawFilters: string[]): string[] {
  return rawFilters.filter((f) =>
    ALLOWED_FACET_PREFIXES.some((prefix) => f.startsWith(prefix))
  );
}

function extractSignificantTokens(text: string): string[] {
  const stop = new Set([
    'with',
    'memory',
    'cell',
    'phone',
    'for',
    'the',
    'and',
    'lte',
    '4g',
    'wireless',
    'do',
    'we',
    'you',
    'have',
    'carry',
    'sell',
    'stock',
    'available',
    'any',
    'can',
    'get',
    'find',
    'show',
    'me',
    'want',
  ]);
  return decodeHtml(text)
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/[^a-z0-9+]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stop.has(w));
}

function scoreProduct(hit: AlgoliaProductRecord, queryTokens: string[]): number {
  const title = decodeHtml(hit.name).toLowerCase().replace(/\$/g, '');
  const matchedTokens = queryTokens.filter((t) => title.includes(t)).length;
  const tokenRatio = queryTokens.length > 0 ? matchedTokens / queryTokens.length : 0;

  const rating = typeof hit.rating === 'number' ? hit.rating : 3;
  const shippingBonus = hit.free_shipping ? 0.5 : 0;
  const popBonus = typeof hit.popularity === 'number' ? Math.min(hit.popularity / 10000, 1) : 0;

  return tokenRatio * 10 + rating + shippingBonus + popBonus;
}

async function runQuery(
  client: AlgoliaClient,
  query: string,
  facetFilters: string[],
  numericFilters: string[],
  removeWordsIfNoResults: 'none' | 'allOptional' = 'none',
  stepLabel = 'QUERY'
): Promise<AlgoliaProductRecord[]> {
  const validFacets = sanitizeFacetFilters(facetFilters);
  logDebug(`ALGOLIA_${stepLabel}_REQ`, {
    query,
    facetFilters: validFacets,
    numericFilters,
    removeWordsIfNoResults,
  });

  const exec = async (ff: string[]) => {
    const r = await client.search({
      requests: [
        {
          indexName,
          query,
          hitsPerPage: 30,
          removeWordsIfNoResults,
          ...(ff.length ? { facetFilters: ff } : {}),
          ...(numericFilters.length ? { numericFilters } : {}),
        },
      ],
    });
    const hits = ((r.results[0] as { hits?: AlgoliaProductRecord[] })?.hits ||
      []) as AlgoliaProductRecord[];
    logDebug(`ALGOLIA_${stepLabel}_RES (${hits.length} hits)`, {
      top3: hits.slice(0, 3).map((h) => ({
        objectID: h.objectID,
        name: h.name,
        brand: h.brand,
        price: h.price,
        categories: h.categories,
      })),
    });
    return hits;
  };

  try {
    return await exec(validFacets);
  } catch (err) {
    if (validFacets.length) {
      logDebug(`ALGOLIA_${stepLabel}_FACET_RETRY`, String(err));
      return exec([]);
    }
    throw err;
  }
}

interface SearchOutcome {
  products: AlgoliaProductRecord[];
  exactMatch: boolean;
  relaxed: string[];
}

async function searchPrimary(
  client: AlgoliaClient,
  plan: Plan,
  catalog: Catalog,
  shown: Set<string>,
  rawCustomerMessage: string
): Promise<SearchOutcome> {
  const facetFilters: string[] = [...plan.facetFilters];
  const dept = matchCI(catalog.departments, plan.department);
  if (dept) facetFilters.push(`hierarchicalCategories.lvl0:${dept}`);

  const cat = matchCI(catalog.categories, plan.categoryFilter);
  if (cat) facetFilters.push(`categories:${cat}`);

  const brand = matchCI(catalog.brands, plan.brandFilter);
  if (brand) facetFilters.push(`brand:${brand}`);

  const wantFreeShipping = plan.facetFilters.some((f) =>
    f.toLowerCase().includes('free_shipping:true')
  );

  const cleanedUserQuery = stripConversationalFiller(rawCustomerMessage);
  const cleanPrimaryQuery = stripConversationalFiller(plan.primaryQuery) || cleanedUserQuery;
  const customerTokens = extractSignificantTokens(cleanedUserQuery);
  const terms = plan.requiredTerms.map((t) => t.toLowerCase().replace(/\$/g, '')).filter(Boolean);
  const isSpecificLookup = plan.readiness >= 3 || customerTokens.length >= 3;

  const kindOk = (h: AlgoliaProductRecord) =>
    plan.productKind === 'device'
      ? !isAccessoryHit(h)
      : plan.productKind === 'accessory'
      ? isAccessoryHit(h)
      : true;
  const termsOk = (h: AlgoliaProductRecord) =>
    terms.every((t) => decodeHtml(h.name).toLowerCase().replace(/\$/g, '').includes(t));
  const shipOk = (h: AlgoliaProductRecord) =>
    wantFreeShipping ? Boolean(h.free_shipping) : true;

  const rankAndPick = (hits: AlgoliaProductRecord[], maxItems = 6) => {
    const scored = [...hits].sort(
      (a, b) => scoreProduct(b, customerTokens) - scoreProduct(a, customerTokens)
    );
    const fresh = scored.filter((h) => !shown.has(h.objectID));
    const pool = fresh.length >= 1 ? fresh : scored;
    return pool.slice(0, maxItems);
  };

  // 0) Exact title / high-specificity lookup using cleaned query + allOptional
  if (isSpecificLookup) {
    // First try with brand + numericFilters only (avoid overly narrow LLM department/category guesses)
    const safeFacets = brand ? [`brand:${brand}`] : [];
    const exactTitleHits = (
      await runQuery(
        client,
        cleanedUserQuery,
        safeFacets,
        plan.numericFilters,
        'allOptional',
        'STEP0_EXACT_TITLE'
      )
    )
      .filter(kindOk)
      .filter(shipOk);

    if (exactTitleHits.length > 0) {
      const sorted = [...exactTitleHits].sort(
        (a, b) => scoreProduct(b, customerTokens) - scoreProduct(a, customerTokens)
      );
      const topScore = scoreProduct(sorted[0], customerTokens);
      const secondScore = sorted[1] ? scoreProduct(sorted[1], customerTokens) : 0;

      const topTitle = decodeHtml(sorted[0].name).toLowerCase().replace(/\$/g, '');
      const topMatched = customerTokens.filter((t) => topTitle.includes(t)).length;

      if (customerTokens.length >= 3 && topMatched >= customerTokens.length - 1) {
        const cap = topScore - secondScore > 1.2 ? 1 : 2;
        return {
          products: rankAndPick(sorted, cap),
          exactMatch: true,
          relaxed: [],
        };
      }
    }
  }

  // 1) Exact match with department + category + brand + budget
  let hits = (
    await runQuery(
      client,
      cleanPrimaryQuery,
      facetFilters,
      plan.numericFilters,
      'none',
      'STEP1_STRICT'
    )
  )
    .filter(kindOk)
    .filter(termsOk)
    .filter(shipOk);
  if (hits.length) {
    return {
      products: rankAndPick(hits, isSpecificLookup && hits.length <= 2 ? hits.length : 6),
      exactMatch: true,
      relaxed: [],
    };
  }

  // 2) Relax category & department (LLM often guesses wrong lvl0/category), keep brand + budget + allOptional
  const brandOnlyFacets = brand ? [`brand:${brand}`] : [];
  hits = (
    await runQuery(
      client,
      cleanPrimaryQuery,
      brandOnlyFacets,
      plan.numericFilters,
      'allOptional',
      'STEP2_RELAX_CAT_DEPT'
    )
  )
    .filter(kindOk)
    .filter(shipOk);
  if (hits.length) {
    return {
      products: rankAndPick(hits, isSpecificLookup && hits.length <= 2 ? hits.length : 6),
      exactMatch: true,
      relaxed: [],
    };
  }

  // 3) Closest model: broader fallbackQuery, keep brand and budget
  const broader = stripConversationalFiller(plan.fallbackQuery) || cleanPrimaryQuery;
  if (broader !== cleanPrimaryQuery) {
    hits = (
      await runQuery(
        client,
        broader,
        brandOnlyFacets,
        plan.numericFilters,
        'allOptional',
        'STEP3_BROADER'
      )
    )
      .filter(kindOk)
      .filter(shipOk);
    if (hits.length) return { products: rankAndPick(hits), exactMatch: false, relaxed: ['model'] };
  }

  // 4) Closest outside budget
  if (plan.numericFilters.length) {
    hits = (
      await runQuery(
        client,
        broader,
        brandOnlyFacets,
        [],
        'allOptional',
        'STEP4_RELAX_BUDGET'
      )
    )
      .filter(kindOk)
      .filter(shipOk);
    if (hits.length) {
      return {
        products: rankAndPick(hits.sort((a, b) => a.price - b.price)),
        exactMatch: false,
        relaxed: ['budget'],
      };
    }
  }

  return { products: [], exactMatch: false, relaxed: [] };
}

function cleanModelTitle(rawName: string): string {
  const decoded = decodeHtml(rawName);
  const parts = decoded.split(' - ').map((s) => s.trim());
  if (parts.length >= 3) {
    const model = parts[1].replace(/\s+Cell Phone.*$/i, '').replace(/\s+4G(\s+LTE)?/i, '');
    return `${parts[0]} ${model} (${parts[2]})`.trim();
  }
  if (parts.length === 2) {
    return `${parts[0]} ${parts[1].replace(/\s+Cell Phone.*$/i, '')}`.trim();
  }
  return decoded;
}

function buildSmartFallback(
  products: AlgoliaProductRecord[],
  exactMatch: boolean,
  noResults: boolean,
  memory: Memory
): { message: string; favoriteObjectID: string; suggestions: Suggestion[] } {
  const topic = memory.category || memory.brand || 'electronics';

  if (noResults || products.length === 0) {
    return {
      message:
        "I couldn't find an exact match for that in our catalog right now. Would you like to see our most popular options in a similar category or another brand?",
      favoriteObjectID: '',
      suggestions: [
        { label: 'Popular options', prompt: `Show me your most popular ${topic}` },
        { label: 'Browse by brand', prompt: `What brands do you carry for ${topic}?` },
      ],
    };
  }

  const top = products[0];
  const second = products[1];
  const topName = cleanModelTitle(top.name);
  const topPrice = `$${Number(top.price).toFixed(2)}`;
  const shipNote = top.free_shipping ? ' with free shipping' : '';

  if (products.length === 1) {
    return {
      message: `Yes, we have the **${topName}** in stock at **${topPrice}**${shipNote}${
        top.rating && top.rating >= 4 ? ` (rated ${top.rating}/6)` : ''
      }. Would you like to add it to your cart or look at related items?`,
      favoriteObjectID: top.objectID,
      suggestions: [
        {
          label: 'Key details',
          prompt: `Tell me more about the ${topName}`,
        },
        {
          label: 'Related items',
          prompt: `Show me related ${top.brand || ''} ${top.categories?.[0] || 'items'}`.trim(),
        },
      ],
    };
  }

  const secondName = cleanModelTitle(second.name);
  const lead = exactMatch
    ? `For the best combination of rating and value, I recommend the **${topName}** at **${topPrice}**${shipNote}.`
    : `We don't have that exact variant in stock, so the closest match is the **${topName}** at **${topPrice}**${shipNote}.`;

  const compareLine = ` Another solid option is the **${secondName}** at **$${Number(second.price).toFixed(2)}**.`;
  const closing = ' Would you like to compare these two, or narrow down by budget?';

  return {
    message: `${lead}${compareLine}${closing}`,
    favoriteObjectID: top.objectID,
    suggestions: [
      {
        label: 'Compare top two',
        prompt: `Compare the ${topName} and ${secondName}`,
      },
      {
        label: 'Show accessories',
        prompt: `Show me compatible accessories for the ${topName}`,
      },
    ],
  };
}

async function composeMessage(args: {
  plan: Plan;
  customerMessage: string;
  products: AlgoliaProductRecord[];
  accessories: AlgoliaProductRecord[];
  exactMatch: boolean;
  relaxed: string[];
  noResults: boolean;
  catalog: Catalog;
}): Promise<{ message: string; favoriteObjectID: string; suggestions: Suggestion[] }> {
  const { plan, customerMessage, products, accessories, exactMatch, relaxed, noResults, catalog } =
    args;
  const fallbackFav = products[0]?.objectID || '';

  const slim = (p: AlgoliaProductRecord) => ({
    objectID: p.objectID,
    name: decodeHtml(p.name),
    brand: p.brand ? decodeHtml(p.brand) : '',
    categories: p.categories || [],
    price: p.price,
    rating: p.rating,
    free_shipping: p.free_shipping,
    popularity: p.popularity,
    description: p.description ? decodeHtml(p.description).slice(0, 180) : '',
  });

  try {
    const raw = await callAgent(
      `COMPOSE_REQUEST\n${JSON.stringify({
        customerMessage,
        intent: plan.intent,
        memory: plan.memory,
        searchedFor: plan.primaryQuery || plan.accessoryQuery,
        exactMatch,
        relaxed,
        noResults,
        products: products.map(slim),
        accessories: accessories.map(slim),
        catalog,
      })}`
    );
    logDebug('COMPOSE_RAW', raw);

    const json = extractJson(raw) as {
      message?: string;
      favoriteObjectID?: string;
      suggestions?: unknown;
    } | null;

    if (json?.message) {
      const validFav = products.some((p) => p.objectID === json.favoriteObjectID)
        ? String(json.favoriteObjectID)
        : fallbackFav;
      const sugg = z.array(SuggestionSchema).catch([]).parse(json.suggestions);
      return {
        message: json.message.trim(),
        favoriteObjectID: validFav,
        suggestions: sugg.length
          ? sugg
          : buildSmartFallback(products, exactMatch, noResults, plan.memory).suggestions,
      };
    }
  } catch (err) {
    console.error('[VOLT_DEBUG] Compose error:', err);
  }

  return buildSmartFallback(products, exactMatch, noResults, plan.memory);
}

/* ---------- Route ---------- */

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body.message || '').trim();
    const history: ChatTurnInput[] = Array.isArray(body.history) ? body.history : [];
    const state: ClientState = body.state && typeof body.state === 'object' ? body.state : {};

    logDebug('INCOMING_TURN', { message, stateMemory: state.memory, lastIntent: state.lastIntent });

    if (!message) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }
    if (!appId || !searchKey || !indexName) {
      return NextResponse.json({ error: 'Algolia credentials are missing.' }, { status: 500 });
    }

    const client = algoliasearch(appId, searchKey);
    const catalog = await getCatalog(client);

    let plan = await planTurn(message, history, state, catalog);

    if (plan) {
      plan = normalizePlanForSpecificQueries(plan, message, catalog);
      logDebug('PLAN_AFTER_SPECIFIC_GUARD', {
        intent: plan.intent,
        readiness: plan.readiness,
        show_products: plan.show_products,
        primaryQuery: plan.primaryQuery,
        brandFilter: plan.brandFilter,
        department: plan.department,
        categoryFilter: plan.categoryFilter,
        productKind: plan.productKind,
        numericFilters: plan.numericFilters,
      });
    }

    if (plan && searchedTooEarly(plan, state)) {
      logDebug('SEARCHED_TOO_EARLY_TRIGGERED', { readiness: plan.readiness, category: plan.memory.category });
      const replanned = await planTurn(
        message,
        history,
        state,
        catalog,
        'SYSTEM_NOTE: The request is too vague to recommend. Use intent "discovery", readiness 0 or 1, show_products false, show_accessories false, and ask exactly ONE friendly question. Give 3-4 suggestions that answer your question, each with a complete self-contained prompt.'
      );
      if (replanned) plan = replanned;
      if (plan.intent === 'product_search' && plan.readiness < 2) {
        plan = {
          ...plan,
          intent: 'discovery',
          show_products: false,
          show_accessories: false,
          primaryQuery: '',
          accessoryQuery: '',
        };
      }
      if (plan.intent === 'discovery' && !plan.message.includes('?')) {
        plan.message += ' What is your budget, and what will you mainly use it for?';
      }
    }

    if (!plan) {
      return NextResponse.json({
        mode: 'info_only',
        intent: 'question',
        message: 'Sorry, I had a hiccup. Could you say that once more?',
        products: [],
        accessories: [],
        accessoryLabel: '',
        suggestions: [],
        memory: { ...EMPTY_MEMORY, ...(state.memory || {}) },
        topPickId: '',
      });
    }

    const memory: Memory = { ...EMPTY_MEMORY, ...plan.memory };

    const wantPrimary =
      ['product_search', 'refine', 'objection'].includes(plan.intent) &&
      plan.show_products &&
      !!plan.primaryQuery;

    const wantAcc =
      ['accessory', 'product_search'].includes(plan.intent) &&
      plan.show_accessories &&
      !!plan.accessoryQuery;

    let products: AlgoliaProductRecord[] = [];
    let accessories: AlgoliaProductRecord[] = [];
    let exactMatch = true;
    let relaxed: string[] = [];

    if (wantPrimary || wantAcc) {
      const shown = new Set(state.shownObjectIDs || []);

      if (wantPrimary) {
        const outcome = await searchPrimary(client, plan, catalog, shown, message);
        products = outcome.products;
        exactMatch = outcome.exactMatch;
        relaxed = outcome.relaxed;
      }

      if (wantAcc) {
        const accHits = (
          await runQuery(
            client,
            stripConversationalFiller(plan.accessoryQuery),
            [],
            [],
            'allOptional',
            'ACCESSORY_SEARCH'
          )
        ).filter(isAccessoryHit);
        const primaryIds = new Set(products.map((p) => p.objectID));
        accessories = accHits.filter((a) => !primaryIds.has(a.objectID)).slice(0, 6);
      }
    }

    let finalMessage = plan.message;
    let topPickId = memory.favoriteObjectID;
    let suggestions: Suggestion[] = plan.suggestions;

    if (wantPrimary || wantAcc) {
      const noResults = products.length === 0 && accessories.length === 0;
      const composed = await composeMessage({
        plan,
        customerMessage: message,
        products,
        accessories,
        exactMatch,
        relaxed,
        noResults,
        catalog,
      });
      finalMessage = composed.message;
      if (composed.favoriteObjectID) topPickId = composed.favoriteObjectID;
      if (composed.suggestions.length) suggestions = composed.suggestions;
    }

    memory.favoriteObjectID = topPickId;
    const searched = products.length > 0 || accessories.length > 0;

    const responsePayload = {
      mode: searched
        ? 'product_search'
        : plan.intent === 'greeting' || plan.intent === 'discovery'
        ? 'clarify'
        : 'info_only',
      intent: plan.intent,
      message: finalMessage,
      products,
      accessories,
      accessoryLabel: accessories.length ? plan.accessoryLabel || 'Compatible Accessories' : '',
      suggestions: suggestions.filter((s) => s.label && s.prompt).slice(0, 4),
      memory,
      topPickId,
    };

    logDebug('FINAL_RESPONSE', {
      mode: responsePayload.mode,
      intent: responsePayload.intent,
      productsCount: products.length,
      topPickId,
      message: finalMessage,
      suggestions: responsePayload.suggestions,
    });

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('[VOLT_DEBUG] Agent chat error:', error);
    return NextResponse.json({ error: 'Failed to process agent message.' }, { status: 500 });
  }
}