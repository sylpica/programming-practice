// CPython 3.12.3 dis.stack_effect の再実装（検証用）
// 入力モデル: opcode/oparg は JS number（整数）かその他、oparg=null は未指定、jump=null は None。
// 例外は {kind, message} を throw。
const VE = (m) => { throw { kind: 'ValueError', message: m }; };
const TE = (m) => { throw { kind: 'TypeError', message: m }; };
const OE = (m) => { throw { kind: 'OverflowError', message: m }; };
const NOARG = { 0: 0, 1: -1, 2: 1, 3: -1, 4: -2, 5: -1, 9: 0, 11: 0, 12: 0, 15: 0, 17: 0, 25: -1, 26: -2, 27: -4, 30: 1, 31: 1, 32: 1, 33: 1, 35: 1, 36: 0, 37: 0, 49: 1, 50: 0, 51: 1, 52: 1, 53: 1, 54: -2, 55: -1, 60: -3, 61: -2, 68: 0, 69: 0, 71: 1, 74: 1, 75: 0, 83: -1, 85: 0, 87: 1, 89: -1 };
// op -> [mode, a, b, neg, guard]
// mode: 'c' 定数(a) / 'l' 線形(a*oparg+b) / 'u' unpack / 'a' attr / 'g' global / 'm' mkfunc / 's' slice / 'p' super / 'x' callex / 'f' format
// neg: 'f' 式拡張 / 'v' 負は全てVE / '1' -1のみ可 / '2' -1,-2のみ可
// guard: '' なし / 'i' oparg==2^31-1でVE / 'h' oparg>=2^30でVE / 'g' oparg>=2^31-2でVE
const ARG = {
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
const popcount4 = (n) => { let c = 0; for (let i = 0; i < 4; i++) if (n & (1 << i)) c++; return c; };
function compute(op, oparg) {
  const [mode, a, b, neg, guard] = ARG[op];
  if (guard === 'i' && oparg === 2147483647) VE('invalid opcode or oparg');
  if (guard === 'h' && oparg >= 1073741824) VE('invalid opcode or oparg');
  if (guard === 'g' && oparg >= 2147483646) VE('invalid opcode or oparg');
  if (oparg < 0) {
    if (neg === 'v') VE('invalid opcode or oparg');
    if (neg === '1' && oparg < -1) VE('invalid opcode or oparg');
    if (neg === '2' && oparg < -2) VE('invalid opcode or oparg');
  }
  switch (mode) {
    case 'c': return a;
    case 'l': return a * oparg + b;
    case 'u': { const v = (oparg & 0xFF) + (oparg >> 8); if (v < -1) VE('invalid opcode or oparg'); return v; }
    case 'a': return oparg & 1;
    case 'g': return 1 + (oparg & 1);
    case 'm': return -popcount4(oparg & 0xF);
    case 's': return oparg === 3 ? -2 : -1;
    case 'p': return -2 + (oparg & 1);
    case 'x': return -2 - (oparg & 1);
    case 'f': return (oparg & 4) ? -1 : 0;
  }
}
const typeName = (v) => v === null ? 'NoneType' : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float') : typeof v === 'boolean' ? 'bool' : typeof v;
export function stackEffect(opcode, oparg, jump) {
  // opcode 変換
  if (typeof opcode === 'boolean') opcode = opcode ? 1 : 0;
  if (typeof opcode !== 'number' || !Number.isInteger(opcode)) TE(`'${typeName(opcode)}' object cannot be interpreted as an integer`);
  if (opcode > 2147483647 || opcode < -2147483648) OE('Python int too large to convert to C int');
  // oparg 許可チェック
  const hasOparg = oparg !== null && oparg !== undefined;
  if (opcode < 90 && hasOparg) VE('stack_effect: opcode does not permit oparg but oparg was specified');
  if (opcode >= 90 && !hasOparg) VE('stack_effect: opcode requires oparg but oparg was not specified');
  // oparg 変換
  if (hasOparg) {
    if (typeof oparg === 'boolean') oparg = oparg ? 1 : 0;
    if (typeof oparg !== 'number' || !Number.isInteger(oparg)) TE(`'${typeName(oparg)}' object cannot be interpreted as an integer`);
    if (oparg > 9223372036854775807 || oparg < -9223372036854775808) OE('Python int too large to convert to C long');
  }
  // jump 検証
  if (jump !== null && jump !== undefined && jump !== true && jump !== false) VE('stack_effect: jump must be False, True or None');
  // opcode 有効性
  if (opcode < 90) {
    if (!(opcode in NOARG)) VE('invalid opcode or oparg');
    return NOARG[opcode];
  }
  if (!(opcode in ARG)) VE('invalid opcode or oparg');
  // 領域外 oparg（C のキャスト事故領域は再現しない）
  if (oparg >= 2147483648 || oparg < -2147483648) VE('invalid opcode or oparg');
  return compute(opcode, oparg);
}
