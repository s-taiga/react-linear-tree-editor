import css from 'rollup-plugin-import-css';
import peerDepsExternal from 'rollup-plugin-peer-deps-external';
import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import replace from '@rollup/plugin-replace';
import typescript from '@rollup/plugin-typescript';
import del from 'rollup-plugin-delete';

export default {
  input: 'src/lib.ts', // ビルドのエントリーポイント
  output: [
    {
      // esmodule
      file: 'dist/bundle.esm.js', // 出力ファイル名
      format: 'esm',
      sourcemap: true,
    },
  ],
  plugins: [
    del({ targets: 'dist/*' }),
    css({ output: 'bundle.css' }),
    peerDepsExternal(),
    resolve(),
    commonjs(),
    replace({
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
      preventAssignment: true,
    }),
    typescript({
      tsconfig: 'tsconfig.app.json',  // TypeScriptの設定(viteの設定ファイルを読み込む)
      compilerOptions: { // 上記設定ファイルから一部設定を変更する
        outDir: "dist",
        declaration: true, // 型定義ファイルを作成する
        declarationDir: "dist",
        allowImportingTsExtensions: false,
      },
      exclude : [ // 対象外ファイル
        "node_modules",
        "dist",
        "build",
        "src/main.tsx",
        "src/App.tsx",
      ]
    }),
  ],
};
