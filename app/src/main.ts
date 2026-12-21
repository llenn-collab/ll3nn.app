import { app,BrowserWindow,ipcMain,Menu,session,dialog,nativeTheme } from 'electron'
import { join,resolve } from 'node:path'
import { openLibrary,type Library } from './core/library'
import { execute,type Command } from './core/commands'
import { textDocument } from './core/types'
let library:Library|null=null
let window:BrowserWindow|null=null
let quit=false
const testLibrary=process.env.LL3NN_TEST_LIBRARY
const getLibrary=()=>{if(!library)throw new Error('Library is closed');return library}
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
if(!app.requestSingleInstanceLock()){app.quit()}
else{
  app.on('second-instance',()=>{if(window){if(window.isMinimized())window.restore();window.focus()}})
  app.whenReady().then(()=>{
    const path=testLibrary?resolve(testLibrary):join(app.getPath('userData'),'library.sqlite')
    library=openLibrary(path)
    if(!library.listWorkspaces().length){
      const u=library.createWorkspace('Universe','Psychology')
      library.createWorkspace('Canvas','Video')
      library.add(u.id,{x:150,y:160,width:280},textDocument('Rain on the roof'))
      library.setSetting('activeWorkspace',u.id)
    }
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
    ipcMain.handle('library:choose-file',()=>null)
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      {role:'appMenu'}, {label:'Edit',submenu:[{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]}, {role:'viewMenu'}, {role:'windowMenu'}
    ]))
    createWindow()
    app.on('activate',()=>{if(!window&&!quit)createWindow()})
  }).catch(e=>{dialog.showErrorBox('Unable to open ll3nn',String(e));app.quit()})
  app.on('will-quit',()=>{quit=true;if(library){library.close();library=null}})
  app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit()})
}
