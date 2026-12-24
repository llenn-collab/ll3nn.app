const cachedZipDir=process.env.LL3NN_ELECTRON_ZIP_DIR;
module.exports = {
  packagerConfig: {
    ...(cachedZipDir?{electronZipDir:cachedZipDir}:{}),
    asar: true, appBundleId: 'local.ll3nn.memory',
    appCategoryType: 'public.app-category.productivity',
    extraResource: ['THIRD-PARTY-NOTICES.txt'],
    ignore: [/^\/tests($|\/)/, /^\/src($|\/)/, /^\/migrations($|\/)/, /^\/docs($|\/)/],
  },
  rebuildConfig: {onlyModules: []},
  makers: [{name:'@electron-forge/maker-zip',platforms:['darwin']}],
  plugins: [
    {name:'@electron-forge/plugin-auto-unpack-natives',config:{}},
    {name:'@electron-forge/plugin-vite',config:{
      build:[
        {entry:'src/main.ts',config:'vite.main.config.mts',target:'main'},
        {entry:'src/preload.ts',config:'vite.preload.config.mts',target:'preload'}
      ],
      renderer:[{name:'main_window',config:'vite.renderer.config.mts'}]
    }}
  ]
}
