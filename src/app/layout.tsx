import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { APP_CONFIG } from '@/config/app.config';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans-loaded',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono-loaded',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${APP_CONFIG.name} — ${APP_CONFIG.tagline}`,
    template: `%s | ${APP_CONFIG.name}`,
  },
  description:
    'ScopeGuard transforms unstructured client conversations into structured project requirements, maintains persistent project memory, and protects approved scope baselines.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="bg-canvas bg-dot-grid text-charcoal font-sans antialiased selection:bg-lavender selection:text-charcoal">
        <a
          href="#main-content"
          className="visually-hidden fixed left-4 top-4 z-50 rounded-lg border-2 border-charcoal bg-lavender px-4 py-2 text-sm font-bold text-charcoal shadow-editorial-sm"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
