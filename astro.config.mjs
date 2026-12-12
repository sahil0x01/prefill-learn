// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import cloudflare from '@astrojs/cloudflare';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { codeFrame } from './src/lib/code-frame.mjs';

const PREACT_DEPS = ['preact', 'preact/hooks', 'preact/jsx-runtime', 'preact/devtools', 'preact/debug'];

// Every page is prerendered to static HTML and served from Workers Static
// Assets. The Cloudflare adapter stays so a route can opt into on-demand
// rendering later with `export const prerender = false`.
export default defineConfig({
  // Used for canonical and Open Graph URLs.
  site: 'https://learn.prefill.here',
  // URLs from the old course/library layout. Nothing was published under
  // them, so the index routes are enough.
  redirects: {
    '/subjects': '/',
    '/courses': '/',
    '/library': '/',
    '/concepts': '/',
    '/labs': '/',
    '/widgets': '/',
    '/glossary': '/',
    '/graph': '/',
    '/review': '/',
    '/updates': '/',
    '/bibliography': '/papers/',
    '/search': '/',
    '/notes': '/',
    '/projects': '/',
    '/paths': '/',
  },
  // `compile` optimizes images at build time, and sessions are off, so the
  // Worker needs no KV namespace or Images binding.
  adapter: cloudflare({ imageService: 'compile' }),
  session: false,
  // Preact is kept for interactive figures inside lessons (a `.tsx`
  // component with `client:visible`).
  integrations: [mdx(), preact()],
  vite: {
    // In dev, Workers' module runner can load a second copy of preact for
    // preact/hooks, which breaks hooks during SSR ("reading '__H'").
    resolve: { dedupe: ['preact', 'preact/hooks', 'preact/compat'] },
    optimizeDeps: { include: PREACT_DEPS },
    environments: { ssr: { optimizeDeps: { include: PREACT_DEPS } } },
  },
  markdown: {
    // Light and dark token sets; global.css picks one with [data-theme].
    shikiConfig: {
      themes: { light: 'github-light-high-contrast', dark: 'github-dark' },
      defaultColor: false,
      // Wraps every code block in a frame with its file name or language
      // and a Copy button. ```rust title="src/main.rs"
      transformers: [codeFrame()],
    },
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
