import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const api = 'http://localhost:5080'

/**
 * Dev only: serves the user's own pictures from private/pokemon at /__skins/ (see docs/ui-design.md).
 * They are copyrighted, so they never go into public/, src/ or a build: `apply: 'serve'` keeps this plugin
 * out of `vite build`, and without skins.json the folder is ignored.
 */
function localSkins(): Plugin {
  const folder = fileURLToPath(new URL('../private/pokemon/', import.meta.url))
  const manifest = join(folder, 'skins.json')
  const picture = /^[\w-]+\.(png|webp|gif|jpe?g|svg)$/i
  const types: Record<string, string> = { png: 'image/png', webp: 'image/webp', gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml' }
  return {
    name: 'local-skins',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__skins/', (req, res) => {
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '').split('?')[0] ?? '')
        if (!existsSync(manifest)) {
          res.statusCode = 404
          res.end()
          return
        }
        if (name === 'list') {
          let skins: unknown = []
          try {
            skins = JSON.parse(readFileSync(manifest, 'utf8'))
          } catch {
            // A broken skins.json still shows the pictures, in free spots.
          }
          const files = readdirSync(folder).filter((file) => picture.test(file))
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ skins, files }))
          return
        }
        // Only a plain file name from this folder: no slashes, no "..".
        if (!picture.test(name) || !existsSync(join(folder, name))) {
          res.statusCode = 404
          res.end()
          return
        }
        res.setHeader('Content-Type', types[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-store')
        res.end(readFileSync(join(folder, name)))
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), localSkins()],
  server: {
    port: 5180,
    strictPort: true,
    proxy: { '/api': api, '/hangfire': api },
  },
  // Inlined fonts would be data: URLs, which the Content-Security-Policy blocks.
  build: { assetsInlineLimit: 0 },
  test: { environment: 'jsdom', restoreMocks: true },
})
