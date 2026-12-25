// Build a reproducible, synthetic, metadata-only inventory at the pinned T3 revision.
// Only pure source slices are executed, with a synthetic English localization adapter.
const {readFileSync,writeFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {join}=require('node:path')
const {transformSync}=require('esbuild')
const vm=require('node:vm')
const revision='5c1c0bc5c98a3e5cfb22036c931c4ca5ef316e17'
const root=process.argv[2]
if(!root)throw Error('Usage: node scripts/t3-catalogue.cjs <pinned upstream checkout> [--write]')
const component='apps/web/src/components/', state='packages/client-runtime/src/state/', shared='packages/shared/src/'
const P={
 row:component+'sidebar/SidebarThreadRow.tsx',sidebar:component+'Sidebar.tsx',
 group:component+'sidebar/SidebarThreadGroup.tsx',draft:component+'sidebar/SidebarDraftBlock.tsx',
 search:component+'sidebar/SidebarSearchResults.tsx',markers:component+'sidebar/SidebarListMarkers.tsx',
 list:state+'threadList.ts',listLayout:state+'threadListLayout.ts', status:state+'threadStatus.ts',
 models:state+'models.ts', settled:state+'threadSettled.ts', background:shared+'orchestrationV2PendingBackgroundWork.ts',
 rowLayout:shared+'sidebarRowLayout.ts',flex:component+'sidebar/sidebarRowLayout.ts',
 badge:component+'ThreadStatusIndicators.tsx',pressure:component+'sidebar/SidebarThreadHostPressure.tsx',
 motion:component+'Sidebar.motion.ts',snooze:component+'Sidebar.snooze.ts',
 menu:component+'threadActionMenu.logic.ts',headerMenu:'apps/web/src/hooks/useThreadActionMenu.ts',
 favicon:component+'ProjectFavicon.tsx',identity:'apps/web/src/projectIdentity.ts',
 monogram:shared+'projectMonogram.ts',colors:'apps/web/src/projectIconColors.ts',monogramUI:component+'ProjectMonogram.tsx',
 desktop:'apps/desktop/src/window/DesktopWindow.ts',electron:'apps/desktop/src/electron/ElectronWindow.ts',
 css:'apps/web/src/index.css',overlay:'apps/web/src/lib/windowControlsOverlay.ts',
 titlebar:'apps/web/src/workspaceTitlebar.ts',shell:component+'AppSidebarLayout.tsx',
 sidebarPrimitive:component+'ui/sidebar.tsx',chrome:component+'sidebar/SidebarChrome.tsx',
 pageHeader:component+'WorkspacePageHeader.tsx',chatHeader:component+'chat/ChatHeader.tsx',
 time:'apps/web/src/timestampFormat.ts',
}
const sources=Object.values(P).sort().map(path=>{
 const bytes=readFileSync(join(root,path))
 return {path,sha256:sha(bytes),lines:bytes.toString().split('\n').length}
})
function sha(bytes){return createHash('sha256').update(bytes).digest('hex')}
function slice(key,first,last){const path=P[key]; const source=sources.find(s=>s.path===path)
 if(!source||first<1||last>source.lines||first>last)throw Error('Invalid source range '+path+':'+first+'-'+last)
 return readFileSync(join(root,path),'utf8').split('\n').slice(first-1,last).join('\n')}
function ref(key,first,last){slice(key,first,last);return {path:P[key],first,last}}
function all(key){const s=sources.find(s=>s.path===P[key]);return ref(key,1,s.lines)}
function load(key){return readFileSync(join(root,P[key]),'utf8')}
const fixtures=[]
function fixture(family,id,trigger,refs,input,expected,verification='source-directed'){
 fixtures.push({id:family+'.'+id,family,mode:'prototype-only',mapping:'unassigned',trigger,sources:refs,input,expected,verification})
}
// The pinned English message tags use named interpolation objects, e.g. ${{ branch }}.
function english(strings,...parts){return strings.reduce((text,segment,i)=>text+segment+(i<parts.length?(typeof parts[i]==='object'&&parts[i]!==null?Object.values(parts[i]).join(''):String(parts[i])):''),'')}
function msg(v,...parts){return Array.isArray(v)?english(v,...parts):typeof v==='string'?v:english}
const gt=msg
const context={exports:{},mSource:v=>v,msg,DateTime:{formatIso:v=>v},gt}
function run(code,names){
 const script=transformSync(code+'\nObject.assign(exports,{'+names.join(',')+'})',{loader:'ts',format:'cjs'}).code
 // esbuild also emits exports on the module; inspect only explicit pure resolver outputs.
 const c=vm.createContext({...context,exports:{},module:{exports:{}}})
 vm.runInContext(script,c,{timeout:2000})
 return {...c.module.exports,...c.exports}
}
const statusCode=[
 slice('background',92,99),slice('background',109,118),
 slice('models',149,205),slice('settled',530,542),
 load('status').replace(/^import .*;\n/gm,''),
 slice('time',118,121),slice('row',599,613),slice('row',733,848)
].join('\n')
const status=run(statusCode,['resolveSidebarThreadStatus','shouldRecedeThreadListRow','sidebarCardHeightRem'])
const clock='2026-12-25T12:00:00.000Z',earlier='2026-12-25T11:00:00.000Z',later='2026-12-25T13:00:00.000Z'
const base={hasPendingApprovals:false,hasPendingUserInput:false,pendingSubagentRequest:null,pendingGuestMessageCount:0,runtime:null,blockedOnThreadWait:false,connectionPhase:'connected',remoteWorking:false}
const withRuntime=(s,rest={})=>({runtime:{status:s,...rest}})
const inputs=[
 ['approval',{hasPendingApprovals:true}],['subagent-approval',{pendingSubagentRequest:'approval'}],
 ['input',{hasPendingUserInput:true}],['subagent-input',{pendingSubagentRequest:'user_input'}],
 ['action',{hasPendingUserInput:true,pendingBackgroundTasks:[{kind:'command',needsUserAction:true}]}],
 ['guest',{pendingGuestMessageCount:1}],['connecting',{...withRuntime('running'),connectionPhase:'connecting'}],
 ['reconnecting',{...withRuntime('running'),connectionPhase:'reconnecting'}],
 ['offline',{...withRuntime('running'),connectionPhase:'offline'}],
 ['available',{...withRuntime('running'),connectionPhase:'available'}],
 ['error',{...withRuntime('running'),connectionPhase:'error'}],
 ['unsupported',{...withRuntime('running'),connectionPhase:'unsupported'}],
 ['idle-background-offline',{...withRuntime('idle'),connectionPhase:'offline',pendingBackgroundTasks:[{kind:'subagent'}]}],
 ['blocked',{...withRuntime('running'),blockedOnThreadWait:true}],
 ['preparing',withRuntime('preparing')],['queued',withRuntime('queued')],['starting',withRuntime('starting')],
 ['running',withRuntime('running')],['runtime-waiting',withRuntime('waiting')],['idle',withRuntime('idle')],
 ['remote-working',{remoteWorking:true}],['goal',{...withRuntime('running'),goal:{status:'active'}}],
 ['limited',withRuntime('failed',{lastErrorClass:'usage_limit'})],['failed',withRuntime('failed')],
 ['seen-failure',{...withRuntime('failed'),latestRun:{status:'failed',completedAt:earlier}}],
 ['unseen-failure',{...withRuntime('failed'),latestRun:{status:'failed',completedAt:later}}],
 ['done',{latestRun:{status:'completed',completedAt:later}}],
 ['interrupted',{latestRun:{status:'interrupted',completedAt:later}}],
 ['cancelled',{latestRun:{status:'cancelled',completedAt:later}}],
 ['quiet',{latestRun:{status:'completed',completedAt:later},source:{latestRunQuiet:true}}],
 ['ready',{}],
]
const statusRefs=[ref('status',41,143),ref('row',708,847),ref('models',149,205),ref('settled',530,542)]
function statusFixture(id,patch,visit=clock,woke=null,active=false,selected=false){
 const thread={...base,...patch}
 const result=status.resolveSidebarThreadStatus(thread,visit,woke,gt)
 const recedes=status.shouldRecedeThreadListRow({status:result.status,isUnread:result.isUnread,isWoke:result.isWoke,isActive:active,isSelected:selected})
 fixture('status',id,id,statusRefs,{thread,visit:visit??null,woke,active,selected},{...result,recedes},'pinned-resolver')
}
for(const [name,patch] of inputs)statusFixture(name,patch)
for(let i=0;i<inputs.length-1;i++)statusFixture('precedence-'+inputs[i][0]+'-'+inputs[i+1][0],{...inputs[i+1][1],...inputs[i][1]})
statusFixture('woke',{},clock,later)
statusFixture('settled-woke',{settledOverride:'settled'},clock,later)
statusFixture('woke-and-done',{latestRun:{status:'completed',completedAt:later}},clock,later)
statusFixture('missing-visit',{latestRun:{status:'completed',completedAt:later}},null)
statusFixture('invalid-visit',{latestRun:{status:'completed',completedAt:later}},'invalid')
statusFixture('active-working',withRuntime('running'),clock,null,true)
statusFixture('selected-working',withRuntime('running'),clock,null,false,true)
const list=run(slice('list',155,167),['resolveThreadListSection'])
for(let mask=0;mask<16;mask++){
 const input=Object.fromEntries(['snoozed','settled','pinned','working'].map((k,i)=>[k,Boolean(mask&(1<<i))]))
 const section=list.resolveThreadListSection(input)
 fixture('shelf','precedence-'+mask,'Effective shelf precedence',[ref('list',155,167),ref('listLayout',1439,1474)],input,{section,variant:['settled','snoozed'].includes(section)?'slim':'card'},'pinned-resolver')
}
const layouts=run(load('rowLayout'),['sidebarRowLayoutProblem','DEFAULT_STORED_SIDEBAR_ROW_LAYOUT'])
const layout=layouts.DEFAULT_STORED_SIDEBAR_ROW_LAYOUT
const lines=['top','middle','bottom','hidden']
for(const token of [...new Set(lines.flatMap(line=>layout[line]))]){
 for(const line of lines)for(const form of token.startsWith('title')?['title:truncate','title:wrap']:token.startsWith('branch')?['branch:wide','branch:compact']:token.startsWith('environment')?['environment:wide','environment:compact']:[token]){
  const input=Object.fromEntries(lines.map(l=>[l,layout[l].filter(t=>t!==token)]));input[line].push(form)
  const problem=layouts.sidebarRowLayoutProblem(input)
  fixture('layout','token-'+form.replace(':','-')+'-'+line,'Move/form '+form+' to '+line,[all('rowLayout'),all('flex'),ref('row',1654,1908)],input,{valid:problem===null,problem},'pinned-resolver')
 }
}
for(const titleLine of ['top','middle','bottom'])for(const middleFolds of [false,true])for(const bottomFolds of [false,true])for(const reservesWrappedTitle of [false,true]){
 if((titleLine==='middle'&&middleFolds)||(titleLine==='bottom'&&bottomFolds))continue
 const input={titleLine,middleFolds,bottomFolds,reservesWrappedTitle}
 fixture('layout','height-'+[titleLine,+middleFolds,+bottomFolds,+reservesWrappedTitle].join('-'),'Line folding and height',[ref('row',599,613),ref('row',1750,1880)],input,{heightRem:status.sidebarCardHeightRem(input)},'pinned-resolver')
}
const menuCode=load('menu').replace(/^import .*;\n/gm,'')
const menu=run(menuCode,['buildDraftActionMenuItems','buildSidebarThreadMenuItems','buildThreadActionMenuItems'])
const menuBase={canOperate:true,canTriage:true,canFind:true,canPopout:true,isPoppedOut:false,canRename:true,grouped:false,groups:[],branch:'sample',isPinned:false,isSettled:false,autoSettleEnabled:true,isSnoozed:false,canSnoozeNow:true,isRegeneratingTitle:false,isRunning:false,hasCompletedRun:true,supports:{settlement:true,autoSettleOptOut:true,snooze:true,pinning:true,titleRegeneration:true},snoozePresets:[{id:'sample',label:'Sample preset',whenLabel:'Tomorrow'}],canShareWithGuest:true,canContinueElsewhere:true,canMoveWorkspace:true,canTurnIntoProject:true,confirmsDelete:true}
for(const builder of ['buildSidebarThreadMenuItems','buildThreadActionMenuItems']){
 const cases=[['base',{}],['ungrouped-no-branch',{grouped:undefined,branch:null}],['groups',{grouped:true,groups:[{id:'sample',name:'Sample group',color:'blue'}]}],['no-presets',{snoozePresets:[]}],['no-permissions',{canOperate:false,canTriage:false}],['triage-only',{canOperate:false,canTriage:true}],['no-support',{supports:Object.fromEntries(Object.keys(menuBase.supports).map(k=>[k,false]))}]]
 for(const [key,value] of Object.entries(menuBase))if(typeof value==='boolean')cases.push([key,{[key]:!value}])
 for(const key of Object.keys(menuBase.supports))cases.push(['unsupported-'+key,{supports:{...menuBase.supports,[key]:false}}])
 for(const [a,b] of [['canOperate','canTriage'],['canPopout','isPoppedOut'],['hasCompletedRun','isRunning'],['isSettled','isSnoozed'],['canContinueElsewhere','canShareWithGuest'],['canMoveWorkspace','canTurnIntoProject']])
  for(const av of [false,true])for(const bv of [false,true])cases.push([a+'-'+Number(av)+'-'+b+'-'+Number(bv),{[a]:av,[b]:bv}])
 for(const [id,patch] of cases){
  const input={...menuBase,...patch}
  const result=menu[builder](input)
  fixture('menu',builder+'-'+id,'Menu builder '+id,[all('menu'),builder==='buildThreadActionMenuItems'?all('headerMenu'):ref('sidebar',3326,3598)],input,result,'pinned-resolver')
 }
}
for(let mask=0;mask<8;mask++){
 const input=Object.fromEntries(['hasPath','hasBranch','hasProject'].map((k,i)=>[k,Boolean(mask&(1<<i))]))
 fixture('menu','draft-'+mask,'Draft context menu',[ref('menu',52,104)],input,menu.buildDraftActionMenuItems(input),'pinned-resolver')
}
// These rendering-only predicates are inspectable fixture instructions, not claims that a React
// tree was mounted. Native evidence must be attached by the consuming #25/#27 implementations.
function cases(family,defs,refs){
 for(const [id,trigger,input,expected] of defs)fixture(family,id,trigger,refs,input,expected)
}
cases('shelf',[
 ['queued-settlement','Queued run suppresses settled shelf',{queued:true,settled:true},'Keep pending run visible'],
 ['delegated','Delegated child listed beneath parent',{delegated:true},'Child omitted from independent list'],
 ['folder','Project folder expanded/collapsed',{folder:true,expanded:[false,true]},'Folder grouping and independent row variant'],
 ['sorting','Manual vs sorted order',{manual:[false,true]},'Source order selection'],
 ['group','Group tint, first and last connector',{groupPosition:['first','middle','last','only']},'Grouped row connectors'],
 ['pagination','Page boundaries and empty shelves',{empty:[false,true],page:['first','last']},'Only reachable shelf controls'],
 ['undo','Undo after shelf mutation',{notice:[false,true]},'Undo notice'],
 ['archive','Archive removes thread',{archived:true},'No row'],
 ['draft-search','Separate draft and highlighted search rows',{draft:[false,true],search:['active','settled','rename-disabled']},'Do not substitute ordinary thread'],
 ['variant','Variant overrides',{section:['active','pinned','working','snoozed','settled'],folder:['none','single','multiline','outline']},'Card/slim overridden by applicable folder or outline']
],[ref('sidebar',2516,2641),ref('sidebar',4060,4189),all('listLayout'),all('markers'),all('group'),all('draft'),all('search')])
cases('layout',[
 ['status-slot','Status occupies time slot',{time:['top-last','top-inline','middle','bottom','hidden'],pendingSync:[false,true]},'Pending sync supersedes status; reserve status slot only as source'],
 ['text','Long bidi title and project identity',{title:['Long illustrative title','עברית illustrative title'],project:['missing','sample'],wrap:[false,true]},'Text truncation and wrapping'],
 ['metadata','Empty/folded or retained line',{keep:[[],['middle','bottom']],metadata:['none','present']},'Source line packing'],
 ['spacers','Repeated spacers',{count:[0,1,2,6,7],hidden:[false,true]},'Validation limits and distribution']
],[all('rowLayout'),all('flex'),ref('row',1654,1908)])
cases('interaction',[
 ['surfaces','Surface priority',{active:[false,true],selected:[false,true],sweep:[false,true],hover:[false,true],focus:[false,true],pressed:[false,true],draftWarning:[false,true],receded:[false,true]},'Active wins over selection/sweep, then draft, receded, idle'],
 ['rename','Rename editor inputs',{activation:['F2','double-click'],permitted:[false,true],completion:['Enter','blur','Escape','IME Enter']},'Select title; commit once or cancel'],
 ['activate','Keyboard activation',{key:['Enter','Space'],selected:[false,true]},'Activate row'],
 ['selection','Thread selection modifiers',{modifier:['Cmd','Ctrl','Shift'],range:[false,true]},'Toggle or range'],
 ['title-regeneration','Regenerating title',{regenerating:[false,true]},'Shimmer'],
 ['discard-draft','Unsent draft outside active route',{draft:[false,true],active:[false,true]},'Warning and discard'],
 ['pin','Pinned icon control',{pinned:[false,true],canOperate:[false,true]},'Static or unpin control'],
 ['file-drag','Drag link/file to row',{drag:[false,true],preview:[false,true]},'Drag ring; no intent prefetch in preview'],
 ['tooltip','Tooltip suppression',{condition:['rename','snooze menu','drag','preview','idle']},'Suppression and shortcut hint'],
 ['sweep','Pointer sweep actions',{action:['settle','unsettle','unsnooze'],canTriage:[false,true],cancel:[false,true]},'Source eligibility and disabled permission'],
 ['drag','Sortable/context/group drag',{mode:['sortable','context','group'],destination:['pin','unpin','settle','unsettle','wake'],cancel:[false,true]},'Source drag destination or cancellation']
],[ref('row',957,1002),ref('row',1181,1259),ref('row',1308,1357),ref('row',1945,2342)])
cases('badge',[
 ['project','Project icon and fallback',{project:['current','fallback','missing']},'Identity icon'],
 ['environment','Environment',{form:['wide','compact'],state:['current','different','missing']},'Environment metadata'],
 ['branch','Branch mismatch and missing checkout/worktree',{branch:['none','match','mismatch','missing checkout','missing worktree'],form:['wide','compact']},'Branch indicator'],
 ['terminals','Terminal count',{count:[0,1,3]},'Absent/one/many'],
 ['subagents','Subagent count',{count:[0,1,3]},'Absent/one/many'],
 ['providers','Provider stack, instance, history',{state:['none','single','stack','history','missing model']},'Provider metadata'],
 ['host','Connection vs resource pressure',{connection:['connected','disconnected'],cpu:[false,true],memory:[false,true]},'Host pressure indicator'],
 ['pr','PR state, count and click destination',{status:['none','open','draft','closed','merged'],count:[1,3],destination:['panel','external']},'Linked PR indicator'],
 ['issues','Linked issues',{count:[0,1,3],hover:[false,true]},'Issue indicator and tooltip']
],[ref('row',270,494),ref('row',1081,1178),ref('row',1437,1653),all('badge'),all('pressure')])
cases('menu',[
 ['multi','Multi-selection counted eligible subsets',{selection:['one','mixed','all'],actions:['unpin','snooze','settle','unread','regenerate','group','delete'],permission:['read-only','triage','operate']},'Count eligible subset, actual source order'],
 ['group-heading','Group heading menu',{permission:['read-only','triage','operate'],state:['open','collapsed','empty']},'Source group actions'],
 ['confirmation','Destructive confirmation and escape',{action:['archive','delete','discard'],confirm:[false,true],result:['cancel','confirm']},'Prototype-only confirmation; never execute live action'],
 ['focus','Nested menu keyboard navigation',{key:['ArrowDown','ArrowUp','ArrowRight','ArrowLeft','Escape','Enter'],disabled:[false,true]},'Focus and disabled states']
],[ref('sidebar',2982,3268),ref('sidebar',3326,3598),ref('group',461,600),all('menu')])
cases('snooze',[
 ['deadline','Snooze expiration and indefinite',{deadline:['absent','invalid','future','elapsed','indefinite']},'Source effective snooze'],
 ['early-wake','New user request or failure',{trigger:['approval','new input','existing input','subagent','guest','failure','completion'],when:['before','after']},'Early wake only on qualifying new edge'],
 ['queue','Queued start grace',{ageMs:[0,119999,120000,120001],runtime:['queued','idle']},'120 second grace and delayed reevaluation'],
 ['presets','Menu open and choose preset',{clock:[clock,later],selection:['preset','custom','cancel']},'Calculate preset at open'],
 ['permissions','Snooze eligibility',{condition:['unsupported','denied-triage','handoff','recovery-owned','eligible']},'Respect source suppression'],
 ['menu-open','Menu eligibility changes',{open:[false,true],eligible:[false,true]},'Suppress jump hint and close when ineligible'],
 ['wake-dismiss','Wake acknowledgement',{visited:['before','after','absent'],explicitlySettled:[false,true]},'Do not re-show acknowledged wake']
],[ref('settled',45,216),ref('settled',323,542),all('snooze'),ref('row',495,586),ref('row',1263,1294)])
cases('motion',[
 ['reposition','Enter/exit/reposition and working-shelf crossing',{trigger:['enter','exit','retained','crossing','drag interrupted','drag released','scroll correction','shelf change'],timeMs:[0,75,150],reduced:[false,true],distance:[20,40,80]},'150ms ease-out; clamp translation to 40px; >40 fades'],
 ['context','Context drag and grouped followers',{drag:['context','group'],timeMs:[0,75,150]},'Transform easing; group follows without transition'],
 ['working-opacity','Working row receded to focus/hover',{hover:[false,true],focus:[false,true]},'Opacity .70 to 1']
],[ref('motion',1,4),ref('motion',191,307),ref('sidebar',2625,2641),ref('row',647,658),ref('row',1327,1341)])
cases('identity',[
 ['name','Project fallback name monogram',{name:['Sample project','another sample','Ångström','東京','', 'same project']},'Source name-derived monogram and tint; owner excludes overrides'],
 ['rename','Rename and sharing identity',{before:'Sample A',after:'Sample B',surfaces:['header','sidebar','card']},'Derive from same project name']
],[all('favicon'),all('identity'),all('monogram'),all('colors'),all('monogramUI')])
cases('shell',[
 ['native','Native titlebar scale and fullscreen',{zoom:[0.75,1,1.25,1.5],fullscreen:[false,true],event:['load','zoom','exit-fullscreen']},'Inset x16; y=round(26*zoom−7), skip fullscreen'],
 ['geometry','Matched content size and responsive panel',{contentRect:[{width:1280,height:800},{width:900,height:650},{width:560,height:420}],panel:['sidebar','details','neither'],theme:['light','dark']},'52px titlebar, native inset, alignment and drag exclusions'],
 ['hit-targets','Control focus/drag and narrow width',{control:['window-buttons','sidebar','details','breadcrumb','titlebar-right'],input:['pointer','keyboard','drag']},'Compare actual native hit regions']
],[ref('desktop',76,103),ref('desktop',438,449),all('electron'),ref('css',156,182),ref('css',2079,2121),all('overlay'),all('titlebar'),all('shell'),all('sidebarPrimitive'),all('chrome'),all('pageHeader'),all('chatHeader')])
const identity=run([load('monogram').replace(/^import .*;\n/gm,''),load('colors').replace(/^import .*;\n/gm,''),load('identity').replace(/^import .*;\n/gm,'')].join('\n'),['deriveProjectIdentity'])
for(const name of ['Sample project','sample PROJECT','Ångström','東京','', 'Example 2','श्रृंखला','ภาษาไทย']){
 fixture('identity','name-'+fixtures.length,'Name-derived fallback',[all('monogram'),all('identity'),all('colors')],{name},identity.deriveProjectIdentity(name),'pinned-resolver')
}
const native=run([slice('desktop',77,78),slice('desktop',95,104)].join('\n'),['syncMacosWindowButtons'])
for(const zoom of [0.75,1,1.25,1.5])for(const fullscreen of [false,true])for(const destroyed of [false,true]){
 let inset=null
 native.syncMacosWindowButtons({isDestroyed:()=>destroyed,isFullScreen:()=>fullscreen,webContents:{getZoomFactor:()=>zoom},setWindowButtonPosition:value=>{inset=value}})
 fixture('shell','inset-'+zoom+'-'+Number(fullscreen)+'-'+Number(destroyed),'Native inset calculation',[ref('desktop',76,103)],{zoom,fullscreen,destroyed},{inset},'pinned-resolver')
}
const snooze=run([slice('settled',45,215),slice('settled',510,542)].join('\n'),['effectiveSnoozed','threadWokeAt','canSnooze','hasQueuedTurnStart','isThreadWokeUnseen'])
const snoozeCases=[['absent',{}],['invalid',{snoozedUntil:'invalid'}],['future',{snoozedUntil:later}],['elapsed',{snoozedUntil:earlier}],['indefinite',{snoozedUntil:'9999-12-31T00:00:00.000Z'}]]
for(const [id,patch] of [['approval',{hasPendingApprovals:true}],['new-input',{hasPendingUserInput:true,pendingUserInputAt:clock}],['old-input',{hasPendingUserInput:true,pendingUserInputAt:earlier}],['subagent',{pendingSubagentRequest:'approval'}],['guest',{pendingGuestMessageCount:1}],['new-failed',{runtime:{status:'failed',updatedAt:clock},latestRun:{status:'failed',completedAt:clock}}],['old-failed',{runtime:{status:'failed',updatedAt:clock},latestRun:{status:'failed',completedAt:earlier}}],['completed',{latestRun:{status:'completed',completedAt:clock}}]])snoozeCases.push([id,{snoozedUntil:later,...patch}])
for(const age of [0,119999,120000,120001])snoozeCases.push(['queued-grace-'+age,{latestUserMessageAt:new Date(Date.parse(clock)-age).toISOString()}])
for(const [id,patch] of snoozeCases){
 const thread={...base,snoozedAt:earlier,...patch},options={now:clock}
 fixture('snooze','resolver-'+id,'Snooze state resolver',[ref('settled',45,216),ref('settled',510,542)],{thread,now:clock},{effective:snooze.effectiveSnoozed(thread,options),woke:snooze.threadWokeAt(thread,options),canSnooze:snooze.canSnooze(thread,options),queued:snooze.hasQueuedTurnStart(thread,options)},'pinned-resolver')
}
const manifest={schemaVersion:1,revision,repository:'https://github.com/pingdotgg/t3code',license:{spdx:'MIT',sha256:sha(readFileSync(join(root,'LICENSE'))),notice:'app/THIRD-PARTY-T3-LICENSE.txt'},clock,locale:'en-US',sources,fixtures}
const path=join(__dirname,'../src/ui/t3/catalogue.json')
const json='{\n'+Object.entries(manifest).map(([key,value])=>JSON.stringify(key)+': '+(key==='fixtures'||key==='sources'?'[\n'+value.map(v=>'  '+JSON.stringify(v)).join(',\n')+'\n]':JSON.stringify(value))).join(',\n')+'\n}\n'
if(process.argv.includes('--write'))writeFileSync(path,json)
else if(readFileSync(path,'utf8')!==json)throw Error('Catalogue differs from pinned source and fixture replay')
console.log(fixtures.length+' fixtures, '+sources.length+' source hashes; '+fixtures.filter(f=>f.verification==='pinned-resolver').length+' executed resolver traces')
