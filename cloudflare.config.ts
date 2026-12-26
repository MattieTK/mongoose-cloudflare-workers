import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'mongodb-mongoose-workers',
    compatibilityDate: '2025-09-15',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: 'src/index.ts',
    observability: {
      enabled: true,
    },
    env: {
      // Local: .dev.vars. Production: `cf workers secrets update MONGODB_URI --worker mongodb-mongoose-workers`
      MONGODB_URI: bindings.secret(),
    },
  },
});
