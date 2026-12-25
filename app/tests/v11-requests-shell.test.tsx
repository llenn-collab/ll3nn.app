// @vitest-environment jsdom
import {test,expect,vi} from 'vitest'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {openLibrary} from '../src/core/library'
import {AgentService} from '../src/core/agents'
import {execute,type Command} from '../src/core/commands'
import {textDocument} from '../src/core/types'
import type {ComponentProps} from 'react'
import type {Workspace} from '../src/ui/Workspace'

vi.mock('../src/ui/Workspace',()=>({
 Workspace:({view,camera,selected,onSelect,onCamera}:ComponentProps<typeof Workspace>)=>
  <button data-testid="canvas" onClick={()=>{onSelect([view.placements[0].id]);onCamera({x:55,y:-80,scale:2})}}>
   {JSON.stringify({id:view.id,camera,selected})}
  </button>
}))

test('shell restores selection and camera, counts batches immediately, jumps and returns across workspaces',()=>{
 const l=openLibrary(':memory:')
 try{
  const a=l.createWorkspace('Canvas','Original'),b=l.createWorkspace('Canvas','Destination')
  l.setSetting('activeWorkspace',a.id)
  l.add(a.id,{x:0,y:0,width:120},textDocument('previous selection'))
  const svc=new AgentService(l),g=svc.grant('Writer',[b.id],'Create')
  svc.dispatch(g.token,{type:'submit',requestId:'captures',title:'Captures',workspaceId:b.id,changes:['x','y'].map(id=>({id,operation:'add' as const,geometry:{x:0,y:0,width:180},content:textDocument(id),dependencies:[]}))})
  vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}))
  vi.stubGlobal('ResizeObserver',class{observe(){} disconnect(){} unobserve(){}})
  vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c),knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})})
  const ui=render(<Shell/>)
  const button=()=>ui.getByRole('button',{name:'Requests'})
  const canvas=()=>ui.getByTestId('canvas').textContent!
  fireEvent.click(ui.getByTestId('canvas'))
  const original=canvas()
  expect(button().textContent).toContain('1')
  fireEvent.click(button())
  fireEvent.click(ui.getByText('Return to canvas'))
  expect(canvas()).toBe(original)
  fireEvent.click(button())
  fireEvent.click(ui.getByRole('button',{name:/Captures.*pending/}))
  fireEvent.click(ui.getByText('Accept selected (2)'))
  expect(button().querySelector('.notification-count')).toBeNull()
  fireEvent.click(ui.getByText('Jump to accepted material'))
  expect(JSON.parse(canvas())).toMatchObject({id:b.id,selected:l.readWorkspace(b.id).placements.map(p=>p.id)})
  fireEvent.click(ui.getByText('Original'))
  expect(canvas()).toBe(original)
 }finally{cleanup();vi.unstubAllGlobals();l.close()}
})
