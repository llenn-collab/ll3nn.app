import {loadDrafts,saveDrafts,exportNotes} from './developerStore'
import {recordDiagnostic} from './core/diagnostics'
import {KnowledgeController} from './core/knowledgeController'
import {writeFileSync,existsSync} from 'node:fs'
import {startAgentServer} from './core/agentTransport'
import { app,BrowserWindow,ipcMain,Menu,session,dialog,nativeTheme,shell } from 'electron'
import { join,resolve,dirname } from 'node:path'
import { type Library } from './core/library'
import {LibraryManager} from './core/libraryManager'
import {PreviewCache} from './core/previewCache'
import {webURL} from './core/media'
import { execute } from './core/commands'
import {validateRendererCommand} from './core/commandBoundary'
import {readUISettings} from './core/preferences'
import {nativeTitlebarTrafficLights} from './core/titlebarGeometry'
import { textDocument } from './core/types'
import {testContext,assertTestPath} from './core/testIsolation'
let manager:LibraryManager|null=null
const previews=new PreviewCache()
let backupTimer:ReturnType<typeof setInterval>|undefined
let window:BrowserWindow|null=null
let quit=false
let agentHost:Awaited<ReturnType<typeof startAgentServer>>|null=null
let agentSocketPath:string|null=null
const fixture=testContext()
const testLibrary=fixture?.library
const getManager=()=>{if(!manager)throw new Error('Library is closed');return manager}
const getLibrary=():Library=>getManager().library
const currentAppZoom=()=>readUISettings(getLibrary().getSetting('uiSettings',null)).appZoom
function syncNativeWindowButtons(target=window){
  if(process.platform==='darwin'&&target&&!target.isDestroyed()&&!target.isFullScreen())target.setWindowButtonPosition(nativeTitlebarTrafficLights(currentAppZoom()))
}
function createWindow(){
  window=new BrowserWindow({
    title:'ll3nn',width:1200,height:800,minWidth:560,minHeight:420,show:false,
    fullscreenable:false,titleBarStyle:'hiddenInset',trafficLightPosition:nativeTitlebarTrafficLights(currentAppZoom()),
    backgroundColor:nativeTheme.shouldUseDarkColors?'#000000':'#fafafa',
    webPreferences:{preload:join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,devTools:!app.isPackaged}
  })
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  window.webContents.on('will-navigate',event=>event.preventDefault())
  const created=window
  created.webContents.on('did-finish-load',()=>syncNativeWindowButtons(created))
  created.on('leave-full-screen',()=>syncNativeWindowButtons(created))
  created.webContents.on('render-process-gone',(_event,details)=>{
    if(quit||created.isDestroyed()||details.reason==='clean-exit')return
    recordDiagnostic(app.getPath('userData'),'renderer-gone')
    void dialog.showMessageBox(created,{type:'warning',title:'ll3nn recovery',message:'The interface stopped responding.',detail:'Saved changes remain on disk. Reloading may discard unsaved edits.',buttons:['Reload interface','Close window'],defaultId:0,cancelId:1}).then(result=>{if(!created.isDestroyed()){if(result.response===0)created.webContents.reload();else created.close()}}).catch(()=>{})
  })
  window.once('ready-to-show',()=>window?.show())
  window.on('closed',()=>{window=null})
  if(MAIN_WINDOW_VITE_DEV_SERVER_URL)void window.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL)
  else void window.loadFile(join(__dirname,'../renderer',MAIN_WINDOW_VITE_NAME,'index.html'))
}
function authorized(event:Electron.IpcMainEvent|Electron.IpcMainInvokeEvent){
  return !!window&&event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame
}
if(fixture){const profile=join(fixture.root,'test-profile');assertTestPath(profile);app.setPath('userData',profile);app.setPath('sessionData',profile)}
process.on('uncaughtExceptionMonitor',()=>{if(app.isReady())recordDiagnostic(app.getPath('userData'),'main-error')})
if(!app.requestSingleInstanceLock()){app.quit()}
else{
  app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus()}})
  app.whenReady().then(()=>{
    manager=new LibraryManager(testLibrary?dirname(resolve(testLibrary)):app.getPath('userData'),testLibrary)
    const knowledge=new KnowledgeController(getManager,join(fixture?.root??app.getPath('userData'),'knowledge-staging'))
    const library=getLibrary()
    if(!library.listWorkspaces().length&&!library.listTrashedWorkspaces().length&&!library.getSetting('initialized',false)){
      const u=library.createWorkspace('Universe','Psychology')
      library.createWorkspace('Canvas','Video')
      library.add(u.id,{x:150,y:160,width:280},textDocument('Rain on the roof'))
      library.setSetting('activeWorkspace',u.id)
    }
    library.setSetting('initialized',true)
    const active=library.getSetting<string|null>('activeWorkspace',null);if(active&&!library.listWorkspaces().some(w=>w.id===active))library.setSetting('activeWorkspace',library.listWorkspaces().at(-1)?.id??null)
    const storedTheme=library.getSetting<'system'|'light'|'dark'>('theme','system')
    nativeTheme.themeSource=storedTheme
    session.defaultSession.setPermissionRequestHandler((_wc,_p,callback)=>callback(false))
    session.defaultSession.setPermissionCheckHandler(()=>false)
    if(app.isPackaged)session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_details,cb)=>cb({cancel:true}))
    ipcMain.on('library:execute',(event,payload:unknown)=>{
      try{
        if(!authorized(event))throw new Error('Unauthorized renderer')
        const command=validateRendererCommand(payload)
        const value=execute(getLibrary(),command)
        if(command.type==='theme')nativeTheme.themeSource=command.value
        if(command.type==='setUISettings')syncNativeWindowButtons()
        event.returnValue={ok:true,value}
      }catch(e){event.returnValue={ok:false,error:e instanceof Error?e.message:String(e)}}
    })
    const handle=(name:string,fn:(...args:any[])=>unknown)=>ipcMain.handle(name,(event,...args)=>{
      if(!authorized(event))throw new Error('Unauthorized renderer');return fn(...args)
    })
    const profile=app.getPath('userData')
    handle('developer:freeze',async()=>{
      if(!window?.isFocused())throw Error('Focus ll3nn first')
      const frame=await window.webContents.capturePage()
      if(frame.isEmpty())throw Error('Empty capture')
      return frame.toDataURL()
    })
    handle('developer:load',()=>loadDrafts(profile))
    handle('developer:save',(notes:unknown)=>saveDrafts(profile,notes))
    handle('developer:export',async(notes:unknown)=>{
      const choice=await dialog.showOpenDialog(window!,{title:'Export local Developer feedback',properties:['openDirectory','createDirectory']})
      if(choice.canceled)return null
      if(fixture)assertTestPath(choice.filePaths[0])
      return exportNotes(choice.filePaths[0],notes)
    })
    handle('diagnostics:record',(event:unknown)=>recordDiagnostic(app.getPath('userData'),event))
    handle('knowledge:status',()=>knowledge.status())
    handle('knowledge:verify',(repo:string)=>knowledge.verify(repo))
    handle('knowledge:generate-key',(token:string)=>knowledge.generate(token))
    handle('knowledge:configure',(token:string,key:string,confirmed:boolean,existing:boolean)=>knowledge.configure(token,key,confirmed,existing))
    handle('knowledge:sync',()=>knowledge.sync())
    handle('knowledge:snapshots',()=>knowledge.snapshots())
    handle('knowledge:restore',(commit?:string)=>knowledge.restore(commit))
    handle('portable:save',async(text:string,extension:string)=>{
      if(typeof text!=='string'||Buffer.byteLength(text)>350*1024*1024||!['ll3nn','json','md','csv','mmd'].includes(extension))throw new Error('Invalid export')
      const result=await dialog.showSaveDialog(window!,{title:'Save portable export',defaultPath:join(fixture?.root??app.getPath('documents'),'ll3nn-export.'+extension),filters:[{name:'Portable export',extensions:[extension]}]})
      if(result.canceled||!result.filePath)return false
      assertTestPath(result.filePath);writeFileSync(result.filePath,text,{mode:0o600});return true
    })
    handle('agent:host-status',()=>({path:agentSocketPath,active:!!agentHost}))
    handle('agent:start-host',async()=>{if(!agentHost){const p=join(fixture?.root??app.getPath('userData'),'agents.sock');agentHost=await startAgentServer(p,getLibrary);agentSocketPath=p}return {path:agentSocketPath,active:true}})
    handle('agent:stop-host',async()=>{if(agentHost){await agentHost.close();agentHost=null;agentSocketPath=null}return {path:null,active:false}})
    handle('library:choose-file',()=>null)
    handle('media:preview',(url:string,youtube:boolean,refresh:boolean)=>previews.data(url,youtube===true,refresh===true))
    handle('media:offline',async(id:string)=>{
      const l=getLibrary(),p=l.placement(id)
      if(p.kind!=='image'||!p.url)throw new Error('No web image reference')
      const image=await previews.fetch(p.url)
      if(l!==getLibrary()||l.placement(id).url!==p.url)throw new Error('Library or image changed; retry')
      l.keepOffline(id,image.bytes,image.mime)
    })
    handle('media:external',(url:string)=>shell.openExternal(webURL(url)))
    handle('recovery:status',()=>({...getManager().status(),previewBytes:previews.bytes,storage:getLibrary().storage()}))
    handle('recovery:choose-backup',async()=>{
      const selected=await dialog.showOpenDialog(window!,{title:'Choose backup folder',properties:['openDirectory','createDirectory']})
      if(!selected.canceled){getManager().chooseBackup(selected.filePaths[0]);getManager().automatic()}
      return getManager().status()
    })
    handle('recovery:manual',()=>getManager().manual())
    handle('recovery:retry',()=>getManager().automatic(Date.now(),true))
    handle('recovery:prepare-restore',async()=>{
      const selected=await dialog.showOpenDialog(window!,{title:'Select a ll3nn SQLite backup',properties:['openFile'],filters:[{name:'SQLite library',extensions:['sqlite']}]})
      if(selected.canceled)return null
      return getManager().prepareRestore(selected.filePaths[0])
    })
    handle('recovery:inspect',(token:string)=>getManager().inspectCandidate(token))
    handle('recovery:candidate-media',(token:string,hash:string)=>getManager().candidateMedia(token,hash))
    handle('recovery:return',()=>{if(knowledge.status().busy)throw new Error('Knowledge operation in progress');const status=getManager().returnPrevious();nativeTheme.themeSource=getLibrary().getSetting('theme','system');syncNativeWindowButtons();previews.clear();return status})
    handle('recovery:cancel',(token:string)=>getManager().cancelRestore(token))
    handle('recovery:switch',(token:string)=>{if(knowledge.status().busy)throw new Error('Knowledge operation in progress');const status=getManager().switchRestore(token);nativeTheme.themeSource=getLibrary().getSetting('theme','system');syncNativeWindowButtons();previews.clear();return status})
    handle('recovery:move',async()=>{if(knowledge.status().busy)throw new Error('Knowledge operation in progress');
      const selected=await dialog.showOpenDialog(window!,{title:'Choose new library location',properties:['openDirectory','createDirectory']})
      if(selected.canceled)return null
      const result=getManager().move(selected.filePaths[0]);syncNativeWindowButtons();previews.clear();return result
    })
    handle('media:clear-previews',()=>previews.clear())
    const maintain=()=>{if(!manager)return;try{manager.library.expireTrash()}catch(e){console.error('Trash retention:',e instanceof Error?e.message:String(e))}manager.automatic()}
    backupTimer=setInterval(maintain,60000)
    maintain()
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {role:'appMenu'}, {label:'Edit',submenu:[{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]}, {role:'windowMenu'}
    ]))
    createWindow()
    app.on('activate',()=>{if(!window&&!quit)createWindow()})
  }).catch(e=>{dialog.showErrorBox('Unable to open ll3nn',String(e));app.quit()})
  app.on('will-quit',()=>{quit=true;if(agentHost)void agentHost.close();if(backupTimer)clearInterval(backupTimer);if(manager){manager.automatic();manager.close();manager=null}})
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
}
