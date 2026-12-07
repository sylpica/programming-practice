/* 高度モード B7 G8：dis モジュール（全53件）。
 * 一次情報：公式ドキュメント 3.15（library/dis）。
 * 方針：バイトコードは CPython 固有でエンジンに存在しないため、
 * 逆アセンブル系は未対応。opcode 番号表（opmap 等）は版ごとに変わり、
 * 3.15 の表をローカル 3.12.3 では実走照合できないため未検証（UNK 値
 * として登録し、アクセスで診断を出す）。cmp_op は版非依存のため
 * 束ね値として実装する。
 * stack_effect は E3（2026-11-19）で対応化：opcode のスタック効果は
 * CPython 3.12.3 の opcode 表から実測で全数導出でき、純粋な表引きで
 * 確定するため、3.12.3 基準であることを項目の caution に開示して実装
 * する（監査台帳は docs/audit/EXP-E3-PYTHON-NONU.md）。 */
import { PyAPI } from './engine.js';
import { TUPLE, UNK, unsupportedFn, unsupportedClassDef } from './impl-advanced-g8-common.js';
import { registerStdlibModule } from './stdlib-registry.js';

const { NUM } = PyAPI;

const REASON_BYTECODE = 'CPython バイトコードはエンジンに存在しない';
const REASON_TABLE = 'opcode 番号表は Python の版ごとに変わり、3.15 の表を手元の 3.12.3 では実走照合できない';

function unverifiedTable(ctx) { return ctx.unk(REASON_TABLE); }

/* ---- dis.stack_effect（CPython 3.12.3 実測の転記） ----
 * 検査順序は実 CPython 3.12.3 で確定した7段階（引数の総数→キーワード
 * 検証→opcode 変換→oparg 許可→oparg 変換→jump 検証→有効性→計算）。
 * 正確に再現する領域は opcode 0–255 × oparg −2^31〜2^31−1。opcode が
 * 256 以上、または oparg が 2^31 以上の領域は CPython 側が C の表の
 * 範囲外を読む事故値になるため再現せず ValueError とする（開示済み）。
 * oparg=−2^31 の DICT_MERGE/UPDATE 系（opcode 105）1点だけ CPython が
 * C の int 桁あふれで事故値を返すため一致しない（開示済み）。 */
const SE_NOARG = { 0: 0, 1: -1, 2: 1, 3: -1, 4: -2, 5: -1, 9: 0, 11: 0, 12: 0, 15: 0, 17: 0, 25: -1, 26: -2, 27: -4, 30: 1, 31: 1, 32: 1, 33: 1, 35: 1, 36: 0, 37: 0, 49: 1, 50: 0, 51: 1, 52: 1, 53: 1, 54: -2, 55: -1, 60: -3, 61: -2, 68: 0, 69: 0, 71: 1, 74: 1, 75: 0, 83: -1, 85: 0, 87: 1, 89: -1 };
/* op -> [mode, a, b, neg, guard]
 * mode: 'c' 定数(a) / 'l' 線形(a*oparg+b) / 'u' UNPACK_EX / 'a' LOAD_ATTR /
 *       'g' LOAD_GLOBAL / 'm' MAKE_FUNCTION / 's' BUILD_SLICE / 'p' LOAD_SUPER 等 /
 *       'x' CALL_EX / 'f' FORMAT
 * neg: 'f' 負数でも式を拡張 / 'v' 負数は全て ValueError /
 *      '1' −1 のみ可 / '2' −1・−2 のみ可
 * guard: '' なし / 'i' oparg==2^31−1 で ValueError / 'h' oparg>=2^30 で
 *        ValueError / 'g' oparg>=2^31−2 で ValueError */
const SE_ARG = {
  90: ['c', -1, 0, 'f', ''], 91: ['c', 0, 0, 'f', ''], 92: ['l', 1, -1, 'v', ''], 93: ['c', 1, 0, 'f', ''],
  94: ['u', 0, 0, 'f', ''], 95: ['c', -2, 0, 'f', ''], 96: ['c', -1, 0, 'f', ''], 97: ['c', -1, 0, 'f', ''],
  98: ['c', 0, 0, 'f', ''], 99: ['c', 0, 0, 'v', ''], 100: ['c', 1, 0, 'f', ''], 101: ['c', 1, 0, 'f', ''],
  102: ['l', -1, 1, 'v', ''], 103: ['l', -1, 1, 'v', ''], 104: ['l', -1, 1, 'v', ''], 105: ['l', -2, 1, 'v', 'h'],
  106: ['a', 0, 0, 'f', ''], 107: ['c', -1, 0, 'f', ''], 108: ['c', -1, 0, 'f', ''], 109: ['c', 1, 0, 'f', ''],
  110: ['c', 0, 0, 'f', ''], 114: ['c', -1, 0, 'f', ''], 115: ['c', -1, 0, 'f', ''], 116: ['g', 0, 0, 'f', ''],
  117: ['c', -1, 0, 'f', ''], 118: ['c', -1, 0, 'f', ''], 119: ['c', -1, 0, 'v', 'i'], 120: ['c', 1, 0, 'v', 'i'],
  121: ['c', 0, 0, 'f', ''], 122: ['c', -1, 0, 'f', ''], 123: ['c', 0, 0, 'f', ''], 124: ['c', 1, 0, 'f', ''],
  125: ['c', -1, 0, 'f', ''], 126: ['c', 0, 0, 'f', ''], 127: ['c', 1, 0, 'f', ''], 128: ['c', -1, 0, 'f', ''],
  129: ['c', -1, 0, 'f', ''], 130: ['l', -1, 0, 'v', ''], 131: ['c', 0, 0, 'f', ''], 132: ['m', 0, 0, 'f', ''],
  133: ['s', 0, 0, 'f', ''], 134: ['c', 0, 0, 'f', ''], 135: ['c', 0, 0, 'f', ''], 136: ['c', 1, 0, 'f', ''],
  137: ['c', 1, 0, 'f', ''], 138: ['c', -1, 0, 'f', ''], 139: ['c', 0, 0, 'f', ''], 140: ['c', 0, 0, 'f', ''],
  141: ['p', 0, 0, 'f', ''], 142: ['x', 0, 0, 'f', ''], 143: ['c', 1, 0, 'f', ''], 144: ['c', 0, 0, 'f', ''],
  145: ['c', -1, 0, 'v', 'i'], 146: ['c', -1, 0, 'v', 'i'], 147: ['c', -2, 0, 'f', ''], 149: ['c', 0, 0, 'f', ''],
  150: ['c', 0, 0, 'f', ''], 151: ['c', 0, 0, 'f', ''], 152: ['c', -2, 0, 'f', ''], 155: ['f', 0, 0, 'f', ''],
  156: ['l', -1, 0, '1', 'i'], 157: ['l', -1, 1, 'v', ''], 162: ['c', -1, 0, 'v', 'i'], 163: ['c', -1, 0, 'v', 'i'],
  164: ['c', -1, 0, 'f', ''], 165: ['c', -1, 0, 'f', ''], 171: ['l', -1, -1, '2', 'g'], 172: ['c', 0, 0, 'f', ''],
  173: ['c', 0, 0, 'f', ''], 174: ['c', -1, 0, 'f', ''], 175: ['c', 0, 0, 'f', ''], 176: ['c', 0, 0, 'f', ''],
  237: ['p', 0, 0, 'f', ''], 238: ['c', 0, 0, 'f', ''], 239: ['c', 0, 0, 'f', ''], 240: ['c', 0, 0, 'f', ''],
  241: ['c', 0, 0, 'f', ''], 242: ['c', -1, 0, 'f', ''], 243: ['c', 0, 0, 'f', ''], 244: ['c', 0, 0, 'f', ''],
  245: ['c', 0, 0, 'f', ''], 246: ['c', 0, 0, 'f', ''], 247: ['c', 0, 0, 'f', ''], 248: ['c', 0, 0, 'f', ''],
  249: ['c', 0, 0, 'f', ''], 250: ['c', 0, 0, 'f', ''], 251: ['c', -2, 0, 'f', ''], 252: ['c', -1, 0, 'f', ''],
  253: ['c', 0, 0, 'f', ''],
};
function seCompute(ctx, op, oparg) {
  const [mode, a, b, neg, guard] = SE_ARG[op];
  const invalid = () => ctx.err('ValueError', 'invalid opcode or oparg', '');
  if (guard === 'i' && oparg === 2147483647) invalid();
  if (guard === 'h' && oparg >= 1073741824) invalid();
  if (guard === 'g' && oparg >= 2147483646) invalid();
  if (oparg < 0) {
    if (neg === 'v') invalid();
    if (neg === '1' && oparg < -1) invalid();
    if (neg === '2' && oparg < -2) invalid();
  }
  switch (mode) {
    case 'c': return a;
    case 'l': return a * oparg + b;
    case 'u': { const v = (oparg & 0xFF) + (oparg >> 8); if (v < -1) invalid(); return v; }
    case 'a': return oparg & 1;
    case 'g': return 1 + (oparg & 1);
    case 'm': { let c = 0; const n = oparg & 0xF; for (let i = 0; i < 4; i++) if (n & (1 << i)) c++; return -c; }
    case 's': return oparg === 3 ? -2 : -1;
    case 'p': return -2 + (oparg & 1);
    case 'x': return -2 - (oparg & 1);
    case 'f': return (oparg & 4) ? -1 : 0;
  }
}
function seIndex(ctx, v, bits) {
  /* __index__ 相当の変換：bool は int として受理、float は小数でなくても
   * TypeError（CPython 実測）。範囲外は C の int／long の幅で OverflowError。 */
  if (ctx.isBool(v)) return v.v ? 1 : 0;
  if (ctx.isNum(v) && !v.f) {
    if (bits === 32 && (v.v > 2147483647 || v.v < -2147483648)) {
      ctx.err('OverflowError', 'Python int too large to convert to C int', '');
    }
    if (bits === 64 && (v.v >= 9223372036854775808 || v.v < -9223372036854775808)) {
      ctx.err('OverflowError', 'Python int too large to convert to C long', '');
    }
    return v.v;
  }
  ctx.err('TypeError', "'" + ctx.typeName(v) + "' object cannot be interpreted as an integer", '');
}
function stackEffectImpl(ctx, args, kwargs) {
  const kw = kwargs || {};
  const kwKeys = Object.keys(kw);
  if (args.length === 0) ctx.err('TypeError', 'stack_effect() takes at least 1 positional argument (0 given)', '');
  const total = args.length + kwKeys.length;
  if (total > 3) ctx.err('TypeError', 'stack_effect() takes at most 3 arguments (' + total + ' given)', '');
  if (args.length > 2) ctx.err('TypeError', 'stack_effect() takes at most 2 positional arguments (' + args.length + ' given)', '');
  for (const k of kwKeys) {
    if (k !== 'jump') ctx.err('TypeError', "'" + k + "' is an invalid keyword argument for stack_effect()", '');
  }
  if (ctx.isUnk(args[0])) { ctx.diag('引数が確定しないため、stack_effect の値は確定しません'); return ctx.unk('stack_effect の結果'); }
  const opcode = seIndex(ctx, args[0], 32);
  const opargV = args.length >= 2 ? args[1] : undefined;
  if (opargV !== undefined && ctx.isUnk(opargV)) { ctx.diag('引数が確定しないため、stack_effect の値は確定しません'); return ctx.unk('stack_effect の結果'); }
  const jumpV = kwKeys.includes('jump') ? kw.jump : undefined;
  if (jumpV !== undefined && ctx.isUnk(jumpV)) { ctx.diag('引数が確定しないため、stack_effect の値は確定しません'); return ctx.unk('stack_effect の結果'); }
  const hasOparg = opargV !== undefined && !ctx.isNone(opargV);
  if (opcode < 90 && hasOparg) ctx.err('ValueError', 'stack_effect: opcode does not permit oparg but oparg was specified', '');
  if (opcode >= 90 && !hasOparg) ctx.err('ValueError', 'stack_effect: opcode requires oparg but oparg was not specified', '');
  const oparg = hasOparg ? seIndex(ctx, opargV, 64) : 0;
  if (jumpV !== undefined && !ctx.isNone(jumpV) && !ctx.isBool(jumpV)) {
    ctx.err('ValueError', 'stack_effect: jump must be False, True or None', '');
  }
  if (opcode < 90) {
    if (!(opcode in SE_NOARG)) ctx.err('ValueError', 'invalid opcode or oparg', '');
    return NUM(SE_NOARG[opcode], false);
  }
  if (!(opcode in SE_ARG)) ctx.err('ValueError', 'invalid opcode or oparg', '');
  if (oparg >= 2147483648 || oparg < -2147483648) ctx.err('ValueError', 'invalid opcode or oparg', '');
  return NUM(seCompute(ctx, opcode, oparg), false);
}

/* X1：opcode 番号表は CPython 3.12.3 の実物から全数転記した
 * （E3 の stack_effect と同じ基準。版が上がると変わるため項目 caution で開示）。 */
const DIS_OPMAP = (() => { const d = PyAPI.DICT(); const src = {"CACHE": 0, "POP_TOP": 1, "PUSH_NULL": 2, "INTERPRETER_EXIT": 3, "END_FOR": 4, "END_SEND": 5, "NOP": 9, "UNARY_NEGATIVE": 11, "UNARY_NOT": 12, "UNARY_INVERT": 15, "RESERVED": 17, "BINARY_SUBSCR": 25, "BINARY_SLICE": 26, "STORE_SLICE": 27, "GET_LEN": 30, "MATCH_MAPPING": 31, "MATCH_SEQUENCE": 32, "MATCH_KEYS": 33, "PUSH_EXC_INFO": 35, "CHECK_EXC_MATCH": 36, "CHECK_EG_MATCH": 37, "WITH_EXCEPT_START": 49, "GET_AITER": 50, "GET_ANEXT": 51, "BEFORE_ASYNC_WITH": 52, "BEFORE_WITH": 53, "END_ASYNC_FOR": 54, "CLEANUP_THROW": 55, "STORE_SUBSCR": 60, "DELETE_SUBSCR": 61, "GET_ITER": 68, "GET_YIELD_FROM_ITER": 69, "LOAD_BUILD_CLASS": 71, "LOAD_ASSERTION_ERROR": 74, "RETURN_GENERATOR": 75, "RETURN_VALUE": 83, "SETUP_ANNOTATIONS": 85, "LOAD_LOCALS": 87, "POP_EXCEPT": 89, "STORE_NAME": 90, "DELETE_NAME": 91, "UNPACK_SEQUENCE": 92, "FOR_ITER": 93, "UNPACK_EX": 94, "STORE_ATTR": 95, "DELETE_ATTR": 96, "STORE_GLOBAL": 97, "DELETE_GLOBAL": 98, "SWAP": 99, "LOAD_CONST": 100, "LOAD_NAME": 101, "BUILD_TUPLE": 102, "BUILD_LIST": 103, "BUILD_SET": 104, "BUILD_MAP": 105, "LOAD_ATTR": 106, "COMPARE_OP": 107, "IMPORT_NAME": 108, "IMPORT_FROM": 109, "JUMP_FORWARD": 110, "POP_JUMP_IF_FALSE": 114, "POP_JUMP_IF_TRUE": 115, "LOAD_GLOBAL": 116, "IS_OP": 117, "CONTAINS_OP": 118, "RERAISE": 119, "COPY": 120, "RETURN_CONST": 121, "BINARY_OP": 122, "SEND": 123, "LOAD_FAST": 124, "STORE_FAST": 125, "DELETE_FAST": 126, "LOAD_FAST_CHECK": 127, "POP_JUMP_IF_NOT_NONE": 128, "POP_JUMP_IF_NONE": 129, "RAISE_VARARGS": 130, "GET_AWAITABLE": 131, "MAKE_FUNCTION": 132, "BUILD_SLICE": 133, "JUMP_BACKWARD_NO_INTERRUPT": 134, "MAKE_CELL": 135, "LOAD_CLOSURE": 136, "LOAD_DEREF": 137, "STORE_DEREF": 138, "DELETE_DEREF": 139, "JUMP_BACKWARD": 140, "LOAD_SUPER_ATTR": 141, "CALL_FUNCTION_EX": 142, "LOAD_FAST_AND_CLEAR": 143, "EXTENDED_ARG": 144, "LIST_APPEND": 145, "SET_ADD": 146, "MAP_ADD": 147, "COPY_FREE_VARS": 149, "YIELD_VALUE": 150, "RESUME": 151, "MATCH_CLASS": 152, "FORMAT_VALUE": 155, "BUILD_CONST_KEY_MAP": 156, "BUILD_STRING": 157, "LIST_EXTEND": 162, "SET_UPDATE": 163, "DICT_MERGE": 164, "DICT_UPDATE": 165, "CALL": 171, "KW_NAMES": 172, "CALL_INTRINSIC_1": 173, "CALL_INTRINSIC_2": 174, "LOAD_FROM_DICT_OR_GLOBALS": 175, "LOAD_FROM_DICT_OR_DEREF": 176, "INSTRUMENTED_LOAD_SUPER_ATTR": 237, "INSTRUMENTED_POP_JUMP_IF_NONE": 238, "INSTRUMENTED_POP_JUMP_IF_NOT_NONE": 239, "INSTRUMENTED_RESUME": 240, "INSTRUMENTED_CALL": 241, "INSTRUMENTED_RETURN_VALUE": 242, "INSTRUMENTED_YIELD_VALUE": 243, "INSTRUMENTED_CALL_FUNCTION_EX": 244, "INSTRUMENTED_JUMP_FORWARD": 245, "INSTRUMENTED_JUMP_BACKWARD": 246, "INSTRUMENTED_RETURN_CONST": 247, "INSTRUMENTED_FOR_ITER": 248, "INSTRUMENTED_POP_JUMP_IF_FALSE": 249, "INSTRUMENTED_POP_JUMP_IF_TRUE": 250, "INSTRUMENTED_END_FOR": 251, "INSTRUMENTED_END_SEND": 252, "INSTRUMENTED_INSTRUCTION": 253, "INSTRUMENTED_LINE": 254, "SETUP_FINALLY": 256, "SETUP_CLEANUP": 257, "SETUP_WITH": 258, "POP_BLOCK": 259, "JUMP": 260, "JUMP_NO_INTERRUPT": 261, "LOAD_METHOD": 262, "LOAD_SUPER_METHOD": 263, "LOAD_ZERO_SUPER_METHOD": 264, "LOAD_ZERO_SUPER_ATTR": 265, "STORE_FAST_MAYBE_NULL": 266}; for (const k of Object.keys(src)) PyAPI.dictSet(d, k, NUM(src[k], false)); return d; })();
const DIS_OPNAME = PyAPI.LIST(["CACHE", "POP_TOP", "PUSH_NULL", "INTERPRETER_EXIT", "END_FOR", "END_SEND", "<6>", "<7>", "<8>", "NOP", "<10>", "UNARY_NEGATIVE", "UNARY_NOT", "<13>", "<14>", "UNARY_INVERT", "<16>", "RESERVED", "<18>", "<19>", "<20>", "<21>", "<22>", "<23>", "<24>", "BINARY_SUBSCR", "BINARY_SLICE", "STORE_SLICE", "<28>", "<29>", "GET_LEN", "MATCH_MAPPING", "MATCH_SEQUENCE", "MATCH_KEYS", "<34>", "PUSH_EXC_INFO", "CHECK_EXC_MATCH", "CHECK_EG_MATCH", "<38>", "<39>", "<40>", "<41>", "<42>", "<43>", "<44>", "<45>", "<46>", "<47>", "<48>", "WITH_EXCEPT_START", "GET_AITER", "GET_ANEXT", "BEFORE_ASYNC_WITH", "BEFORE_WITH", "END_ASYNC_FOR", "CLEANUP_THROW", "<56>", "<57>", "<58>", "<59>", "STORE_SUBSCR", "DELETE_SUBSCR", "<62>", "<63>", "<64>", "<65>", "<66>", "<67>", "GET_ITER", "GET_YIELD_FROM_ITER", "<70>", "LOAD_BUILD_CLASS", "<72>", "<73>", "LOAD_ASSERTION_ERROR", "RETURN_GENERATOR", "<76>", "<77>", "<78>", "<79>", "<80>", "<81>", "<82>", "RETURN_VALUE", "<84>", "SETUP_ANNOTATIONS", "<86>", "LOAD_LOCALS", "<88>", "POP_EXCEPT", "STORE_NAME", "DELETE_NAME", "UNPACK_SEQUENCE", "FOR_ITER", "UNPACK_EX", "STORE_ATTR", "DELETE_ATTR", "STORE_GLOBAL", "DELETE_GLOBAL", "SWAP", "LOAD_CONST", "LOAD_NAME", "BUILD_TUPLE", "BUILD_LIST", "BUILD_SET", "BUILD_MAP", "LOAD_ATTR", "COMPARE_OP", "IMPORT_NAME", "IMPORT_FROM", "JUMP_FORWARD", "<111>", "<112>", "<113>", "POP_JUMP_IF_FALSE", "POP_JUMP_IF_TRUE", "LOAD_GLOBAL", "IS_OP", "CONTAINS_OP", "RERAISE", "COPY", "RETURN_CONST", "BINARY_OP", "SEND", "LOAD_FAST", "STORE_FAST", "DELETE_FAST", "LOAD_FAST_CHECK", "POP_JUMP_IF_NOT_NONE", "POP_JUMP_IF_NONE", "RAISE_VARARGS", "GET_AWAITABLE", "MAKE_FUNCTION", "BUILD_SLICE", "JUMP_BACKWARD_NO_INTERRUPT", "MAKE_CELL", "LOAD_CLOSURE", "LOAD_DEREF", "STORE_DEREF", "DELETE_DEREF", "JUMP_BACKWARD", "LOAD_SUPER_ATTR", "CALL_FUNCTION_EX", "LOAD_FAST_AND_CLEAR", "EXTENDED_ARG", "LIST_APPEND", "SET_ADD", "MAP_ADD", "<148>", "COPY_FREE_VARS", "YIELD_VALUE", "RESUME", "MATCH_CLASS", "<153>", "<154>", "FORMAT_VALUE", "BUILD_CONST_KEY_MAP", "BUILD_STRING", "<158>", "<159>", "<160>", "<161>", "LIST_EXTEND", "SET_UPDATE", "DICT_MERGE", "DICT_UPDATE", "<166>", "<167>", "<168>", "<169>", "<170>", "CALL", "KW_NAMES", "CALL_INTRINSIC_1", "CALL_INTRINSIC_2", "LOAD_FROM_DICT_OR_GLOBALS", "LOAD_FROM_DICT_OR_DEREF", "<177>", "<178>", "<179>", "<180>", "<181>", "<182>", "<183>", "<184>", "<185>", "<186>", "<187>", "<188>", "<189>", "<190>", "<191>", "<192>", "<193>", "<194>", "<195>", "<196>", "<197>", "<198>", "<199>", "<200>", "<201>", "<202>", "<203>", "<204>", "<205>", "<206>", "<207>", "<208>", "<209>", "<210>", "<211>", "<212>", "<213>", "<214>", "<215>", "<216>", "<217>", "<218>", "<219>", "<220>", "<221>", "<222>", "<223>", "<224>", "<225>", "<226>", "<227>", "<228>", "<229>", "<230>", "<231>", "<232>", "<233>", "<234>", "<235>", "<236>", "INSTRUMENTED_LOAD_SUPER_ATTR", "INSTRUMENTED_POP_JUMP_IF_NONE", "INSTRUMENTED_POP_JUMP_IF_NOT_NONE", "INSTRUMENTED_RESUME", "INSTRUMENTED_CALL", "INSTRUMENTED_RETURN_VALUE", "INSTRUMENTED_YIELD_VALUE", "INSTRUMENTED_CALL_FUNCTION_EX", "INSTRUMENTED_JUMP_FORWARD", "INSTRUMENTED_JUMP_BACKWARD", "INSTRUMENTED_RETURN_CONST", "INSTRUMENTED_FOR_ITER", "INSTRUMENTED_POP_JUMP_IF_FALSE", "INSTRUMENTED_POP_JUMP_IF_TRUE", "INSTRUMENTED_END_FOR", "INSTRUMENTED_END_SEND", "INSTRUMENTED_INSTRUCTION", "INSTRUMENTED_LINE", "<255>", "SETUP_FINALLY", "SETUP_CLEANUP", "SETUP_WITH", "POP_BLOCK", "JUMP", "JUMP_NO_INTERRUPT", "LOAD_METHOD", "LOAD_SUPER_METHOD", "LOAD_ZERO_SUPER_METHOD", "LOAD_ZERO_SUPER_ATTR", "STORE_FAST_MAYBE_NULL"].map((v) => v));
const _disNums = (a) => PyAPI.LIST(a.map((v) => NUM(v, false)));
const DIS_HASARG = _disNums([90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 149, 150, 151, 152, 155, 156, 157, 162, 163, 164, 165, 171, 172, 173, 174, 175, 176, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 260, 261, 262, 263, 264, 265, 266]);
const DIS_HASCOMPARE = _disNums([107]);
const DIS_HASCONST = _disNums([100, 121, 172]);
const DIS_HASEXC = _disNums([256, 257, 258]);
const DIS_HASFREE = _disNums([135, 136, 137, 138, 139, 148, 176]);
const DIS_HASJABS = _disNums([]);
const DIS_HASJREL = _disNums([93, 110, 114, 115, 123, 128, 129, 134, 140, 260, 261]);
const DIS_HASLOCAL = _disNums([124, 125, 126, 127, 143, 266]);
const DIS_HASNAME = _disNums([90, 91, 95, 96, 97, 98, 101, 106, 108, 109, 116, 141, 175, 262, 263, 264, 265]);
registerStdlibModule('dis', {
  data: {
    cmp_op: TUPLE(['<', '<=', '==', '!=', '>', '>=']),
    opmap: DIS_OPMAP, opname: DIS_OPNAME, hasarg: DIS_HASARG, hascompare: DIS_HASCOMPARE,
    hasconst: DIS_HASCONST, hasexc: DIS_HASEXC, hasfree: DIS_HASFREE, hasjabs: DIS_HASJABS,
    hasjrel: DIS_HASJREL, /* hasjump は CPython 3.12.3 の dis に存在しないため登録しない（CONV-R9-PYREF-B） */
    haslocal: DIS_HASLOCAL, hasname: DIS_HASNAME,
  },
  functions: {
    code_info: unsupportedFn('dis.code_info', REASON_BYTECODE),
    dis: unsupportedFn('dis.dis', REASON_BYTECODE),
    disco: unsupportedFn('dis.disco', REASON_BYTECODE),
    disassemble: unsupportedFn('dis.disassemble', REASON_BYTECODE),
    distb: unsupportedFn('dis.distb', REASON_BYTECODE),
    findlabels: unsupportedFn('dis.findlabels', REASON_BYTECODE),
    findlinestarts: unsupportedFn('dis.findlinestarts', REASON_BYTECODE),
    get_instructions: unsupportedFn('dis.get_instructions', REASON_BYTECODE),
    show_code: unsupportedFn('dis.show_code', REASON_BYTECODE),
    stack_effect: stackEffectImpl,
  },
  classes: {
    Bytecode: unsupportedClassDef('Bytecode', 'dis.Bytecode', REASON_BYTECODE),
    Instruction: unsupportedClassDef('Instruction', 'dis.Instruction', REASON_BYTECODE),
    Positions: unsupportedClassDef('Positions', 'dis.Positions', REASON_BYTECODE),
  },
});
