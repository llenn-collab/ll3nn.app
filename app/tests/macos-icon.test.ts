import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from 'vitest'

const require = createRequire(import.meta.url)

test('Forge packages a valid custom macOS icon instead of the Electron default', () => {
  const { packagerConfig } = require('../forge.config.js')
  expect(packagerConfig.icon).toEqual(expect.any(String))
  const icon = readFileSync(packagerConfig.icon)
  expect(icon.subarray(0, 4).toString('ascii')).toBe('icns')
  expect(icon.readUInt32BE(4)).toBe(icon.length)
  expect(icon.length).toBeGreaterThan(8)
})
