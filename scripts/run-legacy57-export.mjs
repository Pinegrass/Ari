/** Export-only orchestration. Never publishes, builds, edits channels, or logs environments. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

export const SOURCE='c222dd16b42ee9764aa85a584571fa86985aaa5f';
export const RUNTIME='84cc28590bb0a1fffcf4a346d97bd40e18faac45';
const self=fileURLToPath(import.meta.url);
export function shellQuote(value){return `'${String(value).replaceAll("'",`'"'"'`)}'`;}
export function environmentCommand(argv){
  // EAS23.2 env:exec removes the first/last character when both are quotes.
  // A literal shell builtin prefix keeps every individually quoted argument
  // intact and replaces the intermediate shell with the inspected process.
  return `exec ${argv.map(shellQuote).join(' ')}`;
}
export function metroEnvironment(environment){
  const allowed=new Set(['PATH','HOME','USER','LOGNAME','SHELL','LANG','LC_ALL','TMPDIR','TMP','TEMP','SYSTEMROOT','SystemRoot','WINDIR','COMSPEC','PATHEXT','GOOGLE_SERVICES_JSON']);
  const output={};
  for(const [key,value] of Object.entries(environment))if(allowed.has(key)||key.startsWith('EXPO_PUBLIC_'))output[key]=value;
  return {...output,CI:'1',NODE_ENV:'production',APP_VARIANT:'production',EAS_BUILD_PROFILE:'internal-release',EAS_BUILD_PLATFORM:'android',EXPO_NO_DOTENV:'1',EXPO_NO_TELEMETRY:'1',SENTRY_DISABLE_AUTO_UPLOAD:'true',NODE_DISABLE_COMPILE_CACHE:'1'};
}
const inspectorFailureCodes=new Set(['EXPORT_SYMLINK','INCOMPLETE_EXTERNAL_SOURCE_MAP','INVALID_ANDROID_EXPORT_METADATA','INVALID_ARGUMENTS','INVALID_AUDIT_COUNTS','INVALID_AUDIT_ENTRY','INVALID_AUDIT_LOCK_BINDING','INVALID_AUDIT_OR_LOCKFILE','INVALID_HERMES_DISASSEMBLY','INVALID_LEAF_ADVISORY','INVALID_OR_MISSING_JSON','MISSING_ANONYMOUS_AUTH_BINDING','MISSING_ARGUMENTS','MISSING_COMPOSED_BUNDLE_MAP','MISSING_EXTERNAL_SOURCE_MAP','MISSING_HERMES_DISASSEMBLY','NATIVE_RUNTIME_MISMATCH','NON_ANON_EMBEDDED_JWT','NOT_HERMES_BYTECODE','PRIVATE_CREDENTIAL_PATTERN','PRODUCTION_BINDING_MISMATCH','SAFE_DIRECTORY_NOT_EMPTY','SOURCE_COMMIT_NOT_REVIEWED','UNCLASSIFIED_EMBEDDED_JWT','UNSAFE_ASSET_TYPE','UNSAFE_COPY_PATH','UNSAFE_EXPORT_PATH','UNSAFE_OR_MISSING_EXPORT_FILE','UNSAFE_OUTPUT_DIRECTORY','UNSAFE_SUMMARY']);
const isInspectorFailureCode=code=>typeof code==='string'&&code.length<=200&&code.split('+').every(part=>inspectorFailureCodes.has(part));
for(const code of ['URI_BACKPORT_MISSING','URI_BACKPORT_AMBIGUOUS','URI_BACKPORT_SOURCE_MISMATCH'])inspectorFailureCodes.add(code);
export function scannerFailureCode(stderr){
  for(const line of String(stderr).trim().split(/\r?\n/).reverse())try{const value=JSON.parse(line);if(value.status==='FAIL'&&isInspectorFailureCode(value.code))return value.code;}catch{/* Never surface raw scanner/process output. */}
  return null;
}
export function failureDiagnostic(run){
  const spawnCodes=new Set(['ENOENT','EACCES','ETIMEDOUT','ENOBUFS','EPIPE']);
  const result={exit:Number.isInteger(run.status)?String(run.status):'none',spawn:spawnCodes.has(run.error?.code)?run.error.code:'none'};
  const text=String(run.stderr??'')+'\n'+String(run.stdout??'');
  const fixed=[
    ['fingerprint failed','FINGERPRINT_COMMAND_FAILED'],['Official fingerprint output was not valid JSON','FINGERPRINT_INVALID_JSON'],
    ['Natural fingerprint does not match public57','NATURAL_RUNTIME_MISMATCH'],['hermes-export failed','HERMES_EXPORT_FAILED'],
    ['Expo export metadata unavailable','EXPORT_METADATA_UNAVAILABLE'],['Android export bundle path is invalid','EXPORT_BUNDLE_PATH_INVALID'],
    ['hermes-disassembly failed','HERMES_DISASSEMBLY_FAILED'],['inspection failed','INSPECTION_FAILED'],
    ['unchanged-tracked-source failed','TRACKED_SOURCE_CHANGED'],['Scanner did not create a safe receipt','SAFE_RECEIPT_MISSING'],
    ['uri-backport-check failed','URI_BACKPORT_CHECK_FAILED'],
  ];
  const match=fixed.find(([phrase])=>text.includes(phrase));
  if(match)result.stage=match[1];
  else if(/(?:not authorized|unauthorized|invalid (?:expo )?token|authentication failed)/i.test(text))result.stage='EAS_AUTHORIZATION_FAILED';
  else if(/(?:unexpected argument|nonexistent flag|unknown (?:flag|command)|missing .*required argument)/i.test(text))result.stage='EAS_CLI_ARGUMENT_ERROR';
  else if(/(?:command not found|not found|no such file or directory)/i.test(text))result.stage='EAS_CHILD_OR_FILE_NOT_FOUND';
  const code=scannerFailureCode(text)??text.match(/inspection failed: ([A-Z0-9_+]{1,200}); private output was not published/)?.[1]??text.match(/inspection failed \[[^\]\r\n]{0,300}\binspection=([A-Z0-9_+]{1,200})(?:;|\])/)?.[1];
  if(isInspectorFailureCode(code))result.inspection=code;
  const stages=new Set([...fixed.map(([,code])=>code),'EAS_AUTHORIZATION_FAILED','EAS_CLI_ARGUMENT_ERROR','EAS_CHILD_OR_FILE_NOT_FOUND']);
  const nested=text.match(/failed \[[^\]\r\n]{0,200}\bstage=([A-Z0-9_]{1,80})(?:;|\])/)?.[1];
  if(stages.has(nested)&&nested!==result.stage)result.innerStage=nested;
  return result;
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
  if(run.error||!allowed.includes(run.status)){
    const diagnostic=failureDiagnostic(run);
    const details=Object.entries(diagnostic).map(([key,value])=>`${key}=${value}`).join('; ');
    throw new Error(`${name} failed [${details}]; private output was not published`);
  }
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
  execute(process.execPath,[path.join(app,'scripts/patch-legacy57-uri-decoder.mjs'),'--app',app,'--check'],{cwd:app,environment:metroEnvironment(process.env),privateDir,name:'uri-backport-check',timeout:30_000});
  if(mode==='production'){
    if(!process.env.EXPO_TOKEN)throw new Error('Existing Expo repository credential unavailable');
    const command=environmentCommand([process.execPath,self,'inside-production',app,eas,privateDir,safeDir]);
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
