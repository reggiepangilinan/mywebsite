import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Handle trailing slashes consistently
  trailingSlash: false,
  
  images: {
    unoptimized: true, // Static images are pre-optimized in public/; Contentful images use images.ctfassets.net transforms ($0 Netlify Image CDN spend)
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ctfassets.net',
        port: '',
        pathname: '/**',
      },
    ],
  },
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },
  
  // Redirect handling for double slashes and trailing slashes
  async redirects() {
    return [
      // Handle double slashes in URLs (except for protocol://)
      {
        source: '/(.*)//(.*)',
        destination: '/$1/$2',
        permanent: true,
      },
      // Remove trailing slashes for all routes except root
      {
        source: '/((?!$).*?)/',
        destination: '/$1',
        permanent: true,
      }
    ];
  },
};

export default nextConfig;
