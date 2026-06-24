import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

// CSS Cascade Layers (@layer) are not supported by WebViews older than
// Chromium 99. Tailwind v4 wraps its generated rules in @layer
// properties/theme/base/components/utilities, so on an old WebView the
// browser silently drops EVERY one of them — leaving only user CSS and
// the @import / @keyframes / @property rules visible. To work around
// this, we post-process the built CSS to flatten @layer blocks by
// unwrapping their contents to the top level.
function flattenCssLayers(): Plugin {
  return {
    name: 'flatten-css-layers',
    enforce: 'post',
    generateBundle(_options, bundle) {
      console.log('[flatten-css-layers] hook running, files:', Object.keys(bundle).map(k => `${bundle[k].type}:${k}`).slice(0, 10));
      for (const file of Object.values(bundle)) {
        console.log('[flatten-css-layers] checking', file.fileName, 'type=', file.type, 'isString=', typeof file.source === 'string', 'endsWithCss=', file.fileName.endsWith('.css'));
        if (file.type !== 'asset' || typeof file.source !== 'string' || !file.fileName.endsWith('.css')) {
          continue;
        }
        let css = file.source;
        console.log('[flatten-css-layers] before layer count:', (css.match(/@layer/g) || []).length);
        console.log('[flatten-css-layers] first 250:', css.slice(0, 250));
        console.log('[flatten-css-layers] first @layer at idx:', css.indexOf('@layer'));
        // Unwrap `@layer foo { ... }` by removing the @layer wrapper but
        // keeping its inner contents. Use a simple balanced-brace parse
        // because the CSS is minified and may contain nested braces.
        let result = '';
        let i = 0;
        while (i < css.length) {
          // Find the next @layer block — may not be at position 0 (e.g. CSS comments precede it)
          const remaining = css.slice(i);
          const layerIdx = remaining.search(/@layer\s+[^{]*\{/);
          if (layerIdx === -1) {
            result += remaining;
            break;
          }
          // Emit everything before this @layer
          result += remaining.slice(0, layerIdx);
          const blockStart = i + layerIdx;
          const layerLen = remaining.slice(layerIdx).match(/^@layer\s+[^{]*\{/)![0].length;
          const bodyStart = blockStart + layerLen; // index right after the opening {
          // Find matching close brace, accounting for nested braces
          let depth = 1;
          let j = bodyStart;
          while (j < css.length && depth > 0) {
            if (css[j] === '{') depth++;
            else if (css[j] === '}') depth--;
            j++;
          }
          // Emit the inner contents (skipping the @layer wrapper)
          result += css.slice(bodyStart, j - 1);
          i = j;
        }
        file.source = result;
        console.log('[flatten-css-layers] after layer count:', (result.match(/@layer/g) || []).length);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), flattenCssLayers()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify-file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
