import { app,BrowserWindow,ipcMain,Menu,session,dialog,nativeTheme,shell } from 'electron'
import { join,resolve,dirname } from 'node:path'
import { type Library } from './core/library'
import {LibraryManager} from './core/libraryManager'
import {PreviewCache} from './core/previewCache'
import {webURL} from './core/media'
import { execute,type Command } from './core/commands'
import { textDocument } from './core/types'
import {testContext,assertTestPath} from './core/testIsolation'
let manager:LibraryManager|null=null
const previews=new PreviewCache()
let backupTimer:ReturnType<typeof setInterval>|undefined
let window:BrowserWindow|null=null
let quit=false
const fixture=testContext()
const testLibrary=fixture?.library
const getManager=()=>{if(!manager)throw new Error('Library is closed');return manager}
const getLibrary=():Library=>getManager().library
function createWindow(){
  window=new BrowserWindow({
    title:'ll3nn',width:1200,height:800,minWidth:560,minHeight:420,show:false,
    titleBarStyle:'hiddenInset',trafficLightPosition:{x:16,y:18},
    backgroundColor:nativeTheme.shouldUseDarkColors?'#000000':'#fafafa',
    webPreferences:{preload:join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,devTools:!app.isPackaged}
  })
  window.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  window.webContents.on('will-navigate',event=>event.preventDefault())
  window.once('ready-to-show',()=>window?.show())
  window.on('closed',()=>{window=null})
  if(MAIN_WINDOW_VITE_DEV_SERVER_URL)void window.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL)
  else void window.loadFile(join(__dirname,'../renderer',MAIN_WINDOW_VITE_NAME,'index.html'))
}
function authorized(event:Electron.IpcMainEvent|Electron.IpcMainInvokeEvent){
  return !!window&&event.sender===window.webContents&&event.senderFrame===window.webContents.mainFrame
}
if(fixture){const profile=join(fixture.root,'test-profile');assertTestPath(profile);app.setPath('userData',profile);app.setPath('sessionData',profile)}
if(!app.requestSingleInstanceLock()){app.quit()}
else{
  app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus()}})
  app.whenReady().then(()=>{
    manager=new LibraryManager(testLibrary?dirname(resolve(testLibrary)):app.getPath('userData'),testLibrary)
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
    ipcMain.on('library:execute',(event,command:Command)=>{
      try{
        if(!authorized(event))throw new Error('Unauthorized renderer')
        const value=execute(getLibrary(),command)
        if(command.type==='theme')nativeTheme.themeSource=command.value
        event.returnValue={ok:true,value}
      }catch(e){event.returnValue={ok:false,error:e instanceof Error?e.message:String(e)}}
    })
    const handle=(name:string,fn:(...args:any[])=>unknown)=>ipcMain.handle(name,(event,...args)=>{
      if(!authorized(event))throw new Error('Unauthorized renderer');return fn(...args)
    })
    handle('library:choose-file',()=>null)
    handle('view:fullscreen',()=>{if(window)window.setFullScreen(!window.isFullScreen())})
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
    handle('recovery:return',()=>{const status=getManager().returnPrevious();nativeTheme.themeSource=getLibrary().getSetting('theme','system');previews.clear();return status})
    handle('recovery:cancel',(token:string)=>getManager().cancelRestore(token))
    handle('recovery:switch',(token:string)=>{const status=getManager().switchRestore(token);nativeTheme.themeSource=getLibrary().getSetting('theme','system');previews.clear();return status})
    handle('recovery:move',async()=>{
      const selected=await dialog.showOpenDialog(window!,{title:'Choose new library location',properties:['openDirectory','createDirectory']})
      if(selected.canceled)return null
      const result=getManager().move(selected.filePaths[0]);previews.clear();return result
    })
    handle('media:clear-previews',()=>previews.clear())
    backupTimer=setInterval(()=>manager?.automatic(),60000)
    manager.automatic()
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {role:'appMenu'}, {label:'Edit',submenu:[{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]}, {label:'View',submenu:[{role:'togglefullscreen'}]}, {role:'windowMenu'}
    ]))
    createWindow()
    app.on('activate',()=>{if(!window&&!quit)createWindow()})
  }).catch(e=>{dialog.showErrorBox('Unable to open ll3nn',String(e));app.quit()})
  app.on('will-quit',()=>{quit=true;if(backupTimer)clearInterval(backupTimer);if(manager){manager.automatic();manager.close();manager=null}})
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
}
