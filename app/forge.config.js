const cachedZipDir=process.env.LL3NN_ELECTRON_ZIP_DIR;
module.exports = {
  packagerConfig: {
    ...(cachedZipDir?{electronZipDir:cachedZipDir}:{}),
    icon: require('node:path').join(__dirname, 'assets', 'll3nn'),
    asar: true, appBundleId: 'local.ll3nn.memory',
    appCategoryType: 'public.app-category.productivity',
    extraResource: ['THIRD-PARTY-NOTICES.txt'],
    ignore: [/^\/assets\/ll3nn\.(?:icns|icon)(?:$|\/)/, /^\/tests($|\/)/, /^\/src($|\/)/, /^\/migrations($|\/)/, /^\/docs($|\/)/],
  },
  hooks: {
    packageAfterCopy: async (_config, buildPath) => {
      const fs = require('node:fs/promises'), path = require('node:path');
      for (const name of ['reference', 'reference.html', 'vite.reference.config.mts', 'scripts/reference-index.cjs', 'scripts/reference-serve.cjs', 'scripts/reference-verify.cjs'])
        await fs.rm(path.join(buildPath, name), { recursive: true, force: true });
    }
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
