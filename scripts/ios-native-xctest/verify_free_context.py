"""Fail closed before native work unless the exact reviewed public free lane is running."""
import hashlib,json,os,platform,re
from pathlib import Path
BRANCH='refs/heads/codex/ari-ios-free-gha-native-final'
HERE=Path(__file__).resolve().parent

def verify(env,repository,event,spec):
 if (env.get('GITHUB_REPOSITORY')!='Pinegrass/Ari' or env.get('GITHUB_REF')!=BRANCH
     or env.get('GITHUB_ACTOR')!='dev-pinegrass' or event.get('repository',{}).get('private')is not False
     or env.get('RUNNER_ENVIRONMENT')!='github-hosted' or env.get('RUNNER_OS')!='macOS'
     or spec.get('runnerLabel')!='macos-26-intel' or not re.fullmatch('[0-9a-f]{40}',env.get('GITHUB_SHA',''))):
  raise ValueError('exact_standard_public_free_lane_required')
 if spec.get('status')!='READY' or spec.get('expectedMachineArchitecture')!='x86_64':
  raise ValueError('fresh_reviewed_toolchain_required')
 hashes=json.loads((repository/'scripts/ios-native-xctest/reviewed-code-hashes.json').read_text())
 for name,digest in hashes.items():
  path=repository/name
  if path.is_symlink() or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest()!=digest:
   raise ValueError('reviewed_harness_source_hash_mismatch')

if __name__=='__main__':
 try:
  repository=Path(os.environ['GITHUB_WORKSPACE']).resolve()
  event=json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())
  spec=json.loads((HERE/'candidate-spec.json').read_text())
  verify(os.environ,repository,event,spec)
  print(json.dumps({'status':'PASS_PUBLIC_STANDARD_FREE_CONTEXT','appRebuild':False,'secretsRead':False}))
 except Exception:
  print(json.dumps({'status':'STOP','reason':'free_context_or_reviewed_source_guard_failed'}))
  raise SystemExit(2)
