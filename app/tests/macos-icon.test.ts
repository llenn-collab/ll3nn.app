import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from 'vitest'

const require = createRequire(import.meta.url)

test('Forge packages a valid custom macOS icon instead of the Electron default', () => {
  const { packagerConfig } = require('../forge.config.js')
  expect(packagerConfig.icon).toEqual(expect.any(String))
  const icon = readFileSync(packagerConfig.icon + '.icns')
  expect(icon.subarray(0, 4).toString('ascii')).toBe('icns')
  expect(icon.readUInt32BE(4)).toBe(icon.length)
  expect(icon.length).toBeGreaterThan(8)
})


test('native Icon Composer asset uses one system enclosure and a transparent original spiral layer', () => {
  const { packagerConfig } = require('../forge.config.js')
  const manifest = JSON.parse(readFileSync(packagerConfig.icon + '.icon/icon.json', 'utf8'))
  expect(manifest.supportedPlatforms ?? manifest['supported-platforms']).toEqual({ squares: 'shared' })
  expect(manifest.groups).toHaveLength(1)
  expect(manifest.groups[0].layers).toHaveLength(1)
  expect(manifest.groups[0].layers[0]['image-name']).toBe('spiral.png')
  const mark = readFileSync(packagerConfig.icon + '.icon/Assets/spiral.png')
  expect(mark.subarray(0, 8)).toEqual(Buffer.from([137,80,78,71,13,10,26,10]))
  expect(mark.readUInt32BE(16)).toBe(1024)
  expect(mark.readUInt32BE(20)).toBe(1024)
  expect(mark[25]).toBe(6) // RGBA layer, not a baked opaque tile
})
