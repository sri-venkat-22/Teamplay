// Package a standalone Node release off the small instance. The only runtime
// dependency is ws, whose JS implementation works on both x64 and ARM.
import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const output = resolve('.ec2-build')
mkdirSync(output, { recursive: true })
const release = mkdtempSync(resolve(output, 'release-'))
const archive = resolve(output, 'teamplays.tar.gz')
try {
  await build({
    publicDir: false,
    build: {
      target: 'node22',
      ssr: 'server/index.ts',
      outDir: resolve(release, 'server'),
      rolldownOptions: { output: { entryFileNames: 'index.mjs' } },
    },
  })
  for (const dir of ['dist', 'node_modules/ws', 'licenses']) {
    cpSync(dir, resolve(release, dir), { recursive: true })
  }
  for (const name of ['react', 'react-dom', 'scheduler']) {
    cpSync('node_modules/' + name + '/LICENSE', resolve(release, 'licenses', name + '-LICENSE.txt'))
  }
  const manifest = { private: true, type: 'module', scripts: { start: 'node server/index.mjs' } }
  writeFileSync(resolve(release, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
  const tarOptions = process.platform === 'darwin' ? ['--no-xattrs'] : []
  execFileSync('tar', [...tarOptions, '-czf', archive, '.'], {
    cwd: release,
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  })
  console.log('EC2 release:', archive)
} finally {
  rmSync(release, { recursive: true, force: true })
}
