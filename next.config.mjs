import { PHASE_DEVELOPMENT_SERVER } from 'next/constants.js';

/** @type {import('next').NextConfig | ((phase: string) => import('next').NextConfig)} */
const nextConfig = (phase) => {
  const baseConfig = {
    experimental: {
      optimizePackageImports: ['lucide-react'],
    },
  };

  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return baseConfig;
  }

  return {
    ...baseConfig,
    output: 'export',
  };
};

export default nextConfig;
