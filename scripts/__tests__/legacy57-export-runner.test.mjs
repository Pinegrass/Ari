import {test} from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {metroEnvironment,parseArguments,shellQuote,environmentCommand,scannerFailureCode,failureDiagnostic,execute,SOURCE,RUNTIME} from '../run-legacy57-export.mjs';

test('Metro has the reviewed production profile/public bindings but no Expo/provider/GitHub credential or dotenv loading',()=>{
  const env=metroEnvironment({PATH:'/bin',HOME:'/home/runner',TMPDIR:'/tmp/owned',EXPO_TOKEN:'synthetic-expo',SENTRY_AUTH_TOKEN:'synthetic-sentry',DEEPSEEK_API_KEY:'synthetic-private',GITHUB_TOKEN:'synthetic-github',NODE_OPTIONS:'--require unsafe',EXPO_PUBLIC_API_URL:'https://production.fixture.invalid/api',EXPO_PUBLIC_SUPABASE_ANON_KEY:'public-fixture',APP_VARIANT:'other'});
  assert.equal(env.EXPO_PUBLIC_API_URL,'https://production.fixture.invalid/api');assert.equal(env.EXPO_PUBLIC_SUPABASE_ANON_KEY,'public-fixture');
  for(const key of ['EXPO_TOKEN','SENTRY_AUTH_TOKEN','DEEPSEEK_API_KEY','GITHUB_TOKEN','NODE_OPTIONS'])assert.equal(env[key],undefined);
  assert.equal(env.APP_VARIANT,'production');assert.equal(env.EAS_BUILD_PROFILE,'internal-release');assert.equal(env.EXPO_NO_DOTENV,'1');assert.equal(env.SENTRY_DISABLE_AUTO_UPLOAD,'true');
});
test('the authenticated shell command safely quotes paths without evaluating substitutions',()=>{assert.equal(shellQuote("/tmp/a'b $(unsafe)"),"'/tmp/a'\"'\"'b $(unsafe)'");});
test('EAS23.2 outer-quote sanitizer leaves every argv quote intact with the literal exec prefix',()=>{
  const sanitize=command=>{const first=command[0],last=command[command.length-1];return first==='"'&&last==='"'||first==="'"&&last==="'"?command.slice(1,-1):command;};
  const argv=['/node path/node',"/inspection/owner's helper.mjs",'inside-production','/app $(not-executed)','/private','/safe'];
  const old=argv.map(shellQuote).join(' ');assert.notEqual(sanitize(old),old);
  const command=environmentCommand(argv);assert.equal(sanitize(command),command);assert.equal(command,`exec ${old}`);assert.ok(command.includes("'/app $(not-executed)'"));
});
test('reviewed source/runtime are fixed rather than dispatch-controlled compatibility overrides',()=>{assert.equal(SOURCE,'c222dd16b42ee9764aa85a584571fa86985aaa5f');assert.equal(RUNTIME,'84cc28590bb0a1fffcf4a346d97bd40e18faac45');});
test('export paths must be explicit and safe/private output roots remain separate',()=>{
  const root=path.resolve('fixture');const good=['production',path.join(root,'app'),path.join(root,'eas'),path.join(root,'private'),path.join(root,'safe')];
  assert.equal(parseArguments(good).mode,'production');assert.throws(()=>parseArguments(['production','relative',...good.slice(2)]));assert.throws(()=>parseArguments(['publish',...good.slice(1)]));
  assert.throws(()=>parseArguments([...good.slice(0,4),path.join(root,'private','safe')]));assert.throws(()=>parseArguments([...good.slice(0,3),good[1],good[4]]));
  assert.throws(()=>parseArguments([...good.slice(0,3),path.join(root,'app','private'),good[4]]));
});
test('only bounded scanner error codes can reach a runner failure, never arbitrary process output',()=>{
  assert.equal(scannerFailureCode('warning\n{"status":"FAIL","code":"PRIVATE_CREDENTIAL_PATTERN+NON_ANON_EMBEDDED_JWT"}'),'PRIVATE_CREDENTIAL_PATTERN+NON_ANON_EMBEDDED_JWT');
  for(const text of ['sensitive arbitrary output','{"status":"FAIL","code":"private secret value"}','{"status":"PASS","code":"UNSAFE_EXPORT_PATH"}'])assert.equal(scannerFailureCode(text),null);
});
test('safe diagnostics classify fixed nested failures and spawn/exit codes without raw data',()=>{
  const raw='sensitive-token /private/user-path\nhermes-export failed; private output was not published';
  assert.deepEqual(failureDiagnostic({status:1,stderr:raw}),{exit:'1',spawn:'none',stage:'HERMES_EXPORT_FAILED'});
  assert.deepEqual(failureDiagnostic({status:null,error:{code:'ENOENT',message:raw}}),{exit:'none',spawn:'ENOENT'});
  assert.deepEqual(failureDiagnostic({status:1,stderr:'private-prefix inspection failed: NON_ANON_EMBEDDED_JWT; private output was not published'}),{exit:'1',spawn:'none',stage:'INSPECTION_FAILED',inspection:'NON_ANON_EMBEDDED_JWT'});
  assert.deepEqual(failureDiagnostic({status:1,stderr:'inspection failed [exit=1; spawn=none; inspection=NON_ANON_EMBEDDED_JWT]; private output was not published'}),{exit:'1',spawn:'none',stage:'INSPECTION_FAILED',inspection:'NON_ANON_EMBEDDED_JWT'});
  assert.deepEqual(failureDiagnostic({status:1,stderr:'fingerprint failed [exit=1; spawn=none; stage=EAS_AUTHORIZATION_FAILED]; private output was not published'}),{exit:'1',spawn:'none',stage:'FINGERPRINT_COMMAND_FAILED',innerStage:'EAS_AUTHORIZATION_FAILED'});
  assert.deepEqual(failureDiagnostic({status:127,stderr:'/hidden path: command not found'}),{exit:'127',spawn:'none',stage:'EAS_CHILD_OR_FILE_NOT_FOUND'});
  assert.equal(JSON.stringify(failureDiagnostic({status:1,stderr:raw})).includes('sensitive-token'),false);
  assert.deepEqual(failureDiagnostic({status:1,stderr:'uri-backport-check failed [exit=1; spawn=none]; private output was not published'}),{exit:'1',spawn:'none',stage:'URI_BACKPORT_CHECK_FAILED'});
  assert.equal(scannerFailureCode('{"status":"FAIL","code":"URI_BACKPORT_SOURCE_MISMATCH"}'),'URI_BACKPORT_SOURCE_MISMATCH');
});
function privateFixture(action){
  const root=fs.realpathSync(process.env.TEMP??os.tmpdir()),dir=fs.mkdtempSync(path.join(root,'ari-legacy57-stream-'));
  try{return action(dir);}finally{const resolved=fs.realpathSync(dir);assert.ok(resolved.startsWith(root+path.sep)&&path.basename(resolved).startsWith('ari-legacy57-stream-'));fs.rmSync(resolved,{recursive:true});}
}
test('streamed child output exceeds a tiny buffer limit without being returned or truncated',()=>privateFixture(dir=>{
  const output=execute(process.execPath,['-e','for(let i=0;i<32;i++)process.stdout.write(Buffer.alloc(65536,97));'],{cwd:dir,environment:process.env,privateDir:dir,name:'streamed',stream:true,maxBuffer:1024,timeout:10_000});
  assert.equal(output,'');assert.equal(fs.statSync(path.join(dir,'streamed.stdout.private')).size,2*1024*1024);assert.equal(fs.statSync(path.join(dir,'streamed.stderr.private')).size,0);
}));
test('a failed streamed child keeps its raw error private and reports only command failure',()=>privateFixture(dir=>{
  assert.throws(()=>execute(process.execPath,['-e','process.stderr.write("SYNTHETIC_PRIVATE_ERROR");process.exitCode=7;'],{cwd:dir,environment:process.env,privateDir:dir,name:'stream-error',stream:true,timeout:10_000}),error=>error.message==='stream-error failed [exit=7; spawn=none]; private output was not published');
  assert.equal(fs.readFileSync(path.join(dir,'stream-error.stderr.private'),'utf8'),'SYNTHETIC_PRIVATE_ERROR');
}));

test('unrecognized uppercase material cannot escape through diagnostic code fields',()=>{
 assert.equal(scannerFailureCode('{"status":"FAIL","code":"SYNTHETIC_PRIVATE_UPPERCASE"}'),null);
 const result=failureDiagnostic({status:1,stderr:'inspection failed: SYNTHETIC_PRIVATE_UPPERCASE; private output was not published'});
 assert.deepEqual(result,{exit:'1',spawn:'none',stage:'INSPECTION_FAILED'});
 assert.equal(JSON.stringify(result).includes('SYNTHETIC_PRIVATE_UPPERCASE'),false);
});
