'use client';

import React, { useEffect } from 'react';
import { InstantSearch, usePromptSuggestions } from 'react-instantsearch';
import { Sparkles, AlertCircle } from 'lucide-react';
import {
  searchClient,
  ALGOLIA_APP_ID,
  ALGOLIA_API_KEY,
  ALGOLIA_INDEX_NAME,
  ALGOLIA_AGENT_ID,
  ProductHit,
} from '@/lib/algolia';
import { useChat } from '@/context/ChatContext';

interface ProductPromptSuggestionsProps {
  product: ProductHit;
  pageType?: string;
}

function PromptSuggestionsDebugInner({
  product,
}: {
  product: ProductHit;
}) {
  const { askAgent } = useChat();

  const contextPayload = React.useMemo(
    () => ({
      product: {
        objectID: product.objectID,
        name: product.name,
        brand: product.brand,
        type: product.type,
        categories: product.categories,
        price: product.price,
        description: product.description,
      },
    }),
    [product]
  );

  const { suggestions, isLoading, error } = usePromptSuggestions({
    agentId: ALGOLIA_AGENT_ID,
    context: contextPayload,
  });

  useEffect(() => {
    console.log('[Algolia PromptSuggestions] Mount / State Update:', {
      appId: ALGOLIA_APP_ID,
      hasApiKey: Boolean(ALGOLIA_API_KEY),
      indexName: ALGOLIA_INDEX_NAME,
      agentId: ALGOLIA_AGENT_ID,
      isLoading,
      suggestionsCount: suggestions.length,
      suggestions,
      error: error
        ? {
            name: error.name,
            message: error.message,
            stack: error.stack,
          }
        : null,
      contextSent: contextPayload,
    });
  }, [isLoading, suggestions, error, contextPayload]);

  const handleClick = (promptText: string) => {
    console.log('[Algolia PromptSuggestions] Triggering Chat with:', promptText);
    askAgent(
      `Regarding "${product.name}" (objectID: ${product.objectID}, Brand: ${product.brand}, Price: $${Number(
        product.price || 0
      ).toFixed(2)}): ${promptText}`
    );
  };

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 flex items-start gap-2">
        <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
        <div>
          <strong className="block font-bold">
            Prompt Suggestions API Error:
          </strong>
          <span>{error.message}</span>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-2.5">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-11 w-full animate-pulse rounded-lg border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
    );
  }

  if (suggestions.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-[#4d4d4d]">
        No prompt suggestions returned from Algolia Agent Studio (check Console
        logs for <code>[Algolia PromptSuggestions]</code>).
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {suggestions.map((promptText, idx) => (
        <button
          key={`${idx}-${promptText}`}
          type="button"
          onClick={() => handleClick(promptText)}
          className="block w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-left text-[15px] text-[#4d4d4d] hover:border-[#1C326B] hover:text-[#1C326B] transition cursor-pointer"
        >
          {promptText}
        </button>
      ))}
    </div>
  );
}

export default function ProductPromptSuggestions({
  product,
}: ProductPromptSuggestionsProps) {
  const { askAgent } = useChat();

  useEffect(() => {
    console.log('[Algolia PromptSuggestions] Wrapper Rendered:', {
      agentId: ALGOLIA_AGENT_ID,
      productId: product?.objectID,
    });
  }, [product?.objectID]);

  return (
    <div className="mt-7 border-t border-slate-200 pt-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1C326B]" />
          <h3 className="text-base font-extrabold text-[#1C326B]">
            AI Suggestions
          </h3>
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Powered by Algolia
        </span>
      </div>

      {!ALGOLIA_AGENT_ID ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <code>NEXT_PUBLIC_ALGOLIA_AGENT_ID</code> is empty. Check your{' '}
          <code>.env.local</code> or Vercel environment variables.
        </div>
      ) : (
        <InstantSearch
          searchClient={searchClient}
          indexName={ALGOLIA_INDEX_NAME}
        >
          <PromptSuggestionsDebugInner product={product} />
        </InstantSearch>
      )}

      <button
        type="button"
        onClick={() =>
          askAgent(
            `I am viewing "${product.name}" ($${Number(
              product.price || 0
            ).toFixed(2)}). Tell me more about it and suggest compatible accessories.`
          )
        }
        className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1C326B] bg-slate-50 px-4 py-2.5 text-[16px] font-bold text-[#1C326B] hover:bg-[#1C326B] hover:text-white transition"
      >
        <Sparkles className="h-4 w-4" />
        <span>Ask anything about this product</span>
      </button>
    </div>
  );
}