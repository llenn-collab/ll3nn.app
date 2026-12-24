// Electron ll3nn owns a native titlebar and zoom; adapt the T3 height hook.
export function useNativeTitlebarHeight(){return document.querySelector('.titlebar')?.getBoundingClientRect().height??52}
