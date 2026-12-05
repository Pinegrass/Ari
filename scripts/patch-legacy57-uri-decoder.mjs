/** Explicit build-time JS backport. No package/version/lock/native/config writes. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const INTEGRITY=Object.freeze({
  version:'0.2.2',
  original:'3b8ba0a765e1089d11bba9a919d0d8789ecd9a6833ea078d8d9114e1db093863',
  patched:'c9b602f467672f91b22b6a297031067889f119ac7096c25cce25e283ad777ba6',
  upstream:'6a86ac891edf15c5efa0841ebb31935e3669d58b98318b57d7b08a4530317cb0',
  license:'ed7a9a0f74e43951b2520efe1a4349cb9ed5f3dff0b0f268e2e51a4d38df7ea4',
});
const self=fileURLToPath(import.meta.url);
const defaultVendor=path.resolve(path.dirname(self),'../vendor/decode-uri-component-0.5.1');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const fail=code=>{throw new Error(code);};
const failureCodes=new Set(['URI_PATCH_UNSAFE_FILE','URI_PATCH_ABSOLUTE_APP_REQUIRED','URI_PATCH_UNSAFE_PACKAGE_PATH','URI_PATCH_UNEXPECTED_PACKAGE_VERSION','URI_PATCH_VENDOR_INTEGRITY_FAILED','URI_PATCH_UNKNOWN_INSTALLED_SOURCE','URI_PATCH_NOT_APPLIED','URI_PATCH_SOURCE_CHANGED_DURING_WRITE','URI_PATCH_WRITE_VERIFICATION_FAILED','URI_PATCH_INVALID_ARGUMENTS']);
function regular(file){if(!fs.existsSync(file)||!fs.lstatSync(file).isFile()||fs.lstatSync(file).isSymbolicLink())fail('URI_PATCH_UNSAFE_FILE');return fs.readFileSync(file);}
export function patchDecoder(appRoot,{checkOnly=false,vendorDir=defaultVendor}={}){
  if(typeof appRoot!=='string'||!path.isAbsolute(appRoot))fail('URI_PATCH_ABSOLUTE_APP_REQUIRED');
  const root=fs.realpathSync(appRoot),directory=path.join(root,'node_modules/decode-uri-component');
  if(fs.realpathSync(directory)!==directory)fail('URI_PATCH_UNSAFE_PACKAGE_PATH');
  const manifest=JSON.parse(regular(path.join(directory,'package.json')).toString('utf8'));
  if(manifest.name!=='decode-uri-component'||manifest.version!==INTEGRITY.version)fail('URI_PATCH_UNEXPECTED_PACKAGE_VERSION');
  const replacement=regular(path.join(vendorDir,'index.cjs'));
  if(hash(replacement)!==INTEGRITY.patched||hash(regular(path.join(vendorDir,'upstream-index.mjs')))!==INTEGRITY.upstream||hash(regular(path.join(vendorDir,'LICENSE')))!==INTEGRITY.license)fail('URI_PATCH_VENDOR_INTEGRITY_FAILED');
  const index=path.join(directory,'index.js'),originalHash=hash(regular(index));
  if(originalHash!==INTEGRITY.original&&originalHash!==INTEGRITY.patched)fail('URI_PATCH_UNKNOWN_INSTALLED_SOURCE');
  if(originalHash===INTEGRITY.patched)return {status:'ALREADY_PATCHED',packageVersion:manifest.version,indexSha256:originalHash,upstreamAlgorithm:'0.5.1'};
  if(checkOnly)fail('URI_PATCH_NOT_APPLIED');
  const temporary=path.join(directory,`.ari-uri-backport-${crypto.randomBytes(8).toString('hex')}.tmp`);
  let created=false;
  try{
    const fd=fs.openSync(temporary,'wx',0o644);created=true;
    try{fs.writeFileSync(fd,replacement);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
    if(hash(regular(index))!==INTEGRITY.original)fail('URI_PATCH_SOURCE_CHANGED_DURING_WRITE');
    fs.renameSync(temporary,index);created=false;
    if(hash(regular(index))!==INTEGRITY.patched)fail('URI_PATCH_WRITE_VERIFICATION_FAILED');
  }finally{if(created)fs.unlinkSync(temporary);}
  return {status:'PATCHED',packageVersion:manifest.version,indexSha256:INTEGRITY.patched,upstreamAlgorithm:'0.5.1'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===self){
  try{const args=process.argv.slice(2);if(args[0]!=='--app'||!args[1]||args.length>3||args[2]&&args[2]!=='--check')fail('URI_PATCH_INVALID_ARGUMENTS');console.log(JSON.stringify(patchDecoder(args[1],{checkOnly:args[2]==='--check'})));}
  catch(error){console.error(JSON.stringify({status:'FAIL',code:failureCodes.has(error?.message)?error.message:'URI_PATCH_FAILED'}));process.exitCode=1;}
}
