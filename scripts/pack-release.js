// Versions packages with Nx and packs those with a new version, as versions are kept in git tags and not in the repository.
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'

const run = (command, args, options) =>
  execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    ...options,
  }).trim()

// `beta` for prereleases
const preid = process.env.RELEASE_PREID

execFileSync(
  'pnpm',
  [
    'exec',
    'nx',
    'release',
    '--skip-publish',
    ...(preid ? ['--preid', preid] : []),
  ],
  { stdio: 'inherit' },
)

const getReleasedVersion = (name) =>
  run('git', [
    '-c',
    'versionsort.suffix=-', // sorts prereleases before their release
    'tag',
    '--list',
    `${name}@*`,
    '--merged=HEAD',
    '--sort=-version:refname',
  ])
    .split('\n')
    .map((tag) => tag.slice(name.length + 1))
    .find((version) => preid || !version.includes('-'))

const packages = readdirSync('packages').map((name) => {
  const directory = `packages/${name}`
  const manifest = JSON.parse(readFileSync(`${directory}/package.json`, 'utf8'))
  const committed = JSON.parse(
    run('git', ['show', `HEAD:${directory}/package.json`]),
  )
  const isReleased = manifest.version !== committed.version
  const version = isReleased
    ? manifest.version
    : getReleasedVersion(manifest.name)

  return { directory, isReleased, name: manifest.name, version }
})

const target = resolve('release')
rmSync(target, { force: true, recursive: true })
mkdirSync(target)

const releases = packages
  .filter(({ isReleased }) => isReleased)
  .map(({ directory, name, version }) => {
    const tarball = `${name.replace('@', '').replace('/', '-')}-${version}.tgz`
    run('pnpm', ['pack', '--pack-destination', target], { cwd: directory })

    const { dependencies = {} } = JSON.parse(
      run('tar', ['xzOf', `${target}/${tarball}`, 'package/package.json']),
    )

    // a wrong range would install fine, but bring outdated presets
    for (const dependency of packages) {
      const range = dependencies[dependency.name]

      if (range && range !== `^${dependency.version}`) {
        throw new Error(
          `${name} depends on ${dependency.name}@${range} instead of ^${dependency.version}`,
        )
      }
    }

    const changelog = `${directory}/CHANGELOG.md`

    return {
      channel: preid || 'latest',
      notes: existsSync(changelog) ? readFileSync(changelog, 'utf8') : '',
      tag: `${name}@${version}`,
      tarball,
    }
  })

writeFileSync(`${target}/releases.json`, JSON.stringify(releases, null, 2))
console.log(releases.map(({ tag }) => tag).join('\n') || 'nothing to release')
