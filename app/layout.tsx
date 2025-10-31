import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { ReactNode } from 'react';
import { getAuthSession } from '@/lib/auth';
import { AuthProvider } from '@/components/providers/session-provider';
import { PWAProvider } from '@/components/providers/pwa-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Badminton Hub',
  description:
    'Mobile-first progressive web app for managing badminton student training, fees, and attendance.'
};

export default async function RootLayout({
  children
}: {
  children: ReactNode;
}) {
  const session = await getAuthSession();

  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#6366f1" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className={`${inter.className} bg-slate-950 text-slate-100`}>
        <AuthProvider session={session}>
          <PWAProvider />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
