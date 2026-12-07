// 高度モード（ブロックB6）: <stdio.h> のバッファ系書式関数
// （sprintf / snprintf / sscanf）の意味論ハンドラ（C班3）。
// 書式処理は H.formatPrintf（printf と共有）を用い、受理範囲は
// printf と一致する（%d %i %s %f %c %u %% のみ）。
// handlers は名前→関数 (args, values, s, api, node, H) =>
// 値 | LIBRARY_UNHANDLED。
//
// sscanf の対応範囲（裁定メモ）: 変換は %d %i %f %s %c %u %%、
// 抑止（*）、%s／%c への幅指定のみ。それ以外（長さ修飾子、%n、
// 幅付き数値変換など）は「未対応」で停止する。戻り値は代入した
// 項目数で、最初の変換前に入力が尽きた場合は -1（EOF）。
//
// E5（拡張）でストリーム系（fopen 等）とワイド文字入出力を追加。
import { ERRNO_MESSAGES } from "./lib-string-advanced.js";

const WS = " \t\n\v\f\r";
const isSpace = (c) => c !== undefined && WS.includes(c);

function needMinArgs(name, args, n, api, node) {
  if (args.length < n)
    api.fail(
      `${name} は引数を${n}つ以上取ります（${args.length}個は渡せません）`,
      node,
      "CompileError",
    );
}
function numArg(v, name, api, node) {
  if (typeof v === "boolean") return Number(v);
  if (typeof v !== "number")
    api.fail(`${name} の引数は数値でなければなりません`, node, "CompileError");
  return v;
}
function digitVal(ch) {
  const c = ch.toLowerCase();
  if (c >= "0" && c <= "9") return c.charCodeAt(0) - 48;
  if (c >= "a" && c <= "z") return c.charCodeAt(0) - 87;
  return -1;
}

// 宛先ポインタから char 配列のメモリオブジェクトを得る。
function destMem(ptrValue, s, api, node, H, fname) {
  if (!H.isPtr(ptrValue))
    api.fail(
      `${fname} の宛先は char 配列へのポインタが必要です`,
      node,
      "未定義動作",
    );
  const mem = H.deref(ptrValue, s, api, node);
  if (mem.type !== "char")
    api.fail(`${fname} の宛先は char 配列が必要です`, node, "未定義動作");
  return mem;
}

function writeText(mem, offset, text, count) {
  for (let i = 0; i < count; i++) mem.values[offset + i] = text.charCodeAt(i);
}

/* ---------------- sprintf / snprintf ---------------- */

function sprintfImpl(args, values, s, api, node, H) {
  needMinArgs("sprintf", args, 2, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const text = H.formatPrintf(values[1], args.slice(1), values.slice(1), s, api, node);
  const mem = destMem(dest, s, api, node, H, "sprintf");
  const remaining = mem.values.length - dest.offset;
  if (text.length + 1 > remaining)
    api.fail(
      "sprintf の書き込みが宛先の配列を超えています",
      node,
      "未定義動作",
    );
  writeText(mem, dest.offset, text, text.length);
  mem.values[dest.offset + text.length] = 0;
  return text.length;
}

function snprintfImpl(args, values, s, api, node, H) {
  needMinArgs("snprintf", args, 3, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const size = Math.trunc(numArg(values[1], "snprintf", api, node));
  if (size < 0)
    api.fail("snprintf のサイズが不正です", node, "未定義動作");
  const text = H.formatPrintf(values[2], args.slice(2), values.slice(2), s, api, node);
  if (size === 0) return text.length; // 書き込みなし（宛先 NULL でも可）
  const mem = destMem(dest, s, api, node, H, "snprintf");
  const remaining = mem.values.length - dest.offset;
  const count = Math.min(text.length, size - 1);
  if (count + 1 > remaining)
    api.fail(
      "snprintf の書き込みが宛先の配列を超えています",
      node,
      "未定義動作",
    );
  writeText(mem, dest.offset, text, count);
  mem.values[dest.offset + count] = 0;
  return text.length;
}

/* ---------------- sscanf ---------------- */

// 代入先（&変数 / 配列名 / ポインタ）を解決して書き込む。
function assignTarget(args, values, ai, s, api, node, H, fname = "sscanf") {
  const argNode = args[ai];
  const v = values[ai];
  let storage = null;
  if (argNode?.k === "unary" && argNode.op === "&")
    storage = H.targetPointer(argNode.arg, s, api, node);
  else if (H.isPtr(v)) storage = v;
  else
    api.fail(
      fname + " の代入先として扱えない形です（&変数 または配列名で渡してください）",
      node,
      "未対応",
    );
  const mem = H.deref(storage, s, api, node);
  return { storage, mem };
}

function syncScalarMirror(s, mem, offset, value) {
  const varName = mem?.name;
  if (
    offset === 0 &&
    varName &&
    s.types &&
    Object.hasOwn(s.types, varName) &&
    !String(s.types[varName]).endsWith("[]")
  )
    s.vars[varName] = value;
  if (s.references && mem)
    for (const [id, m] of Object.entries(s.model.memory))
      if (m === mem)
        for (const [nm, alias] of Object.entries(s.references))
          if (alias.object === id && alias.offset === offset) s.vars[nm] = value;
}

// 整数値（BigInt）を要素型に合わせて変換して書き込む。
function storeInt(mem, offset, big, s, api, node, H) {
  const bits = H.width(mem.type, s);
  const unsigned = String(mem.type).startsWith("unsigned");
  let out;
  if (unsigned) {
    const mod = 1n << BigInt(bits);
    out = ((big % mod) + mod) % mod;
  } else {
    const min = -(1n << BigInt(bits - 1)),
      max = (1n << BigInt(bits - 1)) - 1n;
    out = big < min ? min : big > max ? max : big;
  }
  if (out > BigInt(Number.MAX_SAFE_INTEGER) || out < BigInt(Number.MIN_SAFE_INTEGER))
    api.fail("この64ビット整数は安全に計算できる範囲外です", node, "未確認");
  const num = Number(out);
  mem.values[offset] = num;
  syncScalarMirror(s, mem, offset, num);
}

// E5（拡張）: 走査核。sscanf と fscanf で共有する。text は入力全体、
// 戻り値は { value（scanf の戻り値）, consumed（消費した文字数）,
// hitEof（入力不足で止まったか） }。値の意味論は B6 で gcc 照合
// 済みの sscanf のものをそのまま使う（fscanf も同じ規則で数える）。
function scanCore(text, args, values, s, api, node, H, fname = "sscanf", opts = {}) {
  const fmtVal = values[1];
  if (H.isUnknown(fmtVal)) return { value: fmtVal, consumed: 0, hitEof: false };
  let fmt;
  if (typeof fmtVal === "string") fmt = fmtVal;
  else if (H.isPtr(fmtVal)) fmt = H.cString(fmtVal, s, api, node);
  else api.fail(fname + " の書式には文字列が必要です", node, "未定義動作");

  const n = text.length;
  let pos = 0;
  let assigned = 0;
  let anyConversion = false; // 抑止つきも含む「変換の完了」（記録用）
  // 走査の途中で入力の末尾に「出会った」か。glibc は、変換が入力の
  // 尽きることで終わった場合（%d が末尾で止まる、%s が幅より先に
  // 尽きる等）にも EOF 指標を立てる（収束R1で実測）。sscanf の
  // 戻り値には影響せず、fscanf 側の指標設定にだけ使う。
  let eofSeen = false;
  let ai = 2; // 次の代入先引数の位置
  // EOF（入力不足）で止まった場合の戻り値: 代入がまだ無い場合は -1。
  // 抑止つき変換やリテラル一致が済んでいても、代入が無ければ -1 に
  // なる（gcc 13.3.0 実測: sscanf("5", "%*d%d", &x) は -1）。
  const eofResult = () => (assigned === 0 ? -1 : assigned);
  const finish = (value, hitEof = false) => ({ value, consumed: pos, hitEof });
  const skipWs = () => {
    while (pos < n && isSpace(text[pos])) pos++;
  };

  let fi = 0;
  while (fi < fmt.length) {
    const fc = fmt[fi];
    if (isSpace(fc)) {
      while (fi < fmt.length && isSpace(fmt[fi])) fi++;
      skipWs();
      if (pos >= n) eofSeen = true; // 空白指定子が末尾で入力を使い切った
      continue;
    }
    if (fc !== "%") {
      // リテラル文字は一致を要求する（空白は読み飛ばさない）。
      if (pos >= n) return finish(eofResult(), true);
      if (text[pos] !== fc) return finish(assigned);
      pos++;
      fi++;
      continue;
    }
    fi++; // '%' の次へ
    if (fmt[fi] === "%") {
      // %%: 空白は読み飛ばさず、'%' そのものの一致を要求する。
      fi++;
      if (pos >= n) return finish(eofResult(), true);
      if (text[pos] !== "%") return finish(assigned);
      pos++;
      continue;
    }
    let suppress = false;
    if (fmt[fi] === "*") {
      suppress = true;
      fi++;
    }
    let width = null;
    if (fmt[fi] >= "0" && fmt[fi] <= "9") {
      let w = "";
      while (fmt[fi] >= "0" && fmt[fi] <= "9") w += fmt[fi++];
      width = parseInt(w, 10);
    }
    if (fmt[fi] === undefined)
      api.fail(fname + " の書式が '%' で終わっています", node, "未対応");
    if ("hljztL".includes(fmt[fi]))
      api.fail(
        fname + " の長さ修飾子はモデルで扱えません",
        node,
        "未対応",
      );
    const spec = fmt[fi++];
    if (!"difscu".includes(spec))
      api.fail(`${fname} の変換指定 %${spec} はモデルで扱えません`, node, "未対応");
    if (width !== null && !["s", "c"].includes(spec))
      api.fail(
        fname + " の幅指定は %s と %c のみモデルで扱えます",
        node,
        "未対応",
      );

    // 代入先は、変換が成功して実際に書き込む時点で初めて解決する
    // （入力不足・照合失敗のときに代入先へ触れないため。実物の
    // scanf も代入は変換成功時にだけ行う）。抑止の場合は引数を
    // 消費しない。
    let targetAi = -1;
    if (!suppress) {
      if (ai >= args.length)
        api.fail(fname + " の書式と引数の数が一致しません", node);
      targetAi = ai++;
    }
    // X2: Annex K（*_s）では %s／%c の直後に rsize_t のサイズ
    // 引数が続く。サイズ不足は制約違反ではなく「照合失敗」
    // （項目を消費せず、代入せずに走査を止める）である
    // （N1570 K.3.5.3.2 ¶5 と Example 2）。
    let sSize = null;
    if (opts.sMode && !suppress && (spec === "s" || spec === "c")) {
      if (ai >= args.length)
        api.fail(fname + " の書式と引数の数が一致しません", node);
      const sv = values[ai++];
      if (H.isUnknown(sv)) return { value: sv, consumed: pos, hitEof: false };
      if (typeof sv !== "number" || !Number.isFinite(sv))
        api.fail(fname + " のサイズ引数は数値が必要です", node, "CompileError");
      sSize = Math.trunc(sv);
    }
    const resolveTarget = () =>
      assignTarget(args, values, targetAi, s, api, node, H, fname);

    if (spec === "d" || spec === "i" || spec === "u") {
      skipWs();
      if (pos >= n) return finish(eofResult(), true);
      let j = pos;
      let neg = false;
      if (text[j] === "+" || text[j] === "-") {
        neg = text[j] === "-";
        j++;
      }
      let base = 10;
      if (spec === "i") {
        if (
          text[j] === "0" &&
          (text[j + 1] === "x" || text[j + 1] === "X") &&
          digitVal(text[j + 2] ?? "") >= 0 &&
          digitVal(text[j + 2] ?? "") < 16
        )
          base = 16;
        else if (text[j] === "0") base = 8;
      }
      if (
        base === 16 &&
        text[j] === "0" &&
        (text[j + 1] === "x" || text[j + 1] === "X") &&
        digitVal(text[j + 2] ?? "") >= 0 &&
        digitVal(text[j + 2] ?? "") < 16
      )
        j += 2;
      let val = 0n,
        any = false;
      while (j < n) {
        const d = digitVal(text[j]);
        if (d < 0 || d >= base) break;
        val = val * BigInt(base) + BigInt(d);
        any = true;
        j++;
      }
      if (!any) {
        // 項目の途中で入力が尽きた場合は入力不足として数える
        // （消費位置は進めない。B6 の sscanf の値意味論は不変）。
        const numHitEof = j >= n;
        return finish(assigned, numHitEof);
      }
      pos = j;
      if (pos >= n) eofSeen = true; // 数字の走査が入力末尾で止まった
      if (neg) val = -val;
      anyConversion = true;
      if (!suppress) {
        const target = resolveTarget();
        storeInt(target.mem, target.storage.offset, val, s, api, node, H);
        assigned++;
      }
      continue;
    }

    if (spec === "f") {
      skipWs();
      if (pos >= n) return finish(eofResult(), true);
      const rest = text.slice(pos);
      let m = null,
        value = 0;
      if ((m = /^[+-]?infinity/i.exec(rest))) value = m[0].startsWith("-") ? -Infinity : Infinity;
      else if ((m = /^[+-]?inf/i.exec(rest))) value = m[0].startsWith("-") ? -Infinity : Infinity;
      else if ((m = /^[+-]?nan(?:\([0-9A-Za-z_]*\))?/i.exec(rest))) value = NaN;
      else if (
        (m = /^[+-]?0[xX](?:[0-9a-fA-F]+(?:\.[0-9a-fA-F]*)?|\.[0-9a-fA-F]+)(?:[pP][+-]?\d+)?/.exec(rest))
      ) {
        const negF = m[0].startsWith("-");
        const body = m[0].replace(/^[+-]/, "");
        let mant = body,
          exp = 0;
        const pAt = mant.search(/[pP]/);
        if (pAt >= 0) {
          exp = parseInt(mant.slice(pAt + 1), 10);
          mant = mant.slice(0, pAt);
        }
        mant = mant.slice(2);
        const dot = mant.indexOf(".");
        const ip = dot >= 0 ? mant.slice(0, dot) : mant;
        const fp = dot >= 0 ? mant.slice(dot + 1) : "";
        const big = BigInt("0x" + ((ip + fp) || "0"));
        const scale = exp - 4 * fp.length;
        value = (scale >= 0 ? Number(big) * 2 ** scale : Number(big) / 2 ** -scale) * (negF ? -1 : 1);
      } else if ((m = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest)))
        value = Number(m[0]);
      if (!m) {
        // 符号や小数点だけが残って入力が尽きた場合は入力不足。
        const numHitEof = ["+", "-", ".", "+.", "-."].includes(rest);
        return finish(assigned, numHitEof);
      }
      pos += m[0].length;
      if (pos >= n) eofSeen = true; // 数値の走査が入力末尾で止まった
      anyConversion = true;
      if (!suppress) {
        const target = resolveTarget();
        const out = target.mem.type === "float" ? Math.fround(value) : value;
        target.mem.values[target.storage.offset] = out;
        syncScalarMirror(s, target.mem, target.storage.offset, out);
        assigned++;
      }
      continue;
    }

    if (spec === "s") {
      skipWs();
      if (pos >= n) return finish(eofResult(), true);
      const wordStart = pos;
      let j = pos;
      const limit = width === null ? n : Math.min(n, pos + width);
      while (j < limit && !isSpace(text[j])) j++;
      const word = text.slice(pos, j);
      if (sSize !== null && word.length + 1 > sSize) {
        // サイズ不足は照合失敗: 項目は消費せず、代入もしない。
        pos = wordStart;
        return finish(assigned);
      }
      pos = j;
      // 幅ちょうどで止まった場合は EOF に出会っていない（glibc
      // 実測: %3s で "abc" は指標を立てない）。幅より先に入力が
      // 尽きた場合だけ立てる。
      if (j >= n && j - wordStart < (width === null ? Infinity : width))
        eofSeen = true;
      anyConversion = true;
      if (!suppress) {
        const { storage, mem } = resolveTarget();
        if (mem.type !== "char")
          api.fail(fname + " の %s の代入先は char 配列が必要です", node, "未定義動作");
        if (word.length + 1 > mem.values.length - storage.offset)
          api.fail(
            fname + " の %s の書き込みが代入先の配列を超えています",
            node,
            "未定義動作",
          );
        for (let k = 0; k < word.length; k++)
          mem.values[storage.offset + k] = word.charCodeAt(k);
        mem.values[storage.offset + word.length] = 0;
        assigned++;
      }
      continue;
    }

    if (spec === "c") {
      // %c は空白を読み飛ばさない。幅の既定は1。終端文字は付けない。
      const w = width === null ? 1 : width;
      if (pos >= n) return finish(eofResult(), true);
      if (sSize !== null && w > sSize) return finish(assigned); // 照合失敗（消費しない）
      const count = Math.min(w, n - pos);
      const chunk = text.slice(pos, pos + count);
      pos += count;
      if (count < w) eofSeen = true; // 幅まで読み切れず入力が尽きた
      anyConversion = true;
      if (!suppress) {
        const { storage, mem } = resolveTarget();
        if (mem.type !== "char")
          api.fail(fname + " の %c の代入先は char 型が必要です", node, "未定義動作");
        if (count > mem.values.length - storage.offset)
          api.fail(
            fname + " の %c の書き込みが代入先の範囲を超えています",
            node,
            "未定義動作",
          );
        for (let k = 0; k < count; k++)
          mem.values[storage.offset + k] = chunk.charCodeAt(k);
        if (mem.values.length === 1 && storage.offset === 0)
          syncScalarMirror(s, mem, 0, mem.values[0]);
        assigned++;
      }
      continue;
    }
  }
  return finish(assigned, eofSeen);
}

function sscanfImpl(args, values, s, api, node, H, sMode = false) {
  needMinArgs(sMode ? "sscanf_s" : "sscanf", args, 2, api, node);
  const srcVal = values[0];
  if (H.isUnknown(srcVal)) return srcVal;
  if (
    sMode &&
    (srcVal === null || srcVal === 0 || values[1] === null || values[1] === 0)
  ) {
    // Annex K の制約違反時は EOF を返す（N1570）。
    setErrno(s, 22);
    return EOF_V;
  }
  let text;
  if (typeof srcVal === "string") text = srcVal;
  else if (H.isPtr(srcVal)) text = H.cString(srcVal, s, api, node);
  else api.fail("sscanf の第1引数には文字列へのポインタが必要です", node, "未定義動作");
  return scanCore(text, args, values, s, api, node, H, sMode ? "sscanf_s" : "sscanf", { sMode }).value;
}

/* =================================================================
   E5（拡張）: <stdio.h> のストリーム系（メモリ内ファイルモデル）
   =================================================================
   モデル前提（すべて利用者向け caution に開示する）:
   - ファイルは実行ごとに空の状態から始まるメモリ内ファイル
     システムに置かれ、名前（文字列）で識別する。ディレクトリの
     概念はなく、パスはそのままファイル名として扱う。
   - テキストモードとバイナリモードは区別しない（POSIX と同じ。
     改行の変換は行わない）。
   - バッファリングは再現しない。書き込みは直ちにファイルへ
     反映される（fflush は成功を返すだけ）。
   - 標準入力（stdin）は常に空（読み取ると直ちに EOF）。
     標準出力・標準エラーへの書き込みは画面の出力欄に現れる。
   - errno 変数そのものはモデルにないが、失敗時の内部値は
     perror が参照する（fopen の失敗などで設定される）。
   意味論は gcc 13.3.0（glibc、LC_ALL=C）の実走で照合した。
   特記すべき実測: 書き込み専用ストリームへの fgetc／fgets／
   fread はエラー指標を立てて失敗するが、fscanf だけは指標を
   立てずに EOF を返す。ungetc は書き込み専用でも成功し、その
   1 バイトは次の読み取りで返る。fseek は ungetc を破棄し EOF
   指標を消す。fputs の成功時の戻り値は 1、puts は改行を含む
   書き込み文字数。 */

const EOF_V = -1;

function cFiles(s) {
  s.model.cFiles ??= {};
  return s.model.cFiles;
}
function setErrno(s, n) {
  s.model.cErrno = n;
}
function getErrno(s) {
  return s.model.cErrno ?? 0;
}

function needArgs(name, args, count, api, node) {
  if (args.length !== count)
    api.fail(
      `${name} は引数を${count}つ取ります（${args.length}個は渡せません）`,
      node,
      "CompileError",
    );
}
function intArg(name, v, api, node, H) {
  if (typeof v === "boolean") return Number(v);
  if (typeof v !== "number")
    api.fail(`${name} の引数は整数でなければなりません`, node, "CompileError");
  if (!Number.isFinite(v))
    api.fail(`${name} の引数が有限の数ではありません`, node, "未定義動作");
  const t = Math.trunc(v);
  if (!Number.isSafeInteger(t))
    api.fail(`${name} の引数が安全に計算できる整数範囲外です`, node, "未確認");
  return t;
}
function strArg(name, v, s, api, node, H) {
  if (typeof v === "string") return v;
  if (H.isPtr(v)) return H.cString(v, s, api, node);
  api.fail(`${name} の引数は文字列でなければなりません`, node, "CompileError");
}

// ストリーム記述子（FILE メモリオブジェクトの cStream に保持）。
// kind "file": entry は cFiles の { content: number[] } への参照。
// kind "std": which は "stdin" | "stdout" | "stderr"。
function fileDesc(name, entry, flags, tmp) {
  return {
    kind: "file",
    name,
    entry,
    readable: flags.readable,
    writable: flags.writable,
    append: flags.append,
    pos: 0,
    pushback: [],
    eof: false,
    error: false,
    tmp: !!tmp,
    closed: false,
  };
}
function stdDesc(which) {
  return {
    kind: "std",
    which,
    readable: which === "stdin",
    writable: which !== "stdin",
    append: false,
    pos: 0,
    pushback: [],
    eof: false,
    error: false,
    tmp: false,
    closed: false,
  };
}

// FILE ポインタ値を検証して記述子を返す。標準ストリームは
// コア側ゲートが付けた cStd の印から初回に記述子を生成する。
function resolveStream(name, v, s, api, node, H) {
  if (v === null || v === undefined)
    api.fail(`${name} のストリームが NULL です`, node, "未定義動作");
  if (!H.isPtr(v))
    api.fail(`${name} のストリームは FILE へのポインタでなければなりません`, node, "CompileError");
  if (v.offset !== 0)
    api.fail(`${name} のストリームポインタがずれています`, node, "未定義動作");
  const mem = s.model.memory[v.object];
  if (!mem || mem.type !== "FILE")
    api.fail(`${name} に渡されたのは有効な FILE ストリームではありません`, node, "未定義動作");
  if (!mem.cStream) {
    if (mem.cStd) mem.cStream = stdDesc(mem.cStd);
    else
      api.fail(`${name} に渡されたのは有効な FILE ストリームではありません`, node, "未定義動作");
  }
  const st = mem.cStream;
  if (st.closed)
    api.fail("既に閉じられたストリームへの操作です", node, "未定義動作");
  return st;
}
// 標準ストリームの FILE ポインタ（getchar／puts 等の暗黙の対象）。
// コア側ゲート（cStdStreamPointer）と同じ慣約で生成・再利用する。
function stdStreamPtr(which, s, H) {
  s.cStdStreams ??= {};
  if (s.cStdStreams[which]) return s.cStdStreams[which];
  const id = H.allocate(s, "<" + which + ">", [0], "FILE");
  s.model.memory[id].cStd = which;
  const ptr = { kind: "pointer", object: id, offset: 0 };
  s.cStdStreams[which] = ptr;
  return ptr;
}
function stdStream(name, which, s, api, node, H) {
  return resolveStream(name, stdStreamPtr(which, s, H), s, api, node, H);
}

// 1 バイト読み取り。戻り値: { byte } | { eof: true } | { error: true }。
// 戻し（ungetc）されたバイトは、ストリームの読み取り可否より先に
// 返る（glibc 実測: 書き込み専用でも ungetc の 1 バイトは読める）。
function readByte(st) {
  if (st.pushback.length) return { byte: st.pushback.pop() };
  // glibc 実測（収束R1で再測定）: EOF 指標は粘着する。一度 EOF に
  // 達したストリームは、別のストリームがファイルへ追記しても
  // 読み取りは EOF のまま（fseek／rewind／clearerr／ungetc が
  // 指標を消すまで）。
  if (st.eof) return { eof: true };
  if (!st.readable) return { error: true };
  if (st.kind === "std") return { eof: true }; // stdin は常に空
  const content = st.entry.content;
  if (st.pos >= content.length) return { eof: true };
  return { byte: content[st.pos++] };
}
// 1 バイト書き込み。成功で true。fname は出力欄のチャンネル名。
function writeByte(st, byte, s, node, fname) {
  if (!st.writable) return false;
  if (st.kind === "std") {
    s.outputs.push({
      channel: st.which === "stderr" ? "stderr" : fname,
      text: String.fromCharCode(byte),
      line: node.line,
    });
    st.pos++;
    return true;
  }
  const content = st.entry.content;
  if (st.append) st.pos = content.length;
  while (content.length < st.pos) content.push(0);
  content[st.pos] = byte;
  st.pos++;
  return true;
}
function writeTextTo(st, text, s, node, fname) {
  if (!st.writable) {
    st.error = true;
    return false;
  }
  for (let i = 0; i < text.length; i++)
    writeByte(st, text.charCodeAt(i) & 0xff, s, node, fname);
  return true;
}
function streamTell(st) {
  return Math.max(0, st.pos - st.pushback.length);
}

/* ---------------- fopen / fclose / fflush / freopen ---------------- */

// モード文字列の解析。失敗は null（errno は EINVAL=22）。
// 先頭は r／w／a のいずれか。後続は +／b／x と、glibc が受理する
// e／t／m／c／s を無視して受ける。それ以外は EINVAL。
function parseMode(mode) {
  if (typeof mode !== "string" || mode.length === 0) return null;
  const head = mode[0];
  if (!["r", "w", "a"].includes(head)) return null;
  let update = false,
    exclusive = false;
  for (const ch of mode.slice(1)) {
    if (ch === "+") update = true;
    else if (ch === "x") exclusive = true;
    else if (["b", "e", "t", "m", "c", "s"].includes(ch)) continue;
    else return null;
  }
  if (exclusive && head === "r") return null;
  const flags = {
    readable: head === "r" || update,
    writable: head !== "r" || update,
    append: head === "a",
    mustExist: head === "r",
    truncate: head === "w",
    create: head !== "r",
    exclusive,
  };
  return flags;
}

function openDesc(s, name, mode) {
  // { desc } か { errno } を返す（fopen 本体と freopen で共有）。
  const flags = parseMode(mode);
  if (!flags) return { errno: 22 };
  const files = cFiles(s);
  let entry = files[name];
  if (!entry) {
    if (flags.mustExist) return { errno: 2 };
    entry = { content: [] };
    files[name] = entry;
  } else {
    if (flags.exclusive) return { errno: 17 };
    if (flags.truncate) entry.content = [];
  }
  const desc = fileDesc(name, entry, flags, false);
  // glibc 実測（収束R1で再測定）: 追記専用モード（"a"／"ab"）で
  // 既存ファイルを開くと初期位置はファイル末尾（サイズ）になる。
  // 読み取りもできる "a+" の初期位置は 0 のまま。
  if (flags.append && !flags.readable) desc.pos = entry.content.length;
  return { desc };
}

function fopenImpl(args, values, s, api, node, H) {
  needArgs("fopen", args, 2, api, node);
  if (H.isUnknown(values[0]) || H.isUnknown(values[1]))
    api.fail("fopen の引数が確定できません", node, "未確認");
  const name = strArg("fopen", values[0], s, api, node, H);
  const mode = strArg("fopen", values[1], s, api, node, H);
  if (name.length === 0) {
    setErrno(s, 2);
    return null;
  }
  const { desc, errno } = openDesc(s, name, mode);
  if (!desc) {
    setErrno(s, errno);
    return null;
  }
  const id = H.allocate(s, "<FILE " + name + ">", [0], "FILE");
  s.model.memory[id].cStream = desc;
  return { kind: "pointer", object: id, offset: 0 };
}

function fcloseImpl(args, values, s, api, node, H) {
  needArgs("fclose", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  const st = resolveStream("fclose", v, s, api, node, H);
  st.closed = true;
  if (st.tmp) delete cFiles(s)[st.name];
  return 0;
}

function fflushImpl(args, values, s, api, node, H) {
  needArgs("fflush", args, 1, api, node);
  const v = values[0];
  if (v === null || v === undefined) return 0; // 全ストリームの flush
  if (H.isUnknown(v)) return v;
  resolveStream("fflush", v, s, api, node, H);
  return 0; // モデルでは書き込みは即時反映されるため成功のみ
}

function freopenImpl(args, values, s, api, node, H) {
  needArgs("freopen", args, 3, api, node);
  const st = resolveStream("freopen", values[2], s, api, node, H);
  if (H.isUnknown(values[1]))
    api.fail("freopen のモードが確定できません", node, "未確認");
  const mode = strArg("freopen", values[1], s, api, node, H);
  const nameVal = values[0];
  if (nameVal === null || nameVal === undefined) {
    // ファイル名 NULL は同じファイルへのモード変更（glibc）。
    const flags = parseMode(mode);
    if (!flags) return null;
    if (st.kind !== "file") return null;
    st.readable = flags.readable;
    st.writable = flags.writable;
    st.append = flags.append;
    st.pos = 0;
    // 追記専用モードへの変更時は fopen と同じく初期位置は末尾。
    if (flags.append && !flags.readable) st.pos = st.entry.content.length;
    st.pushback = [];
    st.eof = false;
    st.error = false;
    return values[2];
  }
  if (H.isUnknown(nameVal))
    api.fail("freopen のファイル名が確定できません", node, "未確認");
  const name = strArg("freopen", nameVal, s, api, node, H);
  const { desc, errno } = openDesc(s, name, mode);
  if (st.tmp) delete cFiles(s)[st.name];
  if (!desc) {
    // 失敗時、元のストリームは閉じられる（glibc の freopen）。
    st.closed = true;
    setErrno(s, errno);
    return null;
  }
  Object.assign(st, desc);
  return values[2];
}

/* ---------------- 文字・文字列の読み書き ---------------- */

function fgetcImpl(fname) {
  return (args, values, s, api, node, H) => {
    needArgs(fname, args, 1, api, node);
    const v = values[0];
    if (H.isUnknown(v)) return v;
    const st = resolveStream(fname, v, s, api, node, H);
    const r = readByte(st);
    if (r.byte !== undefined) return r.byte;
    if (r.error) st.error = true;
    else st.eof = true;
    return EOF_V;
  };
}
function getcharImpl(args, values, s, api, node, H) {
  needArgs("getchar", args, 0, api, node);
  const st = stdStream("getchar", "stdin", s, api, node, H);
  const r = readByte(st);
  if (r.byte !== undefined) return r.byte;
  if (r.error) st.error = true;
  else st.eof = true;
  return EOF_V;
}
function ungetcImpl(args, values, s, api, node, H) {
  needArgs("ungetc", args, 2, api, node);
  const cv = values[0];
  if (H.isUnknown(cv)) return cv;
  const c = intArg("ungetc", cv, api, node, H);
  if (H.isUnknown(values[1])) return values[1];
  const st = resolveStream("ungetc", values[1], s, api, node, H);
  if (c === EOF_V) return EOF_V; // EOF の押し戻しは無効（規格どおり）
  const byte = ((c % 256) + 256) % 256;
  st.pushback.push(byte);
  st.eof = false; // gcc 実測: EOF 指標は消える
  return byte;
}
function fgetsImpl(args, values, s, api, node, H) {
  needArgs("fgets", args, 3, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const nv = values[1];
  if (H.isUnknown(nv)) return nv;
  const n = intArg("fgets", nv, api, node, H);
  if (n < 0)
    api.fail("fgets のサイズが負です", node, "未定義動作");
  const st = resolveStream("fgets", values[2], s, api, node, H);
  if (!H.isPtr(dest))
    api.fail("fgets の宛先は char 配列へのポインタが必要です", node, "未定義動作");
  const mem = H.deref(dest, s, api, node);
  if (mem.type !== "char")
    api.fail("fgets の宛先は char 配列が必要です", node, "未定義動作");
  if (n === 0) return null; // gcc 実測: 何も書かず NULL、指標も変わらない
  if (n === 1) {
    // gcc 実測: ヌル文字だけを書いて宛先を返す（読み取りはしない）。
    if (mem.values.length - dest.offset < 1)
      api.fail("fgets の書き込みが宛先の配列を超えています", node, "未定義動作");
    mem.values[dest.offset] = 0;
    return dest;
  }
  const chars = [];
  let hitEof = false,
    hitError = false;
  while (chars.length < n - 1) {
    const r = readByte(st);
    if (r.byte === undefined) {
      if (r.error) hitError = true;
      else hitEof = true;
      break;
    }
    chars.push(r.byte);
    if (r.byte === 10) break; // 改行を含めて止まる
  }
  if (hitError) st.error = true;
  if (hitEof) st.eof = true;
  if (chars.length === 0) {
    // バッチ105（D-ASEM3-R34-02）：実 C では fgets は失敗時にバッファを
    // 変更しない（NULL を返すだけ）。従来は先頭を 0 で潰していたため、
    // 未初期化バッファの読み取りが通常の空文字列として表示され、
    // scanf 形（未定義動作で停止）と非一貫だった。是正後はバッファ
    // 不変となり、未初期化の読み取りは未定義動作として停止する。
    return null; // 1 文字も読めずに EOF／エラー
  }
  if (chars.length + 1 > mem.values.length - dest.offset)
    api.fail("fgets の書き込みが宛先の配列を超えています", node, "未定義動作");
  for (let i = 0; i < chars.length; i++) mem.values[dest.offset + i] = chars[i];
  mem.values[dest.offset + chars.length] = 0;
  return dest;
}
function fputcImpl(fname) {
  return (args, values, s, api, node, H) => {
    needArgs(fname, args, 2, api, node);
    const cv = values[0];
    if (H.isUnknown(cv)) return cv;
    const c = intArg(fname, cv, api, node, H);
    if (H.isUnknown(values[1])) return values[1];
    const st = resolveStream(fname, values[1], s, api, node, H);
    const byte = ((c % 256) + 256) % 256; // unsigned char へ変換（gcc 実測）
    if (!writeByte(st, byte, s, node, fname)) {
      st.error = true;
      return EOF_V;
    }
    return byte;
  };
}
function putcharImpl(args, values, s, api, node, H) {
  needArgs("putchar", args, 1, api, node);
  const cv = values[0];
  if (H.isUnknown(cv)) return cv;
  const c = intArg("putchar", cv, api, node, H);
  const st = stdStream("putchar", "stdout", s, api, node, H);
  const byte = ((c % 256) + 256) % 256;
  if (!writeByte(st, byte, s, node, "putchar")) {
    st.error = true;
    return EOF_V;
  }
  return byte;
}
function fputsImpl(args, values, s, api, node, H) {
  needArgs("fputs", args, 2, api, node);
  const sv = values[0];
  if (H.isUnknown(sv)) return sv;
  const text = strArg("fputs", sv, s, api, node, H);
  const st = resolveStream("fputs", values[1], s, api, node, H);
  // glibc 実測（収束R1で再測定）: 空文字列の fputs は書き込みを
  // 試みないため、書き込み不可のストリームでもエラー指標を
  // 立てずに成功（1）を返す。fprintf の空出力とは異なる癖。
  if (text.length === 0) return 1;
  if (!writeTextTo(st, text, s, node, "fputs")) return EOF_V;
  return 1; // gcc 実測: 成功時は 1（0 以上の値）
}
function putsImpl(args, values, s, api, node, H) {
  needArgs("puts", args, 1, api, node);
  const sv = values[0];
  if (H.isUnknown(sv)) return sv;
  const text = strArg("puts", sv, s, api, node, H);
  const st = stdStream("puts", "stdout", s, api, node, H);
  if (!writeTextTo(st, text + "\n", s, node, "puts")) return EOF_V;
  return text.length + 1; // gcc 実測: 改行を含む書き込み文字数
}
function fprintfImpl(args, values, s, api, node, H) {
  needMinArgs("fprintf", args, 2, api, node);
  if (H.isUnknown(values[0])) return values[0];
  const st = resolveStream("fprintf", values[0], s, api, node, H);
  const text = H.formatPrintf(values[1], args.slice(1), values.slice(1), s, api, node);
  if (typeof text !== "string") return text; // 未確定値の伝播
  if (!writeTextTo(st, text, s, node, "fprintf")) return EOF_V;
  return text.length;
}

/* ---------------- fscanf / scanf ---------------- */

function fscanfImpl(fname, stdWhich, sMode = false) {
  return (args, values, s, api, node, H) => {
    needMinArgs(fname, args, stdWhich ? 1 : 2, api, node);
    if (!stdWhich && H.isUnknown(values[0])) return values[0];
    if (sMode) {
      // Annex K の制約違反（書式 NULL）は EOF を返す（N1570）。
      const fmtV = values[stdWhich ? 0 : 1];
      if (fmtV === null || fmtV === 0) {
        setErrno(s, 22);
        return EOF_V;
      }
    }
    const st = stdWhich
      ? stdStream(fname, stdWhich, s, api, node, H)
      : resolveStream(fname, values[0], s, api, node, H);
    // glibc 実測: 書き込み専用ストリームへの fscanf は、指標を
    // 何も立てずに EOF を返す（fgetc 系とは異なる scanf 系の癖）。
    if (!st.readable && st.pushback.length === 0) return EOF_V;
    // glibc 実測（収束R1で再測定）: EOF 指標は粘着する。ファイルが
    // 後から伸びていても、入力を要求する書式は EOF で失敗する。
    // ただし空白だけ（または空）の書式は入力を要求しないため、
    // 通常どおり走査して 0 を返す。
    if (st.eof && st.pushback.length === 0) {
      const fmtRaw = values[stdWhich ? 0 : 1];
      let fmtStr = null;
      if (typeof fmtRaw === "string") fmtStr = fmtRaw;
      else if (H.isPtr(fmtRaw)) fmtStr = H.cString(fmtRaw, s, api, node);
      if (fmtStr !== null && /[^\s]/.test(fmtStr)) return EOF_V;
    }
    let text = "";
    for (let i = st.pushback.length - 1; i >= 0; i--)
      text += String.fromCharCode(st.pushback[i]);
    if (st.kind === "file") {
      const content = st.entry.content;
      for (let i = st.pos; i < content.length; i++)
        text += String.fromCharCode(content[i]);
    }
    const scanValues = stdWhich ? [null, ...values] : values;
    const scanArgs = stdWhich ? [null, ...args] : args;
    const r = scanCore(text, scanArgs, scanValues, s, api, node, H, fname, { sMode });
    if (typeof r.value !== "number") return r.value; // 未確定値の伝播
    let consumed = r.consumed;
    const fromPushback = Math.min(consumed, st.pushback.length);
    for (let i = 0; i < fromPushback; i++) st.pushback.pop();
    consumed -= fromPushback;
    if (st.kind === "file") st.pos += consumed;
    if (r.hitEof) st.eof = true;
    return r.value;
  };
}

/* ---------------- 位置・指標 ---------------- */

function feofImpl(args, values, s, api, node, H) {
  needArgs("feof", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  return resolveStream("feof", v, s, api, node, H).eof ? 1 : 0;
}
function ferrorImpl(args, values, s, api, node, H) {
  needArgs("ferror", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  return resolveStream("ferror", v, s, api, node, H).error ? 1 : 0;
}
function clearerrImpl(args, values, s, api, node, H) {
  needArgs("clearerr", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  const st = resolveStream("clearerr", v, s, api, node, H);
  st.eof = false;
  st.error = false;
  return undefined;
}
function fseekImpl(args, values, s, api, node, H) {
  needArgs("fseek", args, 3, api, node);
  const st = resolveStream("fseek", values[0], s, api, node, H);
  const off = intArg("fseek", values[1], api, node, H);
  const whence = intArg("fseek", values[2], api, node, H);
  if (![0, 1, 2].includes(whence)) return EOF_V; // gcc 実測: -1
  const base =
    whence === 0
      ? 0
      : whence === 1
        ? streamTell(st)
        : st.kind === "file"
          ? st.entry.content.length
          : st.pos;
  const target = base + off;
  if (target < 0) return EOF_V; // gcc 実測: 失敗時は移動しない
  st.pos = target;
  st.pushback = []; // gcc 実測: ungetc の戻しは破棄される
  st.eof = false;
  return 0;
}
function ftellImpl(args, values, s, api, node, H) {
  needArgs("ftell", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  return streamTell(resolveStream("ftell", v, s, api, node, H));
}
function rewindImpl(args, values, s, api, node, H) {
  needArgs("rewind", args, 1, api, node);
  const v = values[0];
  if (H.isUnknown(v)) return v;
  const st = resolveStream("rewind", v, s, api, node, H);
  st.pos = 0;
  st.pushback = [];
  st.eof = false;
  st.error = false;
  return undefined;
}

/* ---------------- fread / fwrite ---------------- */

// 要素型のバイト幅（コアの byteSizeOf と同じ規則）。判定できない
// 型は 0 を返し、呼び出し側で未対応として止める。
function byteWidthOf(type) {
  if (!type) return 0;
  const t = String(type).trim();
  if (t.includes("*")) return 8;
  if (t.includes("long double")) return 16;
  if (t.includes("double")) return 8;
  if (t.includes("long")) return 8;
  if (t.includes("float")) return 4;
  if (t.includes("short")) return 2;
  if (t.includes("char")) return 1;
  if (t === "bool") return 1;
  if (t.includes("int")) return 4;
  return 0;
}
function isUninit(v) {
  return v !== null && typeof v === "object" && v.kind === "uninitialized";
}
// 要素値のバイト表現（リトルエンディアン。x86_64 の glibc 実測に
// 合わせる）。未初期化要素は未定義動作として止める。
function elemToBytes(fname, type, w, v, api, node) {
  if (isUninit(v))
    api.fail(`${fname} が未初期化の要素を読みました`, node, "未定義動作");
  if (typeof v === "boolean") v = Number(v);
  if (typeof v !== "number")
    api.fail(`${fname} の対象は数値の配列でなければなりません`, node, "未対応");
  const out = new Array(w);
  if (type.includes("double") || type.includes("float")) {
    const buf = new ArrayBuffer(w);
    const dv = new DataView(buf);
    if (w === 8) dv.setFloat64(0, v, true);
    else dv.setFloat32(0, v, true);
    for (let i = 0; i < w; i++) out[i] = dv.getUint8(i);
    return out;
  }
  let u = BigInt(Math.trunc(v));
  const mod = 1n << BigInt(w * 8);
  u = ((u % mod) + mod) % mod;
  for (let i = 0; i < w; i++) {
    out[i] = Number(u & 0xffn);
    u >>= 8n;
  }
  return out;
}
// バイト列を要素値へ合成する（部分要素は低いバイトだけが置き
// 換わり、残りは旧値のバイトが残る。glibc がオブジェクト表現へ
// そのまま書く実測どおり）。plain char はモデルの慣約で
// 0..255 のバイト値として保持する。
function bytesToElem(type, w, oldV, bytes) {
  if (type.includes("double") || type.includes("float")) {
    const buf = new ArrayBuffer(w);
    const dv = new DataView(buf);
    if (typeof oldV === "number") {
      if (w === 8) dv.setFloat64(0, oldV, true);
      else dv.setFloat32(0, oldV, true);
    }
    for (let i = 0; i < bytes.length; i++) dv.setUint8(i, bytes[i]);
    return w === 8 ? dv.getFloat64(0, true) : dv.getFloat32(0, true);
  }
  const mod = 1n << BigInt(w * 8);
  let u = 0n;
  if (typeof oldV === "number") {
    u = BigInt(Math.trunc(oldV));
    u = ((u % mod) + mod) % mod;
  }
  for (let i = 0; i < bytes.length; i++)
    u = (u & ~(0xffn << BigInt(i * 8))) | (BigInt(bytes[i]) << BigInt(i * 8));
  if (type.startsWith("unsigned") || type === "char") return Number(u);
  const signBit = 1n << BigInt(w * 8 - 1);
  return Number(u >= signBit ? u - mod : u);
}

function freadImpl(args, values, s, api, node, H) {
  needArgs("fread", args, 4, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const size = intArg("fread", values[1], api, node, H);
  const nmemb = intArg("fread", values[2], api, node, H);
  if (size < 0 || nmemb < 0)
    api.fail("fread の要素サイズ／個数が負です", node, "未定義動作");
  const st = resolveStream("fread", values[3], s, api, node, H);
  const total = size * nmemb;
  if (total === 0) return 0; // gcc 実測: 何も起きない
  if (!H.isPtr(dest))
    api.fail("fread の宛先は配列へのポインタが必要です", node, "未定義動作");
  const mem = H.deref(dest, s, api, node);
  const w = byteWidthOf(mem.type);
  if (w === 0)
    api.fail(`fread の宛先の型（${mem.type}）はモデルで扱えません`, node, "未対応");
  const capacity = (mem.values.length - dest.offset) * w;
  if (total > capacity)
    api.fail("fread の読み取り量が宛先の配列を超えています", node, "未定義動作");
  const bytes = [];
  let stop = null; // "eof" | "error"
  for (let i = 0; i < total; i++) {
    const r = readByte(st);
    if (r.byte === undefined) {
      stop = r.error ? "error" : "eof";
      break;
    }
    bytes.push(r.byte);
  }
  if (stop === "error") st.error = true;
  if (stop === "eof") st.eof = true;
  // 要素ごとに合成して書き込む。各要素について、書かれるバイトは
  // 常に要素の先頭からの接頭辞になる（読み取りは連続している
  // ため）。部分要素では残りのバイトが旧値のまま残る（glibc が
  // オブジェクト表現へそのまま書く実測どおり）。
  const perElem = new Map();
  for (let bi = 0; bi < bytes.length; bi++) {
    const ei = dest.offset + Math.floor(bi / w);
    if (!perElem.has(ei)) perElem.set(ei, []);
    perElem.get(ei).push(bytes[bi]);
  }
  for (const [ei, prefix] of perElem) {
    const val = bytesToElem(mem.type, w, mem.values[ei], prefix);
    mem.values[ei] = val;
    syncScalarMirror(s, mem, ei, val);
  }
  return Math.floor(bytes.length / size);
}

function fwriteImpl(args, values, s, api, node, H) {
  needArgs("fwrite", args, 4, api, node);
  const src = values[0];
  if (H.isUnknown(src)) return src;
  const size = intArg("fwrite", values[1], api, node, H);
  const nmemb = intArg("fwrite", values[2], api, node, H);
  if (size < 0 || nmemb < 0)
    api.fail("fwrite の要素サイズ／個数が負です", node, "未定義動作");
  const st = resolveStream("fwrite", values[3], s, api, node, H);
  const total = size * nmemb;
  if (total === 0) return 0;
  if (!H.isPtr(src))
    api.fail("fwrite の元は配列へのポインタが必要です", node, "未定義動作");
  const mem = H.deref(src, s, api, node);
  const w = byteWidthOf(mem.type);
  if (w === 0)
    api.fail(`fwrite の元の型（${mem.type}）はモデルで扱えません`, node, "未対応");
  const capacity = (mem.values.length - src.offset) * w;
  if (total > capacity)
    api.fail("fwrite の書き込み量が元の配列を超えています", node, "未定義動作");
  if (!st.writable) {
    st.error = true;
    return 0; // gcc 実測: 0 要素、エラー指標
  }
  for (let bi = 0; bi < total; bi++) {
    const ei = src.offset + Math.floor(bi / w);
    const bytes = elemToBytes("fwrite", mem.type, w, mem.values[ei], api, node);
    writeByte(st, bytes[bi % w], s, node, "fwrite");
  }
  return nmemb;
}

/* ---------------- ファイル操作・その他 ---------------- */

function removeImpl(args, values, s, api, node, H) {
  needArgs("remove", args, 1, api, node);
  const sv = values[0];
  if (H.isUnknown(sv)) return sv;
  const name = strArg("remove", sv, s, api, node, H);
  const files = cFiles(s);
  if (Object.hasOwn(files, name)) {
    delete files[name];
    return 0;
  }
  setErrno(s, 2);
  return EOF_V;
}
function renameImpl(args, values, s, api, node, H) {
  needArgs("rename", args, 2, api, node);
  if (H.isUnknown(values[0]) || H.isUnknown(values[1]))
    api.fail("rename の引数が確定できません", node, "未確認");
  const oldName = strArg("rename", values[0], s, api, node, H);
  const newName = strArg("rename", values[1], s, api, node, H);
  const files = cFiles(s);
  if (!Object.hasOwn(files, oldName)) {
    setErrno(s, 2);
    return EOF_V;
  }
  if (oldName !== newName) {
    files[newName] = files[oldName];
    delete files[oldName];
  }
  return 0;
}
function tmpfileImpl(args, values, s, api, node, H) {
  needArgs("tmpfile", args, 0, api, node);
  const seq = (s.model.cTmpSeq = (s.model.cTmpSeq || 0) + 1);
  const name = "\0tmpfile-" + seq; // 利用者のファイル名とは衝突しない
  const entry = { content: [] };
  cFiles(s)[name] = entry;
  const desc = fileDesc(name, entry, {
    readable: true,
    writable: true,
    append: false,
  }, true);
  const id = H.allocate(s, "<FILE tmpfile>", [0], "FILE");
  s.model.memory[id].cStream = desc;
  return { kind: "pointer", object: id, offset: 0 };
}
function perrorImpl(args, values, s, api, node, H) {
  needArgs("perror", args, 1, api, node);
  const sv = values[0];
  let prefix = "";
  if (sv !== null && sv !== undefined) {
    if (H.isUnknown(sv)) return sv;
    prefix = strArg("perror", sv, s, api, node, H);
  }
  const e = getErrno(s);
  const msg = ERRNO_MESSAGES[e] ?? `Unknown error ${e}`;
  // gcc 実測: 接頭辞が空（NULL／空文字列）ならメッセージだけ。
  const text = (prefix ? prefix + ": " : "") + msg + "\n";
  s.outputs.push({ channel: "stderr", text, line: node.line });
  return undefined;
}
function setbufImpl(args, values, s, api, node, H) {
  needArgs("setbuf", args, 2, api, node);
  resolveStream("setbuf", values[0], s, api, node, H);
  return undefined; // バッファリングはモデルで観測できないため検証のみ
}
function setvbufImpl(args, values, s, api, node, H) {
  needArgs("setvbuf", args, 4, api, node);
  resolveStream("setvbuf", values[0], s, api, node, H);
  const mode = intArg("setvbuf", values[2], api, node, H);
  if (![0, 1, 2].includes(mode)) return EOF_V; // _IOFBF=0, _IOLBF=1, _IONBF=2
  return 0;
}

/* ---------------- ワイド文字の入出力（<wchar.h>） ----------------
   "C" ロケール前提（B6 裁定）: 読み取りでは ASCII 以外のバイトは
   変換エラー（WEOF、バイトは消費されない）。書き込みでは ASCII
   以外のワイド文字は glibc 実測どおり '?' に置換される（収束R1
   で再測定し、従来の「書き込みも変換エラー」という前提を是正）。 */

function fgetwcImpl(fname, stdWhich) {
  return (args, values, s, api, node, H) => {
    needArgs(fname, args, stdWhich ? 0 : 1, api, node);
    if (!stdWhich && H.isUnknown(values[0])) return values[0];
    const st = stdWhich
      ? stdStream(fname, stdWhich, s, api, node, H)
      : resolveStream(fname, values[0], s, api, node, H);
    const r = readByte(st);
    if (r.byte !== undefined) {
      if (r.byte > 127) {
        // glibc 実測（収束R1で再測定）: 変換エラー（EILSEQ）の
        // バイトは消費されない。次の読み取りでも同じバイトで
        // 再び失敗する（fseek 等で位置を動かすまで進めない）。
        st.pushback.push(r.byte);
        st.error = true; // EILSEQ（"C" ロケールで表せないバイト）
        return EOF_V;
      }
      return r.byte;
    }
    if (r.error) st.error = true;
    else st.eof = true;
    return EOF_V;
  };
}
function fputwcImpl(fname, stdWhich) {
  return (args, values, s, api, node, H) => {
    needArgs(fname, args, stdWhich ? 1 : 2, api, node);
    const cv = values[0];
    if (H.isUnknown(cv)) return cv;
    const wc = intArg(fname, cv, api, node, H);
    if (!stdWhich && H.isUnknown(values[1])) return values[1];
    const st = stdWhich
      ? stdStream(fname, stdWhich, s, api, node, H)
      : resolveStream(fname, values[1], s, api, node, H);
    // glibc 実測（収束R1で再測定、"C" ロケール）: WEOF(-1) の
    // 書き込みは何も書かず 0 を返す。ASCII 以外のワイド文字は
    // 変換エラーにはならず '?'（63）に置き換えて書き込まれ、
    // 戻り値は引数の値そのもの（エラー指標は立たない）。
    // € など一部の記号で実環境が行う音訳置換は再現しない。
    if (wc === EOF_V) return 0;
    const outByte = wc < 0 || wc > 127 ? 63 : wc;
    if (!writeByte(st, outByte, s, node, fname)) {
      st.error = true;
      return EOF_V;
    }
    return wc;
  };
}
function ungetwcImpl(args, values, s, api, node, H) {
  needArgs("ungetwc", args, 2, api, node);
  const cv = values[0];
  if (H.isUnknown(cv)) return cv;
  const wc = intArg("ungetwc", cv, api, node, H);
  if (H.isUnknown(values[1])) return values[1];
  const st = resolveStream("ungetwc", values[1], s, api, node, H);
  if (wc === EOF_V || wc < 0 || wc > 127) return EOF_V;
  st.pushback.push(wc);
  st.eof = false;
  return wc;
}


/* =================================================================
   X2（拡張フェーズ2・ブロックX2）: Annex K の stdio 系 11 件。
   glibc に実装が無いため、C11 ドラフト N1570 の条文を一次資料
   として実装した。ランタイム制約ハンドラの呼び出し自体は
   再現せず、条文が定める宛先への効果と戻り値だけを再現する
   （ハンドラ不発の規約。リファレンスに開示）。戻り値の具体値
   は条文が定めない範囲で MSVC 実装の対応（NULL・0 サイズは
   EINVAL=22、収まらない場合は ERANGE=34）を採用した。
   ================================================================= */

// FILE** 出力引数への格納（fopen_s 等）。
function storeFilePtr(args, values, ai, ptrValue, s, api, node, H, fname) {
  const { storage, mem } = assignTarget(args, values, ai, s, api, node, H, fname);
  mem.values[storage.offset] = ptrValue;
  syncScalarMirror(s, mem, storage.offset, ptrValue);
}

// printf 系 _s の事前検査: %n の使用と、%s に対応する引数が
// NULL であることを制約違反として検出する（%% は対象外）。
// 違反なら true。書式が確定できない場合は false（本体に委ねる）。
function printfSViolation(fmtVal, argValues, s, api, node, H) {
  if (H.isUnknown(fmtVal)) return false;
  let fmt;
  if (typeof fmtVal === "string") fmt = fmtVal;
  else if (H.isPtr(fmtVal)) fmt = H.cString(fmtVal, s, api, node);
  else return true;
  let ai = 0;
  for (let i = 0; i < fmt.length; i++) {
    if (fmt[i] !== "%") continue;
    i++;
    if (i >= fmt.length) break;
    if (fmt[i] === "%") continue;
    let star = 0;
    while (i < fmt.length && "-+ #0'".includes(fmt[i])) i++;
    if (fmt[i] === "*") {
      star++;
      i++;
    } else while (i < fmt.length && fmt[i] >= "0" && fmt[i] <= "9") i++;
    if (fmt[i] === ".") {
      i++;
      if (fmt[i] === "*") {
        star++;
        i++;
      } else while (i < fmt.length && fmt[i] >= "0" && fmt[i] <= "9") i++;
    }
    if (fmt[i] === "h" || fmt[i] === "l") {
      const c = fmt[i];
      i++;
      if (fmt[i] === c) i++;
    } else if (fmt[i] !== undefined && "jztL".includes(fmt[i])) i++;
    const spec = fmt[i];
    if (spec === "n") return true;
    if (spec === "s") {
      const v = argValues[ai + star];
      if (v === null || v === 0) return true;
    }
    ai += star + 1;
  }
  return false;
}

function fopenSImpl(args, values, s, api, node, H) {
  needArgs("fopen_s", args, 3, api, node);
  const violation = (code) => {
    if (values[0] !== null && values[0] !== 0)
      storeFilePtr(args, values, 0, null, s, api, node, H, "fopen_s");
    setErrno(s, code);
    return code;
  };
  if (
    values[0] === null || values[0] === 0 ||
    values[1] === null || values[1] === 0 ||
    values[2] === null || values[2] === 0
  )
    return violation(22);
  if (H.isUnknown(values[1]) || H.isUnknown(values[2]))
    api.fail("fopen_s の引数が確定できません", node, "未確認");
  const name = strArg("fopen_s", values[1], s, api, node, H);
  let mode = strArg("fopen_s", values[2], s, api, node, H);
  // Annex K の 'u' 前置モード（ファイル権限の指定）はモデルに
  // 権限の概念が無いため読み捨てる。
  if (mode.startsWith("u")) mode = mode.slice(1);
  if (name.length === 0) {
    storeFilePtr(args, values, 0, null, s, api, node, H, "fopen_s");
    setErrno(s, 2);
    return 2;
  }
  const { desc, errno } = openDesc(s, name, mode);
  if (!desc) {
    storeFilePtr(args, values, 0, null, s, api, node, H, "fopen_s");
    setErrno(s, errno);
    return errno;
  }
  const id = H.allocate(s, "<FILE " + name + ">", [0], "FILE");
  s.model.memory[id].cStream = desc;
  storeFilePtr(args, values, 0, { kind: "pointer", object: id, offset: 0 }, s, api, node, H, "fopen_s");
  return 0;
}

function freopenSImpl(args, values, s, api, node, H) {
  needArgs("freopen_s", args, 4, api, node);
  const violation = (code) => {
    if (values[0] !== null && values[0] !== 0)
      storeFilePtr(args, values, 0, null, s, api, node, H, "freopen_s");
    setErrno(s, code);
    return code;
  };
  if (
    values[0] === null || values[0] === 0 ||
    values[2] === null || values[2] === 0 ||
    values[3] === null || values[3] === 0
  )
    return violation(22);
  if (values[1] === null || values[1] === 0)
    api.fail(
      "freopen_s のファイル名 NULL（モード変更形）は処理系定義のためモデル未対応です",
      node,
      "未対応",
    );
  const st = resolveStream("freopen_s", values[3], s, api, node, H);
  if (H.isUnknown(values[1]) || H.isUnknown(values[2]))
    api.fail("freopen_s の引数が確定できません", node, "未確認");
  const name = strArg("freopen_s", values[1], s, api, node, H);
  const mode = strArg("freopen_s", values[2], s, api, node, H);
  const { desc, errno } = openDesc(s, name, mode);
  if (st.tmp) delete cFiles(s)[st.name];
  if (!desc) {
    // 失敗時、元のストリームは閉じられる（freopen と同じ）。
    st.closed = true;
    storeFilePtr(args, values, 0, null, s, api, node, H, "freopen_s");
    setErrno(s, errno);
    return errno;
  }
  Object.assign(st, desc);
  storeFilePtr(args, values, 0, values[3], s, api, node, H, "freopen_s");
  return 0;
}

function tmpfileSImpl(args, values, s, api, node, H) {
  needArgs("tmpfile_s", args, 1, api, node);
  if (values[0] === null || values[0] === 0) {
    setErrno(s, 22);
    return 22;
  }
  const seq = (s.model.cTmpSeq = (s.model.cTmpSeq || 0) + 1);
  const name = "\0tmpfile-" + seq;
  const entry = { content: [] };
  cFiles(s)[name] = entry;
  const desc = fileDesc(name, entry, {
    readable: true,
    writable: true,
    append: false,
  }, true);
  const id = H.allocate(s, "<FILE tmpfile>", [0], "FILE");
  s.model.memory[id].cStream = desc;
  storeFilePtr(args, values, 0, { kind: "pointer", object: id, offset: 0 }, s, api, node, H, "tmpfile_s");
  return 0;
}

function fprintfSImpl(args, values, s, api, node, H) {
  needMinArgs("fprintf_s", args, 2, api, node);
  if (H.isUnknown(values[0])) return values[0];
  const st = resolveStream("fprintf_s", values[0], s, api, node, H);
  if (
    values[1] === null || values[1] === 0 ||
    printfSViolation(values[1], values.slice(2), s, api, node, H)
  ) {
    // 違反時はそれ以上出力しない（N1570）。
    setErrno(s, 22);
    return -1;
  }
  const text = H.formatPrintf(values[1], args.slice(1), values.slice(1), s, api, node);
  if (typeof text !== "string") return text;
  if (!writeTextTo(st, text, s, node, "fprintf_s")) return EOF_V;
  return text.length;
}

function printfSImpl(args, values, s, api, node, H) {
  needMinArgs("printf_s", args, 1, api, node);
  if (H.isUnknown(values[0])) return values[0];
  if (
    values[0] === null || values[0] === 0 ||
    printfSViolation(values[0], values.slice(1), s, api, node, H)
  ) {
    setErrno(s, 22);
    return -1;
  }
  const text = H.formatPrintf(values[0], args, values, s, api, node);
  if (typeof text !== "string") return text;
  const st = stdStream("printf_s", "stdout", s, api, node, H);
  if (!writeTextTo(st, text, s, node, "printf_s")) return EOF_V;
  return text.length;
}

function sprintfSImpl(args, values, s, api, node, H) {
  needMinArgs("sprintf_s", args, 3, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const size = Math.trunc(numArg(values[1], "sprintf_s", api, node));
  const violation = (code) => {
    if (dest !== null && dest !== 0 && size > 0) {
      const mem = destMem(dest, s, api, node, H, "sprintf_s");
      if (dest.offset < mem.values.length) mem.values[dest.offset] = 0;
    }
    setErrno(s, code);
    return 0; // sprintf_s の違反時の戻り値は 0（N1570）
  };
  if (dest === null || dest === 0 || size <= 0) {
    setErrno(s, 22);
    return 0;
  }
  if (values[2] === null || values[2] === 0) return violation(22);
  if (printfSViolation(values[2], values.slice(3), s, api, node, H))
    return violation(22);
  const text = H.formatPrintf(values[2], args.slice(2), values.slice(2), s, api, node);
  if (typeof text !== "string") return text;
  if (text.length + 1 > size) return violation(34); // 収まらないことも違反
  const mem = destMem(dest, s, api, node, H, "sprintf_s");
  const remaining = mem.values.length - dest.offset;
  if (text.length + 1 > remaining)
    api.fail("sprintf_s の書き込みが宛先の配列を超えています", node, "未定義動作");
  writeText(mem, dest.offset, text, text.length);
  mem.values[dest.offset + text.length] = 0;
  return text.length;
}

function snprintfSImpl(args, values, s, api, node, H) {
  needMinArgs("snprintf_s", args, 3, api, node);
  const dest = values[0];
  if (H.isUnknown(dest)) return dest;
  const size = Math.trunc(numArg(values[1], "snprintf_s", api, node));
  const violation = (code) => {
    if (dest !== null && dest !== 0 && size > 0) {
      const mem = destMem(dest, s, api, node, H, "snprintf_s");
      if (dest.offset < mem.values.length) mem.values[dest.offset] = 0;
    }
    setErrno(s, code);
    return -1; // snprintf_s の違反時は負値
  };
  if (dest === null || dest === 0 || size <= 0) {
    setErrno(s, 22);
    return -1;
  }
  if (values[2] === null || values[2] === 0) return violation(22);
  if (printfSViolation(values[2], values.slice(3), s, api, node, H))
    return violation(22);
  const text = H.formatPrintf(values[2], args.slice(2), values.slice(2), s, api, node);
  if (typeof text !== "string") return text;
  const mem = destMem(dest, s, api, node, H, "snprintf_s");
  const remaining = mem.values.length - dest.offset;
  const count = Math.min(text.length, size - 1);
  if (count + 1 > remaining)
    api.fail("snprintf_s の書き込みが宛先の配列を超えています", node, "未定義動作");
  writeText(mem, dest.offset, text, count);
  mem.values[dest.offset + count] = 0;
  return text.length; // 切り捨ては違反ではなく、必要だった長さを返す
}

function getsSImpl(args, values, s, api, node, H) {
  needArgs("gets_s", args, 2, api, node);
  const n = Math.trunc(numArg(values[1], "gets_s", api, node));
  const destOk = values[0] !== null && values[0] !== 0;
  if (destOk && n > 0) {
    const mem = destMem(values[0], s, api, node, H, "gets_s");
    if (values[0].offset < mem.values.length)
      mem.values[values[0].offset] = 0;
  }
  if (!destOk || n <= 0) {
    // 制約違反: s[0] は（書ける場合だけ）0 にして NULL を返す。
    setErrno(s, 22);
    return null;
  }
  // モデルの標準入力は常に空のため、EOF で 0 文字を読んだ場合の
  // 意味論（s[0] = 0 で NULL を返す）になる。
  return null;
}

export const handlers = {
  sprintf: sprintfImpl,
  snprintf: snprintfImpl,
  sscanf: sscanfImpl,
  /* E5: ストリーム系 */
  fopen: fopenImpl,
  fclose: fcloseImpl,
  fflush: fflushImpl,
  freopen: freopenImpl,
  fgetc: fgetcImpl("fgetc"),
  getc: fgetcImpl("getc"),
  getchar: getcharImpl,
  ungetc: ungetcImpl,
  fgets: fgetsImpl,
  fputc: fputcImpl("fputc"),
  putc: fputcImpl("putc"),
  putchar: putcharImpl,
  fputs: fputsImpl,
  puts: putsImpl,
  fprintf: fprintfImpl,
  fscanf: fscanfImpl("fscanf", null),
  scanf: fscanfImpl("scanf", "stdin"),
  feof: feofImpl,
  ferror: ferrorImpl,
  clearerr: clearerrImpl,
  fseek: fseekImpl,
  ftell: ftellImpl,
  rewind: rewindImpl,
  fread: freadImpl,
  fwrite: fwriteImpl,
  remove: removeImpl,
  rename: renameImpl,
  tmpfile: tmpfileImpl,
  perror: perrorImpl,
  setbuf: setbufImpl,
  setvbuf: setvbufImpl,
  /* E5: ワイド文字の入出力 */
  fgetwc: fgetwcImpl("fgetwc", null),
  getwc: fgetwcImpl("getwc", null),
  getwchar: fgetwcImpl("getwchar", "stdin"),
  fputwc: fputwcImpl("fputwc", null),
  putwc: fputwcImpl("putwc", null),
  putwchar: fputwcImpl("putwchar", "stdout"),
  ungetwc: ungetwcImpl,
  /* X2: Annex K（N1570 を一次資料として実装） */
  fopen_s: fopenSImpl,
  freopen_s: freopenSImpl,
  tmpfile_s: tmpfileSImpl,
  fprintf_s: fprintfSImpl,
  printf_s: printfSImpl,
  sprintf_s: sprintfSImpl,
  snprintf_s: snprintfSImpl,
  fscanf_s: fscanfImpl("fscanf_s", null, true),
  scanf_s: fscanfImpl("scanf_s", "stdin", true),
  sscanf_s: (args, values, s, api, node, H) =>
    sscanfImpl(args, values, s, api, node, H, true),
  gets_s: getsSImpl,
};

export const returnTypes = {
  sprintf: "int",
  snprintf: "int",
  sscanf: "int",
  fopen: "FILE*",
  freopen: "FILE*",
  tmpfile: "FILE*",
  fclose: "int",
  fflush: "int",
  fgetc: "int",
  getc: "int",
  getchar: "int",
  ungetc: "int",
  fgets: "char*",
  fputc: "int",
  putc: "int",
  putchar: "int",
  fputs: "int",
  puts: "int",
  fprintf: "int",
  fscanf: "int",
  scanf: "int",
  feof: "int",
  ferror: "int",
  fseek: "int",
  ftell: "long",
  fread: "unsigned long",
  fwrite: "unsigned long",
  remove: "int",
  rename: "int",
  setvbuf: "int",
  fgetwc: "int",
  getwc: "int",
  getwchar: "int",
  fputwc: "int",
  putwc: "int",
  putwchar: "int",
  ungetwc: "int",
  fopen_s: "int",
  freopen_s: "int",
  tmpfile_s: "int",
  fprintf_s: "int",
  printf_s: "int",
  sprintf_s: "int",
  snprintf_s: "int",
  fscanf_s: "int",
  scanf_s: "int",
  sscanf_s: "int",
  gets_s: "char*",
};
