const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'../../upgrade-handoff/T3 Code/T3-Code-Design-Kit')
const output=path.resolve(__dirname,'../reference/generated.json')
const familyNames=fs.readdirSync(root).filter(n=>/^\d\d-/.test(n)).sort()
const url=p=>p.split(path.sep).map(encodeURIComponent).join('/')
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const families=familyNames.map(name=>{
 const dir=path.join(root,name),inventory=path.join(dir,'component-inventory.json')
 const entries=fs.existsSync(inventory)?JSON.parse(fs.readFileSync(inventory,'utf8')):[]
 return {name,preview:fs.existsSync(path.join(dir,'index.html'))?'/kit/'+url(name)+'/index.html':null,catalog:fs.existsSync(path.join(dir,'component-catalog.html'))?'/kit/'+url(name)+'/component-catalog.html':null,components:entries.map(e=>({path:e.path,exports:e.exports??[],classes:e.classes??[]}))}
})
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):e.isFile()?[path.join(dir,e.name)]:[])}
const settingsRoot=path.join(root,'03-settings/original-source/apps/web/src')
const sourceFiles=walk(settingsRoot).filter(p=>/\.tsx?$/.test(p)&&!p.includes('.test.')&&!p.includes('.browser.'))
const settings=sourceFiles.map(file=>{
 const source=fs.readFileSync(file,'utf8'),snippets=[]
 // Literal source excerpt index, not a runtime evaluator. Full source links preserve computed choices.
 const re=/<(SettingsRow|SettingsSection|SelectItem|RadioItem|RadioGroupItem|ComboboxItem|MenuItem|DropdownMenuItem|option|Switch|Slider|ThemeLibrary|Keybinding\w*)\b/g
 for(const match of source.matchAll(re)){
  const start=match.index,line=source.slice(0,start).split('\n').length
  const end=Math.min(source.length,start+1800)
  snippets.push({tag:match[1],line,text:source.slice(start,end),truncated:end<source.length})
 }
 return {path:path.relative(root,file),url:'/kit/'+url(path.relative(root,file)),sha256:hash(source),snippets}
})
const recording=[
 ['0:00–0:54','General and maintenance: settings search, notifications, sidebar settings, confirmations, language/time format; select and toggle examples','GeneralSettings, SettingsPanels, settingsLayout, settingsSearch'],
 ['0:54–1:22','Appearance: System/Light/Dark, built-in theme collections, contrast, glass opacity','AppearanceSettingsPanel, ThemeSettings, ThemeWireframe, ThemePreviewCircles'],
 ['1:22–1:48','Sidebar row customization: layout dialog, drag reorder, row preview, field visibility','Sidebar row settings and related sidebar source'],
 ['1:48–2:13','Typography: font and size controls, previews, interface preferences','TypographySettings, FontFamilyPicker'],
 ['2:13–2:29','Chat and diffs / pull requests','ChatSettings, Diff settings'],
 ['2:29–2:44','Keybindings: search, keycap rows, edit/reset','KeybindingsSettings'],
 ['2:44–3:19','Voice, SnapShots, tools and thread preferences','Voice, SnapShot, Tools, Threads settings'],
 ['3:19–4:00','Devices, scheduled tasks, projects, environments, labs, archive, About','Device, ScheduledTask, Projects, Connections, Labs, ArchivedThreadsPanel, About']
]
fs.writeFileSync(output,JSON.stringify({source:'Supplied T3 Code Design Kit; original source snapshots and source maps are authoritative',families,settings,recording},null,2))
console.log(JSON.stringify({families:families.length,inventoryEntries:families.reduce((n,f)=>n+f.components.length,0),settingsSourceFiles:settings.length,settingsSnippets:settings.reduce((n,f)=>n+f.snippets.length,0),output}))
