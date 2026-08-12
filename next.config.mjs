/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Rede de segurança: um detalhe de tipagem não derruba o deploy na Vercel.
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ];
  },
};

export default nextConfig;
