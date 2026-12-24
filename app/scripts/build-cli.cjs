const {buildSync}=require('esbuild')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
buildSync({absWorkingDir:root,entryPoints:['src/cli.ts','src/agent-cli.ts'],bundle:true,platform:'node',format:'cjs',target:'node22',external:['better-sqlite3'],outdir:'contracts/bin',outExtension:{'.js':'.cjs'},logLevel:'info'})
