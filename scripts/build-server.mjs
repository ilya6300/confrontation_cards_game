import { build } from 'esbuild';

const stubAssetPlugin = {
  name: 'stub-static-assets',
  setup(pluginBuild) {
    pluginBuild.onLoad(
      { filter: /\.(png|jpe?g|webp|gif|svg|css|mp3|ogg|wav)$/i },
      () => ({
        contents: 'export default "";',
        loader: 'js',
      })
    );
  },
};

await build({
  entryPoints: ['server.ts'],
  outfile: 'dist/server.js',
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: false,
  plugins: [stubAssetPlugin],
});

console.log('Server bundle built -> dist/server.js');
