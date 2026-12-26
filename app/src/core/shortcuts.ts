export const defaultShortcuts={
 search:'Mod+K',settings:'Mod+,',undo:'Mod+Z',redo:'Mod+Shift+Z',
 newWorkspace:'Mod+Shift+N',newText:'Mod+Shift+T',newTable:'Mod+Shift+J',
 newChecklist:'Mod+Shift+L',newCode:'Mod+Shift+E',group:'Mod+G',ungroup:'Mod+Shift+G',
 duplicate:'Mod+D',connect:'Mod+Shift+C',lock:'Mod+Shift+X',
 sidebar:'Mod+B',details:'Mod+Shift+B',review:'Mod+Shift+R',pull:'Mod+Shift+P',push:'Mod+Shift+U',focus:'Mod+Shift+F',
 fibonacciMovement:'Mod+Shift+I',trash:'Mod+Shift+Backspace',recovery:'Mod+Shift+H'
} as const
export type ShortcutId=keyof typeof defaultShortcuts
export type Shortcuts=Record<ShortcutId,string>
export const shortcutLabels:Record<ShortcutId,string>={search:'Search commands',settings:'Settings',undo:'Undo',redo:'Redo',newWorkspace:'New workspace',newText:'Add text',newTable:'Add table',newChecklist:'Add checklist',newCode:'Add code',group:'Group selected',ungroup:'Ungroup selected',duplicate:'Duplicate selected',connect:'Connect selected',lock:'Toggle selected locks',sidebar:'Toggle sidebar',details:'Toggle thread details',review:'Requests',pull:'Pull material',push:'Push material',focus:'Focus selected',fibonacciMovement:'Toggle Fibonacci movement',trash:'Move selected to Trash',recovery:'Commits and forks'}
const reserved=new Set(['Mod+A','Mod+C','Mod+V','Mod+X','Mod+Q','Mod+W','Mod+H','Mod+M','Mod+Tab','Mod+Shift+Tab','Mod+Space','Mod+Alt+Escape','Mod+Shift+D'])
export function normalizeShortcut(value:string){
 if(typeof value!=='string')throw new Error('Invalid shortcut')
 if(value==='')return ''
 const pieces=value.split('+').map(x=>x.trim()),key=pieces.pop()!,mods=new Set(pieces.map(p=>({meta:'Mod',cmd:'Mod',command:'Mod',ctrl:'Mod',mod:'Mod',option:'Alt',alt:'Alt',shift:'Shift'}[p.toLowerCase()]??p)))
 if(!mods.has('Mod'))throw new Error('A Command modifier is required')
 if(mods.size!==pieces.length||[...mods].some(m=>!['Mod','Alt','Shift'].includes(m)))throw new Error('Invalid shortcut modifiers')
 const normalized=key.length===1?key.toUpperCase():key
 if(!/^(?:[A-Z0-9,.;/\[\]'-]|Backspace|Delete|Enter|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(normalized))throw new Error('Invalid or reserved shortcut key')
 const chord=['Mod',...(mods.has('Alt')?['Alt']:[]),...(mods.has('Shift')?['Shift']:[]),normalized].join('+')
 if(reserved.has(chord))throw new Error('Reserved system or editing shortcut')
 return chord
}
export function updateShortcuts(old:Shortcuts,patch:Partial<Shortcuts>):Shortcuts{
 if(!patch||typeof patch!=='object'||Object.keys(patch).some(k=>!Object.hasOwn(defaultShortcuts,k)))throw new Error('Invalid shortcut setting')
 const result={...old}
 for(const k of Object.keys(patch) as ShortcutId[])result[k]=normalizeShortcut(patch[k]!)
 const used=new Map<string,ShortcutId>()
 for(const k of Object.keys(result) as ShortcutId[]){const chord=result[k];if(!chord)continue;if(used.has(chord))throw new Error('Shortcut conflict with '+shortcutLabels[used.get(chord)!]);used.set(chord,k)}
 return result
}
type Key={key:string;metaKey:boolean;ctrlKey:boolean;altKey:boolean;shiftKey:boolean}
export function matchShortcut(e:Key,chord:string){
 if(!chord||!(e.metaKey||e.ctrlKey))return false
 const key=e.key.length===1?e.key.toUpperCase():e.key
 return ['Mod',...(e.altKey?['Alt']:[]),...(e.shiftKey?['Shift']:[]),key].join('+')===chord
}
export const shortcutDisplay=(s:string)=>s.replace('Mod+','⌘').replace('Alt+','⌥').replace('Shift+','⇧').replace('Backspace','⌫')
