import type {ReactNode} from 'react'
import type {GeneralPreferences} from '../core/generalPreferences'
import {normalizeGeneral} from '../core/generalPreferences'
import type {Workspace} from '../core/types'
import type {Navigation} from '../core/commands'
import {SettingSelect} from './t3/SettingSelect'
import {Switch} from './t3/switch'
import {Input} from './t3/input'
type Row={category:'General';title:string;description:string;control:ReactNode;reset:()=>void;changed:boolean}
export function generalRows(p:GeneralPreferences,change:(next:GeneralPreferences)=>void,workspaces:Workspace[],projects:Navigation['projects']):Row[]{
 const defaults=normalizeGeneral(null)
 const set=<K extends keyof GeneralPreferences,>(key:K,value:GeneralPreferences[K])=>change({...p,[key]:value})
 const row=<K extends keyof GeneralPreferences,>(key:K,title:string,description:string,control:ReactNode):Row=>({category:'General',title,description,control,changed:p[key]!==defaults[key],reset:()=>set(key,defaults[key])})
 const choice=<K extends keyof GeneralPreferences,>(key:K,label:string,options:{value:string;label:string}[])=><SettingSelect label={label} value={String(p[key]??'')} options={options.some(o=>o.value===String(p[key]??''))?options:[{value:String(p[key]),label:'Unavailable · use fallback'},...options]} onChange={v=>set(key,(v===''?null:v) as GeneralPreferences[K])}/>
 const targets=(list:{id:string;name:string}[],fallback:string)=>[{value:'',label:fallback},...list.map(x=>({value:x.id,label:x.name}))]
 const options=(pairs:[string,string][])=>pairs.map(([value,label])=>({value,label}))
 return [
 row('startup','Open on startup','Choose the existing workspace to open when the library loads.',choice('startup','Open on startup',options([['last','Last workspace'],['workspace','Specific workspace'],['project','Specific project']]))),
 row('startupWorkspaceId','Startup workspace','Used when opening a specific workspace; otherwise the last live workspace is used.',choice('startupWorkspaceId','Startup workspace',targets(workspaces,'Last workspace'))),
 row('startupProjectId','Startup project','Open the most recent live workspace in this project.',choice('startupProjectId','Startup project',targets(projects,'Last workspace'))),
 row('defaultKind','New workspace type','Preselect the type in the new workspace dialog.',choice('defaultKind','New workspace type',options([['Canvas','Canvas'],['Universe','Universe']]))),
 row('defaultProjectId','New workspace project','Preselect a project; explicit choices in the dialog take precedence.',choice('defaultProjectId','New workspace project',targets(projects,'Current project / none'))),
 row('defaultName','New workspace name','Optional initial name in the new workspace dialog.',<Input aria-label="New workspace name" value={p.defaultName} maxLength={200} placeholder="No default" onChange={e=>set('defaultName',e.target.value)}/>),
 row('captureWorkspaceId','Capture destination','Default for capture commands, not explicit placement or drop on a canvas.',choice('captureWorkspaceId','Capture destination',targets(workspaces,'Active workspace'))),
 row('restoreCamera','Restore canvas camera','Restore saved camera positions when the library opens.',<Switch aria-label="Restore canvas camera" checked={p.restoreCamera} onCheckedChange={v=>set('restoreCamera',v)}/>),
 row('startupPanel','Panel on startup','Use the existing sidebar or thread details controls.',choice('startupPanel','Panel on startup',options([['remember','Remember last panel'],['sidebar','Sidebar'],['details','Thread details'],['neither','Neither']]))),
 row('externalLinks','Open external links','Use existing image/video previews where supported, or open in the browser. Workspace references remain internal.',choice('externalLinks','Open external links',options([['preview','Preview when available'],['browser','Browser']]))),
 ]
}
