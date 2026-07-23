import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

// ScriptedDriver reads fixture JSON via fs.readFileSync at runtime (not a static import), so
// Vite's bundler never sees them as build inputs and never copies them into the output — and
// electron-vite empties out/main/ on every build (including each dev-mode rebuild), so this
// must run as a build hook, not a one-off pre/post npm script (verified: a pre-copied file does
// not survive a build). closeBundle fires after every build, dev rebuild included.
function copyFixturesPlugin() {
  return {
    name: 'copy-fixtures',
    closeBundle() {
      const srcDir = path.resolve(__dirname, 'src/main/drivers/fixtures')
      const outDir = path.resolve(__dirname, 'out/main/drivers/fixtures')
      fs.mkdirSync(outDir, { recursive: true })
      for (const file of fs.readdirSync(srcDir)) {
        fs.copyFileSync(path.join(srcDir, file), path.join(outDir, file))
      }
    }
  }
}

export default defineConfig({
  main: { build: { outDir: 'out/main' }, plugins: [copyFixturesPlugin()] },
  preload: { build: { outDir: 'out/preload' } },
  renderer: {
    root: 'src/renderer',
    build: { outDir: 'out/renderer' },
    plugins: [react()]
  }
})
