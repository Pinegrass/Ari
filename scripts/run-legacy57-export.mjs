/** Export-only orchestration. Never publishes, builds, edits channels, or logs environments. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

export const SOURCE='a9253815778b47cc33cf986db9024c1d2c2c59e4';
export const RUNTIME='84cc28590bb0a1fffcf4a346d97bd40e18faac45';
const self=fileURLToPath(import.meta.url);
export function shellQuote(value){return `'${String(value).replaceAll("'",`'"'"'`)}'`;}
export function metroEnvironment(environment){
  const allowed=new Set(['PATH','HOME','USER','LOGNAME','SHELL','LANG','LC_ALL','TMPDIR','TMP','TEMP','SYSTEMROOT','SystemRoot','WINDIR','COMSPEC','PATHEXT','GOOGLE_SERVICES_JSON']);
  const output={};
  for(const [key,value] of Object.entries(environment))if(allowed.has(key)||key.startsWith('EXPO_PUBLIC_'))output[key]=value;
  return {...output,CI:'1',NODE_ENV:'production',APP_VARIANT:'production',EAS_BUILD_PROFILE:'internal-release',EAS_BUILD_PLATFORM:'android',EXPO_NO_DOTENV:'1',EXPO_NO_TELEMETRY:'1',SENTRY_DISABLE_AUTO_UPLOAD:'true',NODE_DISABLE_COMPILE_CACHE:'1'};
}
export function scannerFailureCode(stderr){
  for(const line of String(stderr).trim().split(/\r?\n/).reverse())try{const value=JSON.parse(line);if(value.status==='FAIL'&&typeof value.code==='string'&&/^[A-Z0-9_+]{1,200}$/.test(value.code))return value.code;}catch{/* Never surface raw scanner/process output. */}
  return null;
}
export function execute(program,args,{cwd,environment,privateDir,name,allowed=[0],timeout=900_000,stream=false,maxBuffer=64*1024*1024}){
  let run;
  if(stream){
    // Hermesc's full string/function dump can be larger than maxBuffer. Direct
    // file descriptors keep both raw streams private without buffering in Node.
    const stdout=fs.openSync(path.join(privateDir,`${name}.stdout.private`),'w',0o600);
    let stderr;
    try{stderr=fs.openSync(path.join(privateDir,`${name}.stderr.private`),'w',0o600);run=spawnSync(program,args,{cwd,env:environment,stdio:['ignore',stdout,stderr],timeout});}
    finally{fs.closeSync(stdout);if(stderr!==undefined)fs.closeSync(stderr);}
  }else{
    run=spawnSync(program,args,{cwd,env:environment,encoding:'utf8',maxBuffer,timeout});
    fs.writeFileSync(path.join(privateDir,`${name}.stdout.private`),run.stdout??'',{mode:0o600});
    fs.writeFileSync(path.join(privateDir,`${name}.stderr.private`),run.stderr??'',{mode:0o600});
  }
  if(run.error||!allowed.includes(run.status)){const code=name==='inspection'?scannerFailureCode(run.stderr):null;throw new Error(`${name} failed${code?`: ${code}`:''}; private output was not published`);}
  return run.stdout??'';
}
export function parseArguments(argv){
  const [mode,app,eas,privateDir,safeDir]=argv;
  if(!['production','inside-production'].includes(mode)||![app,eas,privateDir,safeDir].every(value=>value&&path.isAbsolute(value)))throw new Error('Explicit absolute directories and mode required');
  const overlap=(left,right)=>left===right||left.startsWith(right+path.sep)||right.startsWith(left+path.sep);
  if(overlap(app,privateDir)||overlap(app,safeDir)||overlap(privateDir,safeDir))throw new Error('Separate application/private/safe directories required');
  return {mode,app,eas,privateDir,safeDir};
}
export function main(argv){
  const {mode,app,eas,privateDir,safeDir}=parseArguments(argv);
  fs.mkdirSync(privateDir,{recursive:true,mode:0o700});
  const revision=execute('git',['rev-parse','HEAD'],{cwd:app,environment:process.env,privateDir,name:'source',timeout:30_000}).trim();
  if(revision!==SOURCE)throw new Error('Export source does not match the reviewed finite bridge');
  if(mode==='production'){
    if(!process.env.EXPO_TOKEN)throw new Error('Existing Expo repository credential unavailable');
    const command=[process.execPath,self,'inside-production',app,eas,privateDir,safeDir].map(shellQuote).join(' ');
    execute(eas,['env:exec','production',command,'--non-interactive'],{cwd:app,environment:{...process.env,APP_VARIANT:'production',EAS_BUILD_PROFILE:'internal-release',EAS_BUILD_PLATFORM:'android'},privateDir,name:'official-env-exec'});
    if(!fs.existsSync(path.join(safeDir,'inspection-summary.json')))throw new Error('No scanned safe export receipt');
    console.log('Finite bridge export and inspection completed. Only scanned export artifacts are eligible for upload.');
    return;
  }
  // Production variables are supplied only by the official EAS env:exec above.
  // Keep the credential exclusively in the official fingerprint command, then
  // remove it and nonpublic provider credentials before loading Metro/app config.
  const fingerprintEnv={...process.env,APP_VARIANT:'production',EAS_BUILD_PROFILE:'internal-release',EAS_BUILD_PLATFORM:'android'};
  const fingerprint=execute(eas,['fingerprint:generate','--platform','android','--build-profile','internal-release','--non-interactive','--json'],{cwd:app,environment:fingerprintEnv,privateDir,name:'fingerprint'});
  fs.writeFileSync(path.join(privateDir,'fingerprint.json'),fingerprint,{mode:0o600});
  let parsed;try{parsed=JSON.parse(fingerprint);}catch{throw new Error('Official fingerprint output was not valid JSON');}
  const naturalRuntime=parsed?.fingerprint?.hash??parsed?.hash;
  if(naturalRuntime!==RUNTIME)throw new Error(`Natural fingerprint does not match public57 (${typeof naturalRuntime==='string'&&/^[a-f0-9]{40}$/.test(naturalRuntime)?naturalRuntime:'unavailable'}); no runtime override is allowed`);
  const environment=metroEnvironment(process.env);
  const exportDir=path.join(privateDir,'export');
  execute(process.execPath,[path.join(app,'node_modules/expo/bin/cli'),'export','--platform','android','--source-maps','external','--output-dir',exportDir,'--max-workers','1'],{cwd:app,environment,privateDir,name:'hermes-export'});
  const metadataPath=path.join(exportDir,'metadata.json');
  let metadata;try{metadata=JSON.parse(fs.readFileSync(metadataPath,'utf8'));}catch{throw new Error('Expo export metadata unavailable');}
  const bundle=metadata?.fileMetadata?.android?.bundle;
  if(typeof bundle!=='string'||path.isAbsolute(bundle)||bundle.split(/[\\/]/).includes('..'))throw new Error('Android export bundle path is invalid');
  execute(path.join(app,'node_modules/hermes-compiler/hermesc/linux64-bin/hermesc'),['-dump-bytecode',path.join(exportDir,bundle)],{cwd:app,environment,privateDir,name:'hermes-disassembly',stream:true});
  execute(process.execPath,[path.join(path.dirname(self),'inspect-legacy57-export.mjs'),'--export-dir',exportDir,'--disassembly',path.join(privateDir,'hermes-disassembly.stdout.private'),'--fingerprint',path.join(privateDir,'fingerprint.json'),'--audit',path.join(privateDir,'npm-audit.json'),'--lockfile',path.join(app,'package-lock.json'),'--source-commit',SOURCE,'--expected-source-commit',SOURCE,'--safe-dir',safeDir],{cwd:app,environment,privateDir,name:'inspection'});
  execute('git',['diff','--exit-code'],{cwd:app,environment,privateDir,name:'unchanged-tracked-source',timeout:30_000});
  if(!fs.existsSync(path.join(safeDir,'inspection-summary.json')))throw new Error('Scanner did not create a safe receipt');
}
if(process.argv[1]&&path.resolve(process.argv[1])===self){try{main(process.argv.slice(2));}catch(error){console.error(error instanceof Error?error.message:'Export-only validation failed');process.exitCode=1;}}
