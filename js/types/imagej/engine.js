import{refineCondition}from'../../core/conditions.js';
import{charLabel}from'../../core/script.js';
import{functions as FUNCTIONS}from './reference-data.js';
import{advancedEntry,advancedActive,advancedNames,advancedRefMaps}from './engine-advanced.js';
function funcByName(name){return FUNCTIONS.find(x=>x.name===name);}
function pracCheck(code){
  var OPEN = { "(": 1, "{": 1, "[": 1 }, CLOSE = { ")": "(", "}": "{", "]": "[" };
  var stack = [], q = null, strAt = -1, inCom = false, inBlock = false, blockAt = -1, bs = false;
  for (var i = 0; i < code.length; i++){
    var c = code[i], n = code[i + 1];
    if (inBlock){ if (c === "*" && n === "/"){ inBlock = false; i++; } continue; }
    if (inCom){ if (c === "\n" || c === "\r") inCom = false; continue; }
    if (q){
      if (c === "\n" || c === "\r") return { kind: "str", at: strAt };
      if (bs) bs = false; else if (c === "\\") bs = true; else if (c === q) q = null;
      continue;
    }
    if (c === "/" && n === "*"){ inBlock = true; blockAt = i; i++; continue; }
    if (c === "/" && n === "/"){ inCom = true; i++; continue; }
    if (c === "\"" || c === "'"){ q = c; strAt = i; continue; }
    if (OPEN[c]) stack.push({ ch: c, at: i });
    else if (CLOSE[c]){
      var top = stack.pop();
      if (!top) return { kind: "extra", ch: c, at: i };
      if (top.ch !== CLOSE[c]) return { kind: "mismatch", ch: c, at: i, open: top.ch, openAt: top.at };
    }
  }
  if (q) return { kind: "str", at: strAt };
  if (inBlock) return { kind: "block", at: blockAt };
  if (stack.length){ var t = stack[stack.length - 1]; return { kind: "open", ch: t.ch, at: t.at, more: stack.length - 1 }; }
  return null;
}
/* XPLAT-R11-02: 改行は CR／CRLF／LF のいずれも1行として数える（CRLF は1行）。
   実 ImageJ の StreamTokenizer.lineno() も \r を加算する。従来は \n でしか
   数えていなかったため、CR 区切りコードでは事前チェックのエラー行が常に
   1行目になっていた（simLex 側の CR 是正の残余） */
function pracLine(code, at){ var m = code.slice(0, at).match(/\r\n|\r|\n/g); return (m ? m.length : 0) + 1; }
function pracIssueText(code, r){
  var L = pracLine(code, r.at);
  if (r.kind === "extra") return L + "行目の " + r.ch + " に対応する開き括弧がありません";
  if (r.kind === "mismatch") return L + "行目の " + r.ch + " が " + pracLine(code, r.openAt) + "行目の " + r.open + " と対応していません";
  if (r.kind === "open") return L + "行目の " + r.ch + " が閉じていません" + (r.more ? "（ほかに " + r.more + " 個）" : "");
  if (r.kind === "str") return L + "行目の文字列が閉じていません";
  return L + "行目の /* が閉じていません";
}
// 書式から挿入用の文を作る：省略可能部 [ ] と可変長の「, ...」を落とし、末尾に ; を付ける
function simErr(line, text, cause){ return { __simErr: 1, line: line, text: text, cause: cause || "" }; }
var SIM_UNK = { __unk: 1 };let imageUnknownId=0;function ijSymbol(v){if(simIsUnk(v))return v.symbolic||{kind:'unknown',source:'ImageJの実行時の値',id:v.__id||('ij-'+(++imageUnknownId))};return v;}
/* P-N1: 値の大きさの上限（他系統と同じ 200,000）。文字列連結・置換・
   join・配列生成などで結果がこれを超える場合は、実体を作らず未確定値
   （SIM_UNK）へ倒す。P-N2: 表示専用文字列の切り詰め（省略を明示する）。 */
var SIM_VALUE_LIMIT = 200000;
function simTrunc(s){ if (typeof s !== "string" || s.length <= 2000) return s; return s.slice(0, 1000) + "…（全" + s.length + "文字のうち先頭1000文字のみ表示し、残りは省略しました）"; }
function simIsUnk(v){ return v === SIM_UNK || (v && typeof v === "object" && v.__unk === 1); }
/* Java DecimalFormat 相当の固定小数整形：0桁は HALF_UP、それ以外は HALF_EVEN（IJ の DecimalFormat 配列の初期化どおり） */
function simFmtFixed(x, d, halfUp){
  var neg = x < 0, ax = Math.abs(x), p = Math.pow(10, d), y = ax * p;
  var fl = Math.floor(y), frac = y - fl;
  if (frac > 0.5 + 1e-9) fl++;
  else if (frac >= 0.5 - 1e-9 && (halfUp || fl % 2 === 1)) fl++;
  var s = String(fl);
  if (d > 0){ while (s.length <= d) s = "0" + s; s = s.slice(0, s.length - d) + "." + s.slice(s.length - d); }
  return (neg ? "-" : "") + s;
}
/* DecimalFormat("0.000…E0") 相当（d2s で負の桁数を指定したときの指数表記）。
   IJ.d2s は sf[k]（小数部 k 桁、k=|decimalPlaces|、上限9）を使うため、桁数は指定に従う。 */
function simSci2(x, digits){
  var k = typeof digits === "number" ? digits : 2;
  if (x === 0) return "0." + "000000000".slice(0, k) + "E0";
  var ex = Math.floor(Math.log10(Math.abs(x)));
  var ms = simFmtFixed(x / Math.pow(10, ex), k, false);
  var ten = "10." + "000000000".slice(0, k);
  if (ms === ten || ms === "-" + ten){ ms = (x < 0 ? "-1." : "1.") + "000000000".slice(0, k); ex++; }
  return ms + "E" + ex;
}
/* ImageJ の数値表示（Interpreter.toString → IJ.d2s(x, 4, 9)）に合わせた整形 */
function simFmtNum(x){
  if (x !== x) return "NaN";
  if (!isFinite(x)) return x > 0 ? "Infinity" : "-Infinity";
  if (x === 0) return "0";
  if (Number.isInteger(x) && x >= -2147483648 && x < 2147483648) return String(x);
  var magnitude = Math.ceil(Math.log10(Math.abs(x)) + 0.223e-9);
  var decimals = 9 - magnitude, str;
  if (decimals < 0 || magnitude < -4){
    str = x.toExponential(4).replace(/e([+-])/, "E$1").replace(/e/, "E").replace(/E\+/, "E");
  } else {
    if (decimals > 4) decimals = Math.max(4, decimals - 5);
    str = simFmtFixed(x, decimals, decimals === 0);
  }
  if (str.indexOf("E") < 0 && str.indexOf(".") >= 0) str = str.replace(/0+$/, "").replace(/\.$/, "");
  return str;
}
function simFmt(v){
  if (simIsUnk(v)) return "（実行時に決まる値）";
  if (typeof v === "number") return simFmtNum(v);
  if (typeof v === "string") return v;
  if (typeof v === "boolean") return v ? "true" : "false";
  if (Array.isArray(v)){
    var s = v.slice(0, 6).map(simFmt).join(", ");
    return "[" + s + (v.length > 6 ? ", …（全" + v.length + "件）" : "") + "]";
  }
  return String(v);
}
function simLex(code){
  var toks = [], i = 0, line = 1, n = code.length;
  function push(k, v, at){ toks.push({ k: k, v: v, line: line, at: at }); }
  while (i < n){
    var c = code[i], c2 = code[i + 1];
    // CONV-R10-XPLAT-06：単独 CR も改行として扱う（CRLF は1つ）。
    // 実 ImageJ の字句解析（ij.macro.Tokenizer が委譲する
    // java.io.StreamTokenizer）では \r が // コメントの終端かつ
    // lineno() の加算対象になる。従来は空白として読み飛ばしていたため、
    // // コメントが後続コード全体を飲み込み、行番号もずれていた。
    if (c === "\n"){ line++; i++; continue; }
    if (c === "\r"){ line++; i++; if (code[i] === "\n") i++; continue; }
    if (c === " " || c === "\t"){ i++; continue; }
    if (c === "/" && c2 === "/"){ while (i < n && code[i] !== "\n" && code[i] !== "\r") i++; continue; }
    if (c === "/" && c2 === "*"){
      var bl = line; i += 2;
      while (i < n && !(code[i] === "*" && code[i + 1] === "/")){ if (code[i] === "\n" || (code[i] === "\r" && code[i + 1] !== "\n")) line++; i++; }
      if (i >= n) throw simErr(bl, "ブロックコメント /* が閉じていません", "コメントの終わりの */ が必要です。");
      i += 2; continue;
    }
    if (c === "\"" || c === "'"){
      var q = c, s = "", sl = line, closed = false; i++;
      while (i < n){
        var ch = code[i];
        if (ch === "\n" || ch === "\r") break;
        if (ch === "\\" && i + 1 < n){
          var e = code[i + 1];
          if (e >= "0" && e <= "7"){
            /* 8進数エスケープ（R23-N12）。実 ImageJ の字句解析（ij.macro.Tokenizer が
               java.io.StreamTokenizer に委譲）の規則どおり：最大3桁で、3桁目は
               先頭の数字が 0〜3 のときだけ取り込む（\101="A"、\040=空白、\377 まで） */
            var firstOct = e, octVal = e.charCodeAt(0) - 48, octUsed = 1;
            if (i + 2 < n && code[i + 2] >= "0" && code[i + 2] <= "7"){
              octVal = octVal * 8 + (code[i + 2].charCodeAt(0) - 48); octUsed = 2;
              if (firstOct <= "3" && i + 3 < n && code[i + 3] >= "0" && code[i + 3] <= "7"){ octVal = octVal * 8 + (code[i + 3].charCodeAt(0) - 48); octUsed = 3; }
            }
            s += String.fromCharCode(octVal); i += 1 + octUsed; continue;
          }
          /* StreamTokenizer の変換表どおり \a \b \f \r \v も変換する。
             それ以外の文字（\" \' \\ や \d など）はバックスラッシュを落として
             その文字自体になるのが実 ImageJ の挙動（同 Tokenizer の既定動作） */
          s += e === "n" ? "\n" : e === "t" ? "\t" : e === "r" ? "\r" : e === "b" ? "\b" : e === "f" ? "\f" : e === "v" ? "\v" : e === "a" ? "\x07" : e;
          i += 2; continue;
        }
        if (ch === q){ closed = true; i++; break; }
        s += ch; i++;
      }
      if (!closed) throw simErr(sl, "文字列が閉じていません", "文字列は行の中で " + q + " で閉じる必要があります。");
      push("str", s, i); continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(c2 || ""))){
      var hx = /^0[xX][0-9a-fA-F]+/.exec(code.slice(i));
      if (hx){ push("num", parseInt(hx[0].slice(2), 16), i); i += hx[0].length; continue; }
      var m = /^\d+\.?\d*(?:[eE][+-]?\d+)?|^\.\d+(?:[eE][+-]?\d+)?/.exec(code.slice(i));
      push("num", parseFloat(m[0]), i); i += m[0].length; continue;
    }
    if (/[A-Za-z_$]/.test(c)){
      var w = /^[A-Za-z_$][A-Za-z0-9_$]*/.exec(code.slice(i))[0];
      push("id", w, i); i += w.length; continue;
    }
    var three = code.substr(i, 3), two = code.substr(i, 2);
    if (["++", "--", "+=", "-=", "*=", "/=", "==", "!=", "<=", ">=", "&&", "||", "<<", ">>"].indexOf(two) >= 0){ push("op", two, i); i += 2; continue; }
    if ("+-*/%=<>!?:(){}[];,.&|^~".indexOf(c) >= 0){ push("op", c, i); i++; continue; }
    // XP-R10-17：不可視文字は生で出すと空に見えるためコードポイントで名指す。
    throw simErr(line, /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2060\u3000\u00AD\uFEFF\u200B-\u200D\u2028\u2029]/.test(c) ? "解釈できない文字「" + charLabel(c) + "」があります" : "解釈できない文字「" + c + "」があります", "マクロの文法で使えない文字です。全角文字の混入も確認してください。");
  }
  toks.push({ k: "eof", v: "", line: line, at: n });
  return toks;
}
function simParse(code){
  var toks = simLex(code), pos = 0;
  function peek(){ return toks[pos]; }
  function next(){ return toks[pos++]; }
  function isOp(v){ var t = toks[pos]; return t.k === "op" && t.v === v; }
  function expect(v){
    var t = next();
    if (t.k !== "op" || t.v !== v) throw simErr(t.line, "文法エラー：「" + v + "」が必要な位置に「" + (t.v || "文末") + "」があります", "括弧や区切りの対応を確認してください。");
    return t;
  }
  function optSemi(){ if (isOp(";")) next(); }
  var KW = { "if": 1, "else": 1, "for": 1, "while": 1, "do": 1, "function": 1, "return": 1, "break": 1, "continue": 1, "var": 1 };
  function parseProgram(endBrace){
    var out = [];
    while (peek().k !== "eof" && !(endBrace && isOp("}"))){
      var st = parseStmt();
      if (st) out.push(st);
    }
    return out;
  }
  function parseBlockOrStmt(){
    if (isOp("{")){ next(); var b = parseProgram(true); expect("}"); return { t: "block", body: b, line: toks[pos - 1].line }; }
    return parseStmt();
  }
  function parseStmt(){
    var t = peek();
    if (isOp(";")){ next(); return null; }
    if (isOp("{")) return parseBlockOrStmt();
    if (t.k === "id" && t.v === "function"){
      next(); var nm = next(); if (nm.k !== "id") throw simErr(t.line, "function の後に関数名が必要です", "");
      expect("("); var ps = [];
      if (!isOp(")")){ for (;;){ var p = next(); if (p.k !== "id") throw simErr(p.line, "引数名が不正です", ""); ps.push(p.v); if (isOp(",")){ next(); continue; } break; } }
      expect(")"); var body = parseBlockOrStmt();
      return { t: "funcdef", name: nm.v, params: ps, body: body.t === "block" ? body.body : [body], line: t.line };
    }
    if (t.k === "id" && t.v === "if"){
      next(); expect("("); var c1 = parseExpr(); expect(")");
      var then = parseBlockOrStmt(), els = null;
      if (peek().k === "id" && peek().v === "else"){ next(); els = parseBlockOrStmt(); }
      return { t: "if", cond: c1, then: then, els: els, line: t.line };
    }
    if (t.k === "id" && t.v === "var" && toks[pos + 1] && toks[pos + 1].k === "id"){
      next();
      var vds = [];
      for (;;){
        var vn = next();
        var vi = null;
        if (isOp("=")){ next(); vi = parseAssign(); }
        vds.push({ name: vn.v, init: vi, line: vn.line });
        if (isOp(",")){ next(); continue; }
        break;
      }
      optSemi();
      return { t: "vardecl", decls: vds, line: t.line };
    }
    if (t.k === "id" && t.v === "for"){
      next(); expect("(");
      var init = null;
      if (!isOp(";")){
        if (peek().k === "id" && peek().v === "var"){
          var savePos = pos;
          var vd = parseStmt();
          if (vd && vd.t === "vardecl") init = vd; else { pos = savePos; init = parseExpr(); }
        } else init = parseExpr();
      }
      if (!init || init.t !== "vardecl") expect(";");
      var cond = isOp(";") ? null : parseExpr(); expect(";");
      var inc = isOp(")") ? null : parseExpr(); expect(")");
      return { t: "for", init: init, cond: cond, inc: inc, body: parseBlockOrStmt(), line: t.line };
    }
    if (t.k === "id" && t.v === "while"){
      next(); expect("("); var cw = parseExpr(); expect(")");
      return { t: "while", cond: cw, body: parseBlockOrStmt(), line: t.line };
    }
    if (t.k === "id" && t.v === "do"){
      next(); var bd = parseBlockOrStmt();
      var w = next(); if (!(w.k === "id" && w.v === "while")) throw simErr(w.line, "do の後には while が必要です", "");
      expect("("); var cd = parseExpr(); expect(")"); optSemi();
      return { t: "do", cond: cd, body: bd, line: t.line };
    }
    if (t.k === "id" && t.v === "return"){
      next(); var v = null;
      if (!isOp(";") && !isOp("}") && peek().k !== "eof") v = parseExpr();
      optSemi(); return { t: "return", v: v, line: t.line };
    }
    if (t.k === "id" && (t.v === "break" || t.v === "continue")){ next(); optSemi(); return { t: t.v, line: t.line }; }
    if (t.k === "id" && t.v === "macro" && toks[pos + 1] && (toks[pos + 1].k === "str" || (toks[pos + 1].k === "op" && toks[pos + 1].v === "{"))){
      next();
      var mname = null;
      if (peek().k === "str") mname = next().v;
      var mbody = parseBlockOrStmt();
      return { t: "macroblock", name: mname, body: mbody.t === "block" ? mbody.body : [mbody], line: t.line };
    }
    var e = parseExpr(); optSemi();
    return { t: "expr", e: e, line: t.line };
  }
  var exprDepth = 0;
  function parseExpr(){
    exprDepth++;
    if (exprDepth > 300) throw simErr(peek().line, "式や括弧が深すぎて読み切れませんでした", "式が長すぎるか、括弧の入れ子が深すぎます。式を短い文に分けてください。");
    try { return parseAssign(); } finally { exprDepth--; }
  }
  function parseAssign(){
    var l = parseTernary();
    var t = peek();
    if (t.k === "op" && ["=", "+=", "-=", "*=", "/="].indexOf(t.v) >= 0){
      next(); var r = parseAssign();
      if (l.t !== "var" && l.t !== "index") throw simErr(t.line, "代入の左側は変数か配列要素にしてください", "計算結果などには代入できません。");
      return { t: "assign", op: t.v, target: l, v: r, line: t.line };
    }
    return l;
  }
  function parseTernary(){
    var c = parseLogical();
    if (isOp("?")){ next(); var a = parseExpr(); expect(":"); var b = parseTernary(); return { t: "tern", c: c, a: a, b: b, line: c.line }; }
    return c;
  }
  /* ImageJ の演算子階層（ij.macro.Interpreter）: && と || は同じ階層で右結合。
     比較はその内側、+ - はさらに内側、* / % とビット演算 & | ^ << >> は同じ階層（getTerm） */
  function parseLogical(){
    var l = parseComparison();
    var t = peek();
    if (t.k === "op" && (t.v === "&&" || t.v === "||")){
      next();
      /* D-R10-IJ-8(a): &&／|| の右辺は Interpreter.getLogicalExpression2 が
         getLogicalExpression（＝三項まで含む式）を再帰で読むため、右辺側の
         「? :」は右辺に属する（true || false ? 0 : 1 は true || (false?0:1)）。
         従来は右辺を parseLogical で読んでいたため三項が論理式全体に
         かかってしまっていた */
      var r = parseTernary();
      return { t: "logic", op: t.v, l: l, r: r, line: t.line };
    }
    return l;
  }
  function parseComparison(){
    /* FIX53-XSEM（R9-7）: 実 ImageJ の Interpreter.getBooleanExpression() は
       比較演算子を1回だけ消費し、連続した比較（1 < 2 < 3 等）は未消費
       トークンとして残って構文エラーになる。従来はループで左結合に黙って
       評価していたため、単一比較のみ受理し、2つ目が続けば名指しで止める。 */
    var l = parseAdditive();
    var t = peek();
    if (t.k === "op" && ["==", "!=", "<", "<=", ">", ">="].indexOf(t.v) >= 0){
      next(); var r = parseAdditive(); l = { t: "bin", op: t.v, l: l, r: r, line: t.line };
      var t2 = peek();
      if (t2.k === "op" && ["==", "!=", "<", "<=", ">", ">="].indexOf(t2.v) >= 0)
        throw simErr(t2.line, "文法エラー：比較演算子は連続して使えません（「" + t2.v + "」）", "比較は1つだけにし、必要なら && や || でつないでください。");
    }
    return l;
  }
  function parseAdditive(){
    var l = parseTerm();
    for (;;){
      var t = peek();
      if (t.k === "op" && (t.v === "+" || t.v === "-")){ next(); var r = parseTerm(); l = { t: "bin", op: t.v, l: l, r: r, line: t.line }; }
      else break;
    }
    return l;
  }
  function parseTerm(){
    var l = parseUnary();
    for (;;){
      var t = peek();
      if (t.k === "op" && ["*", "/", "%", "&", "|", "^", "<<", ">>"].indexOf(t.v) >= 0){ next(); var r = parseUnary(); l = { t: "bin", op: t.v, l: l, r: r, line: t.line }; }
      else break;
    }
    return l;
  }
  function parseUnary(){
    var t = peek();
    /* IJ-R13-04（バッチ56）: 公式 ImageJ に単項 + は無い（Interpreter の
       getFactor に '+' の分岐が無く、実物は "Number or numeric function
       expected" エラー）。従来は受理して恒等変換で返していたため、受理
       しない形に改める */
    if (t.k === "op" && t.v === "+")
      throw simErr(t.line, "単項の「+」は使えません", "実 ImageJ に単項の + は無く、\"Number or numeric function expected\" エラーになります。+ を取り除いてください。");
    if (t.k === "op" && (t.v === "!" || t.v === "-" || t.v === "~")){ next(); return { t: "un", op: t.v, e: parseUnary(), line: t.line }; }
    if (t.k === "op" && (t.v === "++" || t.v === "--")){ next(); return { t: "pre", op: t.v, e: parseUnary(), line: t.line }; }
    return parsePostfix();
  }
  /* D-R9-1（収束判定ラウンド第8試行）: 後置「.」の受理範囲。実 ImageJ で
     メソッドや .length を付けられる一次式は、文字列変数・文字列の配列要素
     （lookupStringVariable／getFactor の WORD 経路）と、文字列関数の戻り値
     （getFactor の STRING_FUNCTION 経路。続けられるのは数値を返すメソッドと
     .length だけ）だけであり、メソッドの結果（連結）、配列を返す関数の結果、
     ユーザー関数の結果、文字列リテラル等に直接付ける経路は無くエラーになる。
     従来は parsePostfix が基底を無条件に受理し、連結メソッド・リテラル・
     split(...).length 等が値を持ってしまっていた（D-R8-3 の兄弟表面）。
     SIM_DOT_CALL_BASES は MacroConstants.stringFunctions の素名一覧＋
     アプリの文字列返却分類（SIM_STRFNS）の名前を写したもの（パーサは
     SIM_STRFNS のある実行時スコープの外にあるため、ここに静的に持つ） */
  var SIM_DOT_NUM_METHODS = { length: 1, contains: 1, charAt: 1, indexOf: 1, lastIndexOf: 1, startsWith: 1, endsWith: 1, matches: 1 };
  /* D-R10-IJ-3(b)（収束判定ラウンド第9試行）: 基底にできるのは STRING_FUNCTION
     型の呼び出しだけ（Interpreter.getFactor の STRING_FUNCTION 分岐にだけ
     「.」消費がある）。VARIABLE_FUNCTION 型（Table／Roi／Property／
     RoiManager／Image／Color）の呼び出しには「.」分岐が無く、従来許可表に
     混入していた Table.title／Table.headings／Table.getString／Property.*／
     Roi.getName 等は受理されてしまっていたため除去した。逆に実在する
     文字列関数 String.pad／String.paste／String.copy／IJ.getFullVersion／
     IJ.getToolName／File.name／File.directory／File.nameWithoutExtension／
     List.size／List.getValue／Dialog.getChoice 等が欠落し .length() が
     誤拒否されていたため追加した */
  var SIM_DOT_CALL_BASES = { d2s: 1, toHex: 1, toBinary: 1, getTitle: 1, getString: 1, substring: 1, fromCharCode: 1, getInfo: 1, getDirectory: 1, getArgument: 1, getImageInfo: 1, toLowerCase: 1, toUpperCase: 1, runMacro: 1, eval: 1, toString: 1, replace: 1, getMetadata: 1, selectionName: 1, getVersion: 1, getResultLabel: 1, call: 1, exec: 1, getResultString: 1, getDir: 1, trim: 1, "String.join": 1, "String.trim": 1, "String.pad": 1, "String.paste": 1, "String.copy": 1, "Dialog.getString": 1, "Dialog.getChoice": 1, "Dialog.getRadioButton": 1, "Dialog.getImageChoice": 1, "List.get": 1, "List.size": 1, "List.getValue": 1, "File.getName": 1, "File.getParent": 1, "File.getDirectory": 1, "File.getNameWithoutExtension": 1, "File.name": 1, "File.directory": 1, "File.nameWithoutExtension": 1, "String.format": 1, "String.buffer": 1, "IJ.pad": 1, "IJ.checksum": 1, "IJ.getFullVersion": 1, "IJ.getToolName": 1, "String.getResultsHeadings": 1, "List.getList": 1, "List.indexOf": 1, "File.dateLastModified": 1, "File.openAsString": 1, "File.openAsRawString": 1, "File.isFile": 1, "File.isDirectory": 1 };
  function simCheckDotBase(e, method, line){
    if (e.t === "var" || e.t === "index") return;
    if (e.t === "call" && SIM_DOT_CALL_BASES[e.name]){
      if (method === null || SIM_DOT_NUM_METHODS[method]) return;
      throw simErr(line, "文字列関数の結果に " + method + " は続けられません", "実 ImageJ では、文字列関数の戻り値に続けられるのは長さ・位置・真偽を返すメソッド（length／contains／charAt／indexOf／lastIndexOf／startsWith／endsWith／matches）だけで、" + method + " のような文字列を返すメソッドは続けられずエラーになります。いったん文字列変数へ代入してから使ってください。");
    }
    throw simErr(line, "呼び出しの結果やリテラルに直接メソッドや .length は使えません", "実 ImageJ ではメソッドや .length を付けられるのは文字列変数・文字列の配列要素（と文字列関数の戻り値への一部のメソッド）だけで、メソッドの結果・配列を返す関数やユーザー関数の結果・文字列リテラルなどに直接付けることはできず、エラーになります。いったん変数へ代入してから使ってください。");
  }
  function parsePostfix(){
    var e = parsePrimary();
    /* 括弧を省略した組み込み関数呼び出し（resetThreshold; や x = getTitle; など。ImageJ では組み込み関数の括弧は省略できる） */
    if (e.t === "var" && (funcByName(e.name) || Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, e.name) || Object.prototype.hasOwnProperty.call(SIM_EXTRA, e.name) || (advancedActive() && advancedNames().indexOf(e.name) >= 0))){
      var nt = peek();
      var blocked = nt.k === "op" && (nt.v === "(" || nt.v === "." || nt.v === "[" || nt.v === "++" || nt.v === "--" || nt.v === "=" || nt.v === "+=" || nt.v === "-=" || nt.v === "*=" || nt.v === "/=");
      if (!blocked) e = { t: "call", name: e.name, args: [], line: e.line, bare: 1 };
    }
    for (;;){
      var t = peek();
      if (t.k === "op" && t.v === "["){
        /* D-R8-3（収束判定ラウンド第7試行）: 添字を付けられるのは変数と要素だけ。
           実 ImageJ では呼び出し結果（split(...)、newArray(...)、ユーザー関数など）に
           直接添字を付ける経路が無く（getFactor／getStringTerm は呼び出しの直後の
           '[' を消費しない）、構文エラーになる。従来は受理して要素を返していた */
        if (e.t !== "var" && e.t !== "index")
          throw simErr(t.line, "呼び出しの結果に直接添字は使えません", "実 ImageJ では split(...) や newArray(...) の戻り値をそのまま添字で読むことはできず、エラーになります。いったん配列変数へ代入してから添字を使ってください。");
        next(); var ix = parseExpr(); expect("]"); e = { t: "index", obj: e, ix: ix, line: t.line }; continue;
      }
      if (t.k === "op" && t.v === "."){
        next(); var m = next(); if (m.k !== "id") throw simErr(m.line, "「.」の後に名前が必要です", "");
        if (m.v === "length" && !isOp("(")){ simCheckDotBase(e, null, t.line); e = { t: "length", obj: e, line: t.line }; continue; }
        if (e.t === "var" && Object.prototype.hasOwnProperty.call(SIM_NS, e.name)){ e = { t: "path", parts: [e.name, m.v], line: t.line }; continue; }
        if (e.t === "path"){ e.parts.push(m.v); continue; }
        if (isOp("(")){
          simCheckDotBase(e, m.v, t.line);
          next(); var margs = [];
          if (!isOp(")")){ for (;;){ margs.push(parseExpr()); if (isOp(",")){ next(); continue; } break; } }
          expect(")");
          e = { t: "mcall", obj: e, method: m.v, args: margs, line: t.line }; continue;
        }
        /* D-R9-3: toLowerCase／toUpperCase／trim は実 ImageJ でも括弧なしで
           値を持つ（Interpreter.runStringFunction は getParens が任意）。
           従来は prop（未確定値）になり、s.toLowerCase 等が値を返さなかった。
           それ以外の基底への括弧なしメソッドは D-R9-1 で止める */
        if (e.t === "var" || e.t === "index"){
          if (m.v === "toLowerCase" || m.v === "toUpperCase" || m.v === "trim"){ e = { t: "mcall", obj: e, method: m.v, args: [], line: t.line }; continue; }
        } else {
          simCheckDotBase(e, m.v, t.line);
        }
        e = { t: "prop", obj: e, name: m.v, line: t.line }; continue;
      }
      if (t.k === "op" && t.v === "("){
        next(); var args = [];
        if (!isOp(")")){ for (;;){ args.push(parseExpr()); if (isOp(",")){ next(); continue; } break; } }
        expect(")");
        var name = null;
        if (e.t === "var") name = e.name; else if (e.t === "path") name = e.parts.join(".");
        if (name == null) throw simErr(t.line, "この呼び出しは解釈できませんでした", "関数名の後の引数リストにしてください。");
        e = { t: "call", name: name, args: args, line: t.line }; continue;
      }
      if (t.k === "op" && (t.v === "++" || t.v === "--")){ next(); e = { t: "post", op: t.v, e: e, line: t.line }; continue; }
      /* 括弧を省略した名前空間つき組み込み関数の呼び出し（List.setMeasurements; や
         s = String.buffer; など）。素の名前の規則（上記 var の分岐）と同条件で
         bare 呼び出しへ変換する。path のまま評価すると未確定値として黙って
         通過してしまい、未対応のはずの List.setMeasurements／List.setCommands が
         止まらず、対応している List.clear／String.resetBuffer 等も実行されない
         （CONV-R2-VBAIJ で検出）。高度レジストリにのみある名前（Fit.rSquared、
         Image.width、List.size 等）も、高度モードが有効な間は同じく変換する
         ——カタログ自身が Image.width や List.size の使用例を bare 形で教えて
         いるのに、変換しないと「（実行時に決まる値）」が返っていた。
         File.separator はドットつきの定義済み「変数」
         （関数表にも変数として載る）で値として評価されるため変換から除く */
      if (e.t === "path"){
        var jn = e.parts.join(".");
        if (jn !== "File.separator" && (funcByName(jn) || Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, jn) || Object.prototype.hasOwnProperty.call(SIM_EXTRA, jn) || (advancedActive() && advancedNames().indexOf(jn) >= 0))){
          var nt3 = peek();
          var blocked3 = nt3.k === "op" && (nt3.v === "(" || nt3.v === "[" || nt3.v === "++" || nt3.v === "--" || nt3.v === "=" || nt3.v === "+=" || nt3.v === "-=" || nt3.v === "*=" || nt3.v === "/=");
          if (!blocked3) e = { t: "call", name: jn, args: [], line: e.line, bare: 1 };
        }
      }
      break;
    }
    return e;
  }
  function parsePrimary(){
    var t = next();
    if (t.k === "num") return { t: "num", v: t.v, line: t.line };
    if (t.k === "str") return { t: "str", v: t.v, line: t.line };
    if (t.k === "id"){
      if (t.v === "true") return { t: "num", v: 1, line: t.line };
      if (t.v === "false") return { t: "num", v: 0, line: t.line };
      /* D-R10-IJ-6: NaN は MacroConstants.keywords の組み込みキーワードで、
         Interpreter.getFactor が case NaN: value = Double.NaN を返す。
         従来は通常の変数として扱われ「まだ値が代入されていません」に
         なっていた */
      if (t.v === "NaN") return { t: "num", v: NaN, line: t.line };
      if (Object.prototype.hasOwnProperty.call(KW, t.v)) throw simErr(t.line, "キーワード「" + t.v + "」の位置が不正です", "文の構造を確認してください。");
      return { t: "var", name: t.v, line: t.line };
    }
    if (t.k === "op" && t.v === "("){ var e = parseExpr(); expect(")"); /* IJ-R13-01（バッチ56）: 括弧で囲んだ式は公式 getFactor() の '(' 分岐が getBooleanExpression 経由で評価し、文字列は "true"→1／"false"→0／それ以外は parseDouble の変換を受ける。AST の種別は増やさず、内側ノードへ印を付けて評価時に変換する */ e.__paren = 1; return e; }
    throw simErr(t.line, "解釈できない式です（「" + (t.v || "文末") + "」の付近）", "式の書き方を確認してください。");
  }
  var prog = parseProgram(false);
  return prog;
}


/* --- モデル画像 --- */
function simDemoImage(){
  return { title: "demo.tif", w: 512, h: 512, bit: 8, channels: 1, slices: 1, frames: 1,
    slice: 1, buckets: [[0, 29, 52], [30, 99, 13], [100, 149, 9], [150, 199, 11], [200, 255, 15]],
    thr: null, mapOps: [], spatial: false, pix: {}, writtenPix: {}, kind: "グレースケール",
    /* 空間校正（D1）: [幅, 高さ, 奥行, 単位]。setVoxelSize で画像ごとに変わる */
    voxel: [1, 1, 1, "pixels"] };
}
/* FIX191-ENG1: 実画像（data）用ヘルパー。data がある画像では data が正本で、
   buckets は data から再計算した正確な分布、統計読み取り口は遅延同期する */
function simHasData(img){ return !!(img && Array.isArray(img.data)); }
function simRefreshData(img){
  if (!simHasData(img)) return;
  img.mapOps = [];
  if (img.bit === 24){ img.buckets = null; img.dataDirty = false; return; }
  var total = img.data.length;
  if (!total){ img.buckets = []; img.dataDirty = false; return; }
  var counts = new Map();
  img.data.forEach(function(v){ counts.set(v, (counts.get(v) || 0) + 1); });
  var vals = Array.from(counts.keys()).sort(function(a, b){ return a - b; });
  img.buckets = vals.map(function(v){ return [v, v, counts.get(v) / total * 100]; });
  img.dataDirty = false;
}
function simSyncData(img){
  if (simHasData(img) && img.dataDirty) simRefreshData(img);
}
function simDataApply(img, f){
  if (!simHasData(img)) return;
  for (var i = 0; i < img.data.length; i++){
    var v = f(img.data[i]);
    if (img.bit === 8 || img.bit === 16){
      var mxv = Math.pow(2, img.bit) - 1;
      v = Math.round(v);
      if (v < 0) v = 0;
      if (v > mxv) v = mxv;
    }
    img.data[i] = v;
  }
  simRefreshData(img);
}
function simImgMean(img){
  simSyncData(img);
  if (!img.buckets) return SIM_UNK;
  var m = 0; img.buckets.forEach(function(b){ m += (b[0] + b[1]) / 2 * b[2] / 100; });
  return m;
}
function simImgStd(img){
  simSyncData(img);
  if (!img.buckets) return SIM_UNK;
  var mean = simImgMean(img), v = 0;
  img.buckets.forEach(function(b){ var mid = (b[0] + b[1]) / 2; v += (mid - mean) * (mid - mean) * b[2] / 100 + (b[1] - b[0]) * (b[1] - b[0]) / 12 * b[2] / 100; });
  return Math.sqrt(v);
}
function simImgRange(img){
  simSyncData(img);
  if (!img.buckets) return null;
  return [img.buckets[0][0], img.buckets[img.buckets.length - 1][1]];
}
function simApplyOps(img, v){
  for (var i = 0; i < img.mapOps.length; i++){
    v = img.mapOps[i].f(v);
    if (img.bit === 8 || img.bit === 16){
      var mxv = Math.pow(2, img.bit) - 1;
      v = Math.round(v);
      if (v < 0) v = 0;
      if (v > mxv) v = mxv;
    }
  }
  return v;
}
function simImgRangeNow(img){ return simImgRange(img); }
/* 値変換を1つ適用：変化表用の合成列へ積み、分布（buckets）にも畳み込む */
function simPushOp(img, f){
  if (simHasData(img)){ simDataApply(img, f); return; }
  img.mapOps.push({ f: f });
  if (!img.buckets) return;
  img.buckets = img.buckets.map(function(b){
    var a = f(b[0]), c = f(b[1]);
    return [Math.min(a, c), Math.max(a, c), b[2]];
  }).sort(function(x, y){ return x[0] - y[0]; });
}
/* 画素値 lo..hi が全体に占める割合（%）。現在の値変換をサンプル点で近似する */
function simImgPct(img, lo, hi){
  simSyncData(img);
  if (!img.buckets) return SIM_UNK;
  var inside = 0, steps = 24;
  img.buckets.forEach(function(b){
    var hit = 0;
    for (var i = 0; i < steps; i++){
      var v = b[0] + (b[1] - b[0]) * (i + 0.5) / steps;
      if (v >= lo && v <= hi) hit++;
    }
    inside += b[2] * hit / steps;
  });
  return inside;
}
/* IJ_IsoData（ImageProcessor.getAutoThreshold と同一の反復法）。256 階調ヒストグラムに対する実装 */
function ijIsoDataHist(h0){
  var h = h0.slice();
  h[0] = 0; h[255] = 0;
  var min = 0; while (min < 255 && h[min] === 0) min++;
  var max = 255; while (max > 0 && h[max] === 0) max--;
  if (min >= max) return 128;
  var movingIndex = min, result = 0, guard = 0;
  do {
    var s1 = 0, s2 = 0, s3 = 0, s4 = 0;
    for (var a = min; a <= movingIndex; a++){ s1 += a * h[a]; s2 += h[a]; }
    for (var b = movingIndex + 1; b <= max; b++){ s3 += b * h[b]; s4 += h[b]; }
    result = (s1 / s2 + s3 / s4) / 2;
    movingIndex++;
  } while ((movingIndex + 1) <= result && movingIndex < max - 1 && ++guard < 300);
  return Math.round(result);
}
/* Default 法：最頻値のピークをクリップしてから IJ_IsoData（AutoThresholder.defaultIsoData） */
function ijDefaultHist(h0){
  var h = h0.slice();
  var mode = 0;
  for (var i = 1; i < 256; i++) if (h[i] > h[mode]) mode = i;
  var maxCount2 = 0;
  for (var j = 0; j < 256; j++) if (j !== mode && h[j] > maxCount2) maxCount2 = h[j];
  if (h[mode] > maxCount2 * 2 && maxCount2 !== 0) h[mode] = Math.floor(maxCount2 * 1.5);
  return ijIsoDataHist(h);
}
/* IsoData 法（Ridler–Calvard の反復選択法、AutoThresholder.IsoData） */
function ijRidlerHist(h0){
  var h = h0, g = 0, i;
  for (i = 1; i < 256; i++){ if (h[i] > 0){ g = i + 1; break; } }
  for (;;){
    var l = 0, totl = 0, hh = 0, toth = 0;
    for (i = 0; i < g; i++){ totl += h[i]; l += h[i] * i; }
    for (i = g + 1; i < 256; i++){ toth += h[i]; hh += h[i] * i; }
    if (totl > 0 && toth > 0){
      l = Math.floor(l / totl); hh = Math.floor(hh / toth);
      if (g === Math.round((l + hh) / 2)) return g;
    }
    g++; if (g > 254) return -1; /* 片側が空でも続行し、上限では「閾値なし」になる（AutoThresholder.IsoData） */
  }
}
/* 画像の分布を 256 階調ヒストグラムにする（16/32bit は実際の値域を表示範囲として換算） */
function simHistNorm(img){
  simSyncData(img);
  if (!img.buckets) return null;
  if (img.bit === 8) return simHist256(img);
  var rg = simImgRange(img); if (!rg || rg[1] <= rg[0]) return null;
  var hist = new Array(256).fill(0), span = rg[1] - rg[0] + 1;
  img.buckets.forEach(function(b){
    var steps = Math.min(256, Math.max(1, b[1] - b[0] + 1));
    for (var i = 0; i < steps; i++){
      var v = b[0] + (b[1] - b[0]) * (steps === 1 ? 0 : i / (steps - 1));
      var bin = Math.max(0, Math.min(255, Math.floor((v - rg[0]) / span * 256)));
      hist[bin] += b[2] / steps;
    }
  });
  return hist;
}
function simGaussBlur1d(h, sigma){
  var r = Math.ceil(sigma * 3), kern = [], sum = 0, i, k;
  for (k = -r; k <= r; k++){ var w = Math.exp(-(k * k) / (2 * sigma * sigma)); kern.push(w); sum += w; }
  kern = kern.map(function(w){ return w / sum; });
  var out = new Array(h.length).fill(0);
  for (i = 0; i < h.length; i++){
    var acc = 0;
    for (k = -r; k <= r; k++){ var j = Math.max(0, Math.min(h.length - 1, i + k)); acc += h[j] * kern[k + r]; }
    out[i] = acc;
  }
  return out;
}
/* 引数なし setAutoThreshold / 閾値未設定の Convert to Mask が使う旧方式（ISODATA2）。
   ピークのクリップ＋IJ_IsoData で閾値を決め、平滑化したヒストグラムの最頻値の位置で前景の側を選ぶ */
function simIsodata2(img){
  simSyncData(img);
  var h0 = simHistNorm(img);
  if (!h0) return null;
  var t = ijDefaultHist(h0);
  var sm = simGaussBlur1d(h0, 2.0);
  var mode = 0, total = 0, i;
  for (i = 0; i < 256; i++){ total += sm[i]; if (sm[i] > sm[mode]) mode = i; }
  var avg = total / 256, min = 0, max = 255;
  while (min < 255 && h0[min] === 0) min++;
  while (max > 0 && h0[max] === 0) max--;
  var lo, hi;
  if (sm[mode] / avg > 1.5){
    if ((max - mode) > (mode - min)){ lo = t; hi = 255; } else { lo = 0; hi = t; }
  } else { lo = 0; hi = t; }
  if (img.bit === 8) return { lo: lo, hi: hi, t: t };
  var rg = simImgRange(img), span = rg[1] - rg[0] + 1;
  return { lo: Math.round(rg[0] + lo / 256 * span), hi: Math.round(rg[0] + hi / 256 * span), t: Math.round(rg[0] + t / 256 * span) };
}
function simIsoData(img){
  simSyncData(img);
  var h = simHistNorm(img);
  return h ? ijDefaultHist(h) : SIM_UNK;
}
function simOtsu(img){
  simSyncData(img);
  if (!img.buckets) return SIM_UNK;
  var hist = new Array(256).fill(0), total = 0;
  img.buckets.forEach(function(b){
    var per = b[2] / (b[1] - b[0] + 1);
    for (var v = b[0]; v <= b[1]; v++){ hist[v] += per; total += per; }
  });
  var sum = 0; for (var i = 0; i < 256; i++) sum += i * hist[i];
  var sumB = 0, wB = 0, best = -1, thr = 0;
  for (var t = 0; t < 256; t++){
    wB += hist[t]; if (!wB) continue;
    var wF = total - wB; if (!wF) break;
    sumB += t * hist[t];
    var mF = (sum - sumB) / wF, mB = sumB / wB;
    var between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best){ best = between; thr = t; }
  }
  return thr;
}
/* --- 静的チェック（未知の関数・引数の数・関数の重複など） --- */
/* CONV-R5-VBAIJ: log の {min:0, max:Infinity} 上書きを撤去した。log は
   数学関数 log(n) のみが正規の形で（カタログ項目も自然対数）、引数なし・
   過多を黙って通す根拠は無く、log() が「実行時に決まる値」になっていた。
   print（任意個数）や newArray（可変長）とは事情が異なる。 */
var SIM_ARITY_OVERRIDE = { run: { min: 1, max: 2 }, print: { min: 0, max: Infinity }, newArray: { min: 0, max: Infinity }, exit: { min: 0, max: 1 }, getStatistics: { min: 1, max: 6 }, showMessage: { min: 1, max: 2 }, waitForUser: { min: 0, max: 2 }, call: { min: 1, max: Infinity },
  close: { min: 0, max: 2 }, open: { min: 0, max: 2 }, split: { min: 1, max: 2 }, parseInt: { min: 1, max: 2 }, getResult: { min: 1, max: 3 }, setThreshold: { min: 2, max: 3 }, setMinAndMax: { min: 2, max: 3 }, makeRectangle: { min: 4, max: 5 }, "Array.sort": { min: 1, max: Infinity }, random: { min: 0, max: 2 }, indexOf: { min: 2, max: 3 }, substring: { min: 2, max: 3 }, setAutoThreshold: { min: 0, max: 1 }, saveAs: { min: 1, max: 2 }, makeLine: { min: 4, max: Infinity }, showProgress: { min: 1, max: 2 }, runMacro: { min: 1, max: 2 }, newImage: { min: 5, max: 7 }, setColor: { min: 1, max: 3 }, "Dialog.addNumber": { min: 2, max: 5 }, "Dialog.addString": { min: 2, max: 3 }, "Dialog.addChoice": { min: 2, max: 3 }, "Array.getStatistics": { min: 1, max: 5 }, getValue: { min: 1, max: 2 }, setForegroundColor: { min: 1, max: 3 }, "Roi.setStrokeColor": { min: 1, max: 3 }, "Roi.setFillColor": { min: 1, max: 3 }, "Roi.setPosition": { min: 1, max: 3 }, "Roi.setProperty": { min: 1, max: 2 }, getRawStatistics: { min: 1, max: 6 }, "Stack.getStatistics": { min: 1, max: 6 }, getPixelSize: { min: 3, max: 4 } };
function simArity(sig){
  var m = /\(([\s\S]*)\)/.exec(sig); if (!m) return null;
  var inner = m[1].trim(); if (!inner) return { min: 0, max: 0 };
  var variadic = /\.\.\./.test(inner);
  var reqPart = inner.replace(/\[[^\]]*\]/g, "");
  function cnt(s){
    if (!s.trim()) return 0;
    var d = 0, c = 1;
    for (var i = 0; i < s.length; i++){ var ch = s[i]; if (ch === "(" || ch === "[") d++; else if (ch === ")" || ch === "]") d--; else if (ch === "," && d === 0) c++; }
    return c;
  }
  return { min: cnt(reqPart.replace(/,\s*\.\.\./, "")), max: variadic ? Infinity : cnt(inner.replace(/\[|\]/g, "")) };
}
function simStaticChecks(prog, funcs){
  var diags = [];
  function walkExpr(e, line){
    if (!e) return;
    switch (e.t){
      case "call": {
        var name = e.name;
        var f = funcByName(name);
        if (name === "charAt" || name === "contains"){
          /* R23-N13: 関数形式は存在しない。引数個数ではなく真の原因を示す（実行時と同一文面） */
          diags.push({ sev: "err", line: e.line, text: name + " は関数形式では使えません", cause: "ImageJ に " + name + "(...) という関数はありません。文字列メソッド s." + name + "(...) の形式で使います。" });
        } else if (name === "matches"){
          /* D-R7-3（収束判定ラウンド第6試行）: 公式には matches(string, regex) の
             関数形式もあるが、このアプリで対応するのはメソッド形式だけ（項目の
             note で開示済み）。従来はメソッド形式の sig から導いた引数個数 [1,1]
             と照合され、「引数の数が違います」という虚偽原因で止まっていた。
             R23-N13 と同じく真の原因を示す（実行時と同一文面） */
          diags.push({ sev: "err", line: e.line, text: "matches は関数形式では使えません", cause: "公式には matches(string, regex) という関数形式もありますが、このアプリで対応するのは文字列メソッド s.matches(regex) の形式だけです。" });
        } else if (Object.prototype.hasOwnProperty.call(funcs, name)){
          if (e.args.length !== funcs[name].params.length)
            diags.push({ sev: "err", line: e.line, text: "関数 " + name + " の引数の数が違います", cause: "定義は " + funcs[name].params.length + " 個の引数ですが、" + e.args.length + " 個渡しています。" });
        } else if (!f && !Object.prototype.hasOwnProperty.call(SIM_EXTRA, name) && !Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, name) && !(advancedActive() && advancedNames().indexOf(name) >= 0)){
          diags.push({ sev: "err", line: e.line, text: "「" + name + "」は定義されていない関数です", cause: "関数リファレンスにも、このコード内の function 定義にもありません。綴り違いか、定義のし忘れの可能性があります。ImageJ ではここでエラーになり止まります。" });
        } else if (f){
          /* CONV-R5-VBAIJ: SIM_ARITY_OVERRIDE は通常のオブジェクトのため、
             "toString" のような名前では Object.prototype の同名プロパティを
             拾って引数検証が無効化されていた（toString() が検証をすり抜け
             "undefined" を返した）。自有プロパティだけを見る。 */
          var ar = Object.prototype.hasOwnProperty.call(SIM_ARITY_OVERRIDE, name) ? SIM_ARITY_OVERRIDE[name] : simArity(f.sig);
          if (ar && (e.args.length < ar.min || e.args.length > ar.max))
            diags.push({ sev: "err", line: e.line, text: name + " の引数の数が違います", cause: "書式は " + f.sig + " で、引数は " + (ar.max === Infinity ? ar.min + " 個以上" : ar.min === ar.max ? ar.min + " 個" : ar.min + "〜" + ar.max + " 個") + "ですが、" + e.args.length + " 個渡しています。" });
        }
        e.args.forEach(function(a){ walkExpr(a, line); });
        break;
      }
      case "bin": case "logic": walkExpr(e.l, line); walkExpr(e.r, line); break;
      case "un": case "pre": case "post": walkExpr(e.e, line); break;
      case "assign": walkExpr(e.target, line); walkExpr(e.v, line); break;
      case "index": walkExpr(e.obj, line); walkExpr(e.ix, line); break;
      case "length": case "prop": walkExpr(e.obj, line); break;
      case "mcall": {
        /* D-R8-1（収束判定ラウンド第7試行）: 実 ImageJ の文字列メソッド集合
           （Interpreter.runStringFunction／getNumericStringFunction）に合わせる。
           replaceAll は実在するのに欠けていたため追加し、メソッド形の無い
           toString／split は外す（関数名としては funcByName／SIM_OFFICIAL で
           認識されるため、ここの診断は出ない。実行時は evMethod が真の原因で止める） */
        var STR_METHODS = { length: 1, contains: 1, startsWith: 1, endsWith: 1, charAt: 1, indexOf: 1, lastIndexOf: 1, matches: 1, toUpperCase: 1, toLowerCase: 1, trim: 1, substring: 1, replace: 1, replaceAll: 1 };
        if (!STR_METHODS[e.method] && !funcByName(e.method) && !Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, e.method) && !Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, "Array." + e.method))
          diags.push({ sev: "err", line: e.line, text: "「" + e.method + "」は定義されていないメソッドです", cause: "ImageJ の文字列・配列メソッドにも存在しない名前です。綴り違いの可能性があります。ImageJ ではここでエラーになり止まります。" });
        walkExpr(e.obj, line);
        e.args.forEach(function(a){ walkExpr(a, line); });
        break;
      }
      case "tern": walkExpr(e.c, line); walkExpr(e.a, line); walkExpr(e.b, line); break;
    }
  }
  function walkStmt(st, inFunc, inLoop){
    switch (st.t){
      case "funcdef": break; /* 本体は呼び出し時に動的に見る */
      case "macroblock": break; /* 定義のみで本文は実行されないため、静的チェックも本体には踏み込まない（funcdef と同じ扱い） */
      case "expr": walkExpr(st.e, st.line); break;
      case "vardecl": st.decls.forEach(function(d){ walkExpr(d.init, st.line); }); break;
      case "block": st.body.forEach(function(s){ walkStmt(s, inFunc, inLoop); }); break;
      case "if": walkExpr(st.cond, st.line); walkStmt(st.then, inFunc, inLoop); if (st.els) walkStmt(st.els, inFunc, inLoop); break;
      case "for": walkExpr(st.init, st.line); walkExpr(st.cond, st.line); walkExpr(st.inc, st.line); walkStmt(st.body, inFunc, true); break;
      case "while": case "do": walkExpr(st.cond, st.line); walkStmt(st.body, inFunc, true); break;
      case "return": if (!inFunc) diags.push({ sev: "err", line: st.line, text: "return が関数の外にあります", cause: "return は function の中でのみ使えます。" }); walkExpr(st.v, st.line); break;
      case "break": case "continue": if (!inLoop) diags.push({ sev: "err", line: st.line, text: st.t + " が繰り返しの外にあります", cause: st.t + " は for / while の中でのみ使えます。" }); break;
    }
  }
  var fnNames = Object.create(null);
  prog.forEach(function(st){
    if (st.t === "funcdef"){
      if (fnNames[st.name]) diags.push({ sev: "warn", line: st.line, text: "関数 " + st.name + " が2回定義されています", cause: "ImageJ では後に定義した方で上書きされます。意図しない上書きに注意してください。" });
      fnNames[st.name] = 1;
    }
  });
  prog.forEach(function(st){ walkStmt(st, false, false); });
  return diags;
}


/* --- 式の短い表記（ステップ説明用） --- */
function simExprStr(e){
  if (!e) return "";
  switch (e.t){
    case "num": return simFmt(e.v);
    case "str": return "\"" + e.v + "\"";
    case "var": return e.name;
    case "path": return e.parts.join(".");
    case "length": return simExprStr(e.obj) + ".length";
    case "index": return simExprStr(e.obj) + "[" + simExprStr(e.ix) + "]";
    case "bin": case "logic": return simExprStr(e.l) + " " + e.op + " " + simExprStr(e.r);
    case "mcall": return simExprStr(e.obj) + "." + e.method + "(" + e.args.map(simExprStr).join(", ") + ")";
    case "prop": return simExprStr(e.obj) + "." + e.name;
    case "un": return e.op + simExprStr(e.e);
    case "pre": case "post": return e.op + simExprStr(e.e);
    case "assign": return simExprStr(e.target) + " " + e.op + " " + simExprStr(e.v);
    case "vardecl": return e.decls.map(function(d){ return "var " + d.name + (d.init ? " = " + simExprStr(d.init) : ""); }).join(", ");
    case "call": return e.bare && !e.args.length ? e.name : e.name + "(" + e.args.map(simExprStr).join(", ") + ")";
    case "tern": return simExprStr(e.c) + " ? … : …";
  }
  return "…";
}
/* --- 実行シミュレーション本体 --- */
function simRunProgram(code, forkCtl, model){
  var out = { diags: [], steps: [], log: [], logLines: [], vars: [], img: null, mapping: null, halted: false, premise: "" };
  var bc = pracCheck(code);
  if (bc){
    out.diags.push({ sev: "err", line: pracLine(code, bc.at), text: pracIssueText(code, bc), cause: "括弧や文字列が閉じていないと、ImageJ でも読み込めずエラーになります。まずここを直してください。", runtime: 1 });
    return out;
  }
  var prog;
  try { prog = simParse(code); }
  catch (e){
    if (e && e.__simErr){ out.diags.push({ sev: "err", line: e.line, text: e.text, cause: e.cause, runtime: 1 }); return out; }
    throw e;
  }
  var funcs = Object.create(null);
  prog.forEach(function(st){ if (st.t === "funcdef") funcs[st.name] = st; });
  out.diags = simStaticChecks(prog, funcs);
  var S = {
    files: structuredClone(model?.files || {}), directories: structuredClone(model?.directories || {}), runtime: structuredClone(model?.runtime || {}),
    funcs: funcs, steps: out.steps, diags: out.diags, log: out.log, logLines: out.logLines,
    images: model?.images ? model.images.map(x=>({...simDemoImage(),...structuredClone(x),buckets:x.buckets??null,pix:x.pix??{},writtenPix:{},mapOps:[],dataDirty:Array.isArray(x.data)})) : [simDemoImage()], active: 0, results: [], roi: null, roiList: [],
    /* R7-99: 画像IDは画像の同一性に紐づく安定した番号（実 ImageJ の ImagePlus.getID()）。
       配列位置から導くと close の詰めで生存画像の ID が変わってしまうため、
       生成順に単調増加する負数を各画像へ割り当て、以後は変えない */
    nextImgId: 0,
    batch: false, scopes: [Object.create(null)], globals: Object.create(null), suppress: 0, depth: 0,
    halt: false, divWarned: false, stepCap: false, budget: 300000,
    fork: forkCtl || null, forkIdx: 0, forkLabels: [], forkFilled: false,
    used: [], usedSet: Object.create(null)
  };
  /* R7-99: 初期画像へも安定 ID を割り当てる。以後の採番は S.newImgId() 経由 */
  S.images.forEach(function(im){ im.__ijid = --S.nextImgId; });
  S.newImgId = function(){ return --S.nextImgId; };
  S.imgIndexById = function(id){ return S.images.findIndex(function(x){ return x.__ijid === id; }); };
  /* その実行で実際に呼ばれた関数を出現順に記録する（「使用中の関数」表示の材料）。
     値メソッド（s.contains 等）は従来の静的抽出と同じく対象外。名前空間つき呼び出しは Array.sort の形で記録する */
  function noteUsed(name){ if (name && !S.usedSet[name]){ S.usedSet[name] = 1; S.used.push(name); } }
  function step(line, text){
    if (S.suppress > 0 || S.stepCap) return;
    if (S.steps.length >= 300){ S.stepCap = true; S.steps.push({ line: line, text: "（ステップが多いため、以降の説明は省略します）" }); return; }
    /* P-N2: 手順テキストは表示専用なので、長い値は省略記法つきで切り詰める */
    S.steps.push({ line: line, text: simTrunc(text), used:S.used.slice() });
  }
  function rwarn(line, text, cause){
    var d = { sev: "warn", line: line, text: text, cause: cause || "" };
    if (S.fork) d.rt = 1; /* パス列挙時は実行時診断として静的診断と分ける */
    S.diags.push(d);
  }
  /* 分岐パスの列挙：条件が実行時の値で決まる地点で、仮定の選び方を返す。
     forkCtl が無い通常実行では呼ばれない。ステップを抑制中（繰り返しの2回目以降など）は
     列挙対象にせず、従来どおり既定側（真）を返す。テープが尽きたら __needFork を投げて
     列挙側に分岐を要求する */
  function simFork(line, kind, condStr, trueText, falseText,value){
    if (!S.fork || S.suppress > 0) return true;
    var idx = S.forkIdx;
    if (idx < S.fork.tape.length){
      var ch = !!S.fork.tape[idx];
      S.forkIdx++;
      if(value){let domains=refineCondition(ijSymbol(value),ch,S.domains||[{}],()=>spendBudget(line));if(!domains.length)throw{__infeasible:1};S.domains=domains;}
      S.forkLabels.push({ line: line, kind: kind, cond: condStr, choice: ch, text: ch ? trueText : falseText });
      return ch;
    }
    if (S.fork.fill){
      S.forkIdx++; S.forkFilled = true;
      S.forkLabels.push({ line: line, kind: kind, cond: condStr, choice: true, text: trueText, filled: 1 });
      return true;
    }
    throw { __needFork: 1 };
  }
  function img(){ return S.active >= 0 ? S.images[S.active] : null; }
  function needImg(line, what){
    var im = img();
    if (!im) throw simErr(line, what + " には画像が必要ですが、開かれている画像がありません", "open で画像を開くか、画像を開いた状態で実行する前提にしてください。ImageJ ではここでエラーになり止まります。");
    return im;
  }
  function readVar(node){
    var name = node.name;
    if (name === "PI") return Math.PI;
    if (name === "nImages") return S.images.length;
    if (name === "nSlices"){ var im = img(); return im ? im.slices : 0; }
    if (name === "nResults") return S.results.length;
    var frame = S.scopes[S.scopes.length - 1];
    if (Object.prototype.hasOwnProperty.call(frame, name)) return frame[name];
    if (Object.prototype.hasOwnProperty.call(S.globals, name)) return S.globals[name];
    /* CONV-R6-VBAIJ: 本体（関数の外）で作った変数は全体変数であり、
       関数の中からも見える（Interpreter.java の lookupLocalVariable は
       局所の次に全体の区画を探す）。従来は var 宣言した変数しか関数内
       から見えず、本体の通常の代入で作った変数が読めなかった */
    if (Object.prototype.hasOwnProperty.call(S.scopes[0], name)) return S.scopes[0][name];
    throw simErr(node.line, "変数 " + name + " は、まだ値が代入されていません", "ImageJ では「Undefined variable」というエラーで止まります。関数の中からは、引数・その関数の中で作った変数・本体で作った変数・var で宣言した全体変数が見えます。");
  }
  /* D-R7-5（収束判定ラウンド第6試行）: readVar と同じ解決順で「定義済みか」
     だけを判定する（複合代入の未定義左辺の扱いを実物に合わせるために使う） */
  function simVarDefined(name){
    if (name === "PI" || name === "nImages" || name === "nSlices" || name === "nResults") return true;
    var frame = S.scopes[S.scopes.length - 1];
    return Object.prototype.hasOwnProperty.call(frame, name) || Object.prototype.hasOwnProperty.call(S.globals, name) || Object.prototype.hasOwnProperty.call(S.scopes[0], name);
  }
  function writeVar(name, v){
    if (name === "PI" || name === "nImages" || name === "nSlices" || name === "nResults")
      throw simErr(0, name + " は組み込みの名前で、代入できません", "別の変数名を使ってください。");
    var frame = S.scopes[S.scopes.length - 1];
    if (Object.prototype.hasOwnProperty.call(frame, name)){ frame[name] = v; return; }
    if (Object.prototype.hasOwnProperty.call(S.globals, name)){ S.globals[name] = v; return; }
    /* CONV-R6-VBAIJ: 本体で作った全体変数への代入は、関数の中からでも
       その全体変数を更新する（Interpreter.java の代入も同じ解決順）。
       どこにも無い名前は、今の範囲（関数の中ならその関数の中だけ）に
       新しく作られる */
    if (Object.prototype.hasOwnProperty.call(S.scopes[0], name)){ S.scopes[0][name] = v; return; }
    frame[name] = v;
  }
  S.writeVar = writeVar;
  function spendBudget(line){
    if (--S.budget < 0) throw simErr(line || 0, "処理の回数が多すぎるため、途中で止めました", "無限ループか、大きすぎる二重の繰り返しの可能性があります。ImageJ でも同じように長時間止まらなくなります。");
  }
  S.spend = spendBudget;
  function truthy(v){
    if (simIsUnk(v)) return null;
    if (typeof v === "string") return v.length > 0;
    return !!v && v !== 0;
  }
  /* D-R10-IJ-8(c): 三項演算子の条件は Interpreter.ternaryOperatorValue が
     「値 != 0.0」で判定する（checkBoolean はしないため NaN は真になる）。
     文字列は getBooleanExpression の変換（"true"→1、"false"→0、それ以外は
     parseDouble）を経た数値で判定する */
  function ternCond(v){
    if (simIsUnk(v)) return null;
    if (typeof v === "string") v = v === "true" ? 1 : v === "false" ? 0 : simParseDouble(v);
    if (typeof v !== "number") return null;
    return v !== 0;
  }
  function num(v, line){
    if (simIsUnk(v)) return SIM_UNK;
    if (typeof v === "number") return v;
    if (typeof v === "boolean") return v ? 1 : 0;
    /* R30-N21: 文字列→数値は Variable.java の convertToDouble()（Double.valueOf の
       全体変換、失敗時は NaN）。部分パース（前方一致の parseFloat）にはしない。
       変換できない文字列はエラーではなく NaN として計算が進むのが実 ImageJ の挙動 */
    if (typeof v === "string") return simParseDouble(v);
    throw simErr(line || 0, "数値が必要な場所で、数値でない値が使われています", "文字列の連結には + を、計算には数値を使ってください。");
  }
  function ev(e){ return evExpr(e); }
  /* 代入の右辺の型は、ImageJ では右辺の先頭で決まる（Interpreter.getExpressionType）。
     先頭が文字列なら文字列文脈（+ は連結）、数値なら数値文脈（文字列は数値として解釈され、できなければ NaN）。
     mode: undefined=従来（関数引数など。+ は連結）, 0=数値文脈, 1=文字列文脈 */
  /* D-R10-IJ-3(a)(c)（収束判定ラウンド第9試行）: MacroConstants.stringFunctions と
     Functions.isStringFunction（TABLE／ROI／PROPERTY／IMAGE／COLOR の文字列
     メンバー）に照らして登録を是正した。欠落していた String.pad／String.paste／
     Color.toString／Color.foreground／Color.background／Color.wavelengthToColor／
     IJ.getFullVersion／IJ.getToolName／Image.title／Image.name／
     Roi.getDefaultColor／Roi.getStrokeColor／Roi.getFillColor／Roi.getProperties／
     Table.allHeadings／File.name／File.directory／File.nameWithoutExtension／
     List.size／getDirectory／Dialog.getChoice／Dialog.getRadioButton／
     Dialog.getImageChoice を追加（連結が NaN 化していた）。List.getValue は
     STRING_FUNCTION だが代入では doNumericStringAssignment で数値化される
     特殊扱いのため、assign 側で変換する（D-R10-IJ-2）。逆に File.isDirectory は
     getExpressionType の FILE 分岐で数値文字列代入（STRING_FUNCTION）に
     振り分けられるため、文字列関数として登録すると代入値が文字列 "1" に
     なってしまうので除去した（File.isFile は未列挙で文字列のままが正しい） */
  var SIM_STRFNS = { getString: 1, getTitle: 1, getInfo: 1, getArgument: 1, getVersion: 1, substring: 1, replace: 1, d2s: 1, toString: 1, fromCharCode: 1, getDirectory: 1, "String.join": 1, "String.trim": 1, "String.pad": 1, "String.paste": 1, "Dialog.getString": 1, "Dialog.getChoice": 1, "Dialog.getRadioButton": 1, "Dialog.getImageChoice": 1, "List.get": 1, "List.size": 1, toLowerCase: 1, toUpperCase: 1, trim: 1, "File.getName": 1, "File.getParent": 1, "File.getDirectory": 1, "File.getNameWithoutExtension": 1, "File.name": 1, "File.directory": 1, "File.nameWithoutExtension": 1, "String.format": 1, "String.buffer": 1, "IJ.pad": 1, toHex: 1, "IJ.checksum": 1, "IJ.getFullVersion": 1, "IJ.getToolName": 1, toBinary: 1, getResultLabel: 1, getResultString: 1, getMetadata: 1, getDir: 1, "Table.title": 1, "Table.headings": 1, "Table.getString": 1, "Table.allHeadings": 1, "String.getResultsHeadings": 1, "List.getList": 1, "List.indexOf": 1, "Property.get": 1, "Property.getInfo": 1, "Property.getSliceLabel": 1, "Property.getList": 1, "Roi.getName": 1, "Roi.getProperty": 1, "Roi.getProperties": 1, "Roi.getType": 1, "Roi.getGroupNames": 1, "Roi.getDefaultColor": 1, "Roi.getStrokeColor": 1, "Roi.getFillColor": 1, "RoiManager.getName": 1, "Image.title": 1, "Image.name": 1, "Color.toString": 1, "Color.foreground": 1, "Color.background": 1, "Color.wavelengthToColor": 1, selectionName: 1, "File.dateLastModified": 1, "File.openAsString": 1, "File.openAsRawString": 1, "File.isFile": 1 };
  var SIM_STR_METHODS = { substring: 1, replace: 1, replaceAll: 1, toUpperCase: 1, toLowerCase: 1, trim: 1, toString: 1 };
  /* 文字列文脈かどうかの推測評価（添字式の実評価）で、副作用のある形を実行しないための検査。
     関数呼び出し・増減・代入を含む式を判定のためだけに実行すると、本来1回だけの実行が
     二重になり、ステップ・出力・状態変化が余分に現れる（NX-N7 と同根）。その場合は
     評価せず、従来の例外時と同じく「文字列ではない」側に倒す */
  function simProbeSafe(node){
    if (!node || typeof node !== "object") return true;
    if (node.t === "call" || node.t === "pre" || node.t === "post" || node.t === "assign") return false;
    var keys = ["l", "r", "e", "obj", "ix", "c", "a", "b", "v", "target"];
    for (var i = 0; i < keys.length; i++){ if (!simProbeSafe(node[keys[i]])) return false; }
    if (Array.isArray(node.args) && !node.args.every(simProbeSafe)) return false;
    return true;
  }
  function simStartsStringy(node){
    var n = node;
    for (;;){
      if (!n) return false;
      /* IJ-R13-01（バッチ56）: 括弧つきの式は文字列文脈の先頭にはならない
         （公式 getFactor の '(' 分岐は数値として評価する）。ただし括弧内が
         + 連結そのものの場合は、従来どおり連結として扱う */
      if (n.__paren && !(n.t === "bin" && n.op === "+")) return false;
      if (n.t === "str") return true;
      if (n.t === "bin" && n.op === "+"){ n = n.l; continue; }
      if (n.t === "tern") return simStartsStringy(n.a) || simStartsStringy(n.b);
      if (n.t === "var"){ try { return typeof readVar(n) === "string"; } catch (err) { return false; } }
      if (n.t === "call") return !!SIM_STRFNS[n.name];
      if (n.t === "mcall") return !!SIM_STR_METHODS[n.method]; /* 文字列を返すメソッドだけが文字列代入になる（contains 等は数値代入で 1/0） */
      if (n.t === "path") return n.parts.join(".") === "File.separator";
      if (n.t === "index"){ if (!simProbeSafe(n)) return false; try { return typeof evExpr(n, 0) === "string"; } catch (err) { return false; } }
      return false;
    }
  }
  function simTreeStringy(node){
    var found = false;
    (function walk(x){
      if (!x || found || typeof x !== "object") return;
      if (x.t === "str" || x.t === "mcall"){ found = true; return; }
      if (x.t === "call" && SIM_STRFNS[x.name]){ found = true; return; }
      ["l", "r", "e", "obj", "ix", "c", "a", "b", "v", "target"].forEach(function(k){ walk(x[k]); });
      if (Array.isArray(x.args)) x.args.forEach(walk);
    })(node);
    return found;
  }
  /* Java のユーザー関数戻り値の文字列化（getStringTerm の USER_FUNCTION 分岐）：
     整数値は IJ.d2s(value, 0)、それ以外は "" + value（全桁） */
  function simJavaDoubleStr(v){
    if (typeof v !== "number") return simFmt(v);
    if (v !== v) return "NaN";
    if (!isFinite(v)) return v > 0 ? "Infinity" : "-Infinity";
    if (Number.isInteger(v)) return Math.abs(v) < 1e15 ? String(v) : simFmtNum(v);
    var s = String(v), ei = s.indexOf("e");
    if (ei >= 0){ var mant = s.slice(0, ei), ex = s.slice(ei + 1).replace(/^\+/, ""); if (mant.indexOf(".") < 0) mant += ".0"; return mant + "E" + ex; }
    return s;
  }
  /* IJ-R13-02（バッチ56）: 項のトップが演算・比較・論理・増減・length、
     または括弧つき因子（括弧内が + 連結そのものの場合を除く）の場合は、
     内側に文字列リテラル等を含んでいても「文字列の項」ではない（数値項）。
     従来は simTreeStringy のフォールバックが内側の文字列だけを見て
     文字列項と誤分類し、!"1" や ("1"==1) の数値項が合算されずに文字列
     連結されていた */
  function simNumericTop(t){
    if (!t) return false;
    if (t.__paren) return !(t.t === "bin" && t.op === "+");
    return t.t === "un" || t.t === "bin" || t.t === "logic" || t.t === "pre" || t.t === "post" || t.t === "length";
  }
  /* 文字列文脈で「文字列の項」になるかどうか（getStringTerm が文字列として扱う形か。ユーザー関数も含む） */
  function simTermStringy(t){
    if (!t) return false;
    /* IJ-R14-05（バッチ57）: 括弧つきの因子は、括弧内が + 連結そのものの
       場合を除き、文字列の項ではない（公式 getStringTerm の '(' は
       default 分岐で getStringExpression の数値ランに入る）。括弧内の
       ノード種別（str／call 等）だけを見て連結扱いにすると、("2")+1 が
       "21" になる */
    if (t.__paren && !(t.t === "bin" && t.op === "+")) return false;
    if (t.t === "str" || t.t === "mcall") return true;
    if (t.t === "var"){ try { return typeof readVar(t) === "string"; } catch (err) { return false; } }
    if (t.t === "call") return !!SIM_STRFNS[t.name] || Object.prototype.hasOwnProperty.call(S.funcs, t.name);
    if (t.t === "path") return t.parts.join(".") === "File.separator";
    if (t.t === "index"){ if (!simProbeSafe(t)) return false; try { return typeof evExpr(t, 0) === "string"; } catch (err) { return false; } }
    if (simNumericTop(t)) return false; /* IJ-R13-02 */
    return simTreeStringy(t);
  }
  /* 数値ラン（getStringExpression）を止める形か。文字列リテラル・文字列関数・文字列変数の手前でランは止まる。
     ユーザー関数はランを止めない（数値として取り込まれる） */
  function simStringForm(t){
    if (!t) return false;
    /* IJ-R14-05（バッチ57）: simTermStringy と同じく、括弧つき因子
       （括弧内が + 連結そのものの場合は除く）は数値ランを止めない */
    if (t.__paren && !(t.t === "bin" && t.op === "+")) return false;
    if (t.t === "str" || t.t === "mcall") return true;
    if (t.t === "var"){ try { return typeof readVar(t) === "string"; } catch (err) { return false; } }
    if (t.t === "call") return !!SIM_STRFNS[t.name];
    if (t.t === "path") return t.parts.join(".") === "File.separator";
    if (t.t === "index"){ if (!simProbeSafe(t)) return false; try { return typeof evExpr(t, 0) === "string"; } catch (err) { return false; } }
    if (simNumericTop(t)) return false; /* IJ-R13-02 */
    return simTreeStringy(t);
  }
  /* 文字列文脈の + 連結（getString / getStringTerm / getStringExpression 相当）：
     文字列の項の位置では文字列として取り、間の数値の項はランとして合計してから文字列化する */
  function evConcat(e){
    /* IJ-R14-01（バッチ57）: 括弧で囲んだ連結の先頭がユーザー関数の
       場合、公式は getStringTerm の '('→getStringExpression 経路で
       数値因子として評価するため、連結として処理しない */
    if (e.__paren){
      var lmC = e; while (lmC.t === "bin" && lmC.op === "+") lmC = lmC.l;
      if (lmC.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, lmC.name)){
        var nvC = evExpr(simStripParen(e), 0);
        if (simIsUnk(nvC)) return SIM_UNK;
        return typeof nvC === "string" ? nvC : simFmtNum(nvC);
      }
    }
    var terms = [], node = e;
    while (node.t === "bin" && node.op === "+"){ terms.unshift(node.r); node = node.l; }
    terms.unshift(node);
    var out = "", i = 0;
    while (i < terms.length){
      var t = terms[i];
      if (simTermStringy(t)){
        var sv = evExpr(t, 1);
        if (simIsUnk(sv)) return SIM_UNK;
        var termText = (t.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, t.name) && typeof sv === "number") ? simJavaDoubleStr(sv) : simFmt(sv);
        /* P-N1: 文字列文脈の連結も、項を足す前に累積長を検査する */
        if (out.length + termText.length > SIM_VALUE_LIMIT) return SIM_UNK;
        out += termText;
        i++;
      } else {
        var run = null;
        while (i < terms.length && !simStringForm(terms[i])){
          var nv = evExpr(terms[i], 0);
          if (simIsUnk(nv)) return SIM_UNK;
          if (typeof nv === "string") nv = simParseDouble(nv);
          if (typeof nv !== "number") return SIM_UNK;
          run = run === null ? nv : run + nv;
          i++;
        }
        out += simFmtNum(run);
      }
    }
    return out;
  }
  /* IJ-R13-03／UC-IJ-R13-01（バッチ56）: 数値因子の位置で、文字列を返す
     組み込み関数・文字列メソッドの戻り値が数値化できない文字列なら、
     公式 getFactor() の STRING_FUNCTION 分岐どおり "Numeric value
     expected" で止める（戻り値が "NaN" そのものの場合と、数値文字列の
     場合は後段の変換に委ねる）。ユーザー定義関数の文字列戻り値は、
     公式の USER_FUNCTION 分岐どおり内容によらず "Numeric return value
     expected" で止める。文字列リテラル・変数は対象外（NaN のまま進む
     のが公式の仕様） */
  var SIM_NUMERIC_ARG_FNS = { pow: 1, abs: 1, floor: 1, round: 1, sqrt: 1, exp: 1, log: 1, sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, atan2: 1, minOf: 1, maxOf: 1, "Math.abs": 1, "Math.sqrt": 1, "Math.pow": 1, "Math.exp": 1, "Math.log": 1, "Math.log10": 1, "Math.floor": 1, "Math.ceil": 1, "Math.round": 1, "Math.sin": 1, "Math.cos": 1, "Math.tan": 1, "Math.asin": 1, "Math.acos": 1, "Math.atan": 1, "Math.atan2": 1, "Math.min": 1, "Math.max": 1, "Math.sqr": 1,
    /* IJ-R14-06（バッチ57）: 公式 Functions.java で全引数が getArg()／
       getFirstArg()＋getLastArg() の数値読みになる関数が許可リストから
       漏れていた。d2s は IJ.d2s(getFirstArg(), (int)getLastArg())、
       toHex／toBinary は (int)getArg() */
    d2s: 1, toHex: 1, toBinary: 1,
    /* IJ-R14-06（バッチ57）: 公式関数表（functions.html）と全数照合し、
       全引数が座標・寸法等の数値位置であるものも漏れていたため追加
       （getPixel／setPixel／描画・選択系／setSlice 等。文字列引数を
       取りうる setColor／setThreshold 等は対象外のまま） */
    getPixel: 1, setPixel: 1, drawLine: 1, drawRect: 1, drawOval: 1, fillRect: 1, fillOval: 1, makeRectangle: 1, makeOval: 1, makeLine: 1, lineTo: 1, moveTo: 1, setSlice: 1, setZCoordinate: 1, setLineWidth: 1,
    /* IJ-R15-02（バッチ58）: 第2次リスト。公式 Functions.java で全引数が
       getArg()／getFirstArg()／getNextArg() の数値読みになるものが
       R14-06 の照合から漏れていた（wait／makePoint／makePolygon／
       makeEllipse／色設定）。Stack 系はドット付き名が許可リストの
       素名キーと一致せず検査対象外になっていたため、ドット付き名で
       追加する（公式でも Stack 系は同じ数値読み） */
    wait: 1, makePoint: 1, makePolygon: 1, makeEllipse: 1, setForegroundColor: 1, setBackgroundColor: 1,
    "Stack.setPosition": 1, "Stack.setSlice": 1, "Stack.setChannel": 1, "Stack.setFrame": 1,
    /* IJ-R16-01／02（バッチ59）: 第3次リスト。公式 Functions.java で
       全引数が getArg()／getFirstArg()／getNextArg()／getLastArg()／
       getExpression() の数値読みになるものが、基礎・高度の両経路で
       許可リストから漏れていた（fromCharCode は全引数 getExpression、
       changeValues は getImage() より前に引数を読む、Math.erf 等は
       doMath の getArg、Stack.setDimensions は setDimensions の
       getFirstArg／getNextArg／getLastArg、Roi.move は
       setSelectionLocation 委譲、IJ.deleteRows は IJ ディスパッチャの
       (int)getFirstArg()／(int)getLastArg()、Table 系は doTable の
       deleteRows／setSelection／setLocAndSize）。高度ハンドラ側の
       numArg／intA が NaN／0 に丸めて素通りしていたため、検査は
       呼び出し共通入口（evCall）のこの表に集約するのが根治になる。
       UC-IJ-R16-02 の状態充足再走査で確定した面も含む:
       Stack.swap（従来は範囲エラーの虚偽原因で停止していた。公式は
       swapStackImages の因子読みが範囲検査より先）、
       Overlay.setPosition（overlaySetPosition は overlay の有無より
       前に引数を読む）、Overlay.activateSelection／Fit.p／Fit.f
       （状態を満たすと無言で誤値・無言通過していた） */
    fromCharCode: 1, showProgress: 1, changeValues: 1, getResultLabel: 1,
    "Math.constrain": 1, "Math.map": 1, "Math.erf": 1, "Math.toRadians": 1, "Math.toDegrees": 1,
    "Color.wavelengthToColor": 1,
    setLocation: 1, setSelectionLocation: 1, selectionContains: 1,
    "Stack.setDimensions": 1, "Stack.setFrameRate": 1, "Stack.swap": 1,
    "Roi.move": 1, "Roi.translate": 1, "Roi.setPosition": 1, "Roi.setStrokeWidth": 1, "Roi.setFontSize": 1, "Roi.setMinStrokeWidth": 1,
    "RoiManager.select": 1,
    "Overlay.drawLine": 1, "Overlay.setStrokeWidth": 1, "Overlay.setPosition": 1, "Overlay.activateSelection": 1,
    "Overlay.indexAt": 1, "Overlay.moveTo": 1, "Overlay.lineTo": 1, "Overlay.drawRect": 1, "Overlay.drawEllipse": 1,
    "Plot.setLimits": 1, "Plot.setFrameSize": 1, "Plot.setLineWidth": 1, "Plot.drawLine": 1,
    "Table.deleteRows": 1, "Table.setSelection": 1,
    "IJ.deleteRows": 1, "Array.getSequence": 1,
    "Dialog.setLocation": 1, "Dialog.setInsets": 1,
    makeRotatedRectangle: 1, setRGBWeights: 1, "Fit.p": 1, "Fit.f": 1,
    /* IJ-R17-02（バッチ60）: 第4次リスト（無停止群）。公式 Functions.java
       で全引数が getArg()／getFirstArg()／getNextArg()／getLastArg()／
       getBooleanArg() の数値・真偽読みになるものが第3次リストまでの
       許可リストから漏れていた（Stack.setFrameInterval は
       cal.frameInterval = getArg()、Roi.setGroup／setDefaultGroup は
       (int)getArg()、Roi.contains は (int)Math.round(getFirstArg())／
       getLastArg()、RoiManager 系は rm の各メソッドの (int) 読み、
       Plot.setLogScaleX／Y・Overlay の真偽系は getBooleanArg()、
       Color.setForegroundValue／setBackgroundValue は Toolbar の
       getArg()、Color.toString は (int) 読み×3、calibrate は
       getCValue(getArg())、autoUpdate は getBooleanArg()）。
       IJ-R17-03（虚偽原因停止群）の Stack.toggleChannel もここに含む
       （公式は toggleChannel の (int)getArg() の因子読みが範囲検査
       より先であり、NaN→0 化した値で範囲エラーが先に発火していた） */
    "Stack.setFrameInterval": 1, "Stack.toggleChannel": 1,
    "Roi.setGroup": 1, "Roi.setDefaultGroup": 1, "Roi.setUnscalableStrokeWidth": 1, "Roi.contains": 1,
    "RoiManager.setGroup": 1, "RoiManager.selectGroup": 1, "RoiManager.selectPosition": 1, "RoiManager.getName": 1, "RoiManager.delete": 1,
    "RoiManager.scale": 1, "RoiManager.rotate": 1, "RoiManager.translate": 1, "RoiManager.setPosition": 1,
    "Plot.drawNormalizedLine": 1,
    calibrate: 1, "Color.setForegroundValue": 1, "Color.setBackgroundValue": 1, "Color.toString": 1,
    /* IJ-R27-01／03（バッチ70）: 第8次リスト。公式 Functions.java の
       読み取り経路を主ディスパッチ case・共通実装の別名形まで機械
       抽出して照合した結果の漏れ。isNaN は主ディスパッチ
       case IS_NAN で Double.isNaN(getArg())、isActive は
       isActive() の (int)getArg() と、どちらも doX メソッドを
       持たない case 直処理形だったため第1〜7次列挙（doX 中心）
       から漏れた。Overlay.update／removeSelection は
       (int)getArg()、moveSelection は getFirstArg／getNextArg／
       getLastArg、activateSelectionAndWait は共通実装
       activateSelection の (int)getArg()（被覆済みの
       activateSelection の別名形）。いずれも全引数が数値因子読み */
    isNaN: 1, isActive: 1,
    "Overlay.update": 1, "Overlay.removeSelection": 1, "Overlay.moveSelection": 1, "Overlay.activateSelectionAndWait": 1 };
  /* IJ-R14-06（バッチ57）: 引数の一部だけが数値位置の関数。公式
     Functions.java の読み取り経路で照合した（substring は第1引数が
     getStringFunctionArg の文字列読みで、添字は getExpression()／
     getLastArg()。String.pad／IJ.pad は pad() 共通実装で第1引数が
     文字列・数値の両用、桁数は (int)getLastArg()。getResult 等は
     第1引数が列名の文字列で、行位置だけが数値） */
  var SIM_NUMERIC_ARG_POS = { substring: [1, 2], "String.pad": [1], "IJ.pad": [1], floodFill: [0, 1], drawString: [1, 2], getResult: [1], getResultString: [1], setResult: [1],
    /* IJ-R15-02（バッチ58）: 一部だけが数値位置の第2次リスト。公式
       Functions.java の読み取り経路で照合した（indexOf は第3引数の
       開始位置が (int)getLastArg()、toString は doToString() が第1引数
       を getExpression()・桁数を (int)getLastArg()、setFont はサイズが
       (int)getNextArg()、setMinAndMax／setThreshold は getFirstArg()／
       getNextArg()、setVoxelSize は第4引数の単位だけ文字列で他は数値、
       getNumber は既定値が getLastArg()） */
    indexOf: [2], toString: [0, 1], setFont: [1], setMinAndMax: [0, 1, 2], setThreshold: [0, 1], setVoxelSize: [0, 1, 2], getNumber: [1],
    /* IJ-R16-01／02（バッチ59）: 一部だけが数値位置の第3次リスト。
       公式 Functions.java の読み取り経路で照合した（charCodeAt は
       getFirstString＋(int)getLastArg、newImage はタイトル・型の後に
       幅・高さ・depth・z・t を (int)getNextArg／getLastArg、
       Dialog.addNumber は既定値・小数桁・桁数が getNextArg、
       addSlider は min／max／既定値／step が getNextArg／
       getExpression、makeArrow は座標4つが数値で第5引数の options
       だけ文字列、makeText／Plot.addText／Overlay.drawString は
       文字列＋座標、Plot.setFontSize／setAxisLabelSize は
       setPlotFontSize の (float)getFirstArg で第2引数は文字列の
       スタイル指定、Array 系は doArray の各実装の (int)getLastArg／
       getExpression、Table.get／getString／set は getResult／
       getResultString／setResult と共通実装で既存の素名エントリと
       対称、Table.setLocationAndSize は第5引数 title が文字列のため
       位置指定、Roi.getPointPosition は UC-IJ-R16-02 の状態充足
       再走査で確定（公式は PointRoi 検査の後に (int)getArg）） */
    charCodeAt: [1], newImage: [2, 3, 4, 5, 6],
    "Dialog.addNumber": [1, 2, 3], "Dialog.addSlider": [1, 2, 3, 4], "Dialog.addMessage": [1], "Dialog.addCheckbox": [1],
    "Array.deleteIndex": [1], "Array.slice": [1, 2], "Array.rotate": [1], "Array.findMaxima": [1, 2], "Array.findMinima": [1, 2], "Array.resample": [1], "Array.trim": [1],
    "Overlay.drawString": [1, 2, 3], "Overlay.setLabelFontSize": [0],
    "Plot.addText": [1, 2], "Plot.setFontSize": [0], "Plot.setAxisLabelSize": [0],
    "Table.get": [1], "Table.set": [1], "Table.getString": [1], "Table.setLocationAndSize": [0, 1, 2, 3],
    "Roi.getPointPosition": [0],
    makeArrow: [0, 1, 2, 3], makeText: [1, 2],
    /* IJ-R17-02（バッチ60）: 一部だけが数値位置の第4次リスト。公式
       Functions.java の読み取り経路で照合した（parseInt の基数は
       (int)interp.getExpression()、Fit.getEquation は (int)getFirstArg()
       で後続は変数 REF、Plot.setStyle は (int)getFirstArg() で第2引数
       は文字列のスタイル指定、Dialog.addString の任意第3引数 columns
       は (int)getNextArg()、addCheckboxGroup の行・列は
       (int)getFirstArg()／getNextArg()、addRadioButtonGroup の行・列は
       引数位置 2・3 の (int)getNextArg()）。
       IJ-R17-03（虚偽原因停止群）の Property.setSliceLabel 第2引数も
       ここに含む（公式は (int)getLastArg() の因子読みがスライス範囲
       検査より先） */
    parseInt: [1], "Fit.getEquation": [0], "Plot.setStyle": [0],
    "Dialog.addString": [2], "Dialog.addCheckboxGroup": [0, 1], "Dialog.addRadioButtonGroup": [2, 3],
    "Property.setSliceLabel": [1],
    /* IJ-R18-01（バッチ61）: 第5次リスト。Array.fill の値引数は公式
       Functions.java の fillArray() が getLastArg() で読む数値の因子
       読みであり、Array.deleteValue のような isStringArg 分岐は無い。
       従来は3表のいずれにも無く、文字列戻り値が未検査のまま NaN 化
       して配列へ格納されていた */
    "Array.fill": [1],
    /* IJ-R20-01（バッチ63）: 第7次リスト。Table.showRowNumbers／
       Table.showRowIndexes／Table.saveColumnHeader の第1引数は公式
       Functions.java では真偽値を (int)getFirstArg()!=0 で読む数値
       因子読みである（showRowNumbers 実装 L7565、ディスパッチ
       L7300-7303 が両名をここへ送る。saveColumnHeaders L7576、
       ディスパッチ L7304-7305）。getBooleanArg() ではないため分類先
       は真偽表ではなくこの数値位置表。従来は全表のいずれにも無く
       完全無検査で、高度ハンドラ側が文字列関数形を truthy として
       無言で取り込んでいた。真偽関連の読み取り経路を全パターンで
       列挙し直した結果（getBooleanArg 12箇所＋getBooleanExpression
       直接使用2箇所＋真偽的数値読み5箇所＝19表面）、分類不一致の
       残存はこの3表面のみであることをバッチ63で再確認した */
    "Table.showRowNumbers": [0], "Table.showRowIndexes": [0], "Table.saveColumnHeader": [0],
    /* IJ-R27-03／05（バッチ70）: 一部だけが数値位置の第8次リスト。
       Overlay.getBounds は getOverlayElementBounds の
       (int)getFirstArg() で、第2引数以降は getNextVariable の
       参照引数（出力先）のため位置0のみ。Array.getVertexAngles は
       getVertexAngles() の arm＝(int)interp.getExpression()
       （第3引数）で、第1・第2引数は配列読みのため位置2のみ */
    "Overlay.getBounds": [0], "Array.getVertexAngles": [2],
    /* IJ-R27-04／06（バッチ70）: 第8次リスト。公式 Functions.java の
       読み取り経路で照合した（Plot.addHistogram は getArray の後に
       binWidth／binCenter を interp.getExpression() で読む L2319〜、
       Plot.replace は replacePlot の (int)getFirstArg() L2721〜、
       getHistogram は nBins の後に histMin＝getNextArg()／
       histMax＝getLastArg() を読み、ビット深度エラーはその後
       L1924〜。いずれも参照引数主体の関数の末尾スカラー位置が
       第1〜7次列挙から漏れていた。getHistogram の values／counts は
       参照引数、nBins はハンドラ側検査で被覆済みのため対象外） */
    "Plot.addHistogram": [1, 2], "Plot.replace": [0], getHistogram: [3, 4],
    /* IJ-R27-04 横断（バッチ70）: 同型残存。Plot.drawShapes は公式
       drawShapes（L2501〜）が座標位置（rectangles で第1〜4引数、
       boxes で第1〜6引数）を isArrayArg() で判定し、配列でなければ
       getNextArg() のスカラー因子読みにする二形であり、スカラー形が
       全表未登録で無言通過していた。配列を渡した場合は値が配列のため
       検査は素通りし、公式どおりになる */
    "Plot.drawShapes": [1, 2, 3, 4, 5, 6],
    /* IJ-V-01〜V-04（バッチ70 ij-c）: 第9次リスト。公式 Functions.java の
       読み取り経路で照合した（makeSelection の任意第4引数 n は
       (int)getLastArg() の純因子読みで isStringArg 分岐なし、
       setMinAndMax の任意第3引数 channels は (int)getLastArg()
       ― 上の第2次エントリを [0,1,2] へ拡張 ―、Color.setForeground／
       setBackground の共通実装 setForegroundOrBackground は
       isStringArg でなければ位置1＝getNextArg()／位置2＝getLastArg()
       の因子読み（位置0は二形のため USER_POS 側へ登録し、ここには
       載せない非対称に注意）、Property.getSliceLabel の括弧付き任意
       形は (int)getArg()。Plot.drawShapes のスカラー代替形
       （位置1〜4、boxes では1〜6）は ij-b レーンが位置1〜6として
       登録済みのため、本レーンでは重複登録しない） */
    makeSelection: [3],
    "Color.setForeground": [1, 2], "Color.setBackground": [1, 2],
    "Property.getSliceLabel": [0],
    /* IJ-R28-01（バッチ71）: File.openAsRawString の任意第2引数 maxBytes は
       公式 Functions.java openAsRawString()（L4551〜）が
       path＝getFirstString() の後、カンマがあれば
       max＝(long)getNextArg()（＝getExpression の因子読み）で読む純因子
       位置。宣言 syntax は1引数形のみだが高度ハンドラは arity(1,2) で
       2引数形を実装済みであり、従来は5表のいずれにも無く無言受理されて
       いた。バッチ70 ij-verify の「文字列読み」裁定は第1引数だけを見た
       誤裁定であり、公式本体の直接読解で覆した（conv-r28 IJ §1／§3） */
    "File.openAsRawString": [1] };
  /* IJ-R17-02（バッチ60）: 文字列／数値の二形を持ち、公式が
     isStringArg() のトークン種別で形を選ぶ関数。文字列関数の戻り値は
     公式も文字列形へ進むため免除が正しく、ユーザー関数の戻り値だけが
     USER_FUNCTION 分岐で因子停止する。simUserFactorCheck（ユーザー
     関数の文字列戻り値だけを止める）で該当位置を検査する。
     setColor／Color.set は文字列形（色名）でなければ数値読み、
     setBatchMode は文字列でなければ getBooleanExpression、
     makeSelection は文字列でなければ (int)getExpression、
     Array.deleteValue は isStringArg() でなければ getExpression、
     newArray の要素は isStringArg() でなければ getExpression で読む。
     UC-IJ-R17-01 の裁定（バッチ60）: Fit.doFit／Fit.doWeightedFit／
     setTool の第1引数も同じ二形であり、UC-IJ-R16-01 の決着（形選択は
     トークン種別どおり）と同型に、ユーザー関数形は因子停止が正しい
     （従来は戻り値を文字列として解釈し「式が分かりません」「ツール
     名が認識できません」という真因でない原因で止めていた） */
  var SIM_USER_NUMERIC_ARG_FNS = { setColor: 1, "Color.set": 1, setBatchMode: 1, newArray: 1,
    /* バッチ70 機械抽出の同型（Array 系）: Array.concat は公式
       concatArray() が要素ごとに isArrayArg／isStringArg を判定し、
       それ以外を interp.getExpression() で読む newArray と同型の
       形であり、ユーザー関数の文字列戻り値だけが因子停止する。
       従来は二形表のいずれにも無く無言で文字列要素化していた */
    "Array.concat": 1 };
  var SIM_USER_NUMERIC_ARG_POS = { selectImage: [0], makeSelection: [0], "Array.deleteValue": [1],
    "Fit.doFit": [0], "Fit.doWeightedFit": [0], setTool: [0],
    /* IJ-R27-02（バッチ70）: 二形関数の第8次リスト。isOpen は公式
       isOpen() が isStringArg() で文字列形（タイトル）を選び、
       それ以外は (int)interp.getExpression() の数値因子読みに
       なる。ユーザー関数トークンは文字列引数ではないため因子
       読みへ進み停止するのが公式の仕様（文字列関数の戻り値は
       文字列形へ進むため従来どおり免除） */
    isOpen: [0],
    /* IJ-R27-07（バッチ70）: Plot.useTemplate は公式 fromPlot（L2609〜）
       が isStringArg() でタイトル文字列形を選び、それ以外は
       (int)interp.getExpression() の画像ID読みになる二形関数。
       ユーザー関数の戻り値は文字列引数トークンではないため因子読みへ
       進み因子停止するのが公式（isOpen と同機構） */
    "Plot.useTemplate": [0],
    /* IJ-V-03（バッチ70 ij-c）: Color.setForeground／setBackground の
       位置0は共通実装 setForegroundOrBackground の isStringArg 分岐に
       よる二形（文字列形でなければ (int)interp.getExpression()）。
       素名 setForegroundColor／setBackgroundColor とは別名形であり、
       位置1・2は純因子読みとして NUMERIC_ARG_POS 側へ登録する */
    "Color.setForeground": [0], "Color.setBackground": [0] };
  /* IJ-R18-01（バッチ61）: 真偽因子位置（公式が getBooleanExpression()
     ＋checkBoolean() で読む位置）。setOption の第2引数は公式
     Functions.java の setOption() がこの読みであり、数値因子読み
     （simFactorCheck）とは変換規則が違う（文字列経路では "true"→1／
     "false"→0 が通り、"2" は checkBoolean で止まる）ため、専用の表と
     検査（simBoolFactorCheck）で扱う */
  var SIM_BOOL_ARG_POS = { setOption: [1],
    /* IJ-R19-02（バッチ62）: 第6次リスト（誤分類群）。公式 Functions.java
       で getBooleanArg()（＝getBooleanExpression()＋checkBoolean()）で
       読む位置が、バッチ60（IJ-R17-02）で数値因子読みの
       SIM_NUMERIC_ARG_FNS へ登録されていたため、正当な "true"／"false"
       が虚偽停止し "2"／"0.5" が checkBoolean なしに通っていた。
       真偽表へ移す（いずれも真偽引数は第1引数のみ） */
    autoUpdate: [0], "Plot.setLogScaleX": [0], "Plot.setLogScaleY": [0],
    "Overlay.drawLabels": [0], "Overlay.useNamesAsLabels": [0], "Overlay.selectable": [0],
    "Roi.setAntiAlias": [0], "RoiManager.useNamesAsLabels": [0],
    /* IJ-R19-01（バッチ62）: 第6次リスト（無検査群）。公式では同じく
       getBooleanArg() で読むのに4表＋真偽表のいずれにも無く、文字列
       戻り値が完全に無検査で素通りしていた（"abc" が NaN→false 化して
       無言で誤分岐する）。真偽表へ新規登録する */
    "Plot.freeze": [0], "Plot.enableLive": [0],
    "RoiManager.restoreCentered": [0], "RoiManager.associateROIsWithSlices": [0] };
  /* 括弧の印を剥がした実ノード（由来検査は括弧の有無に依らない） */
  function simStripParen(node){
    var n = node;
    while (n && n.__paren){
      var c = Object.assign({}, n); delete c.__paren; n = c;
      break; /* __paren は最外の1層だけに付く */
    }
    return n;
  }
  /* IJ-R14-01（バッチ57）: ユーザー定義関数の文字列戻り値だけの検査。
     条件位置・&&／|| の被演算子・三項条件など、公式が
     getBooleanExpression の文字列経路（s1）を通る位置では、文字列
     関数の戻り値は "true"／"false"／parseDouble 変換で進むのが公式の
     仕様であり、ユーザー関数の戻り値だけが getExpression()→
     getFactor() の USER_FUNCTION 分岐で内容によらず止まる */
  function simUserFactorCheck(node, v, line){
    if (!node || typeof v !== "string") return;
    var n = simStripParen(node);
    if (n.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, n.name))
      throw simErr(line, "ユーザー関数 " + n.name + " の文字列の戻り値を数値として使っています（値：" + v + "）", "実 ImageJ では、ユーザー関数の戻り値が文字列だと \"Numeric return value expected\" エラーで止まります。文字列として使いたい場合は、代入するか文字列の連結で使ってください。");
  }
  function simFactorCheck(node, v, line){
    if (!node || typeof v !== "string") return;
    node = simStripParen(node);
    if (node.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, node.name))
      throw simErr(line, "ユーザー関数 " + node.name + " の文字列の戻り値を数値として使っています（値：" + v + "）", "実 ImageJ では、ユーザー関数の戻り値が文字列だと \"Numeric return value expected\" エラーで止まります。文字列として使いたい場合は、代入するか文字列の連結で使ってください。");
    var isStrFn = (node.t === "call" && !!SIM_STRFNS[node.name]) || (node.t === "mcall" && !!SIM_STR_METHODS[node.method]);
    if (!isStrFn) return;
    if (v === "NaN") return;
    var pd = simParseDouble(v);
    if (pd === pd) return; /* 数値文字列は後段の変換に委ねる */
    throw simErr(line, "数値が必要な場所で、数値でない文字列が返されました（値：" + v + "）", "実 ImageJ では \"Numeric value expected\" エラーで止まります。数値として使いたい場合は、数値に変換できる文字列が返るようにしてください。");
  }
  /* IJ-R18-01（バッチ61）: 真偽因子位置の検査（SIM_BOOL_ARG_POS）。
     ユーザー関数の文字列戻り値は公式 getFactor() の USER_FUNCTION
     分岐で内容によらず止まる（simUserFactorCheck に委ねる）。文字列
     関数の戻り値は公式 getBooleanExpression の文字列経路どおり
     "true"→1／"false"→0／それ以外は parseDouble で変換し、変換後に
     0／1 でなければ checkBoolean で止める（"abc" は NaN になるため
     停止、"2" も 0／1 でないため停止、"1"／"true" は通る）。文字列
     リテラル・変数は因子位置の従来規則どおり対象外 */
  function simBoolFactorCheck(node, v, line){
    if (!node || typeof v !== "string") return;
    simUserFactorCheck(node, v, line);
    var n = simStripParen(node);
    var isStrFn = (n.t === "call" && !!SIM_STRFNS[n.name]) || (n.t === "mcall" && !!SIM_STR_METHODS[n.method]);
    if (!isStrFn) return;
    var cv = v === "true" ? 1 : v === "false" ? 0 : simParseDouble(v);
    if (cv !== 0 && cv !== 1)
      throw simErr(line, "真偽値が必要な場所で、0 か 1 でない文字列が返されました（値：" + v + "）", "実 ImageJ では \"Boolean expected\" エラーで止まります。0／1（または \"true\"／\"false\"）になる文字列を返してください。");
  }
  /* IJ-R14-02（バッチ57）: 比較演算で公式 getBooleanExpression が
     文字列比較（s1 経路）を取るかどうか。左辺の先頭トークンが
     STRING_CONSTANT／STRING_FUNCTION／文字列変数等のときだけ文字列
     比較になり、USER_FUNCTION と括弧因子は数値評価（getExpression）
     になる。値が文字列で、由来がユーザー関数でも括弧でもなければ
     文字列経路とみなす */
  function simCmpStrLeft(node, acc){
    if (typeof acc !== "string") return false;
    if (!node || node.__paren) return false;
    if (node.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, node.name)) return false;
    return true;
  }
  function evExpr(e, mode){
    /* IJ-R13-01（バッチ56）: 括弧つきの式は、文字列文脈（mode 1）と
       文字列の三項代入（mode 2）を除き、公式 getFactor() の '(' 分岐
       どおり getBooleanExpression の変換を受ける（"true"→1、"false"→0、
       それ以外は parseDouble）。連結そのもの（bin／logic／tern の形）は
       対象外とし、従来の評価を保つ */
    if (e && e.__paren && mode !== 1 && mode !== 2){
      var inner = Object.assign({}, e); delete inner.__paren;
      /* IJ-R14-04（バッチ57）: 括弧内が + 連結で先頭が文字列式のとき、
         公式 '(' 分岐の getBooleanExpression は s1 = getString() で
         連結結果まで文字列として読み切ってから変換する。数値文脈
         （mode 0）のまま評価すると "true"+"" の各項が先に parseDouble
         されて NaN になり、変換前の文字列が失われる。先頭がユーザー
         関数の場合は公式も数値経路（getExpression）になるため除く */
      var pv;
      if (inner.t === "bin" && inner.op === "+"){
        var lmP = inner; while (lmP.t === "bin" && lmP.op === "+") lmP = lmP.l;
        var lmUser = lmP.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, lmP.name);
        pv = evExpr(inner, (!lmUser && simStartsStringy(inner)) ? 1 : mode);
      } else pv = evExpr(inner, mode);
      /* IJ-R14-01（バッチ57）: 括弧経由でもユーザー関数の文字列戻り値は
         公式 getFactor() の USER_FUNCTION 分岐で止まる。文字列関数は
         括弧内が getBooleanExpression の s1 経路で変換されるため対象外
         （ユーザー関数分だけを検査する） */
      simUserFactorCheck(inner, pv, e.line);
      /* IJ-R14-04（バッチ57）: 括弧内が + 連結そのものの形でも、公式
         '(' 分岐は getString() で連結結果まで読み切ってから同じ変換を
         かける。連結であることは変換の免除理由にならないため、bin 形
         も変換対象に含める（logic／tern は従来どおり対象外） */
      if (typeof pv === "string" && inner.t !== "logic" && inner.t !== "tern")
        return pv === "true" ? 1 : pv === "false" ? 0 : simParseDouble(pv);
      return pv;
    }
    switch (e.t){
      case "num": return e.v;
      case "str": return e.v;
      case "var": return readVar(e);
      case "length": {
        var o = evExpr(e.obj);
        if (simIsUnk(o)) return SIM_UNK;
        if (Array.isArray(o) || typeof o === "string") return o.length;
        throw simErr(e.line, ".length は配列か文字列にだけ使えます", "");
      }
      case "index": {
        var ob = evExpr(e.obj), ix = evExpr(e.ix, 0);
        /* IJ-R14-01／IJ-R14-03（バッチ57）: 添字は公式 getIndex()→
           getExpression()→getFactor() で評価されるため、関数の文字列
           戻り値も因子位置と同じ検査を受ける（リテラル・変数は対象外で
           NaN→0 の公式仕様を維持） */
        simFactorCheck(e.ix, ix, e.line);
        if (simIsUnk(ob) || simIsUnk(ix)) return SIM_UNK;
        ix = simInt(num(ix, e.line)); /* 添字は (int) 切捨て変換される。小数の添字で undefined を読んだり負方向へずれたりしない */
        if (Array.isArray(ob)){
          if (ix < 0 || ix >= ob.length) throw simErr(e.line, "配列の範囲外（" + ix + "）を読もうとしています", "配列の要素数は " + ob.length + " で、番号は 0〜" + (ob.length - 1) + " です。ImageJ ではここでエラーになり止まります。");
          return ob[ix];
        }
        /* D-R7-2（収束判定ラウンド第6試行）: 配列でない確定値（文字列・数値・
           真偽値）への添字読みは、実 ImageJ では Interpreter.getArrayElement が
           "Array expected" エラーで止める。従来は未確定値として素通りさせて
           いたため、エラーになるべきコードが「実行時に決まる値」で表示されて
           いた。要素代入側（配列でないものに要素代入はできません）と揃え、
           確定した非配列だけをエラーにする（未確定値は従来どおり素通り）。 */
        if (typeof ob === "string" || typeof ob === "number" || typeof ob === "boolean")
          throw simErr(e.line, "配列でないものを添字で読むことはできません", "添字 [ ] で要素を読めるのは配列だけです。ImageJ ではここで \"Array expected\" エラーになり止まります。文字列の1文字を取りたい場合は substring や charAt を使います。");
        return SIM_UNK;
      }
      case "un": {
        var u = evExpr(e.e, 0);
        if (e.op === "!"){
          // XPATH-R10-11 是正（バッチ53）：素の SIM_UNK を返すと記号木が
          // 失われ、!(a > 10) が (a > 10) と無関係な新しい原子として
          // 精緻化され、自己矛盾パスが列挙されていた。evBinOp と同じく
          // symbolic を保持して返す。
          if (simIsUnk(u)) return { __unk: 1, symbolic: { kind: "unknown", op: "!", a: ijSymbol(u) } };
          /* IJ-R14-01（バッチ57）: 単項 ! の被演算子は公式 getFactor()
             の再帰で評価されるため、関数の文字列戻り値も因子位置と
             同じ検査を受ける（リテラル・変数は IJ-R12-01 の固定どおり
             simParseDouble 変換のみで対象外） */
          simFactorCheck(e.e, u, e.line);
          /* IJ-R12-01（バッチ55）：単項 ! の被演算子は公式 Interpreter.java
             の getFactor() が数値文字列を Tools.parseDouble で数値化してから
             0.0／1.0 判定する。&&／||（getBooleanExpression 経由）と違い
             "true"→1／"false"→0 の特別扱いは無い（!"true" は parseDouble で
             NaN となり実 ImageJ でも "Boolean expected" エラー）。変換は
             simParseDouble のみとし、エラー表示には変換前の値を出す。 */
          var uOrig = u;
          if (typeof u === "string") u = simParseDouble(u);
          if (u === 0 || u === 1) return u === 0 ? 1 : 0;
          throw simErr(e.line, "「!」の相手が 0 か 1 になっていません（値：" + simFmt(uOrig) + "）", "ImageJ では「!」は真偽値にだけ使え、0 か 1 でない値では \"Boolean expected\" エラーになります。");
        }
        if (simIsUnk(u)) return { __unk: 1, symbolic: { kind: "unknown", op: e.op, a: ijSymbol(u) } };
        /* IJ-R13-03（バッチ56）: 単項 -／~ の相手が文字列関数の非数値の
           戻り値なら "Numeric value expected" で止める（! は IJ-R12-01
           の固定どおり対象外） */
        if (e.op === "-" || e.op === "~") simFactorCheck(e.e, u, e.line);
        var un = num(u, e.line); return simIsUnk(un) ? SIM_UNK : (e.op === "-" ? -un : e.op === "~" ? ~un : un);
      }
      case "logic": {
        /* ImageJ の && / || : 短絡評価せず両辺を必ず評価し、両辺とも 0 か 1 でなければエラー */
        var ll = evExpr(e.l, 0), lr = evExpr(e.r, 0);
        // XPATH-R10-11 是正（バッチ53）：! と同じく symbolic を保持する
        // （(a > 10) && (a < 5) のような不可能な組合せを精緻化で落とせる）。
        if (simIsUnk(ll) || simIsUnk(lr)) return { __unk: 1, symbolic: { kind: "unknown", op: e.op, a: ijSymbol(ll), b: ijSymbol(lr) } };
        /* IJ-R14-01（バッチ57）: &&／|| の被演算子も、ユーザー関数の
           文字列戻り値なら公式 getBooleanExpression→getExpression()→
           getFactor() の USER_FUNCTION 分岐で止まる。文字列関数の
           戻り値は s1 経路の変換で進むためユーザー関数分だけ検査する */
        simUserFactorCheck(e.l, ll, e.line);
        simUserFactorCheck(e.r, lr, e.line);
        /* IJ-R11-01: && / || のオペランドも getLogicalExpression2 が両辺を
           getBooleanExpression で取得するため、条件位置（condBool）と同じ
           文字列変換を受ける（"true"→1、"false"→0、それ以外は parseDouble）。
           変換後に 0／1 でなければ checkBoolean で停止する（"2" や "abc" は
           実 ImageJ でもエラーで一致）。エラーメッセージには変換前の値を出す */
        var lo = ll, ro = lr;
        if (typeof ll === "string") ll = ll === "true" ? 1 : ll === "false" ? 0 : simParseDouble(ll);
        if (typeof lr === "string") lr = lr === "true" ? 1 : lr === "false" ? 0 : simParseDouble(lr);
        if (ll !== 0 && ll !== 1) throw simErr(e.line, "「" + e.op + "」の左辺が 0 か 1 になっていません（値：" + simFmt(lo) + "）", "ImageJ では && / || の両辺は真偽値（0 か 1）でなければエラーになります。短絡評価もしないため、右辺は左辺の結果にかかわらず必ず評価されます。");
        if (lr !== 0 && lr !== 1) throw simErr(e.line, "「" + e.op + "」の右辺が 0 か 1 になっていません（値：" + simFmt(ro) + "）", "ImageJ では && / || の両辺は真偽値（0 か 1）でなければエラーになります。短絡評価もしないため、右辺は左辺の結果にかかわらず必ず評価されます。");
        return e.op === "&&" ? (ll & lr) : (ll | lr);
      }
      case "path": {
        if (e.parts.join(".") === "File.separator") return "/";
        return SIM_UNK;
      }
      case "prop": return SIM_UNK;
      case "mcall": return evMethod(e, mode);
      case "pre": case "post": {
        var tgt = e.e;
        /* D-R10-IJ-4: 配列要素の増減は添字を1回だけ評価する
           （Interpreter.getFactor は getArrayElement で要素参照を1回だけ
           取得し、同じ要素を増減する）。従来は読み（evExpr）と書き
           （setTarget）で添字式が2回評価され、a[i++]++ で別の要素が
           書き換わっていた */
        if (tgt.t === "index"){
          var refP = captureIndex(tgt, e.line);
          var curP = readIndexRef(refP, e.line), nnP = num(curP, e.line);
          if (simIsUnk(nnP)) return SIM_UNK;
          var nvP = nnP + (e.op === "++" ? 1 : -1);
          writeIndexRef(refP, nvP, e.line);
          return e.t === "pre" ? nvP : nnP;
        }
        var cur = evExpr(tgt), nn = num(cur, e.line);
        if (simIsUnk(nn)) return SIM_UNK;
        var nv = nn + (e.op === "++" ? 1 : -1);
        setTarget(tgt, nv, e.line);
        return e.t === "pre" ? nv : nn;
      }
      case "bin": {
        if (mode === 1 && e.op === "+") return evConcat(e);
        /* IJ-R13-01（バッチ56）: + 以外の二項演算の被演算子は数値文脈
           （mode 0）で評価する。文字列文脈の mode 1 がそのまま伝播すると、
           括弧つき文字列因子が公式の true／false 変換を受けない */
        return evBin(e, e.op === "+" ? mode : 0);
      }
      case "tern": {
        if (e.a.t === "str" || e.b.t === "str"){
          /* D-R10-IJ-8(d): 文字列の三項演算子は、代入文の右辺に直接書いた
             場合だけ可（doTernaryStringAssignment は '=' のみ・右辺先頭が
             変数で '?' の直後が文字列定数の形だけを TERNARY_STRING とする）。
             print の引数や連結の中など式の位置では、文字列文脈（mode 1）でも
             ternaryOperatorValue が "String operands not supported" で止める。
             代入の直接の右辺では assign 側が mode 2 を渡す */
          if (mode !== 2) throw simErr(e.line, "文字列を返す三項演算子は、代入文の中でのみ使えます", "ImageJ では、文字列の三項演算子は代入文の右辺に直接書いた場合に限り使えます。式の中では \"String operands not supported\" エラーになります。");
          var cs = ternCond(evExpr(e.c, 0));
          if (cs === null) return SIM_UNK;
          return evExpr(cs ? e.a : e.b, 1);
        }
        var cvT = evExpr(e.c, 0);
        /* IJ-R14-01（バッチ57）: 三項条件も条件位置と同じく、ユーザー
           関数の文字列戻り値なら公式の経路で止まる（文字列関数は
           ternCond の変換で進むためユーザー関数分だけ検査する） */
        simUserFactorCheck(e.c, cvT, e.line);
        var c = ternCond(cvT);
        if (c === null) return SIM_UNK;
        /* 三項演算子は選ばれた側だけを評価する。実 ImageJ
           （Interpreter.ternaryOperatorValue）は選ばれなかった側も
           getExpression で読み進めるため、その中の関数呼び出しの
           副作用や未定義変数のエラーが現れるが、このモデルでは
           値の意味論（選ばれた側の値）だけを再現し、選ばれなかった
           側の副作用・エラーは再現しない（CONV-R6-VBAIJ で記録） */
        var selNode = c ? e.a : e.b;
        var sel = evExpr(selNode, 0);
        /* IJ-R14-01（バッチ57）: 数値三項枝は公式 ternaryOperatorValue
           が getExpression() で評価するため、関数の文字列戻り値も
           因子位置と同じ検査を受ける */
        simFactorCheck(selNode, sel, e.line);
        return typeof sel === "string" ? SIM_UNK : sel;
      }
      case "assign": {
        var isComp = e.op !== "=";
        /* UC-IJ-R14-01 裁定・是正（バッチ57）: 複合代入の右辺がユーザー
           関数の単純呼び出しだけの形は、公式では doAssignment() が
           右辺先頭トークン（pc+2）で USER_FUNCTION と判定して
           doUserFunctionAssignment() へ振り分ける。複合代入演算子は
           Tokenizer が PLUS_EQUAL 等の1トークンとして読むため単純
           代入と同じオフセットで判定でき、単純呼び出し形では演算子が
           '=' でないことから "'=' expected" エラーになる（戻り値の型に
           よらない）。右辺が式の形（f()+0 等）は従来どおり数値経路の
           因子検査で止まる。文字列関数（List.get 等）の複合代入は
           doStringAssignment の経路が別途あり、本裁定の対象外として
           従来の扱いを保持する */
        if (isComp && e.target.t === "var" && e.v.t === "call" && !e.v.__paren && Object.prototype.hasOwnProperty.call(S.funcs, e.v.name))
          throw simErr(e.line, "ユーザー関数の呼び出しへの複合代入は使えません", "実 ImageJ では、右辺がユーザー関数の呼び出しだけの複合代入は \"'=' expected\" エラーになります。いったん別の変数へ代入してから計算してください。");
        /* IJ-R15-01（バッチ58）: 配列要素ターゲットの同形。公式
           Interpreter.doArrayElementAssignment() は右辺先頭トークンで
           型を判定し、事前の "'=' expected" エラーは STRING／ARRAY 型
           だけが対象で USER_FUNCTION は含まれない。その後の
           USER_FUNCTION 分岐は、単純呼び出し形なら演算子を見ずに
           戻り値をそのまま要素へ setValue／setString する（バッチ57の
           是正は変数ターゲットのみで、要素側は数値複合演算に化けて
           いた）。式の形（f()+0 等）は従来どおり因子検査で止まる */
        if (isComp && e.target.t === "index" && e.v.t === "call" && !e.v.__paren && Object.prototype.hasOwnProperty.call(S.funcs, e.v.name)){
          var idxRefUF = captureIndex(e.target, e.line);
          var rvUF = evExpr(e.v, 0);
          if (Array.isArray(rvUF))
            throw simErr(e.line, "配列の要素に配列は代入できません", "実 ImageJ では \"Arrays of arrays not supported\" エラーになります。配列の中に配列は入れられません。");
          writeIndexRef(idxRefUF, rvUF, e.line);
          return rvUF;
        }
        /* D-R8-2（収束判定ラウンド第7試行）: 配列要素への複合代入で右辺が文字列式の
           とき、実 ImageJ（Interpreter.doArrayElementAssignment）は配列の拡張より
           前に "'=' expected" エラーにする。D-R7-4 の「要素への複合代入は常に
           数値処理」という読みはデフォルト分岐だけを見たもので、STRING／ARRAY 型の
           右辺は事前に弾かれる（v1.54p／master とも同じ）。スカラー側と同じ
           simStartsStringy の分類で、拡張（curFirst の読み）より前に止める */
        if (isComp && e.target.t === "index" && simStartsStringy(e.v))
          throw simErr(e.line, "配列要素への複合代入に文字列は使えません", "実 ImageJ では、右辺が文字列の複合代入は \"'=' expected\" エラーになります。要素へ文字列を入れる場合は = で代入してください。");
        var curFirst = null;
        /* D-R10-IJ-4: 配列要素への複合代入は添字を1回だけ評価する
           （Interpreter.doArrayElementAssignment は getIndex() で添字を
           1回だけ評価し、同じ要素を読んで書き戻す）。従来は読み・拡張・
           書き戻しで添字式が3回評価され、a[i++] += 5 で別の要素へ
           書き込んでいた。複合代入のときだけ参照を先に確定する
           （通常の = は右辺→添字の評価順が実物どおりのため触らない） */
        var idxRef = (isComp && e.target.t === "index") ? captureIndex(e.target, e.line) : null;
        if (idxRef){
          /* 複合代入でも要素代入と同じく、範囲外なら先に配列が拡張されてから読み取る（doArrayElementAssignment） */
          if (Array.isArray(idxRef.ob) && idxRef.ix >= 0 && idxRef.ix >= idxRef.ob.length){ expandArr(idxRef.ob, idxRef.ix, e.line); curFirst = idxRef.ob[idxRef.ix]; }
          else curFirst = readIndexRef(idxRef, e.line);
        } else if (isComp){
          /* D-R7-5（収束判定ラウンド第6試行）: 未定義変数への複合代入は、
             実 ImageJ では数値側（getAssignmentExpression）が 0.0 で変数を
             作ってから演算する。文字列側（doStringAssignment）は変数が
             無ければ "Undefined identifier" エラー。従来はどちらの場合も
             「まだ値が代入されていません」で止まっていた */
          if (e.target.t === "var" && !simVarDefined(e.target.name)){
            if (simStartsStringy(e.v))
              throw simErr(e.line, "変数 " + e.target.name + " は、まだ値が代入されていません", "ImageJ では「Undefined identifier」というエラーで止まります。文字列を += でつなぐ前に、まず = で代入してください。");
            curFirst = 0;
          } else curFirst = evExpr(e.target); /* 複合代入は右辺の評価より前に左辺の値を読む（getAssignmentExpression） */
        }
        if (isComp && e.target.t === "var" && simStartsStringy(e.v)){
          /* D-R7-4（収束判定ラウンド第6試行）: 実 ImageJ の代入は右辺の型で
             振り分けられる（Interpreter.doAssignment → getExpressionType）。
             右辺が文字列式なら doStringAssignment になり、+= は連結、+= 以外は
             "'=' or '+=' expected" エラー。左辺の型は問わない（数値変数への
             n += "2" も "12" という文字列になる）。従来は複合代入を常に数値
             演算で処理していたため、s += "b" が NaN、s="5" の s += "2" が 7、
             s -= "b" が NaN（実物はエラー）になっていた。配列要素への複合
             代入は doArrayElementAssignment が常に数値で処理するため対象外。
             （第7試行 D-R8-2 で訂正：要素側も型チェックが先行し、文字列／
             配列の右辺はエラーになる。assign 冒頭と rv 確定後で処理する） */
          if (e.op !== "+=")
            throw simErr(e.line, "文字列への複合代入は += だけです", "ImageJ では、右辺が文字列の複合代入は +=（連結）だけで、" + e.op + " は \"'=' or '+=' expected\" エラーになります。");
          var srv = evExpr(e.v, 1);
          if (simIsUnk(curFirst) || simIsUnk(srv)){ setTarget(e.target, SIM_UNK, e.line); return SIM_UNK; }
          var conc = (typeof curFirst === "string" ? curFirst : simFmt(curFirst)) + (typeof srv === "string" ? srv : simFmt(srv));
          setTarget(e.target, conc, e.line);
          return conc;
        }
        /* D-R10-IJ-8(d): 文字列の三項演算子は代入の直接の右辺だけ mode 2 で許す */
        /* IJ-R14-04（バッチ57）: 右辺先頭が括弧の代入は、公式
           getExpressionType() が '(' を見て VALUE（数値代入）に振り
           分けるため、括弧内が + 連結でも文字列文脈にはならない */
        var rvMode = isComp ? 0 : (e.v.__paren ? 0 : (simStartsStringy(e.v) ? 1 : 0));
        if (!isComp && e.v.t === "tern" && (e.v.a.t === "str" || e.v.b.t === "str")) rvMode = 2;
        var rv = evExpr(e.v, rvMode);
        /* D-R10-IJ-2／D-R10-IJ-3(c): getExpressionType で STRING_FUNCTION
           （数値文字列代入）に振り分けられる関数は、代入で
           doNumericStringAssignment が値を数値化する（"NaN" は NaN、
           List.getValue ではそれ以外の非数値は "Numeric value expected"
           で停止）。対象は List.getValue と File.isDirectory
           （getExpressionType の FILE 分岐の列挙分）。従来は文字列のまま
           変数に入り、後続の演算が文字列連結化していた */
        if (!isComp && e.v.t === "call" && (e.v.name === "List.getValue" || e.v.name === "File.isDirectory") && typeof rv === "string"){
          if (rv === "NaN") rv = NaN;
          else {
            var gv = simParseDouble(rv);
            if (gv !== gv && e.v.name === "List.getValue") throw simErr(e.line, "List.getValue の値が数値ではありません（値：" + rv + "）", "ImageJ では List.getValue の代入は値を数値として解釈し、解釈できない場合は \"Numeric value expected\" エラーで止まります。文字列として読みたい場合は List.get を使ってください。");
            rv = gv;
          }
        }
        /* D-R8-2: 右辺が配列の代入の振り分け（実 ImageJ の doAssignment は
           右辺の型で doArrayAssignment 等へ振り分ける）。要素への代入は
           演算子より先に型チェックが効き "Arrays of arrays not supported"
           エラー。スカラーへの複合代入で右辺が配列なら "'=' expected"
           エラー。スカラーへの = の配列代入は通常の配列代入として通す */
        if (Array.isArray(rv) && e.target.t === "index")
          throw simErr(e.line, "配列の要素に配列は代入できません", "実 ImageJ では \"Arrays of arrays not supported\" エラーになります。配列の中に配列は入れられません。");
        if (Array.isArray(rv) && isComp)
          throw simErr(e.line, "配列への複合代入は使えません", "実 ImageJ では、右辺が配列の複合代入は \"'=' expected\" エラーになります。配列の代入は = で行ってください。");
        if (isComp) rv = evBin({ t: "bin", op: e.op.charAt(0), l: { t: "lit", v: curFirst }, r: { t: "lit", v: rv }, line: e.line }, 0);
        if (idxRef) writeIndexRef(idxRef, rv, e.line); else setTarget(e.target, rv, e.line);
        return rv;
      }
      case "call": return evCall(e);
    }
    if (e.t === "lit") return e.v;
    throw simErr(e.line || 0, "この式は解釈できませんでした", "対応していない構文のため、説明を省略します。");
  }
  /* 範囲外の要素代入では配列が自動拡張される（Interpreter.doArrayElementAssignment、expandableArrays の既定は有効）。
     拡張された要素は、数値配列では NaN、文字列配列（先頭要素が文字列）では文字列 "undefined" で埋まる。 */
  function expandArr(ob, ix, line){
    /* P-N1: 範囲外代入による自動拡張も値の大きさの上限の対象にする。
       巨大な添字で配列実体を爆発させず、理由を明示して停止する。 */
    if (ix >= SIM_VALUE_LIMIT)
      throw simErr(line || 0, "配列の要素数が上限（" + SIM_VALUE_LIMIT + "）を超えます", "添字 " + ix + " への代入で配列を拡張すると要素数が上限を超えるため、ここで停止します。");
    var fill = (ob.length > 0 && typeof ob[0] === "string") ? "undefined" : NaN;
    for (var k = ob.length; k <= ix; k++) ob[k] = fill;
  }
  /* D-R10-IJ-4: 添字式を1回だけ評価して対象要素を確定する参照。
     readIndexRef／writeIndexRef は evExpr の index 読み・setTarget の
     index 書きと同一の意味論（範囲検査・自動拡張・未確定値の素通り）を、
     確定済みの (配列, 添字) に対して行う */
  function captureIndex(tgt, line){
    var ob = evExpr(tgt.obj), ixv = evExpr(tgt.ix);
    /* IJ-R14-03（バッチ57）: 代入先・増減先の添字も getIndex() 経由の
       数値位置として同じ検査を受ける */
    simFactorCheck(tgt.ix, ixv, line);
    var ix = simInt(num(ixv, line));
    return { ob: ob, ix: ix };
  }
  function readIndexRef(ref, line){
    var ob = ref.ob, ix = ref.ix;
    if (simIsUnk(ob) || simIsUnk(ix)) return SIM_UNK;
    if (Array.isArray(ob)){
      if (ix < 0 || ix >= ob.length) throw simErr(line, "配列の範囲外（" + ix + "）を読もうとしています", "配列の要素数は " + ob.length + " で、番号は 0〜" + (ob.length - 1) + " です。ImageJ ではここでエラーになり止まります。");
      return ob[ix];
    }
    if (typeof ob === "string" || typeof ob === "number" || typeof ob === "boolean")
      throw simErr(line, "配列でないものを添字で読むことはできません", "添字 [ ] で要素を読めるのは配列だけです。ImageJ ではここで \"Array expected\" エラーになり止まります。文字列の1文字を取りたい場合は substring や charAt を使います。");
    return SIM_UNK;
  }
  function writeIndexRef(ref, v, line){
    if (simIsUnk(v) && !v.__id && !v.symbolic) v = { __unk: 1, __id: 'ij-' + (++imageUnknownId) };
    var ob = ref.ob, ix = ref.ix;
    if (!Array.isArray(ob)) throw simErr(line, "配列でないものに要素代入はできません", "");
    if (ix < 0) throw simErr(line, "配列へ負の番号（" + ix + "）で代入しようとしています", "ImageJ ではここでエラーになり止まります。");
    if (ix >= ob.length) expandArr(ob, ix, line);
    ob[ix] = v;
  }
  function setTarget(tgt, v, line){if(simIsUnk(v)&&!v.__id&&!v.symbolic)v={__unk:1,__id:'ij-'+(++imageUnknownId)};
    if (tgt.t === "var"){ writeVar(tgt.name, v); return; }
    if (tgt.t === "index"){
      var ob = evExpr(tgt.obj), ixRaw = evExpr(tgt.ix);
      /* IJ-R14-03（バッチ57）: 代入先の添字も因子位置と同じ検査を受ける */
      simFactorCheck(tgt.ix, ixRaw, line);
      var ix = simInt(num(ixRaw, line)); /* 代入先の添字も (int) 切捨て変換される。小数の添字へ書いて要素が消えることはない */
      if (!Array.isArray(ob)) throw simErr(line, "配列でないものに要素代入はできません", "");
      if (ix < 0) throw simErr(line, "配列へ負の番号（" + ix + "）で代入しようとしています", "ImageJ ではここでエラーになり止まります。");
      if (ix >= ob.length) expandArr(ob, ix, line);
      ob[ix] = v; return;
    }
    throw simErr(line, "代入先が不正です", "");
  }
  function evBin(e, mode){
    /* 左に深い木（長い演算子の連鎖）を反復で畳み、再帰が溢れないようにする */
    var spine = [], node = e;
    /* IJ-R14-04（バッチ57）: 括弧つきの二項式は1つの因子として評価する
       （spine に取り込むと括弧内の + 連結が外側の演算子と同じ並びで
       数値評価され、公式 '(' 分岐の文字列読み→変換が効かなくなる） */
    while (node.t === "bin" && !node.__paren){ spine.push(node); node = node.l; }
    var acc = evExpr(node, mode);
    for (var si = spine.length - 1; si >= 0; si--){
      var rvBin = evExpr(spine[si].r, mode);
      /* IJ-R13-03（バッチ56）: 二項演算の因子位置の検査。ただし文字列
         連結になる + で相手が文字列のときは連結の文脈なので検査しない。
         IJ-R14-01／IJ-R14-02（バッチ57）: 比較では、公式
         getBooleanExpression が左辺の先頭トークンで文字列比較（s1
         経路）か数値比較かを決める。左辺が文字列経路なら両辺とも
         文字列として読まれ検査しない（文字列関数が左辺で右辺が数値の
         場合も文字列比較になる）。左辺が数値経路（ユーザー関数・
         括弧・数値）なら両辺とも getExpression() 評価で因子位置の
         検査を受ける（f() == "1" も左辺の由来で止まる） */
      var opBin = spine[si].op;
      if (["==", "!=", "<", "<=", ">", ">="].indexOf(opBin) >= 0){
        if (!simCmpStrLeft(node, acc)){
          simFactorCheck(node, acc, spine[si].line);
          simFactorCheck(spine[si].r, rvBin, spine[si].line);
        }
      } else {
        /* IJ-R14-01（バッチ57）: + の連結免除は文脈が数値と確定して
           いない場合（mode 0 以外）だけ。明示的な数値文脈では公式
           getExpression() の因子評価になるため、相手が文字列でも
           関数の文字列戻り値は検査する（(f()+"") の代入等） */
        var cmpCtx = opBin === "+" && mode !== 0;
        if (!(cmpCtx && typeof rvBin === "string")) simFactorCheck(node, acc, spine[si].line);
        if (!(cmpCtx && typeof acc === "string")) simFactorCheck(spine[si].r, rvBin, spine[si].line);
      }
      acc = evBinOp(spine[si], acc, rvBin, mode);
      node = spine[si]; /* 次の左辺はこの bin 自体（因子ではない） */
    }
    return acc;
  }
  function evBinOp(e, l, r, mode){if(simIsUnk(l)||simIsUnk(r))return{__unk:1,symbolic:{kind:'unknown',op:e.op,a:ijSymbol(l),b:ijSymbol(r)}};
    if (e.op === "+"){
      if (mode === 0){
        /* 数値文脈の + ：文字列は数値として解釈され、解釈できなければ NaN（Interpreter の getFactor） */
        if (simIsUnk(l) || simIsUnk(r)) return SIM_UNK;
        var q1 = typeof l === "string" ? simParseDouble(l) : l, q2 = typeof r === "string" ? simParseDouble(r) : r;
        if (typeof q1 !== "number" || typeof q2 !== "number") return SIM_UNK;
        return q1 + q2;
      }
      if (typeof l === "string" || typeof r === "string"){
        if (simIsUnk(l) || simIsUnk(r)) return SIM_UNK;
        /* P-N1: 連結結果が上限を超える場合は実体を作らず未確定値へ倒す */
        var ls = simFmt(l), rs = simFmt(r);
        if (ls.length + rs.length > SIM_VALUE_LIMIT) return SIM_UNK;
        return ls + rs;
      }
      var a1 = num(l, e.line), a2 = num(r, e.line);
      return (simIsUnk(a1) || simIsUnk(a2)) ? SIM_UNK : a1 + a2;
    }
    /* D-R10-IJ-8(b): 比較は Interpreter.getBooleanExpression の振り分けどおり、
       左辺が文字列なら右辺も文字列化して compareToIgnoreCase で比較し、
       左辺が数値なら右辺を数値化して比較する。従来は両辺文字列のときだけ
       文字列比較で、異種型は文字列の数値化（左辺）／文字列化（==）に倒れて
       いたため "10" < 2 や 10 == "10.0" が実物と逆になっていた。
       NaN との比較は Java と同じく == で偽・!= で真になる */
    if (["==", "!=", "<", "<=", ">", ">="].indexOf(e.op) >= 0){
      if (typeof l === "string" && !Array.isArray(r)){
        var rs2 = typeof r === "string" ? r : simFmt(r);
        var cl = l.toLowerCase(), cr = rs2.toLowerCase();
        var cmp = cl < cr ? -1 : cl > cr ? 1 : 0;
        switch (e.op){
          case "==": return cmp === 0 ? 1 : 0;
          case "!=": return cmp !== 0 ? 1 : 0;
          case "<": return cmp < 0 ? 1 : 0;
          case "<=": return cmp <= 0 ? 1 : 0;
          case ">": return cmp > 0 ? 1 : 0;
          case ">=": return cmp >= 0 ? 1 : 0;
        }
      }
      if (typeof l === "string" || typeof r === "string"){
        if (e.op !== "==" && e.op !== "!="){
          /* 左辺が数値で右辺が文字列の順序比較は数値化して下の数値経路へ */
          if (typeof r === "string" && typeof l === "number") r = simParseDouble(r);
          else if (typeof l === "string") l = simParseDouble(l);
        } else {
          var eq = (typeof l === "string" || typeof r === "string") && !(typeof l === "number" && typeof r === "string")
            ? String(l) === String(r)
            : num(l, e.line) === (typeof r === "string" ? simParseDouble(r) : num(r, e.line));
          return (e.op === "==") === eq ? 1 : 0;
        }
      }
    }
    var x = num(l, e.line), y = num(r, e.line);
    if (simIsUnk(x) || simIsUnk(y)) return SIM_UNK;
    switch (e.op){
      case "&": return x & y;
      case "|": return x | y;
      case "^": return x ^ y;
      case "<<": return x << y;
      case ">>": return x >> y;
      case "-": return x - y;
      case "*": return x * y;
      case "/":
        if (y === 0 && !S.divWarned){ S.divWarned = true; rwarn(e.line, "0 で割り算しています", "ImageJ では結果が Infinity（または NaN）になり、そのまま計算が進みます。意図した割り算か確認してください。"); }
        return x / y;
      case "%": return x % y;
      case "==": return x === y ? 1 : 0;
      case "!=": return x !== y ? 1 : 0;
      case "<": return x < y ? 1 : 0;
      case "<=": return x <= y ? 1 : 0;
      case ">": return x > y ? 1 : 0;
      case ">=": return x >= y ? 1 : 0;
    }
    return SIM_UNK;
  }
  /* 文字列メソッド呼び出し（s.contains(...) など。ImageJ では文字列関数の第1引数にレシーバが入る）。
     文字列文脈（mode=1、print の引数や文字列代入）では runStringFunction の形（contains→"true"、charAt→その文字）を返す */
  function evMethod(e, mode){
    var o = evExpr(e.obj);
    if (simIsUnk(o)) return SIM_UNK;
    /* D-R9-4（収束判定ラウンド第8試行）: R30-N23 の前提を原典で覆す。
       実 ImageJ でメソッドのレシーバになれるのは文字列変数・文字列の配列要素
       （と文字列関数の戻り値）だけで、数値変数にメソッドを付けると
       getFactor→runNumericFunction が "Array or string expected" エラーに
       なる（lookupStringVariable は文字列でない変数をメソッド用に文字列化
       しない。文字列化が起きるのは文字列関数の「引数」と連結の項だけ）。
       従来は数値レシーバを文字列化してメソッドを適用し、x.length() 等が
       値を持ってしまっていた（.length プロパティ形は既にエラーだった） */
    if (typeof o === "number")
      throw simErr(e.line, "数値にメソッドは使えません", "実 ImageJ ではメソッドを使えるのは文字列（.length は配列も可）だけで、数値に付けると \"Array or string expected\" エラーになり止まります。");
    var m = e.method;
    var av = e.args.map(function(a){ return evExpr(a); });
    if (typeof o === "string"){
      /* D3 の兄弟表面: 文字列メソッドの引数個数の誤りも、黙って読み飛ばさず止める */
      var M_ARITY = { contains: [1, 1], startsWith: [1, 1], endsWith: [1, 1], charAt: [1, 1], indexOf: [1, 2], lastIndexOf: [1, 1], matches: [1, 1], toUpperCase: [0, 0], toLowerCase: [0, 0], trim: [0, 0], substring: [1, 2], replace: [2, 2], replaceAll: [2, 2] };
      /* D-R8-1: split／toString は関数形のみで、文字列メソッドには無い
         （Interpreter.runStringFunction に両方とも無い）。従来は split を
         配列として返し、toString を恒等で返して過剰受理していた。
         R23-N13 と同じく「真の原因」で止める */
      if (m === "split" || m === "toString")
        throw simErr(e.line, m + " はメソッド形式では使えません", "ImageJ の文字列メソッドに " + m + " はありません。関数 " + m + "(...) の形式で使ってください。");
      if (M_ARITY[m] && (av.length < M_ARITY[m][0] || av.length > M_ARITY[m][1]))
        throw simErr(e.line, "メソッド " + m + " の引数の数が違います", "文字列メソッド s." + m + "(...) の引数は " + (M_ARITY[m][0] === M_ARITY[m][1] ? M_ARITY[m][0] + " 個" : M_ARITY[m][0] + "〜" + M_ARITY[m][1] + " 個") + "ですが、" + av.length + " 個渡しています。");
      switch (m){
        case "length": return o.length;
        case "contains": { var has = o.indexOf(String(av[0])) >= 0; return mode === 1 ? (has ? "true" : "false") : (has ? 1 : 0); }
        case "startsWith": { var sw = o.indexOf(String(av[0])) === 0; return mode === 1 ? (sw ? "true" : "false") : (sw ? 1 : 0); }
        case "endsWith": { var suf = String(av[0]); var ew = suf === "" ? true : o.slice(-suf.length) === suf; return mode === 1 ? (ew ? "true" : "false") : (ew ? 1 : 0); }
        case "charAt": { /* IJ-R14-06（バッチ57）: charAt の位置も公式 getNumericStringFunction→getArg() の数値位置で、メソッド形 substring と同じ検査を受ける */ simFactorCheck(e.args[0], av[0], e.line); var ci = simInt(num(av[0], e.line)); if (simIsUnk(ci)) return SIM_UNK; if (ci < 0 || ci >= o.length) throw simErr(e.line, "charAt の位置（" + ci + "）が文字列の長さ（" + o.length + "）を超えています", "ImageJ ではここでエラーになり止まります。"); return mode === 1 ? o.charAt(ci) : o.charCodeAt(ci); }
        case "indexOf": {
          /* D-R9-2（収束判定ラウンド第8試行）: 実 ImageJ の Functions.indexOf は
             開始位置が明示された場合に checkIndex（0〜長さ−1）を必ず適用し、
             範囲外は "Index (n) is outside of the 0-(len-1) range" エラーになる
             （空文字列では上限が −1 になり、0 を含め常に範囲外）。
             従来は JS の indexOf にそのまま渡し、範囲外でも −1 や位置を返して
             いた（D-R8-4 の substring 範囲検査の兄弟表面） */
          /* IJ-R15-02（バッチ58）: メソッド形の開始位置も公式
             getNumericStringFunction→indexOf(String) 実装の
             (int)getLastArg() の数値位置であり、関数形と対称に
             関数の文字列戻り値の検査を受ける */
          if (av.length > 1) simFactorCheck(e.args[1], av[1], e.line);
          var ifi = av.length > 1 && typeof simNumArg(av[1]) === "number" ? simInt(simNumArg(av[1])) : null;
          if (ifi !== null && (ifi < 0 || ifi > o.length - 1))
            throw simErr(e.line, "indexOf の開始位置（" + ifi + "）が文字列の範囲（0〜" + (o.length - 1) + "）を超えています", "実 ImageJ では \"Index (" + ifi + ") is outside of the 0-" + (o.length - 1) + " range\" エラーになり止まります。");
          return o.indexOf(String(av[0]), ifi === null ? 0 : ifi);
        }
        case "lastIndexOf": return o.lastIndexOf(String(av[0]));
        case "matches": { try { var mt = new RegExp("^(?:" + String(av[0]) + ")$").test(o); return mode === 1 ? (mt ? "true" : "false") : (mt ? 1 : 0); } catch (ex2) { return SIM_UNK; } }
        case "toUpperCase": return o.toUpperCase();
        case "toLowerCase": return o.toLowerCase();
        case "trim": return o.trim();
        case "substring": {
          /* IJ-R14-06（バッチ57）: メソッド形の位置引数も公式
             Functions.substring の getExpression()／getLastArg() の
             数値位置であり、関数の文字列戻り値は因子位置と同じ検査を
             受ける（関数形 substring の引数位置是正と対称） */
          e.args.forEach(function(a, ai){ if (av[ai] !== null && av[ai] !== undefined) simFactorCheck(a, av[ai], e.line); });
          /* R25-N22: メソッド形も関数形と同じく、位置の文字列数値を数値として解釈する */
          var bi = typeof simNumArg(av[0]) === "number" ? simInt(simNumArg(av[0])) : av[0], bj = av.length > 1 ? (typeof simNumArg(av[1]) === "number" ? simInt(simNumArg(av[1])) : av[1]) : o.length;
          /* D-R8-4（収束判定ラウンド第7試行）: 開始位置>終了位置は長さ超過とは
             原因が違うため分ける（実 ImageJ は "beginIndex>endIndex" エラー）。
             フィニッシャー検証で範囲を原典どおりに拡張: Functions.substring は
             index1>index2 の検査を範囲検査（checkIndex）より先に符号条件なしで
             行うため、負の位置でも begin>end ならこちらが真の原因になる */
          if (typeof bi === "number" && typeof bj === "number" && bj < bi)
            throw simErr(e.line, "substring の範囲（" + bi + "〜" + bj + "）は開始位置が終了位置より後になっています", "実 ImageJ では \"beginIndex>endIndex\" エラーになり止まります。開始位置が終了位置以下になるよう直してください。");
          if (typeof bi !== "number" || typeof bj !== "number" || bi < 0 || bj < bi || bj > o.length)
            throw simErr(e.line, "substring の範囲（" + bi + "〜" + bj + "）が文字列の長さ（" + o.length + "）を超えています", "ImageJ ではここでエラーになり止まります。lengthOf で長さを確認してください。");
          return o.substring(bi, bj);
        }
        case "replace": return simReplaceStr(o, av[0], av[1], e.line);
        /* D-R8-1: replaceAll は実 ImageJ の文字列メソッドに実在する
           （Interpreter.runStringFunction が Functions.replace へ委譲）。
           従来は case が無く「ImageJ にも存在しない名前です」という
           虚偽の原因で拒否していた */
        case "replaceAll": return simReplaceStr(o, av[0], av[1], e.line);
      }
      if (Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, m) || funcByName(m)) throw simErr(e.line, "未対応：文字列メソッド " + m + " はモデルで未対応です", "後続結果は生成しません。");
      throw simErr(e.line, "「" + m + "」は文字列に使えないメソッドです", "ImageJ にも存在しない名前です。綴り違いの可能性があります。");
    }
    if (Array.isArray(o)){
      /* D-R8-1: 配列の length はプロパティ形（a.length）だけが実在する。
         実 ImageJ（Interpreter.runNumericFunction）は括弧を消費しないため
         a.length() はエラーになる。従来は要素数を返して過剰受理していた */
      if (m === "length") throw simErr(e.line, "length はメソッド形式では使えません", "配列の要素数は a.length（括弧なし）で取得します。ImageJ では a.length() はエラーになります。");
      if (Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, "Array." + m)) throw simErr(e.line, "未対応：配列メソッド Array." + m + " はモデルで未対応です", "変更後の配列を推測しません。");
      throw simErr(e.line, "「" + m + "」は配列に使えないメソッドです", "ImageJ にも存在しない名前です。綴り違いの可能性があります。");
    }
    return SIM_UNK;
  }
  /* 変数名で値を受け取る組み込み関数 */
  var REF_FNS = { getThreshold: 99, getMinAndMax: 99, getStatistics: 99, getHistogram: 2, getDimensions: 99, getVoxelSize: 99, getSelectionBounds: 99, getBoundingRect: 99, "Stack.getDimensions": 99, "Stack.getPosition": 99, "Color.getLut": 99, getRawStatistics: 99, getPixelSize: 99, getCursorLoc: 99, getLine: 99, getSelectionCoordinates: 99, getLut: 99, getDateAndTime: 99, getLocationAndSize: 99, getDisplayedArea: 99, "Roi.getBounds": 99, "Roi.getCoordinates": 99, "Roi.getPosition": 99, "Stack.getStatistics": 99 };
  var REF_FNS_SKIP = { "Array.getStatistics": 1 };
  function evCall(e){
    var name = e.name;
    noteUsed(name);
    /* R23-N13: 関数形式が存在しない名前は、引数個数ではなく「真の原因」で止める。
       静的診断と同一文面にし、到達した場合は実行時エラーが優先される（重複排除） */
    if (name === "charAt" || name === "contains")
      throw simErr(e.line, name + " は関数形式では使えません", "ImageJ に " + name + "(...) という関数はありません。文字列メソッド s." + name + "(...) の形式で使います。");
    /* D-R7-3（収束判定ラウンド第6試行）: matches の関数形式は公式にはあるが
       このアプリでは未対応（メソッド形式のみ対応、項目の note で開示済み）。
       引数個数の虚偽原因で止めず、静的診断と同一文面で真の原因を示す */
    if (name === "matches")
      throw simErr(e.line, "matches は関数形式では使えません", "公式には matches(string, regex) という関数形式もありますが、このアプリで対応するのは文字列メソッド s.matches(regex) の形式だけです。");
    /* D3: 引数の数の誤りは、その呼び出しの実行時点でエラーとして止める。
       静的診断だけではエラー表示後も実行が続き、誤った結果が表示されてしまうため */
    if (Object.prototype.hasOwnProperty.call(S.funcs, name)){
      var ufn = S.funcs[name];
      if (e.args.length !== ufn.params.length)
        throw simErr(e.line, "関数 " + name + " の引数の数が違います", "定義は " + ufn.params.length + " 個の引数ですが、" + e.args.length + " 個渡しています。");
    } else {
      var fAr = funcByName(name);
      if (fAr){
        /* CONV-R5-VBAIJ: 静的チェック側と同じ prototype 漏れ対策 */
        var arR = Object.prototype.hasOwnProperty.call(SIM_ARITY_OVERRIDE, name) ? SIM_ARITY_OVERRIDE[name] : simArity(fAr.sig);
        if (arR && (e.args.length < arR.min || e.args.length > arR.max))
          throw simErr(e.line, name + " の引数の数が違います", "書式は " + fAr.sig + " で、引数は " + (arR.max === Infinity ? arR.min + " 個以上" : arR.min === arR.max ? arR.min + " 個" : arR.min + "〜" + arR.max + " 個") + "ですが、" + e.args.length + " 個渡しています。");
      }
    }
    if (Object.prototype.hasOwnProperty.call(S.funcs, name)){
      var fn = S.funcs[name];
      var vals = e.args.map(function(a){ return evExpr(a); });
      if (S.depth >= 50) throw simErr(e.line, "関数 " + name + " の呼び出しが深すぎます", "自分自身を呼び続ける無限再帰の可能性があります。");
      step(e.line, "関数 " + name + "(" + vals.map(simFmt).join(", ") + ") を実行します");
      spendBudget(e.line);
      var scope = Object.create(null);
      fn.params.forEach(function(p, i){ scope[p] = i < vals.length ? vals[i] : SIM_UNK; });
      S.scopes.push(scope); S.depth++;
      var ret = SIM_UNK;
      try { execBlock(fn.body); }
      catch (ex){ if (ex && ex.__ret){ ret = ex.v; } else throw ex; }
      S.scopes.pop(); S.depth--;
      step(e.line, name + " の結果：" + simFmt(ret) + " が返ります");
      return ret;
    }
    var argVals = [], argRefs = [];
    /* FIX-IJB (D): 高度モードの書き戻し接続マップ。高度が有効なときだけ
       取得し、基礎の REF 判定へ加える。簡易モード（advancedActive() が
       false）では null のままで、基礎関数の挙動は一切変わらない。 */
    var advRefs = advancedActive() ? advancedRefMaps() : null;
    e.args.forEach(function(a, i){
      var isRef = (Object.prototype.hasOwnProperty.call(REF_FNS, name) && i < REF_FNS[name]) ||
        (Object.prototype.hasOwnProperty.call(REF_FNS_SKIP, name) && i >= REF_FNS_SKIP[name]);
      if (!isRef && advRefs)
        isRef = (Object.prototype.hasOwnProperty.call(advRefs.ref99, name) && i < advRefs.ref99[name]) ||
          (Object.prototype.hasOwnProperty.call(advRefs.skip1, name) && i >= advRefs.skip1[name]);
      if (isRef && a.t === "var"){ argRefs[i] = a.name; argVals[i] = null; }
      else if (name === "print"){
        /* print の引数は文字列文脈（getStringExpression）。ユーザー関数の戻り値は Java の "" + value の全桁表示になる */
        var pv = evExpr(a, 1);
        /* IJ-R14-01（バッチ57）: print 引数でも、括弧で囲んだユーザー
           関数は公式 getStringTerm の '('→getStringExpression→
           getFactor() 経路で数値因子として評価され、文字列戻り値は
           止まる（括弧なしの print(f()) は文字列文脈で従来どおり） */
        if (a.__paren) simUserFactorCheck(a, pv, e.line);
        if (a.t === "call" && Object.prototype.hasOwnProperty.call(S.funcs, a.name) && typeof pv === "number") pv = simJavaDoubleStr(pv);
        argRefs[i] = null; argVals[i] = pv;
      }
      else { argRefs[i] = null; argVals[i] = evExpr(a); }
    });
    /* IJ-R13-03（バッチ56）: 数値引数を持つ組み込み関数の因子位置の検査 */
    if (Object.prototype.hasOwnProperty.call(SIM_NUMERIC_ARG_FNS, name))
      e.args.forEach(function(a, i){ if (argVals[i] !== null && argVals[i] !== undefined) simFactorCheck(a, argVals[i], e.line); });
    /* IJ-R14-06（バッチ57）: 引数の一部だけが数値位置の関数も、公式の
       引数読み取り経路どおり該当位置だけ検査する */
    if (Object.prototype.hasOwnProperty.call(SIM_NUMERIC_ARG_POS, name))
      SIM_NUMERIC_ARG_POS[name].forEach(function(pi){ if (argVals[pi] !== null && argVals[pi] !== undefined) simFactorCheck(e.args[pi], argVals[pi], e.line); });
    /* UC-IJ-R15-01 決着・是正（バッチ58）: getValue の2引数形は公式
       Functions.java の getValue() が実在させており（座標を
       getExpression()／getLastArg() で読む数値位置）、カタログ書式も
       getValue(x, y) である。引数個数の宣言範囲は 1〜2 で既に整合
       していたが、2引数形の座標位置に関数の文字列戻り値の検査が
       届かず、非数値文字列が「引数の数が違います」という虚偽の原因
       で止まっていた。2引数形のときだけ両座標を因子位置として検査
       する（1引数形は文字列キーの読みであり対象外） */
    if (name === "getValue" && e.args.length === 2)
      e.args.forEach(function(a, i){ if (argVals[i] !== null && argVals[i] !== undefined) simFactorCheck(a, argVals[i], e.line); });
    /* バッチ70 機械抽出の同型（Overlay 系）: Overlay.addSelection の
       第2引数（線の太さ）は公式 overlayAddSelection が第1引数の
       文字列形（線の色）の内側でのみ interp.getExpression() で読む
       条件付き数値位置であり、無条件の位置表では公式が読まない形
       まで検査してしまうため、getValue と同じく条件付きで検査する
       （第1引数が文字列値で第2引数が存在するときだけ因子位置） */
    if (name === "Overlay.addSelection" && e.args.length >= 2 && typeof argVals[0] === "string" && argVals[1] !== null && argVals[1] !== undefined)
      simFactorCheck(e.args[1], argVals[1], e.line);
    /* IJ-V-06（バッチ70 ij-c）: roiManager 旧形はコマンド依存の因子位置を
       持つため位置表には載せず、コマンド値で振り分けて検査する。公式
       Functions.java の roiManager() の全コマンド列挙: 2引数コマンド
       （open／save／rename／set color／set fill color／set line width／
       associate／centered／usenames／save selected）は getLastString()
       の文字列読みで数値位置なし。add は色文字列の後に任意で
       lineWidth = interp.getExpression()（位置2）。select は配列形で
       なければ index = (int)interp.getExpression()（位置1。配列値は
       simFactorCheck が対象外として素通りする）。translate は
       getNextArg()／getLastArg() の因子読みだが、アプリは未対応で
       正直停止するため検査対象から除外する（因子エラーで真因を
       覆わない）。count／size／index とその他のコマンドは引数を
       読まない。ドット形 RoiManager.select は NUMERIC_ARG_FNS で
       被覆済みであり、本形とは別表面 */
    if (name === "roiManager" && typeof argVals[0] === "string"){
      var rmCmd70 = argVals[0].toLowerCase();
      if (rmCmd70 === "select" && argVals[1] !== null && argVals[1] !== undefined) simFactorCheck(e.args[1], argVals[1], e.line);
      if (rmCmd70 === "add" && argVals[2] !== null && argVals[2] !== undefined) simFactorCheck(e.args[2], argVals[2], e.line);
    }
    /* IJ-R28-02（バッチ71）: String.format の可変長数値引数（位置1以降
       全て）は公式 Functions.java format()（L5001〜）が書式文字列を
       getFirstString() で読んだ後、while (nextToken()==',')
       params.add(getNextArg()) で全パラメータを因子読みする。可変長の
       ため固定位置の列挙表には載せられず、従来は高度ハンドラにも検査が
       無く、ユーザー関数／文字列関数の文字列戻り値が "NaN" の捏造値に
       化けるか下流の汎用原因で止まっていた。getValue／roiManager と
       同じく条件付きで全位置（1以降）を検査する。バッチ70 ij-verify の
       「可変引数は文字列読み」裁定は公式本体と矛盾する誤裁定であり、
       公式本体の直接読解で覆した（conv-r28 IJ §1／§3）。文字列リテラル・
       変数は simFactorCheck の従来規則どおり対象外（本欠陥の範囲外） */
    if (name === "String.format")
      e.args.forEach(function(a, i){ if (i >= 1 && argVals[i] !== null && argVals[i] !== undefined) simFactorCheck(a, argVals[i], e.line); });
    /* IJ-R17-02（バッチ60）: 二形関数のユーザー関数形だけの検査
       （文字列関数の戻り値は公式も文字列形へ進むため対象外） */
    if (Object.prototype.hasOwnProperty.call(SIM_USER_NUMERIC_ARG_FNS, name))
      e.args.forEach(function(a, i){ if (argVals[i] !== null && argVals[i] !== undefined) simUserFactorCheck(a, argVals[i], e.line); });
    if (Object.prototype.hasOwnProperty.call(SIM_USER_NUMERIC_ARG_POS, name))
      SIM_USER_NUMERIC_ARG_POS[name].forEach(function(pi){ if (argVals[pi] !== null && argVals[pi] !== undefined) simUserFactorCheck(e.args[pi], argVals[pi], e.line); });
    /* IJ-R18-01（バッチ61）: 真偽因子位置の検査（setOption 第2引数） */
    if (Object.prototype.hasOwnProperty.call(SIM_BOOL_ARG_POS, name))
      SIM_BOOL_ARG_POS[name].forEach(function(pi){ if (argVals[pi] !== null && argVals[pi] !== undefined) simBoolFactorCheck(e.args[pi], argVals[pi], e.line); });
    return simBuiltin(S, e, argVals, argRefs, { step: step, warn: rwarn, img: img, needImg: needImg, num: num, truthy: truthy });
  }
  function execVarDecl(st){
    var top = S.scopes.length === 1;
    st.decls.forEach(function(d){
      var v = d.init ? evExpr(d.init, simStartsStringy(d.init) ? 1 : 0) : 0;
      /* CONV-R6-VBAIJ: var 宣言は書かれた場所によらず全体変数になる
         （ImageJ では var で宣言した名前はコンパイル時に全体変数の
         一覧へ登録される）。従来は関数内の var がその関数の中だけの
         変数になっていた */
      S.globals[d.name] = v;
      step(st.line, "変数 " + d.name + " を宣言して " + simFmt(v) + " を入れます" + (top ? "（var で宣言した変数は全体変数として、関数の中からも見えます）" : "（var で宣言した変数は全体変数として、本体や他の関数からも見えます）"));
    });
  }
  function execBlock(stmts){ for (var i = 0; i < stmts.length; i++) execStmt(stmts[i]); }
  function execStmt(st){
    if (S.halt) return;
    switch (st.t){
      case "funcdef": return;
      case "macroblock": step(st.line, "マクロ「" + (st.name || "（名前なし）") + "」を定義として登録します（本文は実行されません。メニュー等から選ばれたときに実行されます）"); return;
      case "vardecl": execVarDecl(st); return;
      case "block": execBlock(st.body); return;
      case "expr": {
        var v = evExpr(st.e);
        if (st.e.t === "assign" && st.e.target.t === "var")
          step(st.line, st.e.target.name + " に " + simFmt(v) + " を代入します");
        else if (st.e.t === "assign" && st.e.target.t === "index")
          step(st.line, simExprStr(st.e.target) + " に " + simFmt(v) + " を代入します");
        return;
      }
      case "if": {
        var conditionValue=evExpr(st.cond);
        /* IJ-R14-01（バッチ57）: 条件位置でもユーザー関数の文字列
           戻り値は公式の経路で止まる（文字列関数は condBool の変換で
           進むためユーザー関数分だけ検査する） */
        simUserFactorCheck(st.cond, conditionValue, st.line);
        var c = condBool(conditionValue, st.line);
        if (c === null){
          if (!S.fork){
            step(st.line, "条件（" + simExprStr(st.cond) + "）は実行時の値で決まります。ここでは「真」の側で説明します");
            execStmt(st.then);
          } else {
            var ich = simFork(st.line, "if", simExprStr(st.cond), "真", "偽",conditionValue);
            if (ich){ step(st.line, "条件（" + simExprStr(st.cond) + "）は実行時の値で決まります。このパスでは「真」と仮定して、中身を実行します"); execStmt(st.then); }
            else if (st.els){ step(st.line, "条件（" + simExprStr(st.cond) + "）は実行時の値で決まります。このパスでは「偽」と仮定して、else 側を実行します"); execStmt(st.els); }
            else step(st.line, "条件（" + simExprStr(st.cond) + "）は実行時の値で決まります。このパスでは「偽」と仮定して、中身は実行されません");
          }
        } else {
          step(st.line, "条件（" + simExprStr(st.cond) + "）は" + (c ? "真" : "偽") + " → " + (c ? "中身を実行します" : st.els ? "else 側を実行します" : "中身は実行されません"));
          if (c) execStmt(st.then); else if (st.els) execStmt(st.els);
        }
        return;
      }
      case "for": case "while": case "do": execLoop(st); return;
      case "return": throw { __ret: 1, v: st.v ? evExpr(st.v, simStartsStringy(st.v) ? 1 : 0) : SIM_UNK };
      case "break": throw { __brk: 1 };
      case "continue": throw { __cnt: 1 };
    }
  }
  function execLoop(st){
    var isDo = st.t === "do", count = 0, unkUsed = false, unfinished = false;
    S.suppress++;
    try { if (st.init){ if (st.init.t === "vardecl") execVarDecl(st.init); else evExpr(st.init); } } finally { S.suppress--; }
    step(st.line, (st.t === "for" ? "for" : st.t) + " の繰り返しに入ります" + (st.init ? "（" + simExprStr(st.init) + "）" : ""));
    for (;;){
      var go = true;
      if (!isDo || count > 0){
        if (st.cond){ var conditionValue=evExpr(st.cond);
          /* IJ-R14-01（バッチ57）: 繰り返しの条件も if と同じ検査を受ける */
          simUserFactorCheck(st.cond, conditionValue, st.line);
          var c = condBool(conditionValue, st.line);
          if (c === null){
            if (!S.fork){
              if (count === 0){ step(st.line, "繰り返しの条件は実行時の値で決まるため、1回分だけ説明します"); } else { unfinished = true; break; }
            } else {
              if(count>=2){step(st.line,"2回より多く続く可能性があります。以降の状態は確定できません");out.incomplete=true;S.halt=true;unfinished=true;break;}
              var lch=simFork(st.line,'loop',simExprStr(st.cond),'実行する','終了する',conditionValue);
              step(st.line,'未確定のループ条件：このパスでは'+(lch?'実行する':'終了する'));
              if(!lch)break;
            }
          } else if (!c) break;
        }
      }
      if(count>=100){step(st.line,"100回で説明を打ち切りました。ループは続く可能性があります");out.incomplete=true;S.halt=true;unfinished=true;break;}
      count++;
      spendBudget(st.line);
      var record = true;
      if (!record) S.suppress++;
      try { execStmt(st.body); }
      catch (ex){
        if (ex && ex.__brk){ if (!record) S.suppress--; break; }
        if (ex && ex.__cnt){ /* 次の周回へ（suppress の戻しは下で1回だけ） */ }
        else { if (!record) S.suppress--; throw ex; }
      }
      if (!record) S.suppress--;

      S.suppress++;
      try { if (st.inc) evExpr(st.inc); } finally { S.suppress--; }
      if (S.halt) break;
    }
    /* 打ち切った場合（回数上限・未確定条件・内側の打ち切りによる停止）はループが
       終了していないため、「終了します」のステップは出さない（NX-N11） */
    if (!unfinished && !S.halt && !out.incomplete) step(st.line, "繰り返しは全 " + count + " 回で終了します");
  }
  /* if / for / while の条件：ImageJ では 0 か 1 でなければエラー（checkBoolean）。不明なら null。
     D-R10-IJ-8(c): 条件位置の文字列は getBooleanExpression が "true"→1、
     "false"→0、それ以外は parseDouble で数値化してから checkBoolean に
     かけるため、if ("true") や if ("1") は正常に分岐する。従来は文字列を
     一律にエラーにしていた */
  function condBool(v, line){
    if (simIsUnk(v)) return null;
    var orig = v;
    if (typeof v === "string") v = v === "true" ? 1 : v === "false" ? 0 : simParseDouble(v);
    if (v === 0) return false;
    if (v === 1) return true;
    throw simErr(line, "条件が 0 か 1 になっていません（値：" + simFmt(orig) + "）", "ImageJ では if / while / for の条件は真偽値（0 か 1）でなければ \"Boolean expression expected\" エラーになります。== や < などの比較で条件を書いてください。");
  }
  (function preGlobals(stmts){
    function hasCall(e){
      if (!e || typeof e !== "object") return false;
      if (e.t === "call" || e.t === "mcall") return true;
      return Object.keys(e).some(function(k){ var v = e[k]; return Array.isArray(v) ? v.some(hasCall) : hasCall(v); });
    }
    stmts.forEach(function(st){
      if (!st || st.t === "macroblock") return;
      if (st.t === "funcdef"){
        /* CONV-R6-VBAIJ: 関数の中で var 宣言した名前も、コンパイル時に
           全体変数として登録される（初期化は宣言文の実行時に行うので、
           ここでは名前と既定値 0 だけを登録する） */
        (function registerOnly(list){
          (list || []).forEach(function(s2){
            if (!s2) return;
            if (s2.t === "vardecl") s2.decls.forEach(function(d){
              if (!Object.prototype.hasOwnProperty.call(S.globals, d.name)) S.globals[d.name] = 0;
            });
            ["body", "then", "els"].forEach(function(k){
              var v2 = s2[k];
              if (Array.isArray(v2)) registerOnly(v2);
              else if (v2 && typeof v2 === "object" && v2.t) registerOnly([v2]);
            });
          });
        })(st.body);
        return;
      }
      if (st.t === "vardecl") st.decls.forEach(function(d){
        if (!Object.prototype.hasOwnProperty.call(S.globals, d.name)){
          /* ImageJ は var の初期化式を本体の実行前に評価する（saveGlobals2）。呼び出しを含まない式はここで先に評価する */
          if (d.init && !hasCall(d.init)){
            try { S.globals[d.name] = evExpr(d.init); return; } catch (ex) { /* 評価できない初期化式は従来どおり 0 扱い */ }
          }
          S.globals[d.name] = d.init && (d.init.t === "num" || d.init.t === "str") ? d.init.v : 0;
        }
      });
      ["body", "then", "els"].forEach(function(k){
        var v = st[k];
        if (Array.isArray(v)) preGlobals(v);
        else if (v && typeof v === "object" && v.t) preGlobals([v]);
      });
    });
  })(prog);
  try { execBlock(prog); }
  catch (ex){
    if(ex&&ex.__infeasible){out.infeasible=true;}else if (ex && ex.__halt){ out.exited = true; }
    else if (ex && ex.__simErr){
      out.diags.push({ sev: "err", line: ex.line, text: ex.text, cause: ex.cause, runtime: 1 });
      out.halted = true;
      step(ex.line, "ここで止まります：" + ex.text);
    } else if (ex && (ex.__ret || ex.__brk || ex.__cnt)){
      out.diags.push({ sev: "err", line: 0, text: "return / break / continue の位置が不正です", cause: "対応する関数や繰り返しの外で使われています。", runtime: 1 });
    } else if (ex instanceof RangeError){
      out.diags.push({ sev: "err", line: 0, text: "式や呼び出しが深すぎて読み切れませんでした", cause: "式が長すぎるか、括弧・関数呼び出しの入れ子が深すぎます。式を短い文に分けてください。", runtime: 1 });
      out.halted = true;
    } else if(ex?.category){out.diags.push({sev:'err',line:ex.line||1,text:ex.message,cause:'未対応の条件です。',runtime:1});out.halted=true;}else throw ex;
  }
  /* 静的診断と実行時エラーが同じ内容なら、静的側を落とす */
  var rtLines = {};
  out.diags.forEach(function(d){ if (d.runtime) rtLines[d.line + "|" + d.text] = 1; });
  out.diags = out.diags.filter(function(d){ return d.runtime || !rtLines[d.line + "|" + d.text]; });
  out.modelState={images:S.images.map(x=>({...x,mapOps:undefined})),results:S.results,roi:S.roi,files:S.files};
  out.log = S.log;
  out.usedFns = S.used.slice();
  var g = {};
  Object.keys(S.globals).forEach(function(k){ g[k] = S.globals[k]; });
  Object.keys(S.scopes[0]).forEach(function(k){ g[k] = S.scopes[0][k]; });
  /* P-N2: 最終状態のスナップショット表示も省略記法つきで切り詰める */
  Object.keys(g).forEach(function(k){ out.vars.push({ name: k, value: simTrunc(simFmt(g[k])) }); });
  var im = S.active >= 0 ? S.images[S.active] : null;
  if (im){
    var rng = simImgRangeNow(im), mn = simImgMean(im);
    out.img = { title: im.title, w: im.w, h: im.h, bit: im.bit, channels: im.channels, slices: im.slices,
      thr: im.thr, mean: simIsUnk(mn) ? null : Math.round(mn * 10) / 10, range: rng, count: S.images.length, results: S.results.length };
    if (im.bit === 8 && im.mapOps.length && !im.spatial){
      out.mapping = [0, 32, 64, 96, 128, 160, 192, 224, 255].map(function(v){ return [v, Math.round(Math.max(0, Math.min(255, simApplyOps(im, v))))]; });
    }
  } else out.img = { none: 1, results: S.results.length };
  out.premise="画面のモデル画像に基づく説明です。";
  if (S.fork){
    out.forkLabels = S.forkLabels;
    out.forkFilled = !!S.forkFilled;
    out.rtDiags = out.diags.filter(function(d){ return d.runtime || d.rt; });
    var rtKeys = {};
    out.rtDiags.forEach(function(d){ rtKeys[d.line + "|" + d.text] = 1; });
    out.staticDiags = out.diags.filter(function(d){ return !d.runtime && !d.rt && !rtKeys[d.line + "|" + d.text]; });
  }
  return out;
}
/* 分岐パスの列挙：条件が実行時の値で決まる分岐（if／繰り返し）について、仮定の組み合わせを
   深さ優先でたどり、結果が異なるパスを集める。値が確定している分岐は実際の1通りだけをたどる
   （取りえないパスは作らない）。上限に達したら truncated に理由を入れて正直に知らせる */
function simRunPaths(code,model){
  var first = null;
  try { first = simRunProgram(code, { tape: [] },model); }
  catch (e){ if (!(e && e.__needFork)) throw e; }
  if (first) return { single: first };
  /* バッチ71（G01-R28-01 是正）：列挙の打ち切りは壁時計（従来 TLIMIT
     1200ms）に依存させず、解釈の実行回数（runs）の上限で決める。
     経路上限 MAXP=2000・分岐深さ MAXFORK=24 は従来どおり。実行回数の
     上限は Python 列挙の MAX_PATH_RUNS と同じ 8000 に取る（完全列挙に
     必要な実行は経路数の数倍程度で収まるため、通常の到達範囲は変わら
     ない）。同一プログラムの列挙結果は機械負荷で変わらない。 */
  var MAXP = 2000, MAXFORK = 24, MAXRUNS = 8000;
  var paths = [], trunc = "", runs = 0;
  /* パスは「仮定の組み合わせ」そのものなので、結果が同じでも統合しない（全部表示する）。
     ただし、条件式そのものの評価で停止した場合（未対応の比較・条件内の未定義呼び出し等）は、
     仮定が消費される前に止まるため、テープだけが違う実行が利用者から見て完全に同一になる。
     その場合は仮定が結果に現れていないので、同一の投影（手順・出力・最終状態・実行時エラー）
     を持つ実行は1本にまとめる（CONV-R6-XPATH：パス列挙の重複排除）。 */
  var seenPathKeys = new Set();
  function pathProjectionKey(r){
    return JSON.stringify([
      r.steps, r.log, r.logLines, r.vars, r.img, r.modelState,
      (r.diags || [])
        .filter(function(d){ return d.sev === "err" && (d.runtime || d.rt); })
        .map(function(d){ return [d.line, d.text]; }),
    ]);
  }
  function addPath(r){
    if (!r || r.infeasible) return;
    var key = pathProjectionKey(r);
    if (seenPathKeys.has(key)) return;
    seenPathKeys.add(key);
    paths.push(r);
  }
  function dfs(tape){
    if (paths.length >= MAXP){ trunc = trunc || "paths"; return; }
    if (++runs > MAXRUNS){ trunc = trunc || "runs"; return; }
    var r = null;
    try { r = simRunProgram(code, { tape: tape },model); }
    catch (e){ if (!(e && e.__needFork)) throw e; }
    if (r){ addPath(r); return; }
    if (tape.length >= MAXFORK){
      trunc = trunc || "forks";
      var r2 = null;
      try { r2 = simRunProgram(code, { tape: tape, fill: true },model); }
      catch (e2){ if (!(e2 && e2.__needFork)) throw e2; }
      addPath(r2);
      return;
    }
    dfs(tape.concat([true]));  /* 既定側（従来の説明と同じ側）を先に */
    dfs(tape.concat([false]));
  }
  dfs([]);
  return { paths: paths, truncated: trunc, cap: MAXP,
    statics: paths.length ? (paths[0].staticDiags || []) : [],
    premise: paths.length ? paths[0].premise : "" };
}


var SIM_NS = { Array: 1, Math: 1, String: 1, Dialog: 1, File: 1, IJ: 1, List: 1, Table: 1, Stack: 1, Roi: 1, Plot: 1, Overlay: 1, Color: 1, Fit: 1, Image: 1, Property: 1, RoiManager: 1 };
/* リファレンス97件に無いが ImageJ マクロに実在する組み込み（誤検出防止） */
var SIM_EXTRA = { sin: 1, cos: 1, tan: 1, asin: 1, acos: 1, atan: 1, minOf: 1, maxOf: 1, toString: 1, getInfo: 1, isNaN: 1, selectWindow: 1, getMetadata: 1, setMetadata: 1, getCursorLoc: 1, isKeyDown: 1, screenWidth: 1, screenHeight: 1, getBoolean: 1, getNumber: 1, getString: 1, runMacro: 1,
  "Math.abs": 1, "Math.sqrt": 1, "Math.pow": 1, "Math.exp": 1, "Math.log": 1, "Math.log10": 1, "Math.floor": 1, "Math.ceil": 1, "Math.round": 1, "Math.sin": 1, "Math.cos": 1, "Math.tan": 1, "Math.asin": 1, "Math.acos": 1, "Math.atan": 1, "Math.atan2": 1,
  "String.join": 1, "String.pad": 1, "String.trim": 1, "String.format": 1 };
/* 公式 functions.html スナップショット（tests/official-functions.txt、552 書式）に載っている関数名。
   リファレンス未収録でも ImageJ に実在するので、未定義エラーにせず実行時の説明省略で扱う */
var SIM_OFFICIAL = { "Array.concat": 1, "Array.copy": 1, "Array.deleteIndex": 1, "Array.deleteValue": 1, "Array.fill": 1, "Array.filter": 1, "Array.findMaxima": 1, "Array.findMinima": 1, "Array.fourier": 1, "Array.getSequence": 1, "Array.getStatistics": 1, "Array.getVertexAngles": 1, "Array.print": 1, "Array.rankPositions": 1, "Array.resample": 1, "Array.reverse": 1, "Array.rotate": 1, "Array.show": 1, "Array.slice": 1, "Array.sort": 1, "Array.trim": 1, "Color.getLut": 1, "Color.set": 1, "Color.setBackground": 1, "Color.setBackgroundValue": 1, "Color.setForeground": 1, "Color.setForegroundValue": 1, "Color.setLut": 1, "Color.toArray": 1, "Color.toString": 1, "Color.wavelengthToColor": 1, "Dialog.addCheckbox": 1, "Dialog.addCheckboxGroup": 1, "Dialog.addChoice": 1, "Dialog.addDirectory": 1, "Dialog.addFile": 1, "Dialog.addHelp": 1, "Dialog.addImage": 1, "Dialog.addImageChoice": 1, "Dialog.addMessage": 1, "Dialog.addNumber": 1, "Dialog.addRadioButtonGroup": 1, "Dialog.addSlider": 1, "Dialog.addString": 1, "Dialog.addToSameRow": 1, "Dialog.create": 1, "Dialog.createNonBlocking": 1, "Dialog.getCheckbox": 1, "Dialog.getChoice": 1, "Dialog.getImageChoice": 1, "Dialog.getLocation": 1, "Dialog.getNumber": 1, "Dialog.getRadioButton": 1, "Dialog.getString": 1, "Dialog.setInsets": 1, "Dialog.setLocation": 1, "Dialog.show": 1, "File.append": 1, "File.close": 1, "File.copy": 1, "File.dateLastModified": 1, "File.delete": 1, "File.exists": 1, "File.getDirectory": 1, "File.getName": 1, "File.getNameWithoutExtension": 1, "File.getParent": 1, "File.isDirectory": 1, "File.isFile": 1, "File.lastModified": 1, "File.length": 1, "File.makeDirectory": 1, "File.open": 1, "File.openAsRawString": 1, "File.openAsString": 1, "File.openDialog": 1, "File.openSequence": 1, "File.openUrlAsString": 1, "File.rename": 1, "File.saveString": 1, "File.setDefaultDir": 1, "Fit.doFit": 1, "Fit.doWeightedFit": 1, "Fit.f": 1, "Fit.getEquation": 1, "Fit.p": 1, "IJ.checksum": 1, "IJ.currentMemory": 1, "IJ.deleteRows": 1, "IJ.freeMemory": 1, "IJ.getToolName": 1, "IJ.log": 1, "IJ.maxMemory": 1, "IJ.pad": 1, "IJ.redirectErrorMessages": 1, "IJ.renameResults": 1, "Image.paste": 1, "List.clear": 1, "List.fromArrays": 1, "List.get": 1, "List.getValue": 1, "List.indexOf": 1, "List.set": 1, "List.setList": 1, "List.setMeasurements": 1, "List.toArrays": 1, "Math.abs": 1, "Math.acos": 1, "Math.asin": 1, "Math.atan": 1, "Math.atan2": 1, "Math.ceil": 1, "Math.constrain": 1, "Math.cos": 1, "Math.erf": 1, "Math.exp": 1, "Math.floor": 1, "Math.log": 1, "Math.log10": 1, "Math.map": 1, "Math.max": 1, "Math.min": 1, "Math.pow": 1, "Math.round": 1, "Math.sin": 1, "Math.sqr": 1, "Math.sqrt": 1, "Math.tan": 1, "Math.toDegrees": 1, "Math.toRadians": 1, "Overlay.activateSelection": 1, "Overlay.activateSelectionAndWait": 1, "Overlay.addSelection": 1, "Overlay.cropAndSave": 1, "Overlay.drawEllipse": 1, "Overlay.drawLabels": 1, "Overlay.drawLine": 1, "Overlay.drawRect": 1, "Overlay.drawString": 1, "Overlay.fill": 1, "Overlay.getBounds": 1, "Overlay.indexAt": 1, "Overlay.lineTo": 1, "Overlay.moveSelection": 1, "Overlay.moveTo": 1, "Overlay.removeRois": 1, "Overlay.removeSelection": 1, "Overlay.selectable": 1, "Overlay.setLabelColor": 1, "Overlay.setLabelFontSize": 1, "Overlay.setPosition": 1, "Overlay.setStrokeColor": 1, "Overlay.setStrokeWidth": 1, "Overlay.update": 1, "Overlay.useNamesAsLabels": 1, "Overlay.xor": 1, "Plot.add": 1, "Plot.addHistogram": 1, "Plot.addText": 1, "Plot.create": 1, "Plot.drawBoxes": 1, "Plot.drawGrid": 1, "Plot.drawLine": 1, "Plot.drawNormalizedLine": 1, "Plot.drawShapes": 1, "Plot.drawVectors": 1, "Plot.eneableLive": 1, "Plot.enableLive": 1, "Plot.freeze": 1, "Plot.getFrameBounds": 1, "Plot.getLimits": 1, "Plot.getValues": 1, "Plot.makeHighResolution": 1, "Plot.removeNaNs": 1, "Plot.replace": 1, "Plot.setAxisLabelSize": 1, "Plot.setBackgroundColor": 1, "Plot.setColor": 1, "Plot.setFontSize": 1, "Plot.setFormatFlags": 1, "Plot.setFrameSize": 1, "Plot.setJustification": 1, "Plot.setLegend": 1, "Plot.setLimits": 1, "Plot.setLimitsToFit": 1, "Plot.setLineWidth": 1, "Plot.setLogScaleX": 1, "Plot.setLogScaleY": 1, "Plot.setOptions": 1, "Plot.setStyle": 1, "Plot.setXYLabels": 1, "Plot.show": 1, "Plot.showValues": 1, "Plot.showValuesWithLabels": 1, "Plot.update": 1, "Plot.useTemplate": 1, "Property.get": 1, "Property.getInfo": 1, "Property.getNumber": 1, "Property.getValue": 1, "Property.set": 1, "Property.setList": 1, "Property.setSliceLabel": 1, "Roi.contains": 1, "Roi.getBounds": 1, "Roi.getContainedPoints": 1, "Roi.getCoordinates": 1, "Roi.getFeretPoints": 1, "Roi.getFloatBounds": 1, "Roi.getPointPosition": 1, "Roi.getPosition": 1, "Roi.getProperty": 1, "Roi.getSplineAnchors": 1, "Roi.move": 1, "Roi.setAntiAlias": 1, "Roi.setDefaultGroup": 1, "Roi.setFillColor": 1, "Roi.setFontSize": 1, "Roi.setGroup": 1, "Roi.setGroupNames": 1, "Roi.setJustification": 1, "Roi.setMinStrokeWidth": 1, "Roi.setName": 1, "Roi.setPolygonSplineAnchors": 1, "Roi.setPolylineSplineAnchors": 1, "Roi.setPosition": 1, "Roi.setProperty": 1, "Roi.setStrokeColor": 1, "Roi.setStrokeWidth": 1, "Roi.setUnscalableStrokeWidth": 1, "Roi.translate": 1, "RoiManager.associateROIsWithSlices": 1, "RoiManager.delete": 1, "RoiManager.getIndex": 1, "RoiManager.getName": 1, "RoiManager.multiCrop": 1, "RoiManager.restoreCentered": 1, "RoiManager.rotate": 1, "RoiManager.scale": 1, "RoiManager.select": 1, "RoiManager.selectByName": 1, "RoiManager.selectGroup": 1, "RoiManager.selectPosition": 1, "RoiManager.setGroup": 1, "RoiManager.setPosition": 1, "RoiManager.translate": 1, "RoiManager.useNamesAsLabels": 1, "Stack.getActiveChannels": 1, "Stack.getDimensions": 1, "Stack.getDisplayMode": 1, "Stack.getFrameInterval": 1, "Stack.getFrameRate": 1, "Stack.getOrthoViews": 1, "Stack.getOrthoViewsIDs": 1, "Stack.getPosition": 1, "Stack.getStatistics": 1, "Stack.getUnits": 1, "Stack.setActiveChannels": 1, "Stack.setChannel": 1, "Stack.setDimensions": 1, "Stack.setDisplayMode": 1, "Stack.setFrame": 1, "Stack.setFrameInterval": 1, "Stack.setFrameRate": 1, "Stack.setOrthoViews": 1, "Stack.setPosition": 1, "Stack.setSlice": 1, "Stack.setTUnit": 1, "Stack.setUnits": 1, "Stack.setXUnit": 1, "Stack.setYUnit": 1, "Stack.setZUnit": 1, "Stack.swap": 1, "Stack.toggleChannel": 1, "String.append": 1, "String.copy": 1, "String.format": 1, "String.join": 1, "String.pad": 1, "String.setFontSize": 1, "String.show": 1, "String.trim": 1, "Table.applyMacro": 1, "Table.columnExists": 1, "Table.create": 1, "Table.deleteColumn": 1, "Table.deleteRows": 1, "Table.get": 1, "Table.getColumn": 1, "Table.getString": 1, "Table.open": 1, "Table.rename": 1, "Table.renameColumn": 1, "Table.reset": 1, "Table.save": 1, "Table.saveColumnHeader": 1, "Table.set": 1, "Table.setColumn": 1, "Table.setLocationAndSize": 1, "Table.setSelection": 1, "Table.showArrays": 1, "Table.showRowIndexes": 1, "Table.showRowNumbers": 1, "Table.sort": 1, "abs": 1, "acos": 1, "asin": 1, "atan": 1, "atan2": 1, "autoUpdate": 1, "beep": 1, "bitDepth": 1, "calibrate": 1, "call": 1, "changeValues": 1, "charCodeAt": 1, "close": 1, "contains": 1, "cos": 1, "d2s": 1, "debug": 1, "doCommand": 1, "doWand": 1, "drawLine": 1, "drawOval": 1, "drawRect": 1, "drawString": 1, "dump": 1, "endsWith": 1, "eval": 1, "exec": 1, "exit": 1, "exp": 1, "fill": 1, "fillOval": 1, "fillRect": 1, "floodFill": 1, "floor": 1, "fromCharCode": 1, "getArgument": 1, "getBoolean": 1, "getBoundingRect": 1, "getCursorLoc": 1, "getDateAndTime": 1, "getDimensions": 1, "getDir": 1, "getDirectory": 1, "getDisplayedArea": 1, "getFileList": 1, "getFontList": 1, "getHeight": 1, "getHistogram": 1, "getImageID": 1, "getImageInfo": 1, "getInfo": 1, "getLine": 1, "getList": 1, "getLocationAndSize": 1, "getLut": 1, "getMetadata": 1, "getMinAndMax": 1, "getNumber": 1, "getPixel": 1, "getPixelSize": 1, "getProfile": 1, "getRawStatistics": 1, "getResult": 1, "getResultLabel": 1, "getResultString": 1, "getSelectionBounds": 1, "getSelectionCoordinates": 1, "getSliceNumber": 1, "getStatistics": 1, "getString": 1, "getStringWidth": 1, "getThreshold": 1, "getTime": 1, "getTitle": 1, "getValue": 1, "getVersion": 1, "getVoxelSize": 1, "getWidth": 1, "getZoom": 1, "imageCalculator": 1, "indexOf": 1, "is": 1, "isActive": 1, "isKeyDown": 1, "isNaN": 1, "isOpen": 1, "lastIndexOf": 1, "lengthOf": 1, "lineTo": 1, "log": 1, "makeArrow": 1, "makeEllipse": 1, "makeLine": 1, "makeOval": 1, "makePoint": 1, "makePolygon": 1, "makeRectangle": 1, "makeRotatedRectangle": 1, "makeSelection": 1, "makeText": 1, "matches": 1, "maxOf": 1, "minOf": 1, "moveTo": 1, "newArray": 1, "newImage": 1, "newMenu": 1, "open": 1, "parseFloat": 1, "parseInt": 1, "pow": 1, "print": 1, "random": 1, "rename": 1, "replace": 1, "requires": 1, "roiManager": 1, "round": 1, "run": 1, "runMacro": 1, "save": 1, "saveAs": 1, "saveSettings": 1, "selectImage": 1, "selectWindow": 1, "selectionContains": 1, "setAutoThreshold": 1, "setBackgroundColor": 1, "setBatchMode": 1, "setColor": 1, "setFont": 1, "setForegroundColor": 1, "setJustification": 1, "setKeyDown": 1, "setLineWidth": 1, "setLocation": 1, "setLut": 1, "setMetadata": 1, "setMinAndMax": 1, "setOption": 1, "setPasteMode": 1, "setPixel": 1, "setRGBWeights": 1, "setResult": 1, "setSelectionLocation": 1, "setSelectionName": 1, "setSlice": 1, "setThreshold": 1, "setTool": 1, "setVoxelSize": 1, "setZCoordinate": 1, "setupUndo": 1, "showMessage": 1, "showMessageWithCancel": 1, "showProgress": 1, "showStatus": 1, "showText": 1, "sin": 1, "snapshot": 1, "split": 1, "sqrt": 1, "startsWith": 1, "substring": 1, "tan": 1, "toBinary": 1, "toHex": 1, "toLowerCase": 1, "toScaled": 1, "toString": 1, "toUnscaled": 1, "toUpperCase": 1, "updateDisplay": 1, "updateResults": 1, "wait": 1, "waitForUser": 1, "trim": 1, "resetMinAndMax": 1, "restoreSettings": 1, "IJ.getFullVersion": 1, "File.getDefaultDir": 1, "Image.copy": 1, "List.getList": 1, "List.setCommands": 1, "Fit.plot": 1, "Fit.logResults": 1, "Fit.showDialog": 1, "Overlay.add": 1, "Overlay.show": 1, "Overlay.hide": 1, "Overlay.remove": 1, "Overlay.clear": 1, "Overlay.measure": 1, "Overlay.flatten": 1, "Overlay.copy": 1, "Overlay.paste": 1, "Property.getSliceLabel": 1, "Roi.getName": 1, "Roi.getDefaultColor": 1, "Roi.getStrokeColor": 1, "Roi.getFillColor": 1, "Roi.getProperties": 1, "Roi.getType": 1, "Roi.getStrokeWidth": 1, "Roi.getGroup": 1, "Roi.getDefaultGroup": 1, "Roi.getGroupNames": 1, "Roi.remove": 1, "Roi.selectNone": 1, "Roi.copy": 1, "Roi.paste": 1, "RoiManager.selected": 1, "Stack.isHyperstack": 1, "Stack.getOrthoViewsID": 1, "Stack.startOrthoViews": 1, "Stack.stopOrthoViews": 1, "String.resetBuffer": 1, "String.copyResults": 1, "String.getResultsHeadings": 1, "Table.allHeadings": 1, "Table.update": 1, "Table.getSelectionStart": 1, "Table.getSelectionEnd": 1, "Table.showHistogramTable": 1, "String.buffer": 1, "String.paste": 1, "toolID": 1 };

/* replace の置換文字列の Java 展開（Matcher.appendReplacement の規則、R30-N24）:
   \ は次の1文字を文字どおりにする（末尾の単独 \ は IllegalArgumentException）。
   $ はグループ参照で、$0 はマッチ全体、$1〜 はグループ（存在しない番号は
   IndexOutOfBoundsException、数字はグループ数を超えない最大まで取り込む）、
   ${名前} は名前付きグループ。$ の後に数字でも ${ でもない文字（$& など）が
   来る場合や、$ が末尾にある場合は IllegalArgumentException でマクロが止まる。
   JS の String.replace の置換規則（$&＝マッチ全体、$$、$` など）とは異なる */
function simJavaReplacement(n, m, line){
  var groupCount = m.length - 1;
  var out = "", i = 0;
  function jerr(detail){
    throw simErr(line || 0, "replace の置換文字列「" + n + "」が不正です（" + detail + "）", "実 ImageJ では Java の置換文字列の規則違反でマクロが止まります。文字どおりの $ は \\$ と書きます（\\ は次の1文字をそのままの意味にします）。");
  }
  while (i < n.length){
    var c = n[i];
    if (c === "\\"){
      if (i + 1 >= n.length) jerr("末尾のバックスラッシュに対応する文字がありません");
      out += n[i + 1]; i += 2; continue;
    }
    if (c === "$"){
      if (i + 1 >= n.length) jerr("$ の後にグループ参照がありません");
      var nx = n[i + 1];
      if (nx === "{"){
        var closeB = n.indexOf("}", i + 2);
        if (closeB < 0) jerr("${ が } で閉じていません");
        var gname = n.slice(i + 2, closeB);
        var gv = m.groups ? m.groups[gname] : undefined;
        if (gv === undefined) jerr("名前付きグループ \"" + gname + "\" がパターンにありません");
        out += gv; i = closeB + 1; continue;
      }
      if (!(nx >= "0" && nx <= "9")) jerr("$ の後は数字か ${名前} でなければなりません");
      var ref = nx.charCodeAt(0) - 48, j = i + 2;
      while (j < n.length && n[j] >= "0" && n[j] <= "9"){
        var cand = ref * 10 + (n[j].charCodeAt(0) - 48);
        if (cand > groupCount) break;
        ref = cand; j++;
      }
      if (ref > groupCount)
        throw simErr(line || 0, "replace の置換文字列で、存在しないグループ $" + ref + " が参照されています", "実 ImageJ では Java の IndexOutOfBoundsException でマクロが止まります。パターンのグループ数を確認してください。");
      var gval = m[ref];
      out += gval == null ? "" : gval;
      i = j; continue;
    }
    out += c; i++;
  }
  return out;
}
/* replace: 1文字なら文字どおり、2文字以上（と空文字列）なら正規表現
   （ij.macro.Functions.replace。1文字経路は置換文字列をそのまま連結し、
   正規表現経路は String.replaceAll で、エラー時は interp.error で止まる） */
function simReplaceStr(s, oldS, newS, line){
  /* R30-N23: 第1引数（と pattern／replacement）も getString 経由で文字列化する */
  var str = simStrArg(s), o = simStrArg(oldS), n = simStrArg(newS);
  if (typeof str !== "string" || typeof o !== "string" || typeof n !== "string") return SIM_UNK;
  s = str;
  /* P-N1（連結以外の成長経路）: 置換は置換文字列を出現回数だけ繰り返す
     ため結果が爆発しうる。出現回数の上限から結果長を見積もり、上限を
     超える場合は実体を作らず未確定値へ倒す。 */
  if (o.length === 1){
    var hits = s.split(o).length - 1;
    if (s.length + hits * (n.length - 1) > SIM_VALUE_LIMIT) return SIM_UNK;
    return s.split(o).join(n);
  }
  /* 正規表現経路は、空マッチで各位置に挿入されうることと、置換文字列中の
     グループ参照がマッチ全体（最大で対象文字列長）へ展開されうることまで
     含めた上限で見積もる（$ を含まない通常の置換では締まった見積もりになる）。 */
  var dollarCount = (n.match(/\$/g) || []).length;
  if (n.length > 0 && s.length + (s.length + 1) * (n.length + dollarCount * s.length) > SIM_VALUE_LIMIT)
    return SIM_UNK;
  /* R30-N24: Java のエラー意味論に合わせる。不正パターンは
     PatternSyntaxException、置換文字列の $ の不正な使い方は
     IllegalArgumentException／IndexOutOfBoundsException で、いずれも
     Functions.replace が interp.error としてマクロを止める。未確定値で
     ごまかしたり JS 式の展開で誤置換したりしない。置換文字列の検査は
     マッチが実際に処理される時点で行われる（マッチが無ければ Java も
     置換文字列を解釈せず、エラーにならない）。 */
  var re;
  try { re = new RegExp(o, "g"); }
  catch (ex) { throw simErr(line || 0, "replace の正規表現パターン「" + o + "」が不正です", "実 ImageJ では Java の PatternSyntaxException でマクロが止まります。パターンの書き方を確認してください。"); }
  var out = "", last = 0, m, guard = 0;
  while ((m = re.exec(s)) !== null){
    out += s.slice(last, m.index);
    out += simJavaReplacement(n, m, line);
    last = m.index + m[0].length;
    if (m[0].length === 0){
      /* 空マッチでは次の1文字をそのまま通して前進する（Matcher.find の前進規則） */
      if (m.index < s.length){ out += s[m.index]; last = m.index + 1; }
      re.lastIndex = m.index + 1;
    }
    if (out.length > SIM_VALUE_LIMIT) return SIM_UNK;
    if (++guard > s.length + 2) break;
  }
  out += s.slice(last);
  return out.length > SIM_VALUE_LIMIT ? SIM_UNK : out;
}
/* ImageJ の数値文字列パース（Tools.parseDouble）: 全体が数値でなければ NaN */
/* ImageJ のバージョン比較（D2）。"1.54p" のように 数値部＋1文字のサフィックスで比べる */
function simVersionCmp(a, b){
  var pa = /^(\d+)\.(\d+)(.*)$/.exec(String(a)), pb = /^(\d+)\.(\d+)(.*)$/.exec(String(b));
  if (!pa || !pb) return null;
  if (+pa[1] !== +pb[1]) return +pa[1] < +pb[1] ? -1 : 1;
  if (+pa[2] !== +pb[2]) return +pa[2] < +pb[2] ? -1 : 1;
  if (pa[3] === pb[3]) return 0;
  return pa[3] < pb[3] ? -1 : 1;
}

/* 画像の空間校正（D1）。setVoxelSize で設定したボクセルサイズを画像ごとに保持する */
function simVoxel(im){ return (im && im.voxel) || [1, 1, 1, "pixels"]; }
function simVoxelAreaScale(im){
  var vx = simVoxel(im);
  if (typeof vx[0] === "number" && typeof vx[1] === "number") return vx[0] * vx[1];
  return SIM_UNK;
}

function simParseDouble(v){
  if (typeof v === "number") return v;
  if (typeof v !== "string") return NaN;
  /* Java の Double.valueOf（Variable.convertToDouble と Tools.parseDouble の実体）:
     前後の空白（U+0020 以下）を取り除き、全体が数値として読めなければ NaN。
     "NaN"／"Infinity"（符号つき可）、16進浮動小数（0x1.8p1）、型サフィックス
     （1.0f／2d）も受理するのが Java の文法。部分一致は一切しない（R30-N21） */
  var s = v.replace(/^[\x00-\x20]+/, "").replace(/[\x00-\x20]+$/, "");
  if (s === "NaN" || s === "+NaN" || s === "-NaN") return NaN;
  if (s === "Infinity" || s === "+Infinity") return Infinity;
  if (s === "-Infinity") return -Infinity;
  var hx = /^([+-]?)0[xX]([0-9a-fA-F]+(?:\.[0-9a-fA-F]*)?|\.[0-9a-fA-F]+)[pP]([+-]?\d+)[fFdD]?$/.exec(s);
  if (hx){
    var hp = hx[2].split("."), hv = parseInt(hp[0] || "0", 16);
    if (hp[1]) hv += parseInt(hp[1], 16) / Math.pow(16, hp[1].length);
    return (hx[1] === "-" ? -1 : 1) * hv * Math.pow(2, parseInt(hx[3], 10));
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFdD]?$/.test(s)) return NaN;
  return Number(s.replace(/[fFdD]$/, ""));
}
/* Functions.java の parseDouble(String)（parseFloat と parseInt の基数10が使う経路）:
   trim の後、最初のスペース（U+0020）で切り捨ててから Tools.parseDouble の
   全体変換へ渡す。Variable の全体変換（R30-N21）とは別規則であり、混同しない
   （例: 暗黙変換では "12 abc" は NaN だが、parseFloat("12 abc") は 12）。R30-N22 */
function simParseFnDouble(v){
  if (simIsUnk(v)) return SIM_UNK;
  if (typeof v === "number") return v;
  if (typeof v !== "string") return SIM_UNK;
  var s = v.replace(/^[\x00-\x20]+/, "").replace(/[\x00-\x20]+$/, "");
  var sp = s.indexOf(" ");
  if (sp >= 0) s = s.slice(0, sp);
  return simParseDouble(s);
}
/* 文字列引数の文字列化（R30-N23）: Functions.java の文字列関数は第1引数を
   getString／getFirstString／getStringArg で読み、Interpreter.getStringTerm が
   数値を文字列化する（整数値は IJ.d2s(value, 0)、それ以外は IJ.d2s(value, 4, 9)
   相当＝ simFmtNum）。数値が誤値 0 や未確定値になることはない */
function simStrArg(v){
  if (typeof v === "string") return v;
  if (typeof v === "number") return simFmtNum(v);
  return SIM_UNK;
}
/* split: ","/";" は空要素を残す正規表現分割、それ以外は区切り文字集合で空要素を捨てる（Functions.split / Tools.split） */
function simSplitStr(s, delim, line){
  if (typeof s !== "string") return SIM_UNK;
  if (typeof delim === "string" && (delim === "," || delim === ";")) return s.split(delim);
  if (typeof delim === "string" && delim.length >= 3 && delim.charAt(0) === "(" && delim.charAt(delim.length - 1) === ")"){
    try { return s.split(new RegExp(delim.slice(1, -1))); } catch (ex) { return SIM_UNK; }
  }
  if (delim === "\n"){ var parts = s.split("\n"); if (parts.length && parts[parts.length - 1] === "") parts.pop(); return parts; }
  var set = (typeof delim === "string" && delim !== "") ? delim : " \t\n\r";
  return s.split("").reduce(function(acc, ch){
    if (set.indexOf(ch) >= 0){ acc.push(""); } else { acc[acc.length - 1] += ch; }
    return acc;
  }, [""]).filter(function(x){ return x !== ""; });
}
function simHist256(img){
  simSyncData(img);
  var hist = new Array(256).fill(0);
  if (!img.buckets) return null;
  img.buckets.forEach(function(b){
    var per = b[2] / (b[1] - b[0] + 1);
    for (var v = b[0]; v <= b[1]; v++) hist[v] += per;
  });
  return hist;
}
function simStats(img){
  simSyncData(img);
  var hist = simHist256(img);
  if (!hist) return null;
  var total = 0, sum = 0, min = null, max = null, i;
  for (i = 0; i < 256; i++){ if (hist[i] > 0){ if (min === null) min = i; max = i; } total += hist[i]; sum += i * hist[i]; }
  if (!total) return null;
  var mean = sum / total, v = 0;
  for (i = 0; i < 256; i++) v += (i - mean) * (i - mean) * hist[i];
  return { area: (typeof img.w === "number" && typeof img.h === "number") ? img.w * img.h : SIM_UNK, mean: mean, std: Math.sqrt(v / total), min: min, max: max };
}
/* R24 共通根是正（バッチ3）: Java の (int) キャスト相当の整数化。
   実 ImageJ（ij.macro.Functions）は寸法・位置・個数・添字などの数値引数を
   (int) へ変換してから使う。(int) は小数部を 0 方向へ切り捨て、NaN は 0、
   ±Infinity は int の最大・最小値になる。切り上げ（Math.ceil 的な要素数化）や
   小数のままの保持、Math.floor（負数で (int) と食い違う）はこの規律に反する。
   対象は実 ImageJ が (int) 変換する引数だけであり、double のまま扱う引数
   （makeRectangle の座標、setThreshold の値、getPixel の補間座標など）は対象外。 */
function simInt(v){
  if (typeof v !== "number") return v;
  if (v !== v) return 0;
  if (v > 2147483647) return 2147483647;
  if (v < -2147483648) return -2147483648;
  return Math.trunc(v);
}
/* putPixel 経由の書き込み値の変換（setPixel と changeValues で共用）。
   実 ImageJ ではどちらの関数も、非 float 画像では値を (int) 切捨て変換して
   ImageProcessor.putPixel へ渡し、ByteProcessor.putPixel／
   ShortProcessor.putPixel が画素型の範囲へクランプする（8bit: 0〜255、
   16bit: 0〜65535）。32bit float は putPixelValue の (float) 化のみで
   範囲変換はないため値をそのまま保持する（float32 への丸め自体は
   モデル化しない）。RGB（24bit）は ColorProcessor.putPixel が (int) 値を
   そのまま保持するため切捨てのみ。数値でない値は変換せずそのまま返す
   （呼び出し側の未確定値チェックが先行する）。 */
function simPutPixelValue(bit, v){
  if (typeof v !== "number") return v;
  if (bit === 8) return Math.min(255, Math.max(0, simInt(v)));
  if (bit === 16) return Math.min(65535, Math.max(0, simInt(v)));
  if (bit === 32) return v;
  return simInt(v);
}
/* R25-N22: ImageJ マクロの数値引数は Variable の数値変換を経て渡されるため、
   数値として読める文字列（"1" や "2" など）も数値として解釈される。配列添字・
   getPixel／setPixel の文字列座標で既に採っている解釈に、substring／charCodeAt／
   indexOf／roiManager("select")／setSlice／Stack.setPosition／getHistogram の
   範囲引数を統一する。
   R30-N21（RG-188 の「読めない文字列は未確定化」裁定を一次情報で置き換え）:
   Variable.java の convertToDouble() は Double.valueOf の全体変換で、変換
   できない文字列は NaN（確定値）を返す。部分パース（前方一致）も未確定化も
   しないため、simNumArg は文字列を simParseDouble（全体変換）経由にし、
   変換できない文字列は NaN を返す。呼び出し側の「数値でなければ未確定」
   判定は、NaN が数値として確定することに追随する（例: abs("abc") は NaN、
   isNaN("abc") は 1、charCodeAt("ABC", "1x") の添字は NaN→(int)変換で 0）。 */
function simNumArg(v){
  if (typeof v !== "string") return v;
  return simParseDouble(v);
}
/* R26-N9／N10: RG-188 の統一が届いていなかった残存表面を一掃する。数値引数を
   取る全関数・全引数位置（d2s の両引数、parseInt の基数、setResult／getResult／
   getResultLabel の行、setMinAndMax／setThreshold の値、String.pad の桁数、
   fromCharCode の各値、Math 系・三角関数・isNaN、random の seed、getHistogram
   の nBins、setVoxelSize の寸法、makeRectangle／makeOval／makeLine／makePolygon
   の座標、getPixel／setPixel／changeValues の座標と値）を simNumArg 経由に統一
   した。実 ImageJ ではこれらはすべて getExpression()／getArg() で読み取られ、
   Variable.getValue() が文字列を数値へ変換する（Functions.java の d2s＝
   IJ.d2s(getFirstArg(), (int)getLastArg())、parseInt の radix＝
   (int)interp.getExpression()、setMinAndMax＝getFirstArg／getNextArg、
   fromCharCode＝(int)interp.getExpression() の繰り返し、math／math2＝
   getArg／getFirstArg／getLastArg）。数値として読めない文字列の扱いは
   R30-N21 で全体変換＋NaN 確定に置き換えられた（simNumArg の注記を参照）。 */
/* R7-187: ROI の外接矩形は Roi.getBounds() の整数矩形（java.awt.Rectangle）。
   始点は切り捨て（floor）、終端は端点を含むため切り上げ（ceil）し、
   幅・高さは終端−始点。線分では両端点を含む（(10,10)-(0,0) なら 0,0,11,11）。
   保持している ROI 自体は実物どおり double のまま（makeRectangle の座標は
   Functions.java でも double で保持される）で、整数化は外接矩形の取得時に行う */
function simRoiIntBounds(roi){
  if (!roi || typeof roi.x !== "number" || typeof roi.y !== "number" || typeof roi.w !== "number" || typeof roi.h !== "number") return null;
  var x0 = Math.floor(Math.min(roi.x, roi.x + roi.w)), y0 = Math.floor(Math.min(roi.y, roi.y + roi.h));
  var x1 = Math.ceil(Math.max(roi.x, roi.x + roi.w)), y1 = Math.ceil(Math.max(roi.y, roi.y + roi.h));
  var w = x1 - x0, h = y1 - y0;
  /* 直線（Line）の外接矩形は両端点の画素を含む（(10,10)-(0,0) なら幅 11）。
     端点が整数のときだけ +1 する（小数の端点は実測対象外のため範囲式のまま） */
  if (roi.type === "line" && roi.x2 !== undefined && typeof roi.x2 === "number" && typeof roi.y2 === "number"){
    if (Number.isInteger(roi.x) && Number.isInteger(roi.x2)) w += 1;
    if (Number.isInteger(roi.y) && Number.isInteger(roi.y2)) h += 1;
  }
  return [x0, y0, w, h];
}
function simBuiltin(S, e, args, refs, H){
  var name = e.name, line = e.line, step = H.step, warn = H.warn;
  if (["setPixel","setResult","setThreshold","setAutoThreshold","setSlice","Stack.setPosition","rename","makeRectangle","makeOval","makeLine","makePolygon","makeSelection","setMinAndMax","newImage","changeValues"].includes(name) && args.some(simIsUnk))
    throw simErr(line, "未確認：" + name + " の状態変更引数が未確定です", "変更箇所や結果を推測して後続を実行しません。");
  var img = function(){ return H.img(); };
  var needImg = function(what){ return H.needImg(line, what); };
  var f0 = funcByName(name);
  function descStep(extra){
    step(line, name + "：" + (f0 ? f0.desc.split("。")[0] + "。" : "組み込みの処理を実行します。") + (extra || ""));
  }
  switch (name){
    case "print": {
      /* P-N2: Log 出力も表示専用なので、長い値は省略記法つきで切り詰める */
      var txt = simTrunc(args.map(function(a){ return simFmt(a); }).join(" "));
      if (S.log.length < 200){ S.log.push(txt); S.logLines.push(line); }
      else if (S.log.length === 200){ S.log.push("（Log 出力が200行を超えたため、以降は省略します）"); S.logLines.push(0); }
      step(line, "Log に「" + txt + "」と出力します");
      return SIM_UNK;
    }
    case "run": return simRunCmd(S, args.length ? args[0] : "", args.length > 1 ? args[1] : "", line, H);
    case "getTitle": { var im = needImg("getTitle()"); step(line, "画像のタイトル「" + im.title + "」を取得します"); return im.title; }
    case "nSlices": { if (e.args.length) throw simErr(line, "nSlices の引数の数が違います", "nSlices は定義済み変数で、引数は取りません（括弧も省略できます）。ImageJ では引数つきの呼び出しはエラーになり止まります。"); var imN = img(); return imN ? imN.slices : 0; }
    /* R25-N20: nImages／nSlices／nResults は引数を取らない定義済み変数（括弧の
       有無だけが任意）。引数つき呼び出しは実 ImageJ ではエラーになるため、
       黙って受理して値を返さない。 */
    case "nImages": if (e.args.length) throw simErr(line, "nImages の引数の数が違います", "nImages は定義済み変数で、引数は取りません（括弧も省略できます）。ImageJ では引数つきの呼び出しはエラーになり止まります。"); return S.images.length;
    case "nResults": if (e.args.length) throw simErr(line, "nResults の引数の数が違います", "nResults は定義済み変数で、引数は取りません（括弧も省略できます）。ImageJ では引数つきの呼び出しはエラーになり止まります。"); return S.results.length;
    case "PI": return Math.PI;
    case "Array.copy": return Array.isArray(args[0]) ? args[0].slice() : SIM_UNK;
    case "getWidth": { var im2 = needImg("getWidth()"); step(line, "画像の幅 " + (typeof im2.w === "number" ? im2.w + " px" : "（不明）") + " を取得します"); return typeof im2.w === "number" ? im2.w : SIM_UNK; }
    case "getHeight": { var im3 = needImg("getHeight()"); step(line, "画像の高さ " + (typeof im3.h === "number" ? im3.h + " px" : "（不明）") + " を取得します"); return typeof im3.h === "number" ? im3.h : SIM_UNK; }
    case "getImageID": { var imID = needImg("getImageID()"); step(line, "画像ID " + imID.__ijid + " を取得します（この画像に固有の番号で、他の画像を閉じても変わりません）"); return imID.__ijid; }
    case "bitDepth": { var im4 = needImg("bitDepth()"); step(line, "ビット深度 " + im4.bit + " を取得します"); return im4.bit; }
    case "isOpen": {
      var found = false;
      /* R25-N15: 数値引数は simInt 切捨て後の ID で照合されるため、説明も変換前の
         生引数ではなく、照合に使われた変換後の ID（解決できればタイトルも）で
         引用する（setSlice／setPixel／selectImage の説明と揃える）。 */
      var openDesc = "画像「" + simFmt(args[0]) + "」";
      if (typeof args[0] === "string") found = S.images.some(function(x){ return x.title === args[0]; });
      else if (typeof args[0] === "number"){
        var iid = simInt(args[0]);
        /* R7-99: 負数は安定 ID、正数は1始まりの位置で解決する（selectImage と同じ規則） */
        var oidx = iid < 0 ? S.imgIndexById(iid) : iid - 1;
        found = oidx >= 0 && oidx < S.images.length;
        openDesc = "画像 ID " + iid + (found && S.images[oidx] ? "（「" + S.images[oidx].title + "」）" : "");
      }
      step(line, openDesc + "が開かれているか → " + (found ? "開かれています" : "開かれていません"));
      return found ? 1 : 0;
    }
    case "selectImage": {
      var a = args[0], idx = -1;
      /* R24-N5: Functions.java は id = (int)getExpression() と切捨て変換してから
         画像を探す。小数・NaN のまま添字にすると S.images[1.5] のような
         undefined アクセスになり、ホスト例外（Cannot read properties of
         undefined）が学習者へ漏れて全パスが失われていた。変換後の ID で
         存在しない場合は、従来どおり「存在しない画像」のマクロエラーで止める
         （NaN は (int) 変換で 0 になり、ID 0 の画像はないためエラーになる）。
         変換後に実在する ID（例: 1.5→1）は実 ImageJ どおりその画像を選ぶ。 */
      /* R7-99: 負数は画像に固有の安定 ID（getImageID が返す値）で解決する。
         配列位置から逆算すると、他の画像を閉じた後に生存画像を選べなくなる。
         正数は従来どおり1始まりの位置 */
      if (typeof a === "number"){ var aid = simInt(a); idx = aid > 0 ? aid - 1 : S.imgIndexById(aid); }
      else if (typeof a === "string"){ idx = S.images.findIndex(function(x){ return x.title === a; }); }
      if (idx < 0 || idx >= S.images.length) throw simErr(line, "selectImage で、存在しない画像が指定されています", "開いている画像は " + S.images.length + " 枚です。番号（1始まり）か画像ID（負数）を確認してください。");
      S.active = idx;
      step(line, "画像「" + S.images[idx].title + "」をアクティブにします");
      return SIM_UNK;
    }
    case "selectWindow": {
      var ix = S.images.findIndex(function(x){ return x.title === args[0]; });
      if (ix < 0){ warn(line, "ウィンドウ「" + simFmt(args[0]) + "」が見つかりません", "結果表や Log など画像以外のウィンドウの可能性もあります。モデルでは画像だけを対象にしています。"); return SIM_UNK; }
      S.active = ix; step(line, "ウィンドウ「" + args[0] + "」を前に出します"); return SIM_UNK;
    }
    case "open": {
      if (simIsUnk(args[0]) || !Object.prototype.hasOwnProperty.call(S.files, args[0])) throw simErr(line, "未確認：モデルに画像ファイルがありません", "存在・寸法・ビット深度は推測しません。");
      var path = String(args[0]), base = path.split(/[\\/]/).pop(), file = S.files[path];
      if (!file || ![file.w,file.h,file.bit,file.channels,file.slices,file.frames].every(Number.isFinite)) throw simErr(line, "未確認：モデル画像のメタデータが不足しています", "w / h / bit / channels / slices / frames を指定してください。");
      var nim = { ...structuredClone(file), title:file.title || base, slice:1, buckets:file.buckets || null, thr:null, mapOps:[], spatial:false, pix:structuredClone(file.pix || {}), writtenPix:file.writtenPix ? structuredClone(file.writtenPix) : {}, kind:"モデルファイルから開いた画像" };
      nim.__ijid = S.newImgId(); /* R7-99: 開いた画像にも安定 ID を割り当てる */
      S.images.push(nim); S.active = S.images.length - 1;
      step(line, "明示したモデルファイル「" + base + "」を開きます。実ファイルは操作しません");
      return SIM_UNK;
    }
    case "close": {
      /* R26-N11: Functions.java の close() は引数を getString() でパターンとして
         読み、WildcardMatch（大文字小文字を区別しない、* と ? がワイルドカード）
         でタイトルが一致する画像をすべて閉じる。引数なし＝最前面の画像だけを
         閉じる。パターン "\\Others" は最前面以外の全画像を閉じる。どの画像にも
         一致しない場合は何も閉じない。数値引数は getString() の読み取り規則で
         文字列化されてパターンになる（例: close(99) はタイトル "99" のパターン
         となり、通常は一致せず何も閉じない）。第2引数 "keep" は変更済み画像を
         閉じずに残す指定だが、このモデルは画像の変更状態を持たないため対象は
         変わらない。画像以外のウィンドウ（Results 等）はモデル外のため対象外。 */
      if (!args.length){
        var im5 = img();
        if (!im5){ warn(line, "close() ですが、開いている画像がありません", ""); return SIM_UNK; }
        step(line, "画像「" + im5.title + "」を閉じます（保存の確認は出ない前提です）");
        S.images.splice(S.active, 1);
        if (S.active >= S.images.length) S.active = S.images.length - 1;
        return SIM_UNK;
      }
      if (simIsUnk(args[0])){ step(line, "close のパターンが実行時に決まるため、閉じる画像は特定できません"); return SIM_UNK; }
      var pattern = typeof args[0] === "string" ? args[0] : simFmt(args[0]);
      var frontIdx = S.active, frontImg = frontIdx >= 0 ? S.images[frontIdx] : null;
      var others = pattern === "\\Others";
      var patRe = null;
      if (!others){
        var patEsc = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
        patRe = new RegExp("^" + patEsc + "$", "i");
      }
      var closedTitles = [];
      S.images = S.images.filter(function(im, i){
        var kill = others ? i !== frontIdx : patRe.test(im.title);
        if (kill) closedTitles.push(im.title);
        return !kill;
      });
      if (!closedTitles.length){
        step(line, "パターン「" + pattern + "」に一致する画像がないため、何も閉じません");
        return SIM_UNK;
      }
      if (frontImg && S.images.indexOf(frontImg) >= 0){
        /* 最前面が残った場合はその画像が最前面のまま（Functions.java も前面画像を選び直す） */
        S.active = S.images.indexOf(frontImg);
      } else if (S.active >= S.images.length){
        /* 最前面が閉じられた場合は、従来の無引数形と同じく同じ位置（なければ末尾）をアクティブにする */
        S.active = S.images.length - 1;
      }
      step(line, (others ? "最前面以外の画像" : "パターン「" + pattern + "」に一致する画像") + "（" + closedTitles.map(function(t){ return "「" + t + "」"; }).join("、") + "）を閉じます（保存の確認は出ない前提です）");
      return SIM_UNK;
    }
    case "saveAs": {
      /* 保存先の確定チェックと画像の存在確認を、「保存します」と断定するステップより
         先に行う。未確定なら未確認の停止ステップだけが出る（NX-N13） */
      if (simIsUnk(args[1]) || typeof args[1] !== "string") throw simErr(line, "未確認：保存先のパスが未確定です", "モデルに保存先を明示してください。");
      var isResultsSave = String(args[0]).toLowerCase() === "results";
      var saveImg = isResultsSave ? null : needImg("saveAs");
      if (isResultsSave) step(line, "結果表（" + S.results.length + " 行）を「" + simFmt(args[1]) + "」に保存します");
      else step(line, "画像を " + simFmt(args[0]) + " 形式で「" + simFmt(args[1]) + "」に保存します（元の画像データは変わりません）");
      if (isResultsSave) S.files[args[1]] = {kind:"unknown",source:"測定表の保存内容（整形は未確認）"};
      else { S.files[args[1]]={...saveImg,mapOps:[]}; }
      return SIM_UNK;
    }
    case "getDirectory": {
      var gk = typeof args[0] === "string" ? args[0] : "";
      step(line, "フォルダのパスを取得します。モデルに明示していない選択結果は未確定です");
      return Object.prototype.hasOwnProperty.call(S.directories,gk) ? S.directories[gk] : SIM_UNK;
    }
    case "getFileList": {
      step(line, "明示したモデルフォルダの一覧を取得します。モデルにない実一覧は未確定です");
      if (simIsUnk(args[0]) || typeof args[0] !== "string") return SIM_UNK;
      /* R7-91: 実 ImageJ 1.54p の getFileList は、フォルダ直下の項目のうち
         "." で始まる名前と "Thumbs.db" を除外し、サブフォルダには末尾に
         "/" を付けて含める。モデルでそのフォルダが実在すると言えるのは、
         directories の値として明示されているか、files のパスの親になって
         いる場合だけ（どちらでもなければ従来どおり未確定） */
      var dirArg = args[0].endsWith("/") ? args[0] : args[0] + "/";
      var dirKnown = Object.values(S.directories).includes(dirArg) || Object.keys(S.files).some(function(p){ return p.startsWith(dirArg); });
      if (!dirKnown) return SIM_UNK;
      var names = [], seenDir = Object.create(null);
      Object.keys(S.files).forEach(function(p){
        if (!p.startsWith(dirArg)) return;
        var rest = p.slice(dirArg.length);
        if (!rest) return;
        var slash = rest.indexOf("/");
        if (slash >= 0){
          var sub = rest.slice(0, slash + 1);
          if (!seenDir[sub]){ seenDir[sub] = 1; names.push(sub); }
        } else names.push(rest);
      });
      /* directories の値として明示されたサブフォルダ（中身のファイルが
         モデルに無い空フォルダ）も一覧に含める */
      Object.values(S.directories).forEach(function(dv){
        if (typeof dv === "string" && dv.startsWith(dirArg) && dv !== dirArg){
          var rest2 = dv.slice(dirArg.length);
          if (rest2 && !rest2.slice(0, -1).includes("/")){
            var sub2 = rest2.endsWith("/") ? rest2 : rest2 + "/";
            if (!seenDir[sub2]){ seenDir[sub2] = 1; names.push(sub2); }
          }
        }
      });
      return names.filter(function(n){ return !n.startsWith(".") && n !== "Thumbs.db"; });
    }
    case "getVersion": step(line, "モデルで指定したバージョンを読みます。未指定なら未確定です"); return S.runtime.version ?? SIM_UNK;
    case "getArgument": step(line, "モデルで指定したマクロ引数を読みます。未指定なら未確定です"); return S.runtime.argument ?? SIM_UNK;
    case "requires": {
      /* D2: 実行時バージョンと要件を比較し、不足すればマクロを中止する（実 ImageJ の挙動） */
      var reqV = args[0], curV = S.runtime.version;
      if (typeof reqV === "string" && typeof curV === "string"){
        var cmpV = simVersionCmp(curV, reqV);
        if (cmpV !== null && cmpV < 0)
          throw simErr(line, "ImageJ のバージョンが不足しています（必要: " + reqV + "、現在: " + curV + "）", "requires は、現在のバージョンが必要なバージョンより古い場合、メッセージを表示してマクロを中止します。");
      }
      step(line, "ImageJ のバージョン要件 " + simFmt(args[0]) + " を確認します" + (typeof curV === "string" ? "（現在のバージョン " + curV + " で要件を満たします）" : ""));
      return SIM_UNK;
    }
    case "exit": step(line, "マクロはここで終了します" + (args[0] ? "（メッセージ：" + simFmt(args[0]) + "）" : "")); S.halt = true; throw { __halt: 1 };
    case "eval": {
      /* R7-88: 動的実行はモデル範囲外のため未対応として名指し停止する。
         ただし引数自体が未確定のときは、他の未対応関数と同じく未確定として扱う */
      if (args.some(simIsUnk)) return SIM_UNK;
      throw simErr(line, "未対応：eval はモデルで未対応です", "文字列として組み立てたマクロコードの動的実行はモデル化していません。内側のコードの出力や状態変化は生成しません。実 ImageJ では eval の中身もその場で実行されます。");
    }
    case "call": step(line, "Java の機能を呼び出します（内容の説明は省略します）"); return SIM_UNK;
    case "waitForUser": step(line, "ダイアログでユーザの操作を待ち、一時停止します"); return SIM_UNK;
    case "showMessage": step(line, "メッセージ「" + simFmt(args[args.length - 1]) + "」を表示して止まります"); return SIM_UNK;
    case "showStatus": step(line, "ステータスバーに「" + simFmt(args[0]) + "」と表示します"); return SIM_UNK;
    case "showProgress": step(line, "進捗バーを " + simFmt(args[0]) + " の割合で表示します"); return SIM_UNK;
    case "setBatchMode": {
      /* RA-10: 文字列形式（"show" / "hide" / "exit and display"）も実 ImageJ の仕様どおり扱う */
      var bm = args[0];
      if (typeof bm === "string"){
        var bml = bm.toLowerCase();
        if (bml === "hide"){ S.batch = true; step(line, "画像を表示せずに処理します（setBatchMode(\"hide\")）"); return SIM_UNK; }
        if (bml === "show"){ S.batch = false; step(line, "隠れていた画像を表示します（setBatchMode(\"show\")）"); return SIM_UNK; }
        if (bml === "exit and display"){ S.batch = false; step(line, "隠れていた画像を表示してバッチモードを抜けます（setBatchMode(\"exit and display\")）"); return SIM_UNK; }
        step(line, "setBatchMode の引数「" + bm + "」は既知の形式（true / false / \"show\" / \"hide\" / \"exit and display\"）ではありません");
        return SIM_UNK;
      }
      S.batch = !!H.truthy(bm);
      step(line, "バッチモードを " + (S.batch ? "オン（画面を描かず高速に処理）" : "オフ（通常表示）") + " にします");
      return SIM_UNK;
    }
    case "setOption": step(line, "オプション「" + simFmt(args[0]) + "」を設定します"); return SIM_UNK;
    case "updateResults": step(line, "結果表の表示を更新します"); return SIM_UNK;
    case "newArray": {
      /* R24-N19: Functions.java の newArray() は単一数値引数を
         size = (int)array[0].getValue() と切捨て変換し、size<0 では
         interp.error("Negative array size") で止める。切り上げて要素を
         捏造したり、負サイズを黙って空配列にしたりしない。 */
      if (args.length === 1 && typeof args[0] === "number"){
        var sz = simInt(args[0]);
        if (sz < 0) throw simErr(line, "newArray のサイズ（" + sz + "）が負です", "ImageJ では \"Negative array size\" エラーになり止まります。要素数は 0 以上で指定してください。");
        /* P-N1: 要素数が上限を超える配列は実体を作らず未確定値へ倒す */
        if (sz > SIM_VALUE_LIMIT){ step(line, "要素数 " + sz + " の配列は大きすぎるため、内容は未確定として扱います"); return SIM_UNK; }
        var arr = []; for (var i = 0; i < sz; i++) arr.push(0); step(line, "要素数 " + sz + " の配列（中身はすべて 0）を作ります"); return arr;
      }
      step(line, "配列 " + simFmt(args) + " を作ります"); return args.slice();
    }
    case "Array.sort": {
      var ar = args[0];
      /* R25-N21: 実 ImageJ の Array.sort（Functions.java の sortArray）は配列変数を
         要求し（getArray）、非配列ではエラーで止まる。Array.getStatistics と同じく
         原因を名指して止め、入力を「ソート結果」としてそのまま返さない。
         値が未確定のときは従来どおり未確定として扱う。 */
      if (simIsUnk(ar)) return SIM_UNK;
      if (!Array.isArray(ar))
        throw simErr(line, "Array.sort の引数が配列ではありません", "Array.sort は配列変数を並べ替える関数です。数値や文字列そのものは並べ替えられません。ImageJ ではここでエラーになり止まります。");
      /* R7-89: sortArray は単独配列でも、数値要素と文字列要素が混在していれば
         interp.error("Mixed strings and numbers") で止める。混在の判定は
         全要素を見て行う（先頭要素の型だけで決めない） */
      function simArrMixed(a){
        var hasNum = false, hasStr = false;
        for (var mi = 0; mi < a.length; mi++){
          if (typeof a[mi] === "number") hasNum = true;
          else if (typeof a[mi] === "string") hasStr = true;
        }
        return hasNum && hasStr;
      }
      if (simArrMixed(ar))
        throw simErr(line, "Array.sort の配列に数値と文字列が混在しています", "ImageJ では \"Mixed strings and numbers\" エラーになり止まります。並べ替える配列は、数値だけか文字列だけにしてください。");
      /* R7-90: sortArray は後続の引数をすべて「同じ順序で並べ替える並行配列」
         として読み取る（3個以上の配列も有効な形式）。全配列が配列変数で、
         先頭と同じ長さでなければならない */
      var parallels = [];
      for (var pai = 1; pai < args.length; pai++){
        if (simIsUnk(args[pai])) return SIM_UNK;
        if (!Array.isArray(args[pai]))
          throw simErr(line, "Array.sort の第" + (pai + 1) + "引数が配列ではありません", "同時に並べ替える配列も、配列変数でなければなりません。ImageJ ではここでエラーになり止まります。");
        if (args[pai].length !== ar.length)
          throw simErr(line, args.length === 2 ? "Array.sort の2つの配列の長さが違います" : "Array.sort の配列の長さが違います", "同時に並べ替える配列同士は同じ長さでなければなりません（Functions.java の \"Arrays must have same length\"）。");
        parallels.push(args[pai]);
      }
      /* 文字列は大文字小文字を区別しない順序（String.CASE_INSENSITIVE_ORDER） */
      function cmpIJ(x, y){
        if (typeof x === "string" && typeof y === "string"){ var a = x.toLowerCase(), b = y.toLowerCase(); return a < b ? -1 : a > b ? 1 : 0; }
        return x < y ? -1 : x > y ? 1 : 0;
      }
      var order = ar.map(function(v, i){ return i; });
      order.sort(function(p, q){ return cmpIJ(ar[p], ar[q]); });
      var sortedFirst = order.map(function(i){ return ar[i]; });
      sortedFirst.forEach(function(v, i){ ar[i] = v; });
      parallels.forEach(function(pa){
        var sortedPa = order.map(function(i){ return pa[i]; });
        sortedPa.forEach(function(v, i){ pa[i] = v; });
      });
      step(line, parallels.length ? "配列を小さい順に並べ替え、他の " + parallels.length + " 個の配列も同じ順序で並べ替えます" : "配列を小さい順に並べ替えます");
      return ar;
    }
    case "Array.getStatistics": {
      var ga = args[0];
      /* D13: 空配列では公式どおり min=+∞ / max=-∞ / 平均・標準偏差=NaN を変数へ書き込む。
         数値でない要素を含む配列は「真の原因」を示して止める */
      if (simIsUnk(ga)){ step(line, "Array.getStatistics：配列が実行時に決まるため、統計は計算できません"); return SIM_UNK; }
      if (Array.isArray(ga) && ga.length === 0){
        if (refs[1]) writeRef(S, refs[1], Infinity);
        if (refs[2]) writeRef(S, refs[2], -Infinity);
        if (refs[3]) writeRef(S, refs[3], NaN);
        if (refs[4]) writeRef(S, refs[4], NaN);
        step(line, "配列が空のため、最小は Infinity、最大は -Infinity、平均と標準偏差は NaN が変数に入ります（ImageJ の配列統計の定義どおり）");
        return SIM_UNK;
      }
      if (!Array.isArray(ga) || ga.some(function(x){ return typeof x !== "number"; }))
        throw simErr(line, "Array.getStatistics の引数が数値の配列ではありません", "統計を計算するには、すべての要素が数値の配列が必要です。文字列などを含む配列では計算できません。");
      var gmn = Math.min.apply(null, ga), gmx = Math.max.apply(null, ga);
      var gsum = ga.reduce(function(a, b){ return a + b; }, 0), gmean = gsum / ga.length;
      var gsum2 = ga.reduce(function(a, b){ return a + b * b; }, 0);
      var gsd = Math.sqrt(((ga.length * gsum2 - gsum * gsum) / ga.length) / (ga.length - 1.0));
      if (refs[1]) writeRef(S, refs[1], gmn);
      if (refs[2]) writeRef(S, refs[2], gmx);
      if (refs[3]) writeRef(S, refs[3], gmean);
      if (refs[4]) writeRef(S, refs[4], gsd);
      step(line, "配列の統計（最小 " + simFmt(gmn) + "、最大 " + simFmt(gmx) + "、平均 " + simFmt(gmean) + "、標準偏差 " + simFmt(gsd) + "）を変数に入れます");
      return SIM_UNK;
    }
    case "lengthOf": {
      /* R7-31（一次情報で裁定）: Functions.java の lengthOf() は文字列定数／
         文字列関数／変数（文字列値または配列）だけを受理し、数値は
         default 分岐で interp.error("String or array expected") になる。
         数値変数も Variable.getString() が null を返すため同エラー。
         他の文字列関数（startsWith 等、getString 系で文字列化が正）と違い、
         lengthOf だけは数値を文字列化しない。未確定値は従来どおり未確定 */
      if (typeof args[0] === "string" || Array.isArray(args[0])) return args[0].length;
      if (typeof args[0] === "number")
        throw simErr(line, "lengthOf には文字列か配列が必要です（数値が渡されています）", "ImageJ では \"String or array expected\" エラーになり止まります。数値の文字数が要る場合は、先に d2s や toString で文字列へ変換してください。");
      return SIM_UNK;
    }
    /* R30-N23: 文字列関数の第1引数は getString 系で文字列化される（simStrArg）。
       数値を渡しても誤値 0 や未確定にはならず、文字列化して処理する */
    case "lastIndexOf": { var li0 = simStrArg(args[0]), li1 = simStrArg(args[1]); return (typeof li0 === "string" && typeof li1 === "string") ? li0.lastIndexOf(li1) : SIM_UNK; }
    case "trim": { var tr0 = simStrArg(args[0]); return typeof tr0 === "string" ? tr0.replace(/^[\x00-\x20]+/, "").replace(/[\x00-\x20]+$/, "") : SIM_UNK; } /* Java の String.trim（U+0020 以下を除去） */
    case "toLowerCase": { var tl0 = simStrArg(args[0]); return typeof tl0 === "string" ? tl0.toLowerCase() : SIM_UNK; }
    case "toUpperCase": { var tu0 = simStrArg(args[0]); return typeof tu0 === "string" ? tu0.toUpperCase() : SIM_UNK; }
    case "charCodeAt": {
      /* D7: 位置が範囲外なら NaN を返さずエラーで止める（実 ImageJ の checkIndex の挙動） */
      /* R25-N22: 位置の文字列数値（"1" など）は simNumArg で数値として解釈する */
      /* R30-N23: 第1引数の数値は文字列化する。R30-N21: 位置の変換できない文字列は
         NaN になり、(int) 変換で 0 になる（charCodeAt("ABC", "1x") は 'A'＝65） */
      var cs0 = simStrArg(args[0]);
      if (typeof cs0 !== "string" || typeof simNumArg(args[1]) !== "number") return SIM_UNK;
      var cix = simInt(simNumArg(args[1]));
      if (cix < 0 || cix >= cs0.length)
        throw simErr(line, "charCodeAt の位置（" + cix + "）が文字列の長さ（" + cs0.length + "）の範囲外です", "位置は 0〜" + (cs0.length - 1) + " で指定します。ImageJ ではここでエラーになり止まります。");
      return cs0.charCodeAt(cix);
    }
    case "fromCharCode": {
      /* R24-N21: Functions.java の fromCharCode() は引数をすべてループ処理し、
         各値を (int) 切捨て変換したうえで、0〜65535 の範囲外では
         interp.error("Value (...) out of 0-65535 range") で止める。
         2つ目以降を捨てたり、範囲外を黙ってラップしたりしない。 */
      var fccArgs = args.map(function(x){ return simNumArg(x); }); /* R26-N10: 文字コードの文字列数値も数値として解釈する */
      if (fccArgs.some(function(x){ return typeof x !== "number"; })) return SIM_UNK;
      var fcc = "";
      for (var fi = 0; fi < fccArgs.length; fi++){
        var fv = simInt(fccArgs[fi]);
        if (fv < 0 || fv > 65535) throw simErr(line, "fromCharCode の値（" + fv + "）が 0〜65535 の範囲外です", "Unicode 値は 0〜65535 で指定します。ImageJ ではここでエラーになり止まります。");
        fcc += String.fromCharCode(fv);
      }
      return fcc;
    }
    case "indexOf": { var io0 = simStrArg(args[0]), io1 = simStrArg(args[1]); if (typeof io0 !== "string" || typeof io1 !== "string") return SIM_UNK; /* D-R9-2: 関数形もメソッド形と同じく、開始位置が明示された場合は実 ImageJ の checkIndex（0〜長さ−1）が適用され範囲外はエラー */ var iof = args.length > 2 && typeof simNumArg(args[2]) === "number" ? simInt(simNumArg(args[2])) : null; if (iof !== null && (iof < 0 || iof > io0.length - 1)) throw simErr(line, "indexOf の開始位置（" + iof + "）が文字列の範囲（0〜" + (io0.length - 1) + "）を超えています", "実 ImageJ では \"Index (" + iof + ") is outside of the 0-" + (io0.length - 1) + " range\" エラーになり止まります。"); return io0.indexOf(io1, iof === null ? 0 : iof); }
    case "substring": {
      args[0] = simStrArg(args[0]); /* R30-N23: 第1引数の数値は文字列化する */
      if (typeof args[0] !== "string") return SIM_UNK;
      /* R25-N22: 開始・終了位置の文字列数値（"1" など）は simNumArg で数値として
         解釈する。型で弾いて「範囲超過」という虚偽の原因を表示しない。 */
      var sb = args[0], bi = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : args[1], bj = args.length > 2 ? (typeof simNumArg(args[2]) === "number" ? simInt(simNumArg(args[2])) : args[2]) : sb.length;
      /* D-R8-4: 開始位置>終了位置は長さ超過とは原因が違うため分ける
         （実 ImageJ は "beginIndex>endIndex" エラー。メソッド形と同一方針。
         符号条件なしで範囲検査より先に判定する点も Functions.substring の
         検査順序どおり。フィニッシャー検証で拡張） */
      if (typeof bi === "number" && typeof bj === "number" && bj < bi)
        throw simErr(line, "substring の範囲（" + bi + "〜" + bj + "）は開始位置が終了位置より後になっています", "実 ImageJ では \"beginIndex>endIndex\" エラーになり止まります。開始位置が終了位置以下になるよう直してください。");
      if (typeof bi !== "number" || typeof bj !== "number" || bi < 0 || bj < bi || bj > sb.length)
        throw simErr(line, "substring の範囲（" + bi + "〜" + bj + "）が文字列の長さ（" + sb.length + "）を超えています", "ImageJ ではここでエラーになり止まります。lengthOf で長さを確認してください。");
      return sb.substring(bi, bj);
    }
    case "startsWith": { var sw0 = simStrArg(args[0]), sw1 = simStrArg(args[1]); if (typeof sw0 !== "string" || typeof sw1 !== "string") return SIM_UNK; return sw0.indexOf(sw1) === 0 ? 1 : 0; }
    case "endsWith": { var ew0 = simStrArg(args[0]), ew1 = simStrArg(args[1]); if (typeof ew0 !== "string" || typeof ew1 !== "string") return SIM_UNK; return (ew1 === "" || ew0.slice(-ew1.length) === ew1) ? 1 : 0; }
    case "replace": return simReplaceStr(args[0], args[1], args[2], line);
    case "split": return simSplitStr(simStrArg(args[0]), args.length > 1 ? simStrArg(args[1]) : undefined, line);
    case "parseInt": {
      /* D12: 基数指定時は Java の Integer.parseInt と同じ厳密な変換（全体が数字でなければ NaN）。
         基数が 2〜36 の範囲外なら ImageJ は 10 として扱う */
      if (simIsUnk(args[0])) return SIM_UNK;
      if (typeof args[0] !== "string" && typeof args[0] !== "number") return SIM_UNK;
      var ps = String(args[0]), radix = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : 10; /* R26-N9: 基数の文字列数値も数値として解釈する（Functions.java は (int)getExpression() で読む） */
      if (radix !== 10){
        if (radix < 2 || radix > 36) radix = 10;
        else {
          var pm = /^([+-]?)([0-9a-zA-Z]+)$/.exec(ps);
          if (!pm) return NaN;
          var pval = 0, pdigits = pm[2].toLowerCase();
          for (var pi = 0; pi < pdigits.length; pi++){
            var pdv = parseInt(pdigits[pi], 36);
            if (pdv >= radix) return NaN;
            pval = pval * radix + pdv;
          }
          return pm[1] === "-" ? -pval : pval;
        }
      }
      /* R30-N22: 基数10では Functions.parseDouble の「空白で切る」規則が入る */
      var pd = typeof args[0] === "string" ? simParseFnDouble(args[0]) : simParseDouble(ps);
      return isNaN(pd) ? NaN : Math.round(pd);
    }
    /* R30-N22: parseFloat は Functions.parseDouble（空白で切って全体変換）。
       暗黙の全体変換（simParseDouble）とは別経路で、"12 abc" は 12 になる */
    case "parseFloat": return simParseFnDouble(args[0]);
    case "d2s": {
      /* R26-N9／N10: Functions.java の d2s は IJ.d2s(getFirstArg(), (int)getLastArg())
         で、値・桁数の両方が数値として読み取られる。文字列数値も数値として解釈する */
      var dv = simNumArg(args[0]);
      if (typeof dv !== "number") return SIM_UNK;
      if (dv !== dv) return "NaN";
      if (!isFinite(dv)) return dv > 0 ? "Infinity" : "-Infinity";
      var dpc = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : 0;
      if (dpc < 0) return simSci2(dv, Math.min(9, -dpc)); /* 負の桁数は指数表記（sf[|dpc|]、上限9桁）になる（IJ.d2s） */
      dpc = Math.min(9, dpc); /* 小数部の上限は9桁 */
      return simFmtFixed(dv, dpc, dpc === 0);
    }
    case "abs": return typeof simNumArg(args[0]) === "number" ? Math.abs(simNumArg(args[0])) : SIM_UNK;
    case "floor": return typeof simNumArg(args[0]) === "number" ? Math.floor(simNumArg(args[0])) : SIM_UNK;
    case "round": return typeof simNumArg(args[0]) === "number" ? Math.round(simNumArg(args[0])) : SIM_UNK;
    case "sqrt": return typeof simNumArg(args[0]) === "number" ? Math.sqrt(simNumArg(args[0])) : SIM_UNK;
    case "pow": return typeof simNumArg(args[0]) === "number" && typeof simNumArg(args[1]) === "number" ? Math.pow(simNumArg(args[0]), simNumArg(args[1])) : SIM_UNK;
    case "exp": return typeof simNumArg(args[0]) === "number" ? Math.exp(simNumArg(args[0])) : SIM_UNK;
    case "log": return typeof simNumArg(args[0]) === "number" ? Math.log(simNumArg(args[0])) : SIM_UNK;
    case "atan2": return typeof simNumArg(args[0]) === "number" && typeof simNumArg(args[1]) === "number" ? Math.atan2(simNumArg(args[0]), simNumArg(args[1])) : SIM_UNK;
    case "Math.min": case "Math.max": case "minOf": case "maxOf": {
      /* R24-N22: 公式ドキュメントの Math.min／Math.max は2引数形式のみで、
         minOf／maxOf と同じく個数違いはマクロエラーで止める。JS の Math の
         ように1引数・3引数を黙って計算しない（静的チェックと同じ文面で、
         実行時にも二重に止める）。 */
      if (args.length !== 2) throw simErr(line, name + " の引数の数が違います", "書式は " + name + "(n1, n2) で、引数は 2 個ですが、" + args.length + " 個渡しています。");
      var ns = args.map(function(x){ return simNumArg(x); }).filter(function(x){ return typeof x === "number"; }); /* R26-N10: 文字列数値も数値として解釈する */
      if (ns.length !== args.length) return SIM_UNK;
      return (name === "Math.min" || name === "minOf") ? Math.min.apply(null, ns) : Math.max.apply(null, ns);
    }
    case "random": {
      if (typeof args[0] === "string"){
        if (args[0] === "seed"){
          var sd = simNumArg(args[1]); /* R26-N9／N10 の兄弟表面: seed の文字列数値も数値として解釈する */
          if (args.length < 2 || typeof sd !== "number" || !Number.isInteger(sd))
            throw simErr(line, "random(\"seed\", n) の seed の値が整数ではありません", "ImageJ では \"Seed not integer\" エラーになります。seed の後にはカンマと整数が必要です。");
          step(line, "乱数の seed（種）を " + sd + " に設定します。同じ seed からは同じ系列が再現されますが、このシミュレーションでは個々の乱数値は実行時に決まるものとして扱います");
          return SIM_UNK;
        }
        if (args[0] === "gaussian"){ /* Functions.random は "gaussian" も受け付ける（正規分布の乱数を返す） */
          step(line, "正規分布に従う乱数を使うため、この値は実行のたびに変わります"); return SIM_UNK;
        }
        throw simErr(line, "random の文字列引数が不正です", "ImageJ では 'seed' か 'gaussian' が必要です。乱数を得るには random()、正規分布は random(\"gaussian\")、seed の設定には random(\"seed\", 整数) と書きます。");
      }
      step(line, "乱数を使うため、この値は実行のたびに変わります"); return SIM_UNK;
    }
    case "sin": case "cos": case "tan": case "asin": case "acos": case "atan":
      return typeof simNumArg(args[0]) === "number" ? Math[name](simNumArg(args[0])) : SIM_UNK;
    case "toString": {
      /* D-R7-1（収束判定ラウンド第6試行）: Functions.java の doToString は
         第2引数（decimalPlaces）がある場合に IJ.d2s(n, digits) で整形する
         （第1引数が数値でも、文字列を Tools.parseDouble で読む場合でも）。
         従来は第2引数を無言で無視して既定表示（simFmt）の文字列を返して
         いたため、toString(3.14159, 2) が実物の "3.14" ではなく "3.1416"
         になっていた。d2s と同じ整形（simFmtFixed／simSci2）へ委譲する。
         文字列が数値として読めない場合は Tools.parseDouble が NaN を返し、
         IJ.d2s(NaN, digits) は "NaN" になるため、それも実物どおり返す。 */
      if (args.length >= 2 && !simIsUnk(args[0]) && !simIsUnk(args[1])) {
        var tsv = simNumArg(args[0]);
        if (typeof tsv !== "number") {
          if (typeof args[0] === "string") return "NaN";
          return SIM_UNK;
        }
        if (tsv !== tsv) return "NaN";
        if (!isFinite(tsv)) return tsv > 0 ? "Infinity" : "-Infinity";
        var tsd = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : 0;
        if (tsd < 0) return simSci2(tsv, Math.min(9, -tsd));
        tsd = Math.min(9, tsd);
        return simFmtFixed(tsv, tsd, tsd === 0);
      }
      return simFmt(args[0]);
    }
    case "String.trim": { var st0 = simStrArg(args[0]); return typeof st0 === "string" ? st0.replace(/^[\x00-\x20]+/, "").replace(/[\x00-\x20]+$/, "") : SIM_UNK; } /* R30-N23: 数値は文字列化。Java の String.trim（U+0020 以下）で trim 関数と揃える */
    case "selectWindow": {
      var tgt = null;
      S.images.forEach(function(m, i){ if (m.title === String(args[0])) tgt = i; });
      if (tgt === null) throw simErr(line, "ウィンドウ「" + args[0] + "」が見つかりません", "開かれている画像のタイトルと一致する必要があります。ImageJ ではここでエラーになり止まります。");
      S.active = tgt;
      step(line, "アクティブな画像を「" + args[0] + "」に切り替えます");
      return SIM_UNK;
    }
    case "getNumber": step(line, "数値の入力ダイアログが出ます。入力された値は実行時に決まります"); return SIM_UNK;
    case "getString": step(line, "文字列の入力ダイアログが出ます。入力された値は実行時に決まります"); return SIM_UNK;
    case "newImage": {
      /* R25-N20: Functions.java の newImage() は5引数（depth まで）か7引数
         （channels／slices／frames）のどちらかで、6引数の形式はない。6個目は
         黙って破棄せず、引数個数のエラーで止める（静的チェックの {min:5,max:7}
         をすり抜ける形のため、Math.min と同じく実行時にも検証する）。 */
      if (args.length === 6)
        throw simErr(line, "newImage の引数の数が違います", "書式は newImage(title, type, width, height, depth) の5個か、チャンネル・スライス・フレームを指定する7個で、6個の形式はありません。ImageJ ではここでエラーになり止まります。");
      /* R24-N6（D11 の残存表面）: Functions.java の newImage() は width／height／
         depth（7引数形式では channels／slices／frames）をすべて (int) 切捨て
         変換し、width<1 || height<1 で interp.error("Width or height < 1") と
         して止める。小数寸法の画像や 0 寸法の画像は存在しないため、小数の
         まま保持したり 0 を受理したりしない。寸法が <1 になる指定（負値・
         0・1未満の小数・NaN）は全寸法についてエラーで止める。 */
      var ndims = [];
      /* IJ-R17-01（バッチ60）: IJ-R16-01 の因子検査は寸法位置に届いたが、
         通った数値文字列の値変換が幅・高さ位置に届かず、文字列のまま
         保持されて既定寸法 512 に化けていた。公式 newImage() は全寸法を
         (int)getNextArg／getLastArg で読み、getFactor の STRING_FUNCTION
         分岐は Tools.parseDouble で変換するため、数値文字列はここで
         数値化する（depth 位置だけ変換されていた位置依存の不完全是正）。
         変換できない文字列は NaN → simInt で 0 になり、下の <1 検査が
         公式の "Width or height < 1" 相当として正直に止める。z／t 位置
         （7引数形）も同じループで変換される */
      for (var ndi = 2; ndi < args.length; ndi++) ndims[ndi] = typeof args[ndi] === "number" ? simInt(args[ndi]) : (typeof args[ndi] === "string" ? simInt(simParseDouble(args[ndi])) : args[ndi]);
      for (var ndj = 2; ndj < args.length; ndj++)
        if (typeof ndims[ndj] === "number" && ndims[ndj] < 1)
          throw simErr(line, "newImage の寸法（" + simFmt(args[ndj]) + "）が 1 未満です", "幅・高さ・チャンネル数・スライス数・フレーム数は、(int) 切捨て変換後に 1 以上でなければなりません。ImageJ では \"Width or height < 1\" 相当のエラーになり止まります。");
      var ntl = String(args[0] || "Untitled"), nty = String(args[1] || "8-bit"), nw = ndims[2], nh = ndims[3];
      var nbit = /16/.test(nty) ? 16 : /32/.test(nty) ? 32 : /RGB/i.test(nty) ? 24 : 8;
      var nc2 = 1, nz2 = 1, nt2 = 1, nsl;
      if (args.length >= 7){ nc2 = ndims[4] || 1; nz2 = ndims[5] || 1; nt2 = ndims[6] || 1; nsl = nc2 * nz2 * nt2; }
      else nsl = ndims[4] || 1;
      /* 塗りの既定は白。ただし 16/32-bit は黒。type に white / black / ramp / noise を含めるとその指定が優先（IJ.createImage） */
      var mxv = nbit === 32 ? 1 : (Math.pow(2, nbit === 24 ? 8 : nbit) - 1);
      var nlow = nty.toLowerCase(), fillDesc, nbuckets;
      if (nlow.indexOf("ramp") >= 0){ nbuckets = [[0, mxv, 100]]; fillDesc = "左から右へ 0 から最大値まで増えるランプ（勾配）"; }
      else if (nlow.indexOf("noise") >= 0 || nlow.indexOf("random") >= 0){ nbuckets = null; fillDesc = "ランダムなノイズ（値は実行ごとに変わります）"; }
      else if (nlow.indexOf("black") >= 0 || ((nbit === 16 || nbit === 32) && nlow.indexOf("white") < 0)){ nbuckets = [[0, 0, 100]]; fillDesc = "真っ黒（すべて 0）"; }
      else { nbuckets = [[mxv, mxv, 100]]; fillDesc = "真っ白（すべて " + mxv + "）"; }
      var nim = { title: ntl, w: typeof nw === "number" ? nw : 512, h: typeof nh === "number" ? nh : 512, bit: nbit, channels: nc2, slices: nsl, zdim: args.length >= 7 ? nz2 : nsl, frames: nt2, slice: 1, buckets: nbit === 24 ? null : nbuckets, thr: null, mapOps: [], spatial: false, pix: {}, writtenPix: {}, kind: /RGB/i.test(nty) ? "RGB" : "グレースケール" };
      nim.__ijid = S.newImgId(); /* R7-99: 新規画像にも安定 ID を割り当てる */
      S.images.push(nim); S.active = S.images.length - 1;
      step(line, "新しい画像「" + ntl + "」（" + nty + "、" + nim.w + "×" + nim.h + (args.length >= 7 ? "、チャンネル " + nc2 + "・スライス " + nz2 + "・フレーム " + nt2 : (nsl > 1 ? "、スライス " + nsl : "")) + "）を作って開きます。中身は" + fillDesc + "です");
      return SIM_UNK;
    }
    case "Math.abs": case "Math.sqrt": case "Math.exp": case "Math.log": case "Math.log10": case "Math.floor": case "Math.ceil": case "Math.sin": case "Math.cos": case "Math.tan": case "Math.asin": case "Math.acos": case "Math.atan": {
      /* RA-5〜7: Math.sinh / Math.cosh / Math.tanh は実 ImageJ に存在しないため計算しない
         （リファレンス側で未対応として停止する） */
      if (typeof simNumArg(args[0]) !== "number") return SIM_UNK;
      var mf = name.slice(5);
      return mf === "log10" ? Math.log10(simNumArg(args[0])) : Math[mf](simNumArg(args[0]));
    }
    case "Math.pow": case "Math.atan2": return typeof simNumArg(args[0]) === "number" && typeof simNumArg(args[1]) === "number" ? Math[name.slice(5)](simNumArg(args[0]), simNumArg(args[1])) : SIM_UNK;
    case "Math.sqr": return typeof simNumArg(args[0]) === "number" ? simNumArg(args[0]) * simNumArg(args[0]) : SIM_UNK;
    case "Math.round": return typeof simNumArg(args[0]) === "number" ? Math.round(simNumArg(args[0])) : SIM_UNK;
    case "isNaN": return typeof simNumArg(args[0]) === "number" ? (isNaN(simNumArg(args[0])) ? 1 : 0) : SIM_UNK;
    case "String.join": {
      if (!Array.isArray(args[0])) return SIM_UNK;
      var dl2 = typeof args[1] === "string" ? args[1] : ", ";
      /* P-N1: join の結果長を要素ごとに見積もる（巨大な実体を作らない） */
      var jparts = [], jtotal = 0;
      for (var ji = 0; ji < args[0].length; ji++){
        var jpart = simFmt(args[0][ji]);
        jtotal += jpart.length + (ji ? dl2.length : 0);
        if (jtotal > SIM_VALUE_LIMIT) return SIM_UNK;
        jparts.push(jpart);
      }
      return jparts.join(dl2);
    }
    case "String.pad": {
      if (args.length < 2 || typeof simNumArg(args[1]) !== "number") return SIM_UNK; /* R26-N10: 桁数の文字列数値も数値として解釈する */
      /* R24-N20: Functions.java の pad() は digits = (int)getLastArg()、
         数値の第1引数も intArg = (int)getExpression() と切捨て変換する。
         切り上げ／四捨五入で長さや値がずれることはない。 */
      var pdigits = simInt(simNumArg(args[1]));
      /* P-N1: 埋め草の目標長が上限を超える場合は実体を作らない */
      if (pdigits > SIM_VALUE_LIMIT) return SIM_UNK;
      var pv = String(typeof args[0] === "number" ? simInt(args[0]) : args[0]);
      while (pv.length < pdigits) pv = "0" + pv;
      return pv;
    }
    case "isNaN": return typeof simNumArg(args[0]) === "number" && isNaN(simNumArg(args[0])) ? 1 : 0;
    case "getInfo": {
      /* D4: モデルで確定しているキーだけ実値を返し、それ以外のキーは従来どおり未確認 */
      if (args[0] === "image.title"){
        var imInf = img();
        if (imInf){ step(line, "画像のタイトル「" + imInf.title + "」を取得します（getTitle と同じ値です）"); return imInf.title; }
        return SIM_UNK;
      }
      if (args[0] === "log"){ step(line, "Log ウィンドウの現在の内容を取得します"); return S.log.join("\n"); }
      return SIM_UNK;
    }
    case "setThreshold": {
      var im6 = needImg("setThreshold"); var lo = simNumArg(args[0]), hi = simNumArg(args[1]); /* R26-N9／N10 の兄弟表面: 閾値の文字列数値も数値として解釈する（文字列のまま保持すると後段の加算が文字列連結になる） */
      im6.thr = [lo, hi];
      var pct = simImgPct(im6, lo, hi);
      step(line, "閾値を " + simFmt(lo) + "〜" + simFmt(hi) + " に設定します。この範囲の画素が「対象（前景）」として選ばれます" + (simIsUnk(pct) ? "" : "（モデル画像では全体の約 " + Math.round(pct) + "%）") + "。この時点では画素値そのものは変わりません");
      return SIM_UNK;
    }
    case "setAutoThreshold": {
      var im7 = needImg("setAutoThreshold");
      if (!args.length || args[0] === undefined || simIsUnk(args[0])){
        /* 引数なしは旧方式 ISODATA2：閾値だけでなく前景の側も自動で選ばれる */
        var r02 = simIsodata2(im7);
        if (!r02){ step(line, "自動閾値（引数なし＝旧方式）で閾値を決めます（値は画像依存です）"); im7.thr = null; return SIM_UNK; }
        im7.thr = [r02.lo, r02.hi];
        var pct0 = simImgPct(im7, r02.lo, r02.hi);
        step(line, "引数なしの自動閾値（旧方式）で " + r02.lo + "〜" + r02.hi + " が前景に選ばれます" + (r02.lo === r02.t ? "（暗い背景に明るい対象がある画像として、閾値より明るい側が前景です）" : "（明るい背景に暗い対象がある画像として、閾値以下の側が前景です）") + (simIsUnk(pct0) ? "" : "。モデルでは前景は全体の約 " + Math.round(pct0) + "%") + "。実際の画像では値は前後します");
        return SIM_UNK;
      }
      var method = String(args[0]), dark = /dark/i.test(method) || args.some(function(x){ return typeof x === "string" && /dark/i.test(x); });
      var mName = method.trim().split(/\s+/)[0];
      if (mName === "MinError(I)") mName = "MinError";
      var METHODS = ["Default", "Huang", "Intermodes", "IsoData", "IJ_IsoData", "Li", "MaxEntropy", "Mean", "MinError", "Minimum", "Moments", "Otsu", "Percentile", "RenyiEntropy", "Shanbhag", "Triangle", "Yen"];
      if (METHODS.indexOf(mName) < 0) throw simErr(line, "しきい値の手法「" + mName + "」は存在しません", "使える手法は Default / Otsu / IsoData / IJ_IsoData / Huang / Triangle など17種類です。ImageJ ではここでエラーになり止まります。");
      var h7 = simHistNorm(im7);
      var t = mName === "Default" ? (h7 ? ijDefaultHist(h7) : SIM_UNK)
        : mName === "IJ_IsoData" ? (h7 ? ijIsoDataHist(h7) : SIM_UNK)
        : mName === "IsoData" ? (h7 ? ijRidlerHist(h7) : SIM_UNK)
        : simOtsu(im7);
      if (simIsUnk(t)){ step(line, "自動閾値（" + method + "）で閾値を決めます（値は画像依存です）"); im7.thr = null; return SIM_UNK; }
      if (typeof t === "number" && t < 0){ step(line, "自動閾値（" + method + "）では閾値が見つかりませんでした（分布が片側に寄っているためです）"); im7.thr = null; return SIM_UNK; }
      /* ヒストグラム法（Default / IJ_IsoData / IsoData）の t は 256 階調の単位なので、16/32bit では実値域へ戻す */
      if (im7.bit !== 8 && h7 && ["Default", "IJ_IsoData", "IsoData"].indexOf(mName) >= 0){ var rg7 = simImgRange(im7); if (rg7) t = Math.round(rg7[0] + t / 256 * (rg7[1] - rg7[0] + 1)); }
      var topV = Math.pow(2, im7.bit) - 1;
      im7.thr = dark ? [t + 1, topV] : [0, t];
      var pct2 = simImgPct(im7, im7.thr[0], im7.thr[1]);
      var exact = mName === "Default" || mName === "IJ_IsoData" || mName === "IsoData" || mName === "Otsu";
      step(line, "自動閾値（" + method + "）で閾値 " + (dark ? (t + 1) + "〜" + topV : "0〜" + t) + " が選ばれます" + (simIsUnk(pct2) ? "" : "（モデルでは前景は全体の約 " + Math.round(pct2) + "%）") + (!exact ? "。この手法の厳密な計算はモデルでは Otsu 法で近似しているため、実際の値とはずれます" : "。実際の画像では値は前後します"));
      return SIM_UNK;
    }
    case "getThreshold": {
      var im8 = needImg("getThreshold");
      if (refs[0]) writeRef(S, refs[0], im8.thr ? im8.thr[0] : -1);
      if (refs[1]) writeRef(S, refs[1], im8.thr ? im8.thr[1] : -1);
      step(line, im8.thr ? "現在の閾値 " + im8.thr[0] + "〜" + im8.thr[1] + " を変数に入れます" : "閾値は設定されていないため、変数には -1 が入ります");
      return SIM_UNK;
    }
    case "resetThreshold": { var im9 = needImg("resetThreshold"); im9.thr = null; step(line, "閾値の設定を解除します"); return SIM_UNK; }
    case "setMinAndMax": { var imSM = needImg("setMinAndMax"); var smn = simNumArg(args[0]), smx = simNumArg(args[1]); imSM.dispMin = smn; imSM.dispMax = smx; step(line, "表示の明るさ範囲を " + simFmt(smn) + "〜" + simFmt(smx) + " にします（見た目だけの変更で、画素値は変わりません）"); return SIM_UNK; } /* R26-N9: Functions.java は getFirstArg／getNextArg で数値として読む。文字列のまま保持すると getMinAndMax の数値判定で黙って無視されていた */
    case "getMinAndMax": {
      var imA = needImg("getMinAndMax");
      var hasDisp = typeof imA.dispMin === "number" && typeof imA.dispMax === "number";
      var rg = hasDisp ? [imA.dispMin, imA.dispMax] : simImgRangeNow(imA);
      if (refs[0]) writeRef(S, refs[0], rg ? rg[0] : SIM_UNK);
      if (refs[1]) writeRef(S, refs[1], rg ? rg[1] : SIM_UNK);
      step(line, "現在の表示範囲 " + (rg ? rg[0] + "〜" + rg[1] : "（不明）") + " を変数に入れます（画素値そのものの最小・最大ではありません）"); return SIM_UNK;
    }
    case "getStatistics": {
      var imB = needImg("getStatistics"); var st = simStats(imB);
      var names = ["面積", "平均", "最小値", "最大値", "標準偏差"];
      var roiFull = !S.roi || (S.roi.type === "rectangle" && S.roi.x === 0 && S.roi.y === 0 && S.roi.w === imB.w && S.roi.h === imB.h);
      var vals;
      /* D1: 面積は空間校正（ボクセルサイズ）で換算する。画素数のままなのは getRawStatistics 側 */
      var vscale = simVoxelAreaScale(imB);
      var calArea = function(px){ return (typeof px === "number" && typeof vscale === "number") ? px * vscale : SIM_UNK; };
      if (S.roi && !roiFull) vals = [calArea(simRoiArea(S.roi)), SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK]; /* ROI の面積は形から決まるが、内部の分布は分からない */
      else vals = st ? [calArea(st.area), Math.round(st.mean * 100) / 100, st.min, st.max, Math.round(st.std * 100) / 100] : [SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK];
      for (var gi = 0; gi < 5; gi++) if (refs[gi]) writeRef(S, refs[gi], vals[gi]);
      if (refs[5]){ if (S.roi && !roiFull) writeRef(S, refs[5], SIM_UNK); else { var h256 = simHist256(imB); writeRef(S, refs[5], h256 ? h256.map(function(p){ return Math.round(p / 100 * (st ? st.area : 0)); }) : SIM_UNK); } }
      step(line, (S.roi && !roiFull ? "選択中の ROI の統計" : "画像全体の統計") + "（" + names.map(function(nm, i){ return nm + " " + simFmt(vals[i]); }).join("、") + "）を変数に入れます" + (S.roi && !roiFull ? "（平均などは ROI 内の分布が分からないため、実行時に決まる値です）" : (imB.buckets ? "" : "（分布が不明な画像のため、値は目安です）")));
      return SIM_UNK;
    }
    case "getRawStatistics": {
      var imR = needImg("getRawStatistics"); var stR2 = simStats(imR);
      var roiFullR = !S.roi || (S.roi.type === "rectangle" && S.roi.x === 0 && S.roi.y === 0 && S.roi.w === imR.w && S.roi.h === imR.h);
      var valsR;
      if (S.roi && !roiFullR) valsR = [simRoiArea(S.roi), SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK];
      else valsR = stR2 ? [stR2.area, Math.round(stR2.mean * 100) / 100, stR2.min, stR2.max, Math.round(stR2.std * 100) / 100] : [SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK];
      for (var ri = 0; ri < 5; ri++) if (refs[ri]) writeRef(S, refs[ri], valsR[ri]);
      if (refs[5]){ if (S.roi && !roiFullR) writeRef(S, refs[5], SIM_UNK); else { var hR = simHist256(imR); writeRef(S, refs[5], hR ? hR.map(function(p){ return Math.round(p / 100 * (stR2 ? stR2.area : 0)); }) : SIM_UNK); } }
      step(line, "校正されていない統計（画素数 " + simFmt(valsR[0]) + "、平均 " + simFmt(valsR[1]) + "、最小値 " + simFmt(valsR[2]) + "、最大値 " + simFmt(valsR[3]) + "、標準偏差 " + simFmt(valsR[4]) + "）を変数に入れます" + (S.roi && !roiFullR ? "（平均などは ROI 内の分布が分からないため、実行時に決まる値です）" : ""));
      return SIM_UNK;
    }
    case "Stack.getStatistics": {
      var imS2 = needImg("Stack.getStatistics"); var stS = simStats(imS2);
      var roiFullS = !S.roi || (S.roi.type === "rectangle" && S.roi.x === 0 && S.roi.y === 0 && S.roi.w === imS2.w && S.roi.h === imS2.h);
      var valsS;
      if (S.roi && !roiFullS) valsS = [simRoiArea(S.roi), SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK];
      else valsS = stS ? [stS.area, Math.round(stS.mean * 100) / 100, stS.min, stS.max, Math.round(stS.std * 100) / 100] : [SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK, SIM_UNK];
      for (var si2 = 0; si2 < 5; si2++) if (refs[si2]) writeRef(S, refs[si2], valsS[si2]);
      if (refs[5]){ if (S.roi && !roiFullS) writeRef(S, refs[5], SIM_UNK); else { var hS = simHist256(imS2); writeRef(S, refs[5], hS ? hS.map(function(p){ return Math.round(p / 100 * (stS ? stS.area : 0)); }) : SIM_UNK); } }
      step(line, "スタック全体の統計（ボクセル数 " + simFmt(valsS[0]) + "、平均 " + simFmt(valsS[1]) + "、最小値 " + simFmt(valsS[2]) + "、最大値 " + simFmt(valsS[3]) + "、標準偏差 " + simFmt(valsS[4]) + "）を変数に入れます" + (S.roi && !roiFullS ? "（平均などは ROI 内の分布が分からないため、実行時に決まる値です）" : "（モデル画像は1枚のため、1枚分の統計と同じです）"));
      return SIM_UNK;
    }
    case "getHistogram": {
      var imC = needImg("getHistogram");
      simSyncData(imC);
      /* R25-N20: 任意引数 histMin／histMax は組でのみ現れる（Functions.java は
         片方だけの4引数形では引数読み取りが破綻しエラーになる）。第4引数を
         黙って破棄せず、引数個数のエラーで止める。 */
      if (args.length === 4)
        throw simErr(line, "getHistogram の引数の数が違います", "任意引数の histMin と histMax は組で指定します。引数は 3 個（範囲指定なし）か 5 個（範囲指定あり）で、4 個の形式はありません。ImageJ ではここでエラーになり止まります。");
      /* R25-N20 併記: 5引数形の histMin／histMax は Functions.java では実際に
         使われる（getStatistics に範囲を渡して階級を切る）。8bit・RGB 画像では
         範囲指定自体がエラー（"16 or 32-bit image required to set histMin and
         histMax"）。16bit・32bit では下の専用経路で範囲どおりに集計する。 */
      var hMin = args.length >= 5 ? simNumArg(args[3]) : null, hMax = args.length >= 5 ? simNumArg(args[4]) : null;
      var hRangeOk = args.length >= 5 && typeof hMin === "number" && typeof hMax === "number" && hMax > hMin;
      if (args.length >= 5 && !simIsUnk(args[3]) && !simIsUnk(args[4]) && (imC.bit === 8 || imC.bit === 24))
        throw simErr(line, "getHistogram の histMin／histMax は 16bit・32bit 画像でのみ指定できます", "8bit・RGB 画像で階級範囲を指定すると、ImageJ では \"16 or 32-bit image required to set histMin and histMax\" エラーになり止まります。");
      if (simIsUnk(args[2])){
        if (refs[0]) writeRef(S, refs[0], SIM_UNK);
        if (refs[1]) writeRef(S, refs[1], SIM_UNK);
        step(line, "ヒストグラムを取得します（区間の数が実行時に決まるため、値は実行時に決まります）");
        return SIM_UNK;
      }
      var nBins = typeof simNumArg(args[2]) === "number" ? simInt(simNumArg(args[2])) : 256; /* R26-N9／N10 の兄弟表面: nBins の文字列数値も数値として解釈する */
      /* D6: nBins の検証。0以下を空配列でごまかさずエラーで止め、8bit・RGB では
         公式ドキュメントとリファレンスの注意どおり 256 を必須とする */
      if (typeof simNumArg(args[2]) === "number"){
        if (nBins <= 0) throw simErr(line, "getHistogram の nBins（" + simFmt(args[2]) + "）が不正です", "nBins は正の整数でなければなりません。ImageJ ではここでエラーになり止まります。");
        if ((imC.bit === 8 || imC.bit === 24) && nBins !== 256) throw simErr(line, "getHistogram の nBins は、8bit・RGB画像では 256 でなければなりません（指定: " + nBins + "）", "公式ドキュメントの規定です。16bit・32bit画像では正の整数を指定できます。");
      }
      var hist = simHist256(imC), total = (typeof imC.w === "number" && typeof imC.h === "number") ? imC.w * imC.h : 262144;
      if (!hist){
        if (refs[0]) writeRef(S, refs[0], SIM_UNK);
        if (refs[1]) writeRef(S, refs[1], SIM_UNK);
        step(line, "ヒストグラムを取得します（この画像は分布が不明なため、値は実行時に決まります）");
        return SIM_UNK;
      }
      if (args.length >= 5){
        if (!hRangeOk){
          if (refs[0]) writeRef(S, refs[0], SIM_UNK);
          if (refs[1]) writeRef(S, refs[1], SIM_UNK);
          step(line, "ヒストグラムを取得します（階級範囲 histMin／histMax が確定できないため、値は実行時に決まります）");
          return SIM_UNK;
        }
        /* 範囲指定時は buckets（値域ごとの割合）を [histMin, histMax] の階級へ
           重なり割合で配分する。範囲外の画素は実 ImageJ でも数えられないため、
           合計を総画素数へ寄せる調整はしない。values は階級の開始値。 */
        var inc = (hMax - hMin) / nBins, countsR = [], valuesR = [];
        for (var bk = 0; bk < nBins; bk++){ countsR.push(0); valuesR.push(hMin + bk * inc); }
        imC.buckets.forEach(function(b){
          var bw = b[1] - b[0] + 1;
          for (var bk2 = 0; bk2 < nBins; bk2++){
            var ov = Math.min(b[1] + 1, hMin + (bk2 + 1) * inc) - Math.max(b[0], hMin + bk2 * inc);
            if (ov > 0) countsR[bk2] += b[2] / 100 * total * (ov / bw);
          }
        });
        countsR = countsR.map(function(cv){ return Math.round(cv); });
        if (refs[0]) writeRef(S, refs[0], valuesR);
        if (refs[1]) writeRef(S, refs[1], countsR);
        step(line, "ヒストグラム（" + nBins + " 区間、範囲 " + simFmt(hMin) + "〜" + simFmt(hMax) + "）を取得します。範囲外の画素は数えられません");
        return SIM_UNK;
      }
      var counts = [], values = [], per = 256 / nBins;
      for (var bi = 0; bi < nBins; bi++){
        var acc = 0; for (var bj = 0; bj < per; bj++) acc += hist ? hist[Math.floor(bi * per + bj)] || 0 : 0;
        counts.push(Math.round(acc / 100 * total)); values.push(Math.round(bi * per));
      }
      var csum = counts.reduce(function(a, b){ return a + b; }, 0);
      if (csum !== total && counts.length){ var mi = 0; counts.forEach(function(cv, i2){ if (cv > counts[mi]) mi = i2; }); counts[mi] += total - csum; }
      if (refs[0]) writeRef(S, refs[0], values);
      if (refs[1]) writeRef(S, refs[1], counts);
      step(line, "ヒストグラム（" + nBins + " 区間）を取得します。画素値ごとの画素数が分かります");
      return SIM_UNK;
    }
    case "getDimensions": case "Stack.getDimensions": {
      var imD = needImg(name);
      var dv = [imD.w, imD.h, imD.channels, (typeof imD.zdim === "number" ? imD.zdim : imD.slices), imD.frames];
      for (var di = 0; di < 5; di++) if (refs[di]) writeRef(S, refs[di], typeof dv[di] === "number" ? dv[di] : SIM_UNK);
      step(line, "画像の寸法（幅 " + simFmt(dv[0]) + "、高さ " + simFmt(dv[1]) + "、チャンネル " + dv[2] + "、スライス " + dv[3] + "、フレーム " + dv[4] + "）を変数に入れます");
      return SIM_UNK;
    }
    case "getVoxelSize": {
      var imVx = needImg(name);
      var vx = simVoxel(imVx);
      for (var vxi = 0; vxi < 3; vxi++) if (refs[vxi]) writeRef(S, refs[vxi], vx[vxi]);
      if (refs[3]) writeRef(S, refs[3], vx[3]);
      step(line, "ボクセルサイズ " + simFmt(vx[0]) + "×" + simFmt(vx[1]) + "×" + simFmt(vx[2]) + " " + vx[3] + " を取得します"); return SIM_UNK;
    }
    case "setVoxelSize": {
      var imVs = needImg(name);
      var vunit = typeof args[3] === "string" ? (args[3] === "um" ? "µm" : args[3]) : "pixels";
      imVs.voxel = [simNumArg(args[0]), simNumArg(args[1]), simNumArg(args[2]), vunit]; /* R26-N9／N10 の兄弟表面: 寸法の文字列数値も数値として解釈する（文字列のままだと面積換算が未確定化する） */
      step(line, "ボクセルサイズを " + simFmt(imVs.voxel[0]) + "×" + simFmt(imVs.voxel[1]) + "×" + simFmt(imVs.voxel[2]) + " " + vunit + " に設定します。以後の測定はこの校正で換算されます"); return SIM_UNK;
    }
    case "makeRectangle": case "makeOval": {
      var imE = needImg(name);
      /* R26-N9／N10 の兄弟表面: 座標・寸法の文字列数値も数値として解釈する
         （文字列のままだと ROI の数値判定・加算が文字列として扱われる） */
      var rx = simNumArg(args[0]), ry = simNumArg(args[1]), rw = simNumArg(args[2]), rh = simNumArg(args[3]);
      /* R7-188（裁定は幅0の矩形のみ）: 幅0の矩形は実 ImageJ では選択として
         成立せず、選択なしの状態になる（selectionType は -1、外接矩形は
         画像全体）。負数や高さ0への一般化は裁定範囲外のため行わない */
      if (name === "makeRectangle" && rw === 0){
        S.roi = null;
        step(line, "幅が 0 のため、矩形の選択は作られません（選択なしの状態になります）");
        return SIM_UNK;
      }
      S.roi = { type: name === "makeRectangle" ? "rectangle" : "oval", x: rx, y: ry, w: rw, h: rh };
      step(line, "位置 (" + simFmt(rx) + ", " + simFmt(ry) + ") に " + simFmt(rw) + "×" + simFmt(rh) + " の" + (name === "makeRectangle" ? "矩形" : "楕円") + " ROI を作成します");
      return SIM_UNK;
    }
    case "makeLine": {
      needImg(name);
      args = args.map(function(a){ return simNumArg(a); }); /* R26-N9／N10 の兄弟表面: 座標・線幅の文字列数値も数値として解釈する */
      /* R25-N20（一次情報で裁定）: Functions.java の makeLine は3形式のみ。
         4引数＝直線、5引数＝第5引数が線幅の直線（公式ドキュメントにも
         makeLine(x1, y1, x2, y2, lineWidth) と明記）、6引数以上の偶数個＝
         折れ線の座標対。7個・9個のような奇数個（5を除く）は、余った座標の
         読み取りでカンマ期待エラーになるため、黙って直線にしない。 */
      if (args.length === 5){
        /* D-R10-IJ-7: 端点は向きのまま保持し（getLine が x1d,y1d,x2d,y2d を
           そのまま返す）、5引数形式の線幅は strokeWidth に記録する。
           x/y/w/h の外接矩形は従来どおり併せて持つ */
        S.roi = { type: "line", x: Math.min(args[0], args[2]), y: Math.min(args[1], args[3]), w: Math.abs(args[2] - args[0]), h: Math.abs(args[3] - args[1]), x2: Math.max(args[0], args[2]), y2: Math.max(args[1], args[3]), ex1: args[0], ey1: args[1], ex2: args[2], ey2: args[3], strokeWidth: typeof args[4] === "number" ? args[4] : simNumArg(args[4]) };
        step(line, "(" + simFmt(args[0]) + ", " + simFmt(args[1]) + ") から (" + simFmt(args[2]) + ", " + simFmt(args[3]) + ") へ線幅 " + simFmt(typeof args[4] === "number" ? Math.round(args[4]) : args[4]) + " の直線 ROI を作成します");
        return SIM_UNK;
      }
      if (args.length % 2 !== 0)
        throw simErr(line, "makeLine の引数の数が違います", "makeLine は座標の組（偶数個）か、座標4個＋線幅1個（計5個）で指定します。" + args.length + " 個では最後の座標の組が揃いません。ImageJ ではここでエラーになり止まります。");
      if (args.length >= 6 && args.length % 2 === 0){
        /* 折れ線の頂点は Functions.java の makeLine が (int)Math.round で
           整数化する（4引数の直線形の座標は double のままなので対象外）。
           makePolygon の頂点も同じく (int)Math.round。 */
        var xsL = [], ysL = [];
        for (var li = 0; li < args.length; li += 2){ xsL.push(typeof args[li] === "number" ? Math.round(args[li]) : args[li]); ysL.push(typeof args[li + 1] === "number" ? Math.round(args[li + 1]) : args[li + 1]); }
        if (xsL.every(function(v){ return typeof v === "number"; }) && ysL.every(function(v){ return typeof v === "number"; })){
          S.roi = { type: "polyline", x: Math.min.apply(null, xsL), y: Math.min.apply(null, ysL), w: Math.max.apply(null, xsL) - Math.min.apply(null, xsL), h: Math.max.apply(null, ysL) - Math.min.apply(null, ysL) };
          step(line, "頂点 " + xsL.length + " 個の折れ線 ROI を作成します");
          return SIM_UNK;
        }
      }
      /* D-R10-IJ-7: 4引数形式も端点を向きのまま ex1/ey1/ex2/ey2 に保持する
         （従来は Math.min/max の外接矩形しか残らず、右上がりの線分が
         逆向きの対角線に変質していた） */
      S.roi = { type: "line", x: Math.min(args[0], args[2]), y: Math.min(args[1], args[3]), w: Math.abs(args[2] - args[0]), h: Math.abs(args[3] - args[1]), x2: Math.max(args[0], args[2]), y2: Math.max(args[1], args[3]), ex1: args[0], ey1: args[1], ex2: args[2], ey2: args[3], strokeWidth: 1 };
      step(line, "(" + simFmt(args[0]) + ", " + simFmt(args[1]) + ") から (" + simFmt(args[2]) + ", " + simFmt(args[3]) + ") へ直線 ROI を作成します");
      return SIM_UNK;
    }
    /* makePolygon の頂点は (int)Math.round で整数化される（Functions.java） */
    case "makePolygon": {
      needImg(name);
      args = args.map(function(a){ return simNumArg(a); }); /* R26-N9／N10 の兄弟表面: 頂点座標の文字列数値も数値として解釈する */
      /* R25-N19: Functions.java の makePolygon は全頂点を PolygonRoi に保持し、
         外接矩形は全頂点から決まる。第1頂点だけを保持して残りを破棄せず、
         makeSelection("polygon")／makeLine 折れ線形と同じく、全頂点の
         最小・範囲で外接矩形を計算する。座標の組が揃わない奇数個は、実物では
         引数読み取りが破綻してエラーになるため、余りを黙って捨てない。 */
      if (args.length % 2 !== 0)
        throw simErr(line, "makePolygon の引数の数が違います", "makePolygon は x, y の組で頂点を指定します。" + args.length + " 個では最後の頂点の組が揃いません。ImageJ ではここでエラーになり止まります。");
      var xsP = [], ysP = [];
      for (var ppi = 0; ppi + 1 < args.length; ppi += 2){
        xsP.push(typeof args[ppi] === "number" ? Math.round(args[ppi]) : args[ppi]);
        ysP.push(typeof args[ppi + 1] === "number" ? Math.round(args[ppi + 1]) : args[ppi + 1]);
      }
      if (xsP.length && xsP.every(function(v){ return typeof v === "number"; }) && ysP.every(function(v){ return typeof v === "number"; }))
        S.roi = { type: "polygon", x: Math.min.apply(null, xsP), y: Math.min.apply(null, ysP), w: Math.max.apply(null, xsP) - Math.min.apply(null, xsP), h: Math.max.apply(null, ysP) - Math.min.apply(null, ysP) };
      else
        S.roi = { type: "polygon", x: xsP[0], y: ysP[0], w: SIM_UNK, h: SIM_UNK };
      step(line, "頂点 " + xsP.length + " 個の多角形 ROI を作成します");
      return SIM_UNK;
    }
    case "makeSelection": {
      needImg(name);
      /* R7-189／R7-190／R7-191（一次情報 Functions.java の makeSelection で裁定）:
         種類の判定は文字列の部分一致（contains）を順に適用する書き換え式で、
         既定は POLYGON。"free" を含めば FREEROI、"traced" を含めば TRACED_ROI、
         "line" を含めば（"free" も含めば FREELINE、なければ POLYLINE）、
         "angle" を含めば ANGLE、"point" を含めば POINT が最後に勝つ。
         数値の種類（selectionType の戻り値）も受理し、0=RECTANGLE は POLYGON、
         1=OVAL は FREEROI へ読み替え、負数と 9=COMPOSITE はエラー。
         X／Y 配列の長さが違う場合は "Arrays are not the same length" で停止。
         第4引数 n は「使う点数」で、配列より大きければ "Array too short" で
         停止する。座標は (int)Math.round で整数化される */
      var selTypeName = null, selCode = null;
      if (typeof args[0] === "string"){
        var selKind = args[0].trim().toLowerCase();
        selTypeName = "polygon";
        if (selKind.indexOf("free") >= 0) selTypeName = "freehand";
        if (selKind.indexOf("traced") >= 0) selTypeName = "traced";
        if (selKind.indexOf("line") >= 0) selTypeName = selKind.indexOf("free") >= 0 ? "freeline" : "polyline";
        if (selKind.indexOf("angle") >= 0) selTypeName = "angle";
        if (selKind.indexOf("point") >= 0) selTypeName = "point";
      } else if (typeof args[0] === "number"){
        selCode = simInt(args[0]);
        var codeMap = { 0: "polygon", 1: "freehand", 2: "polygon", 3: "freehand", 4: "traced", 5: "line", 6: "polyline", 7: "freeline", 8: "angle", 10: "point" };
        if (selCode < 0 || selCode === 9 || !Object.prototype.hasOwnProperty.call(codeMap, selCode))
          throw simErr(line, "makeSelection の選択種別（" + selCode + "）が不正です", "ImageJ では \"Invalid selection type\" エラーになり止まります。種別コードは 0〜8 と 10（selectionType の戻り値）か、種類の文字列で指定します。");
        selTypeName = codeMap[selCode];
      }
      if (!selTypeName){ S.roi = { type: "selection", x: 0, y: 0, w: SIM_UNK, h: SIM_UNK }; step(line, "点の集まりから ROI を作成します（種類「" + simFmt(args[0]) + "」の種別コードはモデルでは確定できません）"); return SIM_UNK; }
      var xsA = args[1], ysA = args[2];
      if (Array.isArray(xsA) && Array.isArray(ysA)){
        var useN = xsA.length;
        if (args.length > 3){
          var nArg = typeof simNumArg(args[3]) === "number" ? simInt(simNumArg(args[3])) : args[3];
          if (typeof nArg === "number"){
            if (nArg > xsA.length || nArg > ysA.length)
              throw simErr(line, "makeSelection の点数（" + nArg + "）が座標配列の長さを超えています", "ImageJ では \"Array too short\" エラーになり止まります。第4引数は、座標配列に含まれる点の数以下で指定してください。");
            useN = nArg;
          }
        } else if (xsA.length !== ysA.length){
          throw simErr(line, "makeSelection の X 座標と Y 座標の配列の長さが違います", "ImageJ では \"Arrays are not the same length\" エラーになり止まります。X と Y は同じ個数の配列で指定してください。");
        }
        if (selTypeName === "line" && useN !== 2)
          throw simErr(line, "makeSelection の直線（種別コード 5）には2点の座標配列が必要です", "ImageJ では \"2 element arrays expected\" エラーになり止まります。");
        var bx = 0, by = 0, bw = SIM_UNK, bh = SIM_UNK;
        var xsUse = xsA.slice(0, useN), ysUse = ysA.slice(0, useN);
        if (xsUse.length && xsUse.every(function(v){ return typeof v === "number"; }) && ysUse.every(function(v){ return typeof v === "number"; })){
          var xsR = xsUse.map(function(v){ return Math.round(v); }), ysR = ysUse.map(function(v){ return Math.round(v); });
          bx = Math.min.apply(null, xsR); by = Math.min.apply(null, ysR);
          bw = Math.max.apply(null, xsR) - bx; bh = Math.max.apply(null, ysR) - by;
          if (selTypeName === "line"){ S.roi = { type: "line", x: bx, y: by, w: bw, h: bh, x2: Math.max.apply(null, xsR), y2: Math.max.apply(null, ysR) }; step(line, "種類「" + simFmt(args[0]) + "」の ROI を点の集まりから作成します"); return SIM_UNK; }
        }
        S.roi = { type: selTypeName, x: bx, y: by, w: bw, h: bh };
        step(line, "種類「" + simFmt(args[0]) + "」の ROI を点の集まりから作成します" + (args.length > 3 ? "（先頭の " + useN + " 点を使います）" : ""));
        return SIM_UNK;
      }
      S.roi = { type: selTypeName, x: 0, y: 0, w: SIM_UNK, h: SIM_UNK };
      step(line, "種類「" + simFmt(args[0]) + "」の ROI を点の集まりから作成します");
      return SIM_UNK;
    }
    case "selectionType": {
      if (!S.roi){ step(line, "ROI は選択されていません（-1 が返ります）"); return -1; }
      var codes = { rectangle: 0, oval: 1, polygon: 2, freehand: 3, traced: 4, line: 5, polyline: 6, freeline: 7, angle: 8, composite: 9, point: 10 };
      if (codes[S.roi.type] === undefined){ step(line, "選択中の ROI の種類コードを取得します"); return SIM_UNK; }
      step(line, "選択中の ROI は " + S.roi.type + "（コード " + codes[S.roi.type] + "）です"); return codes[S.roi.type];
    }
    case "getBoundingRect": {
      var imBR = needImg(name);
      /* R7-187: 外接矩形は Roi.getBounds() の整数矩形で返す */
      var brI = S.roi ? simRoiIntBounds(S.roi) : null;
      var br = S.roi ? (brI || [S.roi.x, S.roi.y, S.roi.w, S.roi.h]) : [0, 0, imBR.w, imBR.h];
      for (var bri = 0; bri < 4; bri++) if (refs[bri]) writeRef(S, refs[bri], br[bri]);
      step(line, S.roi ? "選択の外接矩形（x " + simFmt(br[0]) + "、y " + simFmt(br[1]) + "、幅 " + simFmt(br[2]) + "、高さ " + simFmt(br[3]) + "）を変数に入れます" : "選択がないため、画像全体の範囲（x 0、y 0、幅 " + simFmt(br[2]) + "、高さ " + simFmt(br[3]) + "）を変数に入れます");
      return SIM_UNK;
    }
    case "getSelectionBounds": {
      var imF = needImg(name);
      /* R7-187: 外接矩形は Roi.getBounds() の整数矩形で返す */
      var bI = S.roi ? simRoiIntBounds(S.roi) : null;
      var b = S.roi ? (bI || [S.roi.x, S.roi.y, S.roi.w, S.roi.h]) : [0, 0, imF.w, imF.h];
      for (var si = 0; si < 4; si++) if (refs[si]) writeRef(S, refs[si], b[si]);
      step(line, S.roi ? "ROI の外接矩形（x " + simFmt(b[0]) + "、y " + simFmt(b[1]) + "、幅 " + simFmt(b[2]) + "、高さ " + simFmt(b[3]) + "）を変数に入れます" : "ROI がないため、画像全体の範囲を変数に入れます");
      return SIM_UNK;
    }
    case "roiManager": return simRoiManager(S, e, args, H);
    case "setSlice": {
      /* R24-N18: Functions.java の setSlice() は n = (int)getArg() と切捨て
         変換する。小数のスライス番号という状態は存在しないため、変換後の
         整数で範囲判定と保持を行う（範囲外の扱いは従来どおり警告して保持）。 */
      var imG = needImg("setSlice"); var nn = typeof simNumArg(args[0]) === "number" ? simInt(simNumArg(args[0])) : args[0]; /* R25-N22: 文字列数値も数値として解釈する */
      if (typeof nn === "number" && (nn < 1 || nn > imG.slices)) warn(line, "setSlice(" + nn + ") はスライス数 " + imG.slices + " の範囲外です", "ImageJ では範囲外の指定は無視されるか、端に寄せられます。");
      else { imG.slice = nn; step(line, "表示スライスを " + nn + " 枚目に切り替えます"); }
      return SIM_UNK;
    }
    case "getSliceNumber": { var imH = needImg("getSliceNumber"); step(line, "現在のスライス番号 " + imH.slice + " を取得します"); return imH.slice; }
    case "Stack.getPosition": {
      var imI = needImg(name);
      /* R25-N18: 保持している実位置（チャンネル／スライス／フレーム）を返す。
         チャンネル・フレームに常時 1 を書き込むことはしない。 */
      var gpc = typeof imI.channel === "number" ? imI.channel : 1, gpf = typeof imI.frame === "number" ? imI.frame : 1;
      if (refs[0]) writeRef(S, refs[0], gpc); if (refs[1]) writeRef(S, refs[1], imI.slice); if (refs[2]) writeRef(S, refs[2], gpf);
      step(line, "スタック内の現在位置（チャンネル " + gpc + "、スライス " + imI.slice + "、フレーム " + gpf + "）を変数に入れます"); return SIM_UNK;
    }
    case "Stack.setPosition": {
      var imJ = needImg(name);
      /* R25-N18: Functions.java の setPosition は3引数すべてを (int) 変換して
         img.setPosition(channel, slice, frame) に渡す。チャンネル／フレームを
         黙って破棄せず、スライスと同じ規律（simInt 切捨て＋次元の範囲内なら
         保持、範囲外はその次元だけ現位置を保つ）で3次元すべてを保持する。
         R25-N22: 文字列数値の引数も simNumArg で数値として解釈する。 */
      var spc = typeof simNumArg(args[0]) === "number" ? simInt(simNumArg(args[0])) : args[0];
      var spos = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : args[1];
      var spf = typeof simNumArg(args[2]) === "number" ? simInt(simNumArg(args[2])) : args[2];
      var maxC = typeof imJ.channels === "number" ? imJ.channels : 1;
      var maxZ = typeof imJ.zdim === "number" ? imJ.zdim : imJ.slices;
      var maxF = typeof imJ.frames === "number" ? imJ.frames : 1;
      if (typeof spc === "number" && spc >= 1 && spc <= maxC) imJ.channel = spc;
      if (typeof spos === "number" && spos >= 1 && spos <= maxZ) imJ.slice = spos;
      if (typeof spf === "number" && spf >= 1 && spf <= maxF) imJ.frame = spf;
      step(line, "スタックの表示位置をチャンネル " + (typeof imJ.channel === "number" ? imJ.channel : 1) + "、スライス " + imJ.slice + "、フレーム " + (typeof imJ.frame === "number" ? imJ.frame : 1) + " に切り替えます");
      return SIM_UNK;
    }
    case "getPixel": {
      var imK = needImg("getPixel");
      /* R26-N9／N10 の兄弟表面: 座標の文字列数値も数値として解釈する
         （数値座標で書かれた画素を文字列座標で読み直せるようにする） */
      var gx = simNumArg(args[0]), gy = simNumArg(args[1]);
      if(gx<0||gy<0||gx>=imK.w||gy>=imK.h)return 0;
      if (simHasData(imK) && typeof gx === "number" && typeof gy === "number"){
        if (Number.isInteger(gx) && Number.isInteger(gy)){
          var dv = imK.data[gy * imK.w + gx];
          step(line, "(" + gx + ", " + gy + ") の画素値 " + dv + "を読みます");
          return dv;
        }
        var bx0 = Math.floor(gx), by0 = Math.floor(gy);
        var bx1 = Math.min(bx0 + 1, imK.w - 1), by1 = Math.min(by0 + 1, imK.h - 1);
        var bdx = gx - bx0, bdy = gy - by0;
        var bv = (1 - bdx) * (1 - bdy) * imK.data[by0 * imK.w + bx0]
          + bdx * (1 - bdy) * imK.data[by0 * imK.w + bx1]
          + (1 - bdx) * bdy * imK.data[by1 * imK.w + bx0]
          + bdx * bdy * imK.data[by1 * imK.w + bx1];
        step(line, "(" + simFmt(gx) + ", " + simFmt(gy) + ") の画素値 " + simFmt(bv) + "を読みます");
        return bv;
      }
      var key = gx + "," + gy;
      if (Object.prototype.hasOwnProperty.call(imK.pix, key)){
        /* pix にはモデルで予め与えられた値と、このコードの setPixel 等で書き込んだ値が
           混在するため、書き込みを追跡して由来を区別する（NX-N20） */
        var writtenByCode = !!(imK.writtenPix && imK.writtenPix[key]);
        step(line, "(" + gx + ", " + gy + ") の画素値 " + imK.pix[key] + (writtenByCode ? "（このコードで書き込んだ値）" : "（モデルで予め与えられた値）") + "を読みます");
        return imK.pix[key];
      }
      step(line, "(" + simFmt(gx) + ", " + simFmt(gy) + ") の画素値を読みます（値は画像依存です）");
      return SIM_UNK;
    }
    case "setPixel": {
      /* 兄弟表面: Functions.java の setPixel() は x・y を (int) 切捨て変換し、
         整数画像では値も (int) 変換して putPixel する（32-bit 浮動小数画像
         だけ値を double のまま書く）。小数の座標のままキーにすると、実在
         しない画素位置へ書いたことになり、整数座標の読み取りと食い違う。
         なお getPixel は小座標では補間値を返す実仕様のため対象外。 */
      var imL = needImg("setPixel");
      var spx = typeof simNumArg(args[0]) === "number" ? simInt(simNumArg(args[0])) : args[0], spy = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : args[1]; /* R26-N9／N10 の兄弟表面: 座標・値の文字列数値も数値として解釈する */
      var spvN = simNumArg(args[2]);
      /* R30-N25（バッチ9統合側で再裁定）: 画素型ごとの範囲変換。マクロの
         setPixel(x, y, value) は Functions.java の setPixel() が非 float 画像で
         値を (int) 切捨て変換して ImageProcessor.putPixel へ渡す経路であり、
         ByteProcessor.putPixel／ShortProcessor.putPixel は javadoc 明記のとおり
         範囲外の値をクランプしてからキャストする（8bit: 0〜255。例: 300→255、
         -5→0、300.9→(int)300→255。16bit: 0〜65535。例: 70000→65535、-5→0）。
         R30 所見 F01A-N8 の期待値（(byte) キャストによる折り返し 300→44）は
         putPixel のクランプ行を見落としたもので、一次情報（現行 master の
         実ソース）で期待値を是正した。折り返しになるのは、2引数形が経由する
         ByteProcessor.setf(int, float) の (byte) キャスト（300→44）であり、
         本エンジンの setPixel は3引数形のみをモデル化するため対象外。
         32bit float は putPixelValue の (float) 化のみで範囲変換はないため
         値をそのまま保持する（float32 への丸め自体はモデル化しない）。
         RGB（24bit）は ColorProcessor.putPixel が (int) 値をそのまま保持する
         ため変換なし。この変換は simPutPixelValue に共用化し、changeValues
         （同じく putPixel 経由）も同じ規則を使う */
      var spv = simPutPixelValue(imL.bit, spvN);
      if (typeof imL.w === "number" && (spx < 0 || spx >= imL.w || spy < 0 || spy >= imL.h)){ warn(line, "setPixel の座標が画像の範囲外です", "範囲外への書き込みは ImageJ では無視されます。"); return SIM_UNK; }
      imL.pix[spx + "," + spy] = spv;
      if (!imL.writtenPix) imL.writtenPix = {};
      imL.writtenPix[spx + "," + spy] = 1;
      if (simHasData(imL) && typeof spx === "number" && typeof spy === "number"){ imL.data[spy * imL.w + spx] = spv; imL.dataDirty = true; }
      step(line, "(" + simFmt(spx) + ", " + simFmt(spy) + ") の画素値を " + simFmt(spv) + " に書き換えます");
      return SIM_UNK;
    }
    case "changeValues": {
      var imM = needImg("changeValues");
      /* R26-N9／N10 の兄弟表面: 範囲と置換値の文字列数値も数値として解釈する */
      var cv0 = simNumArg(args[0]), cv1 = simNumArg(args[1]), cv2raw = simNumArg(args[2]);
      /* R31 既知確定（f01a §3-2）: 置換値 v3 は書き込み値であり、実 ImageJ
         （ij.macro.Functions.changeValues）は float 画像では
         putPixelValue(x, y, darg3)、それ以外では putPixel(x, y, (int)darg3)
         で書くため、setPixel と同じ putPixel 変換（(int) 切捨て＋画素型の
         範囲へのクランプ。32bit float は変換なし）を受ける。従来は v3 を
         そのまま保持していた（8bit で 300 が 300 のまま残る等）。
         一方、範囲引数 v1／v2 は書き込み値ではないため変換しない：
         Functions.java は darg1／darg2 を double のまま画素値と比較する
         （v >= darg1 && v <= darg2）。例外は 24bit（RGB）のときだけで、
         darg1／darg2 と読み取る画素値の双方に (int) 化と & 0xffffff の
         マスクがかかるため、その形だけ実処理どおりに揃える。 */
      if (imM.bit === 24){
        if (typeof cv0 === "number") cv0 = simInt(cv0) & 0xffffff;
        if (typeof cv1 === "number") cv1 = simInt(cv1) & 0xffffff;
      }
      var cv2 = simPutPixelValue(imM.bit, cv2raw);
      var cvCmp = function(v){ return (imM.bit === 24 && typeof v === "number" ? (simInt(v) & 0xffffff) : v); };
      /* Functions.java L1166 の NaN 特殊形: 範囲引数が両方とも NaN のときは
         NaN の画素が置換対象になる（1.52d 以降の仕様として公式関数一覧にも
         明記）。通常の大小比較では NaN は常に対象外になるため分けて扱う。
         24bit では範囲引数が先に (int) 化され NaN にならないため発動しない */
      var cvNaNRange = typeof cv0 === "number" && typeof cv1 === "number" && Number.isNaN(cv0) && Number.isNaN(cv1);
      var cvHit = function(v){ return (typeof v === "number" && cvNaNRange && Number.isNaN(v)) || (cvCmp(v) >= cv0 && cvCmp(v) <= cv1); };
      simPushOp(imM, function(v){ return cvHit(v) ? cv2 : v; });
      if (imM.pix) Object.keys(imM.pix).forEach(function(k){ var pv = imM.pix[k]; if (typeof pv === "number" && cvHit(pv)){ imM.pix[k] = cv2; if (!imM.writtenPix) imM.writtenPix = {}; imM.writtenPix[k] = 1; } });
      if (simHasData(imM)) imM.dataDirty = true;
      step(line, "画素値が " + simFmt(cv0) + "〜" + simFmt(cv1) + " の画素を、すべて " + simFmt(cv2) + " に置き換えます");
      return SIM_UNK;
    }
    case "getResult": {
      /* R25-N20（一次情報で裁定）: Functions.java の getResult は第3引数に
         結果表のタイトル（文字列）を取る形が実在する（getResult(column, row,
         "Title")）。数値の第3引数はタイトルとして解釈され、該当する表が
         なければ "table not found" 相当のエラーになる。黙って破棄せず、
         存在しないタイトルは名指しで止める。
         KD-1（RG-606、B3 申し送り）: タイトルは実在する表へ解決する。
         結果表本体（タイトルは S.__resultsTitle、既定 "Results"、行は
         S.results）と、Table.create 等で作られた名前付き表（S.__tables）が
         対象で、高度側 resolveTable と同じ解決規則に揃える。従来は結果表
         本体以外を一律に拒否していたため、名前付き表へ到達できなかった。 */
      var grows = S.results, gtab = null; /* gtab: 名前付き表のタイトル（結果表本体なら null） */
      if (args.length > 2 && !simIsUnk(args[2])){
        var gtitle = typeof args[2] === "string" ? args[2] : simFmt(args[2]);
        var grt = S.__resultsTitle || "Results";
        if (gtitle === grt){ /* 結果表本体（上の初期値のまま） */ }
        else if (S.__tables && Object.prototype.hasOwnProperty.call(S.__tables, gtitle)){ grows = S.__tables[gtitle]; gtab = gtitle; }
        else throw simErr(line, "getResult で指定された結果表「" + gtitle + "」が見つかりません", "第3引数は結果表のタイトル（文字列）です。指定されたタイトルの表はまだ作られていません。Table.create で表を作ってから指定してください。ImageJ でも、存在しないタイトルの表を指定するとエラーになり止まります。");
      }
      var gri = args.length > 1 ? simNumArg(args[1]) : null; /* R26-N10: 行の文字列数値も数値として解釈する */
      if (gri === null || gri === undefined) gri = grows.length - 1;
      if (typeof gri !== "number" || simIsUnk(gri)){ step(line, "結果表の値を取得します（行が実行時に決まるため、値は省略します）"); return SIM_UNK; }
      gri = simInt(gri); /* 行は (int) 切捨て変換。Math.floor は負の小数で (int) と食い違う */
      if (gri < 0 || gri >= grows.length) throw simErr(line, "getResult の行（" + gri + "）が結果表の範囲外です", gtab ? "結果表「" + gtab + "」は現在 " + grows.length + " 行です。ImageJ では \"Row (" + gri + ") out of range\" エラーになり止まります。" : "結果表は現在 " + grows.length + " 行です。ImageJ では \"Row (" + gri + ") out of range\" エラーになり止まります。");
      var row = grows[gri];
      if (!row || row[args[0]] === undefined){ step(line, gtab ? "結果表「" + gtab + "」に列「" + args[0] + "」がないため、値は NaN になります" : "結果表に列「" + args[0] + "」がないため、値は NaN になります"); return NaN; }
      /* D8: 文字列のセルは数値として解釈し直す（数値化できない文字列は NaN。
         実 ImageJ の ResultsTable.getValue は Double.parseDouble で変換するため） */
      if (typeof row[args[0]] === "string"){
        var gnum = simParseDouble(row[args[0]]);
        step(line, "結果表の " + gri + " 行目「" + args[0] + "」は文字列 \"" + row[args[0]] + "\" のため、数値としては " + simFmt(gnum) + " が返ります");
        return gnum;
      }
      step(line, "結果表の " + gri + " 行目「" + args[0] + "」= " + simFmt(row[args[0]]) + " を取得します");
      return row[args[0]];
    }
    case "setResult": {
      var ri = simNumArg(args[1]); /* R26-N9: 行の文字列数値も数値として解釈する（未変換だと範囲外という虚偽の原因で止まっていた） */
      if (typeof ri !== "number" || simIsUnk(ri)){ step(line, "結果表への書き込みですが、行番号が実行時に決まるため、記録先の行は特定できません（書き込み自体は行われます）"); return SIM_UNK; }
      ri = simInt(ri);
      if (ri < 0) throw simErr(line, "setResult の行（" + ri + "）が不正です", "行番号は 0 以上で指定してください。ImageJ ではここでエラーになり止まります。");
      /* D5: 行を追加できるのは末尾（現在の行数と一致）まで。それより先は捏造せずエラーで止める */
      if (ri > S.results.length) throw simErr(line, "setResult の行（" + ri + "）が結果表の範囲外です", "結果表は現在 " + S.results.length + " 行です。新しい行を作れるのは末尾（行番号 " + S.results.length + "）だけです。ImageJ では \"Row out of range\" エラーになり止まります。");
      if (ri === S.results.length) S.results.push({ Label: img() ? img().title : "" });
      S.results[ri][args[0]] = args[2];
      step(line, "結果表の " + ri + " 行目に「" + args[0] + "」= " + simFmt(args[2]) + " を書き込みます");
      return SIM_UNK;
    }
    case "getResultLabel": {
      /* D9: 範囲外の行は未確認でごまかさずエラーで止める */
      var lrow = simNumArg(args[0]); /* R26-N10: 行の文字列数値も数値として解釈する */
      if (typeof lrow !== "number" || simIsUnk(lrow)){ step(line, "結果表のラベルを取得します（行が実行時に決まるため、値は省略します）"); return SIM_UNK; }
      lrow = simInt(lrow);
      if (lrow < 0 || lrow >= S.results.length) throw simErr(line, "getResultLabel の行（" + lrow + "）が結果表の範囲外です", "結果表は現在 " + S.results.length + " 行です。ImageJ では \"Row out of range\" エラーになり止まります。");
      var rr = S.results[lrow];
      step(line, "結果表 " + lrow + " 行目のラベル「" + (rr ? rr.Label : "") + "」を取得します");
      return rr ? rr.Label : SIM_UNK;
    }
    case "getProfile": {
      /* D10: 選択が無い・直線系/矩形でない選択では、実 ImageJ どおりエラーで止める */
      needImg("getProfile");
      if (!S.roi) throw simErr(line, "getProfile には選択（ROI）が必要です", "直線・折れ線または矩形の選択がないと、ImageJ では \"Selection required\" エラーになり止まります。先に makeLine や makeRectangle で選択を作ってください。");
      if (["line", "polyline", "freeline", "rectangle"].indexOf(S.roi.type) < 0 && S.roi.type !== "selection")
        throw simErr(line, "getProfile は直線系または矩形の選択でのみ使えます（現在の選択: " + S.roi.type + "）", "ImageJ では直線・折れ線または矩形以外の選択ではエラーになります。");
      step(line, "選択中の直線や ROI に沿った画素値の並び（プロファイル）を取得します（値は画像依存です）");
      return SIM_UNK;
    }
    case "File.exists": {
      step(line, "明示したモデル内でファイルやフォルダの有無を調べます。外部の存在は未確定です");
      if (typeof args[0] !== "string") return SIM_UNK;
      if (Object.prototype.hasOwnProperty.call(S.files,args[0])) return 1;
      /* R7-92: フォルダも存在判定の対象。directories に明示されたフォルダと、
         files のパスの親フォルダは、モデル内で存在が確定している */
      var normDir = args[0].endsWith("/") ? args[0] : args[0] + "/";
      if (Object.values(S.directories).includes(normDir) || Object.values(S.directories).includes(args[0])) return 1;
      if (Object.keys(S.files).some(function(p){ return p.startsWith(normDir); })) return 1;
      return Object.values(S.directories).some(dir=>args[0].startsWith(dir)) ? 0 : SIM_UNK;
    }
    case "Color.getLut": {
      /* KD-2（RG-607、B3 申し送り）: functions.html の Color.getLut は
         「現在のルックアップテーブル」を返す。setLut／Color.setLut で
         現在の画像に保持された LUT（im.lut）があればそれを返し、無ければ
         従来どおり恒等 LUT を返す。高度側 getLut と同じ解決に揃える
         （従来は保持済み LUT を無視して常に恒等 LUT を返していた）。 */
      var cim = img();
      var clut = cim ? cim.lut : null;
      for (var ci = 0; ci < 3; ci++) if (refs[ci]) writeRef(S, refs[ci], clut && clut[ci] ? clut[ci].slice() : new Array(256).fill(0).map(function(_, i){ return i; }));
      step(line, clut ? "setLut で設定した LUT を変数に入れます" : "現在の表示 LUT（色の対応表）を変数に入れます");
      return SIM_UNK;
    }
  }
  /* 高度モード差分（ブロックB3）: 基礎スイッチで扱わない名前は高度
     レジストリ（engine-advanced.js）に委譲する。有効化前は advancedEntry
     が undefined を返すため基礎の挙動は不変。File.* の一括停止より前に
     置くことで、高度側で実装した File.* も届くようにする。 */
  var advEntry = advancedEntry(name);
  if (advEntry){
    if (typeof advEntry === "function")
      return advEntry(S, e, args, refs, Object.assign({}, H, {
        err: function(msg, cause){ return simErr(line, msg, cause); },
        unk: SIM_UNK, isUnk: simIsUnk, fmt: simFmt,
        numArg: simNumArg, int: simInt, putPixel: simPutPixelValue,
        roiBounds: simRoiIntBounds,
        writeRef: function(n, v){ writeRef(S, n, v); },
        /* FIX-IJB (D): in-place 型（toScaled 等）が REF 引数の現値を読む
           ための読み取り口。readVar と同じ解決順（現在のフレーム→全体
           変数）だが、未定義でもエラーにせず undefined を返す。委譲経路
           内（＝高度有効時）でのみハンドラへ渡る。 */
        readRef: function(n){
          var frame = S.scopes[S.scopes.length - 1];
          if (Object.prototype.hasOwnProperty.call(frame, n)) return frame[n];
          if (Object.prototype.hasOwnProperty.call(S.globals, n)) return S.globals[n];
          /* CONV-R6-VBAIJ: readVar と同じ解決順に、本体の変数も加える */
          if (Object.prototype.hasOwnProperty.call(S.scopes[0], n)) return S.scopes[0][n];
          return undefined;
        },
        /* EXP3-Y5: doCommand 用に基礎の run() 実装（simRunCmd）への
           委譲口を公開する。doCommand と run() の差は実行スレッド
           だけであり、モデルの逐次実行では観測できない。 */
        runCommand: function(cmd, opt){
          return simRunCmd(S, cmd, opt == null ? "" : opt, line, H);
        },
      }));
    if (advEntry.unverified) throw simErr(line, "未検証：" + name + " は意味論を一次情報で確定できていないため停止します", advEntry.unverified);
    throw simErr(line, "未対応：" + name + " はモデルで未対応です", advEntry.unsupported || "後続の状態・出力は生成しません。");
  }
  if (name.indexOf("Dialog.") === 0){
    if (name === "Dialog.create") step(line, "入力ダイアログを作り始めます");
    else if (name === "Dialog.show") step(line, "ダイアログが表示され、ユーザの入力を待ちます（モデルでは既定値で進むものとして扱います）");
    else if (name === "Dialog.getNumber" || name === "Dialog.getString" || name === "Dialog.getChoice"){ step(line, "ダイアログの入力値を取得します（値は入力依存です）"); return SIM_UNK; }
    else step(line, "ダイアログに項目を追加します");
    return SIM_UNK;
  }
  if (name.indexOf("File.") === 0) throw simErr(line, "未対応：" + name + " はモデルで未対応です", "ファイル状態を推測して後続を実行しません。");
  if (!f0 && !Object.prototype.hasOwnProperty.call(SIM_EXTRA, name)){
    if (Object.prototype.hasOwnProperty.call(SIM_OFFICIAL, name)) throw simErr(line, "未対応：" + name + " はモデルで未対応です", "後続の状態・出力は生成しません。");
    throw simErr(line, "「" + name + "」は定義されていない関数です", "関数リファレンスにも、このコード内の function 定義にもありません。綴り違いか、定義のし忘れの可能性があります。");
  }
  throw simErr(line, "未対応：" + name + " はモデルで未対応です", "後続の状態・出力は生成しません。");
}
function writeRef(S, name, v){ if (S.writeVar) S.writeVar(name, v); else S.scopes[0][name] = v; }
function simRoiManager(S, e, args, H){
  var cmd = String(args[0] || "").toLowerCase(), line = e.line, step = H.step, warn = H.warn;
  if (cmd === "count"){ step(line, "ROI Manager の登録数は " + S.roiList.length + " 件です"); return S.roiList.length; }
  if (cmd === "select"){
    var ix = typeof simNumArg(args[1]) === "number" ? simInt(simNumArg(args[1])) : args[1]; /* 選択番号も (int) 切捨て変換。小数の番号で roiList[1.5] のような undefined を ROI にしない。R25-N22: 文字列数値（"0" など）も数値として解釈する */
    if (typeof ix !== "number" || ix < 0 || ix >= S.roiList.length){ warn(line, "roiManager(\"select\", " + simFmt(ix) + ") の番号が登録数 " + S.roiList.length + " の範囲外です", "ImageJ では選択が変わらないか、エラーになります。ループの上限と登録数を確認してください。"); return SIM_UNK; }
    S.roi = S.roiList[ix]; step(line, "ROI Manager の " + ix + " 番目の ROI を選択します"); return SIM_UNK;
  }
  if (cmd === "add"){
    if (!S.roi){ warn(line, "roiManager(\"add\") ですが、選択中の ROI がありません", "先に ROI を描くか makeRectangle などで作成してください。"); return SIM_UNK; }
    S.roiList.push(S.roi); step(line, "現在の ROI を ROI Manager に登録します（登録数は " + S.roiList.length + " 件になります）"); return SIM_UNK;
  }
  if (cmd === "reset"){ S.roiList = []; step(line, "ROI Manager の登録をすべて消します"); return SIM_UNK; }
  if (cmd === "deselect"){ S.roi = null; step(line, "ROI の選択を解除します"); return SIM_UNK; }
  if (cmd === "measure"){
    S.roiList.forEach(function(r){ S.results.push(simResultRow(S, r)); });
    step(line, "登録された全 ROI（" + S.roiList.length + " 件）を測定し、結果表に行を追加します"); return SIM_UNK;
  }
  throw simErr(line, "未対応：ROI Manager の操作「" + simFmt(args[0]) + "」はモデルで未対応です", "後続の状態・出力は生成しません。");
}
/* ROI の面積：矩形は幅×高さ、楕円は画素数の近似（π×幅×高さ/4）。直線・多角形は外接矩形の面積ではないため確定しない */
function simRoiArea(roi){
  if (!roi || typeof roi.w !== "number" || typeof roi.h !== "number") return SIM_UNK;
  if (roi.type === "rectangle") return roi.w * roi.h;
  if (roi.type === "oval") return Math.round(Math.PI * roi.w * roi.h / 4);
  return SIM_UNK;
}
function simResultRow(S, roi){
  var im = S.images[S.active];
  var st = im ? simStats(im) : null;
  var roiFull = !roi || (im && roi.type === "rectangle" && roi.x === 0 && roi.y === 0 && roi.w === im.w && roi.h === im.h);
  var useImg = !roi || roiFull;
  /* D1 の兄弟表面: 測定結果の Area も空間校正で換算する */
  var vscale2 = im ? simVoxelAreaScale(im) : SIM_UNK;
  var calArea2 = function(px){ return (typeof px === "number" && typeof vscale2 === "number") ? px * vscale2 : SIM_UNK; };
  return { Label: im ? im.title : "", Area: roi ? calArea2(simRoiArea(roi)) : (st ? calArea2(st.area) : SIM_UNK), Mean: useImg && st ? Math.round(st.mean * 100) / 100 : SIM_UNK, Min: useImg && st ? st.min : SIM_UNK, Max: useImg && st ? st.max : SIM_UNK };
}


/* --- run() コマンドの説明と効果 --- */
function simFoldOps(img){
  if (!img.buckets || !img.mapOps.length){ img.mapOps = []; return; }
  img.buckets = img.buckets.map(function(b){
    var a = simApplyOps(img, b[0]), c = simApplyOps(img, b[1]);
    return [Math.min(a, c), Math.max(a, c), b[2]];
  }).sort(function(x, y){ return x[0] - y[0]; });
  img.mapOps = [];
}
var SIM_CMD_KEYS = ["8-bit", "16-bit", "32-bit", "RGB Color", "Convert to Mask", "Make Binary", "Invert", "Measure", "Analyze Particles", "Watershed", "Gaussian Blur", "Median", "Mean", "Despeckle", "Sharpen", "Find Edges", "Remove Outliers", "Unsharp Mask", "Convolve", "Subtract Background", "Z Project", "Split Channels", "Merge Channels", "Duplicate", "Close All", "Close", "Crop", "Scale", "Rotate 90 Degrees Right", "Rotate 90 Degrees Left", "Flip Horizontally", "Flip Vertically", "Set Scale", "Set Measurements", "Scale Bar", "Enhance Contrast", "Apply LUT", "Threshold", "Erode", "Dilate", "Fill Holes", "Skeletonize", "Outline", "Distance Map", "Find Maxima", "Plot Profile", "Histogram", "FFT", "Bandpass Filter", "Select All", "Select None", "Restore Selection", "Create Selection", "Draw", "Fill", "Clear", "Grays", "Fire", "Ice", "Spectrum", "Add", "Subtract", "Multiply", "Divide", "Min", "Max", "AND", "OR", "XOR", "Gamma", "Log", "Exp", "Square", "Square Root", "Abs", "Stack to Images", "Images to Stack", "Line Width", "Properties", "Rotate", "Translate", "Canvas Size", "Enlarge", "Save", "Straighten", "Interpolate"];
function simLev(a, b){
  var d = [], i, j;
  for (i = 0; i <= b.length; i++) d.push([i]);
  for (j = 0; j <= a.length; j++) d[0][j] = j;
  for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1));
  return d[b.length][a.length];
}
function simRunCmd(S, cmdRaw, opt, line, H){
  var step = H.step, warn = H.warn;
  function img(){ return H.img(); }
  function needImg(what){ return H.needImg(line, what); }
  if (typeof cmdRaw !== "string") throw simErr(line, "未確認：run()のコマンドが未確定です", "後続の画像状態を確定できないため停止します。");
  if (simIsUnk(opt)) throw simErr(line, "未確認：run()のオプションが未確定です", "処理結果を推測しません。");
  var cmd = cmdRaw.trim(), base = cmd.replace(/\.\.\.$/, "").trim();
  // A command can change pixels even when its high-level description is known.
  // Never retain pre-command point samples as if they were its result.
  var nonPixel = ["Measure", "Set Scale", "Set Measurements", "Select All", "Select None", "Restore Selection", "Create Selection", "Grays", "Fire", "Ice", "Spectrum", "Threshold", "Plot Profile", "Histogram", "Save", "Line Width", "Properties", "Close", "Close All"];
  if (nonPixel.indexOf(base) < 0 && img() && !simHasData(img())) {
    img().pix = {};
    img().writtenPix = {};
    step(line, "このコマンド後の個別画素値は未確認です。以前の画素値は引き継ぎません");
    var spatialCommands = ["Gaussian Blur", "Median", "Mean", "Despeckle", "Sharpen", "Find Edges", "Remove Outliers", "Unsharp Mask", "Convolve", "Subtract Background", "Watershed", "Erode", "Dilate", "Fill Holes", "Skeletonize", "Outline", "Distance Map", "Scale Bar", "Draw", "Fill", "Clear", "Rotate", "Translate", "Canvas Size"];
    if (spatialCommands.indexOf(base) >= 0) { img().buckets = null; img().mapOps = []; }
  }
  opt = typeof opt === "string" ? opt : "";
  function optNum(key){ var m = new RegExp(key + "=(-?[0-9.]+(?:e[+-]?[0-9]+)?)", "i").exec(opt); return m ? parseFloat(m[1]) : null; }
  /* FIX191-ENG2: 実画像（data）では未対応として名指し停止するコマンド。
     data がある場合のみ、switch の前に振り分ける（モデル画像では従来どおり説明のみ） */
  var unsupportedData = ["Watershed", "Subtract Background", "Skeletonize", "Distance Map", "FFT", "Bandpass Filter", "Rotate", "Straighten", "Canvas Size", "Scale Bar", "Draw", "Fill", "Clear"];
  if (unsupportedData.indexOf(base) >= 0 && img() && simHasData(img())){
    throw simErr(line, "未対応：実画像（取り込んだ画像）では「" + base + "」は未対応です", "モデル画像では説明のみ表示されますが、実画像では実画素への適用がモデル化されていないため、後続結果は生成しません。");
  }
  /* FIX191-ENG2: 実画素処理の共通部品（data がある画像専用。data が無い画像からは呼ばれない） */
  function dataStore(im, v){
    if (im.bit === 8 || im.bit === 16){
      var mxv = Math.pow(2, im.bit) - 1;
      v = Math.round(v);
      if (v < 0) v = 0;
      if (v > mxv) v = mxv;
    }
    return v;
  }
  function dataFinish(im){ im.pix = {}; im.writtenPix = {}; simRefreshData(im); }
  function dataNeigh(src, w, h, x, y, r){
    var out = [];
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++){
      var nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) out.push(src[ny * w + nx]);
    }
    return out;
  }
  function dataMedian(vals){
    var s = vals.slice().sort(function(a, b){ return a - b; });
    var mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  }
  function dataGauss(src, w, h, sigma){
    var rad = Math.max(1, Math.ceil(3 * sigma)), kern = [], sum = 0, k, i, j;
    for (k = -rad; k <= rad; k++){ var gw = Math.exp(-(k * k) / (2 * sigma * sigma)); kern.push(gw); sum += gw; }
    kern = kern.map(function(gw){ return gw / sum; });
    /* 端は既存の simGaussBlur1d と同じく座標クランプ（端画素の複製）で処理する */
    var tmp = new Array(src.length), out = new Array(src.length);
    for (i = 0; i < h; i++) for (j = 0; j < w; j++){
      var acc = 0;
      for (k = -rad; k <= rad; k++){ var nx = Math.max(0, Math.min(w - 1, j + k)); acc += src[i * w + nx] * kern[k + rad]; }
      tmp[i * w + j] = acc;
    }
    for (i = 0; i < h; i++) for (j = 0; j < w; j++){
      var acc2 = 0;
      for (k = -rad; k <= rad; k++){ var ny = Math.max(0, Math.min(h - 1, i + k)); acc2 += tmp[ny * w + j] * kern[k + rad]; }
      out[i * w + j] = acc2;
    }
    return out;
  }
  function dataConvolve(im, src, kern, ks){
    var w = im.w, h = im.h, half = Math.floor(ks / 2), out = new Array(src.length);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++){
      var acc = 0;
      for (var ky = 0; ky < ks; ky++) for (var kx = 0; kx < ks; kx++){
        var nx = Math.max(0, Math.min(w - 1, x + kx - half)), ny = Math.max(0, Math.min(h - 1, y + ky - half));
        acc += src[ny * w + nx] * kern[ky * ks + kx];
      }
      out[y * w + x] = dataStore(im, acc);
    }
    return out;
  }
  function dataApplyRaw(im, raw){ for (var i = 0; i < raw.length; i++) im.data[i] = dataStore(im, raw[i]); dataFinish(im); }
  function mathOp(label, f, desc){
    var im = needImg("run(\"" + cmd + "\")");
    simPushOp(im, function(v){
      var r = f(v);
      if (im.bit === 8 || im.bit === 16){
        var mxv = Math.pow(2, im.bit) - 1;
        r = Math.round(r);
        if (r < 0) r = 0;
        if (r > mxv) r = mxv;
      }
      return r;
    });
    step(line, desc);
    return SIM_UNK;
  }
  switch (base){
    case "8-bit": case "16-bit": case "32-bit": {
      var im = needImg("run(\"" + cmd + "\")"), target = parseInt(base, 10);
      if (im.bit === target){ step(line, "すでに " + target + " ビットなので、画素値は変わりません"); return SIM_UNK; }
      if (simHasData(im)){
        /* FIX191-ENG2: data がある場合は実値で換算する（値域は data から分かる） */
        var dMin = Infinity, dMax = -Infinity, di;
        for (di = 0; di < im.data.length; di++){ if (im.data[di] < dMin) dMin = im.data[di]; if (im.data[di] > dMax) dMax = im.data[di]; }
        if (!im.data.length){ dMin = 0; dMax = 0; }
        var dOld = im.bit;
        if (target === 32){ im.bit = 32; dataFinish(im); step(line, "32 ビット（浮動小数）に変換します。画素値はそのまま（現在の値の範囲 " + dMin + "〜" + dMax + " は変わらず）実数として扱われます。取り込んだ画像の実画素に適用しました"); return SIM_UNK; }
        if (dOld === 8 && target === 16){ im.bit = 16; dataFinish(im); step(line, "16 ビットに変換します。画素値は 0〜255 のまま保持されます（257 倍に広がることはありません）。より細かい階調が使えるようになるのは、この後に計算や描画で新しい値が生まれてからです。取り込んだ画像の実画素に適用しました"); return SIM_UNK; }
        var dto = Math.pow(2, target) - 1, dScale = dMax > dMin ? (dto + 1) / (dMax - dMin + 1) : 0;
        var dNew = im.data.map(function(v){ return dMax > dMin ? Math.max(0, Math.min(dto, Math.round((v - dMin) * dScale))) : 0; });
        im.bit = target; im.data = dNew; dataFinish(im);
        step(line, target + " ビットに変換します。現在の値の範囲（" + dMin + "〜" + dMax + "）が 0〜" + dto + " に換算されます" + (target === 8 ? "。階調は粗くなり、元には戻せません" : "") + "。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      var oldBit = im.bit;
      if (target === 32){ im.bit = 32; step(line, "32 ビット（浮動小数）に変換します。画素値はそのまま（" + (oldBit === 8 ? "0〜255 のまま" : "値の範囲は変わらず") + "）実数として扱われます"); return SIM_UNK; }
      if (oldBit === 8 && target === 16){
        /* TypeConverter.convertByteToShort は値をそのまま保持する（拡大しない） */
        im.bit = 16;
        step(line, "16 ビットに変換します。画素値は 0〜255 のまま保持されます（257 倍に広がることはありません）。より細かい階調が使えるようになるのは、この後に計算や描画で新しい値が生まれてからです");
        return SIM_UNK;
      }
      /* 16→8 / 32→8 / 32→16 は、現在の実際の値域を新しい範囲へ換算する（doScaling）。
         分布（buckets）が無い画像では現在の値域をモデルが保持していないため、
         範囲の数値を引用せず未確定として述べる（NX-N12） */
      var to = Math.pow(2, target) - 1, cMin = 0, cMax = to, rangeKnown = false;
      if (im.buckets){
        var rgr = simImgRangeNow(im);
        if (rgr){ cMin = rgr[0]; cMax = rgr[1]; rangeKnown = true; }
        if (rgr && rgr[1] > rgr[0]){
          var scale = (to + 1) / (rgr[1] - rgr[0] + 1);
          im.buckets = im.buckets.map(function(b){
            return [Math.max(0, Math.min(to, Math.round((b[0] - rgr[0]) * scale))), Math.max(0, Math.min(to, Math.round((b[1] - rgr[0]) * scale))), b[2]];
          });
        } else {
          im.buckets = im.buckets.map(function(b){ return [0, 0, b[2]]; });
        }
      }
      im.mapOps = [];
      im.bit = target;
      if (rangeKnown) step(line, target + " ビットに変換します。現在の値の範囲（" + cMin + "〜" + cMax + "）が 0〜" + to + " に換算されます" + (target === 8 ? "。階調は粗くなり、元には戻せません" : ""));
      else step(line, target + " ビットに変換します。現在の値の範囲はモデルでは未確定です" + (target === 8 ? "。階調は粗くなり、元には戻せません" : ""));
      return SIM_UNK;
    }
    case "RGB Color": {
      var im2 = needImg("run");
      if (simHasData(im2)){
        /* FIX191-ENG2: 各値 v を (v<<16)|(v<<8)|v へ詰め替える */
        im2.data = im2.data.map(function(v){ return (v << 16) | (v << 8) | v; });
        im2.bit = 24; im2.kind = "RGB"; dataFinish(im2);
        step(line, "RGB カラーに変換します（表示・保存用）。解析の測定は通常、グレースケールのまま行います。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      step(line, "RGB カラーに変換します（表示・保存用）。解析の測定は通常、グレースケールのまま行います"); im2.kind = "RGB"; return SIM_UNK;
    }
    case "Convert to Mask": case "Make Binary": {
      var im3 = needImg("run(\"" + cmd + "\")");
      if (!im3.thr){
        var r03 = simIsodata2(im3);
        if (r03){ im3.thr = [r03.lo, r03.hi]; step(line, "閾値が未設定のため、ImageJ の自動閾値（旧方式）で決まります。モデル画像では " + r03.lo + "〜" + r03.hi + " を前景として計算します"); }
        else { im3.thr = [0, 127]; step(line, "閾値が未設定のため、ImageJ が自動で決めた閾値を使います（モデルでは簡易に 0〜127 を前景として計算）"); }
      }
      var fg = simImgPct(im3, im3.thr[0], im3.thr[1]);
      var lo = im3.thr[0], hi = im3.thr[1];
      if (simHasData(im3)){
        simDataApply(im3, function(v){ return v >= lo && v <= hi ? 255 : 0; });
        simRefreshData(im3);
      } else {
        if (im3.buckets && !simIsUnk(fg)) im3.buckets = [[0, 0, Math.round((100 - fg) * 10) / 10], [255, 255, Math.round(fg * 10) / 10]];
        im3.mapOps.push({ f: function(v){ return v >= lo && v <= hi ? 255 : 0; } });
      }
      im3.kind = "2値（マスク）"; im3.thr = null; im3.bit = 8;
      step(line, "二値化します。閾値 " + lo + "〜" + hi + " の画素は 255（白）、それ以外はすべて 0（黒）になります" + (simIsUnk(fg) ? "" : "（モデルでは白が全体の約 " + Math.round(fg) + "%）") + "。中間の灰色は消えます");
      return SIM_UNK;
    }
    case "Invert": {
      var im4 = needImg("run(\"Invert\")"), mx = Math.pow(2, im4.bit) - 1;
      simPushOp(im4, function(v){ return mx - v; });
      step(line, "画素値を反転します（" + mx + " − 値）。たとえば暗い画素 30 は " + (mx - 30) + " に、明るい画素 200 は " + (mx - 200) + " になります");
      return SIM_UNK;
    }
    case "Measure": {
      var im5 = needImg("run(\"Measure\")");
      var row = simResultRow(S, S.roi);
      S.results.push(row);
      step(line, "測定を実行し、結果表に1行追加します" + (S.roi ? "（対象は選択中の ROI）" : "（対象は画像全体）") + "。モデルでは 面積 " + simFmt(row.Area) + "、平均 " + simFmt(row.Mean) + "、最小 " + simFmt(row.Min) + "、最大 " + simFmt(row.Max) + " です（測定項目は Set Measurements の設定に依存します）");
      return SIM_UNK;
    }
    case "Analyze Particles": {
      var im6 = needImg("run(\"Analyze Particles\")");
      var mSz = /size=([0-9.]+)-([0-9.]+|Infinity)/.exec(opt);
      if (simHasData(im6)){
        /* FIX191-ENG2: data がある場合は 8 近傍連結ラベリングで実数する */
        if (im6.kind !== "2値（マスク）" && !im6.thr){
          warn(line, "Analyze Particles の前に閾値設定（または二値化）がありません", "閾値がないと対象を背景と区別できず、正しく数えられません。setAutoThreshold や setThreshold を前に置いてください。");
          step(line, "粒子解析は実行されません。閾値が設定されていないため、取り込んだ画像では粒子を数えません");
          return SIM_UNK;
        }
        var isFg = im6.kind === "2値（マスク）"
          ? function(v){ return v === 255; }
          : function(v){ return v >= im6.thr[0] && v <= im6.thr[1]; };
        var pw = im6.w, ph = im6.h, seen = new Uint8Array(pw * ph), pCount = 0;
        var szMin = mSz ? parseFloat(mSz[1]) : 0, szMax = mSz ? (mSz[2] === "Infinity" ? Infinity : parseFloat(mSz[2])) : Infinity;
        var vsc = simVoxelAreaScale(im6);
        for (var py = 0; py < ph; py++) for (var px = 0; px < pw; px++){
          var p0 = py * pw + px;
          if (seen[p0] || !isFg(im6.data[p0])) continue;
          var stack = [p0], area = 0, psum = 0, pmin = Infinity, pmax = -Infinity;
          seen[p0] = 1;
          while (stack.length){
            var cur = stack.pop(), cx = cur % pw, cy = Math.floor(cur / pw), cv = im6.data[cur];
            area++; psum += cv; if (cv < pmin) pmin = cv; if (cv > pmax) pmax = cv;
            for (var ddy = -1; ddy <= 1; ddy++) for (var ddx = -1; ddx <= 1; ddx++){
              if (!ddx && !ddy) continue;
              var nnx = cx + ddx, nny = cy + ddy;
              if (nnx < 0 || nnx >= pw || nny < 0 || nny >= ph) continue;
              var ni = nny * pw + nnx;
              if (!seen[ni] && isFg(im6.data[ni])){ seen[ni] = 1; stack.push(ni); }
            }
          }
          var calArea = (typeof vsc === "number") ? area * vsc : area;
          if (calArea < szMin || calArea > szMax) continue;
          S.results.push({ Label: im6.title, Area: calArea, Mean: Math.round(psum / area * 100) / 100, Min: pmin, Max: pmax });
          pCount++;
        }
        step(line, "粒子解析を実行します。取り込んだ画像の実画素から " + pCount + " 個の粒子を数え、結果表に " + pCount + " 行追加しました" + (mSz ? "（対象の大きさは " + mSz[1] + "〜" + mSz[2] + "）" : "") + (/summarize/.test(opt) ? "（Summary 表は対象外です）" : ""));
        return SIM_UNK;
      }
      if (im6.kind !== "2値（マスク）" && !im6.thr) warn(line, "Analyze Particles の前に閾値設定（または二値化）がありません", "閾値がないと対象を背景と区別できず、正しく数えられません。setAutoThreshold や setThreshold を前に置いてください。");
      step(line, "粒子解析を実行します。二値化された白い連結領域を1つずつ数え、大きさや形状を結果表に出します" + (mSz ? "（対象の大きさは " + mSz[1] + "〜" + mSz[2] + "）" : "") + (/summarize/.test(opt) ? "。summarize 指定のため、件数などの要約が Summary 表にも出ます" : "") + "。件数そのものは画像依存のため、モデルでは算出できません");
      return SIM_UNK;
    }
    case "Watershed": {
      var im7 = needImg("run(\"Watershed\")");
      if (im7.kind !== "2値（マスク）") warn(line, "Watershed は二値画像に使う処理です", "先に Convert to Mask などで二値化してください。");
      step(line, "くっついた粒子を、細いくびれの部分で切り離します（距離変換を使った分離処理）");
      return SIM_UNK;
    }
    case "Gaussian Blur": {
      var im8 = needImg("run"); var sg = optNum("sigma");
      if (simHasData(im8)){
        var sgv = sg === null ? 2 : sg;
        if (sgv > 0) dataApplyRaw(im8, dataGauss(im8.data, im8.w, im8.h, sgv));
        else dataFinish(im8);
        step(line, "ガウスぼかしをかけます（sigma=" + sgv + "）。画素が周囲となじみ、細かいノイズが減る一方、輪郭も少し甘くなります。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      im8.spatial = true; step(line, "ガウスぼかしをかけます" + (sg ? "（sigma=" + sg + "）" : "") + "。画素が周囲となじみ、細かいノイズが減る一方、輪郭も少し甘くなります"); return SIM_UNK;
    }
    case "Median": case "Mean": {
      var im9 = needImg("run"); var rd = optNum("radius");
      if (simHasData(im9)){
        var rdv = Math.max(0, Math.round(rd === null ? 2 : rd));
        var src9 = im9.data.slice(), raw9 = new Array(src9.length);
        for (var y9 = 0; y9 < im9.h; y9++) for (var x9 = 0; x9 < im9.w; x9++){
          var nb9 = dataNeigh(src9, im9.w, im9.h, x9, y9, rdv);
          raw9[y9 * im9.w + x9] = base === "Median" ? dataMedian(nb9) : nb9.reduce(function(a, b){ return a + b; }, 0) / nb9.length;
        }
        dataApplyRaw(im9, raw9);
        step(line, (base === "Median" ? "メディアン" : "平均") + "フィルタをかけます（半径 " + rdv + "）。ノイズが減ります。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      im9.spatial = true; step(line, (base === "Median" ? "メディアン" : "平均") + "フィルタをかけます" + (rd ? "（半径 " + rd + "）" : "") + "。ノイズが減ります"); return SIM_UNK;
    }
    case "Despeckle": {
      var imA = needImg("run");
      if (simHasData(imA)){
        var srcA = imA.data.slice(), rawA = new Array(srcA.length);
        for (var yA = 0; yA < imA.h; yA++) for (var xA = 0; xA < imA.w; xA++) rawA[yA * imA.w + xA] = dataMedian(dataNeigh(srcA, imA.w, imA.h, xA, yA, 1));
        dataApplyRaw(imA, rawA);
        step(line, "孤立したノイズ画素を取り除きます（メディアンフィルタ相当）。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imA.spatial = true; step(line, "孤立したノイズ画素を取り除きます（メディアンフィルタ相当）"); return SIM_UNK;
    }
    case "Sharpen": {
      var imB = needImg("run");
      if (simHasData(imB)){
        imB.data = dataConvolve(imB, imB.data.slice(), [-1, -1, -1, -1, 12, -1, -1, -1, -1].map(function(v){ return v / 4; }), 3);
        dataFinish(imB);
        step(line, "輪郭を強調します。ノイズも目立ちやすくなります。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imB.spatial = true; step(line, "輪郭を強調します。ノイズも目立ちやすくなります"); return SIM_UNK;
    }
    case "Find Edges": {
      var imC = needImg("run");
      if (simHasData(imC)){
        var srcC = imC.data.slice(), rawC = new Array(srcC.length), kxC = [-1, 0, 1, -2, 0, 2, -1, 0, 1], kyC = [-1, -2, -1, 0, 0, 0, 1, 2, 1];
        for (var yC = 0; yC < imC.h; yC++) for (var xC = 0; xC < imC.w; xC++){
          var gx = 0, gy = 0;
          for (var ky2 = 0; ky2 < 3; ky2++) for (var kx2 = 0; kx2 < 3; kx2++){
            var nxC = Math.max(0, Math.min(imC.w - 1, xC + kx2 - 1)), nyC = Math.max(0, Math.min(imC.h - 1, yC + ky2 - 1));
            var vv = srcC[nyC * imC.w + nxC];
            gx += vv * kxC[ky2 * 3 + kx2]; gy += vv * kyC[ky2 * 3 + kx2];
          }
          rawC[yC * imC.w + xC] = Math.sqrt(gx * gx + gy * gy);
        }
        dataApplyRaw(imC, rawC);
        step(line, "明るさの変化が大きい場所（輪郭）だけを抽出します。平らな部分はほぼ黒になります。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imC.spatial = true; step(line, "明るさの変化が大きい場所（輪郭）だけを抽出します。平らな部分はほぼ黒になります"); return SIM_UNK;
    }
    case "Remove Outliers": {
      var imD = needImg("run");
      if (simHasData(imD)){
        var rO = optNum("radius"), tO = optNum("threshold"), wO = /which=(bright|dark)/i.exec(opt);
        var rOv = Math.max(0, Math.round(rO === null ? 2 : rO)), tOv = tO === null ? 50 : tO, wOv = wO ? wO[1].toLowerCase() : "bright";
        var srcD = imD.data.slice(), rawD = srcD.slice();
        for (var yD = 0; yD < imD.h; yD++) for (var xD = 0; xD < imD.w; xD++){
          var medD = dataMedian(dataNeigh(srcD, imD.w, imD.h, xD, yD, rOv)), vD = srcD[yD * imD.w + xD];
          if (wOv === "bright" ? (vD - medD > tOv) : (medD - vD > tOv)) rawD[yD * imD.w + xD] = medD;
        }
        dataApplyRaw(imD, rawD);
        step(line, "周囲から極端に外れた画素（飛び値ノイズ）だけを周囲の値で置き換えます。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imD.spatial = true; step(line, "周囲から極端に外れた画素（飛び値ノイズ）だけを周囲の値で置き換えます"); return SIM_UNK;
    }
    case "Unsharp Mask": {
      var imE = needImg("run");
      if (simHasData(imE)){
        var rU = optNum("radius"), wU = optNum("weight");
        var rUv = rU === null ? 2 : rU, wUv = wU === null ? 0.60 : wU;
        var blurU = dataGauss(imE.data, imE.w, imE.h, Math.max(0.01, rUv));
        var rawE = imE.data.map(function(v, i){ return v + wUv * (v - blurU[i]); });
        dataApplyRaw(imE, rawE);
        step(line, "アンシャープマスクで輪郭を強調します。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imE.spatial = true; step(line, "アンシャープマスクで輪郭を強調します"); return SIM_UNK;
    }
    case "Convolve": {
      var imF = needImg("run");
      if (simHasData(imF)){
        var tm1 = /text1=/.exec(opt), kern = null;
        if (tm1){
          var kTxt = opt.slice(tm1.index + tm1[0].length).replace(/[\[\]]/g, " ");
          var kEnd = kTxt.search(/text[0-9]=|normalize/);
          if (kEnd >= 0) kTxt = kTxt.slice(0, kEnd);
          var kNums = kTxt.split(/[\s,]+/).filter(function(s){ return s.length; }).map(Number);
          var kSide = Math.sqrt(kNums.length);
          if (kNums.length && kNums.every(function(n){ return isFinite(n); }) && Number.isInteger(kSide)) kern = { nums: kNums, side: kSide };
        }
        if (!kern) throw simErr(line, "未対応：実画像（取り込んだ画像）では「Convolve」はカーネル指定（text1=）がないため未対応です", "モデル画像では説明のみ表示されますが、実画像ではカーネルが指定されない限り実画素への適用を確定できないため、後続結果は生成しません。");
        imF.data = dataConvolve(imF, imF.data.slice(), kern.nums, kern.side);
        dataFinish(imF);
        step(line, "指定したカーネルで畳み込み（フィルタ処理）をします。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      imF.spatial = true; step(line, "指定したカーネルで畳み込み（フィルタ処理）をします"); return SIM_UNK;
    }
    case "Subtract Background": { var imG = needImg("run"); imG.spatial = true; var rb = optNum("rolling"); step(line, "背景のムラ（シェーディング）を推定して差し引きます" + (rb ? "（rolling ball 半径 " + rb + "）" : "") + "。対象の明るさが均一な背景の上にそろいます"); return SIM_UNK; }
    case "Z Project": {
      var imH = needImg("run(\"Z Project\")");
      var proj = /projection=\[([^\]]+)\]/.exec(opt), pn = proj ? proj[1] : "Max Intensity";
      if (imH.slices <= 1 && imH.frames <= 1){ warn(line, "Z Project はスタック（複数スライス）が必要です", "ImageJ では \"Stack required\" エラーになり、投影は行われません。今の画像はスライスが1枚だけです。"); step(line, "Z 投影（" + pn + "）は実行されません（スタックが必要です）"); return SIM_UNK; }
      imH.slices = 1;
      step(line, "スタックを Z 方向に投影して1枚にします（" + pn + "）" + (pn.indexOf("Max") >= 0 ? "。各画素で最も明るいスライスの値が残り、焦点の合った信号を拾いやすい反面、ノイズの最大値も拾います" : pn.indexOf("Sum") >= 0 ? "。各画素でスライスの合計になり、全体に明るくなります" : "。各画素でスライスの平均を取ります"));
      return SIM_UNK;
    }
    case "Split Channels": {
      var imI = needImg("run(\"Split Channels\")");
      if (imI.channels <= 1){ warn(line, "Split Channels は複合画像（複数チャンネル）が必要です", "ImageJ では \"Multichannel image required\" エラーになり、分割は行われません。今の画像はチャンネルが1つだけです。"); step(line, "チャンネル分割は実行されません（複合画像が必要です）"); return SIM_UNK; }
      var parts = [];
      for (var ci = 0; ci < imI.channels; ci++){ var cp = Object.assign({}, imI, { title: "C" + (ci + 1) + "-" + imI.title, channels: 1, pix: {}, writtenPix: {}, buckets: imI.buckets ? imI.buckets.slice() : null, mapOps: imI.mapOps.slice() }); cp.__ijid = S.newImgId(); parts.push(cp); } /* R7-99: 分割後の各画像は別画像なので新しい安定 ID */
      S.images.splice.apply(S.images, [S.active, 1].concat(parts)); S.active = S.active;
      step(line, "チャンネルごとに " + parts.length + " 枚の画像へ分割します");
      return SIM_UNK;
    }
    case "Merge Channels...": step(line, "複数チャンネルを1枚の複合画像に合成します"); return SIM_UNK;
    case "Duplicate": {
      var imJ = needImg("run(\"Duplicate\")");
      var tm = /title=([^\s]+)/.exec(opt);
      var dup = Object.assign({}, imJ, { title: tm ? tm[1] : imJ.title + "-1", pix: {}, writtenPix: {}, buckets: imJ.buckets ? imJ.buckets.slice() : null, mapOps: imJ.mapOps.slice() });
      if (simHasData(imJ)) dup.data = imJ.data.slice(); /* FIX191-ENG2: 実画像は data も独立に複製する */
      dup.__ijid = S.newImgId(); /* R7-99: 複製は別画像なので新しい安定 ID */
      S.images.push(dup);
      step(line, "画像のコピー「" + dup.title + "」を作ります（元画像は変わりません）");
      return SIM_UNK;
    }
    case "Close All": S.images = []; S.active = -1; step(line, "開いている画像をすべて閉じます"); return SIM_UNK;
    case "Close": {
      var imK = img();
      if (imK){ step(line, "画像「" + imK.title + "」を閉じます"); S.images.splice(S.active, 1); if (S.active >= S.images.length) S.active = S.images.length - 1; }
      return SIM_UNK;
    }
    case "Crop": {
      var imL = needImg("run(\"Crop\")");
      if (S.roi && typeof S.roi.w === "number"){
        if (simHasData(imL) && typeof S.roi.h === "number"){
          /* FIX191-ENG2: data を ROI の範囲（画像内にクランプ）で切り抜く */
          var cx0 = Math.max(0, Math.min(imL.w, Math.round(S.roi.x || 0))), cy0 = Math.max(0, Math.min(imL.h, Math.round(S.roi.y || 0)));
          var cx1 = Math.max(cx0, Math.min(imL.w, Math.round((S.roi.x || 0) + S.roi.w))), cy1 = Math.max(cy0, Math.min(imL.h, Math.round((S.roi.y || 0) + S.roi.h)));
          var cData = [];
          for (var cyy = cy0; cyy < cy1; cyy++) for (var cxx = cx0; cxx < cx1; cxx++) cData.push(imL.data[cyy * imL.w + cxx]);
          imL.data = cData; imL.w = cx1 - cx0; imL.h = cy1 - cy0; dataFinish(imL);
          step(line, "ROI の範囲で切り抜きます（新しい大きさは " + imL.w + "×" + imL.h + "）。取り込んだ画像の実画素に適用しました");
          S.roi = null;
          return SIM_UNK;
        }
        imL.w = S.roi.w; imL.h = S.roi.h; step(line, "ROI の範囲で切り抜きます（新しい大きさは " + imL.w + "×" + imL.h + "）"); S.roi = null;
      }
      else step(line, "切り抜きですが、ROI がないため変化はありません");
      return SIM_UNK;
    }
    case "Scale": {
      var imM = needImg("run"); var fx = optNum("x");
      if (simHasData(imM) && fx){
        /* FIX191-ENG2: 双線形補間でリサイズする */
        var nwM = Math.max(1, Math.round(imM.w * fx)), nhM = Math.max(1, Math.round(imM.h * fx));
        var srcM = imM.data.slice(), rawM = new Array(nwM * nhM);
        for (var dyM = 0; dyM < nhM; dyM++) for (var dxM = 0; dxM < nwM; dxM++){
          var sxM = Math.max(0, Math.min(imM.w - 1, (dxM + 0.5) / fx - 0.5)), syM = Math.max(0, Math.min(imM.h - 1, (dyM + 0.5) / fx - 0.5));
          var x0M = Math.floor(sxM), y0M = Math.floor(syM), x1M = Math.min(imM.w - 1, x0M + 1), y1M = Math.min(imM.h - 1, y0M + 1);
          var axM = sxM - x0M, ayM = syM - y0M;
          rawM[dyM * nwM + dxM] = srcM[y0M * imM.w + x0M] * (1 - axM) * (1 - ayM) + srcM[y0M * imM.w + x1M] * axM * (1 - ayM) + srcM[y1M * imM.w + x0M] * (1 - axM) * ayM + srcM[y1M * imM.w + x1M] * axM * ayM;
        }
        imM.w = nwM; imM.h = nhM; imM.data = rawM.map(function(v){ return dataStore(imM, v); }); dataFinish(imM);
        step(line, "画像を拡大・縮小します（倍率 " + fx + "、新しい大きさ " + imM.w + "×" + imM.h + "）。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      if (fx && typeof imM.w === "number"){ imM.w = Math.round(imM.w * fx); imM.h = Math.round(imM.h * fx); } step(line, "画像を拡大・縮小します" + (fx ? "（倍率 " + fx + "、新しい大きさ " + imM.w + "×" + imM.h + "）" : "")); imM.spatial = true; return SIM_UNK;
    }
    case "Rotate 90 Degrees Right": case "Rotate 90 Degrees Left": {
      var imN = needImg("run");
      if (simHasData(imN)){
        /* FIX191-ENG2: data を転置し、幅と高さを入れ替える */
        var srcN = imN.data.slice(), rawN = new Array(srcN.length), right = base === "Rotate 90 Degrees Right";
        for (var yN = 0; yN < imN.h; yN++) for (var xN = 0; xN < imN.w; xN++){
          var dxN = right ? (imN.h - 1 - yN) : yN, dyN = right ? xN : (imN.w - 1 - xN);
          rawN[dyN * imN.h + dxN] = srcN[yN * imN.w + xN];
        }
        imN.data = rawN; var tmpN = imN.w; imN.w = imN.h; imN.h = tmpN; dataFinish(imN);
        step(line, "画像を90度回転します（幅と高さが入れ替わります）。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      var tmp = imN.w; imN.w = imN.h; imN.h = tmp; step(line, "画像を90度回転します（幅と高さが入れ替わります）"); return SIM_UNK;
    }
    case "Flip Horizontally": case "Flip Vertically": {
      var imFl = needImg("run");
      if (simHasData(imFl)){
        var srcF = imFl.data.slice(), horiz = base.indexOf("Horizontally") >= 0;
        for (var yF = 0; yF < imFl.h; yF++) for (var xF = 0; xF < imFl.w; xF++){
          var sxF = horiz ? (imFl.w - 1 - xF) : xF, syF = horiz ? yF : (imFl.h - 1 - yF);
          imFl.data[yF * imFl.w + xF] = srcF[syF * imFl.w + sxF];
        }
        dataFinish(imFl);
        step(line, "画像を" + (horiz ? "左右" : "上下") + "に反転します（画素値そのものは変わりません）。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      step(line, "画像を" + (base.indexOf("Horizontally") >= 0 ? "左右" : "上下") + "に反転します（画素値そのものは変わりません）"); return SIM_UNK;
    }
    case "Set Scale": { var ds = optNum("distance"), kn = optNum("known");
      /* D1 の兄弟表面: Set Scale も同じ空間校正なので、ボクセルサイズへ反映する */
      var imSS = img();
      if (imSS && ds && kn){ var um = /unit=([^\s]+)/.exec(opt); var uSS = um ? (um[1] === "um" ? "µm" : um[1]) : simVoxel(imSS)[3]; imSS.voxel = [kn / ds, kn / ds, simVoxel(imSS)[2], uSS]; }
      step(line, "スケール校正を設定します" + (ds && kn ? "（" + ds + " px = " + kn + " 単位）" : "") + "。以後の測定結果は実寸で出ます"); return SIM_UNK; }
    case "Set Measurements": step(line, "測定する項目（面積・平均・重心など）を設定します。以後の Measure の結果表に反映されます"); return SIM_UNK;
    case "Scale Bar": { var bw = optNum("width"); step(line, "スケールバーを画像に焼き込みます" + (bw ? "（幅 " + bw + " 単位）" : "") + "。画素として描かれるため、後から消せません"); return SIM_UNK; }
    case "Enhance Contrast": {
      var imO = needImg("run(\"Enhance Contrast\")");
      var rg = simImgRange(imO);
      if (rg && rg[1] > rg[0]){ var mn2 = rg[0], sc = 255 / (rg[1] - rg[0]); simPushOp(imO, function(v){ return (v - mn2) * sc; }); }
      step(line, "コントラストを広げます。最も暗い画素が 0、最も明るい画素が 255 付近になるよう画素値を引き伸ばします");
      return SIM_UNK;
    }
    case "Apply LUT": step(line, "現在の表示 LUT（色の対応）を画素値に適用します。閾値が設定されている場合は、その見た目が画素値に焼き込まれます"); return SIM_UNK;
    case "Threshold": warn(line, "run(\"Threshold...\") はダイアログを開く操作です", "マクロでは通常、setThreshold や setAutoThreshold で数値を直接指定します。"); step(line, "Threshold ダイアログが開きます"); return SIM_UNK;
    case "Erode": case "Dilate": case "Fill Holes": case "Skeletonize": case "Outline": case "Distance Map": {
      var imP = needImg("run(\"" + cmd + "\")");
      if (imP.kind !== "2値（マスク）") warn(line, cmd + " は二値画像向けの処理です", "先に二値化してください。グレースケールでは意図しない結果になります。");
      var txts = { "Erode": "白い領域の輪郭を1画素ずつ削ります（細い部分は消えます）", "Dilate": "白い領域の輪郭を1画素ずつ広げます（近い粒子はくっつきます）", "Fill Holes": "白い領域の中の黒い穴を埋めます", "Skeletonize": "白い領域を1画素幅の骨格（中心線）まで細くします", "Outline": "白い領域の輪郭線だけを残します", "Distance Map": "各画素について、背景までの距離を明るさにした画像に変換します" };
      if (simHasData(imP) && (base === "Erode" || base === "Dilate" || base === "Fill Holes" || base === "Outline")){
        /* FIX191-ENG2: 二値形態素を 8 近傍で実適用する（画像外は背景 0 として扱う） */
        var srcP = imP.data.slice(), rawP = new Array(srcP.length).fill(0), pwP = imP.w, phP = imP.h;
        var atP = function(x, y){ return (x < 0 || x >= pwP || y < 0 || y >= phP) ? 0 : srcP[y * pwP + x]; };
        if (base === "Fill Holes"){
          var reach = new Uint8Array(pwP * phP), qP = [];
          for (var bx = 0; bx < pwP; bx++){ if (srcP[bx] === 0){ reach[bx] = 1; qP.push(bx); } if (srcP[(phP - 1) * pwP + bx] === 0){ reach[(phP - 1) * pwP + bx] = 1; qP.push((phP - 1) * pwP + bx); } }
          for (var by = 0; by < phP; by++){ if (srcP[by * pwP] === 0){ reach[by * pwP] = 1; qP.push(by * pwP); } if (srcP[by * pwP + pwP - 1] === 0){ reach[by * pwP + pwP - 1] = 1; qP.push(by * pwP + pwP - 1); } }
          while (qP.length){
            var curP = qP.pop(), cxP = curP % pwP, cyP = Math.floor(curP / pwP);
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function(dd){
              var nxP = cxP + dd[0], nyP = cyP + dd[1];
              if (nxP < 0 || nxP >= pwP || nyP < 0 || nyP >= phP) return;
              var niP = nyP * pwP + nxP;
              if (!reach[niP] && srcP[niP] === 0){ reach[niP] = 1; qP.push(niP); }
            });
          }
          for (var fi = 0; fi < srcP.length; fi++) rawP[fi] = (srcP[fi] === 0 && reach[fi]) ? 0 : 255;
        } else {
          for (var yP = 0; yP < phP; yP++) for (var xP = 0; xP < pwP; xP++){
            var anyFg = false, allFg = true, anyBg = false;
            for (var ddy2 = -1; ddy2 <= 1; ddy2++) for (var ddx2 = -1; ddx2 <= 1; ddx2++){
              var nv = atP(xP + ddx2, yP + ddy2);
              if (nv === 255) anyFg = true; else { allFg = false; anyBg = true; }
            }
            if (base === "Erode") rawP[yP * pwP + xP] = allFg ? 255 : 0;
            else if (base === "Dilate") rawP[yP * pwP + xP] = anyFg ? 255 : 0;
            else rawP[yP * pwP + xP] = (srcP[yP * pwP + xP] === 255 && anyBg) ? 255 : 0;
          }
        }
        imP.data = rawP; dataFinish(imP);
        step(line, txts[base] + "。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      step(line, txts[base]); return SIM_UNK;
    }
    case "Find Maxima": needImg("run"); step(line, "局所的に最も明るい点（極大点）を検出します。件数は画像とノイズ許容値に依存するため、モデルでは算出できません"); return SIM_UNK;
    case "Plot Profile": needImg("run"); step(line, "プロファイルのグラフが新しいウィンドウに表示されます"); return SIM_UNK;
    case "Histogram": needImg("run"); step(line, "ヒストグラムのウィンドウが新しく開きます"); return SIM_UNK;
    case "FFT": case "Bandpass Filter": { var imQ = needImg("run"); imQ.spatial = true; step(line, "周波数領域での処理（" + base + "）を行います。周期的なノイズの除去などに使います"); return SIM_UNK; }
    case "Select All": { var imR = needImg("run"); S.roi = { type: "rectangle", x: 0, y: 0, w: imR.w, h: imR.h }; step(line, "画像全体を ROI として選択します"); return SIM_UNK; }
    case "Select None": S.roi = null; step(line, "ROI の選択を解除します"); return SIM_UNK;
    case "Restore Selection": step(line, "直前の ROI を復元します"); return SIM_UNK;
    case "Create Selection": step(line, "閾値の範囲から、輪郭に沿った ROI を作成します"); return SIM_UNK;
    case "Draw": step(line, "現在の ROI の輪郭を画像に描き込みます"); return SIM_UNK;
    case "Fill": step(line, "現在の ROI の中を前景色で塗りつぶします"); return SIM_UNK;
    case "Clear": step(line, "現在の ROI の中を背景色で消去します"); return SIM_UNK;
    case "Grays": case "Fire": case "Ice": case "Spectrum": step(line, "表示 LUT を「" + base + "」に変えます（見た目だけの変更で、画素値は変わりません）"); return SIM_UNK;
    case "Add": { var adv = Math.trunc(optNum("value") || 0); return mathOp(base, function(v){ return v + adv; }, "全画素に " + adv + " を足します。255 を超えた分は 255 で止まります（8ビットの場合）"); }
    case "Subtract": { var sbv = Math.trunc(optNum("value") || 0); return mathOp(base, function(v){ return v - sbv; }, "全画素から " + sbv + " を引きます。0 未満は 0 で止まります"); }
    case "Multiply": { var mlv = optNum("value"); if (mlv === null) mlv = 1; return mathOp(base, function(v){ return v * mlv; }, "全画素に " + mlv + " を掛けます。明るさ全体が比例して変わります"); }
    case "Divide": {
      var dvv = optNum("value"); if (dvv === null) dvv = 1;
      if (dvv === 0){
        var imdv = needImg("run(\"Divide\")");
        if (imdv.bit !== 32){ step(line, "0 で割る指定です。ImageJ では 8/16 ビット画像では何も実行されず、画素値は変わりません"); return SIM_UNK; }
        imdv.buckets = null; imdv.mapOps = [];
        step(line, "0 で割る指定です。32 ビットでは 0 でない画素は Infinity、0 の画素は NaN になります（以降の画素値の計算はモデルでは追えません）");
        return SIM_UNK;
      }
      return mathOp(base, function(v){ return v / dvv; }, "全画素を " + dvv + " で割ります");
    }
    case "Gamma": {
      var gv = optNum("value"); if (gv === null) gv = 1;
      if (gv < 0.05 || gv > 5){ step(line, "Gamma の値 " + gv + " は範囲（0.05〜5.0）外のため、ダイアログがキャンセルされ、画像は変わりません"); return SIM_UNK; }
      return mathOp(base, function(v){ return 255 * Math.pow(Math.max(0, v) / 255, gv); }, "ガンマ補正（値 " + gv + "）をかけます。中間の明るさが" + (gv < 1 ? "持ち上がり" : "沈み") + "、黒と白の端はほぼ変わりません");
    }
    case "Min": { var mnv = optNum("value"); if (mnv === null) mnv = 0; mnv = Math.trunc(mnv); return mathOp(base, function(v){ return Math.max(v, mnv); }, "画素値の下限を " + mnv + " にします。" + mnv + " より暗い画素はすべて " + mnv + " まで持ち上がります（Min は「最小値をこの値にする」という意味です）"); }
    case "Max": { var mxu = optNum("value"); if (mxu === null) mxu = 0; mxu = Math.trunc(mxu); return mathOp(base, function(v){ return Math.min(v, mxu); }, "画素値の上限を " + mxu + " にします。" + mxu + " より明るい画素はすべて " + mxu + " まで下がります（Max は「最大値をこの値にする」という意味です）"); }
    case "AND": case "OR": case "XOR": {
      /* 値は2進数文字列として解釈される（ImageMath: Integer.parseInt(value, 2)） */
      var bm = /value=([^\s]+)/i.exec(opt), braw = bm ? bm[1] : null;
      if (braw === null || !/^[01]+$/.test(braw)){ step(line, base + " の値" + (braw ? "「" + braw + "」" : "") + "は2進数として読めないため、ImageJ ではエラー（Binary number required）になり実行されません"); return SIM_UNK; }
      var bv2 = parseInt(braw, 2);
      var bf = base === "AND" ? function(v){ return v & bv2; } : base === "OR" ? function(v){ return v | bv2; } : function(v){ return v ^ bv2; };
      return mathOp(base, bf, "全画素にビット演算 " + base + "（2進数 " + braw + " ＝ 10進数 " + bv2 + "）を行います");
    }
    case "Set": { var stv = optNum("value"); if (stv === null) stv = 0; return mathOp(base, function(){ return stv; }, "全画素を " + stv + " に設定します"); }
    case "Reciprocal": {
      var imrc = needImg("run(\"Reciprocal\")");
      if (imrc.bit !== 32){ step(line, "Reciprocal は 32 ビット画像専用のため、この画像ではキャンセルされ、何も変わりません"); return SIM_UNK; }
      if (imrc.buckets && simImgPct(imrc, 0, 0) > 0){ imrc.buckets = null; imrc.mapOps = []; step(line, "逆数を取ります。0 の画素は NaN になります（以降の画素値の計算はモデルでは追えません）"); return SIM_UNK; }
      return mathOp(base, function(v){ return v === 0 ? NaN : 1 / v; }, "各画素の逆数（1÷値）を取ります");
    }
    case "Macro": step(line, "指定したマクロ式を全画素に適用します（式の内容はモデルでは追えません）"); return SIM_UNK;
    case "Log": return mathOp(base, function(v){ return v > 0 ? Math.log(v) * (255 / Math.log(255)) : 0; }, "画素値に対数変換をかけます。暗い部分の差が広がり、最大値は最大値のままです");
    case "Exp": return mathOp(base, function(v){ return Math.exp(v / (255 / Math.log(255))); }, "画素値に指数変換をかけます。明るい部分の差が広がります");
    case "Square": return mathOp(base, function(v){ return v * v; }, "画素値を2乗します（8ビットでは16以上の画素がすべて255になります）");
    case "Square Root": return mathOp(base, function(v){ return Math.sqrt(Math.max(0, v)); }, "画素値の平方根を取ります（8ビットでは全体に値が小さくなります。引き伸ばしたい場合は先に32ビット化します）");
    case "Abs": return mathOp(base, function(v){ return Math.abs(v); }, "画素値の絶対値を取ります");
    case "Stack to Images": step(line, "スタックをスライスごとの別画像にばらします"); return SIM_UNK;
    case "Images to Stack": step(line, "開いている画像を1つのスタックにまとめます"); return SIM_UNK;
    case "Line Width": step(line, "線の太さの初期設定を変えます"); return SIM_UNK;
    case "Properties": step(line, "画像のプロパティ（寸法・単位など）のダイアログが開きます"); return SIM_UNK;
    case "Rotate": { var imS = needImg("run"); imS.spatial = true; step(line, "画像を任意の角度で回転します。はみ出し部分は切り取られ、隅には背景が入ります"); return SIM_UNK; }
    case "Translate": {
      var imT = img();
      if (imT && simHasData(imT)){
        /* FIX191-ENG2: data をずらし、はみ出しは切り捨て、空きは 0 で埋める */
        var txT = Math.trunc(optNum("x") || 0), tyT = Math.trunc(optNum("y") || 0);
        var srcT = imT.data.slice(), rawT = new Array(srcT.length).fill(0);
        for (var yT = 0; yT < imT.h; yT++) for (var xT = 0; xT < imT.w; xT++){
          var nxT = xT + txT, nyT = yT + tyT;
          if (nxT >= 0 && nxT < imT.w && nyT >= 0 && nyT < imT.h) rawT[nyT * imT.w + nxT] = srcT[yT * imT.w + xT];
        }
        imT.data = rawT; dataFinish(imT);
        step(line, "画像をずらします（ずれた分、反対側には背景が入ります）。取り込んだ画像の実画素に適用しました");
        return SIM_UNK;
      }
      step(line, "画像をずらします（ずれた分、反対側には背景が入ります）"); return SIM_UNK;
    }
    case "Canvas Size": step(line, "キャンバス（画像の枠）の大きさを変えます"); return SIM_UNK;
    case "Enlarge": step(line, "ROI を指定量だけ拡大・縮小します"); return SIM_UNK;
    case "Save": step(line, "画像を現在のファイル名で上書き保存します"); return SIM_UNK;
    case "Straighten": step(line, "選択した直線が水平になるよう画像を回転・切り抜きします"); return SIM_UNK;
    case "Interpolate": step(line, "ROI の輪郭をなめらかに補間します"); return SIM_UNK;
  }
  var best = null, bestD = 3;
  SIM_CMD_KEYS.forEach(function(k){ var d = simLev(base.toLowerCase(), k.replace(/\.\.\.$/, "").toLowerCase()); if (d < bestD){ bestD = d; best = k; } });
  throw simErr(line, "未対応：メニューコマンド「" + cmd + "」はモデルで未対応です", best ? "もしかして「" + best + "」ですか。後続結果は生成しません。" : "実在・効果を確認できないため、後続結果は生成しません。");
}

/* ---------- terms ---------- */
var termFilter = { cat: "all", kw: "" };

export{simParse,simLex,simRunProgram,simRunPaths,simFmt,simIsUnk};
