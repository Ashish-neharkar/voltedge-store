'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { ProductHit } from '@/lib/algolia';

export type AgentMode = 'clarify' | 'product_search' | 'info_only';

export interface Suggestion {
  label: string;
  prompt: string;
}

export interface AgentMemory {
  category: string;
  need: string;
  budget: string;
  brand: string;
  mustHaves: string[];
  favoriteObjectID: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: AgentMode;
  intent?: string;
  topPickId?: string;
  memory?: AgentMemory;
  products?: ProductHit[];
  accessories?: ProductHit[];
  accessoryLabel?: string;
  suggestions?: Suggestion[];
  timestamp: string;
}

export interface AgentState {
  memory: AgentMemory;
  shownObjectIDs: string[];
  lastProducts: Array<{
    objectID: string;
    name: string;
    brand?: string;
    price: number;
    rating?: number;
  }>;
  lastIntent: string;
}

export interface ChatContextValue {
  isChatOpen: boolean;
  setIsChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  externalPrompt: string | null;
  askAgent: (prompt: string) => void;
  clearExternalPrompt: () => void;
  openChat: (initialPrompt?: string) => void;
  closeChat: () => void;
  toggleChat: () => void;
  messages: ChatMessage[];
  isThinking: boolean;
  sendMessage: (text: string) => Promise<void>;
  clearConversation: () => void;
}

const EMPTY_MEMORY: AgentMemory = {
  category: '',
  need: '',
  budget: '',
  brand: '',
  mustHaves: [],
  favoriteObjectID: '',
};

const EMPTY_STATE: AgentState = {
  memory: EMPTY_MEMORY,
  shownObjectIDs: [],
  lastProducts: [],
  lastIntent: '',
};

function createWelcome(): ChatMessage {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    mode: 'clarify',
    intent: 'greeting',
    content:
      "Hi, I'm Volt, your VoltEdge tech advisor. Tell me what you're shopping for, or just describe what you need it for and I'll point you to the right pick.",
    products: [],
    accessories: [],
    suggestions: [
      { label: 'Laptop', prompt: 'I need a laptop' },
      { label: 'Phone', prompt: 'I am looking for a phone' },
      { label: 'Headphones', prompt: 'I need headphones' },
      { label: 'Gaming', prompt: 'I want to set up for gaming' },
    ],
    timestamp: '',
  };
}

/** Accepts old string suggestions saved in a previous session */
function normalizeSuggestions(raw: unknown): Suggestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((s) =>
      typeof s === 'string'
        ? { label: s, prompt: s }
        : s && typeof s === 'object' && 'prompt' in s
        ? {
            label: String((s as Suggestion).label || (s as Suggestion).prompt),
            prompt: String((s as Suggestion).prompt),
          }
        : null
    )
    .filter((s): s is Suggestion => !!s && !!s.prompt)
    .slice(0, 4);
}

const STORAGE_KEY = 'voltedge-chat-v2';
const MAX_STORED_MESSAGES = 30;
const HISTORY_TURNS = 10;

interface SavedChat {
  messages: ChatMessage[];
  agentState: AgentState;
}

function loadSaved(): SavedChat | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.messages) || parsed.messages.length === 0) return null;
    return {
      messages: parsed.messages.map((m: ChatMessage) => ({
        ...m,
        suggestions: normalizeSuggestions(m.suggestions),
      })),
      agentState: {
        ...EMPTY_STATE,
        ...(parsed.agentState || {}),
        memory: { ...EMPTY_MEMORY, ...(parsed.agentState?.memory || {}) },
      },
    };
  } catch {
    return null;
  }
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [saved] = useState<SavedChat | null>(loadSaved);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [externalPrompt, setExternalPrompt] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(
    saved?.messages ?? [createWelcome()]
  );
  const [isThinking, setIsThinking] = useState<boolean>(false);

  const messagesRef = useRef<ChatMessage[]>(messages);
  const stateRef = useRef<AgentState>(saved?.agentState ?? EMPTY_STATE);
  const thinkingRef = useRef(false);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Save after every change (writes to storage only, sets no state)
  useEffect(() => {
    try {
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          messages: messages.slice(-MAX_STORED_MESSAGES),
          agentState: stateRef.current,
        })
      );
    } catch {
      /* storage full or blocked */
    }
  }, [messages]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinkingRef.current) return;

    thinkingRef.current = true;
    setIsThinking(true);

    const userMsg: ChatMessage = {
      id: `user-${crypto.randomUUID()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const history = messagesRef.current
      .filter((m) => m.id !== 'welcome-msg')
      .slice(-HISTORY_TURNS)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history,
          state: stateRef.current,
        }),
      });

      if (!res.ok) throw new Error(`Chat API ${res.status}`);
      const data = await res.json();

      const products: ProductHit[] = Array.isArray(data.products) ? data.products : [];
      const accessories: ProductHit[] = Array.isArray(data.accessories)
        ? data.accessories
        : [];
      const memory: AgentMemory = { ...EMPTY_MEMORY, ...(data.memory || {}) };

      const prev = stateRef.current;
      stateRef.current = {
        memory,
        lastIntent: data.intent || prev.lastIntent,
        shownObjectIDs: Array.from(
          new Set([
            ...prev.shownObjectIDs,
            ...products.map((p) => p.objectID),
            ...accessories.map((p) => p.objectID),
          ])
        ).slice(-60),
        lastProducts: products.length
          ? products.map((p) => ({
              objectID: p.objectID,
              name: p.name,
              brand: p.brand,
              price: p.price,
              rating: p.rating,
            }))
          : prev.lastProducts,
      };

      const assistantMsg: ChatMessage = {
        id: `assistant-${crypto.randomUUID()}`,
        role: 'assistant',
        content:
          data.message ||
          'Tell me a bit more about what you need it for and your budget, and I will find the right fit.',
        mode: data.mode || 'info_only',
        intent: data.intent || '',
        topPickId: data.topPickId || '',
        memory,
        products,
        accessories,
        accessoryLabel: data.accessoryLabel || '',
        suggestions: normalizeSuggestions(data.suggestions),
        timestamp: new Date().toISOString(),
      };

      setMessages((prevMsgs) => [...prevMsgs, assistantMsg]);
    } catch {
      setMessages((prevMsgs) => [
        ...prevMsgs,
        {
          id: `err-${crypto.randomUUID()}`,
          role: 'assistant',
          mode: 'info_only',
          content: 'Sorry, I lost the connection for a moment. Could you send that again?',
          products: [],
          accessories: [],
          suggestions: [],
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      thinkingRef.current = false;
      setIsThinking(false);
    }
  }, []);

  const askAgent = useCallback((prompt: string) => {
    setIsChatOpen(true);
    if (prompt && prompt.trim()) setExternalPrompt(prompt.trim());
  }, []);

  const clearExternalPrompt = useCallback(() => setExternalPrompt(null), []);

  const openChat = useCallback((initialPrompt?: string) => {
    setIsChatOpen(true);
    if (initialPrompt && initialPrompt.trim()) setExternalPrompt(initialPrompt.trim());
  }, []);

  const closeChat = useCallback(() => setIsChatOpen(false), []);
  const toggleChat = useCallback(() => setIsChatOpen((prev) => !prev), []);

  const clearConversation = useCallback(() => {
    stateRef.current = EMPTY_STATE;
    setMessages([createWelcome()]);
    setExternalPrompt(null);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        setIsChatOpen,
        externalPrompt,
        askAgent,
        clearExternalPrompt,
        openChat,
        closeChat,
        toggleChat,
        messages,
        isThinking,
        sendMessage,
        clearConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return ctx;
}