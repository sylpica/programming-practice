import {
  LIMITS,
  isUnknown,
  unknown,
  formatValue,
} from "../../core/contract.js";
import { shellRuntime, pushNodes } from "../shell/runtime.js";
import {
  fail,
  ciGet,
  ciSet,
  unquote,
  words,
  initFiles,
  assertModelShape,
  fsEntry,
  listFiles,
  fileDisplay,
  windowsPath,
  reservedDeviceName,
  inputValue,
  sourceError,
  writeFile,
  makeDirectory,
  removeEntry,
  copyEntry,
  parentDirectory,
} from "../shell/model.js";
import { charLabel } from "../../core/script.js";
import { commands, block, commandRefs } from "./parser.js";
import { arithmetic } from "./arithmetic.js";
import {
  advancedCommandHandlers,
  advancedStops,
  advancedAliasStops,
} from "./advanced-engine.js";
import { toLearnerError } from "../../core/script.js";
// バッチ60（SMALL-PS-R17-01）：スロットキーの実行識別子。キー形式
// そのものはデータ側でも文字列として書けるため、形式だけでは衝突を
// 防げない（バッチ59の番兵文字化でも U+E001 を含む完全形の貼り付け
// で再解決が残った）。
// FIX61-CMD（XPLAT-R18-01）：バッチ60の基底は Math.random 由来で、
// 実行結果オブジェクト（paths[].cmd.slotRun）に非決定値が載り、
// 同一テンプレートの決定的再実行が結果オブジェクト水準で成立
// しなかった。是正として、基底を実行対象ソース全体の指紋
// （stringFingerprint）から決定的に導く。同一ソースの再実行では
// 常に同じ値になり、異なるソースでは（指紋が衝突しない限り）
// 異なる値になる。分離の役割も保たれる：現在の実行のキーを
// データ側から構築するには指紋の固定点が必要で、キー文字列を
// ソースへ埋め込む行為自体がソース＝指紋を変えてしまうため、
// 静的な学習者コードからは一致するキーを作れない。
function cmdSlotRunFor(source) {
  return "r" + stringFingerprint(String(source ?? "")).replace(/[^0-9a-z]+/g, "-");
}
function slot(value, s, force = false) {
  // Unknown values are always held behind a placeholder so structural
  // parsing (command splitting on &, pipes, redirects, blocks) cannot
  // mistake their eventual text for syntax. Known values that contain
  // cmd structural characters (& | < > ^ ( ) " or newlines) need the same
  // protection: in real cmd the text produced by expanding a variable is
  // data, not a new command separator (R22-N5).
  // バッチ62（SMALL-PS-R19-01）：force は遅延展開の置換専用。! を含む
  // 具体値を素のままコマンドテキストへ戻すと、同じ delayed() 処理の
  // 後段（単独の ! の除去）が値中の ! を記号として取り除いてしまう
  // ため、! を含む値は必ずスロット越しに差し込む。
  if (
    !force &&
    !isUnknown(value) &&
    !/[&|<>^()"\r\n]/.test(String(value ?? ""))
  )
    return String(value ?? "");
  // バッチ59（SMALL-PS-R16-01）：キー形式に私用領域の番兵文字
  // （U+E001）を挟む。従来の __CMD_VALUE_<採番>__ という素の形式は
  // 学習者データの文字列そのものにも現れ得て、value() が使用時に
  // データ内の同形リテラルをスロット参照として再解決し、具体値を
  // 無関係な未確定値へ化けさせていた（指紋分解の欠陥とは別機構）。
  // バッチ60（SMALL-PS-R17-01）：番兵文字を含む完全形でも、貼り付け
  // 由来の入力で U+E001 を含むリテラルが入ればデータ側から構築でき
  // てしまうことが実測されたため、キーに実行識別子（slotRun）を
  // 混ぜる。内部表現は学習者データと衝突しない形にするのが表現
  // 契約であり、現在の実行の識別子はデータ側からは知り得ない
  // （FIX61-CMD：slotRun はソース指紋由来の決定的値で、埋め込み
  // 自体が指紋を変えるため静的には構築できない）。
  const key =
    "__CMD_VALUE_\uE001" +
    (s.cmd.slotRun ?? "x") +
    "." +
    Object.keys(s.cmd.slots).length +
    "\uE001__";
  s.cmd.slots[key] = value;
  return key;
}
// 文字列の同一性指紋（script.js の stringIdentity と同方式：長さ＋
// 全文の二重ハッシュ。FNV-1a 系と djb2 系の独立した32ビットハッシュ
// を全文字へ逐次流し込む）。実体を保持できない長大な値の同一性を、
// 由来の文字列から決定的に導くために使う。
// FIX56-CMD（XPATH-R13-01 追随是正）：従来の「長さ＋先頭32＋末尾32」
// 抜粋は、中間だけが異なる長文字列を決定的に同一視していたため、
// script.js 側の是正（バッチ56）に合わせて全文二重ハッシュへ揃える。
function stringFingerprint(v) {
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  // バッチ57 統合追随：二重ハッシュだけでは長大な周期ブロックの
  // 連結順序入れ替えで決定的に衝突するため（resolvedStringFingerprint
  // および script.js の feedIdentityHash と同じ実測）、絶対位置を
  // 混ぜ込む第3ハッシュを併せる（方式・定数は両者と同一）。
  let h3 = 0x9e3779b9;
  for (let i = 0; i < v.length; i++) {
    const c = v.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = (Math.imul(h2, 33) ^ c) >>> 0;
    h3 = Math.imul(h3 ^ (c + Math.imul(i + 1, 0x9e3779b1)), 0x85ebca6b) >>> 0;
  }
  return (
    v.length + ":" + h1.toString(36) + "." + h2.toString(36) + "." + h3.toString(36)
  );
}
// バッチ57（XPATH-R14-02）：解決後の文字列全体の指紋を、実体を構築
// せず区間分解で算出する。value() の置換はキー順の逐次 replaceAll
// なので、テキストを各キーで分割しスロット値を挟んだ区間列が解決後
// の文字列と一致する。その区間列へ stringFingerprint と同じ二重
// ハッシュを逐次流し込むと、指紋は解決後の内容だけで決まる。
// FIX58（SMALL-PS-R15-01）：区間ごとの単純な分割では、スロット値の
// 末尾と後続リテラルが境界を跨いで後続キーを完成させる場合（逐次
// replaceAll では実際に置換される）に実内容とずれるため、分割は
// replaceAllSegments（境界跨ぎを再現する走査）で行う。
// 従来の合成（未解決テキストの指紋＋各スロット値の指紋）は、未解決
// テキストに含まれるスロットキー名（__CMD_VALUE_<採番>__）が構築
// 地点ごとの採番に依存するため、同一内容を別々に構築した2変数では
// 同一性が一致せず、到達不可能なパスまで列挙していた。
// FIX58-CMD（SMALL-PS-R15-01）：区間列に対する replaceAll の再現。
// value() の解決はキー順の逐次 replaceAll であり、先行キーのスロット
// 値の末尾と後続リテラル（または次の区間）が組み合わさって後続キー
// が境界を跨いで新たに完成する（junction）ことがある。区間ごとに
// split する従来方式はこの跨ぎを捉えられず、解決後の実内容と異なる
// 文字列の指紋を返していた。ここでは区間列を連結した文字列に対する
// replaceAll と等価な走査を、実体を構築せずに区間列のまま行う：
// バッファへ区間を流し込み、キーが見つかるたびに「マッチ前のリテ
// ラル＋スロット値の区間」を確定し、マッチに届かない末尾（キー長
// −1 文字）だけをバッファに残す。置換で挿入された値はその回の走査
// 対象に含めない（replaceAll の仕様どおり）ため、次のキーの回で
// 初めて境界跨ぎの完成が起こる。
function replaceAllSegments(segments, key, val) {
  const out = [];
  let buf = "";
  const scan = (flushAll) => {
    for (;;) {
      const idx = buf.indexOf(key);
      if (idx === -1) break;
      if (idx > 0) out.push(buf.slice(0, idx));
      out.push(val);
      buf = buf.slice(idx + key.length);
    }
    if (flushAll) {
      if (buf) out.push(buf);
      buf = "";
    } else if (buf.length > key.length - 1) {
      out.push(buf.slice(0, buf.length - (key.length - 1)));
      buf = buf.slice(buf.length - (key.length - 1));
    }
  };
  for (const seg of segments) {
    buf += seg;
    scan(false);
  }
  scan(true);
  return out.filter((seg) => seg !== "");
}
function resolvedStringFingerprint(text, keys, slots) {
  let segments = [text];
  for (const k of keys) {
    segments = replaceAllSegments(segments, k, String(slots[k]));
  }
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  // バッチ57フィニッシャー（R9-6 是正）：区間列の順序自体は解決後の
  // 文字列どおりに保たれるが、上記2つのハッシュ（どちらも32ビット
  // 状態への xor／定数倍の漸化式）だけでは、長大な周期ブロックの
  // 連結順序が潰れる。実測では "x(y)"×32768 と "p(q)"×32768 の連結で
  // s+t と t+s の指紋が完全一致した（ブロック変換が可換に潰れるため、
  // 区間分解を介さず全文を直接ハッシュしても同じ衝突が起きる）。
  // そのため絶対位置を混ぜ込む第3ハッシュを併記する。位置項により
  // 同じブロックでも置かれたオフセットで寄与が変わり、連結順序が
  // 指紋へ反映される。同一内容であれば3成分とも一致するため、
  // XPATH-R14-02 の相関（同一内容＝同一指紋）はそのまま保たれる。
  let h3 = 0x9e3779b9;
  let pos = 0;
  let len = 0;
  for (const seg of segments) {
    len += seg.length;
    for (let i = 0; i < seg.length; i++) {
      const c = seg.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 33) ^ c) >>> 0;
      h3 = Math.imul(h3 ^ (c + Math.imul(pos + 1, 0x9e3779b1)), 0x85ebca6b) >>> 0;
      pos++;
    }
  }
  return len + ":" + h1.toString(36) + "." + h2.toString(36) + "." + h3.toString(36);
}
function value(text, s) {
  if (typeof text !== "string") return text;
  if (Object.hasOwn(s.cmd.slots, text)) return s.cmd.slots[text];
  const keys = [
    ...new Set(
      [...text.matchAll(/__CMD_VALUE_\uE001[0-9a-z-]+\.\d+\uE001__/g)]
        .map((m) => m[0])
        .filter((k) => Object.hasOwn(s.cmd.slots, k)),
    ),
  ];
  if (!keys.length) return text;
  if (keys.some((k) => isUnknown(s.cmd.slots[k]))) {
    let described = text;
    for (const k of keys)
      if (!isUnknown(s.cmd.slots[k]))
        described = described.replaceAll(k, String(s.cmd.slots[k]));
    return unknown(
      "環境変数を展開した文字列",
      keys
        .map((k) =>
          isUnknown(s.cmd.slots[k]) ? s.cmd.slots[k].id : String(s.cmd.slots[k]),
        )
        .join(":") +
        ":" +
        described.replace(/__CMD_VALUE_\uE001[0-9a-z-]+\.\d+\uE001__/g, "?"),
    );
  }
  let out = text;
  for (const k of keys) {
    out = out.replaceAll(k, String(s.cmd.slots[k]));
    // P-N1: スロット解決後の文字列も値サイズ上限の対象にする（上限を
    // 超えたら実体を保持せず未確定値へ倒す）。
    // XPATH 是正（収束判定ラウンド第8試行）：同一性は解決対象の文字列と
    // スロット値から導く（script.js の valueIdentity の文字列形と同じ
    // 長さ＋指紋）。素の unknown は source を id に流用するため、異なる
    // 2つの長大な連結結果が条件精緻化で同一視され、実現可能なパスが
    // 消えていた（第7試行 XPATH-R8-1 と同根）。
    if (out.length > CMD_VALUE_LIMIT)
      // バッチ57（XPATH-R14-02）：同一性は解決後の内容の指紋だけで
      // 合成する（resolvedStringFingerprint）。未解決テキストや
      // スロットキー名は構築地点依存のため同一性に入れない。
      return unknown(
        "とても長い文字列",
        "とても長い文字列:" + resolvedStringFingerprint(text, keys, s.cmd.slots),
      );
  }
  return out;
}
// Dynamic variables (%ERRORLEVEL%, %CD%, ...) yield the internal value
// when no environment variable of the same name is defined. Shared by
// percent expansion (read time) and delayed expansion (execution time)
// so both forms resolve the same value at their own timing (R22-N1).
function dynamicValue(name, s, api) {
  let v = ciGet(s.vars, name);
  if (v !== undefined) return v;
  if (/^cd$/i.test(name)) return s.model.cwd;
  if (/^errorlevel$/i.test(name)) return s.cmd.errorlevel;
  // R7-210: CMDEXTVERSION はコマンド拡張のバージョンで、cmd.exe では
  // 2 に確定する（SS64「%CMDEXTVERSION%」）。CMDCMDLINE は起動時の
  // コマンド行でありモデルは保持しないため、RANDOM 等と同じく
  // 実行時に決まる未確定値として扱い、値を捏造しない。
  if (/^cmdextversion$/i.test(name)) return "2";
  if (/^(random|date|time|cmdcmdline)$/i.test(name))
    return api
      ? api.freshUnknown(name + " の実行時の値", s)
      : unknown(name + " の実行時の値");
  return "";
}
// P-N1: cmd の成長は「展開後のコマンド文字列」の中で起きる（%S%%S% の
// 繰り返し）。展開結果が値サイズ上限を超えたら、実体を作り続けず理由を
// 明示して停止する（上限を引き上げても OOM しないための根治）。
const CMD_VALUE_LIMIT = 200000;
// LANE-A1: 展開修飾（部分文字列 %VAR:~開始,長さ%／置換 %VAR:検索=置換% と
// 遅延展開の同形）の意味論。規則は Microsoft Learn／SS64 の記述に従う:
// - ~n: 先頭から n 文字を除いた残り。n が負なら末尾から数える。
// - ~n,m: n 文字目から m 文字。m が負なら末尾から |m| 文字を除いた位置まで。
// - 検索=置換: 大小区別なしで全件置換。検索が * で始まる形は、SET の
//   ヘルプ文の定義どおり「先頭から、残りの検索文字列の最初の一致まで」
//   全体を1つの一致として置換文字列に置き換える（残りは走査しない）。
//   一致が無ければ値は変わらない。検索が空なら値は変わらない。
// 解釈できない修飾子は { ok: false } を返し、呼び出し側が名指しで止める。
function applyExpansionModifier(value, modifier) {
  if (modifier.startsWith("~")) {
    const m = modifier.match(/^~(-?\d+)?(?:,(-?\d+)?)?$/);
    if (!m) return { ok: false };
    const len = value.length;
    let start =
      m[1] === undefined || m[1] === "" ? 0 : Number.parseInt(m[1], 10);
    if (start < 0) start = Math.max(0, len + start);
    if (m[2] === undefined) return { ok: true, value: value.slice(start) };
    const count = Number.parseInt(m[2], 10);
    const end = count >= 0 ? start + count : len + count;
    return { ok: true, value: end <= start ? "" : value.slice(start, end) };
  }
  const eq = modifier.indexOf("=");
  if (eq < 0) return { ok: false };
  let search = modifier.slice(0, eq);
  const replacement = modifier.slice(eq + 1);
  if (search.startsWith("*")) {
    search = search.slice(1);
    if (!search) return { ok: false };
    const idx = value.toLowerCase().indexOf(search.toLowerCase());
    if (idx < 0) return { ok: true, value };
    return {
      ok: true,
      value: replacement + value.slice(idx + search.length),
    };
  }
  const rest = value;
  if (!search) return { ok: true, value };
  const lower = rest.toLowerCase(),
    needle = search.toLowerCase();
  let out = "",
    pos = 0;
  for (;;) {
    const j = lower.indexOf(needle, pos);
    if (j < 0) {
      out += rest.slice(pos);
      break;
    }
    out += rest.slice(pos, j) + replacement;
    pos = j + needle.length;
  }
  return { ok: true, value: out };
}
function percent(text, s, api, node) {
  // R26-N22：set /a の式の中では単独の % は剰余演算子として読む（%名前% の
  // 変数参照だけを展開する）。%0〜%9 や %~ 形まで位置引数として展開すると、
  // 未確定の %0 が内部プレースホルダに化けて式へ流れ込み、学習者向け文言に
  // 漏出していた。実 cmd でも set /a の 5%0 は 0 除算エラーになる。
  const setA = /^\s*@?\s*set\s*\/a\b/i.test(text);
  // R26-N23：定義済み（空文字を含む）変数と動的変数だけを展開対象とする。
  const expandable = (name) =>
    ciGet(s.vars, name) !== undefined ||
    /^(cd|errorlevel|random|date|time|cmdextversion|cmdcmdline)$/i.test(name);
  // R7-01 是正: % 展開は実 cmd では「解析フェーズ」のテキスト置換であり、
  // 展開されたテキストは再解析される（値中の & はコマンド区切りとして
  // 働く）。そのため既知の値はスロット保護せずそのまま差し込む。
  // 未確定値だけは、構造として扱えないため従来どおりスロットに保持する。
  // （遅延展開 !X! は実行時展開で再解析されないため、従来どおり保護される。
  // 旧 R22-N5 の % 形の前提は Codex 実機測定により誤りと裁定された。）
  // バッチ62（SMALL-PS-R19-01）：遅延展開が有効なとき、% 形で差し込む
  // 具体値中の ! はデータであって遅延展開の記号ではない。素のまま
  // 差し込むと後段の delayed() が値中の ! を単独の ! として取り除いたり
  // 対として展開したりして値を壊すため、^! へエスケープしてから
  // 差し込む（delayed() 側でリテラルの ! へ解決される）。値中の & 等が
  // 再解析される R7-01 の前提は変えない（エスケープは ! のみ）。
  const insert = (v) => {
    if (isUnknown(v)) return slot(v, s);
    const str = String(v ?? "");
    return s.cmd.delayed ? str.replace(/!/g, "^!") : str;
  };
  let out = "";
  for (let i = 0; i < text.length; i++) {
    if (out.length > CMD_VALUE_LIMIT)
      fail(
        "展開後の文字列が長すぎます（上限は200000文字です）",
        node.line,
        "limit",
      );
    if (text[i] !== "%") {
      out += text[i];
      continue;
    }
    // LANE-A1: 展開修飾形（%名前:修飾子%）は set /a の剰余判定より前に
    // 処理する（実 cmd でも展開は行全体の解析フェーズで先に効く）。
    // カタログ項目「変数展開」は対応を宣言しており、修飾形だけが開示
    // なく止まる不整合（宣言と挙動の食い違い）を解消する。
    const modSpan = text
      .slice(i)
      .match(/^%([A-Za-z_][A-Za-z0-9_]*):([^%]*)%/);
    if (modSpan) {
      if (!expandable(modSpan[1])) {
        // 未定義変数は R26-N23 の裁定どおりリテラルのまま残す。
        out += slot(modSpan[0], s);
        i += modSpan[0].length - 1;
        continue;
      }
      const baseValue = dynamicValue(modSpan[1], s, api);
      if (isUnknown(baseValue)) {
        // 未確定値の部分文字列・置換結果は値を捏造せず未確定のまま残す。
        out += slot(baseValue, s);
        i += modSpan[0].length - 1;
        continue;
      }
      const applied = applyExpansionModifier(
        String(baseValue ?? ""),
        modSpan[2],
      );
      if (!applied.ok)
        fail("未対応：環境変数の部分文字列・置換展開", node.line);
      out += insert(applied.value);
      i += modSpan[0].length - 1;
      continue;
    }
    if (setA && text[i + 1] !== "%") {
      const vm = text.slice(i).match(/^%([A-Za-z_][A-Za-z0-9_]*)%/);
      if (!vm) {
        // 剰余演算子としての % はそのまま残し、arithmetic 側で解釈させる。
        out += "%";
        continue;
      }
      if (!expandable(vm[1])) {
        // 未定義変数はリテラルのまま残す（下の通常経路と同じ規則）。
        out += slot(vm[0], s);
        i += vm[0].length - 1;
        continue;
      }
      out += insert(dynamicValue(vm[1], s, api));
      i += vm[0].length - 1;
      continue;
    }
    if (text[i + 1] === "%") {
      const third = text[i + 2];
      // %%<letter> (and %%~…) is a for-variable reference, not an escape:
      // keep it intact for the for-variable substitution in delayed().
      if (third !== undefined && /[a-z~]/i.test(third)) {
        out += text.slice(i, i + 3);
        i += 2;
        continue;
      }
      // In a batch file %% is the escape for a single literal % (R22-N2).
      // This is what makes the regular spelling set /a "N=7%%3" work.
      out += "%";
      i += 1;
      continue;
    }
    let m = text.slice(i).match(/^%~([0-9])/);
    if (m) {
      out +=
        m[1] === "0"
          ? // %0 is the invoked batch name, which the model does not
            // hold: never fabricate one (R22-N8).
            slot(unknown("バッチファイル名（%0）の実行時の値"), s)
          : insert(unquote(s.cmd.args[Number(m[1]) - 1] || ""));
      i += m[0].length - 1;
      continue;
    }
    m = text.slice(i).match(/^%([0-9])/);
    if (m) {
      out += insert(
        m[1] === "0"
          ? unknown("バッチファイル名（%0）の実行時の値")
          : s.cmd.args[Number(m[1]) - 1] || "",
      );
      i++;
      continue;
    }
    const end = text.indexOf("%", i + 1);
    if (end < 0) fail("未対応：単独の % または展開修飾子", node.line);
    const name = text.slice(i + 1, end);
    if (name.includes(":"))
      fail("未対応：環境変数の部分文字列・置換展開", node.line);
    // R26-N23：未定義変数は実 cmd／SS64 どおり %名前% のリテラルとして
    // 残す。空文字へ置換すると、echo %undefined% が引数なし echo と
    // 誤認されて状態文（ECHO は OFF です。）を出す等の表面崩壊が起きる。
    // 定義済み変数（空文字を含む）と動的変数は従来どおり展開する。
    if (!expandable(name)) {
      out += slot("%" + name + "%", s);
      i = end;
      continue;
    }
    out += insert(dynamicValue(name, s, api));
    i = end;
  }
  return out;
}
function delayed(text, s, node, api) {
  // P-N1: 遅延展開・for変数展開でも、置換後の累積長を見積もり、上限を
  // 超える場合は実体を作らず理由を明示して停止する。
  let estimate = text.length;
  const track = (piece) => {
    estimate += String(piece).length;
    if (estimate > CMD_VALUE_LIMIT)
      fail(
        "展開後の文字列が長すぎます（上限は200000文字です）",
        node.line,
        "limit",
      );
    return piece;
  };
  text = text.replace(/%%([a-z])/gi, (_, name) => {
    if (!Object.hasOwn(s.cmd.loops, name))
      fail("未対応：未束縛のfor変数／callによる二重展開", node.line);
    const lv = s.cmd.loops[name];
    return track(slot(lv, s, typeof lv === "string" && lv.includes("!")));
  });
  if (s.cmd.delayed) {
    // R7-02: 遅延展開が有効なとき、対にならない単独の ! は実 cmd では
    // 取り除かれる（echo hello!world → helloworld。バッチ62で除去は
    // 引用符の外側に限定）。^! のエスケープはプレースホルダへ退避
    // してから処理し、最後にリテラルの ! へ戻す（バッチ62：
    // SMALL-PS-R19-01。従来の ^! への復元＋後段キャレット解除では
    // 引用符内のエスケープが解除されなかった）。
    // FIX61-CMD（SMALL-PS-R18-01）：退避文字は固定の U+E000 では
    // 学習者データ中の U+E000 と衝突し、具体データが無言で !／^! へ
    // 書き換わっていた。退避文字は「このテキストと、遅延展開で
    // 挿入されうる全ての値（環境変数・for変数・現在フォルダ）の中に
    // 現れない私用領域文字」を実行ごとに走査して選ぶ（スロットキー
    // の番兵 U+E001 は除外）。挿入される値は変数値の部分文字列・
    // 置換結果かスロットキーに限られるため、選ばれた文字が処理の
    // 途中でデータ側から現れることは構造的にない。
    const sentinelSources = [text];
    for (const v of Object.values(s.vars ?? {}))
      if (typeof v === "string") sentinelSources.push(v);
    for (const v of Object.values(s.cmd.loops ?? {}))
      if (typeof v === "string") sentinelSources.push(v);
    if (typeof s.model?.cwd === "string") sentinelSources.push(s.model.cwd);
    let sentinel = null;
    for (let cp = 0xe000; cp <= 0xf8ff && !sentinel; cp++) {
      if (cp === 0xe001) continue; // スロットキーの番兵は流用しない
      const ch = String.fromCharCode(cp);
      if (sentinelSources.every((src) => !src.includes(ch))) sentinel = ch;
    }
    for (let cp = 0xf0000; cp <= 0xffffd && !sentinel; cp++) {
      const ch = String.fromCodePoint(cp);
      if (sentinelSources.every((src) => !src.includes(ch))) sentinel = ch;
    }
    if (!sentinel)
      fail("未確認：遅延展開のエスケープ退避文字を確保できません", node.line, "未確認");
    text = text.replace(/\^!/g, sentinel);
    text = text.replace(/!([^!]*)!/g, (_, name) => {
      // LANE-A1: 遅延展開の修飾形（!名前:~n,m!／!名前:検索=置換!）も
      // % 形と同じ意味論で処理する。従来は名前全体を変数名として引いて
      // 空文字に化け、黙って消えていた（% 形は名指し停止だったのと対照的）。
      const ci = name.indexOf(":");
      if (ci > 0) {
        const baseValue = dynamicValue(name.slice(0, ci), s, api);
        if (isUnknown(baseValue)) return track(slot(baseValue, s));
        const applied = applyExpansionModifier(
          String(baseValue ?? ""),
          name.slice(ci + 1),
        );
        if (!applied.ok)
          fail("未対応：環境変数の部分文字列・置換展開", node.line);
        return track(
          slot(applied.value, s, String(applied.value ?? "").includes("!")),
        );
      }
      const dv = dynamicValue(name, s, api);
      return track(slot(dv, s, typeof dv === "string" && dv.includes("!")));
    });
    // バッチ62（SMALL-PS-R19-01）：対にならない単独の ! の除去は
    // 引用符の外側だけに限る。引用符内は代入値・比較文字列などの
    // データ区間であり、実 cmd でも set "u=x!y" の値や引用符内の
    // 比較文字列の ! は保持される。従来は引用符内でも除去していた
    // ため、引用符内のリテラル（比較相手の "x!y" 等）が壊れていた。
    {
      let kept = "",
        inQuote = false;
      for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') inQuote = !inQuote;
        if (c === "!" && !inQuote) continue;
        kept += c;
      }
      text = kept;
    }
    // バッチ62（SMALL-PS-R19-01）：^! エスケープは遅延展開の段階で
    // リテラルの ! そのものへ解決する。従来は ^! の形へ戻して後段の
    // キャレット解除（引用符内では働かない）に委ねていたため、
    // set "u=x^!y" のように引用符の中で書かれたエスケープが解除
    // されず、値がエスケープ形 x^!y のまま保持され、% 形表示と
    // ! 形・比較で具体内容が食い違っていた（分岐逆転を含む）。
    text = text.split(sentinel).join("!");
  }
  let out = "",
    quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') quote = !quote;
    if (c === "^" && !quote && i + 1 < text.length) {
      if (text[i + 1] === "\n") {
        i++;
        continue;
      }
      out += text[++i];
    } else out += c;
  }
  return out;
}
// for basic-list items are separated by spaces, tabs, commas,
// semicolons and equals signs (quoted items keep their delimiters).
function forItems(text, line = 1) {
  const out = [];
  let part = "",
    quote = false,
    started = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      quote = !quote;
      part += c;
      started = true;
    } else if (!quote && /[\s,;=]/.test(c)) {
      if (started) {
        out.push(part);
        part = "";
        started = false;
      }
    } else {
      part += c;
      started = true;
    }
  }
  if (quote) fail("引用符が閉じられていません", line, "SyntaxError");
  if (started) out.push(part);
  return out;
}
// True when the text contains a pipe/redirect character that is really
// syntax: outside double quotes and not caret-escaped. Quoted or
// escaped occurrences are literal data (R22-N11).
function hasBareSpecial(text) {
  let quote = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "^" && !quote) {
      i++;
      continue;
    }
    if (c === '"') quote = !quote;
    else if (!quote && /[<>|]/.test(c)) return true;
  }
  return false;
}
function partsIf(text, node) {
  let negate = false,
    insensitive = false;
  for (let i = 0; i < 2; i++) {
    if (/^not\s+/i.test(text)) {
      negate = !negate;
      text = text.replace(/^not\s+/i, "");
    }
    if (/^\/i\s+/i.test(text)) {
      insensitive = true;
      text = text.replace(/^\/i\s+/i, "");
    }
  }
  let m = text.match(
    /^(exist|errorlevel|defined)\s+("[^"]*"|\S+)\s+([\s\S]+)$/i,
  );
  if (m)
    return { op: m[1].toLowerCase(), a: m[2], body: m[3], negate, insensitive };
  m = text.match(
    /^("[^"]*"|[^\s=]+)\s*(==|EQU|NEQ|LSS|LEQ|GTR|GEQ)\s*("[^"]*"|\S+)\s+([\s\S]+)$/i,
  );
  if (!m) fail("未対応または不正なif条件です", node.line);
  return {
    op: m[2].toUpperCase(),
    a: m[1],
    b: m[3],
    body: m[4],
    negate,
    insensitive,
  };
}
// R7-197: cmd の if 数値解釈。先頭 0 の整数は 8 進として読む
// （00010 = 8。8／9 を含む 08 等は数値として解釈できない）、
// 0x 接頭辞は 16 進、結果は 32 ビット符号付き範囲へ飽和させる
// （2147483648 は 2147483647 として比較される。Codex 実機測定）。
// 数値として解釈できない場合は null を返し、呼び出し側が文字列
// 比較へ落とす。
function cmdNumber(text) {
  const t = String(text);
  let sign = 1,
    body = t;
  if (/^[+-]/.test(t)) {
    sign = t[0] === "-" ? -1 : 1;
    body = t.slice(1);
  }
  let v = null;
  if (/^0[xX][0-9a-fA-F]+$/.test(body)) v = parseInt(body, 16);
  else if (/^\d+$/.test(body)) {
    if (body.length > 1 && body.startsWith("0")) {
      if (/^[0-7]+$/.test(body)) v = parseInt(body, 8);
    } else v = parseInt(body, 10);
  }
  if (v === null || !Number.isFinite(v)) return null;
  return Math.max(-2147483648, Math.min(2147483647, sign * v));
}
function compare(c, s, node) {
  let a = value(c.a, s),
    b = value(c.b || "", s),
    v;
  if (c.op === "defined") v = ciGet(s.vars, a) !== undefined;
  else if (c.op === "exist") {
    // R7-03: exist の対象がワイルドカードを含む場合は、一致する
    // 項目が1つでもあれば真（実 cmd の if exist *.txt）。
    v = isUnknown(a)
      ? unknown("指定したモデルパスの存在", a.id + ":exist")
      : /[*?]/.test(String(a))
        ? listFiles(s, a, node.line).length > 0
        : !!fsEntry(s, a, node.line);
  } else if (c.op === "errorlevel") {
    a = s.cmd.errorlevel;
    b = Number(c.a);
    if (!Number.isInteger(b))
      fail("if errorlevelには整数が必要です", node.line, "SyntaxError");
    v = isUnknown(a)
      ? { ...unknown("終了コードによる"), op: ">=", a, b }
      : a >= b;
  } else {
    let op = c.op;
    const mapped = {
      "==": "=",
      EQU: "=",
      NEQ: "<>",
      LSS: "<",
      LEQ: "<=",
      GTR: ">",
      GEQ: ">=",
    }[op];
    if (isUnknown(a) || isUnknown(b)) {
      if (c.insensitive)
        fail("未確認：未確定文字列の /I 比較", node.line, "未確認");
      // XPATH-R10-10 是正（バッチ53）：EQU／NEQ／LSS 等（== 以外）では、
      // 両辺が数字だけの文字列なら数値比較になる（Microsoft Learn の
      // if の規則）。未確定側との記号比較でも、確定側の数値文字列を
      // 文字列のまま渡すと条件精緻化が辞書順で解釈し、正当な範囲
      // （GTR 5 かつ LSS 10 等）を矛盾として誤剪定していた。
      if (op !== "==") {
        if (!isUnknown(a) && typeof a === "string" && cmdNumber(a) !== null)
          a = cmdNumber(a);
        if (!isUnknown(b) && typeof b === "string" && cmdNumber(b) !== null)
          b = cmdNumber(b);
      }
      v = { ...unknown("展開した環境変数の比較"), op: mapped, a, b };
    } else if (op === "==") {
      // == は常に文字列比較（/I のときだけ大文字小文字を区別しない）。
      let x = String(a),
        y = String(b);
      if (c.insensitive) {
        x = x.toUpperCase();
        y = y.toUpperCase();
      }
      v = x === y;
    } else {
      // R7-196／R7-197: EQU 等は、両辺が cmd の数値として解釈できる
      // 場合は /I の有無にかかわらず数値比較になる。解釈できない
      // 場合は文字列比較（/I で大文字小文字を区別しない）。
      const na = cmdNumber(a),
        nb = cmdNumber(b);
      let x, y;
      if (na !== null && nb !== null) {
        x = na;
        y = nb;
      } else {
        x = String(a);
        y = String(b);
        if (c.insensitive) {
          x = x.toUpperCase();
          y = y.toUpperCase();
        }
      }
      v =
        mapped === "="
          ? x === y
          : mapped === "<>"
            ? x !== y
            : mapped === "<"
              ? x < y
              : mapped === "<="
                ? x <= y
                : mapped === ">"
                  ? x > y
                  : x >= y;
    }
  }
  return c.negate
    ? isUnknown(v)
      ? { ...unknown("条件の否定"), op: "!", a: v }
      : !v
    : v;
}
export function simulateCmd(source, model, limits) {
  try {
    if (
      typeof source !== "string" ||
      source.length > Math.min(LIMITS.source, limits?.source || LIMITS.source)
    )
      fail("cmdコードは100000文字以内で指定してください", 1, "limit");
    const nodes = commands(source.replace(/\r\n?/g, "\n")),
      labels = Object.create(null);
    nodes.forEach((n, i) => {
      if (/^:[^:]/.test(n.raw)) {
        const name = n.raw.slice(1).trim().split(/\s/)[0].toLowerCase();
        if (Object.hasOwn(labels, name))
          fail("未対応：重複ラベル " + name, n.line);
        labels[name] = i + 1;
      }
    });
    function program(pc) {
      return { k: "program-counter", pc, line: nodes[pc]?.line || 1 };
    }
    function returning(s, node) {
      const frame = s.cmd.calls.pop(),
        depth = frame?.localDepth || 0;
      while (s.cmd.locals.length > depth) {
        const prev = s.cmd.locals.pop();
        s.vars = prev.vars;
        s.cmd.delayed = prev.delayed;
      }
      if (frame) {
        s.tasks = frame.tasks;
        s.cmd.args = frame.args;
      } else {
        s.tasks = [];
        s.halt = true;
      }
    }
    const dispatchCommand = (n, s, api) => {
        if (n.k === "redirect-end") {
          const entries = s.outputs.splice(n.start),
            text = entries
              .filter((o) => o.channel === "stdout")
              .map((o) => o.text + (o.raw ? "" : "\r\n"))
              .join("");
          // SH-C1: NUL デバイスへの出力は破棄し、ファイルは作らない。
          if (n.device === "NUL") {
            api.note(
              s,
              { ...n, refs: ["リダイレクト"] },
              "出力を予約デバイス NUL へ破棄します",
            );
            return;
          }
          writeFile(s, n.path, text, n.line, true);
          api.note(
            s,
            { ...n, refs: ["リダイレクト"] },
            "出力をモデルファイルへ書き込みます：" + n.path,
          );
          return;
        }
        if (n.k === "pipe-end") {
          const entries = s.outputs.splice(n.start);
          if (entries.some((o) => o.uncertain))
            fail(
              "未確認：パイプの入力文字列が確定していません",
              n.line,
              "未確認",
            );
          s.cmd.stdin = entries
            .filter((o) => o.channel === "stdout")
            .map((o) => o.text + (o.raw ? "" : "\r\n"))
            .join("");
          s.vars = n.vars;
          s.model.cwd = n.cwd;
          s.tasks.push({
            k: "pipe-restore",
            vars: structuredClone(n.vars),
            cwd: n.cwd,
            line: n.line,
          });
          pushNodes(s, commands(n.next, n.line, true, n.depth ?? 0));
          return;
        }
        if (n.k === "pipe-restore") {
          s.vars = n.vars;
          s.model.cwd = n.cwd;
          delete s.cmd.stdin;
          return;
        }
        if (n.k === "adv-cmd-restore") {
          // 高度モード cmd /c 用: サブコマンド終了後に環境を復元する。
          // ERRORLEVEL はサブコマンドの値を引き継ぐため触らない。
          // exit /b 等で returning() が先に処理した場合は、積んだ
          // ダミーフレームは既に消費されているので、残っている場合だけ外す。
          const fi = n.frame ? s.cmd.calls.indexOf(n.frame) : -1;
          if (fi >= 0) s.cmd.calls.splice(fi, 1);
          s.cmd.locals.length = Math.min(
            s.cmd.locals.length,
            n.snapshot.localsLength,
          );
          s.vars = n.snapshot.vars;
          s.model.cwd = n.snapshot.cwd;
          s.cmd.delayed = n.snapshot.delayed;
          s.cmd.echo = n.snapshot.echo;
          // B1A-04: ディレクトリスタック・verify 状態・doskey マクロ・
          // バッチ引数も復元対象に含める（子での変更が親へ漏れない）。
          s.cmd.dirStack = n.snapshot.dirStack
            ? [...n.snapshot.dirStack]
            : n.snapshot.dirStack;
          s.cmd.verifyState = n.snapshot.verifyState;
          s.cmd.doskeyMacros = n.snapshot.doskeyMacros
            ? { ...n.snapshot.doskeyMacros }
            : n.snapshot.doskeyMacros;
          s.cmd.args = [...n.snapshot.args];
          // B1B-02: 色・プロンプト・ウィンドウタイトルもプロセス内
          // 状態として復元する。保存時点で未設定（undefined）だった
          // ものは、子が設定した値を残さずキーごと取り除く。
          for (const key of ["colorValue", "promptText", "windowTitle"]) {
            if (n.snapshot[key] === undefined) delete s.cmd[key];
            else s.cmd[key] = n.snapshot[key];
          }
          api.note(
            s,
            { ...n, refs: ["cmd"] },
            "cmd /c の環境を復元します（ERRORLEVELは引き継ぎます）",
          );
          return;
        }
        if (n.k === "program-counter") {
          if (n.pc >= nodes.length) return returning(s, n);
          s.tasks.push(program(n.pc + 1), nodes[n.pc]);
          return;
        }
        if (n.k === "restore-loop") {
          if (n.had) s.cmd.loops[n.name] = n.previous;
          else delete s.cmd.loops[n.name];
          return;
        }
        if (n.k === "for-iteration") {
          const num = n.numeric ? n.start + n.index * n.step : undefined;
          if (
            n.numeric
              ? n.step > 0
                ? num > n.end
                : num < n.end
              : n.index >= n.items.length
          )
            return;
          if (n.index >= api.limits.iterations) {
            api.stop(s, n, "ループ回数の上限");
            return;
          }
          const had = Object.hasOwn(s.cmd.loops, n.name),
            previous = s.cmd.loops[n.name];
          s.cmd.loops[n.name] = n.numeric ? String(num) : n.items[n.index];
          s.tasks.push(
            { ...n, index: n.index + 1 },
            { k: "restore-loop", name: n.name, had, previous, line: n.line },
          );
          pushNodes(s, n.body);
          return;
        }
        if (!n.expanded) {
          const expanded = percent(n.raw, s, api, n);
          pushNodes(s, commands(expanded, n.line, true, n.depth ?? 0));
          return;
        }
        let raw = n.raw.trimStart().replace(/^@/, "");
        n = { ...n, refs: commandRefs(raw) };
        if (!raw || raw.startsWith(":") || /^rem(?:\s|$)/i.test(raw)) return;
        if (!n.redirected) {
          let quote = false,
            depth = 0;
          for (let i = 0; i < raw.length; i++) {
            const ch = raw[i];
            if (ch === "^" && !quote) {
              i++;
              continue;
            }
            if (ch === '"') quote = !quote;
            if (!quote) {
              if (ch === "(") depth++;
              if (ch === ")") depth--;
              if (!depth && ch === "|") {
                if (raw[i + 1] === "|")
                  fail("未対応：条件付きコマンド連結 ||", n.line);
                s.tasks.push({
                  k: "pipe-end",
                  start: s.outputs.length,
                  next: raw.slice(i + 1),
                  vars: structuredClone(s.vars),
                  cwd: s.model.cwd,
                  line: n.line,
                });
                pushNodes(s, commands(raw.slice(0, i), n.line, true, n.depth ?? 0));
                api.note(
                  s,
                  { ...n, refs: ["パイプ"] },
                  "標準出力を次のコマンドへ渡します",
                );
                return;
              }
              if (!depth && (ch === ">" || ch === "<")) {
                if (ch === "<") fail("未対応：入力リダイレクト <", n.line);
                if (/\d$/.test(raw.slice(0, i)))
                  fail("未対応：番号つき出力リダイレクト", n.line);
                const append = raw[i + 1] === ">",
                  offset = append ? 2 : 1;
                // バッチ56（SMALL-PS-R13-01）：リダイレクトはコマンド行の
                // 任意位置に置ける。対象は直後の単一トークン（引用符付き
                // なら閉じ引用符まで）だけを切り出し、対象より後ろの
                // テキストはコマンド側へ戻す。従来は「> 以降の残り全体」を
                // ファイル名として扱っていたため、先行位置では
                // 「out2.txt echo hi」というファイルが捏造されて echo が
                // 実行されず、途中位置・後続トークンでは複合リダイレクト
                // と誤判定して停止していた。
                let j = i + offset;
                while (j < raw.length && /\s/.test(raw[j])) j++;
                let targetRaw = "",
                  restAfter = "";
                if (raw[j] === '"') {
                  const close = raw.indexOf('"', j + 1);
                  if (close < 0) targetRaw = raw.slice(j);
                  else {
                    targetRaw = raw.slice(j, close + 1);
                    restAfter = raw.slice(close + 1);
                  }
                } else {
                  let k = j;
                  while (k < raw.length && !/\s/.test(raw[k])) k++;
                  targetRaw = raw.slice(j, k);
                  restAfter = raw.slice(k);
                }
                // 後続テキストに引用符外の < > | があれば、従来どおり
                // 複合リダイレクトとして名指して止める。
                {
                  let q2 = false;
                  for (let t = 0; t < restAfter.length; t++) {
                    const c2 = restAfter[t];
                    if (c2 === "^" && !q2) {
                      t++;
                      continue;
                    }
                    if (c2 === '"') q2 = !q2;
                    if (!q2 && (c2 === "<" || c2 === ">" || c2 === "|"))
                      fail("未対応：複合リダイレクト", n.line);
                  }
                }
                const target = unquote(
                  delayed(targetRaw.trim(), s, n, api),
                );
                if (!target || /[<>|]/.test(target))
                  fail("未対応：複合リダイレクト", n.line);
                // 後続テキストが無い（末尾位置）場合は前側をそのまま使う
                // （echo の末尾空白など、従来どおり保持される文字を壊さ
                // ない）。後続がある場合だけ前側の末尾空白を詰めて空白
                // 1つで連結する。
                const commandText = restAfter.trim()
                  ? raw.slice(0, i).replace(/\s+$/, "") +
                    " " +
                    restAfter.trim()
                  : raw.slice(0, i);
                const path = windowsPath(value(target, s), s.model.cwd, n.line);
                // SH-C1: 予約デバイス名は通常ファイルとして作らない。
                // NUL は破棄、CON／CONOUT$ は画面（標準出力）そのもの、
                // それ以外のデバイスは対象を名指して未対応とする。
                const device = reservedDeviceName(path);
                if (device === "CONIN$")
                  fail(
                    "未対応：予約デバイス名 CONIN$ への出力リダイレクト",
                    n.line,
                  );
                if (device && !["NUL", "CON", "CONOUT$"].includes(device))
                  fail(
                    "未対応：予約デバイス名 " + device + " への出力リダイレクト",
                    n.line,
                  );
                if (device === "CON" || device === "CONOUT$") {
                  api.note(
                    s,
                    { ...n, refs: ["リダイレクト"] },
                    "予約デバイス CON へ出力します（画面表示のまま）",
                  );
                  pushNodes(
                    s,
                    commands(commandText, n.line, true, n.depth ?? 0).map((c) => ({
                      ...c,
                      redirected: true,
                    })),
                  );
                  return;
                }
                if (device !== "NUL")
                  writeFile(s, path, "", n.line, append);
                s.tasks.push({
                  k: "redirect-end",
                  path,
                  device,
                  start: s.outputs.length,
                  line: n.line,
                });
                pushNodes(
                  s,
                  commands(commandText, n.line, true, n.depth ?? 0).map((c) => ({
                    ...c,
                    redirected: true,
                  })),
                );
                return;
              }
            }
          }
        }

        if (/^if(?:\s|$)/i.test(raw)) {
          // M-N4(e): 単独の if は「未対応のコマンド」ではなく引数不足。
          if (!raw.slice(3).trim())
            fail(
              "ifには条件と実行するコマンドが必要です",
              n.line,
              "SyntaxError",
            );
          const c = partsIf(raw.slice(3), n);
          c.a = delayed(c.a, s, n, api);
          if (c.b) c.b = delayed(c.b, s, n, api);
          const yes = block(c.body, n.line, (n.depth ?? 0) + 1);
          let no = [];
          if (yes.rest) {
            if (!/^else\s+/i.test(yes.rest))
              fail("ifブロックの後はelseだけに対応します", n.line);
            const other = block(yes.rest.replace(/^else\s+/i, ""), yes.endLine, (n.depth ?? 0) + 1);
            if (other.rest) fail("elseの後に未対応の文字があります", n.line);
            no = other.nodes;
          }
          const v = compare(c, s, n);
          api.note(s, n, "ifの条件を判定します");
          return api.choose(s, v, n).map((r) => {
            pushNodes(r.s, r.yes ? yes.nodes : no);
            return r.s;
          });
        }
        if (/^for(?:\s|$)/i.test(raw)) {
          // M-N4(e): 単独の for は「未対応のコマンド」ではなく引数不足。
          if (!raw.slice(3).trim())
            fail(
              "forにはループ変数、対象の一覧と実行するコマンドが必要です",
              n.line,
              "SyntaxError",
            );
          const m = raw.match(
            /^for\s+(\/L\s+)?%%([a-z])\s+in\s*\(([^)]*)\)\s+do\s+([\s\S]+)$/i,
          );
          if (!m) fail("未対応または不正なfor形式（基本形と /L のみ）", n.line);
          const body = block(m[4], n.line, (n.depth ?? 0) + 1);
          if (body.rest) fail("forの後に未対応の文字があります", n.line);
          const frame = {
            k: "for-iteration",
            name: m[2],
            body: body.nodes,
            index: 0,
            line: n.line,
            numeric: !!m[1],
          };
          if (frame.numeric) {
            const nums = m[3].split(",").map((x) => Number(x.trim()));
            if (
              nums.length !== 3 ||
              nums.some((x) => !Number.isSafeInteger(x)) ||
              nums[1] === 0
            )
              fail(
                "for /L は整数の開始値,0以外の増分,終了値が必要です",
                n.line,
              );
            [frame.start, frame.step, frame.end] = nums;
          } else {
            frame.items = [];
            for (const item of forItems(m[3], n.line)) {
              if (/[?*]/.test(item)) {
                const entries = listFiles(s, item, n.line);
                frame.items.push(
                  ...entries
                    .filter((e) => e.type === "file")
                    .map((e) => e.path.slice(e.path.lastIndexOf("\\") + 1)),
                );
              } else
                // バッチ62（SMALL-PS-R19-01）：for の項目リストは
                // delayed() を通らないため、遅延展開有効時の ^!
                // エスケープはここでリテラルの ! へ解決する（項目は
                // コマンドテキスト由来のリテラル。ワイルドカードで
                // 列挙した実ファイル名はデータなので対象外）。
                frame.items.push(
                  s.cmd.delayed ? item.replace(/\^!/g, "!") : item,
                );
            }
          }
          api.note(s, n, "forの列挙を開始します");
          s.tasks.push(frame);
          return;
        }
        if (raw.startsWith("(")) {
          // A bare parenthesised block is a container, not a command:
          // do not delayed-expand its whole text now. Each command
          // inside must delayed-expand at its own execution time,
          // exactly like if/for bodies (R22-N6).
          const b = block(raw, n.line, (n.depth ?? 0) + 1);
          if (b.rest) fail("未対応：ブロック後の連結", n.line);
          pushNodes(s, b.nodes);
          return;
        }
        raw = delayed(raw, s, n, api);
        // ECHO特別裁定: echo と展開結果が空白なしで連結した形
        // （echo%CD%／echo!CD!／echo%ERRORLEVEL% 等）は、実 cmd では
        // echo コマンドとして解釈されない。連結後のトークンがパス
        // として不正な文字（\ / : 等）や展開残り（!）を含む場合は
        // 構文エラー「The filename, directory name, or volume label
        // syntax is incorrect.」になり、英数字だけのトークン
        // （echo7 等）はその名前の未知コマンドとして扱われる。
        if (/^echo/i.test(raw) && !/^echo(?:\.|\s|$)/i.test(raw)) {
          // 分類はスロットを解決した実文字列で行う（内部プレース
          // ホルダを学習者向け文言へ漏らさない）。
          const resolved = value(raw, s),
            token = isUnknown(resolved)
              ? raw.match(/^\S+/)[0]
              : String(resolved).match(/^\S+/)[0];
          if (isUnknown(resolved) || /[\\/:*?"<>|!]/.test(token))
            fail(
              "The filename, directory name, or volume label syntax is incorrect.",
              n.line,
              "SyntaxError",
            );
          fail(
            "'" +
              token +
              "' is not recognized as an internal or external command, operable program or batch file.",
            n.line,
            "実行エラー",
          );
        }
        // 高度モード: attach-vdisk のようなハイフン付きコマンド名も
        // 名前として切り出せるようにする（従来は構文エラーに落ちて
        // 名指し停止へ届かなかった）。
        const m = raw.match(/^(echo\.|[\w][\w-]*)(?:\s+([\s\S]*))?$/i);
        // XP-R10-17：不可視文字は生で出すと空に見えるためコードポイントで名指す。
        if (!m) { const inv = [...raw].find((ch) => /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2060\u3000\u00AD\uFEFF\u200B-\u200D]/.test(ch)); fail("未対応：cmdの構文 " + (inv ? raw.replace(inv, charLabel(inv)) : raw), n.line); }
        const name = m[1].toLowerCase(),
          arg = m[2] ?? "";
        if (hasBareSpecial(arg) && name !== "set")
          fail("未対応：パイプライン・リダイレクト", n.line);
        // LANE-A1: 複合名の名指し停止が基礎コマンド名で始まる場合
        // （現行では set shadow copy／set environmental variables の2件）、
        // 基礎側の処理が先に誤帰属のエラーで止めてしまい、項目の停止に
        // 届かない。基礎コマンドに一致する複合名停止だけを先に照合する。
        // どちらの形も基礎 set では正常実行にならない（接頭辞検索／代入
        // エラー）ため、正規の基礎呼び出しを奪うことはない。
        {
          const argWordsPre = arg
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean);
          for (const st of advancedStops) {
            const parts = st.name.toLowerCase().split(/\s+/);
            if (
              parts.length >= 2 &&
              parts[0] === name &&
              parts.slice(1).every((w, i) => argWordsPre[i] === w)
            )
              fail(
                "未対応：" + st.name + "（" + st.reason + "）",
                n.line,
              );
          }
        }
        function output(v, raw = false) {
          s.outputs.push({
            channel: "stdout",
            text: isUnknown(v) ? formatValue(v) : String(v),
            uncertain: isUnknown(v),
            raw,
            line: n.line,
          });
          api.note(
            s,
            n,
            "出力します：" + (isUnknown(v) ? formatValue(v) : String(v)),
          );
        }
        switch (name) {
          case "echo.":
            output("");
            break;
          case "echo":
            if (/^(on|off)$/i.test(arg)) {
              s.cmd.echo = arg.toLowerCase() === "on";
              api.note(
                s,
                n,
                "コマンド表示を " + arg.toLowerCase() + " にします",
              );
            } else if (!arg) {
              // SH-C2: 引数なし echo は現在の設定を標準出力へ表示する
              // （Microsoft Learn「echo」）。trace だけに残さない。
              api.note(
                s,
                n,
                "ECHO設定を確認します：" + (s.cmd.echo ? "on" : "off"),
              );
              output("ECHO は " + (s.cmd.echo ? "ON" : "OFF") + " です。");
            } else output(value(arg, s));
            break;
          case "set": {
            if (/^\/a\s+/i.test(arg)) {
              const result = arithmetic(
                arg.replace(/^\/a\s+/i, ""),
                s.vars,
                n.line,
              );
              s.cmd.errorlevel = 0;
              api.note(
                s,
                { ...n, refs: ["set", "set /a"] },
                "32ビット整数の式を評価します：" + result,
              );
              break;
            }
            const input = /^\/p\s+/i.test(arg),
              // R7-209 追随: /p 形ではリダイレクト分離で付いた末尾の
              // 空白が引用符の外側に残り、unquote が効かず変数名に
              // 引用符が混入していた。/p の引数全体は末尾空白を
              // 取り除いてから解釈する。
              // FIX53-CMD-02: 引用形 set "VAR=VAL" では閉じ引用符の
              // 後ろの空白（& 前の空白を含む）は変数名にも値にも
              // 含まれない（Learn の set 構文）。引用形のときだけ
              // 前後の空白を取り除く（無引用形の値末尾空白は実物
              // どおり値の一部として保持する）。
              text = unquote(
                input
                  ? arg.replace(/^\/p\s+/i, "").trim()
                  : /^\s*"/.test(arg)
                    ? arg.trim()
                    : arg,
              ),
              at = text.indexOf("=");
            if (!arg) {
              s.cmd.errorlevel = 0;
              api.note(s, n, "環境変数は下の終了状態で確認できます");
              break;
            }
            if (at <= 0) fail("未対応：setの接頭辞検索／不正な代入", n.line);
            const key = text.slice(0, at);
            if (input) {
              const candidates = inputValue(s, key, api, n, key + " の入力");
              if (!candidates.length)
                fail("入力候補は1つ以上必要です", n.line, "モデルエラー");
              if (candidates.length > api.limits.paths)
                api.stop(s, n, "入力候補のパス数上限");
              // R7-209: set /p のプロンプトは標準出力へ書かれる
              // （リダイレクト先のファイルにも入る）。改行は付かない。
              const promptText = value(text.slice(at + 1), s);
              return candidates.slice(0, api.limits.paths).map((v) => {
                const st = structuredClone(s);
                if (v !== "") ciSet(st.vars, key, isUnknown(v) ? v : String(v));
                if (typeof promptText === "string" && promptText !== "")
                  st.outputs.push({
                    channel: "stdout",
                    text: promptText,
                    uncertain: false,
                    raw: true,
                    line: n.line,
                  });
                // R7-198: set /p は、空入力なら ERRORLEVEL 1、
                // 入力があれば 0 になる（実 cmd）。
                if (!isUnknown(v)) st.cmd.errorlevel = v === "" ? 1 : 0;
                api.note(
                  st,
                  n,
                  key + " への入力をモデル化します：" + formatValue(v),
                );
                return st;
              });
            }
            const v = value(text.slice(at + 1), s);
            ciSet(s.vars, key, v === "" ? undefined : v);
            // NX-N28: set X= は空文字列の設定ではなく変数の削除（未定義化）。
            // R7-198: 成功した set は ERRORLEVEL を 0 にする（実 cmd）。
            s.cmd.errorlevel = 0;
            api.note(
              s,
              n,
              v === ""
                ? key + " を未定義にします（削除します）"
                : key + " を設定します：" + formatValue(v),
            );
            break;
          }
          case "setlocal":
            if (
              !/^(EnableDelayedExpansion|DisableDelayedExpansion)?$/i.test(arg)
            )
              fail("未対応：このsetlocalオプション", n.line);
            s.cmd.locals.push({
              vars: structuredClone(s.vars),
              delayed: s.cmd.delayed,
            });
            if (arg) s.cmd.delayed = /^Enable/i.test(arg);
            s.cmd.errorlevel = arg ? 0 : 1;
            api.note(s, n, "環境変数と遅延展開設定を局所化します");
            break;
          case "endlocal": {
            const prev = s.cmd.locals.pop();
            // R7-199: 対のない endlocal は実 cmd ではエラーにならず、
            // ERRORLEVEL も不変のまま継続する。
            if (!prev) {
              api.note(
                s,
                n,
                "対応するsetlocalがないため、そのまま継続します",
              );
              break;
            }
            s.vars = prev.vars;
            s.cmd.delayed = prev.delayed;
            api.note(s, n, "局所環境を戻します");
            break;
          }
          case "goto": {
            // LANE-A1: 移動先が未確定値を含む場合、内部プレースホルダ
            // （__CMD_VALUE_n__）をラベル名として表示・照合せず、未確認で
            // 止める（cd／md の未確定引数と同じ扱い）。
            const resolvedArg = value(arg, s);
            if (isUnknown(resolvedArg))
              fail("未確認：移動先のラベル", n.line, "未確認");
            const label = resolvedArg.replace(/^:/, "").toLowerCase();
            // M-N4(d): ラベル自体がない場合は「見つからない」ではなく不足。
            if (!resolvedArg.trim() || !label)
              fail("gotoにはラベルが必要です", n.line, "SyntaxError");
            api.note(s, n, "ラベル " + resolvedArg + " へ移動します");
            if (label === "eof") {
              returning(s, n);
              break;
            }
            if (!Object.hasOwn(labels, label))
              fail("ラベルが見つかりません：" + resolvedArg, n.line, "実行エラー");
            s.tasks = [program(labels[label])];
            break;
          }
          case "call": {
            const args = words(arg, n.line),
              label = args.shift();
            // M-N4 同根: ラベル自体がない場合は不足を伝える。
            if (!label)
              fail("callには呼び出し先ラベルが必要です", n.line, "SyntaxError");
            if (!label.startsWith(":"))
              fail(
                "未対応：外部バッチのcall（同一ファイルの :label のみ）",
                n.line,
              );
            // LANE-A1: goto と同根。呼び出し先が未確定値を含む場合は
            // 内部プレースホルダをラベル名として表示・照合しない。
            const resolvedLabel = value(label, s);
            if (isUnknown(resolvedLabel))
              fail("未確認：呼び出し先のラベル", n.line, "未確認");
            const key = resolvedLabel.slice(1).toLowerCase();
            if (!Object.hasOwn(labels, key))
              fail("call先ラベルがありません：" + resolvedLabel, n.line, "実行エラー");
            if (s.cmd.calls.length >= api.limits.depth) {
              api.stop(s, n, "callの深さ上限");
              break;
            }
            s.cmd.calls.push({
              tasks: s.tasks,
              args: s.cmd.args,
              localDepth: s.cmd.locals.length,
            });
            s.tasks = [program(labels[key])];
            s.cmd.args = args;
            api.note(s, n, "サブルーチン " + resolvedLabel + " を呼び出します");
            break;
          }
          case "exit": {
            const mm = arg.match(/^(\/b)?\s*(-?\d+)?$/i);
            if (!mm) fail("未対応：exitの引数", n.line);
            if (mm[2] !== undefined) s.cmd.errorlevel = Number(mm[2]);
            api.note(s, n, "バッチの処理を終了／復帰します");
            if (mm[1]) returning(s, n);
            else {
              s.tasks = [];
              s.halt = true;
            }
            break;
          }
          case "pause":
            output("続行するには何かキーを押してください . . .");
            api.note(s, n, "入力があったものとしてモデル上で続行します");
            break;
          case "cd":
          case "chdir": {
            // cmd tokenises arguments: surrounding whitespace is a
            // delimiter, never part of the folder name (R22-N3).
            const cdArg = arg.trim();
            if (!cdArg) {
              output(s.model.cwd);
              break;
            }
            const target = windowsPath(
                value(cdArg.replace(/^\/d\s+/i, "").trim(), s),
                s.model.cwd,
                n.line,
              ),
              entry = fsEntry(s, target, n.line);
            if (isUnknown(entry))
              fail("未確認：現在フォルダの移動先", n.line, "未確認");
            if (!entry || entry.type !== "directory") {
              s.cmd.errorlevel = 1;
              fail("モデルに移動先フォルダがありません", n.line, "実行エラー");
            }
            if (
              target.slice(0, 2) !== s.model.cwd.slice(0, 2) &&
              !/^\/d\s/i.test(cdArg)
            )
              fail("未対応：/dを伴わないドライブをまたぐcd", n.line);
            s.model.cwd = target;
            s.cmd.errorlevel = 0;
            api.note(s, n, "現在フォルダを " + target + " にします");
            break;
          }
          case "dir": {
            const dirTokens = words(arg, n.line),
              dirFlags = dirTokens.filter((t) => /^\//.test(t)),
              dirPatterns = dirTokens.filter((t) => !/^\//.test(t));
            if (!dirFlags.some((f) => /^\/b$/i.test(f)))
              fail(
                "未対応：dirは日時・実物のサイズを捏造しない /b 形式のみ",
                n.line,
              );
            const badFlag = dirFlags.find((f) => !/^\/(b|s)$/i.test(f));
            if (badFlag) fail("未対応：dirのオプション " + badFlag, n.line);
            if (dirPatterns.length > 1)
              fail("未対応：dirの複数パターン", n.line);
            const patternValue = value(dirPatterns[0] ?? "*", s);
            if (isUnknown(patternValue))
              fail("未確認：dirのパターン", n.line, "未確認");
            const pattern = patternValue,
              recursive = dirFlags.some((f) => /^\/s$/i.test(f));
            if (recursive) {
              // dir /b /s: recursive bare listing with full paths
              // (R22-N4). The virtual tree is small, so list every
              // matching entry below the base folder in model order.
              const found = fsEntry(s, pattern, n.line);
              let base = s.model.cwd,
                mask = pattern;
              if (found?.type === "directory") {
                base = windowsPath(pattern, s.model.cwd, n.line);
                mask = "*";
              } else if (found?.type === "file") {
                const full = windowsPath(pattern, s.model.cwd, n.line);
                base = full.slice(0, full.lastIndexOf("\\"));
                mask = full.slice(full.lastIndexOf("\\") + 1);
              } else if (pattern.includes("\\")) {
                const slash = pattern.lastIndexOf("\\");
                base = windowsPath(
                  pattern.slice(0, slash) || "\\",
                  s.model.cwd,
                  n.line,
                );
                mask = pattern.slice(slash + 1);
              }
              const maskRegex = new RegExp(
                "^" +
                  (mask === "*.*" ? "*" : mask)
                    .split("")
                    .map((c) =>
                      c === "*"
                        ? ".*"
                        : c === "?"
                          ? "."
                          : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
                    )
                    .join("") +
                  "$",
                "i",
              );
              const prefix = (
                base.endsWith("\\") ? base : base + "\\"
              ).toLowerCase();
              const entries = s.model.files.filter(
                (e) =>
                  e.path.toLowerCase().startsWith(prefix) &&
                  maskRegex.test(e.path.slice(e.path.lastIndexOf("\\") + 1)),
              );
              // SH-C3: 不一致・不存在でも実 cmd どおり表示する。
              if (entries.length)
                for (const e of entries) output(e.path);
              else output("ファイルが見つかりません");
              s.cmd.errorlevel = entries.length ? 0 : 1;
              api.note(
                s,
                n,
                "フォルダ以下を再帰的に列挙します：" + entries.length + "件",
              );
              break;
            }
            const target = fsEntry(s, pattern, n.line);
            const entries = listFiles(
              s,
              target?.type === "directory"
                ? windowsPath(pattern, s.model.cwd, n.line) + "\\*"
                : pattern,
              n.line,
            );
            if (isUnknown(entries))
              fail("未確認：dirのパターン", n.line, "未確認");
            // SH-C3: 不一致・不存在でも実 cmd どおり表示する
            // （ERRORLEVEL 1 で継続する点は従来どおり）。
            if (entries.length)
              for (const e of entries)
                output(e.path.slice(e.path.lastIndexOf("\\") + 1));
            else output("ファイルが見つかりません");
            s.cmd.errorlevel = entries.length ? 0 : 1;
            break;
          }
          case "type": {
            // M-N4(c): 引数なしは「ファイルがない」ではなく不足を伝える。
            if (!arg.trim())
              fail("typeにはファイル名が必要です", n.line, "SyntaxError");
            // Trailing whitespace is an argument delimiter, not part
            // of the file name (R22-N3, incl. the space before a pipe).
            const typeValue = value(arg.trim(), s);
            // 読み取り経路のデバイス規律（R24 §3.3 再裁定）：予約デバイス名は
            // 通常ファイルとして探さない。NUL は読むと即 EOF の空デバイス
            // なので、何も表示せず成功する（実 cmd の type nul／type nul >
            // file の古典形。Microsoft Learn「Naming Files, Paths, and
            // Namespaces」の予約名規則で、拡張子付き・フォルダ内でも
            // デバイスとして扱われる）。CON 等の入力デバイスはコンソール
            // 入力等でモデル化できないため、デバイス名を名指して停止する。
            if (!isUnknown(typeValue)) {
              const device = reservedDeviceName(
                windowsPath(typeValue, s.model.cwd, n.line),
              );
              if (device === "NUL") {
                s.cmd.errorlevel = 0;
                api.note(
                  s,
                  n,
                  "予約デバイス NUL を読みます（内容は空です）",
                );
                break;
              }
              if (device)
                fail(
                  "未対応：予約デバイス名 " +
                    device +
                    " からの読み取り（デバイス入力はモデル化できません）",
                  n.line,
                );
            }
            const e = fsEntry(s, typeValue, n.line);
            if (isUnknown(e))
              fail(
                "未確認：typeのファイルが確定していません",
                n.line,
                "未確認",
              );
            if (!e || e.type !== "file")
              fail("モデルにファイルがありません", n.line, "実行エラー");
            if (e.content === undefined)
              fail(
                "未確認：typeのファイル内容がモデルにありません",
                n.line,
                "未確認",
              );
            output(e.content, true);
            // R7-198: 成功した type は ERRORLEVEL を 0 にする（実 cmd）。
            s.cmd.errorlevel = 0;
            break;
          }
          case "md":
          case "mkdir": {
            // M-N4(f): 引数なしを無言で成功させない（del／rd と揃える）。
            const mdPaths = words(arg, n.line);
            if (!mdPaths.length)
              fail(name + "にはフォルダ名が必要です", n.line, "SyntaxError");
            for (const path of mdPaths) {
              const resolved = value(path, s);
              // SH-C1 追随：予約デバイス名はフォルダ名として作らない。
              // 中間フォルダも作成対象なので、解決済みパスの全要素を見る
              // （md nul\sub で nul フォルダが捏造される経路を含む）。
              if (!isUnknown(resolved)) {
                const full = windowsPath(resolved, s.model.cwd, n.line);
                for (const part of full.split("\\").slice(1)) {
                  const device = reservedDeviceName(part);
                  if (device)
                    fail(
                      "未対応：予約デバイス名 " +
                        device +
                        " のフォルダ作成（デバイス名はフォルダ名として使えません）",
                      n.line,
                    );
                }
              }
              makeDirectory(s, resolved, n.line);
            }
            s.cmd.errorlevel = 0;
            api.note(s, n, "モデルにフォルダを作成します");
            break;
          }
          case "rd":
          case "rmdir": {
            const args = words(arg, n.line),
              recursive = args.some((x) => /^\/s$/i.test(x));
            if (recursive && !args.some((x) => /^\/q$/i.test(x)))
              fail(
                "未確認：rd /sの確認には /q を明示してください",
                n.line,
                "未確認",
              );
            const paths = args.filter((x) => !/^\/[sq]$/i.test(x));
            if (paths.length !== 1)
              fail("rdには1つのフォルダを指定してください", n.line);
            const e = fsEntry(s, value(paths[0], s), n.line);
            if (!e || e.type !== "directory")
              fail("モデルにフォルダがありません", n.line, "実行エラー");
            // FIX53-CMD-01: 削除にも展開後の実文字列を渡す（未展開の
            // スロット __CMD_VALUE_n__ を渡していた）。
            removeEntry(s, value(paths[0], s), n.line, recursive);
            // R7-198: rd は成功しても ERRORLEVEL を変更しない（実 cmd。
            // Codex 実機測定：初期値 7 のまま残る）。
            api.note(s, n, "モデルからフォルダを削除します");
            break;
          }
          case "del":
          case "erase": {
            const args = words(arg, n.line),
              quiet = args.some((x) => /^\/q$/i.test(x)),
              // FIX53-CMD-04: /f（読み取り専用ファイルの強制削除）を
              // 受理する。従来は /f がパターンとして扱われていた。
              force = args.some((x) => /^\/f$/i.test(x)),
              patterns = args.filter((x) => !/^\/[qf]$/i.test(x));
            if (!patterns.length) fail("delにファイル名が必要です", n.line);
            for (const pattern of patterns) {
              if (/^(?:\*|\*\.\*)$/.test(unquote(pattern)) && !quiet)
                fail(
                  "未確認：全件削除の確認には /q を明示してください",
                  n.line,
                  "未確認",
                );
              const resolved = value(pattern, s);
              if (isUnknown(resolved))
                fail(
                  "未確認：delの削除対象が確定していません",
                  n.line,
                  "未確認",
                );
              const matches = listFiles(s, resolved, n.line);
              if (isUnknown(matches))
                fail(
                  "未確認：delの削除対象が確定していません",
                  n.line,
                  "未確認",
                );
              const files = matches.filter((e) => e.type === "file");
              // Like cd/type/find, a model-level failure stops instead
              // of silently succeeding; the runtime then shows the
              // failure exit code as unconfirmed (R22-N9). The real
              // ERRORLEVEL value for a missing del target is not
              // established from a primary source, so none is invented.
              if (!files.length)
                fail(
                  "モデルに削除対象のファイルがありません：" +
                    unquote(resolved),
                  n.line,
                  "実行エラー",
                );
              // FIX53-CMD-04: 読み取り専用ファイルは /f なしでは
              // 削除できない（Learn の del /f、attrib +r と一貫）。
              for (const e of files)
                if (
                  Array.isArray(e.attributes) &&
                  e.attributes.includes("R") &&
                  !force
                )
                  fail(
                    "読み取り専用ファイルは /f なしでは削除できません：" + e.path,
                    n.line,
                    "実行エラー",
                  );
              for (const e of files) removeEntry(s, e.path, n.line);
            }
            s.cmd.errorlevel = 0;
            api.note(s, n, "モデルから一致するファイルを削除します");
            break;
          }
          case "ren":
          case "rename": {
            const args = words(arg, n.line);
            // M-N4(b): 引数不足は「未対応の形式」ではなく不足を伝える。
            if (args.length < 2)
              fail(
                name + "には元のパスと新しい名前が必要です",
                n.line,
                "SyntaxError",
              );
            // FIX53-CMD-01: 新しい名前にもスロット解決（value）を
            // 通す（未展開の __CMD_VALUE_n__ が実ファイル名になって
            // いた）。
            const newName = value(unquote(args[1]), s);
            if (isUnknown(newName))
              fail("未確認：renの新しい名前が確定していません", n.line, "未確認");
            if (args.length !== 2 || /[\\/:*?]/.test(String(newName)))
              fail("未対応：renは単一パスと新しい名前のみ", n.line);
            const from = windowsPath(value(args[0], s), s.model.cwd, n.line),
              to = from.slice(0, from.lastIndexOf("\\") + 1) + newName;
            // SH-C1 追随：ren の新名は「内容の書き込み先」ではなく
            // 「付ける名前」なので、デバイス名は NUL／CON を含め全て
            // 名前を挙げて停止する（デバイス名のファイルを作らない）。
            const renSrcDevice = reservedDeviceName(from),
              renDstDevice = reservedDeviceName(to);
            if (renSrcDevice)
              fail(
                "未対応：予約デバイス名 " +
                  renSrcDevice +
                  " の名前変更（デバイスは名前変更できません）",
                n.line,
              );
            if (renDstDevice)
              fail(
                "未対応：予約デバイス名 " +
                  renDstDevice +
                  " への名前変更（デバイス名はファイル名として使えません）",
                n.line,
              );
            copyEntry(s, from, to, n.line, true, false);
            s.cmd.errorlevel = 0;
            api.note(s, n, "モデル内の名前を変更します：" + to);
            break;
          }
          case "copy":
          case "move": {
            const args = words(arg, n.line),
              overwrite = args.some((x) => /^\/y$/i.test(x)),
              paths = args.filter((x) => !/^\/y$/i.test(x));
            // M-N4(b): 引数不足は「未対応の形式」ではなく不足を伝える。
            if (paths.length < 2)
              fail(
                name +
                  "には" +
                  (name === "move" ? "移動元と移動先" : "コピー元とコピー先") +
                  "が必要です",
                n.line,
                "SyntaxError",
              );
            if (paths.length !== 2 || paths.some((x) => /[?*+]/.test(x)))
              fail("未対応：copy/moveは単一のコピー元・コピー先のみ", n.line);
            const fromValue = value(paths[0], s),
              toValue = value(paths[1], s);
            // SH-C1 追随：コピー／移動先が予約デバイス名の場合は
            // リダイレクトと同じ方針（NUL は破棄してファイルを作らない、
            // CON／CONOUT$ は画面出力、その他は名前を挙げて未対応停止）。
            // 読み取り側（コピー元）の規律は type 等の読み取り経路と統一
            // する（R24 §3.3 再裁定）：NUL は空として読めるため、copy では
            // 空のコピー（0バイトのファイル作成。実 cmd の copy nul の
            // 古典形）として扱う。CON 等はデバイス入力をモデル化できない
            // ため名前を挙げて停止する。move は実ファイルの移動であり
            // デバイス自体は移動できないため、NUL でも名前を挙げて停止する。
            let deviceHandled = null;
            if (!isUnknown(fromValue)) {
              const srcDevice = reservedDeviceName(
                windowsPath(fromValue, s.model.cwd, n.line),
              );
              if (srcDevice === "NUL" && name === "copy") {
                if (isUnknown(toValue))
                  fail("未確認：コピー先が確定していません", n.line, "未確認");
                const destPath = windowsPath(toValue, s.model.cwd, n.line),
                  destEntry = fsEntry(s, destPath, n.line),
                  // 既存フォルダ宛はフォルダ内へ元名で入る形になるが、その
                  // 最終パス（…\nul）自体もデバイス名なので破棄になる。
                  finalPath =
                    destEntry?.type === "directory"
                      ? destPath.replace(/\\$/, "") +
                        "\\" +
                        windowsPath(fromValue, s.model.cwd, n.line)
                          .split("\\")
                          .at(-1)
                      : destPath,
                  destDevice = reservedDeviceName(finalPath);
                if (destDevice === "NUL")
                  deviceHandled = { device: "NUL", path: destPath };
                else if (destDevice === "CON" || destDevice === "CONOUT$")
                  deviceHandled = { device: destDevice, path: destPath };
                else if (destDevice)
                  fail(
                    "未対応：予約デバイス名 " + destDevice + " へのコピー",
                    n.line,
                  );
                else {
                  if (destEntry && !overwrite)
                    fail(
                      "未確認：既存ファイルへの上書きには明示した強制オプションが必要です",
                      n.line,
                      "未確認",
                    );
                  writeFile(s, destPath, "", n.line);
                  deviceHandled = {
                    device: "NUL",
                    path: destPath,
                    note:
                      "予約デバイス NUL を空として読み取り、空のファイルを作成します：" +
                      destPath,
                  };
                }
              } else if (srcDevice)
                fail(
                  "未対応：予約デバイス名 " +
                    srcDevice +
                    " からの" +
                    (name === "move" ? "移動" : "コピー") +
                    "（デバイスからの読み取り）",
                  n.line,
                );
            }
            if (
              !deviceHandled &&
              !isUnknown(fromValue) &&
              !isUnknown(toValue)
            ) {
              const destPath = windowsPath(toValue, s.model.cwd, n.line),
                destEntry = fsEntry(s, destPath, n.line);
              // 既存フォルダ宛はフォルダ内へ元名で入る通常経路であり、
              // デバイス判定は最終的な書き込み先に対してだけ行う。
              if (destEntry?.type !== "directory") {
                const device = reservedDeviceName(destPath);
                if (device) {
                  const source = fsEntry(s, fromValue, n.line);
                  if (isUnknown(source))
                    fail(
                      "未確認：コピー／移動の対象",
                      n.line,
                      "未確認",
                    );
                  if (!source)
                    fail(
                      "モデルにコピー／移動元がありません",
                      n.line,
                      "実行エラー",
                    );
                  if (source.type === "directory")
                    fail(
                      "未対応：予約デバイス名 " +
                        device +
                        " へのフォルダの" +
                        (name === "move" ? "移動" : "コピー"),
                      n.line,
                    );
                  if (device === "NUL") {
                    if (name === "move")
                      removeEntry(s, source.path, n.line);
                    deviceHandled = { device, path: destPath };
                  } else if (device === "CON" || device === "CONOUT$") {
                    if (
                      source.content === undefined ||
                      isUnknown(source.content)
                    )
                      fail(
                        "未確認：コピー／移動元ファイルの内容がモデルにありません",
                        n.line,
                        "未確認",
                      );
                    output(source.content, true);
                    if (name === "move")
                      removeEntry(s, source.path, n.line);
                    deviceHandled = { device, path: destPath };
                  } else
                    fail(
                      "未対応：予約デバイス名 " +
                        device +
                        " への" +
                        (name === "move" ? "移動" : "コピー"),
                      n.line,
                    );
                }
              }
            }
            if (deviceHandled) {
              s.cmd.errorlevel = 0;
              // R7-209: NUL 宛てでも成功件数メッセージは標準出力へ出る。
              if (deviceHandled.device === "NUL")
                output(
                  name === "move"
                    ? "        1 file(s) moved."
                    : "        1 file(s) copied.",
                );
              api.note(
                s,
                n,
                deviceHandled.note ||
                  (deviceHandled.device === "NUL"
                    ? "予約デバイス NUL へ" +
                      (name === "move" ? "移動" : "コピー") +
                      "します（出力は破棄され、ファイルは作られません）"
                    : "予約デバイス CON へ出力します（画面表示）：" +
                      deviceHandled.path),
              );
              break;
            }
            const to = copyEntry(
              s,
              fromValue,
              toValue,
              n.line,
              name === "move",
              overwrite,
            );
            s.cmd.errorlevel = 0;
            // R7-209: copy／move の成功メッセージは標準出力へ出る
            // （パイプ先にも渡る。実 cmd の英語環境の文面）。
            output(
              name === "move"
                ? "        1 file(s) moved."
                : "        1 file(s) copied.",
            );
            api.note(
              s,
              n,
              "モデル内で" +
                (name === "move" ? "移動" : "コピー") +
                "します：" +
                to,
            );
            break;
          }
          case "cls":
            s.outputs = [];
            api.note(s, n, "モデルの出力をクリアします");
            break;
          case "find": {
            const args = words(arg, n.line);
            // Options are the unquoted /… tokens. Only /i is supported;
            // name any other option instead of blaming the quoting of
            // the search string (R22-N10).
            const badOption = args.find(
              (x) => /^\//.test(x) && !/^\/i$/i.test(x),
            );
            if (badOption)
              fail("未対応：findのオプション " + badOption, n.line);
            const insensitive = args.some((x) => /^\/i$/i.test(x)),
              pos = args.filter((x) => !/^\//.test(x));
            // M-N4(a): 引数ゼロは引用符の問題ではなく検索文字列自体の不足。
            if (!pos.length)
              fail("findには検索文字列が必要です", n.line, "SyntaxError");
            if (!pos[0].startsWith('"'))
              fail(
                "findの検索文字列は二重引用符で囲んでください",
                n.line,
                "SyntaxError",
              );
            const queryValue = value(unquote(pos.shift()), s);
            if (isUnknown(queryValue))
              fail(
                "未確認：findの検索文字列が確定していません",
                n.line,
                "未確認",
              );
            const query = queryValue;
            let text = s.cmd.stdin;
            if (pos.length) {
              if (pos.length !== 1) fail("未対応：findの複数ファイル", n.line);
              // 読み取り経路のデバイス規律（type／copy と統一）：NUL は
              // 空の入力として読み（一致なし・ERRORLEVEL 1 で継続）、
              // CON 等はデバイス名を名指して停止する。
              const findValue = value(pos[0], s);
              if (!isUnknown(findValue)) {
                const device = reservedDeviceName(
                  windowsPath(findValue, s.model.cwd, n.line),
                );
                if (device === "NUL") text = "";
                else if (device)
                  fail(
                    "未対応：予約デバイス名 " +
                      device +
                      " からの読み取り（デバイス入力はモデル化できません）",
                    n.line,
                  );
                // FIX53-CMD-01: 参照にも展開後の実文字列を使う。
                else text = fsEntry(s, findValue, n.line)?.content;
              } else text = fsEntry(s, pos[0], n.line)?.content;
            }
            if (typeof text !== "string")
              fail(
                "未確認：findの入力内容がモデルにありません",
                n.line,
                "未確認",
              );
            const lines = text
              .replace(/\r\n/g, "\n")
              .replace(/\n$/, "")
              .split("\n")
              .filter((l) =>
                (insensitive ? l.toLowerCase() : l).includes(
                  insensitive ? query.toLowerCase() : query,
                ),
              );
            for (const l of lines) output(l);
            s.cmd.errorlevel = lines.length ? 0 : 1;
            api.note(s, n, "文字列を含む行を選びます");
            break;
          }
          default: {
            // 高度モード ブロックB1（CMD-ENG）: (1) 高度ハンドラ、
            // (2) 高度停止一覧（複合名→単独名、長い名前優先）、
            // (3) 従来文言 の順に解決する。
            const advCtx = {
              name,
              arg,
              raw,
              n,
              s,
              api,
              output,
              value: (t) => value(t, s),
              words: (t, ln) => words(t, ln ?? n.line),
              windowsPath,
              listFiles: (pattern, ln) => listFiles(s, pattern, ln ?? n.line),
              fsEntry: (p, ln) => fsEntry(s, p, ln ?? n.line),
              writeFile: (p, content, append = false) =>
                writeFile(s, p, content, n.line, append),
              makeDirectory: (p) => makeDirectory(s, p, n.line),
              removeEntry: (p, recurse = false) =>
                removeEntry(s, p, n.line, recurse),
              copyEntry: (from, to, move = false, overwrite = false) =>
                copyEntry(s, from, to, n.line, move, overwrite),
              unquote,
              ciGet: (k) => ciGet(s.vars, k),
              ciSet: (k, v) => ciSet(s.vars, k, v),
              fail,
              isUnknown,
              formatValue,
              freshUnknown: (src) =>
                api.freshUnknown ? api.freshUnknown(src, s) : unknown(src),
              inputValue: (key, label) => inputValue(s, key, api, n, label),
              snapshotEnv: () => ({
                vars: structuredClone(s.vars),
                cwd: s.model.cwd,
                delayed: s.cmd.delayed,
                echo: s.cmd.echo,
                localsLength: s.cmd.locals.length,
                // B1A-04: プロセス内状態も保存する。args は子での
                // shift（破壊的変更）が漏れないよう複製する。
                dirStack: s.cmd.dirStack ? [...s.cmd.dirStack] : s.cmd.dirStack,
                verifyState: s.cmd.verifyState,
                doskeyMacros: s.cmd.doskeyMacros
                  ? { ...s.cmd.doskeyMacros }
                  : s.cmd.doskeyMacros,
                args: [...s.cmd.args],
                // B1B-02: s.cmd のプロセス内状態の全数洗い出し。
                // 復元対象: vars（環境変数）・cwd・delayed・echo・
                // dirStack・verifyState・doskeyMacros・args に加え、
                // colorValue・promptText・windowTitle（いずれも子
                // プロセスの表示状態で、親へ漏らさない）。
                // 復元対象外: errorlevel（引き継ぎが仕様）、calls／
                // locals（呼び出し・setlocal の機構で localsLength と
                // ダミーフレームにより処理）、loops／slots／stdin
                // （for反復・未確定値スロット・パイプ入力の実行機構
                // でありプロセス状態ではない）。ファイルシステム
                // （model.files）は実物でも子の変更が残るため対象外。
                colorValue: s.cmd.colorValue,
                promptText: s.cmd.promptText,
                windowTitle: s.cmd.windowTitle,
              }),
              enqueueCmdC: (sub, snapshot) => {
                // exit /b や goto :eof がサブコマンド内で使われても
                // 親バッチへ漏れないよう、call と同じ枠組みの
                // ダミーフレームを積み、復帰先を復元ノードにする。
                const restoreNode = {
                  k: "adv-cmd-restore",
                  snapshot,
                  line: n.line,
                };
                const frame = {
                  tasks: [...s.tasks, restoreNode],
                  // B1A-04: 参照のまま渡すと子での shift がこの配列を
                  // 破壊的に変え、復帰時に親の引数までずれる。複製する。
                  args: [...s.cmd.args],
                  localDepth: s.cmd.locals.length,
                };
                restoreNode.frame = frame;
                s.cmd.calls.push(frame);
                s.tasks.push(restoreNode);
                pushNodes(s, commands(sub, n.line, true));
              },
              getStdin: () => s.cmd.stdin,
            };
            const firstToken = raw.trim().split(/\s+/)[0].toLowerCase();
            const handler =
              advancedCommandHandlers[name] ||
              advancedCommandHandlers[firstToken];
            if (handler) return handler(advCtx);
            const argWords = arg
              .trim()
              .toLowerCase()
              .split(/\s+/)
              .filter(Boolean);
            // LANE-A1: 実コマンド名がハイフン／アンダースコア形の場合
            // （manage-bde／powershell_ise）と、複合名の第2語が拡張子・
            // 引数つきで打たれる場合（rundll32 printui.dll,PrintUIEntry）
            // も、空白形の複合名停止へ届くよう、正規化した語列でも照合
            // する。従来はどちらも「未対応のcmdコマンド」という理由の
            // ない未知コマンド扱いに落ちていた。
            const normWords = raw
              .trim()
              .toLowerCase()
              .split(/[\s\-_]+/)
              .filter(Boolean)
              .map((w) => w.split(/[.,]/)[0]);
            let bestStop = null;
            // B1A-19: 別名停止（import／route）も本体の停止一覧と
            // 同じ照合で届くようにする（本体の件数は変えない）。
            for (const st of [...advancedStops, ...advancedAliasStops]) {
              const parts = st.name.toLowerCase().split(/\s+/);
              const matches =
                parts.length === 1
                  ? parts[0] === name || parts[0] === firstToken
                  : ((parts[0] === name || parts[0] === firstToken) &&
                      parts
                        .slice(1)
                        .every((w, i) => argWords[i] === w)) ||
                    parts.every((w, i) => normWords[i] === w);
              if (
                matches &&
                (!bestStop ||
                  parts.length > bestStop.name.split(/\s+/).length)
              )
                bestStop = st;
            }
            if (bestStop) {
              if (bestStop.status === "unverified")
                fail(
                  "未検証：" +
                    bestStop.name +
                    " は意味論を一次情報で確定できていないため、このモデルでは扱いません",
                  n.line,
                  "未確認",
                );
              fail(
                "未対応：" + bestStop.name + "（" + bestStop.reason + "）",
                n.line,
              );
            }
            fail("未対応のcmdコマンド：" + name, n.line);
          }
        }
    };
    // P-N3 受け皿：shellRuntime 内の受け皿は例外の message をそのまま
    // パスエラー／手順テキストへ載せるため、ディスパッチ境界でホスト例外を
    // 学習者向け文言へ変換してから投げ直す（PracticeError はそのまま通る）。
    const dispatch = (n, s, api) => {
      try {
        return dispatchCommand(n, s, api);
      } catch (e) {
        throw toLearnerError(e);
      }
    };
    // R31-N13: モデル自体の形状は、実行基盤が model.variables へ触れる
    // 前に名指す（initFiles 側の検証だけでは null 等に到達しない）。
    assertModelShape(model);
    return shellRuntime(
      [program(0)],
      model,
      (s, api) => {
        initFiles(s);
        for (const [k, v] of Object.entries(s.vars)) {
          if (v !== null && typeof v === "object" && !isUnknown(v))
            fail(
              "モデル環境変数は文字列・数値・真偽値または未確定値で指定してください：" +
                k,
              1,
              "モデルエラー",
            );
          ciSet(s.vars, k, isUnknown(v) ? v : String(v ?? ""));
        }
        s.cmd = {
          errorlevel: s.model.errorlevel ?? 0,
          echo: false,
          delayed: false,
          args: s.model.args || [],
          calls: [],
          locals: [],
          loops: {},
          slots: {},
          // バッチ60（SMALL-PS-R17-01）／FIX61-CMD（XPLAT-R18-01）：
          // この実行のスロットキー識別子（ソース指紋由来の決定的値）
          slotRun: cmdSlotRunFor(source),
        };
      },
      dispatch,
      (s) => [
        {
          title: "環境変数",
          entries: Object.entries(s.vars).map(([k, v]) => [k, formatValue(v)]),
        },
        {
          title: "バッチの終了状態",
          entries: [
            ["ERRORLEVEL", formatValue(s.cmd.errorlevel)],
            ["現在フォルダ", s.model.cwd],
            ["コマンド表示", s.cmd.echo ? "on" : "off"],
            ["遅延展開", s.cmd.delayed ? "有効" : "無効"],
          ],
        },
        {
          title: "仮想ファイル一覧",
          entries: [["モデルのツリー", fileDisplay(s.model.files)]],
        },
      ],
      limits,
    );
  } catch (e) {
    // P-N3 受け皿：実行境界（executeProgram の後処理など）から漏れた
    // ホスト例外は、生文言のまま返さず学習者向け文言へ変換する
    // （PracticeError はそのまま通る）。
    return sourceError(toLearnerError(e));
  }
}
