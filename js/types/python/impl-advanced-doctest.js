/* 高度モード B7 G12：doctest（71件）。
 * 裁定：DocTestParser（parse/get_examples）と Example/DocTest のデータ形は
 * 文字列解析として実装する。DocTestRunner/testmod/testfile は対象コードの
 * 実行を伴い、エンジンの simulate へ委ねられないため未対応／未検証に倒す
 * （実行系は unverified、ファイル読み込み前提の testfile は unsupported）。
 * OutputChecker.check_output は <BLANKLINE> と ELLIPSIS の基本形のみ実装。
 * 一次情報：公式ドキュメント 3.15 library/doctest、CPython 3.12.3 実走。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
import { ntAssignArgs } from './impl-advanced-g8-common.js';
const { NUM, BOOL, NONE, LIST, DICT, TUPLE } = PyAPI;

// オプションフラグ定数（CPython の値）
// 収束R5 PY-REF是正：従来は全フラグが1ビットずれており（1<<1始まり）、
// 実 CPython 3.12.3 の値（DONT_ACCEPT_TRUE_FOR_1=1 始まり）と不一致だった。
export const FLAGS = {
  DONT_ACCEPT_TRUE_FOR_1: 1 << 0, DONT_ACCEPT_BLANKLINE: 1 << 1, NORMALIZE_WHITESPACE: 1 << 2,
  ELLIPSIS: 1 << 3, SKIP: 1 << 4, IGNORE_EXCEPTION_DETAIL: 1 << 5,
  REPORT_UDIFF: 1 << 6, REPORT_CDIFF: 1 << 7, REPORT_NDIFF: 1 << 8,
  REPORT_ONLY_FIRST_FAILURE: 1 << 9, FAIL_FAST: 1 << 10,
};
const PS1 = '>>> ';
const PS2 = '... ';
function parseExamples(text) {
  const lines = String(text).split('\n');
  const examples = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.startsWith(PS1) && !(line.startsWith(' ') || line.startsWith('\t')) && !line.includes(PS1)) { i++; continue; }
    // 行頭（インデント許容）の >>> を探す
    const m = /^(\s*)>>> ?/.exec(line);
    if (!m) { i++; continue; }
    const indent = m[1].length;
    const startLine = i;
    const srcLines = [line.slice(m[0].length)];
    i++;
    while (i < lines.length) {
      const l2 = lines[i];
      const stripped = l2.slice(indent);
      if (stripped.startsWith(PS2)) { srcLines.push(stripped.slice(PS2.length)); i++; }
      else break;
    }
    const wantLines = [];
    while (i < lines.length) {
      const l2 = lines[i];
      if (/^\s*>>> /.test(l2) || l2.startsWith(PS1)) break;
      if (l2.trim() === '') break;
      wantLines.push(l2.slice(indent));
      i++;
    }
    // 例外形式の want は exc_msg として分離する
    let excMsg = null; let want = wantLines.join('\n');
    if (wantLines.length && wantLines[0].startsWith('Traceback (most recent call last):')) {
      excMsg = wantLines[wantLines.length - 1];
      want = '';
    }
    if (want) want += '\n';
    examples.push({
      source: srcLines.join('\n') + '\n', want, exc_msg: excMsg, lineno: startLine, indent, options: {},
    });
  }
  return examples;
}
const ExampleDef = {
  typeName: 'Example',
  construct(ctx, args, kwargs) {
    return ctx.native('doctest.Example', {
      source: args[0], want: args.length > 1 ? args[1] : '', exc_msg: args.length > 2 ? args[2] : NONE,
      lineno: args.length > 3 ? ctx.int(args[3]) ?? 0 : 0, indent: args.length > 4 ? ctx.int(args[4]) ?? 0 : 0,
      options: args.length > 5 ? args[5] : DICT(),
    });
  },
  attrs: {
    source: (ctx, self) => self.data.source, want: (ctx, self) => self.data.want,
    exc_msg: (ctx, self) => self.data.exc_msg, lineno: (ctx, self) => NUM(self.data.lineno, false),
    indent: (ctx, self) => NUM(self.data.indent, false), options: (ctx, self) => self.data.options,
  },
  repr(ctx, self) { return 'Example(source=' + ctx.repr(self.data.source) + ', want=' + ctx.repr(self.data.want) + ', exc_msg=' + ctx.repr(self.data.exc_msg) + ', lineno=' + self.data.lineno + ', indent=' + self.data.indent + ', options=' + ctx.repr(self.data.options) + ')'; },
  eq(ctx, self, other) {
    if (!other || other.__native !== 'doctest.Example') return false;
    return self.data.source === other.data.source && self.data.want === other.data.want;
  },
  hash: () => null,
};
const DocTestDef = {
  typeName: 'DocTest',
  construct(ctx, args) {
    return ctx.native('doctest.DocTest', { examples: args[0], globs: args[1], name: args.length > 2 ? args[2] : '', filename: NONE, lineno: 0, docstring: NONE });
  },
  attrs: {
    examples: (ctx, self) => self.data.examples, globs: (ctx, self) => self.data.globs,
    name: (ctx, self) => self.data.name, filename: (ctx, self) => self.data.filename,
    lineno: (ctx, self) => NUM(self.data.lineno, false), docstring: (ctx, self) => self.data.docstring,
  },
};
const ParserDef = {
  typeName: 'DocTestParser',
  construct(ctx) { return ctx.native('doctest.DocTestParser', {}); },
  methods: {
    get_examples(ctx, self, args, kwargs) {
      const text = typeof args[0] === 'string' ? args[0] : ctx.strOf(args[0]);
      return LIST(parseExamples(text).map((e) => ctx.native('doctest.Example', e)));
    },
    parse(ctx, self, args) {
      const text = typeof args[0] === 'string' ? args[0] : ctx.strOf(args[0]);
      // parse は文字列と Example の交互リストを返す（簡略：例の前後の文字列を保持する）
      const exs = parseExamples(text);
      const out = [];
      let cursor = 0;
      // 元テキストを例の開始位置で分割する簡易再構成
      const lines = text.split('\n');
      let li = 0; let buf = [];
      const flush = () => { if (buf.length) { out.push(buf.join('\n') + (buf.length ? '\n' : '')); buf = []; } };
      const exByLine = new Map(exs.map((e) => [e.lineno, e]));
      while (li < lines.length) {
        if (exByLine.has(li)) {
          flush();
          const e = exByLine.get(li);
          out.push(ctx.native('doctest.Example', e));
          // source+want の行数を進める
          const srcLines = e.source.split('\n').length - 1;
          const wantLines = e.want ? e.want.split('\n').length - 1 : 0;
          li += srcLines + wantLines;
          continue;
        }
        buf.push(lines[li]); li++;
      }
      flush();
      return LIST(out);
    },
    get_doctest(ctx, self, args) {
      const text = typeof args[0] === 'string' ? args[0] : ctx.strOf(args[0]);
      const exs = LIST(parseExamples(text).map((e) => ctx.native('doctest.Example', e)));
      return ctx.native('doctest.DocTest', { examples: exs, globs: args.length > 2 ? args[2] : DICT(), name: args.length > 1 ? args[1] : '', filename: NONE, lineno: 0, docstring: args[0] });
    },
  },
};
const CheckerDef = {
  typeName: 'OutputChecker',
  construct(ctx) { return ctx.native('doctest.OutputChecker', {}); },
  methods: {
    check_output(ctx, self, args) {
      let want = ctx.strOf(args[0]); let got = ctx.strOf(args[1]);
      const flags = args.length > 2 ? ctx.int(args[2]) ?? 0 : 0;
      const w = want.replace(/<BLANKLINE>/g, '');
      if (flags & FLAGS.NORMALIZE_WHITESPACE) {
        return BOOL(w.split(/\s+/).join(' ') === got.split(/\s+/).join(' '));
      }
      if (flags & FLAGS.ELLIPSIS) {
        const parts = w.split('...');
        let idx = 0; let ok = true;
        for (let pi = 0; pi < parts.length; pi++) {
          const part = parts[pi];
          if (part === '') continue;
          const found = got.indexOf(part, idx);
          if (found < 0) { ok = false; break; }
          if (pi === 0 && found !== 0) { ok = false; break; }
          idx = found + part.length;
        }
        if (ok && parts.length && parts[parts.length - 1] !== '' && !got.endsWith(parts[parts.length - 1])) ok = false;
        return BOOL(ok);
      }
      return BOOL(w === got);
    },
    output_difference(ctx, self, args) {
      return 'Expected:\n' + ctx.strOf(args[0]) + 'Got:\n' + ctx.strOf(args[1]);
    },
  },
};
function unverifiedFn(name) {
  return (ctx) => { ctx.diag('doctest.' + name + ' は対象コードの実行を伴うため、エンジンでは意味論を確定できません（未検証）'); return ctx.unk('doctest.' + name + ' の結果'); };
}
/* CONV-R9-PYREF-B 是正：項目が未対応のものは未確定値でなく未対応として停止する */
function unsupportedFn(name, reason) {
  return (ctx) => ctx.err('未対応', 'doctest.' + name + ' は本アプリの高度モードでは未対応です（' + reason + '）', '');
}
registerStdlibModule('doctest', {
  constants: {
    ...Object.fromEntries(Object.entries(FLAGS).map(([k, v]) => [k, NUM(v, false)])),
    COMPARISON_FLAGS: NUM(FLAGS.DONT_ACCEPT_TRUE_FOR_1 | FLAGS.DONT_ACCEPT_BLANKLINE | FLAGS.NORMALIZE_WHITESPACE | FLAGS.ELLIPSIS | FLAGS.SKIP | FLAGS.IGNORE_EXCEPTION_DETAIL, false),
    REPORTING_FLAGS: NUM(FLAGS.REPORT_UDIFF | FLAGS.REPORT_CDIFF | FLAGS.REPORT_NDIFF | FLAGS.REPORT_ONLY_FIRST_FAILURE | FLAGS.FAIL_FAST, false),
  },
  functions: {
    testmod: unverifiedFn('testmod'), testfile: (ctx) => ctx.err('未対応', 'doctest.testfile はファイル読み込み前提のため本アプリの高度モードでは未対応です', ''),
    run_docstring_examples: unverifiedFn('run_docstring_examples'),
    script_from_examples: (ctx, args) => {
      const text = typeof args[0] === 'string' ? args[0] : ctx.strOf(args[0]);
      const exs = parseExamples(text);
      return exs.map((e) => '# line ' + (e.lineno + 1) + '\n' + e.source).join('');
    },
    debug_src: unverifiedFn('debug_src'), debug: unverifiedFn('debug'),
    DocTestSuite: unverifiedFn('DocTestSuite'), DocFileSuite: unverifiedFn('DocFileSuite'),
    set_unittest_reportflags: (ctx, args) => ctx.err('未対応', 'doctest.set_unittest_reportflags は本アプリの高度モードでは未対応です（レポートフラグの登録表は再現していないため）', ''),
    register_optionflag: (ctx, args) => ctx.err('未対応', 'doctest.register_optionflag は本アプリの高度モードでは未対応です（オプションフラグの登録表は再現していないため）', ''),
    testsource: unverifiedFn('testsource'),
  },
  classes: {
    DocTestParser: ParserDef, Example: ExampleDef, DocTest: DocTestDef, OutputChecker: CheckerDef,
    DocTestFinder: { typeName: 'DocTestFinder', construct(ctx) { return ctx.native('doctest.DocTestFinder', {}); }, methods: { find: unverifiedFn('DocTestFinder.find') } },
    DocTestRunner: { typeName: 'DocTestRunner', construct(ctx) { return ctx.native('doctest.DocTestRunner', {}); }, methods: { run: unverifiedFn('DocTestRunner.run'), summarize: unverifiedFn('DocTestRunner.summarize'), report_start: unverifiedFn('x'), report_success: unverifiedFn('x'), report_failure: unverifiedFn('x'), report_unexpected_exception: unverifiedFn('x') } },
    DocTestCase: { typeName: 'DocTestCase' }, DocFileCase: { typeName: 'DocFileCase' },
    DocTestFailure: { typeName: 'DocTestFailure', exc: 'doctest.DocTestFailure', excParents: ['AssertionError'] },
    UnexpectedException: { typeName: 'UnexpectedException', exc: 'doctest.UnexpectedException', excParents: ['Exception'] },
    DebugRunner: { typeName: 'DebugRunner' },
    // CONV-R6-PYREF 是正：skipped フィールドは実 CPython 3.12.3 の
    // TestResults（namedtuple('TestResults', 'failed attempted')）には
    // 存在しない（3.13 でキーワード専用属性として追加されたもの。
    // gh-108794／What's New in Python 3.13）。従来は repr・等価・hash に
    // まで含まれる幻のフィールドとして値に混入していた。
    TestResults: {
      typeName: 'TestResults',
      construct(ctx, args, kwargs) {
        // PYREF-B-R16-01 是正：namedtuple の直接構築は全フィールド必須
        // （従来は不足分を 0 で埋めて値を捏造していた。実 3.12.3 実測：
        // TestResults(1) は missing 1 required positional argument:
        // 'attempted' の TypeError）。
        const values = ntAssignArgs(ctx, 'TestResults', ['failed', 'attempted'], args, kwargs);
        const failed = ctx.int(values[0]) ?? 0;
        const attempted = ctx.int(values[1]) ?? 0;
        return ctx.native('doctest.TestResults', { failed, attempted });
      },
      attrs: {
        failed: (ctx, self) => NUM(self.data.failed, false), attempted: (ctx, self) => NUM(self.data.attempted, false),
      },
      /* PYENGINE-R13-03 是正：TestResults は namedtuple であり、添字・
       * count／index・_replace／_make／_asdict・連結／反復／包含／順序比較／
       * reversed() の tuple 表面を持つ。従来は添字自体が虚偽 TypeError で、
       * _replace 等も欠落していた（実 CPython 3.12.3 実測）。スライスは
       * 他の structseq と同じく名指しの未対応停止のまま。 */
      methods: {
        count: (ctx, self, args) => {
          if (args.length !== 1) ctx.err('TypeError', 'tuple.count() takes exactly one argument (' + args.length + ' given)', '');
          const vals = [NUM(self.data.failed, false), NUM(self.data.attempted, false)];
          let n = 0;
          for (const v of vals) if (ctx.eq(v, args[0]) === true) n++;
          return NUM(n, false);
        },
        index: (ctx, self, args) => {
          if (args.length < 1 || args.length > 3) ctx.err('TypeError', 'tuple.index() takes 1 to 3 arguments (' + args.length + ' given)', '');
          const vals = [NUM(self.data.failed, false), NUM(self.data.attempted, false)], len = 2;
          let start = args.length >= 2 ? ctx.int(args[1]) : 0;
          let stop = args.length >= 3 ? ctx.int(args[2]) : len;
          if (start === null || stop === null) ctx.err('TypeError', "'float' object cannot be interpreted as an integer", '');
          if (start < 0) start = Math.max(0, start + len);
          if (stop < 0) stop = Math.max(0, stop + len);
          stop = Math.min(stop, len);
          for (let i = start; i < stop; i++) if (ctx.eq(vals[i], args[0]) === true) return NUM(i, false);
          ctx.err('ValueError', 'tuple.index(x): x not in tuple', '');
        },
        _replace: (ctx, self, args, kwargs) => {
          if (args.length) ctx.err('TypeError', '_replace() は位置引数を受け取りません', '');
          const data = { failed: self.data.failed, attempted: self.data.attempted };
          for (const k of Object.keys(kwargs || {})) {
            if (k !== 'failed' && k !== 'attempted') ctx.err('ValueError', "Got unexpected field names: ['" + k + "']", '');
            const n = ctx.int(kwargs[k]);
            if (n === null) ctx.err('TypeError', 'TestResults のフィールドには整数を使ってください', '');
            data[k] = n;
          }
          return ctx.native('doctest.TestResults', data);
        },
        _asdict: (ctx, self) => { const d = DICT(); PyAPI.dictSet(d, 'failed', NUM(self.data.failed, false)); PyAPI.dictSet(d, 'attempted', NUM(self.data.attempted, false)); return d; },
      },
      classMethods: {
        _make: (ctx, args) => {
          const items = ctx.iterable(args[0]);
          if (!items || items.length !== 2) ctx.err('TypeError', 'Expected 2 arguments, got ' + (items ? items.length : 0), '');
          return ctx.native('doctest.TestResults', { failed: ctx.int(items[0]) ?? 0, attempted: ctx.int(items[1]) ?? 0 });
        },
      },
      classAttrs: {
        _fields: () => TUPLE(['failed', 'attempted']),
        _field_defaults: () => DICT(),
        __match_args__: () => TUPLE(['failed', 'attempted']),
      },
      binop: (ctx, self, op, other, reflected) => {
        const mine = [NUM(self.data.failed, false), NUM(self.data.attempted, false)];
        const tupOf = (v) => (v && v.__native === 'doctest.TestResults') ? [NUM(v.data.failed, false), NUM(v.data.attempted, false)] : PyAPI.tupleValsOf(v);
        if (op === '+') {
          const ov = tupOf(other);
          if (ov === null) return ctx.NOT_HANDLED;
          return TUPLE(reflected ? ov.concat(mine) : mine.concat(ov));
        }
        if (op === '*') {
          const n = ctx.int(other);
          if (n === null) return ctx.NOT_HANDLED;
          const out = [];
          for (let r = 0; r < Math.max(0, n); r++) out.push(...mine);
          return TUPLE(out);
        }
        return ctx.NOT_HANDLED;
      },
      contains: (ctx, self, item) => [NUM(self.data.failed, false), NUM(self.data.attempted, false)].some((v) => ctx.eq(v, item) === true),
      compare: (ctx, self, op, other) => PyAPI.tupleLexCompare(ctx, [NUM(self.data.failed, false), NUM(self.data.attempted, false)], op, other),
      tupleLike: true,
      builtinParents: ['tuple'], // PYREF-B-R14-05 是正：namedtuple は tuple のサブクラス（isinstance／issubclass）
      len: () => 2,
      iter: (ctx, self) => [NUM(self.data.failed, false), NUM(self.data.attempted, false)],
      getitem: (ctx, self, key) => {
        if (key && key.__slice) return ctx.NOT_HANDLED;
        const n = ctx.int(key);
        if (n === null) { ctx.err('TypeError', 'tuple indices must be integers or slices', ''); return NONE; }
        let i = n; if (i < 0) i += 2;
        if (i < 0 || i >= 2) { ctx.err('IndexError', 'tuple index out of range', ''); return NONE; }
        return NUM(i === 0 ? self.data.failed : self.data.attempted, false);
      },
      repr(ctx, self) { return 'TestResults(failed=' + self.data.failed + ', attempted=' + self.data.attempted + ')'; },
      eq(ctx, self, other) {
        const ov = other && other.__native === 'doctest.TestResults' ? [NUM(other.data.failed, false), NUM(other.data.attempted, false)] : PyAPI.tupleValsOf(other);
        if (!ov || ov.length !== 2) return false;
        const mine = [NUM(self.data.failed, false), NUM(self.data.attempted, false)];
        for (let i = 0; i < 2; i++) { const e = ctx.eq(mine[i], ov[i]); if (e !== true) return e; }
        return true;
      },
      hash(ctx, self) { return 'testresults:' + self.data.failed + ',' + self.data.attempted; },
    },
  },
});
