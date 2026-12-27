// @vitest-environment jsdom
import {test,expect,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {useState} from 'react'
import {defaultUISettings} from '../src/core/preferences'
import {updateTypography} from '../src/core/typography'
import {TypographySettings} from '../src/ui/TypographySettings'
afterEach(cleanup)
test('four groups, live rank preview, scoped resets and independent spacing',()=>{
 function Harness(){const [ui,set]=useState(defaultUISettings);return <TypographySettings ui={ui} onUI={p=>set(u=>({...u,...p}))} onTypography={patch=>set(u=>({...u,typography:updateTypography(u.typography,patch)}))} projects={[{id:'p',name:'Project'}]} workspaces={[{id:'w',name:'Workspace',kind:'Canvas',createdAt:0,forkOf:null}]} activeWorkspaceId="w" membership={{w:'p'}}/>}
 const r=render(<Harness/>)
 expect(r.getAllByRole('heading',{level:2}).map(h=>h.textContent)).toEqual(['Type scale','Text roles','Special','Spatial rhythm'])
 const preview=()=>r.getByLabelText('Typography preview')
 const heading=()=>preview().querySelector<HTMLElement>('[data-text-role=heading]')!
 expect(heading().style.fontSize).toBe('37px')
 fireEvent.change(r.getByLabelText('Canvas text size'),{target:{value:'16'}})
 expect(heading().style.fontSize).toBe('42px')
 fireEvent.change(r.getByLabelText('Role opacity'),{target:{value:'0.8'}})
 expect(heading().style.getPropertyValue('--role-opacity')).toBe('0.8')
 expect((r.getByLabelText('Allow inline formatting') as HTMLInputElement).checked).toBe(false)
 fireEvent.change(r.getByLabelText('Style scope'),{target:{value:'w'}})
 fireEvent.change(r.getByLabelText('Role size override'),{target:{value:'30'}})
 expect(heading().style.fontSize).toBe('30px')
 fireEvent.click(r.getByRole('button',{name:'Reset workspace styles'}))
 expect(heading().style.fontSize).toBe('42px')
 const quote=()=>preview().querySelector('[data-text-role=quotation]')
 expect(quote()?.getAttribute('data-pastel')).toBe('true')
 fireEvent.click(r.getByLabelText('Pastel treatments'))
 expect(quote()?.hasAttribute('data-pastel')).toBe(false)
 fireEvent.change(r.getByLabelText('Spacing project'),{target:{value:'p'}})
 fireEvent.change(r.getByLabelText('Heading to Body copy gap'),{target:{value:'34'}})
 expect(preview().querySelector<HTMLElement>('[data-preview-role=body]')?.style.marginTop).toBe('34px')
 fireEvent.click(r.getByRole('button',{name:'Reset project spacing'}))
 expect(preview().querySelector<HTMLElement>('[data-preview-role=body]')?.style.marginTop).toBe('13px')
})
