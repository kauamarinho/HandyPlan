import esbuild from 'esbuild'

const observar = process.argv.includes('--watch')

const contexto = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  // O Obsidian fornece estes módulos em tempo de execução
  external: ['obsidian', 'electron', '@codemirror/*', '@lezer/*'],
  format: 'cjs',
  target: 'es2020',
  platform: 'browser',
  logLevel: 'info',
  sourcemap: observar ? 'inline' : false,
  minify: !observar,
  outfile: 'main.js',
})

if (observar) {
  await contexto.watch()
} else {
  await contexto.rebuild()
  await contexto.dispose()
}
