import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const REVIEWED_SOURCE='c222dd16b42ee9764aa85a584571fa86985aaa5f';
export const EXPECTED_RUNTIME='84cc28590bb0a1fffcf4a346d97bd40e18faac45';
export const URI_BACKPORT_SHA256='c9b602f467672f91b22b6a297031067889f119ac7096c25cce25e283ad777ba6';
const API='https://web-production-7c65f.up.railway.app/api';
const AUTH='https://cazigdaoqeoqnqwajibf.supabase.co';
const STAGING_AUTH='fzrlbodokgisxcyblmhm.supabase.co';
const HERMES_MAGIC=0x1f1903c103bc1fc6n;
const FAIL_CODES=new Set(['INVALID_OR_MISSING_JSON','UNSAFE_EXPORT_PATH','UNSAFE_OR_MISSING_EXPORT_FILE','EXPORT_SYMLINK','PRIVATE_CREDENTIAL_PATTERN','NON_ANON_EMBEDDED_JWT','UNCLASSIFIED_EMBEDDED_JWT','INVALID_AUDIT_OR_LOCKFILE','INVALID_AUDIT_COUNTS','INVALID_AUDIT_ENTRY','INVALID_AUDIT_LOCK_BINDING','INVALID_LEAF_ADVISORY','SOURCE_COMMIT_NOT_REVIEWED','UNSAFE_OUTPUT_DIRECTORY','SAFE_DIRECTORY_NOT_EMPTY','NATIVE_RUNTIME_MISMATCH','INVALID_ANDROID_EXPORT_METADATA','NOT_HERMES_BYTECODE','MISSING_HERMES_DISASSEMBLY','INVALID_HERMES_DISASSEMBLY','PRODUCTION_BINDING_MISMATCH','MISSING_EXTERNAL_SOURCE_MAP','MISSING_COMPOSED_BUNDLE_MAP','INCOMPLETE_EXTERNAL_SOURCE_MAP','UNSAFE_ASSET_TYPE','MISSING_ANONYMOUS_AUTH_BINDING','UNSAFE_SUMMARY','UNSAFE_COPY_PATH','INVALID_ARGUMENTS','MISSING_ARGUMENTS','INSPECTION_FAILED']);
const fail=code=>{throw new Error(code);};
for(const code of ['URI_BACKPORT_MISSING','URI_BACKPORT_AMBIGUOUS','URI_BACKPORT_SOURCE_MISMATCH'])FAIL_CODES.add(code);
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const json=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}catch{fail('INVALID_OR_MISSING_JSON');}};
const inside=(root,file)=>file.startsWith(root+path.sep)&&file!==root;
const normalize=value=>value.split(String.fromCharCode(92)).join('/');
const safeSource=value=>{const text=normalize(value);for(const marker of ['node_modules/','src/']){const index=text.indexOf(marker);if(index>=0)return text.slice(index);}return text.split('/').slice(-2).join('/');};
function exportFile(root,relative){
 if(typeof relative!=='string'||!relative||path.isAbsolute(relative)||path.win32.isAbsolute(relative)||relative.includes(String.fromCharCode(92))||relative.split(/[\/]/).some(part=>part==='..')||relative.includes('\0'))fail('UNSAFE_EXPORT_PATH');
 const target=path.resolve(root,relative);
 if(!inside(root,target)||!fs.existsSync(target)||!fs.statSync(target).isFile()||fs.lstatSync(target).isSymbolicLink()||!inside(root,fs.realpathSync(target)))fail('UNSAFE_OR_MISSING_EXPORT_FILE');
 return target;
}
function walk(root,dir=root){
 const files=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const target=path.join(dir,entry.name);
  if(entry.isSymbolicLink())fail('EXPORT_SYMLINK');
  if(entry.isDirectory())files.push(...walk(root,target));else if(entry.isFile())files.push(path.relative(root,target));
 }
 return files;
}
function credentials(text){
 const errors=[];
 const privatePatterns=[/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/,/\bsb_secret_[A-Za-z0-9_-]{12,}/,/\bsk-(?:proj-|svcacct-)[A-Za-z0-9_-]{16,}/,/\bsk_(?:live|test)_[A-Za-z0-9]{16,}/,/\bgh[pousr]_[A-Za-z0-9]{20,}/,/\bgithub_pat_[A-Za-z0-9_]{20,}/,/\bAKIA[A-Z0-9]{16}\b/];
 if(privatePatterns.some(pattern=>pattern.test(text)))errors.push('PRIVATE_CREDENTIAL_PATTERN');
 const tokens=[...text.matchAll(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)].map(match=>match[0]);
 let anon=0;
 for(const token of new Set(tokens)){
  try{const payload=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString('utf8'));
   if(payload.role==='anon'&&payload.ref==='cazigdaoqeoqnqwajibf')anon++;else errors.push('NON_ANON_EMBEDDED_JWT');
  }catch{errors.push('UNCLASSIFIED_EMBEDDED_JWT');}
 }
 return {errors,anon};
}
function matchesNode(source,node){const s=normalize(source),n=normalize(node).replace(/^\.\//,'').replace(/\/$/,'');return s===n||s.startsWith(n+'/')||s.includes('/'+n+'/');}
function functionNames(contents){
 const names=new Set();
 for(const text of contents){
  for(const match of text.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(|\bexports\.([A-Za-z_$][\w$]*)\s*=|\bmodule\.exports\s*=\s*([A-Za-z_$][\w$]*)/g))names.add(match[1]??match[2]??match[3]);
 }
 return [...names].sort().slice(0,30);
}
function classifyAudit(audit,lock,maps,fingerprint){
 if(audit.error||!audit.vulnerabilities||!audit.metadata?.vulnerabilities||!lock.packages)fail('INVALID_AUDIT_OR_LOCKFILE');
 const counts=audit.metadata.vulnerabilities;
 if(!['info','low','moderate','high','critical','total'].every(key=>Number.isInteger(counts[key])&&counts[key]>=0))fail('INVALID_AUDIT_COUNTS');
 if(['info','low','moderate','high','critical'].reduce((sum,key)=>sum+counts[key],0)!==counts.total)fail('INVALID_AUDIT_COUNTS');
 const sources=maps.flatMap(map=>map.sources.map((source,index)=>({source:normalize(source),contents:map.sourcesContent[index]})));
 const packages=[],leafAdvisories=[];
 for(const [name,entry] of Object.entries(audit.vulnerabilities)){
  if(!Array.isArray(entry.nodes)||entry.nodes.some(node=>typeof node!=='string'||!normalize(node).startsWith('node_modules/')||normalize(node).split('/').includes('..'))||!Array.isArray(entry.via)||!['info','low','moderate','high','critical'].includes(entry.severity))fail('INVALID_AUDIT_ENTRY');
  if(entry.nodes.some(node=>typeof lock.packages[node]?.version!=='string'))fail('INVALID_AUDIT_LOCK_BINDING');
  const hits=sources.filter(source=>entry.nodes.some(node=>typeof node==='string'&&matchesNode(source.source,node)));
  const native=fingerprint.sources.filter(source=>typeof source.filePath==='string'&&entry.nodes.some(node=>matchesNode(source.filePath,node)||matchesNode(node,source.filePath)));
  const consumers=sources.filter(source=>[...source.contents.matchAll(/(?:require\s*\(\s*|import\s*\(\s*|from\s*)['"]([^'"]+)['"]/g)].some(match=>match[1]===name||match[1].startsWith(name+'/')));
  const row={name,severity:entry.severity,versions:[...new Set(entry.nodes.map(node=>lock.packages[node]?.version).filter(Boolean))].sort(),nodes:entry.nodes,
   metroIncluded:hits.length>0,metroSources:[...new Set(hits.map(hit=>safeSource(hit.source)))].slice(0,30),functionNames:functionNames(hits.map(hit=>hit.contents)),consumerSources:[...new Set(consumers.map(hit=>safeSource(hit.source)))].slice(0,30),
   fingerprintInputReasons:[...new Set(native.flatMap(source=>source.reasons??[]))].sort(),classification:hits.length?'metro_included':native.length?'not_in_metro_native_or_config_input':'not_in_metro_map',
   dependencyRollups:entry.via.filter(value=>typeof value==='string'),exploitability:'Not established by source-map inclusion or absence.'};
  packages.push(row);
  for(const advisory of entry.via.filter(value=>value&&typeof value==='object')){
   if(typeof advisory.url!=='string'||!advisory.url.startsWith('https://github.com/advisories/')||typeof advisory.title!=='string'||!['info','low','moderate','high','critical'].includes(advisory.severity))fail('INVALID_LEAF_ADVISORY');
   leafAdvisories.push({package:name,id:advisory.source??null,url:advisory.url,title:advisory.title.slice(0,240),severity:advisory.severity,range:advisory.range??null,metroIncluded:row.metroIncluded,metroSources:row.metroSources,functionNames:row.functionNames,consumerSources:row.consumerSources,classification:row.classification,fingerprintInputReasons:row.fingerprintInputReasons});
  }
 }
 const bundledHighCritical=leafAdvisories.filter(row=>row.metroIncluded&&['high','critical'].includes(row.severity));
 return {counts,packages,leafAdvisories,bundledHighCritical,requiresSecurityReview:counts.total>0,securityGreen:false,limit:'Metro inclusion is a dependency reachability signal, not proof an advisory is exploitable. Absence is not universal safety or a native/build-tool security assessment.'};
}

/** No inputs are uploaded. Only declared export payload files are copied after every structural check passes. */
export function inspectExport(options){
 const {exportDir,disassembly,fingerprint:fingerprintPath,audit:auditPath,lockfile,sourceCommit,expectedSourceCommit=REVIEWED_SOURCE,safeDir}=options;
 if(sourceCommit!==REVIEWED_SOURCE||expectedSourceCommit!==REVIEWED_SOURCE)fail('SOURCE_COMMIT_NOT_REVIEWED');
 const root=path.resolve(exportDir),safe=path.resolve(safeDir);
 if(!fs.existsSync(root)||!fs.statSync(root).isDirectory()||fs.lstatSync(root).isSymbolicLink()||root===safe||inside(root,safe)||inside(safe,root))fail('UNSAFE_OUTPUT_DIRECTORY');
 if(fs.existsSync(safe)&&(!fs.statSync(safe).isDirectory()||fs.lstatSync(safe).isSymbolicLink()||fs.readdirSync(safe).length))fail('SAFE_DIRECTORY_NOT_EMPTY');
 const fp=json(fingerprintPath);
 if(fp.hash!==EXPECTED_RUNTIME||!Array.isArray(fp.sources)||fp.sources.length===0)fail('NATIVE_RUNTIME_MISMATCH');
 const metaFile=exportFile(root,'metadata.json'),metadata=json(metaFile),android=metadata.fileMetadata?.android;
 if(metadata.bundler!=='metro'||!android||typeof android.bundle!=='string'||!Array.isArray(android.assets))fail('INVALID_ANDROID_EXPORT_METADATA');
 const bundleFile=exportFile(root,android.bundle),bundle=fs.readFileSync(bundleFile);
 if(bundle.length<16||bundle.readBigUInt64LE(0)!==HERMES_MAGIC)fail('NOT_HERMES_BYTECODE');
 let dump;try{dump=fs.readFileSync(disassembly,'utf8');}catch{fail('MISSING_HERMES_DISASSEMBLY');}
 if(!/Bytecode File Information/.test(dump)||!/Global String Table/.test(dump)||!/Function</.test(dump))fail('INVALID_HERMES_DISASSEMBLY');
 if(!dump.includes(API)||!dump.includes(AUTH)||dump.includes(STAGING_AUTH))fail('PRODUCTION_BINDING_MISMATCH');
 const mapPaths=walk(root).filter(file=>file.endsWith('.map'));
 if(!mapPaths.length)fail('MISSING_EXTERNAL_SOURCE_MAP');
 if(!mapPaths.map(normalize).includes(normalize(android.bundle)+'.map'))fail('MISSING_COMPOSED_BUNDLE_MAP');
 const maps=mapPaths.map(relative=>{
  const value=json(exportFile(root,relative));
  if(value.version!==3||!Array.isArray(value.sources)||!value.sources.length||!Array.isArray(value.sourcesContent)||value.sourcesContent.length!==value.sources.length||value.sources.some(source=>typeof source!=='string')||value.sourcesContent.some(source=>typeof source!=='string'))fail('INCOMPLETE_EXTERNAL_SOURCE_MAP');
  return value;
 });
 const composedMap=maps[mapPaths.findIndex(relative=>normalize(relative)===normalize(android.bundle)+'.map')];
 const decoderSource=source=>/(?:^|\/)node_modules\/decode-uri-component\/index\.js$/.test(normalize(source));
 const composedDecoderEntries=composedMap.sources.flatMap((source,index)=>decoderSource(source)?[{source,content:composedMap.sourcesContent[index]}]:[]);
 if(composedDecoderEntries.length===0)fail('URI_BACKPORT_MISSING');
 if(composedDecoderEntries.length!==1)fail('URI_BACKPORT_AMBIGUOUS');
 const allDecoderEntries=maps.flatMap(map=>map.sources.flatMap((source,index)=>decoderSource(source)?[{source,content:map.sourcesContent[index]}]:[]));
 if(allDecoderEntries.some(entry=>sha(Buffer.from(entry.content,'utf8'))!==URI_BACKPORT_SHA256))fail('URI_BACKPORT_SOURCE_MISMATCH');
 const assets=android.assets.map(asset=>{
  if(!asset||typeof asset.path!=='string'||typeof asset.ext!=='string'||!['png','jpg','jpeg','gif','webp','svg','ttf','otf','woff','woff2','mp3','wav','mp4','json'].includes(asset.ext.toLowerCase())||asset.path.endsWith('.map'))fail('UNSAFE_ASSET_TYPE');
  return asset.path;
 });
 const allowed=[...new Set(['metadata.json',android.bundle,...assets])];
 const scans=[credentials(dump),...maps.map(map=>credentials(JSON.stringify(map))),...maps.flatMap(map=>map.sourcesContent.map(credentials)),credentials(JSON.stringify(metadata)),...assets.map(asset=>credentials(fs.readFileSync(exportFile(root,asset)).toString('utf8')))];
 const errors=[...new Set(scans.flatMap(result=>result.errors))];if(errors.length)fail(errors.join('+'));
 if(credentials(dump).anon===0&&!/\bsb_publishable_[A-Za-z0-9_-]{16,}/.test(dump))fail('MISSING_ANONYMOUS_AUTH_BINDING');
 const audit=classifyAudit(json(auditPath),json(lockfile),maps,fp);
 const summary={status:'PASS',purpose:'Private export review only; not publication or security approval.',sourceCommit,runtime:fp.hash,
  productionBindings:{api:true,supabase:true,anonymousOnly:true,privateCredentialScanPassed:true},
  bundle:{path:android.bundle,bytes:bundle.length,sha256:sha(bundle),hermesVersion:bundle.readUInt32LE(8)},
  sourceMaps:{count:maps.length,sources:maps.reduce((sum,map)=>sum+map.sources.length,0),allSourcesContentScanned:true},
  uriDecoderBackport:{verified:true,algorithm:'0.5.1',retainedPackageVersion:'0.2.2',composedSourceEntries:composedDecoderEntries.length,sourceSha256:URI_BACKPORT_SHA256},
  audit,securityGreen:false,requiresSecurityReview:audit.requiresSecurityReview,
  artifactAllowlist:allowed.map(relative=>{const bytes=fs.readFileSync(exportFile(root,relative));return{path:normalize(relative),bytes:bytes.length,sha256:sha(bytes)};}),
  excluded:['source maps','Hermes disassembly','fingerprint raw/config','audit raw','environment','logs']};
 if(credentials(JSON.stringify(summary)).errors.length)fail('UNSAFE_SUMMARY');
 // Validate everything first; on any failure there is no safe payload directory.
 fs.mkdirSync(safe,{recursive:true});
 for(const relative of allowed){const target=path.resolve(safe,relative);if(!inside(safe,target))fail('UNSAFE_COPY_PATH');fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(exportFile(root,relative),target);}
 fs.writeFileSync(path.join(safe,'inspection-summary.json'),JSON.stringify(summary,null,2)+'\n');
 return summary;
}
function cli(){
 const names={'export-dir':'exportDir',disassembly:'disassembly',fingerprint:'fingerprint',audit:'audit',lockfile:'lockfile','source-commit':'sourceCommit','expected-source-commit':'expectedSourceCommit','safe-dir':'safeDir'};
 const options={};const args=process.argv.slice(2);
 for(let i=0;i<args.length;i+=2){const key=args[i]?.replace(/^--/,'');if(!names[key]||!args[i+1]||args[i+1].startsWith('--'))fail('INVALID_ARGUMENTS');options[names[key]]=args[i+1];}
 if(['exportDir','disassembly','fingerprint','audit','lockfile','sourceCommit','safeDir'].some(key=>typeof options[key]!=='string'))fail('MISSING_ARGUMENTS');
 const summary=inspectExport(options);console.log(JSON.stringify({status:summary.status,sourceCommit:summary.sourceCommit,runtime:summary.runtime,securityGreen:false,requiresSecurityReview:summary.requiresSecurityReview,bundledHighCritical:summary.audit.bundledHighCritical.length,allowedFiles:summary.artifactAllowlist.length}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))try{cli();}catch(error){console.error(JSON.stringify({status:'FAIL',code:typeof error?.message==='string'&&error.message.split('+').every(code=>FAIL_CODES.has(code))?error.message:'INSPECTION_FAILED'}));process.exitCode=1;}
