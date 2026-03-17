import path from "path"
import nextEnv from "@next/env"

const { loadEnvConfig } = nextEnv
loadEnvConfig(path.resolve(process.cwd(), "../.."))

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
