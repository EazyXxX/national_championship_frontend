import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
        port: '5000',
        pathname: '/uploads/**',
      },
      ...(process.env.NEXT_PUBLIC_IMAGE_HOST
        ? [
            {
              protocol: 'http' as const,
              hostname: process.env.NEXT_PUBLIC_IMAGE_HOST,
              pathname: '/uploads/**',
            },
            {
              protocol: 'https' as const,
              hostname: process.env.NEXT_PUBLIC_IMAGE_HOST,
              pathname: '/uploads/**',
            },
          ]
        : []),
    ],
  },
  reactStrictMode: true,
};

export default nextConfig;
