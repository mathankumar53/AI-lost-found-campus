/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Bypass typechecking in the build worker
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
