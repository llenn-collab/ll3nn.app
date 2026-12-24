import {test,expect} from 'vitest'
import {openLibrary} from '../src/core/library'
import {execute} from '../src/core/commands'
test('projects contain both workspace types without moving existing unassigned material',()=>{
 const l=openLibrary(':memory:');try{
 const a=execute(l,{type:'create',kind:'Canvas',name:'Existing'})
 const n=execute(l,{type:'createProject',name:'Research Lab'} as any) as any
 const p=n.projects[0]
 expect(p.name).toBe('Research Lab')
 expect(n.membership[a.id]).toBeUndefined()
 const b=execute(l,{type:'create',kind:'Universe',name:'Knowledge',projectId:p.id} as any) as any
 expect((execute(l,{type:'navigation'}) as any).membership[b.id]).toBe(p.id)
 expect((execute(l,{type:'moveWorkspaceProject',id:a.id,projectId:p.id} as any) as any).membership[a.id]).toBe(p.id)
 expect(()=>execute(l,{type:'moveWorkspaceProject',id:a.id,projectId:'missing'} as any)).toThrow()
 expect((execute(l,{type:'settleWorkspace',id:a.id,settled:true} as any) as any).settled).toContain(a.id)
 expect((execute(l,{type:'settleWorkspace',id:a.id,settled:false} as any) as any).settled).not.toContain(a.id)
 }finally{l.close()}
})
