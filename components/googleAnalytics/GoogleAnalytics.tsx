import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Script from 'next/script';

import siteSeo from 'next-seo.config';

const measurementId = 'G-PQJDQCSC9J';
const disabledKey = `ga-disable-${measurementId}` as const;
const productionOrigin = new URL(siteSeo.openGraph.url).origin;
const isPublicPage = (pathname: string) => !/^\/admin(?:\/|$)/i.test(pathname);

type AnalyticsWindow = Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
  [disabledKey]?: boolean;
};

export default function GoogleAnalytics() {
  const { asPath, isReady } = useRouter();
  const pathname = asPath.split(/[?#]/, 1)[0];
  const previousPage = useRef<string | null>(null);

  useEffect(() => {
    if (!isReady || window.location.origin !== productionOrigin || process.env.NODE_ENV !== 'production') return;

    const analytics = window as AnalyticsWindow;
    analytics[disabledKey] = !isPublicPage(pathname);
    if (analytics[disabledKey]) {
      previousPage.current = null;
      return;
    }

    const pageLocation = new URL(pathname, productionOrigin);
    if (previousPage.current === pageLocation.href) return;

    if (!analytics.gtag) {
      const dataLayer = analytics.dataLayer ??= [];
      analytics.gtag = function () { dataLayer.push(arguments); };
      analytics.gtag('js', new Date());
      // Keep GA4's history-based page views disabled for this stream.
      analytics.gtag('config', measurementId, { send_page_view: false });

      const incoming = new URLSearchParams(window.location.search);
      for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content', 'gclid']) {
        const value = incoming.get(key);
        if (value) pageLocation.searchParams.set(key, value);
      }
    }

    analytics.gtag('event', 'page_view', {
      page_location: pageLocation.href,
      page_title: document.title,
      page_referrer: previousPage.current ?? document.referrer.split(/[?#]/, 1)[0],
      send_to: measurementId,
    });
    previousPage.current = new URL(pathname, productionOrigin).href;
  }, [isReady, pathname]);

  return isPublicPage(pathname) && process.env.NODE_ENV === 'production' ? (
    <Script id="google-analytics-loader" strategy="afterInteractive">
      {`if (location.origin === ${JSON.stringify(productionOrigin)} && !location.pathname.match(/^\\/admin(?:\\/|$)/i)) {
        var gaScript = document.createElement('script');
        gaScript.async = true;
        gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=${measurementId}';
        document.head.appendChild(gaScript);
      }`}
    </Script>
  ) : null;
}
