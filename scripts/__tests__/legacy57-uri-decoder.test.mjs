import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import upstream from '../../vendor/decode-uri-component-0.5.1/upstream-index.mjs';
import {patchDecoder,INTEGRITY} from '../patch-legacy57-uri-decoder.mjs';
const require=createRequire(import.meta.url),decode=require('../../vendor/decode-uri-component-0.5.1/index.cjs');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const vendor=path.join(root,'vendor/decode-uri-component-0.5.1');
const old=fs.readFileSync(new URL('./fixtures/decode-uri-component-0.2.2.index.txt',import.meta.url));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function fixture(action){
  const temp=fs.realpathSync(process.env.TEMP??os.tmpdir()),app=fs.mkdtempSync(path.join(temp,'ari-uri-backport-')),directory=path.join(app,'node_modules/decode-uri-component');fs.mkdirSync(directory,{recursive:true});
  fs.writeFileSync(path.join(directory,'package.json'),JSON.stringify({name:'decode-uri-component',version:'0.2.2'}));fs.writeFileSync(path.join(directory,'index.js'),old);
  try{return action(app,directory);}finally{const resolved=fs.realpathSync(app);assert.ok(resolved.startsWith(temp+path.sep)&&path.basename(resolved).startsWith('ari-uri-backport-'));fs.rmSync(resolved,{recursive:true});}
}
test('verified upstream, original fixture, full MIT license and installed replacement have pinned hashes',()=>{
  assert.equal(sha(old),INTEGRITY.original);assert.equal(sha(fs.readFileSync(path.join(vendor,'upstream-index.mjs'))),INTEGRITY.upstream);assert.equal(sha(fs.readFileSync(path.join(vendor,'LICENSE'))),INTEGRITY.license);assert.equal(sha(fs.readFileSync(path.join(vendor,'index.cjs'))),INTEGRITY.patched);
  const source=fs.readFileSync(path.join(vendor,'index.cjs'),'utf8');assert.ok(source.includes(fs.readFileSync(path.join(vendor,'LICENSE'),'utf8').trim()));assert.equal(typeof decode,'function');
});
test('CJS backport matches fixed upstream with legacy plus normalization on Unicode and malformed inputs',()=>{
  const corpus=['','hello','a+b+c','%2B+%20','%41%42%43','%E2%82%AC','%F0%9F%98%80','%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87','%D9%85%D8%B1%D8%AD%D8%A8%D8%A7','%','%G0','%zz','%C2','%FE%FF','%FF%FE','%fe%ff','%E0%A4%A','%F0%80%80%80','%ED%A0%80','x%80y%C2%A9z%zz','%25C2%25A9','💰+café+नमस्ते+مرحبا','\uD800','%00%7F+%C3%A5%zz'];
  for(let byte=0;byte<256;byte++)corpus.push(`before+%${byte.toString(16).padStart(2,'0')}+after%zz`);
  for(let index=0;index<800;index++){let value='';for(let position=0;position<8;position++)value+=['%C3%A5','%zz','+','%E2%82%AC','%80','%25','text','%F0%9F%98%80'][(index*17+position*13)%8];corpus.push(value);}
  for(const input of corpus)assert.equal(decode(input),upstream(input.replace(/\+/g,' ')),JSON.stringify(input));
});
test('legacy function rejects nonstrings with the existing TypeError contract',()=>{for(const value of [null,undefined,4,true,{},[]])assert.throws(()=>decode(value),{name:'TypeError',message:`Expected \`encodedURI\` to be of type \`string\`, got \`${typeof value}\``});});
test('patch accepts only exact original source, then is idempotent without relabeling package metadata',()=>fixture((app,directory)=>{
  const metadata=fs.readFileSync(path.join(directory,'package.json'));
  assert.throws(()=>patchDecoder(app,{checkOnly:true}),/URI_PATCH_NOT_APPLIED/);assert.equal(sha(fs.readFileSync(path.join(directory,'index.js'))),INTEGRITY.original);
  assert.equal(patchDecoder(app).status,'PATCHED');assert.equal(patchDecoder(app).status,'ALREADY_PATCHED');assert.equal(patchDecoder(app,{checkOnly:true}).indexSha256,INTEGRITY.patched);assert.deepEqual(fs.readFileSync(path.join(directory,'package.json')),metadata);
}));
test('unknown installed source fails before any write',()=>fixture((app,directory)=>{
  const unknown='module.exports=()=>"UNRECOGNIZED";';fs.writeFileSync(path.join(directory,'index.js'),unknown);assert.throws(()=>patchDecoder(app),/URI_PATCH_UNKNOWN_INSTALLED_SOURCE/);assert.equal(fs.readFileSync(path.join(directory,'index.js'),'utf8'),unknown);
}));
test('unknown package version fails before any write',()=>fixture((app,directory)=>{
  fs.writeFileSync(path.join(directory,'package.json'),JSON.stringify({name:'decode-uri-component',version:'0.2.3'}));assert.throws(()=>patchDecoder(app),/URI_PATCH_UNEXPECTED_PACKAGE_VERSION/);assert.equal(sha(fs.readFileSync(path.join(directory,'index.js'))),INTEGRITY.original);
}));
test('vendor tampering cannot be installed even onto a known original',()=>fixture((app,directory)=>{
  const altered=path.join(app,'vendor');fs.mkdirSync(altered);for(const name of ['index.cjs','upstream-index.mjs','LICENSE'])fs.copyFileSync(path.join(vendor,name),path.join(altered,name));fs.appendFileSync(path.join(altered,'index.cjs'),'// modified');assert.throws(()=>patchDecoder(app,{vendorDir:altered}),/URI_PATCH_VENDOR_INTEGRITY_FAILED/);assert.equal(sha(fs.readFileSync(path.join(directory,'index.js'))),INTEGRITY.original);
}));
test('real query-string resolves the patched CommonJS decoder and preserves query/url behavior',()=>fixture((app,directory)=>{
  fs.cpSync(path.dirname(require.resolve('query-string/package.json')),path.join(app,'node_modules/query-string'),{recursive:true});
  for(const dependency of ['strict-uri-encode','split-on-first','filter-obj'])fs.cpSync(path.dirname(require.resolve(`${dependency}/package.json`)),path.join(app,'node_modules',dependency),{recursive:true});
  patchDecoder(app);const localRequire=createRequire(path.join(app,'entry.cjs')),query=localRequire('query-string');assert.equal(sha(fs.readFileSync(localRequire.resolve('decode-uri-component'))),INTEGRITY.patched);
  assert.deepEqual({...query.parse('name=Fatima+Sheikh&plus=%2B&unicode=%E2%82%AC&bad=%C3%A5%zz&repeat=a&repeat=b&flag')},{bad:'å%zz',flag:null,name:'Fatima Sheikh',plus:'+',repeat:['a','b'],unicode:'€'});
  assert.equal(query.stringify({name:'Fatima Sheikh',plus:'+',unicode:'€'}),'name=Fatima%20Sheikh&plus=%2B&unicode=%E2%82%AC');
  assert.deepEqual({...query.parseUrl('ari://callback?code=abc%2B123&state=a+b').query},{code:'abc+123',state:'a b'});
}));
test('fixed malformed224KB decoding completes in a separate bounded child, never running the old decoder',()=>{
  const code=`const decode=require(${JSON.stringify(path.join(vendor,'index.cjs'))});let input='';for(let i=0;i<32000;i++)input+='%'+Math.floor(i/256).toString(16).padStart(2,'0')+'%'+(i%256).toString(16).padStart(2,'0')+'x';input+='%zz';const value=decode(input);if(typeof value!=='string'||!value.endsWith('%zz'))process.exit(2);process.stdout.write(String(input.length));`;
  const result=spawnSync(process.execPath,['-e',code],{encoding:'utf8',timeout:5000,maxBuffer:1024,env:{...process.env,NODE_DISABLE_COMPILE_CACHE:'1'}});assert.equal(result.error,undefined);assert.equal(result.status,0);assert.equal(result.stdout,'224003');
});
test('CLI rejects unknown source with a fixed code and no private path or source output',()=>fixture((app,directory)=>{
  fs.writeFileSync(path.join(directory,'index.js'),'PRIVATE_UNRECOGNIZED_SOURCE');
  const result=spawnSync(process.execPath,[fileURLToPath(new URL('../patch-legacy57-uri-decoder.mjs',import.meta.url)),'--app',app],{cwd:app,encoding:'utf8',timeout:5000,maxBuffer:4096,env:{...process.env,NODE_DISABLE_COMPILE_CACHE:'1'}});
  assert.equal(result.status,1);assert.equal(result.stdout,'');assert.deepEqual(JSON.parse(result.stderr),{status:'FAIL',code:'URI_PATCH_UNKNOWN_INSTALLED_SOURCE'});assert.equal(result.stderr.includes(app),false);assert.equal(result.stderr.includes('PRIVATE_UNRECOGNIZED_SOURCE'),false);
}));
