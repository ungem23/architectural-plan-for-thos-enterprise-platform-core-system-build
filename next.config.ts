import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Prevent blank/broken previews when the page is opened via 127.0.0.1
  // (or other local hosts) while Next serves from localhost.
  allowedDevOrigins: ['127.0.0.1', 'localhost', '172.30.0.2'],
};

export default nextConfig;
