'use client';

import React, { createContext, useContext, useState } from 'react';

interface ChatContextType {
  isChatOpen: boolean;
  setIsChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  externalPrompt: string | null;
  askAgent: (prompt: string) => void;
  clearExternalPrompt: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [externalPrompt, setExternalPrompt] = useState<string | null>(null);

  const askAgent = (prompt: string) => {
    setExternalPrompt(prompt);
    setIsChatOpen(true);
  };

  const clearExternalPrompt = () => setExternalPrompt(null);

  return (
    <ChatContext.Provider
      value={{
        isChatOpen,
        setIsChatOpen,
        externalPrompt,
        askAgent,
        clearExternalPrompt,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}