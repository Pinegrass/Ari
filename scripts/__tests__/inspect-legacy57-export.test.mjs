import {spawnSync} from 'node:child_process';
import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {inspectExport,REVIEWED_SOURCE,EXPECTED_RUNTIME,URI_BACKPORT_SHA256} from '../inspect-legacy57-export.mjs';
const hardenedDecoder=fs.readFileSync(new URL('./fixtures/decode-uri-component-hardened.index.txt',import.meta.url),'utf8');
const roots=[];
afterEach(()=>{for(const root of roots.splice(0))fs.rmSync(root,{recursive:true,force:true});});
const jwt=role=>`${Buffer.from(JSON.stringify({alg:'HS256'})).toString('base64url')}.${Buffer.from(JSON.stringify({role,ref:'cazigdaoqeoqnqwajibf'})).toString('base64url')}.synthetic_signature`;
function fixture(){
 const root=fs.mkdtempSync(path.join(process.env.TEMP||os.tmpdir(),'ari-inspector-'));roots.push(root);
 const exp=path.join(root,'private-export');fs.mkdirSync(path.join(exp,'assets'),{recursive:true});
 const put=(file,value)=>fs.writeFileSync(path.join(root,file),typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value));
 const hbc=Buffer.alloc(32);hbc.writeBigUInt64LE(0x1f1903c103bc1fc6n);hbc.writeUInt32LE(98,8);put('private-export/index.hbc',hbc);put('private-export/assets/font',Buffer.from('synthetic-font'));
 const metadata={version:0,bundler:'metro',fileMetadata:{android:{bundle:'index.hbc',assets:[{path:'assets/font',ext:'ttf'}]}}};put('private-export/metadata.json',metadata);
 const dump=`Bytecode File Information:\nGlobal String Table:\nhttps://web-production-7c65f.up.railway.app/api\nhttps://cazigdaoqeoqnqwajibf.supabase.co\n${jwt('anon')}\nFunction<global>\n`;put('hermes.txt',dump);
 const map={version:3,sources:['/runner/app/src/api.ts','/runner/app/node_modules/vulnerable/index.js','/runner/app/node_modules/consumer/index.js'],sourcesContent:['const source = true;','function decode(input) {return input;} module.exports=decode;',"const decode=require('vulnerable'); function handleURL(url){return decode(url);}"],names:[],mappings:''};put('private-export/index.hbc.map',map);
 map.sources.push('/runner/app/node_modules/decode-uri-component/index.js');map.sourcesContent.push(hardenedDecoder);put('private-export/index.hbc.map',map);
 const leaf=(name,severity)=>({source:123,name,dependency:name,title:'Synthetic advisory',url:'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',severity,range:'<2'});
 const audit={vulnerabilities:{vulnerable:{severity:'high',nodes:['node_modules/vulnerable'],via:[leaf('vulnerable','high')]},consumer:{severity:'high',nodes:['node_modules/consumer'],via:['vulnerable']},'tool-only':{severity:'critical',nodes:['node_modules/tool-only'],via:[leaf('tool-only','critical')]}},metadata:{vulnerabilities:{info:0,low:0,moderate:0,high:2,critical:1,total:3}}};put('audit.json',audit);
 const fp={hash:EXPECTED_RUNTIME,sources:[{type:'dir',filePath:'node_modules/tool-only',reasons:['expoConfigPlugins']}]};put('fingerprint.json',fp);
 const lock={packages:{'node_modules/vulnerable':{version:'1.2.3'},'node_modules/consumer':{version:'5.0.0'},'node_modules/tool-only':{version:'0.8.13'}}};put('lock.json',lock);
 const options={exportDir:exp,disassembly:path.join(root,'hermes.txt'),fingerprint:path.join(root,'fingerprint.json'),audit:path.join(root,'audit.json'),lockfile:path.join(root,'lock.json'),sourceCommit:REVIEWED_SOURCE,expectedSourceCommit:REVIEWED_SOURCE,safeDir:path.join(root,'safe')};
 return{root,exp,options,put,map,fp,audit,metadata,dump};
}
function rejected(f,code){assert.throws(()=>inspectExport(f.options),new RegExp(code));assert.equal(fs.existsSync(f.options.safeDir),false);}
test('copies only declared Hermes export payload, excludes raw inputs and reports leaf vs dependency rollups honestly',()=>{
 const f=fixture();f.put('private-export/unreferenced.log','not uploaded');const result=inspectExport(f.options);
 assert.equal(result.status,'PASS');assert.equal(result.securityGreen,false);assert.equal(result.requiresSecurityReview,true);assert.deepEqual(result.audit.counts,{info:0,low:0,moderate:0,high:2,critical:1,total:3});assert.equal(result.audit.bundledHighCritical.length,1);
 assert.deepEqual(result.uriDecoderBackport,{verified:true,algorithm:'0.5.1',retainedPackageVersion:'0.2.2',composedSourceEntries:1,sourceSha256:URI_BACKPORT_SHA256});
 const leaf=result.audit.bundledHighCritical[0];assert.equal(leaf.package,'vulnerable');assert.ok(leaf.functionNames.includes('decode'));assert.deepEqual(leaf.consumerSources,['node_modules/consumer/index.js']);assert.equal(result.audit.packages.find(row=>row.name==='tool-only').classification,'not_in_metro_native_or_config_input');
 assert.deepEqual(fs.readdirSync(f.options.safeDir).sort(),['assets','index.hbc','inspection-summary.json','metadata.json']);assert.equal(fs.existsSync(path.join(f.options.safeDir,'index.hbc.map')),false);
 const summary=fs.readFileSync(path.join(f.options.safeDir,'inspection-summary.json'),'utf8');assert.equal(summary.includes('/runner/app'),false);assert.equal(summary.includes(jwt('anon')),false);
});

test('hardened source fixture matches the application-owned committed bytes and reviewed source pin',()=>{
 assert.equal(crypto.createHash('sha256').update(hardenedDecoder).digest('hex'),URI_BACKPORT_SHA256);assert.equal(REVIEWED_SOURCE,'c222dd16b42ee9764aa85a584571fa86985aaa5f');
});
test('rejects missing decoder from the actual composed map',()=>{const f=fixture();f.map.sources.pop();f.map.sourcesContent.pop();f.put('private-export/index.hbc.map',f.map);rejected(f,'URI_BACKPORT_MISSING');});
test('rejects unpatched or modified decoder source without normalizing away differences',()=>{const f=fixture();f.map.sourcesContent[3]=hardenedDecoder+'\n// changed';f.put('private-export/index.hbc.map',f.map);rejected(f,'URI_BACKPORT_SOURCE_MISMATCH');});
for(const content of [hardenedDecoder,'module.exports = legacyDecoder;'])test('rejects multiple decoder entries in the actual composed map',()=>{const f=fixture();f.map.sources.push('/runner/app/node_modules/other/node_modules/decode-uri-component/index.js');f.map.sourcesContent.push(content);f.put('private-export/index.hbc.map',f.map);rejected(f,'URI_BACKPORT_AMBIGUOUS');});
test('a patched decoder in an unrelated map cannot substitute for the actual bundle map',()=>{const f=fixture();f.put('private-export/another.map',f.map);f.map.sources.pop();f.map.sourcesContent.pop();f.put('private-export/index.hbc.map',f.map);rejected(f,'URI_BACKPORT_MISSING');});
test('an extra map containing old decoder bytes is rejected alongside a fixed composed map',()=>{const f=fixture();f.map.sourcesContent[3]='module.exports = legacyDecoder;';f.put('private-export/another.map',f.map);rejected(f,'URI_BACKPORT_SOURCE_MISMATCH');});
test('a Windows-separated decoder path still requires the same exact hardened source',()=>{const f=fixture();f.map.sources[3]='C:\\runner\\app\\node_modules\\decode-uri-component\\index.js';f.put('private-export/index.hbc.map',f.map);assert.equal(inspectExport(f.options).uriDecoderBackport.verified,true);});
test('maps nested resolved package paths and Windows separators to the installed lock version',()=>{
 const f=fixture();f.map.sources[1]='C:\\runner\\app\\node_modules\\parent\\node_modules\\vulnerable\\index.js';f.audit.vulnerabilities.vulnerable.nodes=['node_modules/parent/node_modules/vulnerable'];f.put('private-export/index.hbc.map',f.map);f.put('audit.json',f.audit);f.put('lock.json',{packages:{'node_modules/parent/node_modules/vulnerable':{version:'1.2.3'},'node_modules/consumer':{version:'5.0.0'},'node_modules/tool-only':{version:'0.8.13'}}});
 const result=inspectExport(f.options);assert.equal(result.audit.packages.find(row=>row.name==='vulnerable').metroIncluded,true);
});
for(const role of ['service_role','authenticated','unknown'])test(`rejects ${role} token in any map sourceContent, without copying files`,()=>{const f=fixture();f.map.sourcesContent[0]=jwt(role);f.put('private-export/index.hbc.map',f.map);rejected(f,'NON_ANON_EMBEDDED_JWT');});
for(const secret of ['-----BEGIN PRIVATE KEY-----','sb_secret_syntheticprivatevalue','sk-proj-syntheticprivatevalue123','github_pat_syntheticprivatevalue123'])test('rejects private credential pattern without echoing it',()=>{const f=fixture();f.put('hermes.txt',f.dump+'\n'+secret);rejected(f,'PRIVATE_CREDENTIAL_PATTERN');});
test('scans additional external maps even when the main composed map is clean',()=>{const f=fixture();f.map.sourcesContent[0]='-----BEGIN EC PRIVATE KEY-----';f.put('private-export/another.map',f.map);rejected(f,'PRIVATE_CREDENTIAL_PATTERN');});
test('rejects missing sourcesContent rather than claiming whole-map secret scanning',()=>{const f=fixture();f.map.sourcesContent[0]=null;f.put('private-export/index.hbc.map',f.map);rejected(f,'INCOMPLETE_EXTERNAL_SOURCE_MAP');});
test('rejects missing external source maps',()=>{const f=fixture();fs.unlinkSync(path.join(f.exp,'index.hbc.map'));rejected(f,'MISSING_EXTERNAL_SOURCE_MAP');});
test('rejects fake JavaScript bundle instead of Hermes',()=>{const f=fixture();f.put('private-export/index.hbc','plain javascript source');rejected(f,'NOT_HERMES_BYTECODE');});
test('requires actual disassembly header/function/string-table structure',()=>{const f=fixture();f.put('hermes.txt','not Hermes '+f.dump.replace('Bytecode File Information','fake'));rejected(f,'INVALID_HERMES_DISASSEMBLY');});
test('rejects production API mismatch',()=>{const f=fixture();f.put('hermes.txt',f.dump.replace('web-production-7c65f','staging'));rejected(f,'PRODUCTION_BINDING_MISMATCH');});
test('rejects staging Auth binding even alongside a production binding',()=>{const f=fixture();f.put('hermes.txt',f.dump+' https://fzrlbodokgisxcyblmhm.supabase.co');rejected(f,'PRODUCTION_BINDING_MISMATCH');});
test('requires actual anonymous auth key in disassembly, not just source placeholders',()=>{const f=fixture();f.put('hermes.txt',f.dump.replace(jwt('anon'),''));rejected(f,'MISSING_ANONYMOUS_AUTH_BINDING');});
test('rejects changed native fingerprint with no override',()=>{const f=fixture();f.fp.hash='different';f.put('fingerprint.json',f.fp);rejected(f,'NATIVE_RUNTIME_MISMATCH');});
test('rejects unreviewed source commit',()=>{const f=fixture();f.options.sourceCommit='0'.repeat(40);rejected(f,'SOURCE_COMMIT_NOT_REVIEWED');});
test('the earlier unhardened a925 export cannot satisfy the new exact-source gate',()=>{const f=fixture();f.options.sourceCommit='a9253815778b47cc33cf986db9024c1d2c2c59e4';rejected(f,'SOURCE_COMMIT_NOT_REVIEWED');});
test('rejects npm audit errors instead of treating them as zero advisories',()=>{const f=fixture();f.put('audit.json',{error:{code:'NO_AUDIT'}});rejected(f,'INVALID_AUDIT_OR_LOCKFILE');});
test('rejects inconsistent audit counts',()=>{const f=fixture();f.audit.metadata.vulnerabilities.total=99;f.put('audit.json',f.audit);rejected(f,'INVALID_AUDIT_COUNTS');});
test('rejects traversal in metadata asset paths',()=>{const f=fixture();f.metadata.fileMetadata.android.assets[0].path='../secret';f.put('private-export/metadata.json',f.metadata);rejected(f,'UNSAFE_EXPORT_PATH');});
test('never overwrites a nonempty output directory',()=>{const f=fixture();fs.mkdirSync(f.options.safeDir);fs.writeFileSync(path.join(f.options.safeDir,'keep'),'existing');assert.throws(()=>inspectExport(f.options),/SAFE_DIRECTORY_NOT_EMPTY/);assert.equal(fs.readFileSync(path.join(f.options.safeDir,'keep'),'utf8'),'existing');});

test('requires the composed source map paired with the actual Hermes bundle',()=>{const f=fixture();fs.renameSync(path.join(f.exp,'index.hbc.map'),path.join(f.exp,'unrelated.map'));rejected(f,'MISSING_COMPOSED_BUNDLE_MAP');});
test('scans map names/metadata as well as decoded sourceContent',()=>{const f=fixture();f.map.names=['sb_secret_syntheticprivatevalue'];f.put('private-export/index.hbc.map',f.map);rejected(f,'PRIVATE_CREDENTIAL_PATTERN');});
test('scans all declared asset payloads before safe copying',()=>{const f=fixture();f.put('private-export/assets/font','-----BEGIN PRIVATE KEY-----');rejected(f,'PRIVATE_CREDENTIAL_PATTERN');});
test('requires each audited installed path to resolve to its locked package version',()=>{const f=fixture();f.put('lock.json',{packages:{}});rejected(f,'INVALID_AUDIT_LOCK_BINDING');});
test('rejects backslash paths rather than creating traversal-prone cross-platform artifacts',()=>{const f=fixture();f.metadata.fileMetadata.android.assets[0].path='assets'+String.fromCharCode(92)+'font';f.put('private-export/metadata.json',f.metadata);rejected(f,'UNSAFE_EXPORT_PATH');});
test('rejects Windows absolute metadata paths on every host platform',()=>{const f=fixture();f.metadata.fileMetadata.android.bundle='C:/private/secret.hbc';f.put('private-export/metadata.json',f.metadata);rejected(f,'UNSAFE_EXPORT_PATH');});
test('CLI surfaces only an allowlisted failure code, never a private path or secret',()=>{
 const f=fixture();const args=[fileURLToPath(new URL('../inspect-legacy57-export.mjs',import.meta.url)),'--export-dir',f.exp,'--disassembly',f.options.disassembly,'--fingerprint',f.options.fingerprint,'--audit',path.join(f.root,'DO_NOT_ECHO_PRIVATE_KEY.json'),'--lockfile',f.options.lockfile,'--source-commit',REVIEWED_SOURCE,'--safe-dir',f.options.safeDir];
 const result=spawnSync(process.execPath,args,{cwd:f.root,encoding:'utf8'});assert.equal(result.status,1);assert.equal(result.stdout,'');assert.deepEqual(JSON.parse(result.stderr),{status:'FAIL',code:'INVALID_OR_MISSING_JSON'});assert.equal(result.stderr.includes(f.root),false);assert.equal(fs.existsSync(f.options.safeDir),false);
});
