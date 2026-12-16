import { registerHooks } from 'node:module';

let registered = false;

export function registerAssetStubs(): void {
  if (registered) return;
  registered = true;
  if (typeof registerHooks !== 'function') return;

  registerHooks({
    load(url, context, nextLoad) {
      if (/\.(png|jpe?g|webp|gif|svg|css)(\?.*)?$/i.test(url)) {
        return {
          format: 'module',
          shortCircuit: true,
          source: 'export default "";',
        };
      }
      return nextLoad(url, context);
    },
  });
}

registerAssetStubs();
