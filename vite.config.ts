import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { schoolData } from './build/schoolData.ts';

const csp = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://tiles.openfreemap.org",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

// GitHub Pages cannot send custom headers, so the policy goes in a <meta> tag.
// Build only: the dev server relies on inline scripts and a websocket.
const cspPlugin: Plugin = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
      injectTo: 'head-prepend',
    },
  ],
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), schoolData(), cspPlugin],
});
