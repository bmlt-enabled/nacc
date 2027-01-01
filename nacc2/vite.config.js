import { build, defineConfig } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const lib = {
  entry: resolve(__dirname, 'src/nacc.js'),
  name: 'NACC',
  formats: ['iife'],
  fileName: () => 'nacc.js',
};

/**
 * index.html loads the built nacc.js with a classic script tag. During `npm run dev`,
 * answer that request with a fresh in-memory bundle of src/ (the committed nacc.js is
 * not read or written), and reload the page whenever something in src/ changes.
 */
function serveFromSource() {
  const srcDir = resolve(__dirname, 'src');

  return {
    name: 'nacc-serve-from-source',
    apply: (_config, { command, isPreview }) => command === 'serve' && !isPreview,
    configureServer(server) {
      server.watcher.on('all', (_event, file) => {
        if (file.startsWith(srcDir)) server.ws.send({ type: 'full-reload' });
      });

      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/nacc.js') return next();
        try {
          const result = await build({
            configFile: false,
            root: __dirname,
            logLevel: 'warn',
            build: { lib, write: false, minify: false, sourcemap: 'inline' },
          });
          res.setHeader('Content-Type', 'text/javascript');
          res.setHeader('Cache-Control', 'no-store');
          res.end([result].flat()[0].output[0].code);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [serveFromSource()],
  build: {
    lib,
    outDir: '.',
    emptyOutDir: false,
  },
});
