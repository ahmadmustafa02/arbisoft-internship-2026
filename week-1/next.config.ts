import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Keep pdf-parse + transformers outside the Turbopack/webpack server bundle.
  serverExternalPackages: [
    'pdf-parse',
    'pdfjs-dist',
    '@napi-rs/canvas',
    '@xenova/transformers',
  ],
};

export default nextConfig;
