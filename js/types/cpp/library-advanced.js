// 拡張フェーズ3・ブロックY3：C++ の高度ライブラリ拡張の集約点。
// <cstdio> の意味論は C 側のメモリ内 stdio モデル（E5／X2 で実装・
// 実測済みの js/types/c/lib-stdio-advanced.js）をそのまま再利用する
// （フェイリス裁定4）。登録する名前は C++ カタログの <cstdio> 項目に
// 存在するものだけに限定する：ワイド文字入出力（<cwchar> 側の項目で
// 本ブロックの対象外）と Annex K の *_s 系（C++ カタログに無い）は
// 登録しない。
// ハンドラの署名は C 側と同じ
//   (args, values, s, api, node, H) => 値 | LIBRARY_UNHANDLED
import { LIBRARY_UNHANDLED } from "../../core/c-family.js";
import {
  handlers as stdioHandlers,
  returnTypes as stdioReturnTypes,
} from "../c/lib-stdio-advanced.js";

// C++ <cstdio> の関数群（printf 本体はコア側で対応済み）。
const STDIO_NAMES = [
  "sprintf", "snprintf", "sscanf",
  "fopen", "fclose", "fflush", "freopen",
  "fgetc", "getc", "getchar", "ungetc", "fgets",
  "fputc", "putc", "putchar", "fputs", "puts",
  "fprintf", "fscanf", "scanf",
  "feof", "ferror", "clearerr",
  "fseek", "ftell", "rewind",
  "fread", "fwrite",
  "remove", "rename", "tmpfile", "perror",
  "setbuf", "setvbuf",
];

export function createCppLibrary(H) {
  const table = {};
  const types = {};
  for (const name of STDIO_NAMES) {
    if (stdioHandlers[name]) table[name] = stdioHandlers[name];
    if (stdioReturnTypes[name] !== undefined)
      types[name] = stdioReturnTypes[name];
  }
  return {
    call: (name, args, values, s, api, node) => {
      const fn = table[name];
      if (!fn) return LIBRARY_UNHANDLED;
      return fn(args, values, s, api, node, H);
    },
    returnType: (name, argTypes) => {
      const t = types[name];
      if (t === undefined) return null;
      return typeof t === "function" ? t(argTypes) : t;
    },
  };
}

export { LIBRARY_UNHANDLED };
