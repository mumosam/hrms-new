import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Image configuration
  images: {
    unoptimized: true,
    domains: ['static.readdy.ai'],
  },
  
  // Skip type checking during development (useful for quick dev)
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // Skip ESLint during development
  eslint: {
    ignoreDuringBuilds: true,
  },
  
  // React strict mode for better development
  reactStrictMode: true,
  
  // Webpack configuration to fix react-is issues
  webpack: (config) => {
    // Fix for react-is module resolution
    config.resolve.alias = {
      ...config.resolve.alias,
      'react-is': 'react-is',
    };
    return config;
  },
  
  // Allow access from other devices on the network
  allowedDevOrigins: ['10.190.12.251', 'localhost', '0.0.0.0'],
};

export default nextConfig;