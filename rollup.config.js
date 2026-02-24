import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import terser from '@rollup/plugin-terser';
import css from 'rollup-plugin-css-only';

export default [
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.js',
      format: 'umd',
      name: 'VPlayer',
      sourcemap: true,
    },
    plugins: [resolve(), commonjs(), css({ output: 'vplayer.css' })],
  },
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.min.js',
      format: 'umd',
      name: 'VPlayer',
    },
    plugins: [resolve(), commonjs(), css({ output: false }), terser()],
  },
  {
    input: 'src/index.js',
    output: {
      file: 'dist/vplayer.esm.js',
      format: 'es',
      sourcemap: true,
    },
    plugins: [resolve(), commonjs(), css({ output: false })],
  },
];
