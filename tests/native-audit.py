"""Compile the exact C/C++ teaching material, without adding headers or wrappers."""
import json, subprocess, tempfile, shutil, os, sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
# --format agent（AI活用テクニック第37号試行）：失敗したチェックごとに
# {message, hint, args} の JSON 配列を標準出力へ出す。レーンの実装
# エージェントが提出前に自己実行し、検出分を自力で直すための形式。
# 指定がなければ従来動作（assert で即時停止し、最後に JSON サマリを出す）
# を一切変えない。
AGENT_FORMAT=False
if '--format=agent' in sys.argv:AGENT_FORMAT=True
elif '--format' in sys.argv:
 _fi=sys.argv.index('--format')
 if _fi+1<len(sys.argv) and sys.argv[_fi+1]=='agent':AGENT_FORMAT=True
violations=[]
class CheckFailed(Exception):pass
def require(cond,payload,message,hint,args):
 if cond:return
 if AGENT_FORMAT:
  violations.append({'message':message,'hint':hint,'args':args})
  raise CheckFailed()
 raise AssertionError(payload)
def excerpt(text,limit=500):
 text=text or ''
 return text if len(text)<=limit else text[:limit]+'…'
try:
 source=subprocess.check_output(['node','--input-type=module','-e',"import {definitions} from './js/types/registry.js';const rows=[];for(const d of definitions.filter(d=>['c','cpp','csharp','python'].includes(d.id))){const entry={id:d.id,templates:structuredClone(d.templates),reference:structuredClone(d.reference)};for(const section of ['templates','reference'])for(const item of entry[section]){const code=item.code??item.example;const r=await d.simulate(code,structuredClone(item.model||d.model.defaults));item.expectedStdout=r.paths?.[0]?.outputs?.map(o=>o.text).join('')??'';}rows.push(entry);}console.log(JSON.stringify(rows));"],cwd=root,text=True,stdin=subprocess.DEVNULL)
except subprocess.CalledProcessError as e:
 if not AGENT_FORMAT:raise
 violations.append({'message':'定義の抽出（node による registry 読み込み）に失敗しました','hint':'js/types/registry.js とその import 先が node で読み込める状態か確認してください','args':{'kind':'source-extraction','returncode':e.returncode}})
 print(json.dumps(violations,ensure_ascii=False));sys.exit(1)
parsed_source=json.loads(source)
# C# expectations are counted from the loaded definitions so a missing
# dotnet can never drop them silently (R22-N30).
csharp_expected=sum(len(d[section]) for d in parsed_source if d['id']=='csharp' for section in ['templates','reference'])
checks=[]
with tempfile.TemporaryDirectory() as tmp:
 dotnet=shutil.which('dotnet')
 if dotnet:
  csdir=Path(tmp)/'csharp';csdir.mkdir()
  csenv={**os.environ,'DOTNET_CLI_HOME':str(Path(tmp)/'dotnet-home'),'DOTNET_CLI_TELEMETRY_OPTOUT':'1','DOTNET_NOLOGO':'1'}
  created=subprocess.run([dotnet,'new','console','--no-restore','--output',str(csdir)],capture_output=True,text=True,env=csenv,timeout=40,stdin=subprocess.DEVNULL)
  if created.returncode!=0:
   if AGENT_FORMAT:
    violations.append({'message':'C# 検証用プロジェクトの作成（dotnet new console）に失敗しました','hint':'dotnet SDK の状態を確認してください（export PATH="$HOME/dotnet:$PATH"）','args':{'kind':'csharp-project-setup','stderr':excerpt(created.stderr)}})
    dotnet=None
   else:assert created.returncode==0,created.stderr
 for d in parsed_source:
  for section in ['templates','reference']:
   for entry in d[section]:
    code=entry['code'] if section=='templates' else entry['example'];name=entry.get('id',entry.get('name'))
    try:
     if d['id'] in ['c','cpp']:
      compiler,standard,suffix=('gcc','c17','.c') if d['id']=='c' else ('g++','c++17','.cpp')
      path=Path(tmp)/('example'+suffix);path.write_text(code)
      proc=subprocess.run([compiler,'-std='+standard,'-Wall','-Wextra',str(path),'-o',str(Path(tmp)/'example')],capture_output=True,text=True,timeout=15,stdin=subprocess.DEVNULL)
      require(proc.returncode==0,(d['id'],section,name,proc.stderr),f"{d['id']} 教材「{name}」が実コンパイラでコンパイルできません",f"{compiler} -std={standard} -Wall -Wextra のエラーを解消してください。教材コード側の誤りか、想定する標準・警告前提のずれを確認すること",{'kind':'native-compile','id':d['id'],'section':section,'name':name,'compiler':compiler,'standard':standard,'stderr':excerpt(proc.stderr)})
      if not name.endswith('-error'):
       execution=subprocess.run([str(Path(tmp)/'example')],capture_output=True,text=True,timeout=3,stdin=subprocess.DEVNULL)
       require(execution.returncode==0,(name,execution.stderr),f"{d['id']} 教材「{name}」の実行が異常終了しました",'実行時エラーの原因を教材コードで解消してください',{'kind':'native-run','id':d['id'],'section':section,'name':name,'stderr':excerpt(execution.stderr)})
       require(execution.stdout==entry['expectedStdout'],(d['id'],name,execution.stdout,entry['expectedStdout']),f"{d['id']} 教材「{name}」の実出力がシミュレータの期待出力と一致しません",'教材の expectedStdout（シミュレータ出力）と実コンパイラの実行結果のどちらが正しいかを一次情報で確認し、ずれている側を直してください',{'kind':'stdout-mismatch','id':d['id'],'section':section,'name':name,'expected':entry['expectedStdout'],'actual':execution.stdout})
      checks.append([d['id'],section,name,'compile passed; UB lesson not executed' if name.endswith('-error') else 'compile and run passed'])
     if d['id']=='csharp' and dotnet:
      (csdir/'Program.cs').write_text(code)
      built=subprocess.run([dotnet,'build','--nologo','-o',str(csdir/'built')],cwd=csdir,capture_output=True,text=True,env=csenv,timeout=60,stdin=subprocess.DEVNULL)
      require(built.returncode==0,(name,built.stdout,built.stderr),f"C# 教材「{name}」が実 Roslyn でビルドできません",'dotnet build のエラーを解消してください。教材コード側の誤りか、シミュレータ側の受理範囲のずれを確認すること',{'kind':'csharp-build','section':section,'name':name,'stdout':excerpt(built.stdout),'stderr':excerpt(built.stderr)})
      execution=subprocess.run([dotnet,str(csdir/'built'/'csharp.dll')],input='input\n',capture_output=True,text=True,env=csenv,timeout=10)
      if name.endswith('-error'):require(execution.returncode!=0 and 'IndexOutOfRangeException' in execution.stderr,(name,execution.stderr),f"C# エラー教材「{name}」が IndexOutOfRangeException で終了しません",'エラー教材の前提（範囲外アクセスで例外になること）が実ランタイムで再現するか確認してください',{'kind':'csharp-error-expectation','section':section,'name':name,'stderr':excerpt(execution.stderr)})
      else:require(execution.returncode==0,(name,execution.stderr),f"C# 教材「{name}」の実行が異常終了しました",'実行時例外の原因を教材コードで解消してください',{'kind':'csharp-run','section':section,'name':name,'stderr':excerpt(execution.stderr)})
      checks.append([d['id'],section,name,'C# compile and expected execution passed'])
     if d['id']=='python':
      try:compile(code,str(name),'exec')
      except SyntaxError as e:
       if not AGENT_FORMAT:raise
       violations.append({'message':f"Python 教材「{name}」が実 CPython でコンパイルできません: {e}",'hint':'SyntaxError の位置を確認し、教材コードの構文を実 CPython に合わせてください','args':{'kind':'python-compile','section':section,'name':name,'error':str(e)}})
       raise CheckFailed()
      if section=='templates' or entry.get('supported'):
       path=Path(tmp)/'example.py';path.write_text(code)
       execution=subprocess.run(['python3',str(path)],input='タロウ\n',capture_output=True,text=True,cwd=tmp,timeout=5)
       require(execution.returncode==0,(d['id'],name,execution.stderr),f"Python 教材「{name}」の実行が異常終了しました",'実 CPython の traceback を確認し、教材コード側で解消してください',{'kind':'python-run','id':d['id'],'section':section,'name':name,'stderr':excerpt(execution.stderr)})
       checks.append([d['id'],section,name,'CPython compile and run passed'])
      else:checks.append([d['id'],section,name,'CPython compile passed; external dependency/file not executed'])
    except CheckFailed:
     continue
Path('work/audit').mkdir(parents=True,exist_ok=True)
Path('work/audit/native-r2.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2))
csharp_executed=sum(x[0]=='csharp' for x in checks);csharp_skipped=csharp_expected-csharp_executed
if csharp_skipped:print(f"WARNING: dotnet unavailable or incomplete: {csharp_skipped} of {csharp_expected} C# native checks were NOT executed.",file=sys.stderr)
if AGENT_FORMAT:
 if csharp_skipped:violations.append({'message':f"C# ネイティブチェックが {csharp_skipped}/{csharp_expected} 件未実行です（dotnet 不在または不完全）",'hint':'dotnet SDK を用意し、PATH に含めて再実行してください（export PATH="$HOME/dotnet:$PATH"）','args':{'kind':'csharp-skipped','csharp_skipped':csharp_skipped,'csharp_expected':csharp_expected}})
 r3=subprocess.run(["python3",str(root/"tests/native-r3.py")],cwd=root,capture_output=True,text=True,stdin=subprocess.DEVNULL)
 if r3.returncode!=0:violations.append({'message':'tests/native-r3.py（実ランタイム照合）が失敗しました','hint':'native-r3.py の stderr を確認し、ずれている教材・期待値を特定してください','args':{'kind':'native-r3','returncode':r3.returncode,'stderr':excerpt(r3.stderr,1000)}})
 print(json.dumps(violations,ensure_ascii=False))
 sys.exit(1 if violations else 0)
print(json.dumps({'checks':len(checks),'C_CPP_stdout_matches_simulator':True,'Csharp_native_execution':csharp_executed,'Csharp_expected':csharp_expected,'Csharp_skipped':csharp_skipped,'Csharp_compiler_available':bool(dotnet),'python_execution':sum('compile and run' in x[3] and x[0]=='python' for x in checks)},ensure_ascii=False))

# Round 3 exercises casts with separately derived values and native runtimes.
subprocess.run(["python3",str(root/"tests/native-r3.py")],cwd=root,check=True,stdin=subprocess.DEVNULL)
