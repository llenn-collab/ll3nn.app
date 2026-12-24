// Label the macOS bundle without changing the executable, bundle identifier,
// productName, or Electron user-data identity.
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { version } = require('../package.json')
if (process.platform !== 'darwin') process.exit(0)
if (!/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?$/.test(version)) throw new Error('Invalid package version')
const output = path.resolve(__dirname, '..', 'out', 'll3nn-darwin-' + process.arch)
const source = path.join(output, 'll3nn.app')
const label = 'll3nn v' + version
const target = path.join(output, label + '.app')
const plist = bundle => path.join(bundle, 'Contents', 'Info.plist')
const read = (bundle, key) => execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Print :' + key, plist(bundle)], {encoding:'utf8'}).trim()
const verify = bundle => execFileSync('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle], {stdio:'inherit'})
if (!fs.existsSync(source)) {
  if (!fs.existsSync(target) || read(target, 'CFBundleDisplayName') !== label || read(target, 'CFBundleShortVersionString') !== version) throw new Error('Expected macOS package not found')
  verify(target)
} else {
  if (fs.existsSync(target)) throw new Error('Versioned bundle already exists; refusing to overwrite')
  if (read(source, 'CFBundleShortVersionString') !== version) throw new Error('Bundle version does not match package.json')
  const stage = fs.mkdtempSync(path.join(output, '.version-label-'))
  const staged = path.join(stage, label + '.app')
  try {
    execFileSync('/usr/bin/ditto', [source, staged])
    const name = read(staged, 'CFBundleName')
    const identifier = read(staged, 'CFBundleIdentifier')
    const executable = read(staged, 'CFBundleExecutable')
    execFileSync('/usr/libexec/PlistBuddy', ['-c', 'Set :CFBundleDisplayName ' + label, plist(staged)])
    execFileSync('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', staged], {stdio:'inherit'})
    verify(staged)
    if (read(staged, 'CFBundleDisplayName') !== label ||
        read(staged, 'CFBundleName') !== name ||
        read(staged, 'CFBundleIdentifier') !== identifier ||
        read(staged, 'CFBundleExecutable') !== executable) throw new Error('Bundle identity changed unexpectedly')
    fs.renameSync(staged, target)
    // Only retire the unversioned generated duplicate after verifying the named copy.
    fs.rmSync(source, {recursive:true})
  } finally {
    fs.rmSync(stage, {recursive:true,force:true})
  }
}
console.log('Versioned package: ' + target)
