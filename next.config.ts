import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Bundle the CommonJS sanitizer and its ESM parser for the Vercel runtime.
  transpilePackages: ['sanitize-html', 'htmlparser2'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.publit.io',
      },
      {
        protocol: 'https',
        hostname: 'webcdn2.ebook.hyread.com.tw',
      },
    ],
  },
};

export default nextConfig;
