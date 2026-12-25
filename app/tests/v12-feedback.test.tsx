// @vitest-environment jsdom
import {test,expect,vi,afterEach} from 'vitest'
import {render,fireEvent,cleanup,within} from '@testing-library/react'
import {Shell} from '../src/ui/Shell'
import {openLibrary} from '../src/core/library'
import {execute,type Command} from '../src/core/commands'
import {defaultShortcuts} from '../src/core/shortcuts'
import {AgentService} from '../src/core/agents'
import {textDocument} from '../src/core/types'
import {AgentRequests} from '../src/ui/AgentPanel'
vi.mock('../src/ui/Workspace',()=>({Workspace:()=> <div/>}))
afterEach(()=>{cleanup();vi.unstubAllGlobals()})
function setup(){const l=openLibrary(':memory:');const w=l.createWorkspace('Canvas','Example');vi.stubGlobal('matchMedia',()=>({matches:false,addEventListener(){},removeEventListener(){}}));vi.stubGlobal('ResizeObserver',class{observe(){} disconnect(){} unobserve(){}});vi.stubGlobal('ll3nn',{execute:(c:Command)=>execute(l,c),knowledgeStatus:async()=>({}),recoveryStatus:async()=>({backupFolder:true})});return {l,w}}
test('details shortcut is configurable and panels never open together',()=>{const {l}=setup();try{const r=render(<Shell/>);expect(defaultShortcuts).toHaveProperty('details','Mod+Shift+B');expect(r.queryByRole('button',{name:'Enter or exit fullscreen'})).toBeNull();fireEvent.keyDown(window,{key:'B',metaKey:true,shiftKey:true});expect(r.queryByLabelText('Sidebar')).toBeNull();expect(r.getByRole('button',{name:'Hide details'})).toBeTruthy();fireEvent.click(r.getByRole('button',{name:'Expand sidebar'}));expect(r.getByLabelText('Sidebar')).toBeTruthy();expect(r.getByRole('button',{name:'Show details'})).toBeTruthy()}finally{cleanup();l.close()}})
test('working shelf is below recent and above settled; card and save status use compact semantics',()=>{const {l,w}=setup();try{l.createWorkspace('Universe','Other');l.setSetting('activeWorkspace',w.id);const r=render(<Shell/>);const sidebar=r.getByLabelText('Sidebar');const working=within(sidebar).getByRole('list',{name:'Working'});const recent=within(sidebar).getByRole('list',{name:'Recent'});expect(recent.compareDocumentPosition(working)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();expect(within(working).getByText('Working')).toBeTruthy();expect(r.getByRole('status',{name:'Saved locally'}).textContent).toBe('');expect(r.container.querySelector('.breadcrumb')?.textContent).toContain('No project')}finally{cleanup();l.close()}})
test('requests support searching and filtering list without mutating batches',()=>{const {l,w}=setup();try{const s=new AgentService(l),g=s.grant('Writer',[w.id],'Create');for(const title of ['Alpha','Beta'])s.dispatch(g.token,{type:'submit',requestId:title,title,workspaceId:w.id,changes:[{id:'note',operation:'add',geometry:{x:0,y:0,width:200},content:textDocument(title),dependencies:[]}]});const r=render(<AgentRequests canResolve={()=>true} onClose={()=>{}} onResolved={()=>{}}/>);fireEvent.change(r.getByRole('searchbox',{name:'Search requests'}),{target:{value:'Alpha'}});expect(r.getByRole('button',{name:/Alpha.*pending/})).toBeTruthy();expect(r.queryByRole('button',{name:/Beta.*pending/})).toBeNull();expect(execute(l,{type:'agentRequests'}).length).toBe(2)}finally{cleanup();l.close()}})
import {workspaceStatus} from '../src/ui/workspaceStatus'
import {defaultUISettings,readUISettings,updateUISettings} from '../src/core/preferences'
import {validateRendererCommand} from '../src/core/commandBoundary'
test('mutual exclusion is enforced in stored preferences and existing bindings are preserved',()=>{
 const left=updateUISettings(defaultUISettings,{detailsOpen:true});expect(left).toMatchObject({detailsOpen:true,collapsed:true})
 expect(updateUISettings(left,{collapsed:false})).toMatchObject({detailsOpen:false,collapsed:false})
 const {details,...old}=defaultShortcuts;expect(readUISettings({shortcuts:{...old,focus:'Mod+Shift+B'} as typeof defaultUISettings.shortcuts}).shortcuts).toMatchObject({details:'',focus:'Mod+Shift+B'})
})
test('status semantics distinguish pending work, settled and actual wake time',()=>{const {l,w}=setup();try{
 const other=l.createWorkspace('Canvas','Other'),now=Date.now(),until=now+60000
 const n=execute(l,validateRendererCommand({type:'snoozeWorkspace',id:other.id,until}) as {type:'snoozeWorkspace';id:string;until:number})
 const state=(time:number)=>workspaceStatus(other,w.id,n.settled,n.visitedAt??{},[],[],n.snoozedUntil,time)
 expect(state(now).kind).toBe('snoozed');expect(state(until).kind).toBe('woke')
 expect(workspaceStatus(w,w.id,[],{},[],[]).kind).toBe('working')
 expect(workspaceStatus(other,w.id,[other.id],{},[],[]).kind).toBe('done')
 execute(l,{type:'activeWorkspace',id:other.id});expect(execute(l,{type:'navigation'}).snoozedUntil?.[other.id]).toBeUndefined()
 expect(()=>execute(l,{type:'snoozeWorkspace',id:w.id,until:now-1})).toThrow()
 }finally{l.close()}})
