import json, importlib, traceback
rows = json.load(open('/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/items.json'))
real = json.load(open('/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/real_exist.json'))
targets = {}
for r in rows:
    e = real[r['name']]
    if r['status'] == 'supported' and e and e['real'] == 'missing' and e.get('parent_kind') == 'class':
        parent = '.'.join(r['name'].split('.')[:-1])
        targets.setdefault(parent, []).append(r['name'])
CONSTRUCT = {
 'http.cookiejar.Cookie': "http.cookiejar.Cookie('n','v',None,False,'',False,False,'/',True,False,None,False,None,None,{})",
 'filecmp.dircmp': "filecmp.dircmp('/tmp','/tmp')",
 'reprlib.Repr': "reprlib.Repr()",
 'shlex.shlex': "shlex.shlex('a b')",
 'optparse.Option': "optparse.Option('-f', dest='f')",
 'textwrap.TextWrapper': "textwrap.TextWrapper()",
 'unittest.TestResult': "unittest.TestResult()",
 'bdb.Breakpoint': "bdb.Breakpoint('f.py', 1)",
 'pyclbr.Class': "pyclbr.Class('m','C',[], 'f.py', 1)",
 'pyclbr.Function': "pyclbr.Function('m','f','f.py',1)",
 'codecs.CodecInfo': "codecs.CodecInfo(lambda x:(b'',0), lambda x:('',0))",
 'http.cookiejar.DefaultCookiePolicy': "http.cookiejar.DefaultCookiePolicy()",
 'http.cookiejar.CookiePolicy': "http.cookiejar.DefaultCookiePolicy()",
 'traceback.TracebackException': "traceback.TracebackException(ValueError, ValueError('x'), None)",
 'doctest.DocTest': "doctest.DocTest([], {}, 'n', None, 0, '')",
 'doctest.Example': "doctest.Example('1', '1')",
 'logging.Logger': "logging.Logger('x')",
 'importlib.machinery.ModuleSpec': "importlib.machinery.ModuleSpec('m', None)",
 'json.JSONDecodeError': "json.JSONDecodeError('msg','doc',0)",
 'mimetypes.MimeTypes': "mimetypes.MimeTypes()",
 'tracemalloc.Filter': "tracemalloc.Filter(True, 'x')",
 'email.message.EmailMessage': "email.message.EmailMessage()",
 'email.message.Message': "email.message.Message()",
 'decimal.Context': "decimal.Context()",
 'unittest.TestCase': "unittest.TestCase()",
 'ast.AST': "ast.parse('x=1').body[0]",
 'enum.Enum': "type('E', (enum.Enum,), {'A': 1}).A",
 'os.stat_result': "__import__('os').stat('/')",
 'typing.TypeVarTuple': "typing.TypeVarTuple('Ts')",
 'object': "object()",
}
import http.cookiejar, filecmp, reprlib, shlex, optparse, textwrap, unittest, bdb, pyclbr, codecs, traceback as tb_mod, doctest, logging, importlib.machinery, json as json_mod, mimetypes, tracemalloc, email.message, decimal, ast, enum, typing
missing = []
covered = 0
for parent, names in sorted(targets.items()):
    expr = CONSTRUCT.get(parent)
    if expr is None:
        print('NO-STRATEGY', parent, len(names)); continue
    try: inst = eval(expr)
    except Exception as e:
        print('CONSTRUCT-FAIL', parent, type(e).__name__, str(e)[:60]); continue
    for n in names:
        covered += 1
        attr = n.split('.')[-1]
        if not hasattr(inst, attr): missing.append(n)
print('covered items:', covered, 'of', sum(len(v) for v in targets.values()))
print('MISSING ON INSTANCE:')
for m in missing: print(' ', m)
