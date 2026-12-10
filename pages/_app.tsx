import type { AppProps } from 'next/app';
import GoogleAnalytics from 'components/googleAnalytics/GoogleAnalytics';
import MainLayout from 'layouts/MainLayout';

import 'styles/globals.css';
import 'styles/codepen-embed.css';
import 'styles/mermaid.css';
import 'styles/post-content.css';

const MyApp = ({ Component, pageProps }: AppProps) => (
  <>
    <MainLayout>
      <Component {...pageProps} />
    </MainLayout>
    <GoogleAnalytics />
  </>
);

export default MyApp;
