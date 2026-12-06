import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ChatProvider } from '@/context/ChatContext';
import StoreShell from '@/components/layout/StoreShell';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'VoltEdge Electronics | Storefront',
  description: 'Cutting-edge tech and electronics powered by Algolia',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ChatProvider>
          <StoreShell>{children}</StoreShell>
        </ChatProvider>
      </body>
    </html>
  );
}