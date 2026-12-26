import { createRequire } from 'node:module';
import { cloudflare } from '@cloudflare/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  environments: {
    ssr: {
      // tr46 (mongodb -> whatwg-url -> tr46) calls `require("punycode/")` to load the
      // punycode npm package instead of the Node built-in. Vite's dev dependency
      // optimizer treats it as the built-in and leaves a bare `require()`, which
      // crashes the Workers runtime at startup. Resolve it to the npm package.
      optimizeDeps: {
        rolldownOptions: {
          plugins: [
            {
              name: 'npm-punycode',
              resolveId(source, importer) {
                if (source === 'punycode/' && importer) {
                  return createRequire(importer).resolve('punycode/');
                }
              },
            },
          ],
        },
      },
    },
  },
  plugins: [cloudflare()],
});
