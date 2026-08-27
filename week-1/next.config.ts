import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Keep pdf-parse + worker outside the Turbopack/webpack server bundle so the
  // pdf.js worker file resolves from node_modules (needed for read_file on PDFs).
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist', '@napi-rs/canvas'],
};

export default nextConfig;
