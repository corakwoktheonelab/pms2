const path = require('path');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(path.resolve(process.cwd(), '../../..'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:31001',
  },
};

module.exports = nextConfig;
