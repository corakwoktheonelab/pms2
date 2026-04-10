import fs from "node:fs"
import path from "node:path"
import process from "node:process"

const repoRoot = path.resolve(process.cwd(), "../..")

for (const envFile of [".env.local", ".env"]) {
  const fullPath = path.join(repoRoot, envFile)
  if (fs.existsSync(fullPath)) {
    process.loadEnvFile(fullPath)
  }
}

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
