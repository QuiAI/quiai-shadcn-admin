import { readFileSync } from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'
import pkg from './package.json'
import { normalizeDependencies } from './src/features/about/logic'

function dependencyRows(dependencies?: Record<string, string>) {
  const resolved: Record<string, string> = {}
  for (const [name, specifier] of Object.entries(dependencies ?? {})) {
    if (!/^(workspace:|catalog:|latest$)/.test(specifier.trim())) continue
    try {
      const file = path.resolve(__dirname, 'node_modules', name, 'package.json')
      const { version } = JSON.parse(readFileSync(file, 'utf8')) as { version?: string }
      if (typeof version === 'string') resolved[name] = version
    } catch {
      // An optional workspace package may be absent from this installation.
    }
  }
  return normalizeDependencies(dependencies, resolved)
}

function githubUrl({
  name,
  repository,
}: {
  name?: string
  repository?: string | { url?: string }
}) {
  const url = typeof repository === 'string' ? repository : repository?.url
  // This project's manifest currently omits repository. README.md identifies the owner.
  const repo = url ?? (name && `https://github.com/QuiAI/${name}`)
  const publicUrl = repo?.replace(/^git\+/, '').replace(/\.git$/, '')
  if (publicUrl && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(publicUrl)) return publicUrl
}

// Only ship public display fields, with one timestamp per build.
const about = {
  version: pkg.version,
  builtAt: new Date().toISOString(),
  github: githubUrl(pkg),
  preview: 'https://quiteer-shadcn-admin.vercel.app',
  dependencies: dependencyRows(pkg.dependencies),
  devDependencies: dependencyRows(pkg.devDependencies),
}

export default defineConfig({
  define: { __ABOUT__: JSON.stringify(about) },
  plugins: [
    react(),
    tailwindcss(),
    svgr({
      svgrOptions: {
        icon: true,
        svgo: true,
        svgoConfig: {
          plugins: [{ name: 'convertColors', params: { currentColor: true } }],
        },
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '127.0.0.1',
  },
  preview: {
    host: '127.0.0.1',
  },
})
