import type { Metadata } from 'next';
import { Fraunces, Source_Sans_3 } from 'next/font/google';
import { SiteHeader } from '@/components/SiteHeader';
import './globals.css';

const display = Fraunces({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const body = Source_Sans_3({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'THOS GroupOrder',
    template: '%s · THOS GroupOrder',
  },
  description:
    'Enterprise group ordering for venues, events, guests, and kitchen fulfillment — powered by THOS.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable}`}>
        <main id="thos-app">
          <SiteHeader />
          {children}
        </main>
      </body>
    </html>
  );
}
