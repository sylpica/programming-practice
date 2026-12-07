/* 高度モード B7 G12：cmd（22件）。
 * 裁定：Cmd の対話ループ（cmdloop）は標準入出力前提のため未対応。
 * 文字列処理として検証できる parseline は CPython どおりに実装する
 * （'?foo'→help、'!cmd' は shell エスケープとして (None,None,line)、
 * 空行は (None,None,'')）。onecmd はユーザー定義サブクラスの do_* を
 * エンジンが実行できないため未検証（サブクラス実行は基盤要請）。
 * completedefault/default/emptyline 等のフックもサブクラス前提のため
 * 未検証とし、クラス属性（prompt/intro/ruler 等の固定名）は束ね値で提供。
 * 一次情報：公式ドキュメント 3.15 library/cmd、CPython 3.12.3 実走。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
const { BOOL, NONE, NUM, TUPLE } = PyAPI;
const IDENTCHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_';
const CmdDef = {
  typeName: 'Cmd',
  construct(ctx, args, kwargs) {
    return ctx.native('cmd.Cmd', { completekey: args.length ? args[0] : 'tab', stdin: null, stdout: null, lastcmd: '', cmdqueue: [] });
  },
  methods: {
    parseline(ctx, self, args) {
      let line = ctx.str(args[0]);
      if (line === null) ctx.err('TypeError', 'parseline(): 引数は文字列でなければなりません', '');
      line = line.trim();
      if (!line) return TUPLE([NONE, NONE, '']);
      if (line[0] === '?') line = 'help ' + line.slice(1);
      else if (line[0] === '!') {
        // use_rawinput 等に関わらず CPython の parseline は '!' をそのまま返す経路と
        // shell 呼び出し経路がある。既定（completekey あり）では '!' は特別扱いで
        // (None, None, line) を返す実走結果に従う
        return TUPLE([NONE, NONE, line]);
      }
      let i = 0;
      while (i < line.length && IDENTCHARS.includes(line[i])) i++;
      const cmdName = line.slice(0, i);
      const arg = line.slice(i).trim();
      return TUPLE([cmdName || NONE, arg, line]);
    },
    onecmd(ctx, self, args) { ctx.diag('cmd.Cmd.onecmd はユーザー定義サブクラスの do_* メソッド実行を伴うため、エンジンでは意味論を確定できません（未検証）'); return ctx.unk('onecmd の結果'); },
    cmdloop(ctx, self, args) { ctx.err('未対応', 'cmd.Cmd.cmdloop は対話的な標準入出力ループのため本アプリの高度モードでは未対応です', ''); return NONE; },
    emptyline(ctx, self) { ctx.err('未対応', 'cmd.Cmd.emptyline は本アプリの高度モードでは未対応です（直前コマンドの再実行は対話ループの状態が前提のため）', ''); },
    default(ctx, self, args) { ctx.diag('*** Unknown syntax: ' + (args.length ? ctx.strOf(args[0]) : '')); return NONE; },
    precmd(ctx, self, args) { return args.length ? args[0] : NONE; },
    postcmd(ctx, self, args) { return args.length ? args[0] : BOOL(false); },
    preloop(ctx, self) { return NONE; },
    postloop(ctx, self) { return NONE; },
    do_help(ctx, self, args) { ctx.err('未対応', 'cmd.Cmd.do_help は本アプリの高度モードでは未対応です（ヘルプの収集・整形は再現していないため）', ''); },
    completedefault(ctx, self, args) { return ctx.V.LIST([]); },
    columnize(ctx, self, args) {
      // X1：CPython 3.12.3 の cmd.Cmd.columnize を移植（行数最小の列組み）
      const items = ctx.listOf(args[0]);
      if (!items) ctx.err('TypeError', 'columnize() にはリストを使ってください', '');
      const displaywidth = args.length > 1 ? (ctx.int(args[1]) ?? 80) : 80;
      if (items.length === 0) { ctx.emit('<empty>\n'); return NONE; }
      const nonstrings = [];
      items.forEach((v, i) => { if (typeof v !== 'string') nonstrings.push(i); });
      if (nonstrings.length) ctx.err('TypeError', 'list[i] not a string for i in ' + nonstrings.join(', '), '');
      const strs = items;
      if (strs.length === 1) { ctx.emit(strs[0] + '\n'); return NONE; }
      const size = strs.length;
      let nrows = 0, ncols = 0, colwidths = [];
      let found = false;
      for (nrows = 1; nrows < size; nrows++) {
        ncols = Math.floor((size + nrows - 1) / nrows);
        colwidths = [];
        let totwidth = -2;
        for (let col = 0; col < ncols; col++) {
          let colwidth = 0;
          for (let row = 0; row < nrows; row++) {
            const i = row + nrows * col;
            if (i >= size) break;
            colwidth = Math.max(colwidth, strs[i].length);
          }
          colwidths.push(colwidth);
          totwidth += colwidth + 2;
          if (totwidth > displaywidth) break;
        }
        if (totwidth <= displaywidth) { found = true; break; }
      }
      if (!found) { nrows = size; ncols = 1; colwidths = [0]; }
      for (let row = 0; row < nrows; row++) {
        const texts = [];
        for (let col = 0; col < ncols; col++) {
          const i = row + nrows * col;
          texts.push(i >= size ? '' : strs[i]);
        }
        while (texts.length && !texts[texts.length - 1]) texts.pop();
        for (let col = 0; col < texts.length; col++) texts[col] = texts[col].padEnd(colwidths[col]);
        ctx.emit(texts.join('  ') + '\n');
      }
      return NONE;
    },
  },
  attrs: {
    prompt: (ctx, self) => '(Cmd) ',
    intro: (ctx, self) => NONE,
    lastcmd: (ctx, self) => self.data.lastcmd,
    cmdqueue: (ctx, self) => ctx.V.LIST(self.data.cmdqueue),
    ruler: (ctx, self) => '=',
    doc_header: (ctx, self) => 'Documented commands (type help <topic>):',
    misc_header: (ctx, self) => 'Miscellaneous help topics:',
    undoc_header: (ctx, self) => 'Undocumented commands:',
    identchars: (ctx, self) => IDENTCHARS,
    /* 実 CPython 3.12.3 では use_rawinput はクラス属性 int 1 のみで、
     * インスタンス経由でも 1 が読める（CONV-R8-PYREF-A 是正）。 */
    use_rawinput: (ctx, self) => NUM(1, false),
  },
  /* クラス経路の既定値（CONV-R8-PYREF-A 是正）：実 CPython 3.12.3 では
   * cmd.Cmd.prompt 等はクラス属性として実在し、クラス経由でも読める。
   * use_rawinput のクラス値は int の 1（実測）。 */
  classAttrs: {
    prompt: '(Cmd) ',
    intro: NONE,
    lastcmd: '',
    ruler: '=',
    doc_header: 'Documented commands (type help <topic>):',
    misc_header: 'Miscellaneous help topics:',
    undoc_header: 'Undocumented commands:',
    identchars: IDENTCHARS,
    use_rawinput: NUM(1, false),
  },
};
registerStdlibModule('cmd', { classes: { Cmd: CmdDef } });
