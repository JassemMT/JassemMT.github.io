// Builds the two bundles the static site loads. Run `npm install && npm run build` in ui/
// after changing anything in ui/src; the output in assets/ui/ is committed.
import { build } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const outDir = '../assets/ui'
const shared = { configFile: false, logLevel: 'error', publicDir: false }
const define = { 'process.env.NODE_ENV': '"production"' }

// motion.js — classic script, window.Motion. Loaded before app.js.
await build({
  ...shared,
  define,
  build: { outDir, emptyOutDir: false, lib: { entry: 'src/motion.js', formats: ['iife'], name: 'Motion', fileName: () => 'motion.js' } },
})

// glass.js + glass.css — classic script, added by app.js once the page has loaded.
await build({
  ...shared,
  define,
  plugins: [tailwindcss()],
  build: { outDir, emptyOutDir: false, lib: { entry: 'src/glass.tsx', formats: ['iife'], name: 'JassemGlass', fileName: () => 'glass.js', cssFileName: 'glass' } },
})
