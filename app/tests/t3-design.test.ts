import {readFileSync} from 'node:fs'
import {expect,test} from 'vitest'
const tokens=readFileSync(new URL('../src/ui/tokens.css',import.meta.url),'utf8')
const css=readFileSync(new URL('../src/ui/theme.css',import.meta.url),'utf8')
test('T3 sidebar has independent hover, pressed and selected surface roles',()=>{
  for(const role of ['hover','active','selected']) expect(tokens).toContain('--sidebar-row-'+role+':')
  expect(css).toContain('background:var(--sidebar-row-selected)')
  expect(css).toContain('background:var(--sidebar-row-hover)')
  expect(css).toContain('background:var(--sidebar-row-active)')
})
test('T3 palette uses native-titlebar-aware viewport placement and full-width footer',()=>{
  expect(css).toContain('max(min(25vh,calc(90vh - 420px * var(--app-zoom,1))),10vh,calc(52px * var(--app-zoom,1) + 8px))')
  expect(css).toContain('padding:10px var(--command-content-inset)')
})
