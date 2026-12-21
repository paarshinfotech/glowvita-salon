
"use client";

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import StoreProvider from '@repo/store/provider';
import './globals.css';
import { Toaster } from 'sonner';
import { MarketingHeader } from '@/components/MarketingHeader';
import { Footer } from '@/components/Footer';
import { useState, useEffect } from 'react';
import NotificationManager from '@/utils/NotificationManager';
import { toast } from 'sonner';
import { SalonFilterProvider } from '@/components/landing/SalonFilterContext';

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  useEffect(() => {
    // Initialize Notifications
    const setupNotifications = async () => {
      try {
        await NotificationManager.requestPermission();
        NotificationManager.onMessageListener((payload: any) => {
          if (payload?.notification) {
            toast(payload.notification.title, {
              description: payload.notification.body,
              action: payload.data?.url ? {
                label: 'View',
                onClick: () => window.location.href = payload.data.url
              } : undefined
            });
          }
        });
      } catch (err) {
        console.error('Notification Setup Error:', err);
      }
    };

    setupNotifications();
  }, []);

  const marketingPages = [
    '/',
    '/salons',
    '/apps',
    '/all-products',
    '/pricing',
    '/support',
    '/about',
    '/contact',
    '/faq',
    '/privacy-policy',
    '/return-policy',
    '/terms-and-conditions',
    '/product-details/[id]',
    '/search',
  ];

  const footerHiddenPages = [
    '/search',
  ];

  const isSearchPage = pathname.startsWith('/search');
  const isFooterHiddenPage = footerHiddenPages.some(page =>
    pathname === page || pathname.startsWith(`${page}/`)
  );

  const isMarketingPage = marketingPages.some(page => {
    // For dynamic routes, check if the pathname starts with the base path
    if (page.includes('[id]')) {
      const basePath = page.replace('/[id]', '');
      return pathname.startsWith(basePath);
    }
    // For static routes, check exact match
    return page === pathname;
  });

  const isAuthPage = pathname.startsWith('/client-login') ||
    pathname.startsWith('/client-register') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password');
  const isProfilePage = pathname.startsWith('/profile');

  const isCheckoutPage = pathname.startsWith('/checkout');

  // Show header on marketing and profile pages, but not on auth pages
  const showHeader = isMarketingPage || isProfilePage || isCheckoutPage;
  // Show footer only on marketing pages, but hide on Search to allow split-view to fill screen
  const showFooter = isMarketingPage && !isFooterHiddenPage;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@200..800&family=Montserrat:wght@400..900&family=Roboto:wght@300..700&family=Poppins:wght@400;500;600&family=Playfair+Display:wght@700&display=swap" rel="stylesheet" />
        <style dangerouslySetInnerHTML={{
          __html: `
            @font-face {
              font-family: 'Manrope';
              font-display: swap;
            }
            @font-face {
              font-family: 'Montserrat';
              font-display: swap;
            }
            @font-face {
              font-family: 'Roboto';
              font-display: swap;
            }
          `
        }} />
        <link rel="icon" href="/favicon.jpeg" />
      </head>
      <body>
        <StoreProvider>
          <SalonFilterProvider>
            <div className="flex flex-col min-h-screen bg-background text-foreground">
              {showHeader && (
                <MarketingHeader
                  isMobileMenuOpen={isMobileMenuOpen}
                  toggleMobileMenu={toggleMobileMenu}
                  isHomePage={pathname === '/'}
                />
              )}
              <main className="flex-grow">
                {children}
              </main>
              {showFooter && <Footer />}
            </div>
            <Toaster />
          </SalonFilterProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
