import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Even if markup got past the app, the browser would refuse to run it: only
 * script files from this site may run, never inline code, and the page can't
 * send data anywhere. Builds only, because the dev server needs inline scripts.
 */
const contentSecurityPolicy: Plugin = {
  name: 'content-security-policy',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content: [
          "default-src 'none'",
          "script-src 'self'",
          "style-src 'self'",
          "font-src 'self' data:",
          "img-src 'self' data:",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; '),
      },
      injectTo: 'head-prepend',
    },
  ],
}

export default defineConfig({
  // Relative paths so the build works under any GitHub Pages sub-path.
  base: './',
  plugins: [react(), contentSecurityPolicy],
})
