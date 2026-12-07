/* 高度モード B7 G4：contextlib モジュール（24件）。
 * エンジンの with 文は __enter__/__exit__ を呼ばない（本体は実行され as 変数は
 * 未確定値になる）ため、with の出入り自体が観測可能な挙動の中核である項目は
 * 未対応に倒す（X1 で決着。従来は未検証）。非同期系も未対応。
 * chdir は仮想 FS 上の切り替えとして __enter__/__exit__ を実装するが（X8）、
 * with で駆動できないため未検証に倒す（統合バッチ38で両裁定を併合）。
 * ExitStack は自前のネイティブ同士では enter_context/push の蓄積と close の
 * LIFO 実行を再現する（push したコールバックは close で実際に呼ばれる）。 */
import { registerStdlibModule } from './stdlib-registry.js';
import { NONE, BOOL, arity } from './impl-advanced-g4-common.js';
import * as V from './impl-advanced-vfs.js';

const WITH_REASON = 'このエンジンの with 文は標準ライブラリのネイティブオブジェクトの __enter__/__exit__ を呼ばないため、with 依存の挙動は再現できません';
function withUnk(label) {
  // X1：with 依存の項目は「確定できない」ではなく「再現しない」と決着させる
  return (ctx) => ctx.err('未対応', 'contextlib.' + label + '：' + WITH_REASON + '。そのため未対応です', '');
}
function unkClassWith(typeName, label) {
  return {
    typeName,
    construct: (ctx) => ctx.err('未対応', 'contextlib.' + (label || typeName) + '：' + WITH_REASON + '。そのため未対応です', ''),
    methods: {
      __enter__: (ctx) => { ctx.diag(WITH_REASON); return ctx.unk('__enter__ の結果'); },
      __exit__: (ctx) => { ctx.diag(WITH_REASON); return BOOL(false); },
      /* aclose は置かない：同期クラス群には実 CPython 3.12.3 に存在しない
       * （AsyncExitStack 側のメソッド）。統合裁定 C-11（修正バッチ47）。 */
    },
    truthy: () => true,
  };
}
/* ContextDecorator は基底クラスで、実物は __enter__/__exit__ を自前では
 * 定義しない（サブクラスが定義する）。unkClassWith と分け、__enter__ /
 * __exit__ / aclose を持たない形にする（統合裁定 C-11、修正バッチ47）。 */
const ContextDecoratorDef = {
  typeName: 'ContextDecorator',
  construct: (ctx) => ctx.err('未対応', 'contextlib.ContextDecorator：' + WITH_REASON + '。そのため未対応です', ''),
  methods: {},
  truthy: () => true,
};
function unsupportedClass(typeName) {
  return {
    typeName,
    construct: (ctx) => ctx.err('TypeError', 'contextlib.' + typeName + ' はこのエンジンでは未対応です（非同期処理は扱えません）', ''),
    truthy: () => true,
  };
}

/* ---- ExitStack ---- */
const ExitStackDef = {
  typeName: 'ExitStack',
  construct: (ctx, args) => {
    arity(ctx, args, 0, 0, 'ExitStack');
    return ctx.native('contextlib.ExitStack', { stack: [] });
  },
  methods: {
    callback: (ctx, self, args) => {
      if (!args.length) ctx.err('TypeError', 'callback() には呼び出し可能オブジェクトを渡してください', '');
      const [fn, ...rest] = args;
      self.data.stack.push(() => ctx.call(fn, rest));
      return fn;
    },
    close: (ctx, self) => {
      const stack = self.data.stack.splice(0).reverse();
      for (const cb of stack) cb();
      return NONE;
    },
    pop_all: (ctx, self) => {
      const next = ctx.native('contextlib.ExitStack', { stack: self.data.stack });
      self.data.stack = [];
      return next;
    },
    push: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'push');
      const exitFn = args[0];
      self.data.stack.push(() => { ctx.call(exitFn, [NONE, NONE, NONE]); });
      return exitFn;
    },
    enter_context: (ctx, self, args) => {
      arity(ctx, args, 1, 1, 'enter_context');
      ctx.err('未対応', 'ExitStack.enter_context：' + WITH_REASON + '。そのため未対応です', '');
    },
    /* enter_async_context／push_async_callback／push_async_exit／aclose は
     * 置かない：ExitStack には実 CPython 3.12.3 に存在しない（AsyncExitStack
     * 側のメソッド）。統合裁定 C-11（修正バッチ47）。 */
  },
  truthy: () => true,
};

const AbstractContextManagerDef = {
  typeName: 'AbstractContextManager',
  construct: (ctx) => ctx.err('TypeError',
    "Can't instantiate abstract class AbstractContextManager without an implementation for abstract methods '__aenter__', '__aexit__', '__enter__', '__exit__'",
    'AbstractContextManager は継承して使うための基底クラスです'),
  truthy: () => true,
};
const AbstractAsyncContextManagerDef = {
  typeName: 'AbstractAsyncContextManager',
  construct: (ctx) => ctx.err('TypeError', 'contextlib.AbstractAsyncContextManager はこのエンジンでは未対応です（非同期処理は扱えません）', ''),
  truthy: () => true,
};

/* chdir（X8）：仮想 FS 上の作業ディレクトリ切り替えとして __enter__／
 * __exit__ を実装する。ただし本エンジンの with 文は __enter__/__exit__ を
 * 呼ばないため、with 形式では切り替わらない（contextlib の他項目と同じ
 * 制約）。構築と __enter__/__exit__ の直接呼び出しは実物どおり動作する。 */
const chdirDef = {
  typeName: 'chdir',
  construct: (ctx, args) => {
    if (args.length !== 1) { ctx.err('TypeError', 'chdir() takes exactly one argument (' + args.length + ' given)', ''); return NONE; }
    return ctx.native('contextlib.chdir', { path: args[0], saved: null });
  },
  methods: {
    __enter__: (ctx, self) => {
      const st = V.vfsState(ctx);
      const p = V.pathToStr(ctx, self.data.path, 'chdir');
      const r = V.resolveExisting(ctx, st, p);
      if (r.node.kind !== 'dir') V.ose(ctx, V.ENOTDIR, p);
      self.data.saved = { cwd: st.cwd, cwdComps: st.cwdComps };
      st.cwdComps = r.comps;
      st.cwd = V.compsToPath(r.comps);
      return NONE;
    },
    __exit__: (ctx, self) => {
      const st = V.vfsState(ctx);
      if (self.data.saved) {
        st.cwd = self.data.saved.cwd;
        st.cwdComps = self.data.saved.cwdComps;
        self.data.saved = null;
      }
      return BOOL(false);
    },
  },
  truthy: () => true,
};

registerStdlibModule('contextlib', {
  functions: {
    asynccontextmanager: (ctx) => { ctx.diag('contextlib.asynccontextmanager はこのエンジンでは未対応です（非同期処理は扱えません）'); return ctx.unk('asynccontextmanager の値'); },
    aclosing: (ctx) => { ctx.diag('contextlib.aclosing はこのエンジンでは未対応です（非同期処理は扱えません）'); return ctx.unk('aclosing の値'); },
    closing: withUnk('closing'),
    contextmanager: withUnk('contextmanager'),
    nullcontext: withUnk('nullcontext'),
    redirect_stderr: withUnk('redirect_stderr'),
    redirect_stdout: withUnk('redirect_stdout'),
    suppress: withUnk('suppress'),
  },
  classes: {
    AbstractContextManager: AbstractContextManagerDef,
    AbstractAsyncContextManager: AbstractAsyncContextManagerDef,
    chdir: chdirDef,
    AsyncContextDecorator: unsupportedClass('AsyncContextDecorator'),
    AsyncExitStack: unsupportedClass('AsyncExitStack'),
    ContextDecorator: ContextDecoratorDef,
    ExitStack: ExitStackDef,
    closing: unkClassWith('closing'),
    nullcontext: unkClassWith('nullcontext'),
    redirect_stderr: unkClassWith('redirect_stderr', 'redirect_stderr'),
    redirect_stdout: unkClassWith('redirect_stdout', 'redirect_stdout'),
    suppress: unkClassWith('suppress'),
  },
});
