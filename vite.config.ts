import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Also create a 100% self-contained single-file HTML (standalone-index.html)
          // in public/ and dist/ so the user can download a single index.html directly
          // on their phone and import it into WebToApp's HTML or Frontend mode.
          try {
            const indexHtmlPath = path.resolve(distDir, 'index.html');
            if (fs.existsSync(indexHtmlPath)) {
              let html = fs.readFileSync(indexHtmlPath, 'utf-8');

              // Inline CSS files
              html = html.replace(
                /<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g,
                (match, href) => {
                  const cleanRel = href.replace(/^\.?\//, '');
                  const cssFilePath = path.resolve(distDir, cleanRel);
                  if (fs.existsSync(cssFilePath)) {
                    const cssContent = fs.readFileSync(cssFilePath, 'utf-8');
                    return `<style>\n${cssContent}\n</style>`;
                  }
                  return match;
                }
              );

              // Inline JS bundle files
              html = html.replace(
                /<script[^>]+src="([^"]+)"[^>]*><\/script>/g,
                (match, src) => {
                  const cleanRel = src.replace(/^\.?\//, '');
                  const jsFilePath = path.resolve(distDir, cleanRel);
                  if (fs.existsSync(jsFilePath)) {
                    const jsContent = fs
                      .readFileSync(jsFilePath, 'utf-8')
                      .replace(/<\/script>/gi, '<\\/script>');
                    return `<script type="module">\n${jsContent}\n</script>`;
                  }
                  return match;
                }
              );

              const publicDir = path.resolve(__dirname, 'public');
              if (!fs.existsSync(publicDir)) {
                fs.mkdirSync(publicDir, {recursive: true});
              }
              fs.writeFileSync(path.resolve(publicDir, 'standalone-index.html'), html, 'utf-8');
              fs.writeFileSync(path.resolve(distDir, 'standalone-index.html'), html, 'utf-8');
            }
          } catch {
            // Ignore errors during standalone bundle generation
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
