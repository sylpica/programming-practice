// 契約上の配置：advanced-interface.md 第5章の予約名 advanced-engine.js に置く。
// applyAdvancedEngine フックの具体仕様は同書 R-3 で未決のため、現時点では
// c-family.js 末尾の managed 限定委譲ブロックからの静的合成で接続している
// （意味論は全て本ファイルに分離済みで、フック確定時は配線のみの移行になる）。
// 高度モード ブロックB5（C# エンジン班）：高度側の呼び出し意味論テーブル。
//
// c-family.js の call ディスパッチ末尾（managed 限定ブロック）からだけ
// 呼ばれる。このファイルは c-family.js を import しない（循環回避）。
// 必要な内部ヘルパ（typeOf 等）はフック側から引数オブジェクトで渡される。
//
// 意味論の一次情報は Microsoft Learn と ~/dotnet（SDK 8.0.428）実走。
// 検証できなかった形・モデル化できない形は、値を捏造せず api.fail で
// 名指し停止する（未対応／未確認）。
//
// 到達可能性の前提（現行パーサの制約。いずれも解析段階で先に止まるため
// 本テーブルには届かない）：
//  - ジェネリック型の宣言（List<int> 等）と var 宣言は解析で未対応停止。
//    そのため List／Dictionary 等の値は LINQ の ToList／ToHashSet が
//    生成する形でのみ現れ、変数には格納できない（インライン利用のみ）。
//  - new StringBuilder()／new DateTime() 等の構築と、その型の宣言も
//    解析・構築評価で未対応停止。StringBuilder／Random／Queue／Stack／
//    Dictionary のインスタンスは生成経路が無く、本テーブルでも未対応。
//  - ラムダ式は解析で「ラムダ式／アロー関数」として名指し停止される。
//   述語・セレクタを取るオーバーロードは本テーブルでも名指し未対応。
//  - 列挙型引数（StringComparison 等）は引数評価で未定義名として止まる。
//  - out 引数を取る TryParse は、E4 で一般化され c-family.js の
//    TryParse ブロックが型別意味論を持つ（Decimal／DateTime は未対応）。
//  - プロパティ読み取り（.Length 以外）は call ではないため本テーブル
//    の対象外。DateTime／TimeSpan の値は own プロパティとして各成分を
//    保持し、既存のメンバー読み取り経路（hasOwn）で読める形にしてある。

// Y2 仕上げ照合：文字列化できない値（ラムダ）を csToString から
// 名指しで止めるために PracticeError だけを取り込む（script.js は
// 本ファイルを import しないため循環しない）。
import { PracticeError, derivedUnknown } from "../../core/script.js";
import { isUnknown as contractIsUnknown, unknown as contractUnknown, formatModelValue } from "../../core/contract.js";

const CS_SYSTEM_NAMES = {
  int: "Int32", long: "Int64", double: "Double", float: "Single",
  bool: "Boolean", char: "Char", string: "String", byte: "Byte",
  sbyte: "SByte", short: "Int16", ushort: "UInt16", uint: "UInt32",
  ulong: "UInt64",
};
// 呼び出し表記（エイリアス／CLR名）→ 正規型名
const TYPE_ALIASES = {
  string: "String", String: "String",
  Math: "Math", Console: "Console", Convert: "Convert", Array: "Array",
  Char: "Char", char: "Char",
  int: "Int32", Int32: "Int32",
  long: "Int64", Int64: "Int64",
  short: "Int16", Int16: "Int16",
  byte: "Byte", Byte: "Byte",
  sbyte: "SByte", SByte: "SByte",
  uint: "UInt32", UInt32: "UInt32",
  ulong: "UInt64", UInt64: "UInt64",
  ushort: "UInt16", UInt16: "UInt16",
  double: "Double", Double: "Double",
  float: "Single", Single: "Single",
  decimal: "Decimal", Decimal: "Decimal",
  bool: "Boolean", Boolean: "Boolean",
  DateTime: "DateTime", TimeSpan: "TimeSpan",
  Enumerable: "Enumerable", CultureInfo: "CultureInfo",
  Object: "Object", object: "Object",
  StringBuilder: "StringBuilder", Random: "Random",
};
const DOTTED_TYPES = {};
for (const [k, v] of Object.entries(TYPE_ALIASES)) {
  DOTTED_TYPES[k] = v;
  DOTTED_TYPES["System." + k] = v;
}
DOTTED_TYPES["System.Linq.Enumerable"] = "Enumerable";
DOTTED_TYPES["System.Globalization.CultureInfo"] = "CultureInfo";
DOTTED_TYPES["System.Text.StringBuilder"] = "StringBuilder";

const INT_RANGES = {
  Byte: [0n, 255n], SByte: [-128n, 127n],
  Int16: [-32768n, 32767n], UInt16: [0n, 65535n],
  Int32: [-2147483648n, 2147483647n], UInt32: [0n, 4294967295n],
  Int64: [-(2n ** 63n), 2n ** 63n - 1n], UInt64: [0n, 2n ** 64n - 1n],
};
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);

export function handleAdvancedCall(ctx) {
  const { args, values, s, api, node } = ctx;
  // XPATH-R10-6 是正（バッチ53）：同一性にはメソッド名とレシーバも含める。
  // 従来は引数だけだったため、引数なし・同引数の別メソッド同士
  // （Char.IsDigit/IsLetter、Math.Min/Max、TimeSpan.FromSeconds/
  // FromMinutes、Convert.ToDecimal/ToString、別配列の Sum/Average 等）
  // が同一視され、虚偽恒真・パス欠落が生じていた。method は H 構築時点
  // では未確定のため、ディスパッチ直前に確定させる可変セル経由にする。
  let methodForId = "";
  let receiverForId;
  const H = {
    // XPATH 是正（第7試行）：派生した未確定値の同一性は、この呼び出しの
    // 引数値から決める。source 固定の id では、異なる入力への2回の
    // Parse／比較／変換が同一視され、実現可能なパスが消えていた。
    // 個別の被演算子が要る箇所（ラムダ結果・未知レシーバ等）は
    // derivedUnknown を直接使う。
    typeOf: ctx.typeOf, isUnknown: ctx.isUnknown,
    unknown: (source) =>
      derivedUnknown(
        source,
        methodForId,
        ...(receiverForId !== undefined ? [receiverForId] : []),
        ...(values ?? []),
      ),
    csDoubleText: ctx.csDoubleText, csFloatText: ctx.csFloatText,
    csArrayTypeName: ctx.csArrayTypeName, csArrayShape: ctx.csArrayShape,
    callName: ctx.callName,
  };
  const fail = (msg, category) => api.fail(msg, node, category);
  const unsupported = (what) => fail(`${what} は未対応です`, "未対応");
  if (!node?.target || node.target.k !== "member") return null;
  const method = node.target.name;
  methodForId = method;
  const receiverNode = node.target.target;
  // ---- 静的呼び出し（型名.メンバー） ----
  const recvName = H.callName(receiverNode);
  const staticType = DOTTED_TYPES[recvName];
  if (staticType) {
    receiverForId = staticType;
    const r = dispatchStatic(staticType, method, { ctx, H, fail, unsupported });
    if (r) return r;
    // 修正バッチ97（F21-XSEM-01）：既知型に存在しない静的メンバー
    // 呼び出しはアプリ未対応ではなくコード側の誤りであり、実
    // Roslyn csc 8.0.428 実測は CS0117 を返す。実在名表（下記
    // REAL_MEMBER_METHODS、リフレクション全数列挙で実測）に無い
    // 名前だけを CS0117 とし、実在するがモデル未収録の名前は
    // 従来どおり汎用停止へ委ねる。
    const real = REAL_MEMBER_METHODS[staticType];
    if (real && !real.all.has(method))
      fail(`'${staticType}' に '${method}' の定義がありません（CS0117）`, "CompileError");
    return r;
  }
  // ---- インスタンス呼び出し ----
  const receiver = api.read(receiverNode, s);
  receiverForId = receiver;
  const r = dispatchInstance(receiver, receiverNode, method, { ctx, H, fail, unsupported });
  if (r) return r;
  // 修正バッチ97（F21-XSEM-01）：宣言型が判明している具体レシーバ
  // への存在しないメソッド呼び出しは、実 csc 8.0.428 実測で
  // CS1061。未確定レシーバは対象外（バッチ61裁定の伝播を維持）。
  // 実在名表に無い名前だけを対象とし、実在するがモデル未収録の
  // 名前（Normalize 等）は従来どおり汎用停止へ委ねる。
  // バッチ97 ゲート修正：発火範囲を是正。(1) 個数・内容の未確定が
  // 深部に潜むレシーバ（Enumerable.Range(0, n) 由来のコレクション、
  // 未知要素を Add した Dictionary、未知文字列を Append した
  // StringBuilder 等）はトップレベルが具体値でも対象外とし、従来の
  // 汎用停止を維持する（R19-01／R19-03 のピン）。(2) 型の範囲は実
  // csc で CS1061 を実測した String／List／Int32／StringBuilder に
  // 限る。実測していない型（HashSet／Dictionary／Queue／Stack／
  // TimeSpan 等）の変数レシーバは従来どおり汎用停止のままにする
  // （fix75-cs 境界／R21-01(ζ) のピン）。
  if (!isUnk(H, receiver) && !anyUnkValue(H, receiver)) {
    let typeText = null;
    if (receiverNode?.k === "var")
      typeText = s.types?.[receiverNode.name] ?? s.loopVarTypes?.[receiverNode.name] ?? null;
    else if (receiverNode?.k === "literal")
      typeText = typeof receiver === "string" ? "String"
        : typeof receiver === "boolean" ? "Boolean"
        : typeof receiver === "number" ? (Number.isInteger(receiver) ? "Int32" : "Double") : null;
    if (typeText) {
      const base = String(typeText).replace(/^System\./, "").replace(/<[\s\S]*>$/, "").trim();
      const isArr = /\[\s*,*\s*\]$/.test(String(typeText).trim());
      const canon = isArr ? "Array" : (TYPE_ALIASES[base] ?? base);
      const real = REAL_MEMBER_METHODS[canon];
      if (real && (receiverNode?.k === "literal" || ["String", "List", "Int32", "StringBuilder"].includes(canon)) && !real.inst.has(method) && !real.all.has(method)) {
        const enumerable = isArr || ["String", "List", "HashSet", "Dictionary", "Queue", "Stack", "ReadOnlyCollection"].includes(canon) || /^List$|^HashSet$|^Dictionary$|^Queue$|^Stack$/.test(base);
        if (!(enumerable && REAL_MEMBER_METHODS.Enumerable.all.has(method)))
          fail(`'${canon}' に '${method}' の定義がありません（CS1061）`, "CompileError");
      }
    }
  }
  return r;
}

// 修正バッチ97（F21-XSEM-01）：実在メソッド名表。実 Roslyn csc
// 8.0.428 と同一ランタイム（.NET 8.0.34）のリフレクションで各型の
// public メソッド名（DeclaredOnly、get_／set_／op_ 接頭辞を除く）を
// 全数列挙して実測したもの。inst＝インスタンス名、all＝静的を含む
// 全名。表に無い型（ユーザ定義型・列挙型・Random 等）は判定対象外。
const REAL_MEMBER_METHODS = (() => {
  const M = (inst, stat) => {
    const i = new Set(inst.split(",").filter(Boolean));
    const a = new Set([...i, ...stat.split(",").filter(Boolean), "Equals", "GetHashCode", "GetType", "ToString"]);
    return { inst: i, all: a };
  };
  return {
    String: M("Clone,CompareTo,Contains,CopyTo,EndsWith,EnumerateRunes,Equals,GetEnumerator,GetHashCode,GetPinnableReference,GetTypeCode,IndexOf,IndexOfAny,Insert,IsNormalized,LastIndexOf,LastIndexOfAny,Normalize,PadLeft,PadRight,Remove,Replace,ReplaceLineEndings,Split,StartsWith,Substring,ToCharArray,ToLower,ToLowerInvariant,ToString,ToUpper,ToUpperInvariant,Trim,TrimEnd,TrimStart,TryCopyTo", "Compare,CompareOrdinal,Concat,Copy,Create,Equals,Format,GetHashCode,Intern,IsInterned,IsNullOrEmpty,IsNullOrWhiteSpace,Join"),
    StringBuilder: M("Append,AppendFormat,AppendJoin,AppendLine,Clear,CopyTo,EnsureCapacity,Equals,GetChunks,Insert,Remove,Replace,ToString", ""),
    List: M("Add,AddRange,AsReadOnly,BinarySearch,Clear,Contains,ConvertAll,CopyTo,EnsureCapacity,Exists,Find,FindAll,FindIndex,FindLast,FindLastIndex,ForEach,GetEnumerator,GetRange,IndexOf,Insert,InsertRange,LastIndexOf,Remove,RemoveAll,RemoveAt,RemoveRange,Reverse,Slice,Sort,ToArray,TrimExcess,TrueForAll", ""),
    HashSet: M("Add,Clear,Contains,CopyTo,EnsureCapacity,ExceptWith,GetEnumerator,GetObjectData,IntersectWith,IsProperSubsetOf,IsProperSupersetOf,IsSubsetOf,IsSupersetOf,OnDeserialization,Overlaps,Remove,RemoveWhere,SetEquals,SymmetricExceptWith,TrimExcess,TryGetValue,UnionWith", "CreateSetComparer"),
    Dictionary: M("Add,Clear,Contains,ContainsKey,ContainsValue,EnsureCapacity,GetEnumerator,GetObjectData,OnDeserialization,Remove,TrimExcess,TryAdd,TryGetValue", ""),
    Queue: M("Clear,Contains,CopyTo,Dequeue,Enqueue,EnsureCapacity,GetEnumerator,Peek,ToArray,TrimExcess,TryDequeue,TryPeek", ""),
    Stack: M("Clear,Contains,CopyTo,EnsureCapacity,GetEnumerator,Peek,Pop,Push,ToArray,TrimExcess,TryPeek,TryPop", ""),
    ReadOnlyCollection: M("Contains,CopyTo,GetEnumerator,IndexOf", ""),
    Array: M("Clone,CopyTo,GetEnumerator,GetLength,GetLongLength,GetLowerBound,GetUpperBound,GetValue,Initialize,SetValue", "AsReadOnly,BinarySearch,Clear,ConstrainedCopy,ConvertAll,Copy,CreateInstance,Empty,Exists,Fill,Find,FindAll,FindIndex,FindLast,FindLastIndex,ForEach,IndexOf,LastIndexOf,Resize,Reverse,Sort,TrueForAll"),
    Int32: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Abs,Clamp,CopySign,DivRem,Log2,Max,Min,Parse,PopCount,Sign,TryParse"),
    Int64: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Abs,Clamp,CopySign,DivRem,Log2,Max,Min,Parse,PopCount,Sign,TryParse"),
    Int16: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    Byte: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    SByte: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    UInt16: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    UInt32: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    UInt64: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    Double: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse,IsNaN,IsInfinity,IsPositiveInfinity,IsNegativeInfinity,IsFinite,IsNormal,IsSubnormal"),
    Single: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse,IsNaN,IsInfinity,IsPositiveInfinity,IsNegativeInfinity,IsFinite,IsNormal,IsSubnormal"),
    Decimal: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Add,Ceiling,Compare,Divide,Floor,FromOACurrency,GetBits,Multiply,Negate,Parse,Remainder,Round,Subtract,ToByte,ToDouble,ToInt16,ToInt32,ToInt64,ToOACurrency,ToSByte,ToSingle,ToUInt16,ToUInt32,ToUInt64,Truncate,TryParse"),
    Boolean: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString,TryFormat", "Parse,TryParse"),
    Char: M("CompareTo,Equals,GetHashCode,GetTypeCode,ToString", "ConvertFromUtf32,ConvertToUtf32,GetNumericValue,GetUnicodeCategory,IsControl,IsDigit,IsHighSurrogate,IsLetter,IsLetterOrDigit,IsLower,IsLowSurrogate,IsNumber,IsPunctuation,IsSeparator,IsSurrogate,IsSurrogatePair,IsSymbol,IsUpper,IsWhiteSpace,Parse,ToLower,ToLowerInvariant,ToString,ToUpper,ToUpperInvariant,TryParse"),
    DateTime: M("Add,AddDays,AddHours,AddMicroseconds,AddMilliseconds,AddMinutes,AddMonths,AddSeconds,AddTicks,AddYears,CompareTo,Deconstruct,Equals,GetDateTimeFormats,GetHashCode,GetTypeCode,IsDaylightSavingTime,Subtract,ToBinary,ToFileTime,ToFileTimeUtc,ToLocalTime,ToLongDateString,ToLongTimeString,ToOADate,ToShortDateString,ToShortTimeString,ToString,ToUniversalTime,TryFormat", "Compare,DaysInMonth,Equals,FromBinary,FromFileTime,FromFileTimeUtc,FromOADate,IsLeapYear,Parse,ParseExact,SpecifyKind,TryParse,TryParseExact"),
    TimeSpan: M("Add,CompareTo,Divide,Duration,Equals,GetHashCode,Multiply,Negate,Subtract,ToString,TryFormat", "Compare,Equals,FromDays,FromHours,FromMicroseconds,FromMilliseconds,FromMinutes,FromSeconds,FromTicks,Parse,ParseExact,TryParse,TryParseExact"),
    Object: M("Equals,GetHashCode,GetType,ToString", "Equals,ReferenceEquals"),
    Math: M("", "Abs,Acos,Acosh,Asin,Asinh,Atan,Atan2,Atanh,BigMul,BitDecrement,BitIncrement,Cbrt,Ceiling,Clamp,CopySign,Cos,Cosh,DivRem,Exp,Floor,FusedMultiplyAdd,IEEERemainder,ILogB,Log,Log10,Log2,Max,MaxMagnitude,Min,MinMagnitude,Pow,ReciprocalEstimate,ReciprocalSqrtEstimate,Round,ScaleB,Sign,Sin,SinCos,Sinh,Sqrt,Tan,Tanh,Truncate"),
    Console: M("", "Beep,Clear,GetCursorPosition,MoveBufferArea,OpenStandardError,OpenStandardInput,OpenStandardOutput,Read,ReadKey,ReadLine,ResetColor,SetBufferSize,SetCursorPosition,SetError,SetIn,SetOut,SetWindowPosition,SetWindowSize,Write,WriteLine"),
    Convert: M("", "ChangeType,FromBase64CharArray,FromBase64String,FromHexString,GetTypeCode,IsDBNull,ToBase64CharArray,ToBase64String,ToBoolean,ToByte,ToChar,ToDateTime,ToDecimal,ToDouble,ToHexString,ToInt16,ToInt32,ToInt64,ToSByte,ToSingle,ToString,ToUInt16,ToUInt32,ToUInt64,TryFromBase64Chars,TryFromBase64String,TryToBase64Chars"),
    Enumerable: M("", "Aggregate,All,Any,Append,AsEnumerable,Average,Cast,Chunk,Concat,Contains,Count,DefaultIfEmpty,Distinct,DistinctBy,ElementAt,ElementAtOrDefault,Empty,Except,ExceptBy,First,FirstOrDefault,GroupBy,GroupJoin,Intersect,IntersectBy,Join,Last,LastOrDefault,LongCount,Max,MaxBy,Min,MinBy,OfType,Order,OrderBy,OrderByDescending,OrderDescending,Prepend,Range,Repeat,Reverse,Select,SelectMany,SequenceEqual,Single,SingleOrDefault,Skip,SkipLast,SkipWhile,Sum,Take,TakeLast,TakeWhile,ThenBy,ThenByDescending,ToArray,ToDictionary,ToHashSet,ToList,ToLookup,TryGetNonEnumeratedCount,Union,UnionBy,Where,Zip"),
    CultureInfo: M("ClearCachedData,Clone,CompareTo,Equals,GetConsoleFallbackUICulture,GetCultures,GetHashCode,ToString", "CreateSpecificCulture,GetCultureInfo"),
  };
})();

// 修正バッチ98（F22-XSEM-01）：非呼び出しメンバーアクセス（プロパ
// ティ／フィールド／メソッドグループの値位置参照）用の実在名表。
// REAL_MEMBER_METHODS はメソッド名のみのため、メソッドでない実在
// メンバー（フィールド／プロパティ）を型ごとに補う。実 Roslyn csc
// 8.0.428 でコンパイル受理を確認した名前だけを収録する（例：
// Console.IsKeyLocked と TimeSpan.TicksPerNanosecond は実在しない
// ことを実測で確認し、収録していない）。
const NON_METHOD_MEMBERS = (() => {
  const S = (csv) => new Set(csv.split(",").filter(Boolean));
  const range = S("MaxValue,MinValue");
  return {
    String: S("Empty,Length"),
    Int32: range, Int64: range, Int16: range, UInt16: range,
    UInt32: range, UInt64: range, SByte: range, Byte: range, Char: range,
    Boolean: S("TrueString,FalseString"),
    Double: S("MaxValue,MinValue,Epsilon,NaN,PositiveInfinity,NegativeInfinity"),
    Single: S("MaxValue,MinValue,Epsilon,NaN,PositiveInfinity,NegativeInfinity"),
    Decimal: S("MaxValue,MinValue,Zero,One,MinusOne"),
    Math: S("E,PI,Tau"),
    DateTime: S("MaxValue,MinValue,UnixEpoch,Now,Today,UtcNow,Year,Month,Day,Hour,Minute,Second,Millisecond,Microsecond,Nanosecond,Date,TimeOfDay,DayOfWeek,DayOfYear,Ticks,Kind"),
    TimeSpan: S("MaxValue,MinValue,Zero,TicksPerDay,TicksPerHour,TicksPerMinute,TicksPerSecond,TicksPerMillisecond,TicksPerMicrosecond,Days,Hours,Minutes,Seconds,Milliseconds,Microseconds,Nanoseconds,TotalDays,TotalHours,TotalMinutes,TotalSeconds,TotalMilliseconds,TotalMicroseconds,TotalNanoseconds,Ticks"),
    Console: S("BackgroundColor,BufferHeight,BufferWidth,CapsLock,CursorLeft,CursorSize,CursorTop,CursorVisible,Error,ForegroundColor,In,InputEncoding,IsErrorRedirected,IsInputRedirected,IsOutputRedirected,KeyAvailable,LargestWindowHeight,LargestWindowWidth,NumberLock,Out,OutputEncoding,Title,TreatControlCAsInput,WindowHeight,WindowLeft,WindowTop,WindowWidth"),
    CultureInfo: S("CurrentCulture,CurrentUICulture,DefaultThreadCurrentCulture,DefaultThreadCurrentUICulture,InstalledUICulture,InvariantCulture,Calendar,CompareInfo,CultureTypes,DateTimeFormat,DisplayName,EnglishName,IetfLanguageTag,IsNeutralCulture,KeyboardLayoutId,LCID,Name,NativeName,NumberFormat,Parent,TextInfo,ThreeLetterISOLanguageName,ThreeLetterWindowsLanguageName,TwoLetterISOLanguageName,UseUserOverride"),
  };
})();
// 非呼び出しメンバーアクセスで、その名前が型に実在しないと判定
// できる場合に正規型名を返し、実在する（または判定対象外の型の）
// 場合は null を返す。c-family のメンバー読み取りから使う。
// 実在するがモデル未収録の名前は null 側へ倒し、従来の未対応停止
// を維持する（バッチ97 XSEM-01 の実在名表ゲートと同じ作法）。
export function advancedNonCallMissingCanon(typeName, memberName) {
  const canon = TYPE_ALIASES[typeName] ?? typeName;
  const real = REAL_MEMBER_METHODS[canon];
  if (!real) return null;
  if (real.all.has(memberName)) return null;
  const nm = NON_METHOD_MEMBERS[canon];
  if (nm && nm.has(memberName)) return null;
  return canon;
}

// ================= 共通ユーティリティ =================
function isUnk(H, v) {
  // 修正バッチ57：advancedIndexRead／Write は c-family から fail だけ
  // の最小 H で呼ばれるため、H.isUnknown が無い場合は contract.js
  // の正規の判定で代替する。
  if (typeof H?.isUnknown === "function") return H.isUnknown(v) || (v && typeof v === "object" && v.kind === "uninitialized");
  return contractIsUnknown(v) || (v && typeof v === "object" && v.kind === "uninitialized") === true;
}
// === 修正バッチ57（XSEM-R14-02／CFAM-CS-R14-01・02）：未確定の深い検査 ===
// コレクションの要素・Dictionary のキー／値・StringBuilder の内容まで
// 含めて未確定が潜んでいないかを見る。トップレベルの値だけを見る
// anyUnknown では、配列要素が未確定の String.Join／Concat が要素を
// "[object Object]" へ文字列化して漏らしていた。
function anyUnkValue(H, v) {
  if (isUnk(H, v)) return true;
  if (Array.isArray(v)) {
    if (v.__unkColl) return true;
    if (v.__adv === "Dictionary")
      return v.some((e) => e && (anyUnkValue(H, e.Key) || anyUnkValue(H, e.Value)));
    return v.some((el) => anyUnkValue(H, el));
  }
  if (v && typeof v === "object") {
    if (v.__adv === "StringBuilder") return !!v.__unk;
    if (v.__adv === "KeyValuePair") return anyUnkValue(H, v.Key) || anyUnkValue(H, v.Value);
    if (v.__adv === "ReadOnlyList") return anyUnkValue(H, v.__src);
  }
  return false;
}
function hasUnkElem(H, arr) {
  return Array.isArray(arr) && arr.some((el) => isUnk(H, el));
}
// コレクションの状態自体が未確定になったことを印付ける（StringBuilder
// の __unk と同じ作法）。要素は未確定値へ置き換え、Count／Capacity も
// 未確定値にして、後続の読み取りが古い具体値を返さないようにする。
// 以後のメソッド呼び出しは各ハンドラ冒頭の __unkColl 検査が未確定を
// 返し、Clear だけが確定状態へ戻す。
function markCollUnknown(H, coll, cause) {
  if (!coll || typeof coll !== "object" || !Array.isArray(coll)) return;
  coll.__unkColl = true;
  if (coll.__adv === "Dictionary") {
    for (let i = 0; i < coll.length; i++) {
      const e = coll[i];
      if (!e) continue;
      if (!isUnk(H, e.Key)) e.Key = derivedUnknown("未確定のキー", e.Key, cause);
      if (!isUnk(H, e.Value)) e.Value = derivedUnknown("未確定の値", e.Value, cause);
    }
  } else {
    for (let i = 0; i < coll.length; i++)
      if (!isUnk(H, coll[i])) coll[i] = derivedUnknown("未確定のコレクション要素", coll[i], cause);
  }
  if ("Count" in coll) coll.Count = derivedUnknown("未確定のコレクションの要素数", cause);
  if ("Capacity" in coll) coll.Capacity = derivedUnknown("未確定のコレクションの容量", cause);
}
// === 修正バッチ61（統合裁定2＝XSEM-R18-01／CFAM-CS-R18-01）：
// 実体化されたコレクションの「個数」が未確定かどうか（要素の未確定
// とは別軸）。物理要素は空〜部分的にしか存在しないため、要素列だけ
// を見て列挙・文字列化すると空へ具体化する。列挙・表示・スナップ
// ショットの各表面は、要素を見る前にこの判定で個数の未確定を拾う。
// advancedConstruct 内の同名判定（H 依存）と同じ規則を、H を持たない
// 呼び出し元（c-family の foreach／最終状態表示）からも使える形で
// 公開する。同一性セマンティクスには触れない。
export function advancedCollCountUnknown(v) {
  if (!v || typeof v !== "object") return false;
  if (v.__unkColl) return true;
  if (Array.isArray(v) && (contractIsUnknown(v.Count) || contractIsUnknown(v.Length))) return true;
  if (v.__adv === "ReadOnlyList") return advancedCollCountUnknown(v.__src);
  return false;
}
// CFAM-CS-R16-02／03・XSEM-R16-02（修正バッチ59）：未確定キーを
// 実際に登録した辞書の状態未確定化。要素自体は保持し（コピー構築・
// Keys／Values ビューで脱落させない）、Count だけを未確定にする。
// Keys／Values は登録済みエントリから再構築し、エントリが2件以上
// ある場合だけビュー側の Count も未確定にする（1件だけなら要素数
// は決定的に正しい）。
function markDictUnknown(H, dict, cause) {
  markCollUnknown(H, dict, cause);
  syncDict(dict);
  if (dictEntries(dict).length >= 2) {
    markCollUnknown(H, dict.Keys, cause);
    markCollUnknown(H, dict.Values, cause);
  }
}
// XSEM-R17-01 スイープ派生（修正バッチ60）：件数が変わり得る操作
// （未確定キーと衝突し得る Remove／TryAdd）を状態未確定の辞書へ
// 行った後は、生存エントリが1件でも Keys／Values の要素数は
// 決定的でなくなる（削除されれば 0 件、追加されれば 2 件になり
// 得る）。物理エントリは変えず、ビュー側の Count だけを未確定に
// する（d.Count は __unkColl のため元々未確定で、表面間矛盾の
// 解消が目的）。
function markDictViewsUnknown(H, dict, cause) {
  syncDict(dict);
  for (const view of [dict.Keys, dict.Values]) {
    view.__unkColl = true;
    for (let i = 0; i < view.length; i++)
      if (!isUnk(H, view[i])) view[i] = derivedUnknown("未確定のコレクション要素", view[i], cause);
    view.Count = derivedUnknown("未確定のコレクションの要素数", cause);
    if ("Capacity" in view) view.Capacity = derivedUnknown("未確定のコレクションの容量", cause);
  }
}
// 要素列に対する検索の未確定判定。確定一致が未確定要素より前にあれば
// その結果は確定する。未確定要素・未確定の検索値が先に現れる場合は
// 一致し得るため結果は未確定になる。
function searchColl(H, arr, target) {
  let pending = isUnk(H, target) && arr.length > 0;
  for (let i = 0; i < arr.length; i++) {
    // XSEM-R16-02（修正バッチ59）：同一同一性の未確定要素は、それ
    // より前に別の未確定要素が無ければ決定的に一致する（Keys に
    // 追加した当のキー自身の Contains が False に化けていた）。
    if (arr[i] === target && isUnk(H, target) && !arr.slice(0, i).some((e) => isUnk(H, e))) return { index: i };
    if (!pending && valueEquals(arr[i], target)) return { index: i };
    if (isUnk(H, arr[i])) pending = true;
  }
  return pending ? { unknown: true } : { index: -1 };
}
function searchCollLast(H, arr, target) {
  let pending = isUnk(H, target) && arr.length > 0;
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] === target && isUnk(H, target) && !arr.slice(i + 1).some((e) => isUnk(H, e))) return { index: i };
    if (!pending && valueEquals(arr[i], target)) return { index: i };
    if (isUnk(H, arr[i])) pending = true;
  }
  return pending ? { unknown: true } : { index: -1 };
}
function cultureCompare(a, b) {
  if (a === b) return 0;
  if (a === null || a === undefined) return -1;
  if (b === null || b === undefined) return 1;
  // CS-R10-19：モデルのカルチャは ja-JP 固定。en-US 照合では
  // ひらがな／カタカナが別文字として比較され、.NET（ICU・ja-JP）
  // の等価判定（String.Compare("あ", "ア") == 0）と乖離していた。
  const r = String(a).localeCompare(String(b), "ja-JP");
  return r < 0 ? -1 : r > 0 ? 1 : 0;
}
function valueEquals(a, b) {
  if (typeof a === "number" && typeof b === "number")
    return a === b || (Number.isNaN(a) && Number.isNaN(b));
  // === 拡張フェーズ3 ブロックY2（C#）：decimal／正確値／Type／CultureInfo の等価性 ===
  if (isDecimal(a) || isDecimal(b)) {
    const da = isDecimal(a) ? a : typeof a === "number" && Number.isInteger(a) ? makeDecimal(BigInt(a), 0) : isInt64Exact(a) ? makeDecimal(a.__big, 0) : null;
    const db = isDecimal(b) ? b : typeof b === "number" && Number.isInteger(b) ? makeDecimal(BigInt(b), 0) : isInt64Exact(b) ? makeDecimal(b.__big, 0) : null;
    if (da && db) return decCompare(da, db) === 0;
    return false;
  }
  if (isInt64Exact(a) || isInt64Exact(b)) {
    const ba = isInt64Exact(a) ? a.__big : typeof a === "number" && Number.isInteger(a) ? BigInt(a) : null;
    const bb = isInt64Exact(b) ? b.__big : typeof b === "number" && Number.isInteger(b) ? BigInt(b) : null;
    if (ba !== null && bb !== null) return ba === bb;
    return false;
  }
  if (a?.__adv === "Type" && b?.__adv === "Type")
    return a.__sys === b.__sys && a.__suffix === b.__suffix;
  if (a?.__adv === "CultureInfo" && b?.__adv === "CultureInfo")
    return a.__name === b.__name;
  if (a && b && typeof a === "object" && typeof b === "object") {
    if (a.__adv === "DateTime" && b.__adv === "DateTime") return compareDateTimeExact(a, b) === 0;
    if (a.__adv === "TimeSpan" && b.__adv === "TimeSpan") return tsCmp(a, b) === 0;
    // 修正バッチ90（F15-FX／G05-F15-01）：EnumValue は型と基底値で
    // 等価（実 .NET の enum 等値）。従来は参照同一性に落ち、配列
    // 既定要素の実体化（VCS-01）で要素ごとに別オブジェクトになる
    // ため Distinct／Union／GroupBy 等の同一性消費者が届かなかった。
    if (a.__adv === "EnumValue" && b.__adv === "EnumValue")
      return String(a.__enumType).toLowerCase() === String(b.__enumType).toLowerCase() && a.__value === b.__value;
    return a === b;
  }
  return a === b;
}
function compareValues(a, b) {
  if (typeof a === "number" && typeof b === "number") {
    if (Number.isNaN(a)) return Number.isNaN(b) ? 0 : -1;
    if (Number.isNaN(b)) return 1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === "string" && typeof b === "string") return cultureCompare(a, b);
  if (typeof a === "boolean" && typeof b === "boolean") return a === b ? 0 : a ? 1 : -1;
  if (a?.__adv === "DateTime" && b?.__adv === "DateTime")
    return compareDateTimeExact(a, b);
  if (a?.__adv === "TimeSpan" && b?.__adv === "TimeSpan")
    return tsCmp(a, b);
  // === 拡張フェーズ3 ブロックY2（C#）：decimal／正確値の順序 ===
  if (isDecimal(a) && isDecimal(b)) return decCompare(a, b);
  if (isDecimal(a) && typeof b === "number" && Number.isInteger(b)) return decCompare(a, makeDecimal(BigInt(b), 0));
  if (isDecimal(b) && typeof a === "number" && Number.isInteger(a)) return decCompare(makeDecimal(BigInt(a), 0), b);
  if (isInt64Exact(a) && isInt64Exact(b)) return a.__big < b.__big ? -1 : a.__big > b.__big ? 1 : 0;
  if (isInt64Exact(a) && typeof b === "number" && Number.isInteger(b)) { const bb = BigInt(b); return a.__big < bb ? -1 : a.__big > bb ? 1 : 0; }
  if (isInt64Exact(b) && typeof a === "number" && Number.isInteger(a)) { const aa = BigInt(a); return aa < b.__big ? -1 : aa > b.__big ? 1 : 0; }
  return null; // 比較不能
}
// 修正バッチ89（F14-FX-01／VCS-01）：既知 enum のゼロ値の名前
// （実 .NET 8.0.428 の一次情報：各 enum の基底値0のメンバー名。
// CultureTypes は値0に名前が無いため ToString は "0" になる）。
// 従来は既定要素が null に化け、表示が "" になる誤値、.ToString()
// の虚偽 NullReference、(int) キャストの虚偽停止を起こしていた。
const CS_KNOWN_ENUM_ZERO89 = {
  DayOfWeek: "Sunday", ConsoleColor: "Black", StringComparison: "CurrentCulture",
  MidpointRounding: "ToEven", CultureTypes: "0", DateTimeKind: "Unspecified",
  StringSplitOptions: "None", NumberStyles: "None", DateTimeStyles: "None",
  CompareOptions: "None", UnicodeCategory: "UppercaseLetter",
};
export function makeEnumValue89(enumType, value, name) {
  return { __adv: "EnumValue", __enumType: enumType, __value: value, __name: name };
}
// 既知 enum 型名ならゼロ値の EnumValue を返す（生成経路の既定値
// 充填で c-family からも使う）。未知型名は null。
export function advancedEnumZeroValue(typeName) {
  if (typeof typeName !== "string") return null;
  const k = Object.keys(CS_KNOWN_ENUM_ZERO89).find(
    (x) => x.toLowerCase() === typeName.replace(/^System\./, "").toLowerCase(),
  );
  return k ? makeEnumValue89(k, 0, CS_KNOWN_ENUM_ZERO89[k]) : null;
}
function defaultOf(elemAlias) {
  if (typeof elemAlias === "string") {
    const zeroName = Object.keys(CS_KNOWN_ENUM_ZERO89).find(
      (k) => k.toLowerCase() === elemAlias.toLowerCase(),
    );
    if (zeroName) return makeEnumValue89(zeroName, 0, CS_KNOWN_ENUM_ZERO89[zeroName]);
  }
  if (["string", "String"].includes(elemAlias)) return null;
  if (elemAlias === "bool") return false;
  if (elemAlias === "char") return "\u0000";
  // Y2 仕上げ照合：sysToAlias は "dateTime"／"timeSpan" の形を返す
  // ため、大文字小文字を区別せず照合する（従来は DateTime／TimeSpan
  // 要素の既定値が null になっていた。実 .NET では default 値）。
  if (typeof elemAlias === "string" && elemAlias.toLowerCase() === "datetime") return makeDateTimeRaw(1, 1, 1, 0, 0, 0, 0);
  if (typeof elemAlias === "string" && elemAlias.toLowerCase() === "timespan") return makeTimeSpan(0, 0n);
  // Y2：decimal の既定値は 0（スケール0）。
  if (elemAlias === "decimal" || elemAlias === "Decimal") return makeDecimal(0n, 0);
  if (["int", "long", "short", "byte", "sbyte", "uint", "ulong", "ushort", "double", "float"].includes(elemAlias)) return 0;
  return null;
}
function elemAliasOf(H, arrNode, s, arrValue) {
  const shape = H.csArrayShape(arrNode, s, null);
  if (shape?.elem) return shape.elem;
  // CS-R10-05：生成側が付けた要素型タグ（__elemSys）も見る。空の
  // シーケンスでは値からの推定ができないため、タグが唯一の手がかり
  // になる（Where／Select 経由の *OrDefault の既定値が null に化けて
  // いた）。
  const taggedSys = elemSysOfValue(arrValue);
  if (taggedSys) return sysToAlias(taggedSys);
  if (Array.isArray(arrValue)) {
    for (const x of arrValue) {
      if (x === null || x === undefined) continue;
      if (typeof x === "string") return "string";
      if (typeof x === "boolean") return "bool";
      if (typeof x === "number") return Number.isInteger(x) ? "int" : "double";
      if (x?.__adv === "DateTime") return "DateTime";
      if (x?.__adv === "TimeSpan") return "TimeSpan";
      return null;
    }
  }
  return null;
}
function roundHalfEven(x, digits) {
  if (!Number.isFinite(x)) return x;
  const f = 10 ** digits;
  const y = x * f;
  if (Math.abs(y) > 2 ** 53) return x;
  const i = Math.floor(y);
  const diff = y - i;
  let r;
  if (diff > 0.5) r = i + 1;
  else if (diff < 0.5) r = i;
  else r = i % 2 === 0 ? i : i + 1;
  return r / f;
}
// CS-F07 処置：カスタム数値書式（0／# プレースホルダ、小数点、
// 桁区切り ,、パーセント % の組み合わせのみ対応）。規則は全て
// dotnet 8.0.428 実走で裏付けた：
//  - 丸めは最短10進桁に対する half-away-from-zero（2.5→3、0.125→0.13、
//    5.25→5.3。JS の toFixed や銀行丸めとは異なる）。
//  - % は出現回数だけ100倍し、位置（接頭／接尾）にそのまま出す。
//  - 整数部末尾の連続 , は1000ずつのスケーリング、それ以外の , は
//    桁区切りを有効化する（区切り位置自体は無視される）。
//  - 整数部の 0 は最小桁数のゼロ埋め（位置対応）、# は有意な桁だけ。
//    整数部が 0 で 0 プレースホルダが無ければ整数部は空になる。
//  - 小数部の # に対応する末尾 0 は省かれ、全て省かれたら小数点も出ない。
//  - NaN／Infinity は書式を無視して記号を返す。負号は桁がある場合だけ
//    先頭に付く（"#" での -0.4 は空文字列）。
function incrementDigitString(d) {
  const a = d.split("");
  let i = a.length - 1;
  while (i >= 0 && a[i] === "9") { a[i] = "0"; i--; }
  if (i < 0) return "1" + a.join("");
  a[i] = String(Number(a[i]) + 1);
  return a.join("");
}
function formatCustomNumeric(H, v, format, fail) {
  const unsupportedFmt = () =>
    fail(`カスタム数値書式 '${format}' は未対応です（対応しているのは 0／#／小数点／桁区切り／% の組み合わせだけです）`, "未対応");
  if (Number.isNaN(v)) return "NaN";
  if (v === Infinity) return "∞";
  if (v === -Infinity) return "-∞";
  const neg = v < 0 || Object.is(v, -0);
  const firstPh = format.search(/[0#]/);
  const lastPh = Math.max(format.lastIndexOf("0"), format.lastIndexOf("#"));
  let pctCount = 0, pctPrefix = "", pctSuffix = "";
  for (let i = 0; i < format.length; i++) {
    if (format[i] !== "%") continue;
    pctCount++;
    if (firstPh === -1 || i < firstPh) pctPrefix += "%";
    else if (i > lastPh) pctSuffix += "%";
    else unsupportedFmt(); // プレースホルダの間の % は範囲外
  }
  const dotAt = format.indexOf(".");
  if (dotAt >= 0 && format.indexOf(".", dotAt + 1) >= 0) unsupportedFmt();
  const intSection = dotAt >= 0 ? format.slice(0, dotAt) : format;
  const fracSection = dotAt >= 0 ? format.slice(dotAt + 1) : "";
  const intPh = [...intSection].filter((c) => c === "0" || c === "#");
  const fracPh = [...fracSection].filter((c) => c === "0" || c === "#");
  let scaling = 0;
  for (let i = intSection.length - 1; i >= 0 && intSection[i] === ","; i--) scaling++;
  const grouping = (scaling ? intSection.slice(0, -scaling) : intSection).includes(",");
  const fracLen = fracPh.length;
  // 最短10進桁（toExponential の最短表現）で |v| = digits × 10^e と表す。
  let digits, e;
  if (v === 0) { digits = "0"; e = 0; }
  else {
    const m = /^(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(Math.abs(v).toExponential());
    digits = ((m[1] + (m[2] || "")).replace(/0+$/, "") || "0");
    e = parseInt(m[3], 10) - (digits.length - 1);
  }
  // %（×100^回数）とスケーリング（÷1000^個数）を指数へ反映し、
  // 小数 fracLen 桁へ half-away-from-zero で丸める。
  const shift = e + 2 * pctCount - 3 * scaling + fracLen;
  let rounded;
  if (shift >= 0) rounded = digits + "0".repeat(shift);
  else {
    const cut = -shift;
    if (cut > digits.length) rounded = "0";
    else if (cut === digits.length) rounded = digits[0] >= "5" ? "1" : "0";
    else {
      const keep = digits.slice(0, digits.length - cut);
      rounded = digits[digits.length - cut] >= "5" ? incrementDigitString(keep) : keep;
    }
  }
  rounded = rounded.replace(/^0+(?=\d)/, "");
  let intDigits = rounded, fracDigits = "";
  if (fracLen > 0) {
    const padded = rounded.padStart(fracLen + 1, "0");
    intDigits = padded.slice(0, padded.length - fracLen).replace(/^0+(?=\d)/, "");
    fracDigits = padded.slice(padded.length - fracLen);
  }
  let intText;
  if (intPh.length === 0 && fracPh.length === 0) {
    intText = ""; // プレースホルダが全く無い書式は桁を出さない（dotnet 実測）
  } else if (intDigits === "0") {
    intText = intPh.map((p) => (p === "0" ? "0" : "")).join("");
  } else if (intDigits.length >= intPh.length) {
    intText = intDigits;
  } else {
    intText = intPh.slice(0, intPh.length - intDigits.length)
      .map((p) => (p === "0" ? "0" : "")).join("") + intDigits;
  }
  if (grouping && intText.length > 3)
    intText = intText.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  let fracEnd = fracDigits.length;
  while (fracEnd > 0 && fracPh[fracEnd - 1] === "#" && fracDigits[fracEnd - 1] === "0") fracEnd--;
  const fracText = fracDigits.slice(0, fracEnd);
  const hasDigits = intText !== "" || fracText !== "";
  return (neg && hasDigits ? "-" : "") + pctPrefix + intText +
    (fracText !== "" ? "." + fracText : "") + pctSuffix;
}
// 標準書式（F／N／P／E／G）の丸めは .NET の実測規則に従う：double の
// 正確な 10 進展開に対する half-to-even（0.125 の F2 は "0.12"、2.5 の
// F0 は "2"、3.5 の F0 は "4"）。JS の toFixed／toExponential は同点で
// away-from-zero になるため使えない。カスタム書式は別規則（最短桁への
// half-away-from-zero）で .NET 実測とも一致する（CS-F07）ため、
// formatCustomNumeric 側はこの規則に合わせない。
// また F／N／P の既定小数桁は ja-JP の NumberDecimalDigits = 3、
// P の形は PercentPositivePattern = 1（"n%"、空白なし）が正本
// （いずれも実 .NET（ja-JP）で実測。旧実装は不変文化圏の既定値
// 2 桁と "n %" を返していた）。
// 非有限値の描画はモデルカルチャ ja-JP の記号（実 .NET 8.0.428 の
// ja-JP 実測：全ての標準書式・カスタム書式で "∞"／"-∞"／"NaN" を
// 返し、P でも "%" は付かない）。旧実装は String(v) の
// "Infinity"／"-Infinity" を返していた。
function csNonFiniteText(v) {
  if (Number.isNaN(v)) return "NaN";
  return v > 0 ? "∞" : "-∞";
}
function csExactDigits(v) {
  // 有限の非ゼロ double |v| の正確な 10 進展開。|v| = digits × 10^e10。
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, Math.abs(v));
  const hi = buf.getUint32(0), lo = buf.getUint32(4);
  const expBits = (hi >>> 20) & 0x7ff;
  let mant, e2;
  if (expBits === 0) { mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo); e2 = -1074; }
  else { mant = ((BigInt(hi & 0xfffff) | 0x100000n) << 32n) | BigInt(lo); e2 = expBits - 1075; }
  let digits, e10;
  if (e2 >= 0) { digits = (mant << BigInt(e2)).toString(); e10 = 0; }
  else { digits = (mant * 5n ** BigInt(-e2)).toString(); e10 = e2; }
  const tz = /0+$/.exec(digits);
  if (tz && tz[0].length < digits.length) { e10 += tz[0].length; digits = digits.slice(0, digits.length - tz[0].length); }
  return { digits, e10 };
}
function csRoundSig(digits, p) {
  // 有効数字 p 桁への half-to-even。桁上がりすると p+1 桁を返す。
  if (digits.length <= p) return digits;
  const keep = digits.slice(0, p), dropped = digits.slice(p);
  let up;
  if (dropped[0] !== "5") up = dropped[0] > "5";
  else up = /[1-9]/.test(dropped.slice(1)) || keep.charCodeAt(keep.length - 1) % 2 === 1;
  return up ? incrementDigitString(keep) : keep;
}
function csFixedText(v, frac, group, scaleShift = 0) {
  // double を小数 frac 桁の固定表記へ（half-to-even、ja-JP 桁区切り任意）。
  // scaleShift は正確な10進展開のまま指数だけをずらす（P 書式の
  // ×100。double のまま v*100 すると 0.995 のような値で正確な展開が
  // 壊れ、実 .NET と丸めが食い違う）。
  if (!Number.isFinite(v)) return csNonFiniteText(v);
  const neg = v < 0 || Object.is(v, -0);
  const num = Math.abs(v);
  let scaled; // 丸め後の値 = scaled × 10^-frac となる整数文字列
  if (num === 0) scaled = "0";
  else {
    const { digits, e10 } = csExactDigits(num);
    const shift = e10 + scaleShift + frac;
    if (shift >= 0) scaled = digits + "0".repeat(shift);
    else {
      const cut = -shift;
      if (cut > digits.length) scaled = "0";
      else if (cut === digits.length) {
        scaled = (digits[0] > "5" || (digits[0] === "5" && /[1-9]/.test(digits.slice(1)))) ? "1" : "0";
      } else {
        const keep = digits.slice(0, digits.length - cut);
        const dropped = digits.slice(digits.length - cut);
        let up;
        if (dropped[0] !== "5") up = dropped[0] > "5";
        else up = /[1-9]/.test(dropped.slice(1)) || keep.charCodeAt(keep.length - 1) % 2 === 1;
        scaled = up ? incrementDigitString(keep) : keep;
      }
    }
  }
  let ip, fp = "";
  if (frac > 0) {
    const padded = scaled.padStart(frac + 1, "0");
    ip = padded.slice(0, padded.length - frac).replace(/^0+(?=\d)/, "");
    fp = padded.slice(padded.length - frac);
  } else ip = scaled.replace(/^0+(?=\d)/, "");
  if (group) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (neg ? "-" : "") + ip + (frac > 0 ? "." + fp : "");
}
function csSciText(v, frac, lower) {
  // E 書式：仮数部小数 frac 桁、指数は符号つき 3 桁（.NET 実測どおり）。
  if (!Number.isFinite(v)) return csNonFiniteText(v);
  const neg = v < 0 || Object.is(v, -0);
  const num = Math.abs(v);
  let mant, exp = 0;
  if (num === 0) {
    mant = "0" + (frac > 0 ? "." + "0".repeat(frac) : "");
  } else {
    const { digits, e10 } = csExactDigits(num);
    exp = digits.length - 1 + e10;
    let sig = csRoundSig(digits, frac + 1);
    if (sig.length > frac + 1) { sig = sig.slice(0, frac + 1); exp += 1; }
    sig = sig.padEnd(frac + 1, "0");
    mant = frac > 0 ? sig[0] + "." + sig.slice(1) : sig[0];
  }
  return (neg ? "-" : "") + mant + (lower ? "e" : "E") +
    (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(3, "0");
}
function csGeneralText(v, p, lower) {
  // G 書式（精度 p ≥ 1）：有効数字 p 桁へ half-to-even で丸め、丸め後の
  // 指数が p 以上または -4 未満なら科学表記、それ以外は固定表記。
  // いずれも末尾ゼロは省く（.NET 実測：G5 の π は "3.1416"、
  // G3 の 123456 は "1.23E+05"、G17 の 0.1 は "0.10000000000000001"）。
  if (!Number.isFinite(v)) return csNonFiniteText(v);
  const neg = v < 0 || Object.is(v, -0);
  const num = Math.abs(v);
  if (num === 0) return neg ? "-0" : "0";
  const { digits, e10 } = csExactDigits(num);
  let exp = digits.length - 1 + e10;
  let sig = csRoundSig(digits, p);
  if (sig.length > p) { sig = sig.slice(0, p); exp += 1; }
  sig = sig.replace(/0+$/, "") || "0";
  let out;
  if (exp >= p || exp < -4) {
    out = sig.length > 1 ? sig[0] + "." + sig.slice(1) : sig;
    out += (lower ? "e" : "E") + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(2, "0");
  } else if (exp >= 0) {
    const ip = sig.length > exp + 1 ? sig.slice(0, exp + 1) : sig.padEnd(exp + 1, "0");
    const fp = sig.length > exp + 1 ? sig.slice(exp + 1) : "";
    out = fp ? ip + "." + fp : ip;
  } else {
    out = "0." + "0".repeat(-exp - 1) + sig;
  }
  return (neg ? "-" : "") + out;
}
// .NET 書式指定（F/D/X/E/G/N/P/R/C）による数値書式。C（通貨）は
// モデル固定カルチャ ja-JP の規約で実装する（decimal 側 decFormat と
// 同じ規則。第5試行で是正：従来は「カルチャ依存」を理由に停止して
// いたが、モデル裁定は ja-JP 固定であり不整合だった）。
// typeName は引数式の静的型（string.Format
// 経由で H.typeOf から渡る）。X の幅・float／double の区別・整数専用
// 書式の拒否は静的型で決まる（実 .NET 8.0.428 の ja-JP 実測）。
const FORMAT_INT_BITS = { sbyte: 8, byte: 8, short: 16, ushort: 16, int: 32, uint: 32, long: 64, ulong: 64 };
function formatNumeric(H, v, format, fail, typeName) {
  if (format === undefined || format === null || format === "") {
    if (typeof v !== "number") return String(v);
    if (typeName === "float") return H.csFloatText(v);
    if (typeName === "double" || !Number.isInteger(v)) return H.csDoubleText(v);
    return Object.is(v, -0) ? "-0" : String(v);
  }
  // CS-F07：0／#／.／,／% だけで構成される書式はカスタム数値書式として処理する。
  if (/^[0#.,%]+$/.test(format)) return formatCustomNumeric(H, v, format, fail);
  const m = /^([a-zA-Z])(\d*)$/.exec(format.trim());
  if (!m)
    fail(`書式 '${format}' は未対応です（対応しているのは標準書式指定と、0／#／小数点／桁区切り／% のカスタム書式だけです）`, "未対応");
  const spec = m[1].toUpperCase();
  const digits = m[2] === "" ? null : parseInt(m[2], 10);
  const isIntegerValued = typeof v === "number";
  if (!isIntegerValued) fail("数値でない値に数値書式は使えません", "FormatException");
  // 非有限値は書式によらずカルチャ記号（P でも "%" は付かない）。
  if (!Number.isFinite(v) && (spec === "F" || spec === "N" || spec === "P" || spec === "E" || spec === "G"))
    return csNonFiniteText(v);
  switch (spec) {
    case "F":
      return csFixedText(v, digits ?? 3, false);
    case "N":
      return csFixedText(v, digits ?? 3, true);
    case "P":
      // ×100 は正確な10進展開の指数シフトで行い、桁区切りも入る
      // （実 .NET 実測：0.995 の P0 は "99%"、123.4567 の P2 は
      // "12,345.67%"。旧実装は double の v*100 と区切りなし）。
      return csFixedText(v, digits ?? 3, true, 2) + "%";
    case "R": case "r":
      // R は精度指定を無視し最短往復表記を返す（実 .NET 実測で
      // 既定表示と全数一致）。float は float の最短表記を使う。
      return typeName === "float" ? H.csFloatText(v) : H.csDoubleText(v);
    case "D": {
      if (!Number.isInteger(v) || typeName === "double" || typeName === "float")
        fail("D 書式は整数専用です", "FormatException");
      const d = digits ?? 0;
      const neg = v < 0;
      let t = String(Math.abs(v));
      if (t.length < d) t = "0".repeat(d - t.length) + t;
      return (neg ? "-" : "") + t;
    }
    case "X": case "x": {
      if (!Number.isInteger(v) || typeName === "double" || typeName === "float")
        fail("X 書式は整数専用です", "FormatException");
      // 負数の16進は静的型のビット幅の2の補数（実 .NET 実測：
      // sbyte -1 は "FF"、short -1 は "FFFF"、long -1 は16桁）。
      const width = FORMAT_INT_BITS[typeName] ??
        (!Number.isSafeInteger(v) || Math.abs(v) > 4294967295 ? 64 : 32);
      let hex = BigInt.asUintN(width, BigInt(v)).toString(16);
      if (m[1] === "X") hex = hex.toUpperCase();
      const d = digits ?? 0;
      if (hex.length < d) hex = "0".repeat(d - hex.length) + hex;
      return hex;
    }
    case "E": case "e":
      return csSciText(v, digits ?? 6, m[1] === "e");
    case "G": case "g":
      if (digits === null || digits === 0)
        return typeName === "float" ? H.csFloatText(v) : H.csDoubleText(v);
      return csGeneralText(v, digits, m[1] === "g");
    case "C": {
      // 第5試行で是正：通貨もモデル固定カルチャ ja-JP の規約で実装する
      // （decimal 側 decFormat と同じ規則：記号 ￥、既定小数桁 0、負数は
      // -￥…。実 .NET 8.0.428 ja-JP 実測：1234.56 → "￥1,235"、
      // -1234.56 → "-￥1,235"、1234（int）→ "￥1,234"、
      // 1234.5 → "￥1,234"（正確な2進展開への half-to-even））。
      // double は丸めて 0 でも負号を保つ（実測：-0.004 の C2 は
      // "-￥0.00"。decimal 側が符号を落とすのとは非対称で実測どおり）。
      // 非有限値は記号のみ（実測：∞ の C は "∞"、NaN は "NaN"）。
      // 従来は「カルチャ依存」を理由に停止していたが、モデル裁定は
      // ja-JP 固定であり、decimal 経路だけが実装済みという不整合は
      // 虚偽原因の停止だった（第4試行の文化残滓是正と同根）。
      if (!Number.isFinite(v)) return csNonFiniteText(v);
      const body = csFixedText(v, digits ?? 0, true);
      return body.startsWith("-") ? "-￥" + body.slice(1) : "￥" + body;
    }
    default:
      fail(`書式指定 '${format}' は未対応です`, "FormatException");
  }
  return String(v);
}
// __adv 値の既定 ToString 表示（表示修正の正本。c-family.js の
// transformDisplay／Console.WriteLine／文字列連結からも共有する）。
// DateTime は引数なし ToString（"G" 相当：モデル固定カルチャ ja-JP の
// "yyyy/MM/dd H:mm:ss"）、
// TimeSpan は "c" 書式、List／HashSet はジェネリック型名を返す。
// 書式化は既存の dateTimeToString／timeSpanToString を再利用し、
// __adv を持たない値・対象外の種別には null を返す。
export function advancedValueText(value) {
  if (!value || typeof value !== "object") return null;
  switch (value.__adv) {
    case "DateTime": return dateTimeToString(value, null, null);
    case "TimeSpan": return timeSpanToString(value, null, null);
    case "List": return `System.Collections.Generic.List\`1[System.${value.__elem || "Object"}]`;
    case "HashSet": return `System.Collections.Generic.HashSet\`1[System.${value.__elem || "Object"}]`;
    // === 拡張フェーズ2 ブロックX7（C#）：生成経路の値表示（ここから） ===
    case "Queue": return `System.Collections.Generic.Queue\`1[System.${value.__elem || "Object"}]`;
    case "Stack": return `System.Collections.Generic.Stack\`1[System.${value.__elem || "Object"}]`;
    case "Dictionary": return `System.Collections.Generic.Dictionary\`2[System.${value.__keyElem || "Object"},System.${value.__valElem || "Object"}]`;
    // CFAM-CS-R16-08（修正バッチ59）：内容が未確定の StringBuilder の
    // 直接表示（WriteLine／Write／補間）は ToString() と同一でなけれ
    // ばならず、具体部分だけを返して未知内容を脱落させてはいけない。
    case "StringBuilder": return value.__unk ? derivedUnknown("未確定の StringBuilder の内容", value.__lenBase ?? value) : value.__str;
    // XSEM-R17-02（修正バッチ60）：未確定のキー／値を含む対を文字列化
    // すると、未確定値の JS 既定文字列表現（"[object Object]"）が
    // 焼き込まれて最終状態表示へ漏れる。対の表示自体を未確定として
    // 伝播させる（StringBuilder の未確定内容と同じ作法）。辞書の最終
    // 状態はエントリごとのこの表示で組み立てられるため、表示側で
    // はなく対の文字列化の根で止める。
    case "KeyValuePair":
      if (anyUnkValue({}, value)) return derivedUnknown("未確定のキーまたは値を含む対", value.Key, value.Value);
      return `[${csScalarText(value.Key)}, ${csScalarText(value.Value)}]`;
    case "ReadOnlyList": return `System.Collections.ObjectModel.ReadOnlyCollection\`1[System.${value.__src?.__elem || "Object"}]`;
    // === 拡張フェーズ2 ブロックX7（C#）：生成経路の値表示（ここまで） ===
    // === 拡張フェーズ3 ブロックY2（C#）：新しい値の表示（ここから） ===
    case "Decimal": return decToString(value);
    case "EnumValue": return value.__name;
    case "Int64": return value.__big.toString();
    case "Type": return value.FullName;
    case "CultureInfo": return value.Name;
    case "DateTimeFormatInfo": return "System.Globalization.DateTimeFormatInfo";
    case "NumberFormatInfo": return "System.Globalization.NumberFormatInfo";
    case "OrderedEnumerable": return `System.Linq.OrderedEnumerable\`2[System.${value.__elemSys || "Object"},System.${value.__keySysList?.[0] || "Object"}]`;
    case "Grouping": return `System.Linq.Grouping\`2[System.${value.__keySys || "Object"},System.${value.__elemSys || "Object"}]`;
    case "Lookup": return `System.Linq.Lookup\`2[System.${value.__keySys || "Object"},System.${value.__elemSys || "Object"}]`;
    // === 拡張フェーズ3 ブロックY2（C#）：新しい値の表示（ここまで） ===
    default: return null;
  }
}
// KeyValuePair 表示用のスカラー文字列化（ToString の規則：null は空、
// bool は True／False、文字列はそのまま、数値は通常表記）。
function csScalarText(v) {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  const t = advancedValueText(v);
  return t !== null ? t : String(v);
}
// 値の .NET 式文字列化（Concat／Format／Console.Write 等で共有）
function csToString(H, v, argNode, s) {
  if (v === null || v === undefined) return "";
  // Y2 仕上げ照合：ラムダ式に文字列への変換はない（実 C# はコンパイル
  // エラー）。内部表現（"[object Object]"）を漏らさず名指しで止める。
  if (v?.__adv === "Lambda")
    throw new PracticeError("ラムダ式は文字列へ変換できません（デリゲート型への変換が必要です）", argNode?.line ?? 1, "CompileError");
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "string") return v;
  if (typeof v === "number") {
    const t = argNode ? H.typeOf(argNode, s) : "int";
    if (t === "float") return H.csFloatText(v);
    if (t === "double" || !Number.isInteger(v)) return H.csDoubleText(v);
    return Object.is(v, -0) ? "-0" : String(v);
  }
  const advText = advancedValueText(v);
  if (advText !== null) return advText;
  if (Array.isArray(v)) {
    return H.csArrayTypeName(argNode, v, s, argNode ? H.typeOf(argNode, s) : null) ?? "System.Object[]";
  }
  if (v?.__class) return v.__class;
  return String(v);
}
// === 修正バッチ57（XSEM-R14-03）：書式文字列だけの検証 ===
// 引数に未確定値があっても、書式文字列が具体的であればプレース
// ホルダの対応・インデックス範囲は値に依存せず検証できる。
// stringFormat 本体と同じ規則・文言で走査だけを行う。
function validateFormatString(fmt, argc, fail) {
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c === "{") {
      if (fmt[i + 1] === "{") { i++; continue; }
      const close = fmt.indexOf("}", i);
      if (close < 0) fail("書式文字列の '{' に対応する '}' がありません", "FormatException");
      const inner = fmt.slice(i + 1, close);
      const m = /^(\d+)\s*(?:,\s*(-?\d+)\s*)?(?::([\s\S]*))?$/.exec(inner);
      if (!m) fail(`書式項目 '{${inner}}' が正しくありません`, "FormatException");
      if (parseInt(m[1], 10) >= argc) fail("書式インデックスが引数の範囲外です", "FormatException");
      i = close;
      continue;
    }
    if (c === "}") {
      if (fmt[i + 1] === "}") { i++; continue; }
      fail("書式文字列に単独の '}' があります", "FormatException");
    }
  }
}
// XSEM-R17-03（修正バッチ60）：未確定引数に対する書式指定の値非依存
// 検証。静的型が数値／decimal／DateTime／TimeSpan と確定している場合
// だけ、具体値の書式化経路にダミー値を渡して検証の失敗（未対応書式・
// 整数専用書式の型不一致等）をそのまま通す。string／bool／object 等は
// 実 .NET でも書式指定が無視される（IFormattable でない）ため検証
// しない。具体値での結果と食い違う検証は行わない。
function validateFormatSpecForUnknown(H, spec, typeName, fail) {
  const t = String(typeName || "").replace(/^System\./, "");
  const lower = t.toLowerCase();
  if (["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double"].includes(lower)) {
    formatNumeric(H, 0, spec, fail, lower);
  } else if (lower === "decimal") {
    decFormat(makeDecimal(0n, 0), spec, fail, (what) => fail(`${what} は未対応です`, "未対応"));
  } else if (lower === "datetime") {
    dateTimeToString(makeDateTimeRaw(1, 1, 1, 0, 0, 0, 0), spec, fail);
  } else if (lower === "timespan") {
    timeSpanToString(makeTimeSpan(0, 0n), spec, fail);
  }
}
// XSEM-R17-03（修正バッチ60）：Format／AppendFormat の呼び出し側は
// 未確定引数があると stringFormat 本体へ進まずに短絡するため、本体
// 内の検証だけでは届かない。書式項目を走査し、未確定の引数に対応
// する書式指定だけを値非依存に検証する（具体引数は本体が検証する）。
function validateFormatSpecsForUnknownArgs(H, fmt, argVals, argNodes, s, fail) {
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c === "{") {
      if (fmt[i + 1] === "{") { i++; continue; }
      const close = fmt.indexOf("}", i);
      if (close < 0) return; // 波括弧の検証は validateFormatString が担う
      const inner = fmt.slice(i + 1, close);
      const m = /^(\d+)\s*(?:,\s*(-?\d+)\s*)?(?::([\s\S]*))?$/.exec(inner);
      if (m && m[3] !== undefined) {
        const idx = parseInt(m[1], 10);
        if (idx < argVals.length && isUnk(H, argVals[idx]))
          validateFormatSpecForUnknown(H, m[3], argNodes?.[idx] ? H.typeOf(argNodes[idx], s) : undefined, fail);
      }
      i = close;
      continue;
    }
    if (c === "}" && fmt[i + 1] === "}") i++;
  }
}
function stringFormat(H, fmt, argVals, argNodes, s, fail) {
  let out = "";
  for (let i = 0; i < fmt.length; i++) {
    const c = fmt[i];
    if (c === "{") {
      if (fmt[i + 1] === "{") { out += "{"; i++; continue; }
      const close = fmt.indexOf("}", i);
      if (close < 0) fail("書式文字列の '{' に対応する '}' がありません", "FormatException");
      const inner = fmt.slice(i + 1, close);
      const m = /^(\d+)\s*(?:,\s*(-?\d+)\s*)?(?::([\s\S]*))?$/.exec(inner);
      if (!m) fail(`書式項目 '{${inner}}' が正しくありません`, "FormatException");
      const idx = parseInt(m[1], 10);
      if (idx >= argVals.length) fail("書式インデックスが引数の範囲外です", "FormatException");
      const v = argVals[idx];
      const an = argNodes[idx];
      let text;
      // Y2 仕上げ照合：ラムダに文字列への変換はない（実 C# はコンパイル
      // エラー）。内部表現を文字列化して漏らさない。
      if (v?.__adv === "Lambda")
        fail("ラムダ式は文字列へ変換できません（デリゲート型への変換が必要です）", "CompileError");
      if (isUnk(H, v)) {
        // XSEM-R17-03（修正バッチ60）：書式指定の対応可否は引数の値に
        // 依存しないため、未確定でも具体引数と同じ検証を通す。従来は
        // 未確定の早期 return が検証より前にあり、"{0:ZZZ}" のような
        // 未対応書式が素通しになっていた（R16-06／R15-04 と同根の
        // 残存表面）。検証は静的型で決まる範囲だけを対象とし、結果
        // 自体は従来どおり未確定として伝播させる。
        if (m[3] !== undefined) validateFormatSpecForUnknown(H, m[3], an ? H.typeOf(an, s) : undefined, fail);
        return H.unknown("未確定の値を含む書式結果");
      }
      if (v?.__adv === "DateTime") text = dateTimeToString(v, m[3] ?? null, fail);
      else if (v?.__adv === "TimeSpan") text = timeSpanToString(v, m[3] ?? null, fail);
      // Y2：decimal の書式指定は decimal 専用の書式化（丸めは
      // away-from-zero）で処理する。
      else if (v?.__adv === "Decimal" && m[3] !== undefined)
        text = decFormat(v, m[3], fail, (what) => fail(`${what} は未対応です`, "未対応"));
      else if (typeof v === "number" && m[3] !== undefined)
        text = formatNumeric(H, v, m[3], fail, an ? H.typeOf(an, s) : undefined);
      else text = csToString(H, v, an, s);
      // 修正バッチ59（R16-08 同根）：未確定の内容を持つ値の文字列化
      // 結果が未確定値なら、書式結果全体も未確定として伝播させる
      // （"[object Object]" へ化かさない）。
      if (isUnk(H, text)) return H.unknown("未確定の値を含む書式結果");
      if (m[2] !== undefined) {
        const width = parseInt(m[2], 10);
        if (text.length < Math.abs(width))
          text = width > 0 ? " ".repeat(width - text.length) + text : text + " ".repeat(-width - text.length);
      }
      out += text;
      i = close;
      continue;
    }
    if (c === "}") {
      if (fmt[i + 1] === "}") { out += "}"; i++; continue; }
      fail("書式文字列に単独の '}' があります", "FormatException");
    }
    out += c;
  }
  return out;
}
// ================= Parse 系 =================
function parseInteger(text, typeName, fail) {
  if (text === null || text === undefined) fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = text.trim();
  if (!/^[+-]?\d+$/.test(t)) fail(`文字列 '${text}' は ${typeName} の形式ではありません`, "FormatException");
  const big = BigInt(t);
  const [min, max] = INT_RANGES[typeName];
  if (big < min || big > max) fail(`${typeName} の範囲外です`, "OverflowException");
  if (big > MAX_SAFE || big < -MAX_SAFE) return { big };
  return Number(big);
}
function parseDoubleValue(text, fail) {
  if (text === null || text === undefined) fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = text.trim();
  const lower = t.toLowerCase();
  const signless = lower.replace(/^[+-]/, "");
  if (signless === "nan") return NaN;
  // 無限大記号はモデルカルチャ ja-JP の "∞"（実 .NET 8.0.428 の
  // ja-JP 実測："Infinity" の綴りは FormatException、"∞"／"-∞" を受理）。
  if (signless === "∞") return lower.startsWith("-") ? -Infinity : Infinity;
  if (!/^[+-]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))
    fail(`文字列 '${text}' は数値の形式ではありません`, "FormatException");
  return Number(t.replace(/,/g, ""));
}
function parseBoolValue(text, fail) {
  if (text === null || text === undefined) fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = text.trim().toLowerCase();
  if (t === "true") return true;
  if (t === "false") return false;
  fail(`文字列 '${text}' は Boolean の形式ではありません`, "FormatException");
}

// ================= DateTime / TimeSpan 値表現 =================
// DateTime: { __adv:"DateTime", Year, Month, Day, Hour, Minute, Second,
//   Millisecond, DayOfYear, DayOfWeek(英語名), Kind:"Unspecified",
//   Date(真夜中の自分・循環参照), TimeOfDay(TimeSpan表現),
//   Ticks(未確定値), __keyMs(紀元からのミリ秒・比較/演算用) }
// TimeSpan: { __adv:"TimeSpan", Days..Milliseconds(符号付き成分),
//   TotalDays..TotalMilliseconds, Ticks }
const DOW_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
// 書式描画用の ja-JP 曜日名（DayOfWeek 列挙値の表示名は文化非依存で英語のまま。
// ここは ToString 書式の dddd／ddd トークン専用）。
const DOW_JA = ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"];
const DOW_JA_SHORT = ["日", "月", "火", "水", "木", "金", "土"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_SHORT = MONTH_NAMES.map((x) => x.slice(0, 3));
const DOW_SHORT = DOW_NAMES.map((x) => x.slice(0, 3));
function isLeap(y) { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0); }
function daysInMonth(y, m) { return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
function daysFromCivil(y, m, d) {
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}
function civilFromDays(z0) {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp + (mp < 10 ? 3 : -9);
  return [y + (m <= 2 ? 1 : 0), m, d];
}
function makeDateTimeRaw(y, mo, d, h, mi, se, msFloat) {
  const days = daysFromCivil(y, mo, d);
  const keyMs = days * 86400000 + h * 3600000 + mi * 60000 + se * 1000 + msFloat;
  const dow = (((days + 4) % 7) + 7) % 7;
  const msFrac = ((msFloat % 1000) + 1000) % 1000;
  // === 拡張フェーズ3 ブロックY2（C#）：Ticks の正確値（ここから） ===
  // 成分（日番号＋時刻成分＋ミリ秒端数）から BigInt で正確に組み立てる。
  // 実 .NET 8.0.428 実測：2026-01-02 → 639029088000000000、
  // .1234567 → 末尾 1234567 がそのまま乗る、MaxValue →
  // 3155378975999999999。安全整数を超える場合は正確値ラッパで返す。
  const ticksBig =
    (BigInt(days) + 719162n) * 864000000000n +
    BigInt(h * 3600 + mi * 60 + se) * 10000000n +
    BigInt(Math.round(msFrac * 10000));
  const obj = {
    __adv: "DateTime",
    Year: y, Month: mo, Day: d, Hour: h, Minute: mi, Second: se,
    Millisecond: Math.trunc(msFrac),
    DayOfYear: days - daysFromCivil(y, 1, 1) + 1,
    DayOfWeek: DOW_NAMES[dow],
    Kind: "Unspecified",
    Ticks: int64Value(ticksBig),
    __keyMs: keyMs,
    __msFrac: msFrac,
  };
  // === 拡張フェーズ3 ブロックY2（C#）：Ticks の正確値（ここまで） ===
  obj.TimeOfDay = makeTimeSpan(h * 3600000 + mi * 60000 + se * 1000 + msFloat, ticksBig % 864000000000n);
  if (h === 0 && mi === 0 && se === 0 && msFloat === 0) obj.Date = obj;
  else {
    const mid = makeDateTimeRaw(y, mo, d, 0, 0, 0, 0);
    obj.Date = mid;
  }
  return obj;
}
function dateTimeFromKeyMs(keyMs, fail) {
  const days = Math.floor(keyMs / 86400000);
  let rem = keyMs - days * 86400000;
  const [y, mo, d] = civilFromDays(days);
  if (y < 1 || y > 9999) fail("DateTime の範囲外です", "ArgumentOutOfRangeException");
  const h = Math.floor(rem / 3600000); rem -= h * 3600000;
  const mi = Math.floor(rem / 60000); rem -= mi * 60000;
  const se = Math.floor(rem / 1000); rem -= se * 1000;
  return makeDateTimeRaw(y, mo, d, h, mi, se, rem);
}
// === 収束ラウンド1（C#レーン）CSN-4／CSN-5／CSN-6 の根因修正（ここから） ===
// DateTime の __keyMs は倍精度ミリ秒のため、MaxValue（9999-12-31
// 23:59:59.9999999）のキーが 10000-01-01 00:00 へ丸め上がり、
// AddDays(0) が範囲外例外になったり AddDays(-1) の時刻成分が
// 00:00:00 に化けたりした。比較・加減は成分（日番号＋時刻ミリ秒）
// から正確に行う（__keyMs 自体は表示・従来経路のため温存する）。
function dateTimeTodMs(dt) {
  return dt.Hour * 3600000 + dt.Minute * 60000 + dt.Second * 1000 + dt.__msFrac;
}
function compareDateTimeExact(a, b) {
  const da = daysFromCivil(a.Year, a.Month, a.Day);
  const db = daysFromCivil(b.Year, b.Month, b.Day);
  if (da !== db) return da < db ? -1 : 1;
  const ta = dateTimeTodMs(a), tb = dateTimeTodMs(b);
  return ta < tb ? -1 : ta > tb ? 1 : 0;
}
function dateTimeDiffMs(a, b) {
  return (daysFromCivil(a.Year, a.Month, a.Day) - daysFromCivil(b.Year, b.Month, b.Day)) * 86400000
    + (dateTimeTodMs(a) - dateTimeTodMs(b));
}
function dateTimeAddMsExact(dt, ms, fail) {
  if (!Number.isFinite(ms)) fail("DateTime の範囲外です", "ArgumentOutOfRangeException");
  const combined = dateTimeTodMs(dt) + ms;
  const carry = Math.floor(combined / 86400000);
  let tod = combined - carry * 86400000;
  const days = daysFromCivil(dt.Year, dt.Month, dt.Day) + carry;
  const [y, mo, d] = civilFromDays(days);
  if (y < 1 || y > 9999) fail("DateTime の範囲外です", "ArgumentOutOfRangeException");
  // 9999-12-31 の時刻成分が MaxValue（23:59:59.9999999）を超えたら範囲外。
  // 1e-6 ミリ秒の余裕は、成分の再構成で生じる倍精度誤差（1ulp 未満）の吸収用。
  if (days === 2932896 && tod > 86399999.9999 + 1e-6)
    fail("DateTime の範囲外です", "ArgumentOutOfRangeException");
  const h = Math.floor(tod / 3600000); tod -= h * 3600000;
  const mi = Math.floor(tod / 60000); tod -= mi * 60000;
  const se = Math.floor(tod / 1000); tod -= se * 1000;
  return makeDateTimeRaw(y, mo, d, h, mi, se, tod);
}
// TimeSpan 演算の範囲検査。実 .NET の MaxValue は 922337203685477.5807
// ミリ秒で、加減乗除がこれを超えると OverflowException（dotnet 実測）。
// 倍精度モデルでは端数の丸めが最大で約 0.125 ミリ秒あるため、超過判定に
// 1 ミリ秒の余裕を持たせる（Parse した MaxValue 相当値の加算を誤判定しない）。
const TIMESPAN_LIMIT_MS = 922337203685477.5807;
function timeSpanChecked(totalMs, fail) {
  if (!Number.isFinite(totalMs) || Math.abs(totalMs) > TIMESPAN_LIMIT_MS + 1)
    fail("TimeSpan の範囲外です", "OverflowException");
  return makeTimeSpan(totalMs);
}
function advLabel(v) {
  if (v === null) return "null";
  if (v?.__adv) return v.__adv;
  return typeof v === "string" ? "string" : typeof v;
}
// C# の二項演算子（DateTime／TimeSpan）の実 .NET 意味論（CSN-5）。
// どちらかの被演算子が __adv 値のときだけ c-family の binary から呼ばれ、
// 対象外（null との比較など従来経路が正しいもの）は null を返す。
export function advancedBinaryOp(op, a, b, fail, lt, rt) {
  const advA = a?.__adv, advB = b?.__adv;
  // 修正バッチ91（FX-F16-01）：二項 == ／ != も enum 同一性の消費
  // 者であり、両辺が EnumValue の場合は valueEquals（型名＋基底
  // 値）で判定する。従来はゲート対象外で c-family 側の参照同一性
  // に落ち、別インスタンス同士の同値 enum が False になっていた
  // （Zip の result selector 内等。実 csc は True）。
  // 修正バッチ92（F17-FX-01／CP0-3）：静的型が object の被演算子
  // （(object) キャスト・object 変数）はボクシング済みであり、
  // == ／ != は実 C# どおり参照等値で判定する（実 Roslyn csc
  // 8.0.428 実測：(object)a == (object)b は別箱同士で False、
  // (object)DateTime／(object)decimal も False）。Type 値だけは
  // RuntimeType が型ごとに単一インスタンスであるため値等値
  // （valueEquals）が参照等値と一致し、対象外とする。片側だけ
  // object で相手が enum 型の形は実 csc が CS0019 で拒否する
  // （(object)a == b を実測）。両辺 object の異型 enum は object
  // 同士の参照比較として合法（False）であり CS0019 ではない。
  const objT92 = (t) => t === "object" || t === "Object";
  if (
    (op === "==" || op === "!=") &&
    a !== null && a !== undefined && b !== null && b !== undefined &&
    objT92(lt) && objT92(rt) &&
    advA !== "Type" && advB !== "Type" &&
    (advA || advB)
  )
    return { value: op === "==" ? a === b : a !== b };
  if (advA === "EnumValue" && advB === "EnumValue" && (op === "==" || op === "!=")) {
    if (objT92(lt) !== objT92(rt))
      fail(
        `演算子 '${op}' を '${objT92(lt) ? "object" : a.__enumType}' と '${objT92(rt) ? "object" : b.__enumType}' の被演算子へ適用できません（CS0019）`,
        "CompileError",
      );
    // 修正バッチ92（F17-FX-04）：異型 enum 間の == ／ != は実 csc
    // が CS0019 で拒否する（実測：DayOfWeek と ConsoleColor）。
    // アプリ自身の enum == int 拒否とも整合させる。
    if (
      String(a.__enumType).toLowerCase() !== String(b.__enumType).toLowerCase()
    )
      fail(
        `演算子 '${op}' を '${a.__enumType}' と '${b.__enumType}' の被演算子へ適用できません（CS0019）`,
        "CompileError",
      );
    return { value: op === "==" ? valueEquals(a, b) : !valueEquals(a, b) };
  }
  if (advA !== "DateTime" && advA !== "TimeSpan" && advB !== "DateTime" && advB !== "TimeSpan"
    && advA !== "Type" && advB !== "Type"
    && !isDecimal(a) && !isDecimal(b) && !isInt64Exact(a) && !isInt64Exact(b)) return null;
  if (a === null || a === undefined || b === null || b === undefined) return null;
  if (a?.kind === "unknown" || b?.kind === "unknown") return null;
  const typeErr = (what) => fail(`型が一致しません：${what}`, "CompileError");
  // === 拡張フェーズ3 ブロックY2（C#）：decimal／正確な64ビット値の演算 ===
  if (isDecimal(a) || isDecimal(b) || isInt64Exact(a) || isInt64Exact(b)) {
    // R9-2（第8試行 CFAM-CS）：変換可否は「値」ではなく「型」で判定
    // する。従来は整数値の double／float（例：2.0）を decimal／
    // BigInt へ黙って変換しており、実 C# では CS0019 の
    // decimal d = 1.5m; d + 2.0 や Ticks + 2.0 が黙って計算されて
    // いた（dotnet 8.0.428 実測で虚偽受理を確認）。呼び出し側から
    // 渡された型（lt／rt）が float／double の被演算子は変換不能
    // として従来の型エラーに倒す。型が不明（undefined）の場合は
    // 従来の値ベース判定へフォールバックする。
    const floatT = (t) => t === "float" || t === "double";
    const toDec = (v, t) => isDecimal(v) ? v
      : isInt64Exact(v) ? makeDecimal(v.__big, 0)
      : typeof v === "number" && !floatT(t) && Number.isInteger(v) ? makeDecimal(BigInt(v), 0)
      : null;
    const toBig = (v, t) => isInt64Exact(v) ? v.__big
      : typeof v === "number" && !floatT(t) && Number.isInteger(v) ? BigInt(v)
      : null;
    if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
      let c;
      if (!isDecimal(a) && !isDecimal(b)) {
        // 正確な64ビット値同士・整数との比較は BigInt で正確に行う。
        const ba = toBig(a, lt);
        const bb = toBig(b, rt);
        if (ba === null || bb === null)
          typeErr(`${advLabel(a)} と ${advLabel(b)} は比較できません`);
        c = ba < bb ? -1 : ba > bb ? 1 : 0;
      } else {
        const da = toDec(a, lt), db = toDec(b, rt);
        if (!da || !db)
          typeErr(`decimal と ${advLabel(isDecimal(a) ? b : a)} は比較できません（実 C# でもコンパイルエラーです）`);
        c = decCompare(da, db);
      }
      return {
        value: op === "==" ? c === 0 : op === "!=" ? c !== 0
          : op === "<" ? c < 0 : op === ">" ? c > 0
          : op === "<=" ? c <= 0 : c >= 0,
      };
    }
    if (["+", "-", "*", "/", "%"].includes(op)) {
      if (!isDecimal(a) && !isDecimal(b)) {
        // 正確な64ビット整数値の算術は BigInt で正確に計算する。
        // 実 C# の既定（unchecked 文脈）どおり 64bit 境界で折り返し、
        // 除算・剰余は 0 方向への切り捨て、0 除算は
        // DivideByZeroException、MinValue / -1 は MinValue へ
        // 折り返す（実測規則どおり）。
        const ba = toBig(a, lt);
        const bb = toBig(b, rt);
        if (ba === null || bb === null)
          typeErr(`${advLabel(a)} と ${advLabel(b)} は演算できません`);
        if ((op === "/" || op === "%") && bb === 0n)
          fail("0 で除算しました", "DivideByZeroException");
        if (op === "+") return { value: int64Value(BigInt.asIntN(64, ba + bb)) };
        if (op === "-") return { value: int64Value(BigInt.asIntN(64, ba - bb)) };
        if (op === "*") return { value: int64Value(BigInt.asIntN(64, ba * bb)) };
        if (op === "/") return { value: int64Value(BigInt.asIntN(64, ba / bb)) };
        return { value: int64Value(ba % bb) };
      }
      const da = toDec(a, lt), db = toDec(b, rt);
      if (!da || !db)
        typeErr(`decimal と ${advLabel(isDecimal(a) ? b : a)} は演算できません（実 C# でもコンパイルエラーです）`);
      if (op === "+") return { value: decAddSub(da, db, false, fail) };
      if (op === "-") return { value: decAddSub(da, db, true, fail) };
      if (op === "*") return { value: decMul(da, db, fail) };
      if (op === "/") return { value: decDiv(da, db, fail) };
      return { value: decRem(da, db, fail) };
    }
    typeErr(`${advLabel(a)} と ${advLabel(b)} は ${op} できません`);
  }
  // === 拡張フェーズ3 ブロックY2（C#）：Type 値の等価性（仕上げ照合） ===
  // typeof は同一の RuntimeType を返すため、== は型の同一性で判定
  // する（実 dotnet 8.0.428 実測：typeof(int) == typeof(int) は True。
  // 従来は c-family 側の同一性比較へ落ち常に False になっていた）。
  if (advA === "Type" || advB === "Type") {
    if (op === "==") return { value: valueEquals(a, b) };
    if (op === "!=") return { value: !valueEquals(a, b) };
    typeErr(`Type は ${op} できません`);
  }
  if (op === "&&" || op === "||")
    typeErr(`${advLabel(a)} と ${advLabel(b)} は ${op} できません`);
  if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
    if (!advA || !advB || advA !== advB)
      typeErr(`${advLabel(a)} と ${advLabel(b)} は比較できません`);
    const c = advA === "DateTime"
      ? compareDateTimeExact(a, b)
      : tsCmp(a, b);
    return {
      value: op === "==" ? c === 0 : op === "!=" ? c !== 0
        : op === "<" ? c < 0 : op === ">" ? c > 0
        : op === "<=" ? c <= 0 : c >= 0,
    };
  }
  if (["+", "-", "*", "/", "%"].includes(op)) {
    if (advA === "TimeSpan" && advB === "TimeSpan") {
      if (op === "+") return { value: tsExactOverride(timeSpanChecked(a.TotalMilliseconds + b.TotalMilliseconds, fail), a.__exactTicks !== undefined && b.__exactTicks !== undefined ? tsExactChecked(a.__exactTicks + b.__exactTicks, fail) : undefined) };
      if (op === "-") return { value: tsExactOverride(timeSpanChecked(a.TotalMilliseconds - b.TotalMilliseconds, fail), a.__exactTicks !== undefined && b.__exactTicks !== undefined ? tsExactChecked(a.__exactTicks - b.__exactTicks, fail) : undefined) };
      if (op === "/") return { value: a.TotalMilliseconds / b.TotalMilliseconds };
      typeErr(`TimeSpan と TimeSpan は ${op} できません`);
    }
    if (advA === "DateTime" && advB === "TimeSpan") {
      if (op === "+") return { value: dateTimeAddMsExact(a, b.TotalMilliseconds, fail) };
      if (op === "-") return { value: dateTimeAddMsExact(a, -b.TotalMilliseconds, fail) };
      typeErr(`DateTime と TimeSpan は ${op} できません`);
    }
    if (advA === "DateTime" && advB === "DateTime") {
      if (op === "-") {
        // Y2：両端の正確ティックから差も正確に作る。
        const ta = typeof a.Ticks === "number" ? BigInt(a.Ticks) : a.Ticks?.__big;
        const tb = typeof b.Ticks === "number" ? BigInt(b.Ticks) : b.Ticks?.__big;
        return { value: tsExactOverride(makeTimeSpan(dateTimeDiffMs(a, b)), ta !== undefined && tb !== undefined ? ta - tb : undefined) };
      }
      typeErr(`DateTime と DateTime は ${op} できません`);
    }
    if (advA === "TimeSpan" && typeof b === "number") {
      if (op === "*") return { value: timeSpanChecked(a.TotalMilliseconds * b, fail) };
      if (op === "/") {
        if (b === 0) fail("TimeSpan の範囲外です", "OverflowException");
        return { value: timeSpanChecked(a.TotalMilliseconds / b, fail) };
      }
      typeErr(`TimeSpan と 数値 は ${op} できません`);
    }
    if (typeof a === "number" && advB === "TimeSpan") {
      if (op === "*") return { value: timeSpanChecked(a * b.TotalMilliseconds, fail) };
      typeErr(`数値 と TimeSpan は ${op} できません`);
    }
    typeErr(`${advLabel(a)} と ${advLabel(b)} は ${op} できません`);
  }
  return null;
}
// C# の単項演算子（DateTime／TimeSpan）の実 .NET 意味論（CSN-6）。
// -TimeSpan は Negate と同じ。DateTime への単項 -／+ は実 C# では
// CS0023 のコンパイルエラー。対象外は null を返す。
export function advancedUnaryOp(op, v, fail) {
  // === 拡張フェーズ3 ブロックY2（C#）：decimal／正確値の単項演算 ===
  if (isDecimal(v)) {
    if (op === "-") return { value: makeDecimal(-v.__mant, v.__scale) };
    if (op === "+") return { value: v };
    if (op === "!") fail("型が一致しません：decimal に ! は適用できません", "CompileError");
    return null;
  }
  if (isInt64Exact(v)) {
    if (op === "-") {
      let r = -v.__big;
      // unchecked 既定での MinValue の符号反転は自分自身へ折り返す。
      if (r > 9223372036854775807n) r = -9223372036854775808n;
      return { value: int64Value(r) };
    }
    if (op === "+") return { value: v };
    if (op === "!") fail("型が一致しません：64ビット値に ! は適用できません", "CompileError");
    return null;
  }
  if (v?.__adv === "TimeSpan") {
    if (op === "-") return { value: tsExactOverride(timeSpanChecked(-v.TotalMilliseconds, fail), v.__exactTicks !== undefined ? tsExactChecked(-v.__exactTicks, fail) : undefined) };
    if (op === "+") return { value: v };
    if (op === "!") fail("型が一致しません：TimeSpan に ! は適用できません", "CompileError");
    return null;
  }
  if (v?.__adv === "DateTime") {
    if (op === "-" || op === "+" || op === "!")
      fail(`型が一致しません：DateTime に ${op} は適用できません`, "CompileError");
    return null;
  }
  return null;
}
// === 収束ラウンド1（C#レーン）CSN-4／CSN-5／CSN-6 の根因修正（ここまで） ===
function pad2(n) { return String(n).padStart(2, "0"); }
function frac7(msFrac) { return String(Math.round(msFrac * 10000)).padStart(7, "0"); }
function dateTimeToString(dt, format, fail) {
  const { Year: y, Month: mo, Day: d, Hour: h, Minute: mi, Second: se } = dt;
  // 標準書式は、モデルで固定した現在のカルチャ（ja-JP）のパターンへ展開し、
  // カスタム書式の描画経路で描く（実 .NET 8.0.428・ja-JP の実測：
  // ShortDatePattern "yyyy/MM/dd"、LongDatePattern "yyyy年M月d日dddd"、
  // ShortTimePattern "H:mm"、LongTimePattern "H:mm:ss"）。
  const STD_PATTERNS = {
    d: "yyyy/MM/dd", D: "yyyy年M月d日dddd",
    t: "H:mm", T: "H:mm:ss",
    g: "yyyy/MM/dd H:mm", G: "yyyy/MM/dd H:mm:ss",
    f: "yyyy年M月d日dddd H:mm", F: "yyyy年M月d日dddd H:mm:ss",
  };
  if (format === null || format === undefined || format === "") format = "G";
  if (format === "s") return `${String(y).padStart(4, "0")}-${pad2(mo)}-${pad2(d)}T${pad2(h)}:${pad2(mi)}:${pad2(se)}`;
  if (format === "o" || format === "O")
    return `${String(y).padStart(4, "0")}-${pad2(mo)}-${pad2(d)}T${pad2(h)}:${pad2(mi)}:${pad2(se)}.${frac7(dt.__msFrac)}`;
  if (format === "u") return `${String(y).padStart(4, "0")}-${pad2(mo)}-${pad2(d)} ${pad2(h)}:${pad2(mi)}:${pad2(se)}Z`;
  if (["R", "r", "U", "y", "Y", "m", "M"].includes(format)) {
    if (fail) fail(`DateTime の書式 '${format}' は未対応です`, "未対応");
    format = "G";
  }
  if (Object.hasOwn(STD_PATTERNS, format)) format = STD_PATTERNS[format];
  // カスタム書式（部分集合）。名前トークンは ja-JP の名称で描く
  // （実測：MMMM／MMM とも "1月"、dddd は "金曜日"、ddd は "金"、tt は "午前／午後"）。
  const dowIdx = DOW_NAMES.indexOf(dt.DayOfWeek);
  const tokens = [
    ["yyyy", String(y).padStart(4, "0")], ["yy", pad2(y % 100)],
    ["MMMM", `${mo}月`], ["MMM", `${mo}月`],
    ["MM", pad2(mo)], ["M", String(mo)],
    ["dddd", DOW_JA[dowIdx]], ["ddd", DOW_JA_SHORT[dowIdx]],
    ["dd", pad2(d)], ["d", String(d)],
    ["HH", pad2(h)], ["H", String(h)],
    ["hh", pad2(((h + 11) % 12) + 1)], ["h", String(((h + 11) % 12) + 1)],
    ["mm", pad2(mi)], ["m", String(mi)],
    ["ss", pad2(se)], ["s", String(se)],
    ["fff", String(Math.round(dt.__msFrac)).padStart(3, "0")],
    ["tt", h < 12 ? "午前" : "午後"],
  ];
  let out = "";
  let rest = format;
  while (rest.length) {
    const hit = tokens.find(([t]) => rest.startsWith(t));
    if (hit) { out += hit[1]; rest = rest.slice(hit[0].length); continue; }
    const c = rest[0];
    if (/[a-zA-Z]/.test(c)) { if (fail) fail(`DateTime の書式指定 '${c}' は未対応です`, "未対応"); }
    out += c; rest = rest.slice(1);
  }
  return out;
}
function makeTimeSpan(totalMs, exactTicks) {
  // E4監査で発見した根本修正：負の区間のゼロ成分が -0 になり
  // 「-0」と表示されていた（実 .NET は 0）。-0 を +0 に正規化する。
  const tms = totalMs === 0 ? 0 : totalMs;
  const sign = tms < 0 ? -1 : 1;
  const abs = Math.abs(tms);
  const nz = (n) => (n === 0 ? 0 : n);
  const days = Math.trunc(abs / 86400000);
  let rem = abs - days * 86400000;
  const hours = Math.trunc(rem / 3600000); rem -= hours * 3600000;
  const minutes = Math.trunc(rem / 60000); rem -= minutes * 60000;
  const seconds = Math.trunc(rem / 1000); rem -= seconds * 1000;
  const ticks = tms * 10000;
  const obj = {
    __adv: "TimeSpan",
    Days: nz(sign * days), Hours: nz(sign * hours), Minutes: nz(sign * minutes),
    Seconds: nz(sign * seconds), Milliseconds: nz(sign * Math.trunc(rem)),
    TotalDays: tms / 86400000, TotalHours: tms / 3600000,
    TotalMinutes: tms / 60000, TotalSeconds: tms / 1000,
    TotalMilliseconds: tms,
    Ticks: Number.isSafeInteger(ticks) ? ticks : { kind: "unknown", source: "TimeSpan.Ticks（64ビット値）", id: "TimeSpan.Ticks:" + tms },
    __fracMs: rem,
  };
  // === 拡張フェーズ3 ブロックY2（C#）：TimeSpan の正確ティック（ここから） ===
  // Parse（文字列の数字列から BigInt で正確に計算できる経路）と
  // MaxValue／MinValue 定数、FromTicks(正確値) では、倍精度ミリ秒では
  // 表せない末尾まで正確なティックを保持し、Ticks と ToString を
  // そちらから出す（X7 §6 で残置した 443 ティック級のずれの解消）。
  if (exactTicks !== undefined && exactTicks !== null) {
    obj.__exactTicks = exactTicks;
    obj.Ticks = int64Value(exactTicks);
  }
  return obj;
  // === 拡張フェーズ3 ブロックY2（C#）：TimeSpan の正確ティック（ここまで） ===
}
// Y2 仕上げ照合（実 dotnet 8.0.428 実測）：正確ティック同士の演算結果が
// Int64 の範囲を超えたら実 .NET どおり OverflowException（例：
// -TimeSpan.MinValue、TimeSpan.MaxValue の Add）。倍精度ミリ秒側の
// timeSpanChecked は境界の丸めを吸収するため範囲外を素通しする場合が
// あるので、正確値側で必ず検査する。
const TS_TICKS_MAX = 9223372036854775807n;
const TS_TICKS_MIN = -9223372036854775808n;
function tsExactChecked(big, fail) {
  if (big !== undefined && big !== null && (big > TS_TICKS_MAX || big < TS_TICKS_MIN))
    fail("TimeSpan の範囲外です", "OverflowException");
  return big;
}
// Y2：正確ティックを持つ同士の演算結果へ正確値を引き継ぐための上書き。
function tsExactOverride(ts, big) {
  if (big === undefined || big === null) return ts;
  ts.__exactTicks = big;
  ts.Ticks = int64Value(big);
  return ts;
}
// 収束判定ラウンド2 CFAM：TimeSpan の比較は正確ティック同士なら
// BigInt で行う（倍精度ミリ秒では From* 由来の微小ティックが潰れて
// Equals/Compare が実 .NET とずれるため）。
function tsCmp(a, b) {
  if (a.__exactTicks !== undefined && a.__exactTicks !== null && b.__exactTicks !== undefined && b.__exactTicks !== null)
    return a.__exactTicks < b.__exactTicks ? -1 : a.__exactTicks > b.__exactTicks ? 1 : 0;
  return a.TotalMilliseconds < b.TotalMilliseconds ? -1 : a.TotalMilliseconds > b.TotalMilliseconds ? 1 : 0;
}
function timeSpanToString(ts, format, fail) {
  // === 拡張フェーズ3 ブロックY2（C#）：正確ティックからの書式化 ===
  // __exactTicks を持つ値（Parse 由来・最大最小定数）は倍精度ミリ秒を
  // 経由せず BigInt から直接組み立てる（MaxValue の末尾 .4775807／
  // MinValue の .4775808 まで実 .NET 8.0.428 実測どおりに一致する）。
  if (ts.__exactTicks !== undefined && (format === null || format === undefined || format === "" || format === "c" || format === "g" || format === "G")) {
    const t = ts.__exactTicks;
    const neg = t < 0n;
    let a = neg ? -t : t;
    const days = a / 864000000000n; a %= 864000000000n;
    const hh = a / 36000000000n; a %= 36000000000n;
    const mm = a / 600000000n; a %= 600000000n;
    const ss = a / 10000000n;
    const frac = a % 10000000n;
    const frac7 = frac.toString().padStart(7, "0");
    const sign = neg ? "-" : "";
    if (format === "G")
      return `${sign}${days}:${pad2(Number(hh))}:${pad2(Number(mm))}:${pad2(Number(ss))}.${frac7}`;
    if (format === "g") {
      let out = sign;
      if (days) out += days + ":";
      out += `${Number(hh)}:${pad2(Number(mm))}:${pad2(Number(ss))}`;
      if (frac) out += "." + frac7.replace(/0+$/, "");
      return out;
    }
    let out = sign;
    if (days) out += days + ".";
    out += `${pad2(Number(hh))}:${pad2(Number(mm))}:${pad2(Number(ss))}`;
    if (frac) out += "." + frac7;
    return out;
  }
  const totalMs = ts.TotalMilliseconds;
  const neg = totalMs < 0;
  const days = Math.abs(ts.Days), h = Math.abs(ts.Hours), mi = Math.abs(ts.Minutes), se = Math.abs(ts.Seconds);
  const fracMs = Math.abs(ts.__fracMs ?? 0);
  const sign = neg ? "-" : "";
  const fSec = Math.abs(totalMs) % 1000; // 秒未満の端数（ミリ秒・小数可）
  if (format === null || format === undefined || format === "" || format === "c") {
    let out = sign;
    if (days) out += days + ".";
    out += `${pad2(h)}:${pad2(mi)}:${pad2(se)}`;
    if (fSec > 0) out += "." + String(Math.round(fSec * 10000)).padStart(7, "0");
    return out;
  }
  if (format === "g") {
    let out = sign;
    if (days) out += days + ":";
    out += `${h}:${pad2(mi)}:${pad2(se)}`;
    if (fSec > 0) out += "." + String(Math.round(fSec * 10000)).padStart(7, "0").replace(/0+$/, "");
    return out;
  }
  if (format === "G") {
    return `${sign}${days}:${pad2(h)}:${pad2(mi)}:${pad2(se)}.${String(Math.round(fSec * 10000)).padStart(7, "0")}`;
  }
  if (fail) fail(`TimeSpan の書式 '${format}' は未対応です`, "未対応");
  return timeSpanToString(ts, null, fail);
}
// .NET の char.IsWhiteSpace で前後を切り取る（DateTime／TimeSpan の
// Parse が使う空白集合。JS の trim とは U+0085（NEL）と U+FEFF で異なる）。
function trimNetWhiteSpace(text) {
  const ws = "[\\u0009-\\u000D\\u0020\\u0085\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000]";
  return text.replace(new RegExp(`^${ws}+`), "").replace(new RegExp(`${ws}+$`), "");
}
function parseDateTimeValue(text, fail) {
  if (text === null || text === undefined) fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = trimNetWhiteSpace(text);
  if (t === "") fail("空文字列は DateTime として解釈できません", "FormatException");
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t))
    fail("時刻だけの文字列は実行日の日付になるため、DateTime.Parse のこの形式は未対応です", "未対応");
  const build = (y, mo, d, h, mi, se, msFrac) => {
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo) || h > 23 || mi > 59 || se > 59)
      fail(`文字列 '${text}' は DateTime の形式ではありません`, "FormatException");
    return makeDateTimeRaw(y, mo, d, h, mi, se, msFrac);
  };
  let m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{1,2})(?::(\d{1,2})(?:\.(\d{1,7}))?)?)?$/.exec(t)))
    return build(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0), m[7] ? parseFloat("0." + m[7]) * 1000 : 0);
  if ((m = /^(\d{4})\/(\d{1,2})\/(\d{1,2})(?: (\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(t)))
    return build(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0), 0);
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: (\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(t)))
    return build(+m[3], +m[1], +m[2], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0), 0);
  // === 拡張フェーズ3 ブロックY2（C#）：ja-JP 固定規約の日付形式 ===
  // 実 dotnet（CurrentCulture=ja-JP）で "2026年1月2日" が
  // 2026-01-02 として解釈されることを実測した。時刻の併記も可。
  if ((m = /^(\d{4})年(\d{1,2})月(\d{1,2})日(?:\s*(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?$/.exec(t)))
    return build(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0), 0);
  fail(`DateTime.Parse のこの形式は未対応です：'${text}'（対応形式は yyyy-MM-dd、yyyy/MM/dd、MM/dd/yyyy、yyyy年M月d日 と時刻の組み合わせ）`, "未対応");
}
function parseTimeSpanValue(text, fail) {
  if (text === null || text === undefined) fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = trimNetWhiteSpace(text);
  // === 拡張ブロックE4（C#）：TimeSpan 文法の実測是正（ここから） ===
  // 文法は ~/dotnet（SDK 8.0.428）実走で確定した実 .NET の規則：
  // ・符号は '-' のみ（'+' は FormatException）。
  // ・要素1つだけの形は「整数の日数」のみ（"2.5" は FormatException）。
  // ・2要素 h:mm は h<=23、3要素は先頭が 23 以下なら h:mm:ss、
  //   24 以上なら d:h:m（日:時:分）として解釈され、小数は付けられない。
  // ・d.h:mm:ss 形は h<=23。分・秒は 59 以下。
  // ・秒の小数は桁数無制限（受入可否とティック丸めは、収束ラウンド1
  //   CSN-2 で実測した規則＝数字列の整数値と桁数による制限に従う）。
  // ・全体の範囲は TimeSpan.MaxValue／MinValue（日数 10675199 日＋
  //   10,085,477 ミリ秒＋小数 .5807／負側 .5808）まで。
  if (t.startsWith("+")) fail(`文字列 '${text}' は TimeSpan の形式ではありません`, "FormatException");
  let sign = 1, body = t;
  if (body.startsWith("-")) { sign = -1; body = body.slice(1); }
  if (/^\d+$/.test(body)) {
    const days = Number(body);
    if (!(days <= 10675199)) fail("TimeSpan の範囲外です", "OverflowException");
    return makeTimeSpan(sign * days * 86400000, BigInt(sign) * BigInt(days) * 864000000000n);
  }
  // CSN-3（収束ラウンド1）：分・秒の要素も桁数無制限（実 .NET は
  // "1:002" や "1:02:003" を受理する。値の範囲検査は後段の over() が担う）。
  const m = /^(?:(\d+)\.)?(\d+):(\d+)(?::(\d+)(?:\.(\d+))?)?$/.exec(body);
  if (!m) fail(`文字列 '${text}' は TimeSpan の形式ではありません`, "FormatException");
  const daysPart = m[1] !== undefined ? Number(m[1]) : null;
  const a = Number(m[2]), b = Number(m[3]);
  const hasSec = m[4] !== undefined;
  const c = hasSec ? Number(m[4]) : 0;
  const fracDigits = m[5];
  // CSN-2（収束ラウンド1）：秒の小数の実 .NET 規則（dotnet 8.0.428 で
  // 二分探索と境界ケースを実測）。数字列の整数値を D、桁数を n とすると、
  // 拒否は n >= 8 かつ D > min(10^(n-1) - 1, 268435455) の場合だけ。
  // ティック換算は正確値の四捨五入（0.5 ティックは切り上げ）。
  // 旧実装は 8 桁以上を一律に範囲外としており、"00:00:00.00000001"
  // （実物は Zero）など受理すべき入力を誤って拒否していた。
  let fracTicks = 0n;
  if (fracDigits !== undefined) {
    const D = BigInt(fracDigits);
    const n = fracDigits.length;
    if (n > 7) {
      const limit = BigInt(Math.min(10 ** (n - 1) - 1, 268435455));
      if (D > limit) fail("TimeSpan の範囲外です", "OverflowException");
      const den = 10n ** BigInt(n - 7);
      fracTicks = (D + den / 2n) / den;
    } else {
      fracTicks = D * (10n ** BigInt(7 - n));
    }
  }
  const fracMs = Number(fracTicks) / 10000;
  const over = () => fail("TimeSpan の範囲外です", "OverflowException");
  let days = 0, hh = 0, mm = 0, ss = 0, frac = 0;
  if (daysPart !== null) {
    days = daysPart; hh = a; mm = b; ss = c; frac = fracMs;
    if (hh > 23 || mm > 59 || ss > 59) over();
  } else if (hasSec) {
    if (a <= 23) {
      hh = a; mm = b; ss = c; frac = fracMs;
      if (mm > 59 || ss > 59) over();
    } else {
      // 先頭が 24 以上なら d:h:m（小数・秒は無い）
      days = a; hh = b; mm = c;
      if (fracDigits !== undefined) over();
      if (hh > 23 || mm > 59) over();
    }
  } else {
    hh = a; mm = b;
    if (hh > 23 || mm > 59) over();
  }
  const remIntMs = ((hh * 60 + mm) * 60 + ss) * 1000;
  if (days > 10675199) over();
  if (days === 10675199) {
    if (remIntMs > 10085000) over();
    if (remIntMs === 10085000) {
      if (fracTicks > (sign < 0 ? 4775808n : 4775807n)) over();
    }
  }
  // Y2：正確ティック（日・時分秒の整数部と秒小数の BigInt 換算値から
  // 一切の倍精度誤差なしに組み立てる）を値へ添付する。
  const exactTicks =
    BigInt(sign) * (BigInt(days) * 864000000000n + BigInt(remIntMs) * 10000n + fracTicks);
  return makeTimeSpan(sign * (days * 86400000 + remIntMs + frac), exactTicks);
  // === 拡張ブロックE4（C#）：TimeSpan 文法の実測是正（ここまで） ===
}
// === 拡張ブロックE4（C#）：TryParse 用の非例外版と静的定数（ここから） ===
// TimeSpan.TryParse：Parse と同じ文法（parseTimeSpanValue）を共有し、
// 失敗は例外ではなく false＋TimeSpan.Zero で返す（実 .NET 実測どおり）。
export function tryParseTimeSpanValue(text) {
  try {
    const fail = (msg, category) => { throw new Error(category || "FormatException"); };
    return { ok: true, value: parseTimeSpanValue(text, fail) };
  } catch {
    return { ok: false, value: makeTimeSpan(0, 0n) };
  }
}
// DateTime.TryParse：Parse と同じ文法（parseDateTimeValue）を共有し、
// 失敗は例外ではなく false＋DateTime.MinValue で返す（実 .NET 実測）。
// 解釈の範囲はモデルの DateTime.Parse と同一（項目 caution に開示）。
export function tryParseDateTimeValue(text) {
  try {
    const fail = (msg, category) => { throw new Error(category || "FormatException"); };
    return { ok: true, value: parseDateTimeValue(text, fail) };
  } catch {
    return { ok: false, value: makeDateTimeRaw(1, 1, 1, 0, 0, 0, 0) };
  }
}
// 型名レシーバの静的定数メンバー（c-family.js のメンバー読み取りから
// 委譲される）。DateTime は成分オブジェクトで正確に表せる。
// TimeSpan.MaxValue／MinValue は、Y2 で正確ティック（BigInt）を値へ
// 保持できるようになったため、定数として返せるようになった
// （実測：MaxValue 9223372036854775807 ティック／表示
// 10675199.02:48:05.4775807、MinValue は末尾 .4775808）。
// CultureInfo の CurrentCulture／CurrentUICulture はフェイリス裁定の
// ja-JP 固定規約で返す（項目 caution に開示）。
export function advancedStaticMember(typeName, memberName) {
  if (typeName === "DateTime") {
    if (memberName === "MaxValue") return { value: makeDateTimeRaw(9999, 12, 31, 23, 59, 59, 999.9999) };
    if (memberName === "MinValue") return { value: makeDateTimeRaw(1, 1, 1, 0, 0, 0, 0) };
  }
  if (typeName === "TimeSpan") {
    if (memberName === "Zero") return { value: makeTimeSpan(0, 0n) };
    if (memberName === "MaxValue") return { value: makeTimeSpan(922337203685477.5807, 9223372036854775807n) };
    if (memberName === "MinValue") return { value: makeTimeSpan(-922337203685477.5807, -9223372036854775808n) };
  }
  // === 拡張フェーズ3 ブロックY2（C#）：Decimal／CultureInfo 定数 ===
  if (typeName === "Decimal" || typeName === "decimal") {
    if (memberName === "MaxValue") return { value: makeDecimal(DEC_MAX_MANTISSA, 0) };
    if (memberName === "MinValue") return { value: makeDecimal(-DEC_MAX_MANTISSA, 0) };
  }
  if (typeName === "CultureInfo") {
    if (memberName === "CurrentCulture" || memberName === "CurrentUICulture")
      return { value: makeCultureInfo("ja-JP") };
    if (memberName === "InvariantCulture") return { value: makeCultureInfo("") };
  }
  return null;
}
// === 拡張ブロックE4（C#）：TryParse 用の非例外版と静的定数（ここまで） ===

// === 拡張フェーズ3 ブロックY2（C#）：decimal／CultureInfo／Type／正確な64ビット値／ラムダ基盤（ここから） ===
// 意味論は全て実 .NET 8.0.428（~/dotnet、CurrentCulture／
// CurrentUICulture とも ja-JP に固定した測定プログラム）の実測に
// 基づく。測定値の対応は docs/audit/EXP3-Y2.md に記録する。
// カルチャはフェイリス裁定2（ja-JP 固定＋項目内開示）、decimal は
// 裁定3（値型として対象）に従う。

// ---- 正確な64ビット整数値 ----
// 安全整数を超える long 値を BigInt のまま保持する値。生成元は
// DateTime.Ticks／TimeSpan.Ticks／TimeSpan の最大最小定数だけに限り、
// 表示・比較・符号反転だけを正確に行う（演算は従来どおり範囲を
// 名指して止める。捏造した近似値を返す経路は作らない）。
function makeInt64Exact(big) {
  return { __adv: "Int64", __big: big };
}
function isInt64Exact(v) {
  return v?.__adv === "Int64";
}
export function int64Value(big) {
  return big <= 9007199254740991n && big >= -9007199254740991n
    ? Number(big)
    : makeInt64Exact(big);
}

// ---- decimal（96ビット仮数＋スケール 0..28 の128ビット十進値） ----
const DEC_MAX_MANTISSA = 79228162514264337593543950335n;
function makeDecimal(mantissa, scale) {
  // ゼロの符号は保持しない（実測：Parse("-0.00") の表示は "0.00"、
  // -1.5m * 0m の表示は "0.0"）。
  if (mantissa === 0n) return { __adv: "Decimal", __mant: 0n, __scale: scale };
  return { __adv: "Decimal", __mant: mantissa, __scale: scale };
}
function isDecimal(v) {
  return v?.__adv === "Decimal";
}
function decToString(d) {
  const neg = d.__mant < 0n;
  let digits = (neg ? -d.__mant : d.__mant).toString();
  const scale = d.__scale;
  if (scale > 0) {
    if (digits.length <= scale)
      digits = "0".repeat(scale - digits.length + 1) + digits;
    const cut = digits.length - scale;
    digits = digits.slice(0, cut) + "." + digits.slice(cut);
  }
  return (neg ? "-" : "") + digits;
}
// 仮数を10で割る（半偶丸め）。算術・Parse の桁落とし用。
function decDiv10Round(m) {
  const neg = m < 0n;
  const a = neg ? -m : m;
  const q = a / 10n, r = a % 10n;
  const out = r > 5n || (r === 5n && (q & 1n) === 1n) ? q + 1n : q;
  return neg ? -out : out;
}
// 仮数を10で割る（ゼロ方向への切り捨てではなく四捨五入＝半 away）。
// 書式化（F／N／C）の丸めは実測で半偶ではなく away-from-zero。
function decDiv10RoundAway(m) {
  const neg = m < 0n;
  const a = neg ? -m : m;
  const q = a / 10n, r = a % 10n;
  const out = r >= 5n ? q + 1n : q;
  return neg ? -out : out;
}
// スケール・仮数の上限へ寄せる（加減乗用）。収まらなければ
// OverflowException（実測：MaxValue + 0.5m は丸め後に上限を超えて
// 溢れる。MaxValue + 0.1m は上限ちょうどへ丸まって受理される）。
function decFit(mantissa, scale, fail) {
  let m = mantissa, sc = scale;
  while ((sc > 28 || m > DEC_MAX_MANTISSA || m < -DEC_MAX_MANTISSA) && sc > 0) {
    m = decDiv10Round(m);
    sc--;
  }
  if (sc > 28 || m > DEC_MAX_MANTISSA || m < -DEC_MAX_MANTISSA)
    fail("decimal の範囲外です", "OverflowException");
  return makeDecimal(m, sc);
}
function decAlign(a, b) {
  const scale = Math.max(a.__scale, b.__scale);
  return [
    a.__mant * 10n ** BigInt(scale - a.__scale),
    b.__mant * 10n ** BigInt(scale - b.__scale),
    scale,
  ];
}
function decCompare(a, b) {
  const [am, bm] = decAlign(a, b);
  return am < bm ? -1 : am > bm ? 1 : 0;
}
function decAddSub(a, b, sub, fail) {
  const [am, bm, scale] = decAlign(a, b);
  return decFit(sub ? am - bm : am + bm, scale, fail);
}
function decMul(a, b, fail) {
  return decFit(a.__mant * b.__mant, a.__scale + b.__scale, fail);
}
// 除算は実 .NET（DecCalc）の観測規則を再現する：29 桁までの長除算、
// 打ち切り時は半偶丸め、正確に割り切れた場合は自然なスケールを保持
// （1.00m/1m = 1.00）、丸めが発生した場合だけ末尾のゼロを取り除く
// （1.0000000000000000000000000005m/10m = 0.1、実測で確認）。
function decDiv(a, b, fail) {
  if (b.__mant === 0n) fail("0 で割ることはできません", "DivideByZeroException");
  if (a.__mant === 0n)
    return makeDecimal(0n, Math.min(28, Math.max(0, a.__scale - b.__scale)));
  const neg = a.__mant < 0n !== b.__mant < 0n;
  let num = a.__mant < 0n ? -a.__mant : a.__mant;
  const den = b.__mant < 0n ? -b.__mant : b.__mant;
  let scale = a.__scale - b.__scale;
  while (num < den) {
    num *= 10n;
    scale++;
  }
  let digits = (num / den).toString();
  let rem = num % den;
  let rounded = false;
  while (rem !== 0n && digits.length < 29) {
    rem *= 10n;
    digits += (rem / den).toString();
    rem %= den;
    scale++;
  }
  if (rem !== 0n) {
    rounded = true;
    const next = rem * 10n / den;
    const rest = rem * 10n % den;
    let dm = BigInt(digits);
    if (next > 5n || (next === 5n && (rest !== 0n || (dm & 1n) === 1n))) dm += 1n;
    digits = dm.toString();
  }
  let m = BigInt(digits);
  while (scale > 28) {
    m = decDiv10Round(m);
    scale--;
    rounded = true;
  }
  while (scale < 0) {
    m *= 10n;
    scale++;
  }
  while (m > DEC_MAX_MANTISSA && scale > 0) {
    m = decDiv10Round(m);
    scale--;
    rounded = true;
  }
  if (m > DEC_MAX_MANTISSA) fail("decimal の範囲外です", "OverflowException");
  if (rounded) {
    // 丸めが発生した除算では末尾ゼロを取り除く（実測規則）。
    while (scale > 0 && m !== 0n && m % 10n === 0n) {
      m /= 10n;
      scale--;
    }
  }
  return makeDecimal(neg ? -m : m, scale);
}
function decRem(a, b, fail) {
  if (b.__mant === 0n) fail("0 で割ることはできません", "DivideByZeroException");
  const [am, bm, scale] = decAlign(a, b);
  return makeDecimal(am % bm, scale);
}
// 数字列（符号・桁区切りなしの検証済み部品）から decimal を作る共通部。
// digits は整数部＋小数部の連結（先行ゼロ可）、scale は小数部桁数。
// 29 桁超は半偶丸めで落とし（実測：Parse の 30 桁入力）、スケール
// 28 超は追加で落とす（実測：小数部32桁のゼロはスケール28で受理）。
function decFromDigits(neg, digitsRaw, scaleRaw, fail, overflowCategory) {
  let digits = digitsRaw.replace(/^0+(?=\d)/, "");
  let scale = scaleRaw;
  let m;
  if (/^0*$/.test(digits)) {
    m = 0n;
  } else {
    if (digits.length > 29) {
      const drop = digits.length - 29;
      const kept = digits.slice(0, 29);
      const dropped = digits.slice(29);
      const half = "5" + "0".repeat(drop - 1);
      let km = BigInt(kept);
      if (dropped > half || (dropped === half && (km & 1n) === 1n)) km += 1n;
      digits = km.toString();
      scale -= drop;
    }
    m = BigInt(digits);
  }
  while (scale > 28) {
    m = decDiv10Round(m);
    scale--;
  }
  if (scale < 0) {
    m *= 10n ** BigInt(-scale);
    scale = 0;
  }
  while (m > DEC_MAX_MANTISSA && scale > 0) {
    m = decDiv10Round(m);
    scale--;
  }
  if (m > DEC_MAX_MANTISSA)
    fail("decimal の範囲外です", overflowCategory || "OverflowException");
  return makeDecimal(neg ? -m : m, scale);
}
// Decimal.Parse／Convert.ToDecimal の文字列解釈（NumberStyles.Number：
// 前後の空白と先行符号、整数部の桁区切りカンマ（位置は不問だが先頭と
// 小数部は不可）、指数は不可。実測： "12,34.5" は受理、"1.234,5" と
// "1e3" と "(1.5)" は FormatException）。
function decParseText(text, fail) {
  if (text === null || text === undefined)
    fail("値が null です", "ArgumentNullException");
  if (typeof text !== "string") fail("Parse の引数は文字列です", "CompileError");
  const t = trimNetWhiteSpace(text);
  const m = /^([+-]?)(?:(\d[\d,]*)(?:\.(\d*))?|\.(\d+))$/.exec(t);
  if (!m) fail(`文字列 '${text}' は decimal の形式ではありません`, "FormatException");
  const intDigits = (m[2] || "").replace(/,/g, "");
  const fracDigits = m[3] ?? m[4] ?? "";
  return decFromDigits(m[1] === "-", intDigits + fracDigits, fracDigits.length, fail);
}
export function tryParseDecimalValue(text) {
  try {
    const fail = (msg, category) => { throw new Error(category || "FormatException"); };
    if (text === null || text === undefined) return { ok: false, value: makeDecimal(0n, 0) };
    return { ok: true, value: decParseText(text, fail) };
  } catch {
    return { ok: false, value: makeDecimal(0n, 0) };
  }
}
// decimal リテラルの原文（"1.50"／"1e3" 等。指数も受理する点だけ
// Parse と異なる）から正確に作る。c-family のキャスト評価から使う。
export function decimalFromLiteralRaw(raw, fail) {
  const m = /^(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(String(raw).trim());
  if (!m || (m[1] === "" && !m[2]))
    fail(`decimal リテラル '${raw}' を解釈できません`, "CompileError");
  const intDigits = m[1] || "";
  const fracDigits = m[2] || "";
  const exp = m[3] ? parseInt(m[3], 10) : 0;
  return decFromDigits(false, intDigits + fracDigits, fracDigits.length - exp, fail, "CompileError");
}
// double／float からの変換（実測：有効数字 15 桁（float は 7 桁）へ
// 丸めてから十進化し、末尾ゼロはスケールを保ったまま取り除く。
// (decimal)0.1 = 0.1、(decimal)(1.0/3.0) = 0.333333333333333、
// (decimal)(1f/3f) = 0.3333333、1e29 と NaN は OverflowException）。
function decFromDoubleValue(v, sigDigits, fail) {
  if (typeof v !== "number" || Number.isNaN(v) || !Number.isFinite(v))
    fail("decimal の範囲外です", "OverflowException");
  if (v === 0) return makeDecimal(0n, 0);
  const neg = v < 0;
  const text = Math.abs(v).toPrecision(sigDigits);
  const m = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
  const digits = (m[1] + (m[2] || "")).replace(/^0+(?=\d)/, "");
  let scale = (m[2] || "").length - (m[3] ? parseInt(m[3], 10) : 0);
  let dm = BigInt(digits);
  // 末尾ゼロの除去（スケールが正の間だけ。値そのものは不変）。
  while (scale > 0 && dm !== 0n && dm % 10n === 0n) {
    dm /= 10n;
    scale--;
  }
  return decFromDigits(neg, dm.toString(), scale, fail);
}
export function decToDouble(d) {
  return Number(decToString(d));
}
// 書式（F／N／C／E／G／P）用の固定小数表示。丸めは実測どおり
// away-from-zero（2.5m の F0 は "3"、double の F0 は "2" と異なる）。
function decFormatFixed(d, fracDigits, group) {
  let m = d.__mant;
  let neg = m < 0n;
  if (neg) m = -m;
  let scale = d.__scale;
  while (scale > fracDigits) {
    m = decDiv10RoundAway(m);
    scale--;
  }
  while (scale < fracDigits) {
    m *= 10n;
    scale++;
  }
  // 丸めた結果が 0 なら負号は付かない（実 .NET 実測：-0.4m の F0 は
  // "0"、C は "￥0"。double 側は "-0" のままである点と異なる）。
  if (m === 0n) neg = false;
  let digits = m.toString();
  if (fracDigits > 0) {
    if (digits.length <= fracDigits)
      digits = "0".repeat(fracDigits - digits.length + 1) + digits;
    const cut = digits.length - fracDigits;
    let intPart = digits.slice(0, cut);
    if (group) intPart = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (neg ? "-" : "") + intPart + "." + digits.slice(cut);
  }
  if (group) digits = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (neg ? "-" : "") + digits;
}
// decimal → 整数の変換（実 .NET の Convert／ChangeType の規則：
// 偶数への丸め（2.5→2、3.5→4、3.7→4 を実測）。範囲外は
// OverflowException。min／max は BigInt。
function decToIntegerHalfEven(d, min, max, fail, what) {
  let m = d.__mant;
  const scale = d.__scale;
  let q;
  if (scale === 0) q = m;
  else {
    const div = 10n ** BigInt(scale);
    const neg = m < 0n;
    const a = neg ? -m : m;
    q = a / div;
    const r = a % div;
    const twice = r * 2n;
    if (twice > div || (twice === div && (q & 1n) === 1n)) q += 1n;
    if (neg) q = -q;
  }
  if (q < min || q > max)
    fail(`${what} の範囲外です`, "OverflowException");
  return q;
}
// JS 数値 → 整数の偶数丸め（ChangeType の double から整数への変換）。
function roundHalfEvenNumber(x) {
  const f = Math.floor(x);
  const diff = x - f;
  if (diff > 0.5) return f + 1;
  if (diff < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
// decimal からの明示キャスト（実 .NET の規則：整数へは 0 方向への
// 切り捨て、範囲外は OverflowException。double／float へは最近接値、
// char へは切り捨て後に範囲検査）。
const DEC_CAST_INT_RANGES = {
  sbyte: [-128n, 127n], byte: [0n, 255n],
  short: [-32768n, 32767n], ushort: [0n, 65535n],
  int: [-2147483648n, 2147483647n], uint: [0n, 4294967295n],
  long: [-(2n ** 63n), 2n ** 63n - 1n], ulong: [0n, 2n ** 64n - 1n],
};
export function advancedCastFromDecimal(v, target, fail) {
  if (target === "double") return decToDouble(v);
  if (target === "float") return Math.fround(decToDouble(v));
  if (target === "char") {
    const q = decTruncBig(v);
    if (q < 0n || q > 65535n)
      fail("char の範囲外です", "OverflowException");
    return String.fromCharCode(Number(q));
  }
  const range = DEC_CAST_INT_RANGES[target];
  if (!range) return undefined;
  const q = decTruncBig(v);
  if (q < range[0] || q > range[1])
    fail(`${target} の範囲外です`, "OverflowException");
  return int64Value(q);
}
function decTruncBig(d) {
  if (d.__scale === 0) return d.__mant;
  const div = 10n ** BigInt(d.__scale);
  // BigInt の除算は 0 方向への切り捨て。
  return d.__mant / div;
}
function decFormatExp(d, fracDigits, lower) {
  if (d.__mant === 0n)
    return "0." + "0".repeat(fracDigits) + (lower ? "e" : "E") + "+000";
  const neg = d.__mant < 0n;
  let digits = (neg ? -d.__mant : d.__mant).toString();
  let exp = digits.length - 1 - d.__scale;
  // 先頭から fracDigits+1 桁へ丸める（away-from-zero）。
  const want = fracDigits + 1;
  if (digits.length > want) {
    const drop = digits.length - want;
    let kept = BigInt(digits.slice(0, want));
    const first = digits[want];
    if (first >= "5") kept += 1n;
    digits = kept.toString();
    // Y2 仕上げ照合（実 dotnet 8.0.428）：有効桁への丸めで指数は
    // 変わらない。繰り上がりで桁が増えた場合だけ +1 する（従来は
    // drop 分も加算しており 12345.678m の "E" が E+005 になっていた。
    // 実測は E+004）。
    if (digits.length > want) {
      digits = digits.slice(0, want);
      exp += 1;
    }
  }
  while (digits.length < want) digits += "0";
  const mant = digits[0] + (fracDigits > 0 ? "." + digits.slice(1) : "");
  return (neg ? "-" : "") + mant + (lower ? "e" : "E") + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(3, "0");
}
// 任意の値から decimal への明示変換（キャスト・Convert・ChangeType
// で共有）。変換できない組み合わせは実 C# どおり例外／コンパイル
// エラーとして名指す。rawText はリテラル原文（精度を落とさないため）。
export function advancedDecimalCast(v, rawText, argType, fail) {
  if (isDecimal(v)) return v;
  // Y2：64bit 境界の整数ラッパーはそのまま正確に変換する。
  if (isInt64Exact(v)) return makeDecimal(v.__big, 0);
  // Y2 仕上げ照合：数値リテラル原文だけが手元にある場合（安全整数を
  // 超える桁数のリテラルは値として読めないため、c-family 側が読みを
  // 省いて原文を渡す）は原文から正確に作る。
  if ((v === null || v === undefined) && rawText !== null && rawText !== undefined)
    return decimalFromLiteralRaw(rawText, fail);
  if (typeof v === "number") {
    if (rawText !== null && rawText !== undefined)
      return decimalFromLiteralRaw(rawText, fail);
    if (Number.isInteger(v)) {
      // Y2 仕上げ照合（実測）：整数値の倍精度（1e29 等）も decimal の
      // 範囲外なら OverflowException。BigInt 化は正確なので境界で判定。
      const big = BigInt(v);
      if (big > DEC_MAX_MANTISSA || big < -DEC_MAX_MANTISSA)
        fail("decimal の範囲外です", "OverflowException");
      return makeDecimal(big, 0);
    }
    return decFromDoubleValue(v, argType === "float" ? 7 : 15, fail);
  }
  if (typeof v === "string" && v.length === 1)
    return makeDecimal(BigInt(v.charCodeAt(0)), 0);
  if (typeof v === "boolean")
    fail("bool から decimal へのキャストはありません", "CompileError");
  fail("decimal へキャストできるのは数値と char だけです", "CompileError");
  return null;
}

// ---- CultureInfo（測定表に基づく値） ----
// 表は実 .NET 8.0.428 で CurrentCulture／CurrentUICulture を ja-JP に
// 固定して測定した値そのもの（DisplayName が UI カルチャ依存である
// ことまで含めて再現する）。表に無いカルチャ名は ICU が合成する値
// を再現できないため、捏造せず名前を挙げて止める。
const CULTURE_TABLE = {
  "ja-JP": {
    name: "ja-JP", english: "Japanese (Japan)", display: "日本語 (日本)", native: "日本語 (日本)", two: "ja", three: "jpn", neutral: false, parent: "ja",
    dtf: { shortDate: "yyyy/MM/dd", longDate: "yyyy年M月d日dddd", shortTime: "H:mm", longTime: "H:mm:ss", full: "yyyy年M月d日dddd H:mm:ss", monthDay: "M月d日", yearMonth: "yyyy年M月", sortable: "yyyy'-'MM'-'dd'T'HH':'mm':'ss", universal: "yyyy'-'MM'-'dd HH':'mm':'ss'Z'", rfc1123: "ddd, dd MMM yyyy HH':'mm':'ss 'GMT'", dateSep: "/", timeSep: ":", am: "午前", pm: "午後", firstDay: "Sunday" },
    nf: { currencySymbol: "￥", currencyDigits: 0, numberDigits: 3, groupSep: ",", decimalSep: ".", currencyGroupSep: ",", currencyDecimalSep: ".", percent: "%", negSign: "-", posSign: "+", nan: "NaN", posInf: "∞", negInf: "-∞" },
  },
  "ja": {
    name: "ja", english: "Japanese", display: "日本語", native: "日本語", two: "ja", three: "jpn", neutral: true, parent: "",
    dtf: { shortDate: "yyyy/MM/dd", longDate: "yyyy年M月d日dddd", shortTime: "H:mm", longTime: "H:mm:ss", full: "yyyy年M月d日dddd H:mm:ss", monthDay: "M月d日", yearMonth: "yyyy年M月", sortable: "yyyy'-'MM'-'dd'T'HH':'mm':'ss", universal: "yyyy'-'MM'-'dd HH':'mm':'ss'Z'", rfc1123: "ddd, dd MMM yyyy HH':'mm':'ss 'GMT'", dateSep: "/", timeSep: ":", am: "午前", pm: "午後", firstDay: "Sunday" },
    nf: { currencySymbol: "¤", currencyDigits: 2, numberDigits: 3, groupSep: ",", decimalSep: ".", currencyGroupSep: ",", currencyDecimalSep: ".", percent: "%", negSign: "-", posSign: "+", nan: "NaN", posInf: "∞", negInf: "-∞" },
  },
  "en-US": {
    name: "en-US", english: "English (United States)", display: "英語 (アメリカ合衆国)", native: "English (United States)", two: "en", three: "eng", neutral: false, parent: "en",
    dtf: { shortDate: "M/d/yyyy", longDate: "dddd, MMMM d, yyyy", shortTime: "h:mm tt", longTime: "h:mm:ss tt", full: "dddd, MMMM d, yyyy h:mm:ss tt", monthDay: "MMMM d", yearMonth: "MMMM yyyy", sortable: "yyyy'-'MM'-'dd'T'HH':'mm':'ss", universal: "yyyy'-'MM'-'dd HH':'mm':'ss'Z'", rfc1123: "ddd, dd MMM yyyy HH':'mm':'ss 'GMT'", dateSep: "/", timeSep: ":", am: "AM", pm: "PM", firstDay: "Sunday" },
    nf: { currencySymbol: "$", currencyDigits: 2, numberDigits: 3, groupSep: ",", decimalSep: ".", currencyGroupSep: ",", currencyDecimalSep: ".", percent: "%", negSign: "-", posSign: "+", nan: "NaN", posInf: "∞", negInf: "-∞" },
  },
  "en": {
    name: "en", english: "English", display: "英語", native: "English", two: "en", three: "eng", neutral: true, parent: "",
    dtf: { shortDate: "M/d/yyyy", longDate: "dddd, MMMM d, yyyy", shortTime: "h:mm tt", longTime: "h:mm:ss tt", full: "dddd, MMMM d, yyyy h:mm:ss tt", monthDay: "MMMM d", yearMonth: "MMMM yyyy", sortable: "yyyy'-'MM'-'dd'T'HH':'mm':'ss", universal: "yyyy'-'MM'-'dd HH':'mm':'ss'Z'", rfc1123: "ddd, dd MMM yyyy HH':'mm':'ss 'GMT'", dateSep: "/", timeSep: ":", am: "AM", pm: "PM", firstDay: "Sunday" },
    nf: { currencySymbol: "¤", currencyDigits: 2, numberDigits: 3, groupSep: ",", decimalSep: ".", currencyGroupSep: ",", currencyDecimalSep: ".", percent: "%", negSign: "-", posSign: "+", nan: "NaN", posInf: "∞", negInf: "-∞" },
  },
  "": {
    name: "", english: "Invariant Language (Invariant Country)", display: "Invariant Language (Invariant Country)", native: "Invariant Language (Invariant Country)", two: "iv", three: "ivl", neutral: false, parent: "",
    dtf: { shortDate: "MM/dd/yyyy", longDate: "dddd, dd MMMM yyyy", shortTime: "HH:mm", longTime: "HH:mm:ss", full: "dddd, dd MMMM yyyy HH:mm:ss", monthDay: "MMMM dd", yearMonth: "yyyy MMMM", sortable: "yyyy'-'MM'-'dd'T'HH':'mm':'ss", universal: "yyyy'-'MM'-'dd HH':'mm':'ss'Z'", rfc1123: "ddd, dd MMM yyyy HH':'mm':'ss 'GMT'", dateSep: "/", timeSep: ":", am: "AM", pm: "PM", firstDay: "Sunday" },
    nf: { currencySymbol: "¤", currencyDigits: 2, numberDigits: 2, groupSep: ",", decimalSep: ".", currencyGroupSep: ",", currencyDecimalSep: ".", percent: "%", negSign: "-", posSign: "+", nan: "NaN", posInf: "Infinity", negInf: "-Infinity" },
  },
};
function makeCultureInfo(canonical) {
  const row = CULTURE_TABLE[canonical];
  const ci = {
    __adv: "CultureInfo",
    __name: canonical,
    Name: row.name,
    EnglishName: row.english,
    DisplayName: row.display,
    NativeName: row.native,
    TwoLetterISOLanguageName: row.two,
    ThreeLetterISOLanguageName: row.three,
    IsNeutralCulture: row.neutral,
    DateTimeFormat: {
      __adv: "DateTimeFormatInfo",
      ShortDatePattern: row.dtf.shortDate,
      LongDatePattern: row.dtf.longDate,
      ShortTimePattern: row.dtf.shortTime,
      LongTimePattern: row.dtf.longTime,
      FullDateTimePattern: row.dtf.full,
      MonthDayPattern: row.dtf.monthDay,
      YearMonthPattern: row.dtf.yearMonth,
      SortableDateTimePattern: row.dtf.sortable,
      UniversalSortableDateTimePattern: row.dtf.universal,
      RFC1123Pattern: row.dtf.rfc1123,
      DateSeparator: row.dtf.dateSep,
      TimeSeparator: row.dtf.timeSep,
      AMDesignator: row.dtf.am,
      PMDesignator: row.dtf.pm,
      FirstDayOfWeek: row.dtf.firstDay,
    },
    NumberFormat: {
      __adv: "NumberFormatInfo",
      CurrencySymbol: row.nf.currencySymbol,
      CurrencyDecimalDigits: row.nf.currencyDigits,
      NumberDecimalDigits: row.nf.numberDigits,
      NumberGroupSeparator: row.nf.groupSep,
      NumberDecimalSeparator: row.nf.decimalSep,
      CurrencyGroupSeparator: row.nf.currencyGroupSep,
      CurrencyDecimalSeparator: row.nf.currencyDecimalSep,
      PercentSymbol: row.nf.percent,
      NegativeSign: row.nf.negSign,
      PositiveSign: row.nf.posSign,
      NaNSymbol: row.nf.nan,
      PositiveInfinitySymbol: row.nf.posInf,
      NegativeInfinitySymbol: row.nf.negInf,
    },
  };
  // Parent は不変カルチャでは自分自身（実 .NET の規約）。
  ci.Parent = canonical === "" ? ci : makeCultureInfo(row.parent);
  return ci;
}
// GetCultureInfo のインスタンスキャッシュ（正準名→値）。
const CULTURE_INFO_CACHE = new Map();
function cultureFromName(name, fail, unsupported) {
  if (name === null || name === undefined)
    fail("カルチャ名が null です", "ArgumentNullException");
  if (typeof name !== "string")
    fail("カルチャ名は文字列です", "CompileError");
  const key = Object.keys(CULTURE_TABLE).find(
    (k) => k.toLowerCase() === name.toLowerCase(),
  );
  if (key !== undefined) return makeCultureInfo(key);
  // 構造的にあり得ない名前は実 .NET でも CultureNotFoundException
  // （実測："!!"、"x"、"a b"、9文字以上の第1サブタグ）。
  const primary = name.split(/[-_]/)[0];
  if (!/^[A-Za-z0-9_-]+$/.test(name) || primary.length < 2 || primary.length > 8)
    fail(`カルチャ '${name}' は見つかりません`, "CultureNotFoundException");
  unsupported(
    `CultureInfo（カルチャ '${name}' は測定表に無いため、実行環境の ICU が合成する値を再現できません）`,
  );
  return null;
}

// ---- Type 値（typeof の結果） ----
const TYPE_SYS_BY_ALIAS = {
  int: "Int32", long: "Int64", short: "Int16", ushort: "UInt16",
  uint: "UInt32", ulong: "UInt64", byte: "Byte", sbyte: "SByte",
  float: "Single", double: "Double", bool: "Boolean", char: "Char",
  string: "String", decimal: "Decimal", object: "Object", void: "Void",
};
const TYPE_SYS_NAMES = new Set([
  "Int32", "Int64", "Int16", "UInt16", "UInt32", "UInt64", "Byte",
  "SByte", "Single", "Double", "Boolean", "Char", "String", "Decimal",
  "Object", "Void", "DateTime", "TimeSpan",
]);
// typeof の対象型テキスト（別名・CLR 名・System. 付き、配列接尾辞）を
// Type 値にする。対応表に無い型（ジェネリック型・自作クラス等）は
// null を返し、呼び出し側が型名を挙げて止める。
export function makeTypeValue(typeText) {
  let t = String(typeText).replace(/\s+/g, "");
  let suffix = "";
  let sm;
  while ((sm = /\[,*\]$/.exec(t))) {
    suffix = sm[0] + suffix;
    t = t.slice(0, t.length - sm[0].length);
  }
  if (t.startsWith("System.")) t = t.slice("System.".length);
  const sys = TYPE_SYS_BY_ALIAS[t] || (TYPE_SYS_NAMES.has(t) ? t : null);
  if (!sys) return null;
  return {
    __adv: "Type",
    __sys: sys,
    __suffix: suffix,
    Name: sys + suffix,
    FullName: "System." + sys + suffix,
  };
}

// ---- ラムダ値と呼び出し ----
// ラムダ式は式形式だけを値にする（文形式はパーサが名前を挙げて止め
// る）。呼び出しは同期実行に限られるため、引数を仮引数名へ一時的に
// 結束し（保存→復元）、本体式を同じ状態で読む。外側変数の捕捉は
// 実 C# どおり参照として効く（ForEach での累積代入が実測一致）。
function isLambdaValue(v) {
  return v?.__adv === "Lambda";
}
export function makeLambdaValue(params, body, line) {
  return { __adv: "Lambda", params, body, line };
}
function invokeLambda(env, lambda, callArgs, paramTypes, forceExec = false) {
  const { ctx, H } = env;
  const s = ctx.s;
  const api = ctx.api;
  // XSEM-R16-04（修正バッチ59）：ForEach のアクションや RemoveAll
  // の述語のように、本体の実行自体（副作用・値に依存しない効果）
  // が意味を持つ呼び出しでは、要素が未確定でも本体を実行する。
  // 従来の早期返却は本体を一切実行せず、z++ や WriteLine まで
  // 消失させていた。forceExec の場合だけ早期返却を外し、仮引数へ
  // 未確定値を束縛したまま本体を読む（本体内の未確定参照は通常の
  // 伝播規則で未確定になる）。
  // 修正バッチ84（F9-FX-01）：実行経路でも第1引数の宣言型と要素型
  // を照合する（LINQ 照合段 advancedLinqOverloadError が届かない
  // デリゲート表面＝ForEach／FindAll／ConvertAll 等のため。恒等
  // ラムダの早期返却より前に置く）。反変は参照型要素→object の
  // み合法（CP0 第2部 V8）。
  {
    const p0 = lambda?.params?.[0];
    const e0 = paramTypes?.[0];
    if (p0?.type && e0) {
      // 修正バッチ90（F15-XPARSE-B-01）：型テキストの空白差（利用者
      // 記述の "KeyValuePair<string,int>" と合成名 "KeyValuePair<
      // string, int>"）で不一致にしない。ジェネリック要素型の合成名
      // は ", " 区切りで作られるため、空白を除いて照合する。
      const d = csNormTypeName(p0.type)?.replace(/\s+/g, "");
      const e = csNormTypeName(e0)?.replace(/\s+/g, "");
      if (d && e && String(d).toLowerCase() !== String(e).toLowerCase()) {
        const eVal =
          [...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === String(e).toLowerCase()) ||
          ["guid", "datetimeoffset", "dateonly", "timeonly", "dayofweek", "consolecolor", "stringcomparison", "midpointrounding", "culturetypes"].includes(String(e).toLowerCase()) ||
          // 修正バッチ91（F16-XPARSE-B-01）：KeyValuePair<K,V> は
          // 構造体（値型）であり、object 引数の一致扱い（参照型要素
          // のみ合法）から外す。スカラ値型要素と同じく CS0411。
          String(e).toLowerCase().startsWith("keyvaluepair<");
        if (!(d === "object" && !eVal))
          env.fail(`ラムダ式の引数型 '${p0.type}' が要素型と一致しません（CS0411）`, "CompileError");
      }
    }
  }
  // 修正バッチ66（XPATH-R23-02）：恒等ラムダ（x => x）は引数その
  // ものを返すため、要素が未確定でも出自（同一性・長さ形式の導出）
  // を保ったまま返す。従来は派生した未確定値へ化け、ConvertAll
  // 経由要素だけ出所文字列長と相関しなくなっていた（素の要素・
  // ToList 経由は相関する確立表面との表面間矛盾）。
  if (
    lambda?.body?.k === "var" &&
    (lambda.params || []).length >= 1 &&
    lambda.body.name === lambda.params[0].name
  )
    return callArgs[0];
  if (!forceExec && callArgs.some((v) => isUnk(H, v)))
    return derivedUnknown("未確定の要素に対するラムダの結果", ...callArgs);
  const params = lambda.params;
  const saved = params.map((p) => ({
    name: p.name,
    hasV: Object.hasOwn(s.vars, p.name),
    v: s.vars[p.name],
    hasT: s.types ? Object.hasOwn(s.types, p.name) : false,
    t: s.types ? s.types[p.name] : undefined,
  }));
  try {
    params.forEach((p, i) => {
      s.vars[p.name] = callArgs[i];
      if (s.types) {
        // 修正バッチ85（G04-CS2／CP0 §3.5）：本体のメンバー検査は
        // V8 束縛で確定した宣言引数型で行う（要素型で代用しない）。
        const t = p.type || (paramTypes && paramTypes[i]) || null;
        if (t) s.types[p.name] = t;
        else delete s.types[p.name];
      }
    });
    return api.read(lambda.body, s);
  } finally {
    for (const sv of saved) {
      if (sv.hasV) s.vars[sv.name] = sv.v;
      else delete s.vars[sv.name];
      if (s.types) {
        if (sv.hasT) s.types[sv.name] = sv.t;
        else delete s.types[sv.name];
      }
    }
  }
}
// 述語位置の引数がラムダでなければ、その形を名指して止める。
function lambdaArg(env, v, what) {
  if (isLambdaValue(v)) return v;
  env.unsupported(`${what}（ラムダ式以外の引数）`);
  return null;
}
// 述語の評価（結果が bool でない形は実 C# でもコンパイルエラー）。
function callPredicate(env, lambda, x, i, elemAlias, forceExec = false) {
  const r = invokeLambda(
    env,
    lambda,
    lambda.params.length >= 2 ? [x, i] : [x],
    [elemAlias, "int"],
    forceExec,
  );
  if (isUnk(env.H, r)) return r;
  if (typeof r !== "boolean")
    env.fail("ラムダ式の結果は bool でなければなりません", "CompileError");
  return r;
}
// XSEM-R16-03（修正バッチ59）：同一同一性の未確定値同士の等号は
// 決定的に真（不等号は偽）。述語を実際に実行して得た ==／!= の
// 記号結果について、被演算子が同一同一性なら確定値へ解決する。
function resolveIdentityPredicate(r) {
  if (r && typeof r === "object" && (r.op === "==" || r.op === "!=") && r.a !== undefined && r.b !== undefined) {
    const same = r.a === r.b || (r.a?.id != null && r.a.id === r.b?.id);
    if (same) return r.op === "==";
  }
  return r;
}
// セレクタの評価（添字付きオーバーロードは仮引数2つのときだけ渡す）。
function callSelector(env, lambda, x, i, elemAlias) {
  return invokeLambda(
    env,
    lambda,
    lambda.params.length >= 2 ? [x, i] : [x],
    [elemAlias, "int"],
  );
}
// CS-R10-05：ラムダ本体の静的な結果型（System 型名）。仮引数へ
// 要素型を割り当てた状態で typeOf を取り、状態は元へ戻す。実行は
// しないため、空シーケンスでも副作用なく型だけを推定できる。
function lambdaResultSys(env, lambda, elemAlias) {
  const { ctx, H } = env;
  const s = ctx.s;
  if (!s?.types || !lambda?.body) return null;
  const params = lambda.params || [];
  const saved = params.map((p) => ({
    name: p.name,
    hasT: Object.hasOwn(s.types, p.name),
    t: s.types[p.name],
  }));
  try {
    params.forEach((p, i) => {
      const t = i === 0 ? elemAlias : "int";
      if (t) s.types[p.name] = t;
      else delete s.types[p.name];
    });
    const t = H.typeOf(lambda.body, s);
    if (!t) return null;
    return CS_SYSTEM_NAMES[t] || (t === "DateTime" || t === "TimeSpan" || t === "Decimal" ? t : null);
  } catch {
    return null;
  } finally {
    for (const sv of saved) {
      if (sv.hasT) s.types[sv.name] = sv.t;
      else delete s.types[sv.name];
    }
  }
}
// シーケンスとして読める値の要素列（LINQ ハンドラ共通）。
function seqItems(v) {
  if (Array.isArray(v)) return [...v];
  if (v?.__adv === "ReadOnlyList") return [...v.__src];
  if (v?.__adv === "OrderedEnumerable") return [...v.__items];
  if (v?.__adv === "Grouping") return [...v.__items];
  if (v?.__adv === "Lookup") return [...v.__groups];
  if (v?.__adv === "Dictionary") return dictEntries(v);
  if (typeof v === "string") return v.split("");
  return null;
}
// 順序付きシーケンス（OrderBy の結果）。ThenBy はキー列を追加して
// 安定ソートし直す。実 .NET の順序意味論（安定・null キーは最小）。
function makeOrdered(items, keyTuples, keyDirs, elemSys, keySysList) {
  const arr = [...items];
  arr.__adv = "OrderedEnumerable";
  arr.__items = [...items];
  arr.__keyTuples = keyTuples;
  arr.__keyDirs = keyDirs;
  arr.__elemSys = elemSys || "Object";
  arr.__keySysList = keySysList || [];
  return arr;
}
function compareKeys(a, b, fail) {
  if (a === null || a === undefined) return b === null || b === undefined ? 0 : -1;
  if (b === null || b === undefined) return 1;
  const c = compareValues(a, b);
  if (c === null) fail("キーを比較できません", "InvalidOperationException");
  return c;
}
function sortIndexByKeyTuples(items, keyTuples, keyDirs, fail) {
  const idx = items.map((_, i) => i);
  idx.sort((ia, ib) => {
    const ta = keyTuples[ia], tb = keyTuples[ib];
    for (let k = 0; k < ta.length; k++) {
      const c = compareKeys(ta[k], tb[k], fail);
      if (c !== 0) return keyDirs[k] ? -c : c;
    }
    return ia - ib;
  });
  return idx;
}
// （CLR 型名→エイリアスの変換は既存の sysToAlias を使う。）
function makeGrouping(key, items, elemSys, keySys) {
  return { __adv: "Grouping", Key: key, __items: [...items], __elemSys: elemSys || "Object", __keySys: keySys || "Object" };
}
function makeLookup(groups, keySys, elemSys) {
  const obj = {
    __adv: "Lookup",
    __groups: groups,
    __keySys: keySys || "Object",
    __elemSys: elemSys || "Object",
    Count: groups.length,
  };
  return obj;
}
// グループ化（キーの初出順・要素の元順を保持。実測で確認）。
function groupByCore(env, src, keyLambda, elemLambda, elemAlias) {
  const groups = [];
  for (let i = 0; i < src.length; i++) {
    const key = callSelector(env, keyLambda, src[i], i, elemAlias);
    if (isUnk(env.H, key)) return null;
    const elem = elemLambda
      ? callSelector(env, elemLambda, src[i], i, elemAlias)
      : src[i];
    let g = groups.find((g) => valueEquals(g.key, key));
    if (!g) {
      g = { key, items: [] };
      groups.push(g);
    }
    g.items.push(elem);
  }
  return groups;
}
// === 拡張フェーズ3 ブロックY2（C#）：decimal／CultureInfo／Type／正確な64ビット値／ラムダ基盤（ここまで） ===

// ================= 静的ディスパッチ =================
function dispatchStatic(type, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s, api, node } = ctx;
  const argc = (n, what) => { if (values.length !== n) fail(`${what} の引数の数が違います（${values.length}個）`, "CompileError"); };
  // 修正バッチ75（UC-CFAM-CS-R32-01 の統括裁定による欠陥化・
  // 是正）：Parse 系（整数型／Double／Single／Decimal）の追加
  // 引数形の帰属。実在形は (string)／(string, NumberStyles)／
  // (string, IFormatProvider)／(string, NumberStyles,
  // IFormatProvider) で、実 csc 8.0.428 の帰属は主経路／対照
  // 経路の2経路で実測：0 引数と 4 引数以上は CS1501、追加引数の
  // 型が NumberStyles／IFormatProvider へ変換できない形は
  // CS1503（int.Parse("1", 2, 3) が典型で、従来は「引数の数が
  // 違います」と個数へ誤帰属していた）。変換できる形（NumberStyles
  // 値・CultureInfo・null プロバイダ・整数リテラル 0 の列挙変換）は
  // アプリ未実装のオーバーロードとして正直に名指す（バッチ44の
  // Double.Parse 裁定と同旨）。戻り値：1 引数形なら false（通常
  // 経路へ進む）、それ以外は fail／unsupported で止める。
  const parseArity = (typeName) => {
    const nArgs = values.length;
    if (nArgs === 1) return false;
    if (nArgs === 0 || nArgs >= 4)
      fail(`'${typeName}.Parse' に引数 ${nArgs} 個のオーバーロードはありません（CS1501）`, "CompileError");
    const typeText = (i) => { try { return H.typeOf(args[i], s); } catch { return null; } };
    const isStyles = (i, t) =>
      (!!t && String(t).includes("NumberStyles")) ||
      (args[i]?.k === "literal" && args[i].value === 0);
    const isProvider = (i, t) =>
      values[i]?.__adv === "CultureInfo" || t === "null" ||
      (!!t && (String(t).includes("CultureInfo") || String(t).includes("IFormatProvider") || String(t).includes("NumberFormatInfo")));
    if (nArgs === 2) {
      const t = typeText(1);
      if (t && !isStyles(1, t) && !isProvider(1, t))
        fail(`引数を 'NumberStyles'／'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
      unsupported(`${typeName}.Parse のこのオーバーロード（NumberStyles／IFormatProvider 等の追加引数形）`);
    }
    const t1 = typeText(1), t2 = typeText(2);
    if (t1 && !isStyles(1, t1))
      fail(`引数を 'NumberStyles' へ変換できません（CS1503）`, "CompileError");
    if (t2 && !isProvider(2, t2))
      fail(`引数を 'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
    unsupported(`${typeName}.Parse のこのオーバーロード（NumberStyles／IFormatProvider 等の追加引数形）`);
    return true;
  };
  const anyUnknown = values.some((v) => isUnk(H, v));
  switch (type) {
    case "String": return staticString(method, env);
    case "Math": return staticMath(method, env);
    case "Console": return staticConsole(method, env);
    case "Convert": return staticConvert(method, env);
    case "Array": return staticArray(method, env);
    case "Char": return staticChar(method, env);
    case "DateTime": return staticDateTime(method, env);
    case "TimeSpan": return staticTimeSpan(method, env);
    case "Enumerable": return enumerableCall(null, null, method, env, true);
    case "CultureInfo": {
      // === 拡張フェーズ3 ブロックY2（C#）：CultureInfo の生成 ===
      // 測定表（ja-JP／ja／en-US／en／不変）にある名前だけを値にする。
      // 表に無い名前は cultureFromName が理由を挙げて止める。
      if (method === "GetCultureInfo") {
        if (values.length !== 1) return null;
        if (isUnk(H, values[0])) return { value: H.unknown("未確定のカルチャ名") };
        // Y2 仕上げ照合（実 dotnet 8.0.428 実測）：GetCultureInfo は
        // キャッシュされた同一インスタンスを返す（== が True になる。
        // Object.ReferenceEquals でも True）。new CultureInfo は毎回
        // 別インスタンス（== は False、Equals は True）。
        const v = cultureFromName(values[0], fail, unsupported);
        if (!v) return null;
        const cached = CULTURE_INFO_CACHE.get(v.__name);
        if (cached) return { value: cached };
        CULTURE_INFO_CACHE.set(v.__name, v);
        return { value: v };
      }
      if (method === "CreateSpecificCulture") {
        if (values.length !== 1) return null;
        if (isUnk(H, values[0])) return { value: H.unknown("未確定のカルチャ名") };
        const v = cultureFromName(values[0], fail, unsupported);
        if (!v) return null;
        // 中立カルチャは対応する特定カルチャへ（実測：ja→ja-JP、
        // en→en-US）。特定カルチャと不変カルチャはそのまま。
        if (v.__name === "ja") return { value: makeCultureInfo("ja-JP") };
        if (v.__name === "en") return { value: makeCultureInfo("en-US") };
        return { value: v };
      }
      if (method === "GetCultures")
        unsupported("CultureInfo.GetCultures（返されるカルチャの集合は実行環境の ICU データに依存し、固定の値として再現できません）");
      else
        unsupported(`CultureInfo.${method}`);
      return null;
    }
    case "StringBuilder":
    case "Random":
      return null; // 静的メソッドは無い（インスタンス生成自体が到達不能）
    case "Object":
      if (method === "Equals") {
        argc(2, "Object.Equals");
        if (anyUnknown) return { value: H.unknown("未確定の値の比較") };
        return { value: valueEquals(values[0], values[1]) };
      }
      if (method === "ReferenceEquals") unsupported("Object.ReferenceEquals（参照の同一性）");
      return null;
    case "Decimal": {
      // === 拡張フェーズ3 ブロックY2（C#）：Decimal.Parse ===
      // TryParse は c-family.js の TryParse 一般化ブロックが担う。
      if (method === "Parse") {
        // 修正バッチ75：追加引数形の帰属は parseArity が担う
        // （従来は個数不一致が汎用停止に落ちていた）。
        parseArity(type);
        if (isUnk(H, values[0])) return { value: H.unknown("未確定の文字列の Parse") };
        return { value: decParseText(values[0], fail) };
      }
      if (method === "TryParse") return null;
      return null;
    }
    default: {
      // 数値型・Boolean の Parse
      if (["Byte", "SByte", "Int16", "UInt16", "Int32", "UInt32", "Int64", "UInt64"].includes(type)) {
        if (method === "Parse") {
          // 修正バッチ75：追加引数形の帰属は parseArity が担う
          // （従来は個数不一致を一律「引数の数が違います」とし、
          // 実在する3引数形の型不一致まで個数へ誤帰属していた）。
          parseArity(type);
          if (anyUnknown) return { value: H.unknown("未確定の文字列の Parse") };
          const r = parseInteger(values[0], type, fail);
          // バッチ100 CSC-01：2^53 超の64ビット値は正確値ラッパー
          // （int64Value）で保持する。従来は「実行時に決まる：…Parse の
          // 結果（64ビット値）」というプレースホルダ文がプログラム出力に
          // 混入していた（実 csc は値そのものを出力する）。
          if (typeof r === "object") return { value: int64Value(r.big) };
          return { value: r };
        }
        // E4：TryParse は c-family.js の TryParse 一般化ブロックが
        // 意味論を持つため、ここでは扱わない（到達しない防御的経路）。
        if (method === "TryParse") return null;
        // 修正バッチ100（CSC-03）：Int32.DivRem／Int64.DivRem。
        if (method === "DivRem" && ["Int32", "Int64"].includes(type))
          return divRemImpl(env, type);
        return null;
      }
      if (type === "Double" || type === "Single") {
        // バッチ100 CSC-02：IsNaN／IsInfinity／IsFinite 等は実在する
        // 基本メンバーだが、実在名表と静的ディスパッチの双方から漏れて
        // 「定義がありません（CS0117）」という虚偽原因になっていた。
        if (["IsNaN", "IsInfinity", "IsPositiveInfinity", "IsNegativeInfinity", "IsFinite", "IsNormal", "IsSubnormal"].includes(method)) {
          if (values.length !== 1) {
            // 修正バッチ101（F25B-07）：0 引数形は実 csc CS7036
            // （単一オーバーロードの必須引数欠落。実 Roslyn csc
            // 8.0.428 で double／float × Is* 7種＝14表面＋表記
            // バリアント4形の行列を実測し全件 CS7036 を確認）、
            // 超過形（2個以上）は従来どおり CS1501。
            if (values.length === 0)
              fail(`'${method}' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
            fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
          }
          if (anyUnknown) return { value: H.unknown("未確定の値の判定") };
          const v = values[0];
          if (typeof v !== "number") return null;
          const minNormal = type === "Single" ? 1.17549435e-38 : 2.2250738585072014e-308;
          if (method === "IsNaN") return { value: Number.isNaN(v) };
          if (method === "IsInfinity") return { value: v === Infinity || v === -Infinity };
          if (method === "IsPositiveInfinity") return { value: v === Infinity };
          if (method === "IsNegativeInfinity") return { value: v === -Infinity };
          if (method === "IsFinite") return { value: Number.isFinite(v) };
          if (method === "IsNormal") return { value: Number.isFinite(v) && v !== 0 && Math.abs(v) >= minNormal };
          return { value: v !== 0 && Number.isFinite(v) && Math.abs(v) < minNormal };
        }
        if (method === "Parse") {
          // 統合バッチ44（CFAM 観察への裁定）：2引数形（IFormatProvider 等）は
          // 引数個数の失敗ではなく未対応のオーバーロードとして名指す。
          // 修正バッチ75：その前提のうえで、型が変換できない追加
          // 引数形は実 csc どおり CS1503、個数自体が実在しない形は
          // CS1501 へ帰属を分ける（parseArity。変換できる形の
          // 名指し文言はバッチ44の裁定を維持する）。
          parseArity(type);
          if (anyUnknown) return { value: H.unknown("未確定の文字列の Parse") };
          const v = parseDoubleValue(values[0], fail);
          return { value: type === "Single" ? Math.fround(v) : v };
        }
        // E4：同上（Single.TryParse は c-family.js 側で意味論を持つ）。
        if (method === "TryParse") return null;
        return null;
      }
      if (type === "Boolean") {
        if (method === "Parse") {
          // 修正バッチ75：Boolean.Parse の実在形は (string) のみで、
          // 個数不一致は実 csc CS1501（2引数形を主経路／対照経路
          // の2経路で実測）。従来は「引数の数が違います」の
          // コードなし文言だった。
          if (values.length !== 1)
            fail(`'Boolean.Parse' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
          if (anyUnknown) return { value: H.unknown("未確定の文字列の Parse") };
          return { value: parseBoolValue(values[0], fail) };
        }
        // E4：Boolean.TryParse は c-family.js 側で意味論を持つ。
        if (method === "TryParse") return null;
        return null;
      }
      return null;
    }
  }
}
function staticString(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  const anyUnknown = values.some((v) => isUnk(H, v));
  switch (method) {
    case "IsNullOrEmpty":
      // 修正バッチ76（CFAM-CS-B 一般形）：不足＝CS7036／超過＝CS1501（実測）。
      if (values.length !== 1) {
        if (values.length === 0)
          fail(`'IsNullOrEmpty' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
        fail(`'IsNullOrEmpty' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      // 修正バッチ82（G05-F7-03）：引数の静的型が string でない形
      // （int／double／bool リテラル、char リテラル、int 変数等）は
      // 値が False に確定していた（誤値）。実 Roslyn csc 8.0.428
      // 実測では全て CS1503 で、受理は string 型と null のみ。
      // 型が解決できない引数は従来どおり通す。
      {
        let tN = null;
        try { tN = H.typeOf(args[0], s); } catch { tN = null; }
        const tn = tN ? String(tN).replace(/^System\./, "").replace(/\?$/, "") : null;
        if (tn && tn !== "string" && tn !== "null")
          fail(`引数を 'string' へ変換できません（CS1503）`, "CompileError");
      }
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の文字列が null か空か") };
      return { value: values[0] === null || values[0] === "" };
    case "IsNullOrWhiteSpace":
      if (values.length !== 1) {
        if (values.length === 0)
          fail(`'IsNullOrWhiteSpace' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
        fail(`'IsNullOrWhiteSpace' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      // 修正バッチ82（G05-F7-03）：IsNullOrEmpty と同じ引数型照合。
      {
        let tN = null;
        try { tN = H.typeOf(args[0], s); } catch { tN = null; }
        const tn = tN ? String(tN).replace(/^System\./, "").replace(/\?$/, "") : null;
        if (tn && tn !== "string" && tn !== "null")
          fail(`引数を 'string' へ変換できません（CS1503）`, "CompileError");
      }
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の文字列が空白だけか") };
      return { value: values[0] === null || (typeof values[0] === "string" && values[0].trim() === "") };
    case "Concat": {
      // 修正バッチ61（統合裁定2・CFAM-CS-R18-01）：単一コレクション
      // 引数形（Concat<T>(IEnumerable<T>)）は要素を列挙するため、
      // 個数が未確定のコレクションでは物理要素（空〜部分的）だけを
      // 繋ぐと "" へ具体化する。要素の未確定とは別軸で先に拾う。
      // 複数引数形は object オーバーロード（型名への文字列化）であり
      // 対象外。
      if (values.length === 1 && Array.isArray(values[0]) && advancedCollCountUnknown(values[0]))
        return { value: H.unknown("未確定の個数のコレクションを含む Concat") };
      // CFAM-CS-R14-02（修正バッチ57）：要素が未確定の配列・コレクション
      // も伝播させる。トップレベルだけ見ると要素の未確定値が
      // csToString で "[object Object]" へ化けていた。
      // XPATH-R16-01（修正バッチ59）：未確定を含む Concat は、C# の
      // `+` 連結（baseBinary）が作るのと同じ正準形（op:"+" の記号木、
      // 同一性も `+` 形と一致）へ畳み込む。従来は無関係な派生アトム
      // だったため、長さの線形相関が失われ、`+` 形との等号比較が
      // 「未対応」で停止していた（PA の Concatenate は統一済み）。
      if (anyUnknown || values.some((v) => anyUnkValue(H, v))) {
        const operands = values.length === 1 && Array.isArray(values[0]) ? values[0] : values;
        const asOperand = (v, node) => {
          if (isUnk(H, v)) return v;
          const t = csToString(H, v, node ?? null, s);
          return t;
        };
        let acc = null;
        for (let i = 0; i < operands.length; i++) {
          const o = asOperand(operands[i], values.length === 1 && Array.isArray(values[0]) ? null : args[i]);
          if (acc === null) { acc = o; continue; }
          if (!isUnk(H, acc) && !isUnk(H, o) && typeof acc === "string" && typeof o === "string")
            acc = acc + o;
          else
            acc = { ...contractUnknown(`${formatModelValue(acc)} + ${formatModelValue(o)}`), op: "+", a: acc, b: o };
        }
        return { value: acc ?? "" };
      }
      if (values.length === 1 && Array.isArray(values[0]))
        return { value: values[0].map((v, i) => csToString(H, v, null, s)).join("") };
      return { value: values.map((v, i) => csToString(H, v, args[i], s)).join("") };
    }
    case "Join": {
      // 修正バッチ76（CFAM-CS-F1-04）：String.Join() の 0 引数形は
      // 実 csc CS1501（実測）。1 引数形は params 形として実在する
      // ため対象外（区切りだけ渡す形は空文字列を返す）。
      if (values.length === 0)
        fail(`'Join' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length < 2) {
        if (isUnk(H, values[0])) return { value: H.unknown("未確定の区切りによる Join") };
        if (typeof values[0] !== "string" && values[0] !== null) fail("String.Join の第1引数は文字列です", "CompileError");
        return { value: "" };
      }
      // 修正バッチ61（統合裁定2・CFAM-CS-R18-01）：列挙対象コレク
      // ション（2引数形と開始位置・個数つき4引数形の第2引数）の
      // 個数が未確定なら、物理要素だけを繋いだ "" へ具体化せず
      // 未確定として伝播させる。3引数形は配列自体が1要素として
      // 文字列化される params Object[] 形であり対象外。
      if (
        (values.length === 2 || values.length === 4) &&
        Array.isArray(values[1]) &&
        advancedCollCountUnknown(values[1])
      )
        return { value: H.unknown("未確定の個数のコレクションを含む Join") };
      // CFAM-CS-R16-05（修正バッチ59）：開始位置・個数つき形の範囲
      // 検証は要素の値に依存しないため、要素に未確定が混ざっても
      // 具体的に与えられた違反は先に止める（実 .NET 8.0.428：
      // start<0／count<0／count>要素数／start>要素数 は要素によらず
      // ArgumentOutOfRangeException）。
      if (values.length === 4 && Array.isArray(values[1])) {
        const arrJ = values[1];
        const stC = !isUnk(H, values[2]) && typeof values[2] === "number" ? values[2] : null;
        const ctC = !isUnk(H, values[3]) && typeof values[3] === "number" ? values[3] : null;
        if (stC !== null && stC < 0) fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        if (ctC !== null && ctC < 0) fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        if (ctC !== null && ctC > arrJ.length) fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        if (stC !== null && stC > arrJ.length) fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        if (stC !== null && ctC !== null && stC + ctC > arrJ.length) fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
      }
      // CFAM-CS-R14-02（修正バッチ57）：配列・コレクションの要素に
      // 未確定値が含まれる場合も伝播させる（Concat と同根）。
      // XPATH-R17-02（修正バッチ60）：区切りが具体文字列（または null
      // ＝空文字列）の場合は、Concat と同じ正準形（op:"+" の記号木）
      // へ畳み込む。従来は不透明な単一アトムだったため、長さが基底と
      // 相関せず、区切りが空の形（Concat と完全等価）でも同一性が
      // 一致しなかった。要素列を取り出せない形・区切り自体が未確定の
      // 形・文字列化できない要素が混ざる形は従来どおり不透明アトム。
      if (anyUnknown || values.some((v) => anyUnkValue(H, v))) {
        const sepJ = values[0];
        if (typeof sepJ === "string" || sepJ === null) {
          let itemsJ = null;
          if (values.length === 2 && Array.isArray(values[1])) itemsJ = values[1];
          else if (values.length === 4 && Array.isArray(values[1])) {
            const stJ = !isUnk(H, values[2]) && typeof values[2] === "number" ? values[2] : null;
            const ctJ = !isUnk(H, values[3]) && typeof values[3] === "number" ? values[3] : null;
            if (stJ !== null && ctJ !== null) itemsJ = values[1].slice(stJ, stJ + ctJ);
          } else if (values.length >= 2 && !Array.isArray(values[1])) itemsJ = values.slice(1);
          if (itemsJ) {
            const operandsJ = [];
            let okJ = true;
            for (let i = 0; i < itemsJ.length; i++) {
              if (i > 0 && sepJ) operandsJ.push(sepJ);
              const it = itemsJ[i];
              if (isUnk(H, it)) operandsJ.push(it);
              else if (typeof it === "string" || typeof it === "number" || typeof it === "boolean" || it === null)
                operandsJ.push(csToString(H, it, null, s));
              else { okJ = false; break; }
            }
            if (okJ) {
              let accJ = null;
              for (const o of operandsJ) {
                if (accJ === null) { accJ = o; continue; }
                if (!isUnk(H, accJ) && !isUnk(H, o) && typeof accJ === "string" && typeof o === "string")
                  accJ = accJ + o;
                else
                  accJ = { ...contractUnknown(`${formatModelValue(accJ)} + ${formatModelValue(o)}`), op: "+", a: accJ, b: o };
              }
              return { value: accJ ?? "" };
            }
          }
        }
        return { value: H.unknown("未確定の値を含む Join") };
      }
      const sep = values[0] === null ? "" : values[0];
      if (typeof sep !== "string") fail("String.Join の第1引数は文字列です", "CompileError");
      const arr = values[1];
      if (arr === null) fail("String.Join の配列が null です", "ArgumentNullException");
      let items;
      if (Array.isArray(arr)) {
        // CS-R10-13：3引数形（区切り＋配列＋値）は、実 .NET では
        // Join(String, params Object[]) が解決され、配列自体が1要素
        // （型名の文字列化）として連結される（実 .NET 8.0.428 実測。
        // 第8試行 R9-11 の未実測推測による CompileError 化は誤り）。
        if (values.length === 3) {
          const items3 = [arr, values[2]];
          const nodes3 = [args[1], args[2]];
          return { value: items3.map((v, i) => csToString(H, v, nodes3[i], s)).join(sep) };
        }
        if (values.length > 4) return null;
        items = arr;
        if (values.length === 4) {
          const start = values[2], count = values[3];
          if (start < 0 || count < 0 || start + count > arr.length)
            fail("String.Join の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          items = arr.slice(start, start + count);
        }
      } else {
        // R9-11（第8試行 CFAM-CS）：params 形（要素を個別に渡す
        // String.Join(separator, "a", "b", ...)）も実 C# の正規の
        // オーバーロード（dotnet 8.0.428 実測）。従来は「第2引数は
        // 配列です」という実物の規則に反する理由で弾いていた。
        items = values.slice(1);
      }
      return { value: items.map((v) => csToString(H, v, null, s)).join(sep) };
    }
    case "Format": {
      // 修正バッチ76（CFAM-CS-F1-04）：String.Format() の 0 引数形は
      // 実 csc CS1501（実測）。
      if (values.length < 1)
        fail(`'Format' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      // CS-R10-18：書式文字列が null の場合はコンパイルエラーではなく
      // 実行時の ArgumentNullException（Learn String.Format 例外欄）。
      if (values[0] === null) fail("String.Format の書式文字列が null です", "ArgumentNullException");
      // XSEM-R13-03（修正バッチ56）：未確定の書式文字列は型停止より先に
      // 伝播させる（従来は型チェックが先にあり到達不能だった）。
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の書式文字列") };
      if (typeof values[0] !== "string") fail("String.Format の第1引数は書式文字列です", "CompileError");
      // XSEM-R14-03（修正バッチ57）：引数が未確定でも、具体的な書式
      // 文字列の検証（対応する '}'・インデックス範囲）は値に依存
      // しないため先に行う。
      validateFormatString(values[0], values.length - 1, fail);
      // XSEM-R17-03（修正バッチ60）：書式指定の検証も値に依存しない
      // ため、未確定で短絡する前に行う（stringFormat 本体と同根）。
      validateFormatSpecsForUnknownArgs(H, values[0], values.slice(1), args.slice(1), s, fail);
      if (anyUnknown) return { value: H.unknown("未確定の値を含む書式結果") };
      return { value: stringFormat(H, values[0], values.slice(1), args.slice(1), s, fail) };
    }
    case "Compare": {
      // 修正バッチ77（CFAM-CS-F2-03／G05-F2-02）：String.Compare の
      // 不足引数形（0／1個）が汎用停止に落ちていた。実 Roslyn csc
      // 8.0.428 の主経路（csc.dll）＋対照経路（dotnet build）の
      // 2経路実測で 0個・1個とも CS1501。4個以上は実在形（5／6個
      // 形）との型照合が別機構のため従来どおり対象外。
      if (values.length < 2)
        fail(`'Compare' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // 修正バッチ78（F3-CS-02）：4引数以上の型照合を接続する
      // （従来は全形が汎用停止）。実 Roslyn csc 8.0.428 実測の格子：
      // 実在形は 5引数 (string, int, string, int, int)＝受理、
      // 4引数 (string, string, bool, CultureInfo) と 7引数
      // (string, int, string, int, int, bool, CultureInfo)／
      // (string, int, string, int, int, CultureInfo,
      // CompareOptions)＝受理（いずれもモデル外のため名指し停止）。
      // それ以外の4〜7引数形は CS1503、8引数以上は CS1501。
      // 引数の静的型が解決できない位置を含む形は従来どおり委ねる。
      // 修正バッチ78 CMPFIX（F3-CS-02 残差）：上の格子に漏れていた
      // 実在形を、実 csc 8.0.428 の全形状実測（4〜7引数×
      // string／int／bool／CultureInfo／CompareOptions の全組合せ
      // 97,500形のバッチコンパイル＋個別実行）で是正する。
      // 反射で確認した過負荷は10本で、4〜7引数の実在形は次の7形：
      // 4引数 (s, s, bool, CultureInfo)／(s, s, CultureInfo,
      // CompareOptions)、5引数 (s, int, s, int, int)、6引数
      // (s, int, s, int, int, bool)／(s, int, s, int, int,
      // StringComparison)、7引数 (…, bool, CultureInfo)／
      // (…, CultureInfo, CompareOptions)。このうち 6引数 bool 形が
      // 漏れて CS1503 の虚偽停止になっていた（本是正で値計算）。
      // あわせて次の実測を格子へ反映する：
      // ・6引数 StringComparison 形は、列挙リテラル 0（=
      //   CurrentCulture）でのみアプリ方言で到達可能（メンバー形・
      //   変数宣言形は従来どおり遮蔽表面で停止）。リテラル 0 形は
      //   文化依存比較として値計算し、1以上のリテラル・int 変数は
      //   実測どおり CS1503。StringComparison 型として解決できる
      //   形はモデル外のため名指し停止にする。
      // ・4引数 (s, s, CultureInfo, CompareOptions) を名指し停止の
      //   実在形へ追加（CompareOptions 位置のリテラル 0 も受理）。
      // ・int 位置への暗黙変換は実測どおり int／char／short／
      //   ushort／byte／sbyte のみ（long／uint／ulong は CS1503）。
      if (values.length >= 8)
        fail(`'Compare' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length >= 4) {
        const argKind = (i) => {
          const a = args[i], v = values[i];
          if (a?.k === "literal" && a.value === null) return "null";
          if (a?.k === "member") return "member";
          let t = null;
          try { t = H.typeOf(a, s); } catch { t = null; }
          if (t) {
            const ts = String(t);
            if (ts.includes("CultureInfo") || ts.includes("IFormatProvider")) return "ci";
            if (ts.includes("CompareOptions")) return "co";
            if (ts.includes("StringComparison")) return "sc";
            if (ts === "string" || ts === "String") return "string";
            if (ts === "bool" || ts === "Boolean") return "bool";
            // CMPFIX 実測：int 位置へ暗黙変換できるのは int／char／
            // short／ushort／byte／sbyte のみ（long／uint／ulong は
            // 実 csc で CS1503）。それらは "other" として扱う。
            if (["int", "short", "ushort", "byte", "sbyte", "char"].includes(ts)) return "int";
            return "other";
          }
          if (v?.__adv === "CultureInfo") return "ci";
          if (typeof v === "string") return "string";
          if (typeof v === "boolean") return "bool";
          if (typeof v === "number" && Number.isInteger(v)) return "int";
          return "unknown";
        };
        const ks = values.map((_, i) => argKind(i));
        const isS = (k) => k === "string" || k === "null";
        const isI = (k) => k === "int";
        const isProv = (k) => k === "ci" || k === "member";
        const isCO = (i) => ks[i] === "co" || ks[i] === "member" || (args[i]?.k === "literal" && args[i].value === 0);
        if (values.length === 5 && isS(ks[0]) && isI(ks[1]) && isS(ks[2]) && isI(ks[3]) && isI(ks[4])) {
          // 実在形 (string, int, string, int, int)：部分文字列同士の比較。
          if (anyUnknown) return { value: H.unknown("未確定の文字列の比較") };
          const a = values[0], b = values[2];
          const ia = values[1], ib = values[3], len = values[4];
          // 修正バッチ79（CS-02a／02b）：null 文字列引数と長さ超過の
          // 丸めを実 .NET 8 ランタイム実測どおりに是正する。従来は
          // null を含む形が全て汎用停止（戻り null）に落ち、長さ超過
          // は ArgumentOutOfRangeException で停止していた。実測の
          // 意味論：null は長さ0として扱われ、インデックスがその
          // 長さを超える形・負数形は AOORE。null 側が関係する形で
          // 長さが0を超えると AOORE（null 側の残量0を超過）。長さ
          // 0の null 形は null＜非 null として -1／1（両 null は 0）。
          // 非 null 側同士では長さは各側の残量へ丸められる（例外に
          // ならない）。6引数 bool 形も同一（直後の分岐と共用）。
          const cmpRangeError = () => fail("String.Compare の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
          const lenA = a === null ? 0 : a.length;
          const lenB = b === null ? 0 : b.length;
          if (ia < 0 || ib < 0 || len < 0 || ia > lenA || ib > lenB) cmpRangeError();
          if ((a === null || b === null) && len > 0) cmpRangeError();
          if (a === null && b === null) return { value: 0 };
          if (a === null) return { value: -1 };
          if (b === null) return { value: 1 };
          const la = Math.min(len, lenA - ia), lb = Math.min(len, lenB - ib);
          return { value: cultureCompare(a.slice(ia, ia + la), b.slice(ib, ib + lb)) };
        }
        if (values.length === 6 && isS(ks[0]) && isI(ks[1]) && isS(ks[2]) && isI(ks[3]) && isI(ks[4]) &&
          (ks[5] === "bool" || (ks[5] === "int" && args[5]?.k === "literal" && args[5].value === 0))) {
          // CMPFIX 実在形 (string, int, string, int, int, bool)：
          // 部分文字列同士の比較で、bool=true は大小文字を区別しない
          // （実 csc 実測：Compare("AbC",0,"aBd",0,2,true)＝0、
          // false＝1）。末尾リテラル 0 の形は StringComparison
          // への変換（=CurrentCulture）で受理される実在形のため、
          // 文化依存比較として同じく値計算する（実測：同形＝1 で
          // 大小文字を区別）。範囲・null の扱いは 5引数形と同一に
          // そろえる（バッチ78の既存表面を維持）。
          if (anyUnknown) return { value: H.unknown("未確定の文字列の比較") };
          const a = values[0], b = values[2];
          const ia = values[1], ib = values[3], len = values[4];
          // 修正バッチ79（CS-02a／02b）：null と長さ超過の丸めは
          // 5引数形と同一の実測意味論（上記分岐の注記を参照）。
          const lenA = a === null ? 0 : a.length;
          const lenB = b === null ? 0 : b.length;
          if (ia < 0 || ib < 0 || len < 0 || ia > lenA || ib > lenB)
            fail("String.Compare の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
          if ((a === null || b === null) && len > 0)
            fail("String.Compare の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
          if (a === null && b === null) return { value: 0 };
          if (a === null) return { value: -1 };
          if (b === null) return { value: 1 };
          const la = Math.min(len, lenA - ia), lb = Math.min(len, lenB - ib);
          let sa = a.slice(ia, ia + la), sb = b.slice(ib, ib + lb);
          if (values[5] === true) { sa = sa.toLowerCase(); sb = sb.toLowerCase(); }
          return { value: cultureCompare(sa, sb) };
        }
        const exotic =
          (values.length === 4 && isS(ks[0]) && isS(ks[1]) && ks[2] === "bool" && isProv(ks[3])) ||
          (values.length === 4 && isS(ks[0]) && isS(ks[1]) && isProv(ks[2]) && isCO(3)) ||
          (values.length === 6 && isS(ks[0]) && isI(ks[1]) && isS(ks[2]) && isI(ks[3]) && isI(ks[4]) && ks[5] === "sc") ||
          (values.length === 7 && isS(ks[0]) && isI(ks[1]) && isS(ks[2]) && isI(ks[3]) && isI(ks[4]) &&
            ((ks[5] === "bool" && isProv(ks[6])) || (isProv(ks[5]) && isCO(6))));
        if (exotic) {
          unsupported("String.Compare のこのオーバーロード");
          return null;
        }
        if (ks.some((k) => k === "unknown" || k === "member")) return null;
        fail(`引数を String.Compare のオーバーロードへ変換できません（CS1503）`, "CompileError");
      }
      if (values.length !== 2 && values.length !== 3) return null;
      if (anyUnknown) return { value: H.unknown("未確定の文字列の比較") };
      const [a, b] = values;
      if (typeof a !== "string" && a !== null) fail("String.Compare の引数は文字列です", "CompileError");
      if (typeof b !== "string" && b !== null) fail("String.Compare の引数は文字列です", "CompileError");
      if (values.length === 3) {
        if (typeof values[2] !== "boolean") unsupported("String.Compare のこのオーバーロード");
        if (values[2]) {
          const la = a === null ? null : a.toLowerCase(), lb = b === null ? null : b.toLowerCase();
          return { value: cultureCompare(la, lb) };
        }
      }
      return { value: cultureCompare(a, b) };
    }
    case "Equals": {
      // 修正バッチ76（CFAM-CS-F1-04）：静的 String.Equals の個数
      // 不正形が汎用停止に落ちていた。実 csc 8.0.428 実測：0 引数
      // 形＝CS1501、1 引数形＝CS0120（インスタンス Equals への
      // 静的経由）、4 引数以上＝CS1501、3 引数形の第3引数が
      // StringComparison へ変換できない形＝CS1503、変換できる形
      // （リテラル 0／StringComparison 型／CultureInfo ではない
      // 比較指定）は実在オーバーロードとして名指す。
      if (values.length === 0)
        fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 1)
        fail(`オブジェクト参照が必要です（CS0120：インスタンスメソッド 'Equals' へは静的にアクセスできません）`, "CompileError");
      if (values.length >= 4)
        fail(`'Equals' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 3) {
        let t3 = null;
        try { t3 = H.typeOf(args[2], s); } catch { t3 = null; }
        const cmpOk = (args[2]?.k === "literal" && args[2].value === 0) || (!!t3 && String(t3).includes("StringComparison"));
        if (!cmpOk)
          fail(`引数を 'StringComparison' へ変換できません（CS1503）`, "CompileError");
        unsupported("String.Equals のこのオーバーロード（StringComparison 指定）");
        return null;
      }
      if (anyUnknown) return { value: H.unknown("未確定の文字列の比較") };
      return { value: values[0] === values[1] };
    }
    case "Intern": case "IsInterned":
      unsupported(`String.${method}（文字列インターン）`);
      return null;
    default: return null;
  }
}
// 修正バッチ100（CSC-03）：Math.DivRem／Int32.DivRem／Int64.DivRem。
// 商を返し、剰余を第3引数（out）へ書き戻す。除算は 0 方向への
// 切り捨てで、剰余の符号は被除数側になる（C# の整数除算の意味論）。
// 0 除算は DivideByZeroException、MinValue / -1 は
// OverflowException（実 csc／dotnet 8.0.428 の意味論どおり）。
// 従来は DivRem 本体が無く汎用停止に落ち、未割り当ての out 変数を
// 渡す正規形は引数読み取りで虚偽拒否されていた。
function divRemImpl(env, recvType) {
  const { ctx, H, fail } = env;
  const { args, values, s, api, node } = ctx;
  if (values.length !== 3)
    fail(`'DivRem' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
  // 修正バッチ100 Bフィニッシャー（CSC-03 残差）：オーバーロード解決の再現。
  // 実 Roslyn csc 8.0.428 の全行列実測（引数形25×out型4＝100セル）：
  // Math.DivRem の out 形は (int, int, out int) と (long, long, out long)
  // の2本のみで、uint／ulong の out オーバーロードは存在しない。受理は
  // 24セル、拒否は76セル全て CS1503。従来は out 型と引数型の照合が無く、
  // 71セルが虚偽受理だった（例：(-17, 5, out uint) が uint ラップ値
  // 4294967293／4294967294 を返した。実 csc は CS1503）。
  // 候補の決定：Math は out 型が候補を決める（int→int候補、long→long候補、
  // それ以外の out 型は候補なし＝CS1503 で 'out int' への変換不可として
  // 帰属させる。実 csc の報告候補と一致）。Int32／Int64 レシーバの out 形は
  // CSC-03 でアプリ宣言形として受理済みのため、候補はレシーバ型に固定し
  // 整合する形だけを保持する（不整合形は同じく CS1503）。
  // 引数の暗黙変換：int 候補へは sbyte／byte／short／ushort／char／int、
  // long 候補へはそれら＋uint／long のみ（uint→int、long→int、ulong→
  // int／long は全て実 csc CS1503）。型が解決できない引数・out は
  // 従来どおり照合を省く（未確定形を誤って止めない）。
  const normType = (t) => {
    if (t == null) return null;
    const x = String(t).replace(/^System\./, "").replace(/\?$/, "");
    return { Int32: "int", Int64: "long", UInt32: "uint", UInt64: "ulong", Int16: "short", UInt16: "ushort", SByte: "sbyte", Byte: "byte" }[x] ?? x;
  };
  const typeOrNull = (i) => { try { return normType(H.typeOf(args[i], s)); } catch { return null; } };
  const outType = typeOrNull(2);
  let cand = null; // "int" | "long" | null（照合不能・従来経路）
  if (recvType === "Int32" || recvType === "int") cand = "int";
  else if (recvType === "Int64" || recvType === "long") cand = "long";
  else if (outType === "int" || outType === "long") cand = outType;
  else if (outType !== null)
    fail(`引数を 'out int' へ変換できません（CS1503）`, "CompileError");
  if (cand !== null) {
    if (recvType && outType !== null && outType !== cand)
      fail(`引数を 'out ${cand}' へ変換できません（CS1503）`, "CompileError");
    const toInt = ["sbyte", "byte", "short", "ushort", "char", "int"];
    const toLong = [...toInt, "uint", "long"];
    const okSet = cand === "int" ? toInt : toLong;
    for (let i = 0; i < 2; i++) {
      const ti = typeOrNull(i);
      if (ti !== null && !okSet.includes(ti))
        fail(`引数を '${cand}' へ変換できません（CS1503）`, "CompileError");
    }
  }
  const outArg = args[2];
  const writeOut = (val) => {
    if (outArg?.k === "var" && outArg?.name === "__tryParseDiscard") return;
    api.write(outArg, val, s, node);
  };
  const [a, b] = values;
  if (isUnk(H, a) || isUnk(H, b)) {
    const u = H.unknown("未確定の値の DivRem");
    writeOut(u);
    return { value: u };
  }
  const ba = isInt64Exact(a) ? a.__big : typeof a === "number" && Number.isInteger(a) ? BigInt(a) : null;
  const bb = isInt64Exact(b) ? b.__big : typeof b === "number" && Number.isInteger(b) ? BigInt(b) : null;
  if (ba === null || bb === null)
    fail("DivRem の引数は整数です（CS1503）", "CompileError");
  if (bb === 0n) fail("0 で除算しました", "DivideByZeroException");
  const q = ba / bb;
  const r = ba - q * bb;
  const t0 = H.typeOf(args[0], s), t1 = H.typeOf(args[1], s);
  // 候補が確定した形では範囲も候補型で判定する（符号なし out 形は
  // 候補なしとして上で停止済みのため unsigned は立たない）。
  const is64 = cand !== null
    ? cand === "long"
    : recvType === "Int64" || isInt64Exact(a) || isInt64Exact(b) ||
      t0 === "long" || t1 === "long" || t0 === "ulong" || t1 === "ulong";
  const unsigned = cand !== null
    ? false
    : t0 === "ulong" || t1 === "ulong" || t0 === "uint" || t1 === "uint";
  const [lo, hi] = unsigned
    ? is64 ? [0n, 2n ** 64n - 1n] : [0n, 4294967295n]
    : is64 ? [-(2n ** 63n), 2n ** 63n - 1n] : [-2147483648n, 2147483647n];
  if (q < lo || q > hi) fail("DivRem の結果が範囲外です", "OverflowException");
  writeOut(int64Value(r));
  return { value: int64Value(q) };
}
function staticMath(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values } = ctx;
  const fns1 = {
    Acos: Math.acos, Asin: Math.asin, Atan: Math.atan, Cos: Math.cos,
    Cosh: Math.cosh, Sin: Math.sin, Sinh: Math.sinh, Tan: Math.tan,
    Tanh: Math.tanh, Exp: Math.exp, Log10: Math.log10, Sqrt: Math.sqrt,
    Cbrt: Math.cbrt,
  };
  if (method === "DivRem") return divRemImpl(env, null);
  if (method === "Abs") {
    // 修正バッチ75（CFAM-CS-R32-04）：個数不一致は実 csc CS1501
    // （主経路／対照経路の2経路で実測）。従来は汎用停止に落ちた。
    if (values.length !== 1)
      fail(`'Abs' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    const v = values[0];
    if (isUnk(H, v)) return { value: v };
    if (isDecimal(v)) unsupported("Math.Abs の decimal オーバーロード");
    if (typeof v !== "number") fail("Math.Abs の引数は数値です", "CompileError");
    const t = H.typeOf(args[0], ctx.s);
    if (Number.isInteger(v) && ["int", "long", "short", "sbyte"].includes(t)) {
      const min = t === "long" ? -(2 ** 63) : t === "short" ? -32768 : t === "sbyte" ? -128 : -2147483648;
      if (v === min) fail("Math.Abs の結果が範囲外です", "OverflowException");
    }
    return { value: Math.abs(v) };
  }
  if (method in fns1) {
    // 修正バッチ76（CFAM-CS-F1-03）：fns1 群（Sqrt／Sin 等）の個数
    // 不一致が汎用停止に落ちていた。実 csc 8.0.428 の格子実測
    // （主経路 csc.dll／対照経路 dotnet build）：0 引数形は CS7036、
    // 超過形は CS1501。
    if (values.length !== 1) {
      if (values.length === 0)
        fail(`'${method}' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
      fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    }
    const v = values[0];
    if (isUnk(H, v)) return { value: v };
    if (typeof v !== "number") fail(`Math.${method} の引数は数値です`, "CompileError");
    return { value: fns1[method](v) };
  }
  switch (method) {
    case "Atan2":
      // 修正バッチ76（CFAM-CS-F1-03）：不足＝CS7036／超過＝CS1501（実測）。
      if (values.length !== 2) {
        if (values.length < 2)
          fail(`'Atan2' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${values.length} 個では呼び出せません）`, "CompileError");
        fail(`'Atan2' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の値の Atan2") };
      if (values.some((v) => typeof v !== "number")) fail("Math.Atan2 の引数は数値です", "CompileError");
      return { value: Math.atan2(values[0], values[1]) };
    case "Log":
      if (values.length === 1) {
        if (isUnk(H, values[0])) return { value: values[0] };
        if (typeof values[0] !== "number") fail("Math.Log の引数は数値です", "CompileError");
        return { value: Math.log(values[0]) };
      }
      if (values.length === 2) {
        if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の値の Log") };
        if (values.some((v) => typeof v !== "number")) fail("Math.Log の引数は数値です", "CompileError");
        return { value: Math.log(values[0]) / Math.log(values[1]) };
      }
      // 修正バッチ76（CFAM-CS-F1-03）：Log の個数不一致は実測で
      // 0 引数形も超過形も CS1501（複数オーバーロードがあるため）。
      fail(`'Log' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    case "Pow":
      // 修正バッチ76（CFAM-CS-F1-03）：不足＝CS7036／超過＝CS1501（実測）。
      if (values.length !== 2) {
        if (values.length < 2)
          fail(`'Pow' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${values.length} 個では呼び出せません）`, "CompileError");
        fail(`'Pow' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の値の Pow") };
      if (values.some((v) => typeof v !== "number")) fail("Math.Pow の引数は数値です", "CompileError");
      return { value: Math.pow(values[0], values[1]) };
    case "Ceiling": case "Floor": case "Truncate": {
      // 修正バッチ76（CFAM-CS-F1-03）：個数不一致は実測で全形 CS1501
      // （double／decimal の複数オーバーロードがあるため不足も同コード）。
      if (values.length !== 1)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const v = values[0];
      if (isUnk(H, v)) return { value: v };
      if (isDecimal(v)) unsupported(`Math.${method} の decimal オーバーロード`);
      if (typeof v !== "number") fail(`Math.${method} の引数は数値です`, "CompileError");
      return { value: method === "Ceiling" ? Math.ceil(v) : method === "Floor" ? Math.floor(v) : Math.trunc(v) };
    }
    case "Round": {
      if (values.length === 1) {
        const v = values[0];
        if (isUnk(H, v)) return { value: v };
        if (isDecimal(v)) unsupported("Math.Round の decimal オーバーロード");
        if (typeof v !== "number") fail("Math.Round の引数は数値です", "CompileError");
        return { value: roundHalfEven(v, 0) };
      }
      if (values.length === 2) {
        const [v, d] = values;
        if (isDecimal(v)) unsupported("Math.Round の decimal オーバーロード");
        if (typeof d !== "number" || !Number.isInteger(d)) unsupported("Math.Round のこのオーバーロード（MidpointRounding 指定）");
        if (d < 0 || d > 15) fail("Math.Round の桁数は 0〜15 です", "ArgumentOutOfRangeException");
        if (isUnk(H, v)) return { value: v };
        return { value: roundHalfEven(v, d) };
      }
      // 修正バッチ76（CFAM-CS-F1-03 の切り分け）：3 引数形
      // （double, int, MidpointRounding）の第3引数が列挙型へ変換
      // できない形は実 csc CS1503（実測）。第3引数がリテラル 0／
      // MidpointRounding 型の形は実在オーバーロードであり、従来
      // どおり列挙型の名指し停止にする。0 引数形と 4 引数形は
      // UC-CFAM-CS-F1-03（候補）の固有文言を維持する。
      if (values.length === 3) {
        let t3 = null;
        try { t3 = H.typeOf(args[2], ctx.s); } catch { t3 = null; }
        const isEnumForm = (args[2]?.k === "literal" && args[2].value === 0) || (!!t3 && String(t3).includes("MidpointRounding"));
        if (!isEnumForm)
          fail(`引数を 'MidpointRounding' へ変換できません（CS1503）`, "CompileError");
      }
      unsupported("Math.Round のこのオーバーロード（MidpointRounding 指定は列挙型引数のため到達できません）");
      return null;
    }
    case "Max": case "Min": {
      // 修正バッチ75（CFAM-CS-R32-04）：個数不一致は実 csc CS1501
      // （主経路／対照経路の2経路で実測）。従来は汎用停止に落ちた。
      if (values.length !== 2)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の値の比較") };
      if (values.some((v) => isDecimal(v))) unsupported(`Math.${method} の decimal オーバーロード`);
      if (typeof values[0] !== "number" || typeof values[1] !== "number") fail(`Math.${method} の引数は数値です`, "CompileError");
      return { value: method === "Max" ? Math.max(values[0], values[1]) : Math.min(values[0], values[1]) };
    }
    case "Sign": {
      // 修正バッチ76（CFAM-CS-F1-03）：個数不一致は実測で全形 CS1501。
      if (values.length !== 1)
        fail(`'Sign' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const v = values[0];
      if (isUnk(H, v)) return { value: v };
      if (isDecimal(v)) unsupported("Math.Sign の decimal オーバーロード");
      if (typeof v !== "number") fail("Math.Sign の引数は数値です", "CompileError");
      if (Number.isNaN(v)) fail("NaN の符号は定義されません", "ArithmeticException");
      // CS-R10-15：戻り型は Int32 で -0 は存在しない。JS の
      // Math.sign(-0) は -0 を返すため +0 へ正規化する。
      const signResult = Math.sign(v);
      return { value: signResult === 0 ? 0 : signResult };
    }
    case "Clamp": {
      // 修正バッチ76（CFAM-CS-F1-03）：個数不一致は実測で全形 CS1501。
      if (values.length !== 3)
        fail(`'Clamp' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const [v, min, max] = values;
      // XSEM-R16-06（修正バッチ59）：境界同士の逆転（min>max）は
      // 値引数に依存しない検証であり、値が未確定でも具体的に与え
      // られた境界の逆転は先に止める（実 .NET 8.0.428：
      // Math.Clamp(n, 10, 1) は ArgumentException）。
      {
        const minC = !isUnk(H, min) && typeof min === "number" ? min : null;
        const maxC = !isUnk(H, max) && typeof max === "number" ? max : null;
        if (minC !== null && maxC !== null && minC > maxC)
          fail("Math.Clamp の min が max より大きいです", "ArgumentException");
      }
      if (values.some((x) => isUnk(H, x))) return { value: H.unknown("未確定の値の Clamp") };
      if (values.some((x) => isDecimal(x))) unsupported("Math.Clamp の decimal オーバーロード");
      if (min > max) fail("Math.Clamp の min が max より大きいです", "ArgumentException");
      return { value: Math.min(Math.max(v, min), max) };
    }
    case "BigMul": {
      if (values.length !== 2) return null;
      const [a, b] = values;
      if (isUnk(H, a) || isUnk(H, b)) return { value: H.unknown("未確定の値の BigMul") };
      if (isDecimal(a) || isDecimal(b)) fail("Math.BigMul の引数は数値です", "CompileError");
      const p = BigInt(Math.trunc(a)) * BigInt(Math.trunc(b));
      if (p > MAX_SAFE || p < -MAX_SAFE) fail("Math.BigMul の結果が安全整数範囲外です", "未確認");
      return { value: Number(p) };
    }
    default: return null;
  }
}
function staticConsole(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s, api, node } = ctx;
  switch (method) {
    case "WriteLine": {
      // CS-R10-16：引数なし（改行だけ）と書式文字列＋引数の形。
      // 1引数形は c-family 側の専用分岐が担う。
      if (values.length === 0) {
        s.outputs.push({ channel: "Console.WriteLine", text: "", line: node.line });
        api.note(s, node, "標準出力へ改行を出します");
        return { value: null };
      }
      if (values.length >= 2 && typeof values[0] === "string") {
        if (isUnk(H, values[0])) fail("未確定の書式文字列での Console.WriteLine は未対応です", "未対応");
        const rawText = stringFormat(H, values[0], values.slice(1), args.slice(1), s, fail);
        // 修正バッチ61（CFAM-CS-R18-02）：未確定引数を含む書式結果は
        // 未確定オブジェクトそのものとして返る。単一引数形と同じく
        // 整形（formatModelValue）を通さないと、trace 文面と UI の
        // テンプレート文字列で "[object Object]" に焼き込まれる。
        const text = isUnk(H, rawText) ? formatModelValue(rawText) : rawText;
        s.outputs.push({ channel: "Console.WriteLine", text, line: node.line });
        api.note(s, node, "標準出力へ出します：" + text);
        return { value: null };
      }
      return null;
    }
    case "Write": {
      if (values.length === 0) return { value: null };
      if (values.length >= 2 && typeof values[0] === "string") {
        if (isUnk(H, values[0])) fail("未確定の書式文字列での Console.Write は未対応です", "未対応");
        const rawText = stringFormat(H, values[0], values.slice(1), args.slice(1), s, fail);
        // 修正バッチ61（CFAM-CS-R18-02）：WriteLine と同根。
        const text = isUnk(H, rawText) ? formatModelValue(rawText) : rawText;
        s.outputs.push({ channel: "Console.Write", text, line: node.line });
        api.note(s, node, "標準出力へ出します：" + text);
        return { value: null };
      }
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) fail("未確定の値の Console.Write は未対応です", "未対応");
      const rawText = csToString(H, v, args[0], s);
      // CFAM-CS-R16-08（修正バッチ59）：未確定の内容を持つ値
      // （StringBuilder 等）の直接表示は未確定値の整形形にする。
      const text = isUnk(H, rawText) ? formatModelValue(rawText) : rawText;
      s.outputs.push({ channel: "Console.Write", text, line: node.line });
      api.note(s, node, "標準出力へ出します：" + text);
      return { value: null };
    }
    case "Read":
      if (values.length !== 0) fail("Console.Read は引数を取りません", "CompileError");
      return { value: api.freshUnknown("標準入力の文字", s) };
    case "ReadKey":
      return { value: api.freshUnknown("押されたキー", s) };
    case "Clear": case "Beep": case "SetCursorPosition": case "ResetColor":
      unsupported(`Console.${method}（画面制御）`);
      return null;
    default: return null;
  }
}

function staticConvert(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  // 修正バッチ76（G05-F1-02）：Convert クラス全体の個数帰属。
  // 従来は全メソッドで個数不正形が汎用停止に落ちていた。実在形の
  // 最大個数は実 csc 8.0.428 の実測（主経路／対照経路の2経路）：
  // ToXxx 群は [1,2]（値＋IFormatProvider、整数系は基数形も）、
  // ChangeType は [2,3]、ToBase64String は [1,2,3,4]、
  // FromBase64String は [1]。0 引数形は原則 CS1501 で、例外は
  // FromBase64String＝CS7036 と ToString＝CS0120（静的メソッド
  // のインスタンス的呼び出し相当ではなく、Convert.ToString()
  // そのものが引数なしでは解決できないための実測帰属）。
  // 超過形は全て CS1501。
  const CONVERT_MAX = {
    ToBoolean: 2, ToByte: 2, ToChar: 2, ToDateTime: 2, ToDecimal: 2,
    ToDouble: 2, ToInt16: 2, ToInt32: 2, ToInt64: 2, ToSByte: 2,
    ToSingle: 2, ToString: 2, ToUInt16: 2, ToUInt32: 2, ToUInt64: 2,
    ChangeType: 3, ToBase64String: 4, FromBase64String: 1,
  };
  if (method in CONVERT_MAX) {
    if (values.length === 0) {
      if (method === "FromBase64String")
        fail(`'FromBase64String' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
      if (method === "ToString")
        fail(`'Convert.ToString' は引数なしでは呼び出せません（CS0120）`, "CompileError");
      fail(`'${method}' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
    }
    if (values.length > CONVERT_MAX[method])
      fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
  }
  // IFormatProvider 位置の引数がプロバイダへ変換できるか（null／
  // CultureInfo 値／プロバイダ型の静的型）。型が解決できない形は
  // 変換不可として扱う（呼び出し側で CS1503 に帰属させる）。
  const isProviderArg = (i) => {
    const v = values[i];
    if (v === null) return true;
    if (v?.__adv === "CultureInfo") return true;
    try {
      const t = H.typeOf(args[i], s);
      return !!t && /CultureInfo|IFormatProvider|NumberFormatInfo/.test(String(t));
    } catch { return false; }
  };
  // ToXxx の (値, IFormatProvider) 形：変換できれば実在
  // オーバーロードとして未対応で止め、できなければ CS1503。
  const providerSecondArg = () => {
    if (isProviderArg(1)) {
      unsupported(`Convert.${method}（IFormatProvider 付き）`);
      return null;
    }
    fail(`引数を変換できません（CS1503：Convert.${method} の2引数形の第2引数は IFormatProvider です）`, "CompileError");
    return null;
  };
  // === 拡張フェーズ3 ブロックY2（C#）：Convert.ToDecimal／ChangeType ===
  if (method === "ToDecimal") {
    if (values.length === 2) return providerSecondArg(); // 修正バッチ76（G05-F1-02）
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: H.unknown("未確定の値の変換") };
    // 実測：null は 0、bool は 1／0、文字列は NumberStyles.Number、
    // 浮動小数点は有効数字15桁（float は7桁）への丸め。
    if (v === null) return { value: makeDecimal(0n, 0) };
    if (isDecimal(v)) return { value: v };
    if (isInt64Exact(v)) return { value: makeDecimal(v.__big, 0) };
    if (typeof v === "boolean") return { value: makeDecimal(v ? 1n : 0n, 0) };
    if (typeof v === "string") {
      // Y2 仕上げ照合（実 dotnet 8.0.428 実測）：Convert.ToDecimal に
      // char オーバーロードはなく、char は IConvertible 経由でも
      // InvalidCastException（キャスト (decimal)'a' = 97 とは別規則）。
      if (v.length === 1 && H.typeOf(args[0], s) === "char")
        fail("char から Decimal へは変換できません", "InvalidCastException");
      return { value: decParseText(v, fail) };
    }
    if (typeof v === "number") {
      if (Number.isInteger(v)) {
        const big = BigInt(v);
        if (big > DEC_MAX_MANTISSA || big < -DEC_MAX_MANTISSA)
          fail("decimal の範囲外です", "OverflowException");
        return { value: makeDecimal(big, 0) };
      }
      return { value: decFromDoubleValue(v, H.typeOf(args[0], s) === "float" ? 7 : 15, fail) };
    }
    fail("Decimal へ変換できません", "InvalidCastException");
    return null;
  }
  if (method === "ChangeType") {
    // 修正バッチ76（G05-F1-02）：1 引数形は CS1501。3 引数形は
    // (値, Type, IFormatProvider) が実在形で、型位置・プロバイダ
    // 位置が変換できなければ CS1503、変換できる形は未対応。
    if (values.length === 1)
      fail(`'ChangeType' に引数 1 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (values.length === 3) {
      if (values[1]?.__adv === "Type" && isProviderArg(2)) {
        unsupported("Convert.ChangeType（IFormatProvider 付き）");
        return null;
      }
      fail(`引数を変換できません（CS1503：Convert.ChangeType の3引数形は (値, Type, IFormatProvider) です）`, "CompileError");
    }
    if (values.length !== 2) return null;
    const [v, t] = values;
    if (t?.__adv !== "Type") {
      unsupported("Convert.ChangeType（型オブジェクトが必要）");
      return null;
    }
    if (isUnk(H, v)) return { value: H.unknown("未確定の値の変換") };
    if (t.__suffix) {
      unsupported("Convert.ChangeType（配列型への変換）");
      return null;
    }
    const sys = t.__sys;
    // 実測：null から値型への変換は InvalidCastException、参照型
    // （String／Object）へは null のまま。
    if (v === null || v === undefined) {
      if (sys === "String" || sys === "Object") return { value: null };
      fail("null を値型へ変換できません", "InvalidCastException");
      return null;
    }
    const invalid = () => fail(`Convert.ChangeType（${sys} へ変換できません）`, "InvalidCastException");
    if (sys === "Object") return { value: v };
    if (sys === "String") return { value: csToString(H, v, args[0], s) };
    if (sys === "Boolean") {
      if (typeof v === "boolean") return { value: v };
      if (typeof v === "string") {
        const tt = trimNetWhiteSpace(v).toLowerCase();
        if (tt === "true") return { value: true };
        if (tt === "false") return { value: false };
        fail(`文字列 '${v}' は Boolean の形式ではありません`, "FormatException");
      }
      if (typeof v === "number") return { value: v !== 0 };
      if (isDecimal(v)) return { value: v.__mant !== 0n };
      if (isInt64Exact(v)) return { value: v.__big !== 0n };
      return invalid();
    }
    if (sys === "Char") {
      if (typeof v === "string" && v.length === 1) return { value: v };
      if (typeof v === "number" && Number.isInteger(v)) {
        if (v < 0 || v > 65535) fail("Char の範囲外です", "OverflowException");
        return { value: String.fromCharCode(v) };
      }
      if (isInt64Exact(v)) {
        if (v.__big < 0n || v.__big > 65535n) fail("Char の範囲外です", "OverflowException");
        return { value: String.fromCharCode(Number(v.__big)) };
      }
      if (typeof v === "string") fail(`文字列 '${v}' は Char の形式ではありません`, "FormatException");
      return invalid();
    }
    if (sys === "Decimal") {
      if (isDecimal(v)) return { value: v };
      if (isInt64Exact(v)) return { value: makeDecimal(v.__big, 0) };
      if (typeof v === "boolean") return { value: makeDecimal(v ? 1n : 0n, 0) };
      if (typeof v === "string") return { value: decParseText(v, fail) };
      if (typeof v === "number") {
        if (Number.isInteger(v)) return { value: makeDecimal(BigInt(v), 0) };
        return { value: decFromDoubleValue(v, H.typeOf(args[0], s) === "float" ? 7 : 15, fail) };
      }
      return invalid();
    }
    if (sys === "DateTime") {
      if (v?.__adv === "DateTime") return { value: v };
      if (typeof v === "string") return { value: parseDateTimeValue(v, fail) };
      return invalid();
    }
    if (sys === "TimeSpan") {
      if (v?.__adv === "TimeSpan") return { value: v };
      return invalid();
    }
    if (sys === "Double" || sys === "Single") {
      let num = null;
      if (typeof v === "number") num = v;
      else if (typeof v === "boolean") num = v ? 1 : 0;
      else if (typeof v === "string") num = parseDoubleValue(v, fail);
      else if (isDecimal(v)) num = decToDouble(v);
      else if (isInt64Exact(v)) num = Number(v.__big);
      else if (typeof v === "string") num = parseDoubleValue(v, fail);
      if (num === null) return invalid();
      return { value: sys === "Single" ? Math.fround(num) : num };
    }
    const INT_RANGES = {
      Byte: [0n, 255n], SByte: [-128n, 127n],
      Int16: [-32768n, 32767n], UInt16: [0n, 65535n],
      Int32: [-2147483648n, 2147483647n], UInt32: [0n, 4294967295n],
      Int64: [-(2n ** 63n), 2n ** 63n - 1n], UInt64: [0n, 2n ** 64n - 1n],
    };
    if (sys in INT_RANGES) {
      const [min, max] = INT_RANGES[sys];
      let q = null;
      if (typeof v === "boolean") q = v ? 1n : 0n;
      else if (typeof v === "string" && v.length === 1 && H.typeOf(args[0], s) === "char") q = BigInt(v.charCodeAt(0));
      else if (typeof v === "string") {
        const r = parseInteger(v, sys, fail);
        q = typeof r === "object" && r !== null ? r.big ?? null : BigInt(r);
      } else if (isDecimal(v)) q = decToIntegerHalfEven(v, min, max, fail, sys);
      else if (isInt64Exact(v)) q = v.__big;
      else if (typeof v === "number") {
        if (!Number.isFinite(v)) fail(`${sys} の範囲外です`, "OverflowException");
        q = BigInt(roundHalfEvenNumber(v));
      }
      if (q === null) return invalid();
      if (q < min || q > max) fail(`${sys} の範囲外です`, "OverflowException");
      return { value: int64Value(q) };
    }
    unsupported(`Convert.ChangeType（${sys} への変換）`);
    return null;
  }
  if (method === "ToBase64String") {
    // 修正バッチ76（G05-F1-02）：2〜4 引数形（範囲／オプション
    // 指定）は実在オーバーロードのため未対応で止める（従来は
    // 汎用停止）。0 引数・5 引数以上は先頭の帰属表が処理する。
    if (values.length >= 2 && values.length <= 4) {
      unsupported("Convert.ToBase64String（範囲／オプション指定）");
      return null;
    }
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: H.unknown("未確定のバイト列の変換") };
    if (v === null) fail("値が null です", "ArgumentNullException");
    if (!Array.isArray(v)) fail("Convert.ToBase64String の引数は byte[] です", "CompileError");
    let bin = "";
    for (const b of v) {
      if (typeof b !== "number" || b < 0 || b > 255) fail("byte[] の要素が範囲外です", "CompileError");
      bin += String.fromCharCode(b);
    }
    return { value: btoa(bin) };
  }
  if (method === "FromBase64String") {
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: H.unknown("未確定の文字列の変換") };
    if (v === null) fail("値が null です", "ArgumentNullException");
    if (typeof v !== "string") fail("Convert.FromBase64String の引数は文字列です", "CompileError");
    const cleaned = v.replace(/[\s]/g, "");
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(cleaned))
      fail("Base64 の形式ではありません", "FormatException");
    let bin;
    try { bin = atob(cleaned); } catch { fail("Base64 の形式ではありません", "FormatException"); }
    return { value: withElemSys([...bin].map((c) => c.charCodeAt(0)), "Byte") };
  }
  const intTargets = { ToByte: "Byte", ToSByte: "SByte", ToInt16: "Int16", ToUInt16: "UInt16", ToInt32: "Int32", ToUInt32: "UInt32", ToInt64: "Int64", ToUInt64: "UInt64" };
  if (method in intTargets) {
    const typeName = intTargets[method];
    if (values.length === 2) {
      // (文字列, 基数) 形は ToInt32 等の一部のみ。基数変換として扱う。
      // CS-F03 点検の同型対策：char 型の第1引数（(char, int) 形は実 .NET に
      // 存在しない）を文字列形へ誤って振り分け、文字を基数文字列として
      // 解釈した誤値を返さないよう、char 形は対象外に落とす。
      const [v, base] = values;
      if (H.typeOf(args[0], s) === "char") return null;
      // 修正バッチ76（G05-F1-02）：基数形・プロバイダ形のどちら
      // にも変換できない2引数形は実 csc CS1503（(数値, 数値) 等
      // で実測）。文字列＋数値の基数位置は基数の妥当性が実行時
      // 判定のため従来どおり対象外に落とし、プロバイダへ変換
      // できる形は実在オーバーロードとして未対応で止める。
      if (typeof base !== "number") {
        if (isProviderArg(1)) {
          unsupported(`Convert.${method}（IFormatProvider 付き）`);
          return null;
        }
        if (isUnk(H, v) || isUnk(H, base)) return null;
        fail(`引数を変換できません（CS1503：Convert.${method} の2引数形は (文字列, 基数) または (値, IFormatProvider) です）`, "CompileError");
      }
      if (typeof v !== "string") {
        // 第1引数が文字列でない基数形は実在しない（実測 CS1503）。
        // 未確定値は静的型が文字列と判明する場合だけ基数形として
        // 扱い、それ以外は従来どおり委ねる。
        if (!isUnk(H, v))
          fail(`引数を変換できません（CS1503：Convert.${method} の基数形の第1引数は文字列です）`, "CompileError");
        if (H.typeOf(args[0], s) !== "string") return null;
        if (![2, 8, 10, 16].includes(base)) return null;
        return { value: H.unknown("未確定の文字列の変換") };
      }
      if (![2, 8, 10, 16].includes(base)) return null;
      if (isUnk(H, v)) return { value: H.unknown("未確定の文字列の変換") };
      const t = v.trim();
      let big;
      try {
        if (base === 16) big = BigInt("0x" + t.replace(/^-/, ""));
        else if (base === 2) big = BigInt("0b" + t);
        else if (base === 8) big = BigInt("0o" + t);
        else big = BigInt(t);
        if (base !== 10 && t.startsWith("-")) big = -big;
      } catch { fail(`文字列 '${v}' は ${base} 進数として解釈できません`, "FormatException"); }
      const [min, max] = INT_RANGES[typeName];
      if (big < min || big > max) fail(`${typeName} の範囲外です`, "OverflowException");
      // バッチ100 CSC-01：同上（基数指定形の Convert も正確値で保持）。
      if (big > MAX_SAFE || big < -MAX_SAFE) return { value: int64Value(big) };
      return { value: Number(big) };
    }
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: v };
    if (v === null) return { value: 0 };
    let num;
    if (typeof v === "boolean") num = v ? 1 : 0;
    else if (typeof v === "string" && v.length === 1 && H.typeOf(args[0], s) === "char") num = v.charCodeAt(0);
    else if (typeof v === "string") {
      const r = parseInteger(v, typeName, fail);
      // バッチ100 CSC-01：同上（Convert の文字列経路も正確値で保持）。
      return { value: typeof r === "object" ? int64Value(r.big) : r };
    } else if (isDecimal(v)) {
      // R8-8（第7試行 CFAM-CS）：Convert.ToXxx の decimal ソースは
      // 実 .NET では偶数丸めで変換できる（ChangeType 側は対応済み
      // だったが、直接の ToInt32 等は InvalidCastException に落ち
      // ていた。dotnet 8.0.428 実測：ToInt32(1.5m) = 2）。
      const [dMin, dMax] = INT_RANGES[typeName];
      return { value: int64Value(decToIntegerHalfEven(v, dMin, dMax, fail, typeName)) };
    } else if (isInt64Exact(v)) {
      const [dMin, dMax] = INT_RANGES[typeName];
      if (v.__big < dMin || v.__big > dMax) fail(`${typeName} の範囲外です`, "OverflowException");
      return { value: int64Value(v.__big) };
    } else if (typeof v === "number") num = roundHalfEven(v, 0);
    else fail("変換できない型です", "InvalidCastException");
    const [min, max] = INT_RANGES[typeName];
    if (BigInt(num) < min || BigInt(num) > max) fail(`${typeName} の範囲外です`, "OverflowException");
    return { value: num };
  }
  switch (method) {
    case "ToDouble": case "ToSingle": {
      if (values.length === 2) return providerSecondArg(); // 修正バッチ76（G05-F1-02）
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: v };
      if (v === null) return { value: 0 };
      let num;
      if (typeof v === "boolean") num = v ? 1 : 0;
      else if (typeof v === "string") num = parseDoubleValue(v, fail);
      // R8-8（第7試行 CFAM-CS）：decimal／正確な64ビット値から
      // ToDouble／ToSingle への変換は実 .NET でも定義済み。
      else if (isDecimal(v)) num = decToDouble(v);
      else if (isInt64Exact(v)) num = Number(v.__big);
      else if (typeof v === "number") num = v;
      else fail("変換できない型です", "InvalidCastException");
      return { value: method === "ToSingle" ? Math.fround(num) : num };
    }
    case "ToBoolean": {
      if (values.length === 2) return providerSecondArg(); // 修正バッチ76（G05-F1-02）
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: v };
      if (v === null) return { value: false };
      if (typeof v === "boolean") return { value: v };
      if (typeof v === "string") return { value: parseBoolValue(v, fail) };
      if (typeof v === "number") return { value: v !== 0 };
      // R8-8（第7試行 CFAM-CS）：decimal／正確な64ビット値の
      // ToBoolean は「0 でない」が実 .NET の規則（ChangeType 側と同規則）。
      if (isDecimal(v)) return { value: v.__mant !== 0n };
      if (isInt64Exact(v)) return { value: v.__big !== 0n };
      fail("変換できない型です", "InvalidCastException");
      return null;
    }
    case "ToChar": {
      if (values.length === 2) return providerSecondArg(); // 修正バッチ76（G05-F1-02）
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: v };
      // CS-R10-18：Convert.ToChar((string)null) は
      // ArgumentNullException（Learn Convert.ToChar(String) 例外欄）。
      if (v === null && H.typeOf(args[0], s) === "string")
        fail("null 文字列は char に変換できません", "ArgumentNullException");
      if (typeof v === "string") {
        if (v.length !== 1) fail("長さ1の文字列だけが char に変換できます", "FormatException");
        return { value: v };
      }
      if (typeof v === "number") {
        if (!Number.isInteger(v) || v < 0 || v > 65535) fail("char の範囲外です", "OverflowException");
        return { value: String.fromCharCode(v) };
      }
      if (typeof v === "boolean") fail("bool は char に変換できません", "InvalidCastException");
      fail("変換できない型です", "InvalidCastException");
      return null;
    }
    case "ToString": {
      if (values.length === 2) {
        const [v, base] = values;
        // 修正バッチ76（G05-F1-02）：(値, IFormatProvider) 形は
        // 実在オーバーロードとして未対応で止める。第2引数が基数
        // でもプロバイダでもない形と、第1引数が整数でない基数形
        // は実 csc CS1503（実測。(文字列, 基数) 等）。
        if (isProviderArg(1)) {
          unsupported("Convert.ToString（IFormatProvider 付き）");
          return null;
        }
        if (typeof base !== "number" || !Number.isInteger(base)) {
          if (isUnk(H, v) || isUnk(H, base)) return null;
          fail(`引数を変換できません（CS1503：Convert.ToString の2引数形は (値, 基数) または (値, IFormatProvider) です）`, "CompileError");
        }
        if (![2, 8, 10, 16].includes(base)) fail("基数は 2、8、10、16 のいずれかです", "ArgumentException");
        if (isUnk(H, v)) return { value: H.unknown("未確定の値の変換") };
        if (typeof v !== "number" || !Number.isInteger(v)) {
          // 64ビット正確値の基数形は実在するため対象外に落とす。
          if (isInt64Exact(v)) return null;
          fail(`引数を変換できません（CS1503：Convert.ToString の基数形の第1引数は整数です）`, "CompileError");
        }
        if (base === 10) return { value: String(v) };
        const t = H.typeOf(args[0], s);
        const width = ["byte", "sbyte"].includes(t) ? 8 : ["short", "ushort"].includes(t) ? 16 : ["long", "ulong"].includes(t) ? 64 : 32;
        return { value: BigInt.asUintN(width, BigInt(v)).toString(base) };
      }
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: H.unknown("未確定の値の変換") };
      return { value: csToString(H, v, args[0], s) };
    }
    case "ToDateTime": {
      if (values.length === 2) return providerSecondArg(); // 修正バッチ76（G05-F1-02）
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: H.unknown("未確定の値の変換") };
      if (v === null) return { value: makeDateTimeRaw(1, 1, 1, 0, 0, 0, 0) };
      if (v?.__adv === "DateTime") return { value: v };
      if (typeof v === "string") return { value: parseDateTimeValue(v, fail) };
      fail("この型は DateTime に変換できません", "InvalidCastException");
      return null;
    }
    default: return null;
  }
}
function charOf(v, H, argNode, s, fail) {
  // 修正バッチ125（RG-1587 引数面）：Char.* の char 引数に整数型・
  // 浮動小数点型・string 型の式が渡された形は、実 csc では適用
  // 可能なオーバーロードが無く CS1503（実 Roslyn csc 8.0.428
  // 実測：Char.IsDigit(65)／IsDigit(int 変数)／ToUpper(97)／
  // GetNumericValue(53)／IsDigit("a")／IsDigit(65.0) は全て
  // CS1503）。従来は値の形だけで判定し、範囲内の数値を文字
  // コードとして受理していた。引数の静的型が char と解決できる
  // 場合と、型が解決できない場合（従来経路）は対象外とする。
  let at125 = null;
  try { at125 = H.typeOf(argNode, s); } catch { at125 = null; }
  if (
    at125 &&
    at125 !== "char" &&
    ["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double", "decimal", "string", "bool"].includes(at125)
  )
    fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
  if (typeof v === "string" && v.length === 1) return v;
  if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 65535) return String.fromCharCode(v);
  fail("char 型の値が必要です", "CompileError");
}
function staticChar(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  const pred = {
    IsDigit: (c) => /\p{Nd}/u.test(c),
    IsLetter: (c) => /\p{L}/u.test(c),
    IsLetterOrDigit: (c) => /[\p{L}\p{Nd}]/u.test(c),
    IsLower: (c) => /\p{Ll}/u.test(c),
    IsUpper: (c) => /\p{Lu}/u.test(c),
    IsNumber: (c) => /\p{N}/u.test(c),
    IsPunctuation: (c) => /\p{P}/u.test(c),
    IsSeparator: (c) => /\p{Z}/u.test(c),
    IsSymbol: (c) => /\p{S}/u.test(c),
    IsControl: (c) => /\p{Cc}/u.test(c),
    IsWhiteSpace: (c) => /\s/.test(c) || c === "\u00A0",
    IsSurrogate: (c) => c.charCodeAt(0) >= 0xD800 && c.charCodeAt(0) <= 0xDFFF,
  };
  // CS-F13 処置：Char.IsSurrogate(string, int) オーバーロード。
  // dotnet 8.0.428 実測：null は ArgumentNullException、範囲外
  // インデックス（負・長さ以上・空文字列）は false ではなく
  // ArgumentOutOfRangeException（IsSurrogatePair と同じ規則）。
  if (method === "IsSurrogate" && values.length === 2) {
    if (
      typeof values[1] === "number" &&
      (typeof values[0] === "string" || values[0] === null) &&
      H.typeOf(args[0], s) !== "char"
    ) {
      const str = values[0], idx = values[1];
      if (str === null) fail("値が null です", "ArgumentNullException");
      if (!Number.isInteger(idx) || idx < 0 || idx >= str.length)
        fail("Char.IsSurrogate のインデックスが文字列の範囲外です", "ArgumentOutOfRangeException");
      const c = str.charCodeAt(idx);
      return { value: c >= 0xD800 && c <= 0xDFFF };
    }
    return null;
  }
  // CS-R10-22：Char.* の (string, int) オーバーロード。IsSurrogate
  // と同じ振り分け・例外規則（null は ArgumentNullException、範囲外
  // インデックスは ArgumentOutOfRangeException。実 .NET 8.0.428）。
  const strIdxChar = () => {
    if (
      values.length === 2 &&
      typeof values[1] === "number" &&
      (typeof values[0] === "string" || values[0] === null) &&
      H.typeOf(args[0], s) !== "char"
    ) {
      const str = values[0], idx = values[1];
      if (str === null) fail("値が null です", "ArgumentNullException");
      if (!Number.isInteger(idx) || idx < 0 || idx >= str.length)
        fail(`Char.${method} のインデックスが文字列の範囲外です`, "ArgumentOutOfRangeException");
      return str[idx];
    }
    return undefined;
  };
  if (method in pred) {
    if (values.length === 2) {
      const sc = strIdxChar();
      if (sc === undefined) return null;
      return { value: pred[method](sc) };
    }
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: H.unknown("未確定の文字の判定") };
    return { value: pred[method](charOf(v, H, args[0], s, fail)) };
  }
  switch (method) {
    case "IsSurrogatePair": {
      // (string, int) 形：s[index] と s[index + 1] のペア判定。
      // dotnet 8.0.428 実測：null は ArgumentNullException、範囲外
      // インデックス（負・長さ以上・空文字列）は false ではなく
      // ArgumentOutOfRangeException。末尾位置（次が無い）は false。
      // 第1引数が char 型の式の場合はこの形ではないため除外する。
      if (
        values.length === 2 &&
        typeof values[1] === "number" &&
        (typeof values[0] === "string" || values[0] === null) &&
        H.typeOf(args[0], s) !== "char"
      ) {
        const str = values[0], idx = values[1];
        if (str === null) fail("値が null です", "ArgumentNullException");
        if (!Number.isInteger(idx) || idx < 0 || idx >= str.length)
          fail("Char.IsSurrogatePair のインデックスが文字列の範囲外です", "ArgumentOutOfRangeException");
        if (idx + 1 >= str.length) return { value: false };
        const a = str.charCodeAt(idx), b = str.charCodeAt(idx + 1);
        return { value: a >= 0xD800 && a <= 0xDBFF && b >= 0xDC00 && b <= 0xDFFF };
      }
      // (char, char) 形。
      if (values.length === 2) {
        const a = charOf(values[0], H, args[0], s, fail).charCodeAt(0);
        const b = charOf(values[1], H, args[1], s, fail).charCodeAt(0);
        return { value: a >= 0xD800 && a <= 0xDBFF && b >= 0xDC00 && b <= 0xDFFF };
      }
      // (string) 1引数形は実 .NET に存在しない（CS1501、dotnet 実測）。
      // null を返して呼び出し側の名前付き停止に落とす。
      return null;
    }
    case "ToLower": case "ToUpper": case "ToLowerInvariant": case "ToUpperInvariant": {
      if (values.length !== 1) return null;
      const c = charOf(values[0], H, args[0], s, fail);
      return { value: method.startsWith("ToLower") ? c.toLowerCase() : c.toUpperCase() };
    }
    case "GetNumericValue": {
      let c;
      if (values.length === 2) {
        const sc = strIdxChar();
        if (sc === undefined) return null;
        c = sc;
      } else if (values.length === 1) c = charOf(values[0], H, args[0], s, fail);
      else return null;
      if (c >= "0" && c <= "9") return { value: c.charCodeAt(0) - 48 };
      if (c === "\u00BD") return { value: 0.5 };
      if (c === "\u00BC") return { value: 0.25 };
      if (c === "\u00BE") return { value: 0.75 };
      if (c === "\u2153") return { value: 1 / 3 };
      if (c === "\u2154") return { value: 2 / 3 };
      return { value: -1 };
    }
    case "GetUnicodeCategory": {
      let c;
      if (values.length === 2) {
        const sc = strIdxChar();
        if (sc === undefined) return null;
        c = sc;
      } else if (values.length === 1) c = charOf(values[0], H, args[0], s, fail);
      else return null;
      const code = c.charCodeAt(0);
      let cat = "OtherNotAssigned";
      if (/\p{Lu}/u.test(c)) cat = "UppercaseLetter";
      else if (/\p{Ll}/u.test(c)) cat = "LowercaseLetter";
      else if (/\p{L}/u.test(c)) cat = "OtherLetter";
      else if (/\p{Nd}/u.test(c)) cat = "DecimalDigitNumber";
      else if (/\p{N}/u.test(c)) cat = "OtherNumber";
      else if (/\p{Zs}/u.test(c)) cat = "SpaceSeparator";
      else if (/\p{Z}/u.test(c)) cat = "LineSeparator";
      else if (/\p{P}/u.test(c)) cat = "OtherPunctuation";
      else if (/\p{S}/u.test(c)) cat = "MathSymbol";
      else if (/\p{Cc}/u.test(c)) cat = "Control";
      else if (code >= 0xD800 && code <= 0xDFFF) cat = "Surrogate";
      return { value: cat };
    }
    case "ConvertFromUtf32": {
      if (values.length !== 1) return null;
      const v = values[0];
      if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v > 0x10FFFF || (v >= 0xD800 && v <= 0xDFFF))
        fail("UTF-32 コードポイントが範囲外です", "ArgumentOutOfRangeException");
      return { value: String.fromCodePoint(v) };
    }
    case "ConvertToUtf32": {
      // CS-F03 処置：(char, char) 形と (string, int) 形は第2引数の型で
      // 振り分ける（char 値も JS 文字列として保持されるため、第1引数の
      // 型だけ見ると (char, char) 形が (string, int) 分岐へ誤って入り、
      // 上位サロゲート単体の値を返していた）。IsSurrogatePair と同じ規則。
      // 例外種別は dotnet 8.0.428 実測：(string, int) の範囲外は
      // ArgumentOutOfRangeException、null は ArgumentNullException、
      // 単独サロゲート位置は ArgumentException、(char, char) の
      // 不正なペアは ArgumentOutOfRangeException。
      if (values.length !== 2) return null;
      const [a, b] = values;
      if (
        typeof b === "number" &&
        (typeof a === "string" || a === null) &&
        H.typeOf(args[0], s) !== "char"
      ) {
        if (a === null) fail("値が null です", "ArgumentNullException");
        if (!Number.isInteger(b) || b < 0 || b >= a.length)
          fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
        const c0 = a.charCodeAt(b);
        if (c0 >= 0xD800 && c0 <= 0xDBFF) {
          const c1 = b + 1 < a.length ? a.charCodeAt(b + 1) : -1;
          if (c1 < 0xDC00 || c1 > 0xDFFF)
            fail("指定位置の文字が正しいサロゲートペアではありません", "ArgumentException");
          return { value: (c0 - 0xD800) * 0x400 + (c1 - 0xDC00) + 0x10000 };
        }
        if (c0 >= 0xDC00 && c0 <= 0xDFFF)
          fail("指定位置の文字が正しいサロゲートペアではありません", "ArgumentException");
        return { value: c0 };
      }
      const hi = charOf(a, H, args[0], s, fail).charCodeAt(0);
      const lo = charOf(b, H, args[1], s, fail).charCodeAt(0);
      if (!(hi >= 0xD800 && hi <= 0xDBFF && lo >= 0xDC00 && lo <= 0xDFFF))
        fail("サロゲートペアではありません", "ArgumentOutOfRangeException");
      return { value: (hi - 0xD800) * 0x400 + (lo - 0xDC00) + 0x10000 };
    }
    case "Parse": {
      // 修正バッチ76（CFAM-CS-F1-05）：0 引数形は CS7036、2 引数
      // 以上は CS1501（実 csc 8.0.428 実測。従来は汎用停止）。
      if (values.length === 0)
        fail(`'Parse' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
      if (values.length >= 2)
        fail(`'Parse' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const v = values[0];
      if (v === null) fail("値が null です", "ArgumentNullException");
      // XSEM-R16-07（修正バッチ59）：未確定文字列は型検査で止めず
      // 伝播させる（引数は文字列であり「引数は文字列です」は虚偽
      // 原因。Parse 家族の他型と統一）。
      if (isUnk(H, v)) return { value: H.unknown("未確定の文字列の Parse") };
      if (typeof v !== "string") fail("Char.Parse の引数は文字列です", "CompileError");
      if (v.length !== 1) fail("長さ1の文字列だけが char として解釈できます", "FormatException");
      return { value: v };
    }
    case "TryParse": return null; // E4：Char.TryParse は c-family.js 側で意味論を持つ
    case "ToString": {
      if (values.length !== 1) return null;
      return { value: charOf(values[0], H, args[0], s, fail) };
    }
    case "Equals": {
      if (values.length !== 2) return null;
      return { value: charOf(values[0], H, args[0], s, fail) === charOf(values[1], H, args[1], s, fail) };
    }
    default: return null;
  }
}
function staticDateTime(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  switch (method) {
    case "Parse": {
      // 修正バッチ76（CFAM-CS-F1-05）：0 引数・4 引数以上は
      // CS1501、2・3 引数形はプロバイダ／スタイル位置が変換
      // できなければ CS1503、変換できる形は実在オーバーロード
      // として未対応で止める（実 csc 8.0.428 実測）。
      if (values.length === 0 || values.length >= 4)
        fail(`'Parse' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length >= 2) {
        const providerOk = (i) => {
          if (values[i] === null) return true;
          try { const t = H.typeOf(args[i], s); return !!t && /CultureInfo|IFormatProvider/.test(String(t)); } catch { return false; }
        };
        const stylesOk = (i) => {
          if (values[i] === 0) return true;
          try { const t = H.typeOf(args[i], s); return !!t && String(t).includes("DateTimeStyles"); } catch { return false; }
        };
        if (!providerOk(1) || (values.length === 3 && !stylesOk(2)))
          fail(`引数を DateTime.Parse のオーバーロードへ変換できません（CS1503）`, "CompileError");
        unsupported("DateTime.Parse（IFormatProvider／DateTimeStyles 付き）");
        return null;
      }
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の文字列の Parse") };
      return { value: parseDateTimeValue(values[0], fail) };
    }
    case "TryParse": unsupported("DateTime.TryParse（out 引数のこの形式は解析段階で未対応）"); return null;
    case "Compare": {
      if (values.length !== 2) return null;
      const [a, b] = values;
      if (a?.__adv !== "DateTime" || b?.__adv !== "DateTime") fail("DateTime.Compare の引数は DateTime です", "CompileError");
      return { value: compareDateTimeExact(a, b) };
    }
    case "DaysInMonth": {
      if (values.length !== 2) return null;
      const [y, m] = values;
      if (y < 1 || y > 9999) fail("年が範囲外です", "ArgumentOutOfRangeException");
      if (m < 1 || m > 12) fail("月が範囲外です", "ArgumentOutOfRangeException");
      return { value: daysInMonth(y, m) };
    }
    case "Equals": {
      if (values.length !== 2) return null;
      return { value: values[0]?.__adv === "DateTime" && values[1]?.__adv === "DateTime" && compareDateTimeExact(values[0], values[1]) === 0 };
    }
    default: return null;
  }
}
function staticTimeSpan(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  // === 収束判定ラウンド2 CFAM：From* の厳密ティック（ここから） ===
  // 実 .NET 8.0.428 実測：From* は「値 × 単位あたりティック数」の
  // double 積をゼロ方向へ切り捨ててティック化する（FromSeconds(1.9e-7)
  // → 1、0.29999999999 → 2999999、負数も同様）。積が ±2^63 を超えた
  // 場合のみ OverflowException で、ちょうど 2^63 は MaxValue へ飽和
  // する。NaN は ArgumentException。倍精度ミリ秒で構築すると Ticks が
  // 未確定化し Equals／Compare までずれるため、正確ティックで作る。
  const fromTicks = { FromDays: 864000000000, FromHours: 36000000000, FromMinutes: 600000000, FromSeconds: 10000000, FromMilliseconds: 10000 };
  if (method in fromTicks) {
    if (values.length !== 1) return null;
    const v = values[0];
    if (isUnk(H, v)) return { value: H.unknown("未確定の値の TimeSpan") };
    if (typeof v !== "number") fail(`TimeSpan.${method} の引数は数値です`, "CompileError");
    if (Number.isNaN(v)) fail("TimeSpan の値が数値ではありません", "ArgumentException");
    const t = v * fromTicks[method];
    if (!Number.isFinite(t) || t > 9223372036854775808 || t < -9223372036854775808)
      fail("TimeSpan の範囲外です", "OverflowException");
    const big = t >= 9223372036854775808 ? TS_TICKS_MAX
      : t <= -9223372036854775808 ? TS_TICKS_MIN
      : BigInt(Math.trunc(t));
    return { value: makeTimeSpan(Number(big) / 10000, big) };
  }
  // === 収束判定ラウンド2 CFAM：From* の厳密ティック（ここまで） ===
  switch (method) {
    case "FromTicks": {
      if (values.length !== 1) return null;
      const v = values[0];
      if (isUnk(H, v)) return { value: H.unknown("未確定の値の TimeSpan") };
      // Y2：64bit 境界を超えるティック数（ラッパー値）も正確に受ける。
      if (isInt64Exact(v)) return { value: makeTimeSpan(Number(v.__big) / 10000, v.__big) };
      if (typeof v !== "number") fail("TimeSpan.FromTicks の引数は整数です", "CompileError");
      // 収束判定ラウンド2 CFAM：安全整数のティックは正確値として保持する
      if (Number.isSafeInteger(v)) return { value: makeTimeSpan(v / 10000, BigInt(v)) };
      return { value: makeTimeSpan(v / 10000) };
    }
    case "Parse": {
      // 修正バッチ76（CFAM-CS-F1-05）：TimeSpan.Parse に 3 引数形
      // は実在せず、0 引数・3 引数以上は CS1501。2 引数形は
      // プロバイダ位置が変換できなければ CS1503、変換できる形は
      // 実在オーバーロードとして未対応で止める（実 csc 実測）。
      if (values.length === 0 || values.length >= 3)
        fail(`'Parse' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 2) {
        const providerOk = values[1] === null || (() => {
          try { const t = H.typeOf(args[1], s); return !!t && /CultureInfo|IFormatProvider/.test(String(t)); } catch { return false; }
        })();
        if (!providerOk)
          fail(`引数を TimeSpan.Parse のオーバーロードへ変換できません（CS1503）`, "CompileError");
        unsupported("TimeSpan.Parse（IFormatProvider 付き）");
        return null;
      }
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の文字列の Parse") };
      return { value: parseTimeSpanValue(values[0], fail) };
    }
    case "TryParse": return null; // E4：TimeSpan.TryParse は c-family.js 側で意味論を持つ
    case "Compare": {
      if (values.length !== 2) return null;
      const [a, b] = values;
      if (a?.__adv !== "TimeSpan" || b?.__adv !== "TimeSpan") fail("TimeSpan.Compare の引数は TimeSpan です", "CompileError");
      return { value: tsCmp(a, b) };
    }
    case "Equals": {
      if (values.length !== 2) return null;
      return { value: values[0]?.__adv === "TimeSpan" && values[1]?.__adv === "TimeSpan" && tsCmp(values[0], values[1]) === 0 };
    }
    default: return null;
  }
}

// ================= Array 静的 =================
function checkRange(arr, index, length, fail, what, overflowExc = "ArgumentOutOfRangeException") {
  // CS-R10-18：負の index／length は ArgumentOutOfRangeException で
  // 共通だが、index+length が要素数を超える場合の例外型は API ごとに
  // 異なる（Microsoft Learn 各メソッドの例外欄）。呼び出し側が
  // overflowExc で指定する。
  if (!Number.isInteger(index) || !Number.isInteger(length) || index < 0 || length < 0)
    fail(`${what} の範囲が配列の範囲外です`, "ArgumentOutOfRangeException");
  if (index + length > arr.length)
    fail(`${what} の範囲が配列の範囲外です`, overflowExc);
}
// 修正バッチ66（追加裁定・XPARSE 新規候補の欠陥化）：Array.Copy／
// Array.CopyTo の要素型互換。実ランタイム（dotnet 8.0.428 実測）
// では、コピー元・先の要素型に変換が無い組合せはコンパイルでは
// なく実行時に ArrayTypeMismatchException になる（長さ0でも送出
// され、範囲・null 系の例外が先に立つ）。互換表は実測に基づく：
// - 同一型、コピー先 object（参照拡大・ボックス化）は常に可
// - 数値の拡大変換（C# 暗黙変換から decimal を除いたもの。実測で
//   int->float／long->float／byte->char も可）
// - 同ビット幅の符号ペア（sbyte<->byte 等、実測で双方向とも可）
// - コピー元 object は要素ごとの実行時検査（不一致は
//   InvalidCastException で別例外）のため、要素型レベルでは
//   不一致と断定しない
// - jagged 要素は要素型同士で再帰判定（配列共変）
// 要素型が静的に判明しない形・関係が不明なクラス名同士では
// 断定せず、従来の挙動を変えない。
const COPY_NUM_WIDEN = {
  sbyte: ["short", "int", "long", "float", "double"],
  byte: ["short", "ushort", "int", "uint", "long", "ulong", "float", "double", "char"],
  short: ["int", "long", "float", "double"],
  ushort: ["int", "uint", "long", "ulong", "float", "double", "char"],
  int: ["long", "float", "double"],
  uint: ["long", "ulong", "float", "double"],
  long: ["float", "double"],
  ulong: ["float", "double"],
  char: ["ushort", "int", "uint", "long", "ulong", "float", "double"],
  float: ["double"],
};
const COPY_SIGN_PAIRS = { sbyte: "byte", byte: "sbyte", short: "ushort", ushort: "short", int: "uint", uint: "int", long: "ulong", ulong: "long" };
const COPY_KNOWN_SCALARS = new Set(["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double", "char", "bool", "string", "decimal", "DateTime", "TimeSpan"]);
function copyElemNorm(t) {
  if (!t) return null;
  const x = String(t).replace(/^System\./, "");
  return CS_SYSTEM_NAMES[x] ? sysToAlias(CS_SYSTEM_NAMES[x]) : x;
}
function arrayCopyElemIncompat(srcElem, dstElem) {
  const a = copyElemNorm(srcElem);
  const b = copyElemNorm(dstElem);
  if (!a || !b || a === b) return false;
  if (b === "object" || a === "object") return false;
  if (a.endsWith("[]") && b.endsWith("[]")) {
    // 修正バッチ67（XPARSE-R24-04）：配列要素同士の変換は参照型
    // 要素の共変だけが存在し、数値拡大変換や値型配列→object[]
    // のボクシングは存在しない（実ランタイムは
    // ArrayTypeMismatchException）。従来はスカラーの拡大・object
    // 規則を再帰で持ち込み過剰許可になっていた。
    const ia = copyElemNorm(a.slice(0, -2));
    const ib = copyElemNorm(b.slice(0, -2));
    if (ia === ib) return false;
    // 修正バッチ81（XB-F6-03）：ジャグ行同士でも、1次元経路と
    // 同じ同サイズ符号再解釈変換（sbyte↔byte／short↔ushort／
    // int↔uint／long↔ulong）は実ランタイムが値変換して受理する
    // （実 Roslyn csc 8.0.428 実測：V01／V04／V07／V21／V22／
    // V23／V26／V27 の全形で完了し値まで一致）。char↔ushort は
    // 符号ペアではないため従来どおり不一致（V25 は双方例外で
    // 一致）。値の変換自体は格納側の jaggedRowConvert が担う。
    if (COPY_SIGN_PAIRS[ia] === ib) return false;
    const isVal = (t) => COPY_KNOWN_SCALARS.has(t) && t !== "string";
    if (isVal(ia) || isVal(ib)) return true;
    if (ib === "object") return false; // string[]→object[] 等の共変
    // 元が object[] の場合は要素（行）ごとの実行時検査に委ねる
    // （object[][]→string[][] は実ランタイムも要素段で
    // InvalidCastException を投げる）。
    if (ia === "object") return false;
    if (ia.endsWith("[]") && ib.endsWith("[]")) return arrayCopyElemIncompat(ia, ib);
    return true;
  }
  if ((COPY_NUM_WIDEN[a] || []).includes(b)) return false;
  if (COPY_SIGN_PAIRS[a] === b) return false;
  if (COPY_KNOWN_SCALARS.has(a) || COPY_KNOWN_SCALARS.has(b)) return true;
  if (a === "StringBuilder" || b === "StringBuilder") return true;
  return false;
}
// 修正バッチ67（XPARSE-R24-07）：Array.Copy／Array.CopyTo で受理
// されるペアの値変換・符号再解釈。JS の数値は数値型同士では同一
// 表現のため、実際に変換が要るのは char→数値（文字コード化）、
// 数値→char（文字化）、同ビット幅符号ペア（ビット再解釈）、
// float への丸めだけ。配列要素・未確定値・高度値はそのまま。
function arrayCopyConvertValue(v, srcElem, dstElem) {
  const a = copyElemNorm(srcElem);
  const b = copyElemNorm(dstElem);
  if (v === null || v === undefined || !a || !b || a === b) return v;
  if (a.endsWith("[]") || b.endsWith("[]")) return v;
  if (typeof v === "object") return v;
  if (a === "char" && CS_NUMERIC_ALIASES.has(b))
    return typeof v === "string" && v.length === 1 ? v.charCodeAt(0) : v;
  if (b === "char" && (COPY_NUM_WIDEN[a] || []).includes("char"))
    return typeof v === "number" ? String.fromCharCode(Math.trunc(v) & 0xffff) : v;
  if (COPY_SIGN_PAIRS[a] === b && typeof v === "number") {
    const bits = { sbyte: 8, byte: 8, short: 16, ushort: 16, int: 32, uint: 32 }[a];
    if (bits) {
      const signed = ["sbyte", "short", "int"].includes(b);
      const big = BigInt(Math.trunc(v));
      return Number(signed ? BigInt.asIntN(bits, big) : BigInt.asUintN(bits, big));
    }
    return v; // 64ビット組は値表現の都合でそのまま
  }
  if (b === "float" && typeof v === "number") return Math.fround(v);
  return v;
}
// 修正バッチ81（XB-F6-03）：ジャグ行の格納値変換。行同士の要素型
// （最内スカラー）が同サイズ符号ペアのときは、実ランタイムどおり
// 要素を再解釈した新しい行を作って格納する（実 Roslyn csc
// 8.0.428 実測：uint 3000000000 → int -1294967296、sbyte -1 →
// byte 255、short -2 → ushort 65534。64ビット組は
// arrayCopyConvertValue の既存規則どおり値表現をそのままにする）。
// 符号ペアでない行・スカラー要素は従来どおり素通しする。
function jaggedRowConvert(v, srcRow, dstRow) {
  if (!Array.isArray(v) || !srcRow || !dstRow) return v;
  const a = copyElemNorm(srcRow);
  const b = copyElemNorm(dstRow);
  if (!a || !b || a === b) return v;
  if (a.endsWith("[]") && b.endsWith("[]")) {
    const innerA = a.slice(0, -2);
    const innerB = b.slice(0, -2);
    // 行の要素同士が符号ペアなら要素を再解釈した新しい行を作る。
    if (COPY_SIGN_PAIRS[innerA] === innerB) {
      const out = v.map((e) => arrayCopyConvertValue(e, innerA, innerB));
      return withElemSys(out, aliasToSys(innerB));
    }
    // さらに深いジャグ（行の要素が行）では段を降りて同じ規則を
    // 適用する。
    if (v.some((e) => Array.isArray(e))) {
      const out = v.map((e) => jaggedRowConvert(e, innerA, innerB));
      return withElemSys(out, aliasToSys(innerB));
    }
  }
  return v;
}
// コピー格納時の値変換（スカラーは従来の arrayCopyConvertValue、
// 行は符号再解釈の可能性があるため jaggedRowConvert を併用する）。
// srcRow／dstRow は行の型（判明している場合だけ渡す）。
function copyConvertStored(v, srcElem, dstElem, srcRow, dstRow) {
  if (Array.isArray(v)) return jaggedRowConvert(v, srcRow, dstRow);
  return arrayCopyConvertValue(v, srcElem, dstElem);
}
// 行型の実効値（格納変換用）：静的要素型が配列型ならそれを、
// でなければ実要素（行）の出自タグからの復元を使う。宛て側は
// スロットが null のため静的要素型だけが手がかりになる。
function copyEffectiveSrcRowType(H, node, s, arrVal, elems) {
  const se = copyStaticElemOf(H, node, s, arrVal);
  if (se && copyElemNorm(se)?.endsWith("[]")) return se;
  if (Array.isArray(elems)) {
    for (const v of elems) {
      if (Array.isArray(v)) {
        const rt = copyRowTypeOfValue(v);
        if (rt) return rt;
      }
    }
  }
  return null;
}
function copyEffectiveDstRowType(H, node, s, arrVal) {
  const de = copyStaticElemOf(H, node, s, arrVal);
  return de && copyElemNorm(de)?.endsWith("[]") ? de : null;
}
// 修正バッチ67（XPARSE-R24-05）：コピー元が object（要素型レベル
// では断定しない形）の場合の、要素ごとの実行時検査。要素の具体
// 値が判明している形では、実ランタイムどおり変換できない要素を
// InvalidCastException で止める。
// 修正バッチ68（XPARSE-R25-03）：object 元の要素の正確な型が
// 分かる場合の実行時検査。実ランタイムの object 元コピーは
// 「正確な型へのアンボクシング＋参照型の代入可能性」だけで、
// 数値変換は一切行わない（5L→int[]、5→long[]、'a'→int[] は
// 全て InvalidCastException。dotnet 8.0.428 実測）。
function csIsValueTypeName(t) {
  if (!t) return false;
  const n = String(csNormTypeName(t) ?? t).toLowerCase();
  return [...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === n) || n === "decimal";
}
function copyValueFitsDstExact(v, dstElem, exactType) {
  const d = copyElemNorm(dstElem);
  if (!d) return true;
  if (v === null || v === undefined) return !csIsValueTypeName(d);
  if (d === "object") return true;
  const ex = copyElemNorm(exactType);
  if (!ex) return true;
  if (ex === d) return true;
  // 参照型同士は代入可能性（共変・暗黙変換）だけを許す。
  if (!csIsValueTypeName(ex) && !csIsValueTypeName(d)) return csImplicitConvertible(ex, d);
  return false;
}
// 修正バッチ73（XPARSE-B-R30-03）：ボックス化された値の実行時型。
// 静的型が値型ならそれが実行時型そのもの。静的型が分からない／
// 参照型の場合は値から推定する（JS 数値は C# の既定リテラル型＝
// 整数は int・小数は double、として扱う。アプリの値表現の規約と
// 同じ）。文字列は char と値だけでは区別できないため、静的型が
// char の場合だけ char とする。判定できない場合は null。
function boxedRuntimeTypeOf(v, staticT) {
  if (staticT && csIsValueTypeName(staticT)) return copyElemNorm(staticT);
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isInteger(v) ? "int" : "double";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "string") return staticT === "char" ? "char" : "string";
  if (isInt64Exact(v)) return "long";
  if (isDecimal(v)) return "decimal";
  if (v?.__adv === "DateTime") return "DateTime";
  if (v?.__adv === "TimeSpan") return "TimeSpan";
  return null;
}
// コピー元要素の正確な型列（分かる範囲だけ）。配列リテラル／
// new T[]{...} の要素ノードの静的型か、宣言時に記録された
// __elemTypes（c-family の宣言経路が付ける非列挙タグ）から取る。
function copySourceElemTypes(H, srcNode, s, srcVal, offset = 0, count = null) {
  let types = null;
  if (srcNode?.k === "array" && Array.isArray(srcNode.values))
    types = srcNode.values.map((n) => csStaticTypeOfNode(H, n, s));
  else if (Array.isArray(srcVal) && Array.isArray(srcVal.__elemTypes))
    types = srcVal.__elemTypes;
  if (!types) return null;
  const sliced = types.slice(offset, count === null ? undefined : offset + count);
  return sliced.some((t) => t) ? sliced : null;
}
// 修正バッチ83（XB-F8-01）：実行時行型 r が宛て行型 d へ代入可能か
// （配列共変の再帰規則）。object[][] のような中間行は、その要素型
// 同士の代入可能性で決まる（object[] は StringBuilder[] へ代入
// できないため object[][] は StringBuilder[][] へ代入できない）。
function copyRowTypeAssignable(r, d) {
  if (r === d) return true;
  if (r.endsWith("[]") && d.endsWith("[]")) {
    const ri = r.slice(0, -2);
    const di = d.slice(0, -2);
    if (di === "object")
      return !(COPY_KNOWN_SCALARS.has(ri) && ri !== "string");
    return copyRowTypeAssignable(ri, di);
  }
  if (d === "object")
    return !(COPY_KNOWN_SCALARS.has(r) && r !== "string");
  if (!csIsValueTypeName(r) && !csIsValueTypeName(d))
    return csImplicitConvertible(r, d);
  return false;
}
function copyValueFitsDst(v, dstElem, srcElemInner) {
  if (v === null || v === undefined) return true;
  if (typeof v === "object" && v?.kind === "unknown") return true;
  const d = dstElem;
  if (!d || d === "object") return true;
  if (Array.isArray(v)) {
    if (!d.endsWith("[]")) return false;
    // 行の型は値タグ（値からの推論で object が string 等に化ける）
    // より静的な内側要素型を優先する。
    // 修正バッチ81（XB-F6-04）：ただし静的な内側要素型が object の
    // 場合（object[][] 元）は、それは宣言上の上限でしかなく行の
    // 実型ではない。従来は ven="object" のまま宛て行型と比較して
    // string[] 行→string[][] 宛てまで InvalidCastException で
    // 誤停止していた（実 Roslyn csc 8.0.428 実測：G22／W02 とも
    // 正常完了し値 "y" まで一致。1次元版 W01 は従来から正常）。
    // この場合だけ行自身の出自タグ（__elemSys）へ落とす。
    // 修正バッチ83（XB-F8-01）：静的な内側要素型が object の配列形
    // （object[]／object[][] 等）の場合も宣言上の上限でしかないため、
    // 同じく行自身の出自タグへ落とす。従来は3段ジャグの中間行が
    // この経路に届かず無言受理されていた（実 csc は
    // InvalidCastException）。
    let ven = srcElemInner ?? null;
    if (!ven || /^object(\[\])*$/.test(ven)) {
      const ve = elemSysOfValue(v);
      if (ve) ven = copyCanonicalAliasOfSys(ve);
      else if (!ven) return true; // 要素タグが無い形は推定しない
    }
    const inner = d.slice(0, -2);
    if (ven === inner) return true;
    // 修正バッチ83（XB-F8-01）：行同士がさらにジャグの場合は、
    // 実行時行型が宛て行型へ共変で代入可能かを再帰規則で判定し、
    // 代入可能でも内側の行は段を降りて検査する（葉行の不一致を
    // 中間行の一致で素通りさせない）。
    if (ven.endsWith("[]") && inner.endsWith("[]")) {
      if (!copyRowTypeAssignable(ven, inner)) return false;
      return v.every(
        (sub) => !Array.isArray(sub) || copyValueFitsDst(sub, inner, ven.slice(0, -2)),
      );
    }
    // 参照型要素の共変（string[] → object[] 等）だけを許す。
    return inner === "object" && !(COPY_KNOWN_SCALARS.has(ven) && ven !== "string");
  }
  if (typeof v === "number") {
    if (Number.isInteger(v))
      return ["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double"].includes(d);
    return ["float", "double", "decimal"].includes(d);
  }
  if (typeof v === "string") {
    if (d === "string") return true;
    if (d === "char") return v.length === 1;
    return false;
  }
  if (typeof v === "boolean") return d === "bool";
  if (typeof v === "object" && v?.__adv) {
    const advType = { DateTime: "DateTime", TimeSpan: "TimeSpan", Decimal: "decimal", Int64: "long", StringBuilder: "StringBuilder" }[v.__adv];
    if (advType) return advType === d;
    return true;
  }
  return true;
}
function checkCopyElementsFit(srcElem, dstElem, values, fail, elemTypes = null) {
  const sen = copyElemNorm(srcElem);
  const den = copyElemNorm(dstElem);
  if (!sen || !den) return;
  // 修正バッチ83（XB-F8-01）：object 元の要素検査を3段以上のジャグ
  // （object[][]／object[][][] 等）へも届ける。中間行の実行時型は
  // copyValueFitsDst の再帰規則で判定する。
  if (!/^object(\[\])*$/.test(sen)) return;
  const srcInner = sen.endsWith("[]") ? sen.slice(0, -2) : null;
  values.forEach((v, i) => {
    // 修正バッチ68（XPARSE-R25-03）：正確な型が分かる要素は
    // アンボクシング規則で判定し、分かる要素については従来の
    // 値ベースの変換格子判定を使わない。null 要素は正確な型が
    // 無くても値型宛てには決して入らない（実ランタイムで
    // InvalidCastException）ため、常にアンボクシング規則で判定
    // する。
    // 修正バッチ73（XPARSE-B-R30-03）：正確な型列が無い要素（System.Array
    // 型変数経由等）でも、値から推定できる実行時型はアンボクシング
    // 規則で判定する。従来は型列が無いと値ベースの数値変換格子へ
    // 落ち、object[] の int 要素が long／byte／double 宛てへ無言で
    // 変換コピーされていた（実ランタイムは InvalidCastException）。
    // 修正バッチ82（XB-F7-01(c)）：要素値自身が高度値（__adv）なら
    // その実行時型は値から確定する。宣言初期化子の __elemTypes は
    // new 式要素で実型と異なるタグ（StringBuilder 要素に "int"）が
    // 付く形があり、タグを優先すると実型どおりのコピーを
    // InvalidCastException で誤停止していた（実 Roslyn csc
    // 8.0.428 実測：object[] の StringBuilder 要素→StringBuilder[]
    // は正常完了し値 "x"）。高度値の実行時型が判明する場合は
    // タグより値を優先する（照合自体は緩めない）。
    const advExact = (typeof v === "object" && v?.__adv)
      ? ({ DateTime: "DateTime", TimeSpan: "TimeSpan", Decimal: "decimal", Int64: "long", StringBuilder: "StringBuilder" })[v.__adv] ?? null
      : null;
    const exact = advExact ?? elemTypes?.[i] ?? boxedRuntimeTypeOf(v, null);
    // 正確な型での判定が決定的なのは値型要素（ボックス化された
    // 実行時型＝静的型）と null 要素だけ。参照型要素の実行時型は
    // 静的型より狭くなり得るため、従来の値ベース判定に委ねる。
    const fits = (exact && csIsValueTypeName(exact)) || v === null || v === undefined
      ? copyValueFitsDstExact(v, den, exact)
      : copyValueFitsDst(v, den, srcInner);
    if (!fits)
      fail(
        `コピー元の要素をコピー先の要素型 '${den}' へ変換できません`,
        "InvalidCastException",
      );
  });
}
// 修正バッチ86（XPARSE-B N1／N2）：コピー先の「実」要素型に対する
// 要素検査。宛ての静的要素型が object（object[] 変数）でも、実配列が
// string[] 等の具体型なら、実 .NET の CopyTo／Array.Copy は要素ごと
// に実要素型への変換可否を検査し、変換できない要素で
// InvalidCastException を送出する。従来は静的要素型（object）への
// 適合しか見ず、object[]{5} から string 実体の object[] へのコピーが
// 無言で受理されていた。実要素型は宛て値の出自タグ（__elemSys）で
// 復元し、静的型より狭い場合だけ object 元の要素検査を実要素型で
// もう一度通す。ジャグ宛て（要素が配列の形）は行型検査の既存経路に
// 委ね、本検査は1次元の葉コピーに限る。
function checkCopyDstActualFit(H, dstNode, s, values, dstVal, fail, elemTypes = null) {
  if (!Array.isArray(dstVal) || !values.length) return;
  if (values.some((v) => Array.isArray(v))) return;
  const tag = elemSysOfValue(dstVal);
  if (!tag) return;
  const actual = copyCanonicalAliasOfSys(tag);
  if (!actual) return;
  const deStatic = copyStaticElemOf(H, dstNode, s, dstVal);
  const den = copyElemNorm(deStatic);
  if (den && den === copyElemNorm(actual)) return; // 静的型が既に具体的
  if (den && !/^object(\[\])*$/.test(den)) return; // 静的型が object 形でない場合は既存経路の範囲
  if (den && den.endsWith("[]")) return; // ジャグ宛ては行型検査に委ねる
  checkCopyElementsFit("object", actual, values, fail, elemTypes);
}
// 修正バッチ67（XPARSE-R24-03）：コレクションの CopyTo は要素型と
// 完全一致する T[] だけがコピー先になれる（実 csc CS1503）。
// コピー先の要素型が静的に判明し、レシーバ要素型と異なる場合は
// コンパイルエラーとして止める。
function checkCollCopyToDest(H, ctx, srcElemSys, destValue, fail) {
  // 修正バッチ68（XPARSE-R25-05）：コピー先が多次元（矩形）配列の
  // 場合は要素型が一致しても1次元配列へ変換できないため、実 csc
  // どおり CS1503 のコンパイルエラーにする（従来は実行へ進み
  // IndexOutOfRangeException という虚偽帰属になっていた）。
  const dShape = H.csArrayShape ? H.csArrayShape(ctx.args?.[0], ctx.s, null) : null;
  if (dShape?.suffix && dShape.suffix.includes(","))
    fail(
      `引数を ${sysToAlias(srcElemSys) ?? srcElemSys}[] へ変換できません（CS1503：CopyTo のコピー先は1次元配列です）`,
      "CompileError",
    );
  if (!srcElemSys) return;
  const srcElem = sysToAlias(srcElemSys);
  const de = copyStaticElemOf(H, ctx.args?.[0], ctx.s, destValue);
  if (de && copyElemNorm(de) !== copyElemNorm(srcElem))
    fail(
      `引数を ${srcElem}[] へ変換できません（CS1503：CopyTo のコピー先は要素型と一致する配列です）`,
      "CompileError",
    );
}
// 静的な要素型（宣言形→要素型タグの順。値からの推定は使わない）。
function copyStaticElemOf(H, node, s, arrValue) {
  const shape = H.csArrayShape(node, s, null);
  if (shape?.elem) {
    // 修正バッチ67（XPARSE-R24-04）：ジャグ配列では shape.elem が
    // 最内要素型（int[][] なら int）を返すため、そのままでは
    // コピー互換判定がスカラー規則に落ちる。suffix が [] の繰り
    // 返しなら、外側の要素型（int[]）へ組み立て直す。
    if (shape.suffix && /^(?:\[\])+$/.test(shape.suffix)) {
      const pairs = shape.suffix.length / 2;
      if (pairs > 1) return shape.elem + "[]".repeat(pairs - 1);
    }
    return shape.elem;
  }
  const tagged = elemSysOfValue(arrValue);
  // 修正バッチ82（XB-F7-01(a)）：タグ経路も正規形化を通す。従来は
  // sysToAlias を直接使い、1次元 DateTime[]／TimeSpan[] を
  // System.Array 型変数経由で同型宛てへコピーする正当形まで
  // "dateTime" と正準名 "DateTime" の不一致で誤停止していた
  // （実 Roslyn csc 8.0.428 実測：CopyTo／Array.Copy とも正常
  // 完了し値まで一致）。
  if (tagged) return copyCanonicalAliasOfSys(tagged);
  return null;
}
// 修正バッチ80（XB-F5-01）：ジャグ配列の「行」の型を、値の出自
// タグ（__elemSys）だけで復元する。タグは要素型を指すため、行の
// 型は「要素型の別名＋[]」。行自体がジャグ（タグが付かない形）
// なら、最初の配列である行要素から再帰的に復元する。タグも行
// 要素も無い形では決めない（null を返し、判定側は従来どおり
// 断定しない）。値の形状・中身からの推測はしない（バッチ78の
// __rectRank 方針と同旨：出自タグのみで判定する）。
// 修正バッチ81（XB-F6-02）：要素型タグ（System 型名）から C# の
// 正準の別名表記へ復元する。sysToAlias は CS_CRL_ALIAS に無い
// 型名を先頭小文字化するため、別名が存在しない DateTime／
// TimeSpan まで "dateTime"／"timeSpan" に化け、正準名
// "DateTime"／"TimeSpan" と一致せず、タグ復元経路だけが
// object[][] 宛てへの無言受理と同型宛ての誤停止を起こしていた
// （実 Roslyn csc 8.0.428 実測：P02／P13 は
// ArrayTypeMismatchException、P14／P13c は正常完了）。統括裁定
// （CP0）どおり照合側（arrayCopyElemIncompat 等）は緩めず、
// 復元側で __elemSys の正規形へ寄せる。
function copyCanonicalAliasOfSys(sys) {
  if (!sys) return sysToAlias(sys);
  // 修正バッチ82（XB-F7-01(b)／XB-F7-02）：接尾辞つきタグにも
  // 正規形化を届ける。従来は接尾辞なしの "dateTime"／"timeSpan"
  // しか直さず、3段ジャグの行タグ "dateTime[]" が正規形化を
  // すり抜け、再帰先の値型判定（COPY_KNOWN_SCALARS は正準名のみ
  // 収録）に届かず object[][][] 宛てへ無言受理されていた（実
  // Roslyn csc 8.0.428 実測：ArrayTypeMismatchException）。また
  // 別名を持たない参照型 StringBuilder も同じ大小文字機構で
  // "stringBuilder" に化け、同型宛ての誤停止と object 元の要素
  // 検査の誤停止を起こしていた（実 csc は全形正常完了）。
  // 接尾辞を剥がして基底型だけを正規形へ寄せ、接尾辞を戻す。
  // 照合側（arrayCopyElemIncompat 等）は従来どおり緩めない。
  let base = String(sys);
  let suffix = "";
  while (base.endsWith("[]")) { suffix += "[]"; base = base.slice(0, -2); }
  const seg = base.split(".").pop();
  const raw = sysToAlias(seg);
  if (raw === "dateTime") return "DateTime" + suffix;
  if (raw === "timeSpan") return "TimeSpan" + suffix;
  if (raw === "stringBuilder") return "StringBuilder" + suffix;
  return raw === null || raw === undefined ? raw : raw + suffix;
}
function copyRowTypeOfValue(v) {
  if (!Array.isArray(v)) return null;
  const tag = elemSysOfValue(v);
  if (tag) {
    const a = copyCanonicalAliasOfSys(tag);
    return a ? `${a}[]` : null;
  }
  for (const e of v) {
    if (Array.isArray(e)) {
      const t = copyRowTypeOfValue(e);
      return t ? `${t}[]` : null;
    }
  }
  return null;
}
// 修正バッチ81（XB-F6-01）：全行 null／空初期化子のジャグ元は、
// 行の出自タグが存在せず copyRowTypeOfValue が決められない
// （従来は判定が「決めない」に落ち、行型の異なるジャグ宛てへ
// 無言受理されていた。実 Roslyn csc 8.0.428 実測：CopyTo／
// Array.Copy 両形・両方向・空初期化子の5形全て
// ArrayTypeMismatchException、長さ0の Array.Copy も同例外）。
// その場合だけ、同じ配列実体を現在保持している変数の宣言型
// （状態に記録された出自）から要素型（＝行型）を復元する。
// 複数の宣言型候補がある場合は、他の全候補へ暗黙変換できる
// 最も具体的なものが1つに定まる場合だけ採用し、定まらなければ
// 決めない（値の形状からの推測はしない）。
function copyDeclaredElemOfValue(s, srcVal) {
  if (!s || !Array.isArray(srcVal)) return null;
  const cands = new Set();
  for (const [name, v] of Object.entries(s.vars ?? {})) {
    if (v !== srcVal) continue;
    const t = s.types?.[name];
    if (typeof t !== "string") continue;
    const m = /^([A-Za-z_][\w.]*?)((?:\[\]|\[,*\])+)$/.exec(t.trim());
    if (!m) continue;
    const groups = m[2].match(/\[,*\]/g) || [];
    if (groups.length < 1) continue;
    cands.add(m[1] + groups.slice(0, -1).join(""));
  }
  const list = [...cands];
  if (!list.length) return null;
  if (list.length === 1) return list[0];
  const most = list.filter((c) => list.every((o) => o === c || csImplicitConvertible(c, o)));
  return most.length === 1 ? most[0] : null;
}
function checkArrayCopyTypes(H, srcNode, dstNode, s, srcVal, dstVal, fail) {
  const se = copyStaticElemOf(H, srcNode, s, srcVal);
  const de = copyStaticElemOf(H, dstNode, s, dstVal);
  if (se && de && arrayCopyElemIncompat(se, de))
    fail(
      `コピー元とコピー先の配列の要素型が一致しません（${copyElemNorm(se)}[] から ${copyElemNorm(de)}[] へはコピーできません）`,
      "ArrayTypeMismatchException",
    );
  // 修正バッチ80（XB-F5-01）：元が System.Array 型変数経由の2段
  // ジャグの場合、copyStaticElemOf は元の要素型（行の型）を復元
  // できず（se は null か最内スカラーになる）、上の判定もバッチ
  // 78／79のガード（宛て要素型が判明した非配列型のときだけ停止）
  // も、宛て要素型が配列型の形には届かず、行型の異なるジャグ
  // 宛てへ型外の行を無言で書き込んでいた（実物は
  // ArrayTypeMismatchException、実 Roslyn csc 8.0.428 実測：
  // int[][]→object[][]／string[][]、long[][]／double[][]／
  // bool[][] 宛て、宛てが一段深い int[][][] の形、宛て Array
  // 変数経由、開始位置1、null 行混在、静的 Array.Copy の全形）。
  // 元の要素型が配列型として判明していない場合に限り、実要素
  // （行）の出自タグから行型を復元し（copyRowTypeOfValue）、
  // 宛て要素型が判明した配列型なら配列要素同士の互換規則
  // （arrayCopyElemIncompat）で判定する。同型・共変の正当形
  // （string[][]→object[][] 等）と object 元の要素検査経路は
  // 従来どおり受理する。行型がタグから決まらない形では断定
  // しない。
  {
    const seN = copyElemNorm(se);
    const deN = copyElemNorm(de);
    if (deN && deN.endsWith("[]") &&
        seN !== "object" && seN !== "object[]" &&
        !(seN && seN.endsWith("[]")) && Array.isArray(srcVal)) {
      let rt = null;
      for (const v of srcVal) {
        if (Array.isArray(v)) {
          rt = copyRowTypeOfValue(v);
          if (rt) break;
        }
      }
      // 修正バッチ81（XB-F6-01）：行が全て null／行が無い形では
      // タグから決まらないため、宣言型の出自（同一実体を保持する
      // 変数の宣言型）から行型を復元する。
      if (!rt) rt = copyDeclaredElemOfValue(s, srcVal);
      if (rt && arrayCopyElemIncompat(rt, deN))
        fail(
          `コピー元とコピー先の配列の要素型が一致しません（${copyElemNorm(rt)}[] から ${deN}[] へはコピーできません）`,
          "ArrayTypeMismatchException",
        );
    }
  }
}
// 修正バッチ84（F9-XB-02）：配列スロット格納時の実行時要素型検査。
// CopyTo／Array.Copy 経路には要素型検査（checkArrayCopyTypes）が
// あるのに、スロット代入経路には無く、実配列の要素型と不適合な
// 格納が無言受理されていた（実 .NET は ArrayTypeMismatchException）。
// 実要素型は値の出自タグ（__elemSys）→既存要素の行型→推定→宣言型
// 出自の順で復元し、格納値の実行時型（配列は行型、スカラーは静的
// 型→値推定の順）と照合する。どちらかが確定しない形は断定しない。
function storeElemIncompat84(a, b) {
  if (!a || !b || a === b) return false;
  if (b === "object") return false;
  const aArr = a.endsWith("[]"), bArr = b.endsWith("[]");
  if (aArr && bArr) {
    // 修正バッチ85（G04-CS1／CP0 §3.3）：スロット格納では「元が
    // object[] なら要素段へ委ねる」Copy 経路の免除は使えない。
    // object[] の値を StringBuilder[] 等のスロットへ格納する形は
    // 実 .NET が ArrayTypeMismatchException を送出する。
    const ia85 = copyElemNorm(a.slice(0, -2)), ib85 = copyElemNorm(b.slice(0, -2));
    if (ia85 === "object" && ib85 !== "object") return true;
    return arrayCopyElemIncompat(a, b);
  }
  if (aArr !== bArr) {
    // 配列値の Array 要素への格納だけが合法（Array[] の要素型は
    // System.Array）。それ以外の配列⇔非配列は不一致。
    if (b === "Array" && aArr) return false;
    if (a === "Array" && bArr) return false;
    return true;
  }
  if (b === "Array" || a === "Array") return true;
  const aVal = COPY_KNOWN_SCALARS.has(a);
  const bVal = COPY_KNOWN_SCALARS.has(b);
  if (aVal && bVal) return !csImplicitConvertible(a, b);
  if (aVal !== bVal) return true;
  if (a === "string" || b === "string" || a === "StringBuilder" || b === "StringBuilder")
    return true;
  return false;
}
// 修正バッチ85（G05-5）：メソッドグループとしてデリゲートへ変換
// できる静的メソッドの署名表（エンジンが既にモデル化している
// 静的メソッド参照のみ）。戻り値は { param, ret }。
export function advancedMethodGroupSig85(typeName, memberName) {
  if (!typeName || !memberName) return null;
  const t = String(typeName).replace(/^System\./, "");
  if (memberName === "Parse") {
    const m = { int: "int", Int32: "int", long: "long", Int64: "long", double: "double", Double: "double", float: "float", Single: "float", decimal: "decimal", Decimal: "decimal", bool: "bool", Boolean: "bool", char: "char", Char: "char", byte: "byte", Byte: "byte", sbyte: "sbyte", SByte: "sbyte", short: "short", Int16: "short", ushort: "ushort", UInt16: "ushort", uint: "uint", UInt32: "uint", ulong: "ulong", UInt64: "ulong", DateTime: "DateTime", TimeSpan: "TimeSpan", Guid: "Guid" };
    if (m[t]) return { param: "string", ret: m[t] };
  }
  if (t === "string" || t === "String") {
    if (memberName === "IsNullOrEmpty" || memberName === "IsNullOrWhiteSpace")
      return { param: "string", ret: "bool" };
  }
  // 修正バッチ85 fin-verify（V5-CS-01 是正）：エンジンが直接呼出として
  // モデル化している静的メソッド（Math.Abs／Convert.ToInt32／
  // char.IsDigit）にもメソッドグループ変換を届ける。Math.Abs と
  // Convert.ToInt32 は引数型の異なる複数オーバーロードがあるため
  // multi 形（実行段は値の型で直接呼出へ委譲する）で返す。
  if (t === "Math" && memberName === "Abs")
    return { multi: ["sbyte", "short", "int", "long", "float", "double", "decimal"].map((p) => ({ param: p, ret: p })) };
  // 修正バッチ87（引数消費者の接続）：Max／Min／Clamp も Abs と同じ
  // 数値オーバーロード集合を持つ（実 csc リフレクション）。三項
  // null の引数照合（CS1503）が署名表経由で届くよう追加する。
  if (t === "Math" && ["Max", "Min", "Clamp"].includes(memberName))
    return { multi: ["sbyte", "short", "int", "long", "float", "double", "decimal"].map((p) => ({ param: p, ret: p })) };
  // 修正バッチ95（R33-03 引数表面）：double 専用オーバーロードしか
  // 持たない Math 関数も署名表へ載せ、三項引数の自然型照合
  // （CS1503）を届ける（実 csc 8.0.428 実測：Math.Sqrt(true ? 1 :
  // 2.5m) は自然型 decimal → double の変換が無く CS1503）。
  if (
    t === "Math" &&
    ["Sqrt", "Sin", "Cos", "Tan", "Asin", "Acos", "Atan", "Sinh", "Cosh", "Tanh", "Exp", "Log", "Log2", "Log10", "Pow", "Atan2", "Cbrt", "IEEERemainder"].includes(memberName)
  )
    return { param: "double", ret: "double" };
  // 修正バッチ95 フィニッシャー（R33-03 残差）：Math.Round は double／
  // decimal の2オーバーロードを持ち、戻り型は引数型と一致する。三項
  // 引数の照合（CS1503／戻り型経由の CS0266）を届けるため multi 形で
  // 載せる（実 Roslyn csc 8.0.428 実測：Math.Round(true ? 1 : 2.5m) は
  // decimal オーバーロードだけが適用可能で、double 変数への代入は
  // CS0266）。
  if (t === "Math" && memberName === "Round")
    return { multi: [{ param: "double", ret: "double" }, { param: "decimal", ret: "decimal" }] };
  if (t === "Convert" && memberName === "ToInt32")
    return { multi: ["string", "double", "float", "decimal", "int", "long", "bool", "char"].map((p) => ({ param: p, ret: "int" })) };
  if ((t === "char" || t === "Char") && memberName === "IsDigit")
    return { param: "char", ret: "bool" };
  return null;
}
export function advancedArrayStoreMismatch(container, stored, valueNode, s, typeOfFn, callNameFn) {
  if (!Array.isArray(container)) return false;
  if (stored === null || stored === undefined) return false;
  let E = null;
  const tag = elemSysOfValue(container);
  if (tag) E = copyCanonicalAliasOfSys(tag);
  if (!E) {
    for (const e of container) {
      if (Array.isArray(e)) { E = copyRowTypeOfValue(e); if (E) break; }
    }
  }
  if (!E) {
    const inf = inferElemSysFromValues(container);
    if (inf) E = copyCanonicalAliasOfSys(inf);
  }
  if (!E) E = copyDeclaredElemOfValue(s, container);
  if (!E) return false;
  E = copyElemNorm(E) ?? E;
  let S = null;
  if (Array.isArray(stored)) S = copyRowTypeOfValue(stored);
  if (!S && valueNode) {
    const st = csStaticTypeOfNode({ typeOf: typeOfFn, callName: callNameFn }, valueNode, s);
    if (st) S = copyElemNorm(st) ?? String(st).replace(/^System\./, "");
  }
  if (!S && !Array.isArray(stored)) {
    if (typeof stored === "string") S = "string";
    else if (typeof stored === "boolean") S = "bool";
    else if (typeof stored === "number") S = Number.isInteger(stored) ? "int" : "double";
    else if (stored?.__adv) S = stored.__adv;
    else if (stored?.__class) S = stored.__class;
  }
  if (!S) return false;
  S = copyElemNorm(S) ?? S;
  return storeElemIncompat84(S, E);
}
// 修正バッチ75（XPARSE-B-R32-02）：静的 Array 検索（IndexOf／
// LastIndexOf／BinarySearch）の対象配列のランクを決める。実ランタイム
// はランク1でない配列への検索を RankException で拒否する（実 Roslyn
// csc 8.0.428 の2経路実測：型付き変数直接形・System.Array 型変数形・
// 範囲形・ランク3 の全形で RankException。在・不在によらない）。
// ランクの決定順は Array.Copy の既存規則（バッチ70／71）と同旨：
// (1) 静的型の配列接尾辞（最初の [] のカンマ数＋1。ジャグ [][] は
// ランク1）。(2) 静的型が System.Array 等で決まらない場合は、値が
// 矩形生成時に付けた __rectRank タグ。どちらでも決まらなければ
// null（検査しない）。値の形状からの推測はしない（ジャグ配列を
// Array 変数で保持した形は実物ではランク1で検索が正常に働くため、
// 入れ子の均一さで矩形と誤認してはならない）。
function staticSearchRankOf(H, node, s, arrValue) {
  let suffix = null;
  try {
    const shape = H.csArrayShape ? H.csArrayShape(node, s, null) : null;
    if (shape?.suffix) suffix = shape.suffix;
  } catch { /* 静的型が引けない場合はタグ経路へ */ }
  if (!suffix) {
    const t = csStaticTypeOfNode(H, node, s);
    if (t) {
      const mm = /((?:\[[^\]]*\])+)\s*$/.exec(String(t));
      if (mm) suffix = mm[1];
    }
  }
  if (suffix) {
    const first = /\[[^\]]*\]/.exec(suffix);
    if (first) return (first[0].match(/,/g) || []).length + 1;
  }
  if (Array.isArray(arrValue) && typeof arrValue.__rectRank === "number")
    return arrValue.__rectRank;
  return null;
}
// 修正バッチ76（XPARSE-B-F1-04）：多次元配列への Array.Clear は、
// 実ランタイムでは平坦化した行優先の範囲に対して実行される（実
// Roslyn csc 8.0.428 の2経路実測：int[2,2] への Clear(a, 1, 2) は
// [0,1] と [1,0] を既定値にする）。入れ子表現の葉（非配列要素）を
// 行優先に数えた総数を返し、[index, index+length) の葉だけを dv に
// 置き換える。
function rectLeafCount(arr) {
  let n = 0;
  const walk = (x) => { if (Array.isArray(x)) { for (const y of x) walk(y); } else n++; };
  walk(arr);
  return n;
}
// 矩形配列の要素型エイリアス。elemAliasOf は System.Array 型変数
// 経由では形状が引けず、値推定も行（配列）を見て null を返すため、
// 葉まで降りて最初の非 null 要素から推定する（全葉 null の参照型
// 配列は既定値 null が正しいため null のままでよい）。
function rectLeafElemAlias(H, node, s, arr) {
  const a = elemAliasOf(H, node, s, arr);
  if (a) return a;
  let leaf;
  const find = (x) => {
    if (leaf !== undefined) return;
    if (Array.isArray(x)) { for (const y of x) { find(y); if (leaf !== undefined) return; } }
    else if (x !== null && x !== undefined) leaf = x;
  };
  find(arr);
  if (typeof leaf === "string") return "string";
  if (typeof leaf === "boolean") return "bool";
  if (typeof leaf === "number") return Number.isInteger(leaf) ? "int" : "double";
  if (leaf?.__adv === "DateTime") return "DateTime";
  if (leaf?.__adv === "TimeSpan") return "TimeSpan";
  return null;
}
function clearRectFlat(arr, index, length, dv) {
  let pos = 0;
  const walk = (x) => {
    for (let i = 0; i < x.length; i++) {
      if (Array.isArray(x[i])) walk(x[i]);
      else { if (pos >= index && pos < index + length) x[i] = dv; pos++; }
    }
  };
  walk(arr);
}
// 修正バッチ77（F2-XPARSE-B-01）：ジャグ配列（ランク1・要素が配列）
// の要素既定値は、葉の要素型によらず null（行参照そのものが要素）。
// elemAliasOf は csArrayShape の elem＝最内要素型（int[][] なら
// "int"）を返すため、型付き直接の値型要素ジャグでは Clear が行を
// 0 で置き換えていた（string[][] は葉の既定値も null で偶然一致、
// Array 変数経由は値推定が null を返し一致していた）。静的型の
// 接尾辞が [] の繰り返し（2組以上）か、値の要素が配列なら要素型は
// 配列型であり既定値は null。
function clearElemDefault(H, node, s, arr, elemAlias) {
  try {
    const shape = H.csArrayShape ? H.csArrayShape(node, s, null) : null;
    if (shape?.suffix && /^(?:\[\])+$/.test(shape.suffix) && shape.suffix.length > 2)
      return null;
  } catch { /* 静的型が引けない場合は値の形状で判定する */ }
  if (Array.isArray(arr) && arr.some((x) => Array.isArray(x))) return null;
  return defaultOf(elemAlias);
}
// 修正バッチ77（F2-XPARSE-B-02）：多次元配列の葉を行優先に平坦化
// する（Array.Copy の同ランク多次元同士は平坦化コピーになる）。
function flattenLeaves(arr, out = []) {
  for (const x of arr) {
    if (Array.isArray(x)) flattenLeaves(x, out);
    else out.push(x);
  }
  return out;
}
function setRectFlat(arr, index, values) {
  let pos = 0;
  const walk = (x) => {
    for (let i = 0; i < x.length; i++) {
      if (Array.isArray(x[i])) walk(x[i]);
      else { if (pos >= index && pos < index + values.length) x[i] = values[pos - index]; pos++; }
    }
  };
  walk(arr);
}
function staticArray(method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  const predMethods = ["Exists", "Find", "FindAll", "FindIndex", "FindLast", "FindLastIndex", "ForEach", "TrueForAll", "ConvertAll"];
  // === 拡張フェーズ3 ブロックY2（C#）：Array の述語・変換子の実行 ===
  if (predMethods.includes(method)) {
    const arr = values[0];
    if (!Array.isArray(arr)) fail(`Array.${method} の第1引数は配列です`, "CompileError");
    // 修正バッチ78（F3-XPARSE-B-04）：述語・変換系は Array.X<T>
    // (T[]) のジェネリックメソッドであり、多次元配列では型推論
    // が成立せず実 csc は CS0411 でコンパイル停止する（実 Roslyn
    // csc 8.0.428 実測：Find／Exists／ConvertAll／ForEach の矩形
    // 形で確認）。従来は無検査で入れ子を行列として走査し誤値を
    // 返していた。ランクは静的接尾辞→__rectRank タグで判定し、
    // ジャグ（ランク1、T=要素配列型として正当）は対象外。
    if (staticSearchRankOf(H, args[0], s, arr) > 1)
      fail(`Array.${method} の型引数を推論できません（CS0411：対象が多次元配列です）`, "CompileError");
    if (isUnk(H, arr)) return { value: H.unknown("未確定の配列") };
    const elemAlias = elemAliasOf(H, args[0], s, arr);
    const predAt = (lam, i) => callPredicate(env, lam, arr[i], i, elemAlias);
    switch (method) {
      case "Exists": {
        const lam = lambdaArg(env, values[1], "Array.Exists の述語");
        if (!lam) return null;
        for (let i = 0; i < arr.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: true };
        }
        return { value: false };
      }
      case "Find": {
        const lam = lambdaArg(env, values[1], "Array.Find の述語");
        if (!lam) return null;
        for (let i = 0; i < arr.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: arr[i] };
        }
        return { value: defaultOf(elemAlias) };
      }
      case "FindAll": {
        const lam = lambdaArg(env, values[1], "Array.FindAll の述語");
        if (!lam) return null;
        const out = [];
        for (let i = 0; i < arr.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) out.push(arr[i]);
        }
        return { value: withElemSys(out, elemSysOfValue(arr) ?? inferElemSysFromValues(out)) };
      }
      case "FindIndex": {
        let start = 0, count = arr.length, lam = null;
        if (values.length === 2) lam = lambdaArg(env, values[1], "Array.FindIndex の述語");
        else if (values.length === 3) { start = values[1]; lam = lambdaArg(env, values[2], "Array.FindIndex の述語"); count = arr.length - start; }
        else if (values.length === 4) { start = values[1]; count = values[2]; lam = lambdaArg(env, values[3], "Array.FindIndex の述語"); }
        else return null;
        if (!lam) return null;
        if (start < 0 || start > arr.length || count < 0 || start + count > arr.length)
          fail("Array.FindIndex の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i < start + count; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: i };
        }
        return { value: -1 };
      }
      case "FindLast": {
        const lam = lambdaArg(env, values[1], "Array.FindLast の述語");
        if (!lam) return null;
        for (let i = arr.length - 1; i >= 0; i--) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: arr[i] };
        }
        return { value: defaultOf(elemAlias) };
      }
      case "FindLastIndex": {
        let start = arr.length - 1, count = arr.length, lam = null;
        if (values.length === 2) lam = lambdaArg(env, values[1], "Array.FindLastIndex の述語");
        else if (values.length === 3) { start = values[1]; lam = lambdaArg(env, values[2], "Array.FindLastIndex の述語"); count = start + 1; }
        else if (values.length === 4) { start = values[1]; count = values[2]; lam = lambdaArg(env, values[3], "Array.FindLastIndex の述語"); }
        else return null;
        if (!lam) return null;
        if (arr.length === 0) {
          if (values.length === 2) return { value: -1 };
          if (start !== -1) fail("Array.FindLastIndex の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          return { value: -1 };
        }
        if (start < 0 || start >= arr.length || count < 0 || start - count + 1 < 0)
          fail("Array.FindLastIndex の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i > start - count; i--) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: i };
        }
        return { value: -1 };
      }
      case "ForEach": {
        const lam = lambdaArg(env, values[1], "Array.ForEach のアクション");
        if (!lam) return null;
        // UC-XPARSE-R13-1 裁定・是正（修正バッチ56）：実 csc 8.0 で
        // Array.ForEach(arr, (x, y) => ...) は CS1593（デリゲート
        // Action<T> が取る引数の数とラムダの仮引数の数が一致しない）
        // のコンパイルエラーになることを実測した。従来は2引数ラムダ
        // を無言受理し第2仮引数を未初期化のまま実行していたため、
        // 仮引数が1個でないラムダは名指しで止める。
        if (lam.params.length !== 1)
          fail(`Array.ForEach のアクションは引数が1個のラムダ式が必要です（${lam.params.length}個指定されました）`, "CompileError");
        const items = [...arr];
        for (let i = 0; i < items.length; i++)
          invokeLambda(env, lam, [items[i]], [elemAlias], true);
        return { value: null };
      }
      case "TrueForAll": {
        const lam = lambdaArg(env, values[1], "Array.TrueForAll の述語");
        if (!lam) return null;
        for (let i = 0; i < arr.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r !== true) return { value: false };
        }
        return { value: true };
      }
      case "ConvertAll": {
        const lam = lambdaArg(env, values[1], "Array.ConvertAll の変換子");
        if (!lam) return null;
        const out = arr.map((x) => invokeLambda(env, lam, [x], [elemAlias], true));
        return { value: withElemSys(out, inferElemSysFromValues(out)) };
      }
    }
  }
  // === 拡張フェーズ3 ブロックY2（C#）：Array の述語・変換子（ここまで） ===
  switch (method) {
    // === 拡張フェーズ3 ブロックY2（C#）：Array.CreateInstance ===
    // typeof で得た基本型について、要素の既定値で埋めた1次元配列を
    // 作る（実測：長さ負は ArgumentOutOfRangeException、要素は
    // 既定値、ToString は "System.Int32[]" の形）。
    case "CreateInstance": {
      if (values.length !== 2) {
        if (values.length > 2) unsupported("Array.CreateInstance（多次元）");
        return null;
      }
      const t = values[0];
      if (t?.__adv !== "Type") {
        unsupported("Array.CreateInstance（型オブジェクト以外の引数）");
        return null;
      }
      if (t.__suffix) {
        unsupported("Array.CreateInstance（配列型の要素）");
        return null;
      }
      const len = values[1];
      if (typeof len !== "number" || !Number.isInteger(len))
        fail("Array.CreateInstance の長さは整数です", "CompileError");
      if (len < 0) fail("Array.CreateInstance の長さが負です", "ArgumentOutOfRangeException");
      if (len > 10000) fail("Array.CreateInstance の要素数がモデルの上限（10000）を超えています", "limit");
      const elemAlias = sysToAlias(t.__sys);
      const out = Array.from({ length: len }, () => defaultOf(elemAlias));
      return { value: withElemSys(out, t.__sys) };
    }
    case "Sort": {
      if (values.length === 1 || values.length === 3) {
        const arr = values[0];
        if (!Array.isArray(arr)) fail("Array.Sort の引数は配列です", "CompileError");
        if (isUnk(H, arr)) fail("未確定の配列の Sort は未対応です", "未対応");
        if (arr.some((x) => Array.isArray(x))) unsupported("Array.Sort（多次元配列）");
        const index = values.length === 3 ? values[1] : 0;
        const length = values.length === 3 ? values[2] : arr.length;
        // XSEM-R15-05（修正バッチ58）：未確定の範囲引数・要素を
        // 「要素を比較できません」の虚偽原因で止めない。具体的な
        // 範囲違反（負数・配列長超過）は値に依存しないため先に
        // 検証し、それ以外は並べ替え後の状態を未確定にする
        // （List.Sort の伝播と統一。実 .NET 8.0.428 では範囲外の
        // 開始位置は長さ0でも ArgumentException）。
        if (values.length === 3 && (isUnk(H, index) || isUnk(H, length))) {
          const idxC = !isUnk(H, index) && typeof index === "number" ? index : null;
          const lenC = !isUnk(H, length) && typeof length === "number" ? length : null;
          if (idxC !== null && idxC < 0) fail("Array.Sort の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (lenC !== null && lenC < 0) fail("Array.Sort の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (idxC !== null && idxC > arr.length) fail("Array.Sort の範囲が配列の範囲外です", "ArgumentException");
          if (lenC !== null && lenC > arr.length) fail("Array.Sort の範囲が配列の範囲外です", "ArgumentException");
          if (idxC !== null && lenC !== null && idxC + lenC > arr.length) fail("Array.Sort の範囲が配列の範囲外です", "ArgumentException");
          markCollUnknown(H, arr, isUnk(H, index) ? index : length);
          return { value: null };
        }
        checkRange(arr, index, length, fail, "Array.Sort", "ArgumentException");
        const seg = arr.slice(index, index + length);
        // 要素が2つ以上で未確定要素を含む区間は順序が確定しない。
        // 要素1つ以下では比較が不要なため従来どおり確定する。
        if (seg.length >= 2 && seg.some((x) => isUnk(H, x))) {
          markCollUnknown(H, arr, seg.find((x) => isUnk(H, x)));
          return { value: null };
        }
        seg.sort((a, b) => { const c = compareValues(a, b); if (c === null) fail("要素を比較できません", "InvalidOperationException"); return c; });
        for (let i = 0; i < length; i++) arr[index + i] = seg[i];
        return { value: null };
      }
      unsupported("Array.Sort のこのオーバーロード（キー／項目の組、比較子）");
      return null;
    }
    case "Reverse": {
      if (values.length === 1 || values.length === 3) {
        const arr = values[0];
        if (!Array.isArray(arr)) fail("Array.Reverse の引数は配列です", "CompileError");
        // 修正バッチ76（XPARSE-B-F1-03）：多次元配列への Reverse は
        // 実ランタイムが RankException で拒否する（実 Roslyn csc
        // 8.0.428 の2経路実測）。従来はランク検査が無く、外側の列
        // だけを対象に無言で受理していた（1×3 矩形では要素が不変の
        // no-op 受理）。検索系（バッチ75）と同旨に、範囲検査・未確定
        // 伝播より先にランクで止める。
        if (staticSearchRankOf(H, args[0], s, arr) > 1)
          fail("Array.Reverse の対象が多次元配列です（RankException：Only single dimensional arrays are supported for the requested action.）", "RankException");
        const index = values.length === 3 ? values[1] : 0;
        const length = values.length === 3 ? values[2] : arr.length;
        // CFAM-CS-R15-03（修正バッチ58）：未確定の開始位置・長さを
        // 範囲外へ化かして虚偽停止しない。具体的な範囲違反は先に
        // 検証し、それ以外は反転後の状態を未確定にする。
        if (values.length === 3 && (isUnk(H, index) || isUnk(H, length))) {
          const idxC = !isUnk(H, index) && typeof index === "number" ? index : null;
          const lenC = !isUnk(H, length) && typeof length === "number" ? length : null;
          if (idxC !== null && idxC < 0) fail("Array.Reverse の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (lenC !== null && lenC < 0) fail("Array.Reverse の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (idxC !== null && idxC > arr.length) fail("Array.Reverse の範囲が配列の範囲外です", "ArgumentException");
          if (lenC !== null && lenC > arr.length) fail("Array.Reverse の範囲が配列の範囲外です", "ArgumentException");
          if (idxC !== null && lenC !== null && idxC + lenC > arr.length) fail("Array.Reverse の範囲が配列の範囲外です", "ArgumentException");
          markCollUnknown(H, arr, isUnk(H, index) ? index : length);
          return { value: null };
        }
        checkRange(arr, index, length, fail, "Array.Reverse", "ArgumentException");
        const seg = arr.slice(index, index + length).reverse();
        for (let i = 0; i < length; i++) arr[index + i] = seg[i];
        return { value: null };
      }
      // 修正バッチ77（G05-F2-02）：Array.Reverse の実在形は1／3個
      // のみで、0個形等が汎用停止に落ちていた。実 Roslyn csc
      // 8.0.428 の2経路実測で CS1501。
      fail(`'Reverse' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return null;
    }
    case "IndexOf": case "LastIndexOf": {
      // 修正バッチ77（G05-F2-02）：Array.IndexOf／LastIndexOf の
      // 実在形は2〜4個で、1個形等が汎用停止に落ちていた。実
      // Roslyn csc 8.0.428 の2経路実測で CS1501。
      if (values.length < 2 || values.length > 4)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const [arr, target] = values;
      if (!Array.isArray(arr)) fail(`Array.${method} の第1引数は配列です`, "CompileError");
      // 修正バッチ75（XPARSE-B-R32-02）：多次元配列への検索は実
      // ランタイムが RankException で拒否する。従来はランク検査が
      // 無く、多次元配列を平坦な列（あるいは空列）として扱って
      // 無言で -1 を返していた（値の在・不在と区別できない誤値）。
      // ランク検査は範囲検査・未確定伝播より先に立つ（実測：範囲
      // 形でも RankException が先行する）。
      if (staticSearchRankOf(H, args[0], s, arr) > 1)
        fail(`Array.${method} の対象が多次元配列です（RankException：Only single dimensional arrays are supported for the requested action.）`, "RankException");
      // XSEM-R14-02（修正バッチ57）：未確定の検索値・要素・開始位置は
      // -1 へ具体化せず伝播させる。具体的な開始位置・個数の範囲
      // 違反は先に行う。
      {
        const stC = values.length >= 3 && !isUnk(H, values[2]) && typeof values[2] === "number" ? values[2] : null;
        const ctC = values.length >= 4 && !isUnk(H, values[3]) && typeof values[3] === "number" ? values[3] : null;
        if (stC !== null && stC < 0) fail(`Array.${method} の範囲が配列の範囲外です`, "ArgumentOutOfRangeException");
        if (ctC !== null && ctC < 0) fail(`Array.${method} の範囲が配列の範囲外です`, "ArgumentOutOfRangeException");
        // CFAM-CS-R15-03（修正バッチ58）：開始位置の上限も値に依存
        // しない検証であり、検索値・要素が未確定でも先に行う
        // （実 .NET 8.0.428：IndexOf の開始位置が配列長を超えると
        // ArgumentOutOfRangeException。従来は負数側だけだった）。
        // CFAM-CS-R16-04（修正バッチ59）：個数が配列長を超える形は
        // 開始位置の値によらず常に範囲外（IndexOf は start≥0、
        // LastIndexOf は start≤長さ-1 のため）。開始位置が未確定で
        // も具体的な個数の超過は先に止める。
        if (ctC !== null && ctC > arr.length) fail(`Array.${method} の範囲が配列の範囲外です`, "ArgumentOutOfRangeException");
        if (method === "IndexOf") {
          if (stC !== null && stC > arr.length) fail("Array.IndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (stC !== null && ctC !== null && stC + ctC > arr.length) fail("Array.IndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        } else {
          if (stC !== null && arr.length > 0 && stC >= arr.length) fail("Array.LastIndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
          if (stC !== null && ctC !== null && stC - ctC + 1 < 0) fail("Array.LastIndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        }
        if (isUnk(H, target) || hasUnkElem(H, arr) || arr.__unkColl ||
            (values.length >= 3 && isUnk(H, values[2])) || (values.length >= 4 && isUnk(H, values[3])))
          return { value: H.unknown("未確定の要素を含む検索") };
      }
      // 修正バッチ71（XPARSE-R28-06）：静的 Array.IndexOf／
      // LastIndexOf の過負荷解決を実物どおりにする。ジェネリック
      // 過負荷が選ばれるのは引数が要素型へ標準の暗黙変換で変換
      // できる場合だけで、定数式変換でのみ変換できる組合せ
      // （byte／short／uint 要素への int 定数、ulong 要素への
      // long 定数等）では非ジェネリック過負荷が選ばれ、ボックス
      // 化された別型の値は要素と一致しない（実ランタイム -1）。
      // 従来は定数式変換まで効かせて 0 を返していた。
      const elemA = elemAliasOf(H, args[0], s, arr);
      // 修正バッチ76（XPARSE-B-F1-02）：ジャグ配列では elemAliasOf
      // （csArrayShape の elem）が最内要素型（int[][] なら "int"）を
      // 返すため、検索の要素型（"int[]"）とずれ、ジェネリック過負荷
      // が選ばれず非ジェネリックのセンチネル照合になって型付き直接
      // 検索が無言で -1 を返していた（実 Roslyn csc 8.0.428 の2経路
      // 実測：IndexOf(j, j[1]) は 1。Array 変数経由はボックス経路で
      // 同一性が届いていた）。接尾辞がジャグ形（カンマ無しの []
      // 群が2つ以上）の場合は、先頭の [] を1つ落とした型を行の型
      // として照合する。矩形は上のランク検査で既に止まっている。
      let searchElemA = elemA;
      {
        const shapeJ = H.csArrayShape ? H.csArrayShape(args[0], s, null) : null;
        const groupsJ = shapeJ?.suffix ? shapeJ.suffix.match(/\[[^\]]*\]/g) : null;
        if (groupsJ && groupsJ.length >= 2 && !groupsJ[0].includes(","))
          searchElemA = shapeJ.elem + groupsJ.slice(1).join("");
      }
      const argT = args?.[1] ? csStaticTypeOfNode(H, args[1], s) : null;
      // 修正バッチ73（XPARSE-B-R30-06）：過負荷選択と等値規則は第1
      // 引数の静的型で決まる。要素型が object の場合（ジェネリック
      // object 版）と静的型が System.Array の場合（非ジェネリック
      // 版）は、一致はボックス化された実行時型込みの等値
      // （Object.Equals）で決まり、数値の値だけの一致は一致では
      // ない（実ランタイム：object[]{ 5 } への 5L の検索は -1）。
      // 従来は要素型 object でも暗黙変換（ボックス化）を根拠に
      // ジェネリック扱いし、検索値を数値変換して一致させていた。
      const arrStaticT = csStaticTypeOfNode(H, args[0], s);
      const boxedSearch = searchElemA === "object" || arrStaticT === "Array";
      let eqAt;
      if (boxedSearch) {
        const tgtT = boxedRuntimeTypeOf(target, argT);
        const ets = Array.isArray(arr.__elemTypes) ? arr.__elemTypes : null;
        eqAt = (i) => {
          const ev = arr[i];
          if (ev === null || ev === undefined || target === null || target === undefined)
            return (ev ?? null) === (target ?? null);
          // 修正バッチ74（XPARSE-B-R31-01・回帰是正）：型付き配列の
          // 要素の実行時型は配列の要素型そのもの（格納時に要素型へ
          // 変換される）。__elemTypes はリテラル要素の変換前の静的型
          // 列（byte[]{ 5 } なら int）であり、型付き配列では要素型
          // より優先すると byte 要素が int と誤判定され、同型の
          // (byte)5 を外し異型の 5 を一致させる回帰になった（実
          // Roslyn csc 8.0.428 実測：Array 変数の byte[]{5} への
          // IndexOf(a, 5) は -1、IndexOf(a, (byte)5) は 0）。
          // __elemTypes が正しいのは要素型が object の場合だけ
          // （各要素が自身の型でボックス化される）ため、具体的な
          // 要素型がある場合はそちらを正とする。
          const et = boxedRuntimeTypeOf(
            ev,
            elemA && elemA !== "object"
              ? (csNormTypeName(elemA) ?? elemA)
              : (ets?.[i] ?? null),
          );
          if (et && tgtT && et !== tgtT) return false;
          return valueEquals(ev, target);
        };
      } else {
        const genericSearch = !searchElemA || !argT || csImplicitConvertible(argT, searchElemA);
        // 修正バッチ69（XPARSE-R26-03）：検索値にも要素型への変換を適用。
        const tgt = genericSearch
          ? csSearchArgValue(H, s, args?.[1], target, searchElemA)
          : { __nonGenericBoxed: true };
        eqAt = (i) => valueEquals(arr[i], tgt);
      }
      if (method === "IndexOf") {
        const start = values.length >= 3 ? values[2] : 0;
        const count = values.length >= 4 ? values[3] : arr.length - start;
        if (start < 0 || start > arr.length || count < 0 || start + count > arr.length)
          fail("Array.IndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i < start + count; i++) if (eqAt(i)) return { value: i };
        return { value: -1 };
      }
      const start = values.length >= 3 ? values[2] : arr.length - 1;
      const count = values.length >= 4 ? values[3] : start + 1;
      if (arr.length === 0) { if (values.length >= 3 && (start < -1 || count < 0)) fail("Array.LastIndexOf の範囲が正しくありません", "ArgumentOutOfRangeException"); return { value: -1 }; }
      if (start < 0 || start >= arr.length || count < 0 || start - count + 1 < 0)
        fail("Array.LastIndexOf の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
      for (let i = start; i > start - count; i--) if (eqAt(i)) return { value: i };
      return { value: -1 };
    }
    case "BinarySearch": {
      if (values.length !== 2 && values.length !== 4) return null;
      const arr = values[0];
      if (!Array.isArray(arr)) fail("Array.BinarySearch の第1引数は配列です", "CompileError");
      // 修正バッチ75（XPARSE-B-R32-02）：BinarySearch も多次元配列は
      // RankException（実 Roslyn csc 8.0.428 の2経路実測。通常形・
      // 範囲形とも）。従来は要素比較の段階へ進み
      // InvalidOperationException になっていた（例外種別のずれ）。
      if (staticSearchRankOf(H, args[0], s, arr) > 1)
        fail("Array.BinarySearch の対象が多次元配列です（RankException：Only single dimensional arrays are supported for the requested action.）", "RankException");
      // 修正バッチ57：未確定の検索値・要素は伝播させる。
      if (values.some((v) => isUnk(H, v)) || hasUnkElem(H, arr) || arr.__unkColl)
        return { value: H.unknown("未確定の要素を含む二分探索") };
      const target = values[1];
      const index = values.length === 4 ? values[1] : 0;
      const length = values.length === 4 ? values[2] : arr.length;
      // 修正バッチ71（XPARSE-R28-06）：BinarySearch も IndexOf と
      // 同じ過負荷解決に従う。定数式変換でのみ変換できる引数では
      // 非ジェネリック過負荷が選ばれ、要素との比較が型不一致で
      // InvalidOperationException になる（実ランタイム実測）。
      // 空配列では比較が起きないため例外にならない。
      const elemB = elemAliasOf(H, args[0], s, arr);
      const argNodeB = values.length === 4 ? args?.[3] : args?.[1];
      const argTB = argNodeB ? csStaticTypeOfNode(H, argNodeB, s) : null;
      // 修正バッチ73（XPARSE-B-R30-06／R30-07）：第1引数の静的型が
      // System.Array の場合と要素型が object の場合は、コンパイラは
      // 非ジェネリック／object 版を選ぶため引数の暗黙変換は効かず、
      // 比較はボックス化された実行時型の完全一致が要る（型が違えば
      // Comparer が InvalidOperationException。実ランタイム：
      // Array 変数の int[] への 'a'／5L、long[] への 5、object[]
      // への 5L／5.0 は全て同例外）。従来は要素型タグから復元した
      // 要素型でジェネリック版の変換規則を適用し、変換できる組合せ
      // （char→int 等）で -2 等の誤値を返していた。
      const arrStaticTB = csStaticTypeOfNode(H, args[0], s);
      const boxedBs = arrStaticTB === "Array" || elemB === "object";
      let tgt;
      if (elemB && argTB && boxedBs) {
        if (arr.length > 0) {
          const argValB = values.length === 4 ? values[3] : target;
          const argExactB = boxedRuntimeTypeOf(argValB, argTB);
          if (argExactB) {
            let mismatchB;
            if (elemB !== "object") mismatchB = copyElemNorm(elemB) !== argExactB;
            else {
              const etsB = Array.isArray(arr.__elemTypes) ? arr.__elemTypes : null;
              mismatchB = arr.some((el, i) => el !== null && el !== undefined && boxedRuntimeTypeOf(el, etsB?.[i] ?? null) !== argExactB);
            }
            if (mismatchB) fail("要素を比較できません", "InvalidOperationException");
          }
        }
        tgt = values.length === 4 ? values[3] : target;
      } else {
        if (elemB && argTB && !csImplicitConvertible(argTB, elemB)) {
          if (arr.length === 0) return { value: -1 };
          fail("要素を比較できません", "InvalidOperationException");
        }
        // 修正バッチ69（XPARSE-R26-03）：検索値にも要素型への変換を適用。
        tgt = csSearchArgValue(H, s, argNodeB, values.length === 4 ? values[3] : target, elemB);
      }
      if (values.length === 4) checkRange(arr, index, length, fail, "Array.BinarySearch", "ArgumentException");
      let lo = index, hi = index + length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const c = compareValues(arr[mid], tgt);
        if (c === null) fail("要素を比較できません", "InvalidOperationException");
        if (c === 0) return { value: mid };
        if (c < 0) lo = mid + 1; else hi = mid - 1;
      }
      return { value: ~lo };
    }
    case "Clear": {
      // CS-R10-22：Array.Clear(Array) の1引数形（全体を既定値で
      // 埋める。.NET Core 3.0 以降のオーバーロード）。
      if (values.length === 1) {
        const arr = values[0];
        if (arr === null) fail("Array.Clear の配列が null です", "ArgumentNullException");
        if (!Array.isArray(arr)) fail("Array.Clear の第1引数は配列です", "CompileError");
        // 修正バッチ57：未確定状態の配列の Clear は確定状態へ戻す。
        delete arr.__unkColl;
        const elem1 = rectLeafElemAlias(H, args[0], s, arr);
        // 修正バッチ77（F2-XPARSE-B-01）：ジャグでは行の既定値は
        // 葉の型によらず null。
        const dv1 = staticSearchRankOf(H, args[0], s, arr) > 1
          ? defaultOf(elem1)
          : clearElemDefault(H, args[0], s, arr, elem1);
        // 修正バッチ76（XPARSE-B-F1-04）：多次元配列は行そのもので
        // なく全ての葉を平坦化して消す（従来は外側の行を既定値で
        // 置き換え、後続の添字参照が範囲外に化けていた）。
        if (staticSearchRankOf(H, args[0], s, arr) > 1) {
          clearRectFlat(arr, 0, rectLeafCount(arr), dv1);
          return { value: null };
        }
        for (let i = 0; i < arr.length; i++) arr[i] = dv1;
        return { value: null };
      }
      if (values.length !== 3) return null;
      const [arr, index, length] = values;
      if (!Array.isArray(arr)) fail("Array.Clear の第1引数は配列です", "CompileError");
      // 修正バッチ76（XPARSE-B-F1-04）：多次元配列への Clear は
      // 平坦化範囲で実行される（実 Roslyn csc 8.0.428 の2経路実測）。
      // 従来は外側の長さ（第0次元）で範囲判定していたため、正当な
      // 平坦化範囲が虚偽の IndexOutOfRangeException になっていた。
      // 範囲判定は平坦化した総要素数に対して行い、例外種別は実物
      // どおり IndexOutOfRangeException。具体的な範囲違反は未確定
      // の兄弟引数より先に止める（従来の1次元経路と同旨）。
      if (staticSearchRankOf(H, args[0], s, arr) > 1) {
        const total = rectLeafCount(arr);
        const idxC = !isUnk(H, index) && typeof index === "number" ? index : null;
        const lenC = !isUnk(H, length) && typeof length === "number" ? length : null;
        if (idxC !== null && idxC < 0) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (idxC !== null && idxC > total) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (lenC !== null && lenC < 0) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (idxC !== null && lenC !== null && idxC + lenC > total) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (isUnk(H, index) || isUnk(H, length)) { markCollUnknown(H, arr, index); return { value: null }; }
        const elemR = rectLeafElemAlias(H, args[0], s, arr);
        clearRectFlat(arr, index, length, defaultOf(elemR));
        return { value: null };
      }
      // CFAM-CS-R15-03（修正バッチ58）：兄弟引数が未確定でも、具体
      // 的に与えられた開始位置・長さの違反は先に止める（実 .NET
      // 8.0.428：開始位置が配列長を超える Clear は長さによらず
      // IndexOutOfRangeException、負の長さも同）。
      {
        const idxC = !isUnk(H, index) && typeof index === "number" ? index : null;
        const lenC = !isUnk(H, length) && typeof length === "number" ? length : null;
        // CFAM-CS-R16-04（修正バッチ59）：負の開始位置は長さの値に
        // よらず常に範囲外であり、兄弟引数が未確定でも先に止める。
        if (idxC !== null && idxC < 0) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (idxC !== null && idxC > arr.length) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (lenC !== null && lenC < 0) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
        if (idxC !== null && lenC !== null && idxC + lenC > arr.length) fail("Array.Clear の範囲が配列の範囲外です", "IndexOutOfRangeException");
      }
      // 修正バッチ57：未確定の範囲の Clear は配列の状態を未確定にする。
      if (isUnk(H, index) || isUnk(H, length)) { markCollUnknown(H, arr, index); return { value: null }; }
      checkRange(arr, index, length, fail, "Array.Clear", "IndexOutOfRangeException");
      const elem = elemAliasOf(H, args[0], s, arr);
      // 修正バッチ77（F2-XPARSE-B-01）：ジャグでは行の既定値は null。
      const dv = clearElemDefault(H, args[0], s, arr, elem);
      for (let i = index; i < index + length; i++) arr[i] = dv;
      return { value: null };
    }
    case "Copy": {
      let src, srcIdx, dst, dstIdx, len;
      if (values.length === 3) { [src, dst, len] = values; srcIdx = 0; dstIdx = 0; }
      else if (values.length === 5) { [src, srcIdx, dst, dstIdx, len] = values; }
      // 修正バッチ77（G05-F2-02）：Array.Copy の実在形は3／5個の
      // みで、それ以外の個数（2個形を含む）が汎用停止に落ちて
      // いた。実 Roslyn csc 8.0.428 の2経路実測で全て CS1501。
      else fail(`'Copy' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // 修正バッチ67（XPARSE-R24-08）：null 引数はコンパイルエラー
      // ではなく実行時の ArgumentNullException（実 csc は受理し、
      // 実ランタイムが投げる）。従来は「引数は配列です」という
      // CompileError の虚偽帰属で止まっていた。
      if (src === null || dst === null)
        fail("Array.Copy の引数が null です", "ArgumentNullException");
      if (!Array.isArray(src) || !Array.isArray(dst)) fail("Array.Copy の引数は配列です", "CompileError");
      // 修正バッチ70（XPARSE-R27-03）：静的 Array.Copy でも、元と
      // 宛ての次元数（ランク）が異なれば実ランタイムどおり
      // RankException で止める。従来はこの検査が配列インスタンス
      // CopyTo 側（バッチ69で ArgumentException 化）にしか無く、
      // 多次元宛てへの静的 Copy が無言で正常終了していた（何も
      // コピーされない黙った誤分岐）。ランクは静的型の配列接尾辞
      // から決める（矩形 [ , ] はカンマ数＋1、ジャグ [ ][ ] は
      // .NET の Rank どおり 1）。同ランク同士（2次元→2次元等）は
      // 実ランタイムも受理するため対象外。
      let srcNodeC = args[0];
      let dstNodeC = values.length === 3 ? args[1] : args[2];
      {
        const rankOfNode = (nd) => {
          const shape = H.csArrayShape ? H.csArrayShape(nd, s, null) : null;
          let suffix = shape?.suffix || null;
          if (!suffix) {
            const t = csStaticTypeOfNode(H, nd, s);
            if (t) { const mm = /((?:\[[^\]]*\])+)\s*$/.exec(String(t)); if (mm) suffix = mm[1]; }
          }
          if (!suffix) return null;
          const first = /\[[^\]]*\]/.exec(suffix);
          if (!first) return null;
          const commas = (first[0].match(/,/g) || []).length;
          return commas + 1;
        };
        // 修正バッチ71（XPARSE-R28-05）：宣言型が System.Array の変数
        // では静的型に接尾辞が無くランクが決まらない。実ランタイム
        // のランクは値の形状（矩形の入れ子の深さ）で決まるため、
        // 静的に決まらない場合だけ値形状から復元する（全要素が
        // 同じ長さの配列である入れ子だけを矩形とみなす）。
        // 修正バッチ78（F3-XPARSE-B-01）：値形状からの復元を廃止。
        // 均一ジャグ（全行同長）と矩形は値の入れ子形状だけでは原理
        // 的に区別できず、バッチ71の推測は (a) 均一ジャグ→型付き
        // rect への Copy を len≤外側長の形で無言受理し（実物は
        // RankException）、(b) 正当なジャグ→ジャグ Copy を虚偽の
        // RankException で止める、両方向の誤りになっていた（実
        // Roslyn csc 8.0.428 実測）。矩形の値は生成時に __rectRank
        // タグを持つため、静的に決まらない場合のランクはタグでのみ
        // 判定し、タグの無い入れ子値はジャグ＝ランク1として扱う
        // （検索系の staticSearchRankOf と同じ規則に統一）。
        const rankOfValue = (v) => {
          if (!Array.isArray(v)) return null;
          if (typeof v.__rectRank === "number") return v.__rectRank;
          return 1;
        };
        const rSrc = rankOfNode(srcNodeC) ?? rankOfValue(src);
        const rDst = rankOfNode(dstNodeC) ?? rankOfValue(dst);
        if (rSrc !== null && rDst !== null && rSrc !== rDst)
          fail("Array.Copy の元配列とコピー先配列の次元数が一致しません（RankException：The specified arrays must have the same number of dimensions.）", "RankException");
      }
      // 修正バッチ77（F2-XPARSE-B-02）：同ランクの多次元同士の
      // Array.Copy は、実ランタイムでは行優先に平坦化したコピーに
      // なる（実 Roslyn csc 8.0.428 の2経路実測：int[2,2]→int[2,2]
      // の Copy(m, n, 4)、オフセット形、ランク3、string[,]、
      // Array 変数経由の全形で正常）。従来は外側の長さ（第0次元）
      // で範囲判定していたため全形が虚偽の ArgumentException に
      // なっていた。多次元判定は Clear の平坦化（バッチ76）と
      // 同じ staticSearchRankOf（静的接尾辞／__rectRank タグ）に
      // 統一し、値形状からの推測はしない（均一なジャグを矩形と
      // 誤認して行参照コピーを壊さないため）。
      const flatCopy =
        staticSearchRankOf(H, srcNodeC, s, src) > 1 &&
        staticSearchRankOf(H, dstNodeC, s, dst) > 1;
      const srcTotal = flatCopy ? rectLeafCount(src) : src.length;
      const dstTotal = flatCopy ? rectLeafCount(dst) : dst.length;
      // 修正バッチ57：未確定の位置・長さがある場合は、具体的に与え
      // られた負数を先に止め、それ以外はコピー先を未確定にする
      // （無言の無操作で具体化しない）。
      if ([srcIdx, dstIdx, len].some((v) => isUnk(H, v))) {
        if ([srcIdx, dstIdx, len].some((v) => typeof v === "number" && !isUnk(H, v) && v < 0))
          fail("Array.Copy の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
        // XSEM-R15-04（修正バッチ58）：具体的に与えられた位置と
        // 長さの組で確定する範囲違反も、未確定の兄弟引数に隠れて
        // 素通ししない（実 .NET 8.0.428：位置が配列長を超える
        // Copy は長さ0でも ArgumentException、位置＋長さの超過も
        // ArgumentException）。
        const srcC = typeof srcIdx === "number" && !isUnk(H, srcIdx) ? srcIdx : null;
        const dstC = typeof dstIdx === "number" && !isUnk(H, dstIdx) ? dstIdx : null;
        const lenC = typeof len === "number" && !isUnk(H, len) ? len : null;
        if (srcC !== null && srcC > srcTotal) fail("Array.Copy の範囲が配列の範囲外です", "ArgumentException");
        if (dstC !== null && dstC > dstTotal) fail("Array.Copy の範囲が配列の範囲外です", "ArgumentException");
        if (srcC !== null && lenC !== null && srcC + lenC > srcTotal) fail("Array.Copy の範囲が配列の範囲外です", "ArgumentException");
        if (dstC !== null && lenC !== null && dstC + lenC > dstTotal) fail("Array.Copy の範囲が配列の範囲外です", "ArgumentException");
        // 修正バッチ66（追加裁定）：要素型の不一致は位置・長さの
        // 値に依存しないため、未確定の兄弟引数があっても具体的に
        // 与えられた範囲検証の後に判定する（実ランタイムでは
        // 範囲系の例外が先に立つ）。
        checkArrayCopyTypes(H, args[0], values.length === 3 ? args[1] : args[2], s, src, dst, fail);
        markCollUnknown(H, dst, srcIdx);
        return { value: null };
      }
      // CS-R10-18：負のインデックス／長さは ArgumentOutOfRangeException、
      // 要素数を超えるコピーは ArgumentException（Learn Array.Copy 例外欄）。
      if (srcIdx < 0 || dstIdx < 0 || len < 0)
        fail("Array.Copy の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
      if (srcIdx + len > srcTotal || dstIdx + len > dstTotal)
        fail("Array.Copy の範囲が配列の範囲外です", "ArgumentException");
      // 修正バッチ66（追加裁定）：要素型が静的に判明し変換が無い
      // 組合せは、誤値を格納せず実ランタイムどおり
      // ArrayTypeMismatchException で止める（範囲系の例外が先）。
      checkArrayCopyTypes(H, args[0], values.length === 3 ? args[1] : args[2], s, src, dst, fail);
      // 修正バッチ77（F2-XPARSE-B-02）：多次元同士は葉を平坦化して
      // コピーする。要素型の正確な型列は葉単位では引けないため、
      // 平坦化経路では型列なし（値からの推定に委ねる）で検査する。
      if (flatCopy) {
        const flatSrc = flattenLeaves(src);
        const snapF = flatSrc.slice(srcIdx, srcIdx + len);
        const seF = copyStaticElemOf(H, args[0], s, src);
        const deF = copyStaticElemOf(H, values.length === 3 ? args[1] : args[2], s, dst);
        checkCopyElementsFit(seF, deF, snapF, fail, null);
        const converted = snapF.map((v) => arrayCopyConvertValue(v, seF, deF));
        setRectFlat(dst, dstIdx, converted);
        syncCollection(dst);
        return { value: null };
      }
      const snap = src.slice(srcIdx, srcIdx + len);
      // 修正バッチ67（XPARSE-R24-05／07）：元が object の場合は
      // 要素ごとの実行時検査を行い、受理ペアでは値変換・符号
      // 再解釈を適用してから格納する（従来は生値をそのまま
      // 格納し、誤値・黙った型違い格納になっていた）。
      const seC = copyStaticElemOf(H, args[0], s, src);
      const deC = copyStaticElemOf(H, values.length === 3 ? args[1] : args[2], s, dst);
      // 修正バッチ78（F3-XPARSE-B-01 の範囲内回帰是正）：元が
      // System.Array 型変数経由のジャグの場合、copyStaticElemOf は
      // 値タグから最内スカラー（int）を返すため要素型の配列性が
      // 失われ、行配列をスカラー宛てへ無言で書き込んでいた（実物
      // は ArrayTypeMismatchException、実 Roslyn csc 8.0.428
      // 実測）。コピー対象の実要素が配列で、宛て要素型が判明した
      // 非配列型（object 宛てと object 元の要素検査経路を除く）
      // なら型不一致として止める。
      {
        const seN = copyElemNorm(seC);
        const deN = copyElemNorm(deC);
        // 修正バッチ81（XB-F6-05）：宛て要素型が System.Array の
        // 形（Array[] 宛て）は、行（配列実体）の格納先として正当
        // なため本ガードの対象外（実 Roslyn csc 8.0.428 実測：
        // Array.Copy 形も正常完了）。
        if (deN && deN !== "object" && deN !== "Array" && !deN.endsWith("[]") &&
            seN !== "object" && seN !== "object[]" &&
            snap.some((v) => Array.isArray(v)))
          fail("Array.Copy の元配列とコピー先配列の要素型が一致しません（ArrayTypeMismatchException）", "ArrayTypeMismatchException");
      }
      checkCopyElementsFit(seC, deC, snap, fail, copySourceElemTypes(H, args[0], s, src, srcIdx, len));
      // 修正バッチ86（N2）：宛ての実要素型への検査（静的 object 宛ての素通り是正）。
      checkCopyDstActualFit(H, values.length === 3 ? args[1] : args[2], s, snap, dst, fail, copySourceElemTypes(H, args[0], s, src, srcIdx, len));
      // 修正バッチ81（XB-F6-03）：ジャグ行の符号再解釈変換を
      // 格納時に適用する（行型は静的要素型→行タグの順で決める）。
      const srcRowC = copyEffectiveSrcRowType(H, args[0], s, src, snap);
      const dstRowC = copyEffectiveDstRowType(H, values.length === 3 ? args[1] : args[2], s, dst);
      for (let i = 0; i < len; i++) dst[dstIdx + i] = copyConvertStored(snap[i], seC, deC, srcRowC, dstRowC);
      syncCollection(dst);
      return { value: null };
    }
    case "Resize": {
      // === 拡張フェーズ2 ブロックX7（C#）：Array.Resize の実行 ===
      // 規則は dotnet 8.0.428 実走：サイズが同じなら同じ配列のまま
      // （別名から見ても変わらない）、変わる場合は新しい配列へ
      // コピーされ、増えた分は要素型の既定値で埋まる。null の配列
      // からは新しい配列が作られる。負のサイズは
      // ArgumentOutOfRangeException。書き戻しは、配列変数への通常
      // 代入が write() の cast（型「int[]」等）で止まる土台の既存
      // 制限を避けるため、write() の cast 後段（変数・メモリ・参照
      // の同期）と同じ格納を変数ノードに対して直接行う。
      if (values.length !== 2) return null;
      const [oldArr, newSize] = values;
      // 修正バッチ79（XB-03）：第1引数の静的型が System.Array その
      // もの（配列型でない）場合、Resize<T> の型引数は推論できず
      // 実 csc は CS0411 でコンパイル停止する（実 Roslyn csc
      // 8.0.428 実測：1次元保持・ジャグ保持とも CS0411。矩形保持
      // 時は __rectRank タグによる下の多次元判定で従来から CS0411
      // になっていた）。従来はタグなし＝ランク1相当として受理し、
      // 値だけは正しくリサイズしていたため、静的型が Array の形を
      // 明示的に CS0411 へ是正する。
      {
        const stA = csStaticTypeOfNode(H, args[0], s);
        if (stA && ["Array", "System.Array"].includes(String(stA).trim()))
          fail("Array.Resize の型引数を推論できません（CS0411：System.Array 型の変数には使えません）", "CompileError");
      }
      // 修正バッチ78（G05-F3-09）：Array.Resize は Resize<T>(ref
      // T[]) の1次元専用であり、多次元配列では型推論が成立せず
      // 実 csc は CS0411 でコンパイル停止する（実 Roslyn csc
      // 8.0.428 実測：int[,]／int[,,] の型付き形、System.Array 型
      // 変数経由で矩形を保持する形のいずれも CS0411。ジャグは
      // ランク1のため正当に受理される）。従来は外側長だけを見て
      // 受理し、元の要素数とも新しい長さとも異なる値を返して
      // いた。ランクは静的接尾辞→__rectRank タグで判定する。
      if (staticSearchRankOf(H, args[0], s, oldArr) > 1)
        fail("Array.Resize の型引数を推論できません（CS0411：多次元配列には使えません）", "CompileError");
      if (typeof newSize !== "number" || !Number.isInteger(newSize))
        fail("Array.Resize の新しいサイズは整数です", "CompileError");
      if (newSize < 0)
        fail("Array.Resize の新しいサイズが負です", "ArgumentOutOfRangeException");
      if (oldArr !== null && oldArr !== undefined && !Array.isArray(oldArr))
        fail("Array.Resize の第1引数は配列です", "CompileError");
      if (oldArr?.__adv)
        fail("Array.Resize の第1引数は配列です（コレクションには使えません）", "CompileError");
      if (oldArr && oldArr.length === newSize) return { value: null };
      const elem = elemAliasOf(H, args[0], s, oldArr ?? []);
      // 修正バッチ79（XB-02）：ジャグ配列の拡張スロットは「行」で
      // あり参照型のため既定値は null が正しい（実 Roslyn csc
      // 8.0.428 実測：int[][]／double[][]／long[][]／bool[][]／
      // 3段ジャグの全形で拡張分は null、表示も <null>）。従来は
      // elemAliasOf が返す最内要素型（int 等）の既定値 0 を流用し、
      // 行位置に捏造デフォルトを埋めていた。Array.Clear のバッチ
      // 77是正（clearElemDefault：接尾辞が [] の繰り返しか値の
      // 要素が配列なら要素は配列型＝既定値 null）と同じ規則を使う。
      // 参照型要素ジャグ（string[][]／object[][]）は従来どおり
      // null、1次元配列は要素型の既定値で不変。
      const dv = clearElemDefault(H, args[0], s, oldArr ?? [], elem);
      const next = Array.from({ length: newSize }, (_, i) =>
        i < (oldArr?.length ?? 0) ? oldArr[i] : dv);
      const sys = oldArr ? elemSysOfValue(oldArr) : null;
      if (sys) withElemSys(next, sys);
      const targetNode = args[0];
      if (targetNode?.k === "var") {
        s.vars[targetNode.name] = next;
        const id = s.addresses?.[targetNode.name];
        if (id && s.model?.memory?.[id])
          s.model.memory[id].values[0] = next;
        for (const [nm, ptr] of Object.entries(s.references ?? {}))
          if (ptr.object === id) s.vars[nm] = next;
      } else {
        ctx.api.write(args[0], next, s, ctx.node);
      }
      return { value: null };
    }
    case "CreateInstance": unsupported("Array.CreateInstance（型オブジェクトが必要）"); return null;
    default: return null;
  }
}
// ================= コレクション表現 =================
function makeList(items, elemSys) {
  const arr = [...items];
  arr.__adv = "List";
  arr.__elem = elemSys || "Object";
  arr.Count = arr.length;
  arr.Capacity = arr.length;
  return arr;
}
function makeHashSet(items, elemSys) {
  const arr = [];
  for (const x of items) if (!arr.some((y) => valueEquals(x, y))) arr.push(x);
  arr.__adv = "HashSet";
  arr.__elem = elemSys || "Object";
  arr.Count = arr.length;
  // G04-R28-03 是正（修正バッチ71）：実 .NET の HashSet はスロット
  // 配列を持ち、Remove で空いたスロットを次の Add が再利用する
  // （空きリストは LIFO）ため、列挙順は単純な挿入順にならない。
  // Dictionary（__free）と同じモデルで、各要素のスロット番号を
  // __slots に並行保持し、配列自体は常にスロット昇順に保つ。
  arr.__slots = arr.map((_, i) => i);
  arr.__free = [];
  arr.__nextSlot = arr.length;
  return arr;
}
// HashSet のスロット台帳を初期化する（makeHashSet を経ずに作られた
// 集合や、外部経路で要素が増減して台帳とずれた場合のフォールバック。
// その場合は現要素をそのままの順でスロット 0..n-1 とみなす）。
function hsInitSlots(set) {
  if (!Array.isArray(set.__slots) || set.__slots.length !== set.length || !Array.isArray(set.__free) || typeof set.__nextSlot !== "number") {
    set.__slots = set.map((_, i) => i);
    set.__free = [];
    set.__nextSlot = set.length;
  }
}
// 空きスロット（LIFO）を再利用して要素をスロット昇順の位置へ挿入する。
function hsAddElem(set, v) {
  hsInitSlots(set);
  const slot = set.__free.length ? set.__free.pop() : set.__nextSlot++;
  let pos = 0;
  while (pos < set.length && set.__slots[pos] < slot) pos++;
  set.splice(pos, 0, v);
  set.__slots.splice(pos, 0, slot);
  bumpEnumVer(set); // G04-R29-03／04 是正（バッチ72）：構造変更で版数を上げる
}
// 要素を取り除き、そのスロットを空きリストへ戻す（LIFO：最後に
// 空いたスロットが次の Add で最初に再利用される。Dictionary と同じ）。
function hsRemoveAt(set, i) {
  hsInitSlots(set);
  const slot = set.__slots[i];
  set.splice(i, 1);
  set.__slots.splice(i, 1);
  set.__free.push(slot);
  // G04-R30-03 是正（修正バッチ73）：実 .NET 8 の HashSet.Remove は
  // 版数を上げない（列挙中の削除が許容され、未列挙の削除要素は列挙子
  // がスキップする）。バッチ72では Dictionary と対称に版数を上げて
  // いたため、正当な削除しながらの列挙が虚偽の例外になっていた。
  // スキップの再現は版数ガードのライブフィルタが担う。
}
function hsClearSlots(set) {
  set.__slots = [];
  set.__free = [];
  set.__nextSlot = 0;
  // G04-R30-04 是正（修正バッチ73）：Clear も版数を上げない。列挙は
  // 終了するだけであり、Clear 世代カウンタで記録する。
  bumpEnumClearGen(set);
}
// keep（残す要素の述語）で絞る一括削除。削除されたスロットは現在
// の列挙順（スロット昇順）に空きリストへ積む（実 .NET の
// IntersectWith／RemoveWhere がスロットを昇順に走査して削除する
// 動きに対応）。
function hsFilterInPlace(set, keepFn) {
  hsInitSlots(set);
  const kept = [], keptSlots = [], freed = [];
  for (let i = 0; i < set.length; i++) {
    if (keepFn(set[i])) { kept.push(set[i]); keptSlots.push(set.__slots[i]); }
    else freed.push(set.__slots[i]);
  }
  set.length = 0;
  set.push(...kept);
  set.__slots = keptSlots;
  for (const s of freed) set.__free.push(s);
  // G04-R30-03 是正（修正バッチ73）：一括削除（RemoveWhere／
  // IntersectWith／SymmetricExceptWith の削除分）も Remove と同じく
  // 版数を上げない（実 .NET 8 実走で列挙が継続することを確認）。
  // 追加を伴う場合は hsAddElem 側で版数が上がる。
}
// CFAM-CS-R15-02／XSEM-R15-01（修正バッチ58）：重複排除後の要素に
// 未確定値が残り、要素が2つ以上ある場合、その未確定要素は他の要素
// と実行時に一致し得るため、要素数は確定しない（実 .NET 8.0.428
// では {u,"a"} の Distinct／ToHashSet／HashSet 構築の Count は
// u="a" で 1、u≠"a" で 2）。同一同一性の未確定要素だけが残る形
// （{u,u}→1件）は重複排除が決定的に働くため対象外。
function dedupCountIndeterminate(H, deduped) {
  return deduped.length >= 2 && deduped.some((x) => isUnk(H, x));
}
function syncCollection(arr) {
  if (Array.isArray(arr) && arr.__adv)
    // 修正バッチ57：未確定状態のコレクションの Count は具体化しない。
    arr.Count = arr.__unkColl ? derivedUnknown("未確定のコレクションの要素数", arr.length) : arr.length;
}
// === G04-R29-03／04 是正（修正バッチ72）＋G04-R30-02／03／04 是正
// （修正バッチ73）：foreach の版数検査の型別対称化 ===
// 実 .NET（SDK 8.0.428 実走で確認）の列挙子は生成時点のコレクション
// 版数（_version）を保持し、MoveNext のたびに照合する。版数が上がる
// 操作はコレクション種別ごとに異なる（バッチ73で格子を再列挙し全形
// 実走で照合した）：
//   List：Add／Insert／Remove（成功時）／RemoveAll（削除時）／Clear／
//     添字代入／AddRange／Sort／Reverse 等。TrimExcess と失敗した
//     Remove／RemoveAll は上げない。
//   Dictionary：新規キー追加（Add／TryAdd／添字での新規キー）のみ。
//     既存キーへの上書き・Remove・Clear は上げない。
//   HashSet：実際に要素が増えた場合（Add の成功・UnionWith／
//     SymmetricExceptWith の追加分）のみ。Remove／RemoveWhere／
//     ExceptWith／IntersectWith／SymmetricExceptWith の削除分・
//     重複 Add・不在 Remove・TrimExcess・Clear は上げない。
//   Queue／Stack：Enqueue／Dequeue／TryDequeue（成功時）／Clear、
//     Push／Pop／TryPop（成功時）／Clear が上げる（バッチ72では
//     未適用で、追加要素を反復し続けていた＝R30-02）。
// 版数が上がると次の MoveNext で InvalidOperationException になる。
// 逆に、変更直後に break した場合は MoveNext が呼ばれないため例外に
// ならず、Dictionary の既存キーへの値上書きは列挙が継続して新しい
// 値が見える。
// 版数を上げない削除（Dictionary／HashSet の Remove 系）では、実物の
// 列挙子は未列挙の削除要素をスキップする。アプリの要素列は開始時点
// のスナップショットのため、ガードが生存要素だけを通すライブフィルタ
// でこれを再現する（R30-03 の一般形）。
// Dictionary／HashSet の Clear は版数を上げない代わりに列挙を終了
// させる（実物の列挙子は要素数 0 を見て MoveNext が false を返す）。
// これは版数とは別の世代カウンタ（bumpEnumClearGen）で記録し、
// ガードは世代が変わっていたら length 0（列挙終了）として振る舞う。
// Clear の後に追加操作があればそちらで版数が上がり、例外が優先する。
// ここでは版数の記録（bumpEnumVer）と、foreach の列挙要素列を包んで
// アクセスごとに照合するガード（advancedEnumGuard）を提供する。
// 共有 loop() は要素列の length／要素を反復の前進ごとに読むため、
// ガードの get トラップが MoveNext と同じ位置で例外を送出する。
export function bumpEnumVer(coll) {
  if (coll && typeof coll === "object")
    coll.__enumVer = (coll.__enumVer || 0) + 1;
}
// Dictionary／HashSet の Clear 専用の世代カウンタ。版数は上げない
// （実 .NET 8 では Clear は列挙を無効化せず、列挙が終了するだけ）。
export function bumpEnumClearGen(coll) {
  if (coll && typeof coll === "object")
    coll.__enumClearGen = (coll.__enumClearGen || 0) + 1;
}
function makeEnumGuardProxy(src, ver, items, line, extra) {
  const info = {
    src, ver,
    clearGen: src.__enumClearGen || 0,
    filter: extra?.filter ?? null,
    origItems: extra?.origItems ?? items,
  };
  // ライブフィルタ（Dictionary／HashSet 系）：実物の列挙子は
  // 「前進位置より後ろの未列挙要素のうち、現在も存在するもの」を
  // 次々に返す。列挙済み（前進位置より前）の要素は削除されても
  // 影響せず、未列挙の削除要素だけがスキップされる。共有 loop() は
  // 添字順に要素を読むため、実際に返した要素の位置（yielded）と
  // 最後に返した位置（lastPos）をガード側で数えてこの意味論を
  // 再現する。Dictionary はキーで照合し、表示は現在のエントリ
  // （上書き後の値）を返す。
  // G04-R31-01 是正（修正バッチ74）：旧実装は「lastPos より前の位置は
  // 無条件に列挙済みとして数える」方式だったため、未訪問要素の削除で
  // 列挙位置が詰まると、スキップされた位置まで列挙済みに数え直され、
  // length が伸びて末尾要素が重複反復された（HashSet／Dictionary 共通）。
  // 返した位置だけを列挙済みとし、lastPos 以前で返していない位置は
  // （削除で通過済みのため）二度と数えない。
  let lastPos = -1;
  const yielded = [];
  const presentAt = (pos) => {
    const e = info.origItems[pos];
    if (info.filter === "set") return src.some((y) => valueEquals(y, e));
    return !!e && dictFind(src, e.Key) >= 0;
  };
  const liveEntry = (pos) => {
    const e = info.origItems[pos];
    const at = dictFind(src, e.Key);
    const live = at >= 0 ? src[at] : e;
    if (info.filter === "dictKeys") return live.Key;
    if (info.filter === "dictValues") return live.Value;
    return live;
  };
  // 仮想列挙列（origItems の位置の列）：返した位置はそのまま残し、
  // 未返却部分は lastPos より後ろで現在も存在する要素だけ。
  const viewPositions = () => {
    const out = [...yielded];
    for (let p = lastPos + 1; p < info.origItems.length; p++)
      if (presentAt(p)) out.push(p);
    return out;
  };
  return new Proxy(items, {
    get(t, prop) {
      if (prop === "__enumGuardInfo") return info;
      if ((src.__enumVer || 0) !== ver)
        throw new PracticeError(
          "コレクションが変更されたため、列挙を続行できません",
          line ?? 1,
          "InvalidOperationException",
        );
      // Clear 世代が進んでいたら列挙は終了している（MoveNext が
      // false を返す）ため、length は 0 として振る舞う。
      if ((src.__enumClearGen || 0) !== info.clearGen) {
        if (prop === "length") return 0;
        if (typeof prop === "string" && /^\d+$/.test(prop)) return undefined;
        return Reflect.get(t, prop);
      }
      if (info.filter) {
        if (prop === "length") return viewPositions().length;
        if (typeof prop === "string" && /^\d+$/.test(prop)) {
          const i = Number(prop);
          const pos = viewPositions()[i];
          if (pos === undefined) return undefined;
          if (!yielded.includes(pos)) { yielded.push(pos); lastPos = pos; }
          // HashSet は要素そのまま。辞書系は現在のエントリを返すが、
          // eachConvert で要素が変換されている場合は変換後を優先。
          if (info.filter === "set") return info.origItems[pos];
          if (t !== info.origItems && t[pos] !== info.origItems[pos])
            return t[pos];
          return liveEntry(pos);
        }
      }
      return Reflect.get(t, prop);
    },
  });
}
// foreach の対象コレクションと列挙要素列を受け取り、版数検査の対象
// （List／HashSet／Dictionary／Queue／Stack 本体、Dictionary の
// Keys／Values ビュー、ReadOnlyCollection のラップ先）については
// 開始時点の版数を捕捉した要素列を返す。対象外はそのまま返す。
export function advancedEnumGuard(target, items, line) {
  let src = null, filter = null, origItems = null;
  if (target?.__adv === "ReadOnlyList") src = target.__src;
  else if (target?.__adv === "Dictionary") {
    src = target; filter = "dict"; origItems = items;
  } else if (target?.__adv === "HashSet") {
    src = target; filter = "set"; origItems = items;
  } else if (target?.__adv === "List" && target.__dictParent) {
    // Dictionary の Keys／Values ビュー：版数・Clear 世代・生存判定は
    // 親辞書に連動する（syncDict が __dictParent／__dictView を付ける）。
    src = target.__dictParent;
    filter = target.__dictView === "Values" ? "dictValues" : "dictKeys";
    origItems = dictEntries(src);
    items = [...target];
  } else if (
    target?.__adv === "List" || target?.__adv === "Queue" || target?.__adv === "Stack"
  ) src = target;
  if (!src || !Array.isArray(items)) return items;
  return makeEnumGuardProxy(src, src.__enumVer || 0, items, line, { filter, origItems });
}
// 要素変換（eachConvert）で要素列を作り直した場合に、同じ版数捕捉を
// 引き継ぐための再ラップ。
export function advancedEnumRewrap(guardInfo, items, line) {
  if (!guardInfo || !Array.isArray(items)) return items;
  const proxy = makeEnumGuardProxy(guardInfo.src, guardInfo.ver, items, line, {
    filter: guardInfo.filter,
    origItems: guardInfo.origItems,
  });
  // 世代カウンタの捕捉は変換前のガードのものを引き継ぐ（makeEnumGuardProxy
  // は現在の世代を読むため、変換が列挙開始直後に行われる通常経路では
  // 同じ値になるが、明示的に揃えておく）。
  proxy.__enumGuardInfo.clearGen = guardInfo.clearGen;
  return proxy;
}
// === 拡張フェーズ2 ブロックX7（C#）：生成経路（宣言・new）の値工場 ===
// 意味論は全て ~/dotnet（SDK 8.0.428）の実走で採取した一次情報に基づく
// （EXP2-X7.md に測定一覧）。List の容量成長（0→4→×2）は既存の
// growIfNeeded と同じ規則を初期化子にも適用する。
const CS_CRL_ALIAS = {
  Int32: "int", Int64: "long", Int16: "short", UInt32: "uint", UInt64: "ulong",
  UInt16: "ushort", SByte: "sbyte", Byte: "byte", Single: "float",
  Double: "double", Boolean: "bool", Char: "char", String: "string",
  Object: "object",
};
function sysToAlias(sys) {
  if (!sys) return null;
  if (sys.endsWith("[]")) return (sysToAlias(sys.slice(0, -2)) ?? sys.slice(0, -2)) + "[]";
  return CS_CRL_ALIAS[sys] || sys.charAt(0).toLowerCase() + sys.slice(1);
}
function aliasToSys(alias) {
  if (!alias) return "Object";
  if (alias.endsWith("[]")) return aliasToSys(alias.slice(0, -2)) + "[]";
  const dotted = alias.split(".").pop();
  if (dotted === "object") return "Object";
  return CS_SYSTEM_NAMES[dotted] || CS_SYSTEM_NAMES[sysToAlias(dotted)] || dotted;
}
// HashHelpers.Primes（dotnet/runtime）の素数表。EnsureCapacity の戻り値と
// 容量成長で観測できるため、表の各境界を dotnet 8.0.428 実走で検証した
// 範囲（108631 まで）を収録する。それを超える最小値は素数探索で代用する
// （実物は表の続きを使うが、学習範囲では到達しない）。
const CS_PRIMES = [3, 7, 11, 17, 23, 29, 37, 47, 59, 71, 89, 107, 131, 163, 197, 239, 293, 353, 431, 521, 631, 761, 919, 1103, 1327, 1597, 1931, 2333, 2801, 3371, 4049, 4861, 5839, 7013, 8419, 10103, 12143, 14591, 17519, 21023, 25229, 30293, 36353, 43627, 52361, 62851, 75431, 90523, 108631];
function hashGetPrime(min) {
  if (min <= 3) return 3;
  for (const p of CS_PRIMES) if (p >= min) return p;
  let n = min % 2 === 0 ? min + 1 : min;
  for (;; n += 2) {
    let prime = true;
    for (let d = 3; d * d <= n; d += 2) if (n % d === 0) { prime = false; break; }
    if (prime) return n;
  }
}
function makeQueue(items, elemSys) {
  const arr = [...items];
  arr.__adv = "Queue";
  arr.__elem = elemSys || "Object";
  arr.Count = arr.length;
  return arr;
}
function makeStack(topFirstItems, elemSys) {
  const arr = [...topFirstItems];
  arr.__adv = "Stack";
  arr.__elem = elemSys || "Object";
  arr.Count = arr.length;
  return arr;
}
function makeKeyValuePair(key, value) {
  return { __adv: "KeyValuePair", Key: key, Value: value };
}
function makeDictionary(keyAlias, valAlias) {
  const arr = [];
  arr.__adv = "Dictionary";
  arr.__keyElem = aliasToSys(keyAlias);
  arr.__valElem = aliasToSys(valAlias);
  arr.__keyAlias = keyAlias || "object";
  arr.__valAlias = valAlias || "object";
  arr.__cap = 0;
  arr.__free = [];
  arr.Count = 0;
  arr.Keys = makeList([], arr.__keyElem);
  arr.Values = makeList([], arr.__valElem);
  // G04-R30-04 是正（修正バッチ73）：foreach の版数ガードが親辞書と
  // 連動できるよう、ビューに親への参照を持たせる（syncDict と同じ）。
  arr.Keys.__dictParent = arr;
  arr.Keys.__dictView = "Keys";
  arr.Values.__dictParent = arr;
  arr.Values.__dictView = "Values";
  return arr;
}
function dictEntries(dict) {
  return dict.filter((e) => e !== null && e !== undefined);
}
function syncDict(dict) {
  const live = dictEntries(dict);
  // 修正バッチ57：未確定状態の辞書の Count は具体化しない。
  dict.Count = dict.__unkColl ? derivedUnknown("未確定のコレクションの要素数", live.length) : live.length;
  dict.Keys = makeList(live.map((e) => e.Key), dict.__keyElem);
  dict.Values = makeList(live.map((e) => e.Value), dict.__valElem);
  // G04-R30-04 是正（修正バッチ73）：作り直したビューにも親リンクを
  // 付ける（foreach の版数ガードが親辞書の版数・Clear 世代・生存
  // 判定に連動するために使う）。
  dict.Keys.__dictParent = dict;
  dict.Keys.__dictView = "Keys";
  dict.Values.__dictParent = dict;
  dict.Values.__dictView = "Values";
  // XSEM-R17-01（修正バッチ60）：状態未確定の辞書を再構築するたびに
  // ビュー側の未確定も維持する。従来は markDictUnknown が構築直後に
  // 印付けたビューが、次の Add（__unkColl 分岐）や添字代入の dictPut
  // → syncDict で作り直され、Keys.Count／Values.Count が実数へ戻って
  // いた（未確定キーの後に追加されたキーとの衝突可能性を無視した
  // 具体化。d.Count は未確定のままという表面間矛盾になっていた）。
  // 規則は markDictUnknown と同じ：生存エントリが2件以上ある場合
  // だけビューも未確定にする（1件なら要素数は決定的に正しい）。
  if (dict.__unkColl && live.length >= 2) {
    for (const view of [dict.Keys, dict.Values]) {
      view.__unkColl = true;
      for (let i = 0; i < view.length; i++)
        if (!contractIsUnknown(view[i]) && !(view[i] && typeof view[i] === "object" && view[i].kind === "uninitialized"))
          view[i] = derivedUnknown("未確定のコレクション要素", view[i]);
      view.Count = derivedUnknown("未確定のコレクションの要素数", live.length);
      if ("Capacity" in view) view.Capacity = derivedUnknown("未確定のコレクションの容量", live.length);
    }
  }
}
function dictFind(dict, key) {
  for (let i = 0; i < dict.length; i++) {
    const e = dict[i];
    if (e && valueEquals(e.Key, key)) return i;
  }
  return -1;
}
function dictGrowIfNeeded(dict) {
  if (dict.Count >= (dict.__cap ?? 0))
    dict.__cap = (dict.__cap ?? 0) === 0 ? 3 : hashGetPrime((dict.__cap ?? 0) * 2);
}
// mode: "add"（重複は ArgumentException）／"set"（添字代入）／"try"（重複は false）
function dictPut(dict, key, value, fail, mode) {
  if (key === null || key === undefined)
    fail("キーが null です", "ArgumentNullException");
  const i = dictFind(dict, key);
  if (i >= 0) {
    if (mode === "add") fail("同じキーの要素が既に存在します", "ArgumentException");
    if (mode === "try") return false;
    dict[i] = makeKeyValuePair(key, value);
    // G04-R28-01 是正（修正バッチ71）：既存キーへの上書きでも Keys／
    // Values ビューを作り直す。従来は新規追加経路でしか syncDict を
    // 呼ばなかったため、インデクサ上書き後に Values が古い値を返し
    // 続けた（get・foreach・Keys・Count は正しいのに Values だけ陳腐化）。
    syncDict(dict);
    return true;
  }
  dictGrowIfNeeded(dict);
  const entry = makeKeyValuePair(key, value);
  if (dict.__free.length) dict[dict.__free.pop()] = entry;
  else dict.push(entry);
  // G04-R29-04 是正（修正バッチ72）：新規キーの追加は構造変更として
  // 版数を上げる（既存キーの上書き分岐は上げない＝実 .NET どおり列挙が
  // 継続する）。Keys／Values ビューを列挙中の場合に備え、syncDict で
  // 作り直される前の現ビューにも版数を伝える。
  bumpEnumVer(dict);
  bumpEnumVer(dict.Keys);
  bumpEnumVer(dict.Values);
  syncDict(dict);
  return true;
}
function makeStringBuilder(text, capacity) {
  return {
    __adv: "StringBuilder",
    __str: text,
    // XPATH-R17-02（修正バッチ60）：ToString() の正準形のための部品列
    // （文字列と未確定値の並び）。追跡できない変更が入ったら null に
    // 倒し、ToString() は従来の不透明アトムへ戻る。
    __parts: text ? [text] : [],
    Length: text.length,
    Capacity: capacity,
    MaxCapacity: 2147483647,
    // G04-R30-05 是正（修正バッチ73）＋G04-R31-03 是正（修正
    // バッチ74）：実 .NET のチャンク構造の影（{cap, used} の列）。
    // Capacity は末尾チャンクの offset＋cap として維持する。
    // Insert／Remove／Replace もチャンク手術を追跡する（バッチ74）。
    // 追跡できない変更（未確定履歴等）では null に倒し、Capacity は
    // 従来の単一バッファ規則へ戻る。
    __chunks: [{ cap: capacity, used: text.length }],
  };
}
// XPATH-R15-01（修正バッチ58）：未確定内容を持つ StringBuilder の
// 長さを「基底の未確定文字列の長さのアトム＋具体長」の線形式で
// 合成する（文字列の Length 是正と同型）。sb.__lenBase に基底の
// 未確定値を、sb.__lenOffset に具体長を保持し、Length プロパティ
// 自体を線形式の未確定値にする。基底が2つになる変更や、長さの
// 変化量が確定しない変更では線形式を破棄して従来のアトムへ戻す。
function sbRefreshLength(sb) {
  if (!sb.__lenBase) return;
  // 基底アトムは文字列の Length と同じもの（「未確定の対象の
  // Length」）を使う：sb.Length は基底文字列の長さ＋具体長その
  // ものであり、基底側の u.Length 条件とも相関させるため。
  const atom = derivedUnknown("未確定の対象の Length", sb.__lenBase);
  // XPATH-R17-01（修正バッチ60）：部分文字列経由の基底ではオフセット
  // が負になりうる（開始位置の繰り込み）。その場合は減算形で表す。
  sb.Length = sb.__lenOffset === 0
    ? atom
    : sb.__lenOffset > 0
      ? { ...derivedUnknown("未確定の StringBuilder の長さ", sb.__lenBase), op: "+", a: atom, b: sb.__lenOffset }
      : { ...derivedUnknown("未確定の StringBuilder の長さ", sb.__lenBase), op: "-", a: atom, b: -sb.__lenOffset };
}
function sbDropLengthForm(sb) {
  sb.__lenBase = null;
  sb.__lenOffset = 0;
  sb.Length = derivedUnknown("未確定の StringBuilder の長さ", sb.__str);
}
// 未確定文字列（連結の記号木を含む）を「基底＋具体長」へ分解する
// （c-family 側 csConcatDecompose と同じ規則）。
function sbConcatDecompose(H, x) {
  if (!isUnk(H, x))
    return typeof x === "string" ? { base: null, len: x.length, hasString: true } : null;
  // XPATH-R17-01（修正バッチ60）：Substring の結果も基底へ再帰して
  // 分解する（c-family 側 csConcatDecompose と同じ規則・同根）。
  if (x.__subBase) {
    if (typeof x.__subLen === "number")
      return { base: null, len: x.__subLen, hasString: true };
    const inner = sbConcatDecompose(H, x.__subBase);
    if (!inner) return null;
    if (!inner.base)
      return { base: null, len: Math.max(0, inner.len - x.__subStart), hasString: true };
    return { base: inner.base, len: inner.len - x.__subStart, hasString: true };
  }
  if (x.op === "+") {
    const L = sbConcatDecompose(H, x.a);
    const R = sbConcatDecompose(H, x.b);
    if (!L || !R || (L.base && R.base)) return null;
    return { base: L.base || R.base, len: L.len + R.len, hasString: L.hasString || R.hasString };
  }
  return { base: x, len: 0, hasString: false };
}
function sbEnsureCapacity(sb, needed, fail) {
  if (needed > sb.MaxCapacity)
    fail("StringBuilder の最大容量を超えています", "ArgumentOutOfRangeException");
  if (needed > sb.Capacity)
    sb.Capacity = Math.min(sb.MaxCapacity, Math.max(sb.Capacity * 2, needed));
}
function sbSetText(sb, text, fail) {
  sbEnsureCapacity(sb, text.length, fail);
  sb.__str = text;
  sb.__parts = text ? [text] : [];
  sb.Length = text.length;
}
// === G04-R30-05 是正（修正バッチ73）：StringBuilder のチャンク模型 ===
// 実 .NET（SDK 8.0.428 実走で全形を照合）の StringBuilder はチャンク
// （char 配列）の連結リストであり、Capacity はその合計。成長・縮小の
// 規則は単一バッファの倍増とは異なる履歴依存の形になる：
//   追記：末尾チャンクの空きを埋め、溢れたら新しいチャンクを
//     大きさ max（残り文字数, min（現在までの総長, 8000））で足す
//     （ExpandByABlock）。合計は従来の倍増規則と一致する範囲が広い。
//   Length 縮小（Clear 含む）：切り捨て位置が末尾チャンク内なら
//     Capacity は不変。より前のチャンクにかかる場合は、末尾チャンク
//     を「切り捨て位置のチャンク＋末尾側を畳んだ1チャンク」へ畳み、
//     新しい Capacity は max（旧末尾チャンク容量,
//     min（旧 Capacity, 旧 Length + ⌊旧 Length / 5⌋））になる
//     （実走：17文字成長→Clear で 32→20、40文字→64→48、
//     Capacity=200 設定後→184 等で照合）。
//   Capacity 設定：末尾チャンクの配列だけが
//     指定値 −（総長 − 末尾チャンクの使用量）に作り替えられる。
// チャンクで追跡できるのは構築・追記・Length／Capacity 代入・
// EnsureCapacity・Clear の履歴に加え、バッチ74（G04-R31-03）から
// Insert／Remove／Replace のチャンク手術も追跡する（後段の
// sbChunksMakeRoom／sbChunksRemove／sbChunksReplace）。未確定履歴
// 等の追跡できない変更では従来どおり __chunks を null に倒す。
function sbChunksActive(sb) {
  return Array.isArray(sb.__chunks) && typeof sb.Capacity === "number" && typeof sb.Length === "number" && !sb.__unk;
}
function sbChunksSync(sb) {
  // G04-R31-03 是正（修正バッチ74）：実物の Capacity は末尾チャンクの
  // m_ChunkOffset（＝前チャンクまでの used 合計）＋末尾チャンクの
  // 配列長。追記のみの履歴では非末尾チャンクが全て満杯（used==cap）
  // のため cap 合計と一致していたが、Insert／Remove のチャンク手術
  // 後は非末尾チャンクに used<cap が生じるため、実物の定義で計算
  // する（バッチ73までの履歴では両定義が一致し、値は変わらない）。
  const chunks = sb.__chunks;
  const totalUsed = chunks.reduce((a, c) => a + c.used, 0);
  const head = chunks[chunks.length - 1];
  sb.Capacity = totalUsed - head.used + head.cap;
}
// 末尾への追記（added 文字）に対するチャンク成長。実物の
// AppendWithExpansion＋ExpandByABlock の規則。
function sbChunksAppend(sb, added, fail) {
  if (!sbChunksActive(sb) || added <= 0) return;
  if (sb.Length + added > sb.MaxCapacity)
    fail("StringBuilder の最大容量を超えています", "ArgumentOutOfRangeException");
  let m = added;
  while (m > 0) {
    const head = sb.__chunks[sb.__chunks.length - 1];
    const rem = head.cap - head.used;
    if (m <= rem) {
      head.used += m;
      m = 0;
    } else {
      m -= rem;
      head.used = head.cap;
      const totalUsed = sb.__chunks.reduce((a, c) => a + c.used, 0);
      const newCap = Math.max(m, Math.min(totalUsed, 8000));
      sb.__chunks.push({ cap: newCap, used: 0 });
    }
  }
  sbChunksSync(sb);
}
// Length 縮小（newLen < 現在の Length）に対するチャンク畳み込み。
// Clear は newLen = 0 の場合として同じ規則を通る。
function sbChunksTruncate(sb, newLen) {
  if (!sbChunksActive(sb)) return;
  const chunks = sb.__chunks;
  // G04-R31-03 是正（修正バッチ74）：総容量は実物の定義（末尾
  // チャンクの offset＋cap）で取る。追記のみの履歴では cap 合計と
  // 一致するためバッチ73の実測値は変わらない。
  const totalLen = chunks.reduce((a, c) => a + c.used, 0);
  const totalCap = totalLen - chunks[chunks.length - 1].used + chunks[chunks.length - 1].cap;
  if (newLen >= totalLen) return;
  // 切り捨て位置を含むチャンク k（境界ちょうどは後ろのチャンク側）。
  let offset = 0, k = chunks.length - 1;
  for (let i = 0; i < chunks.length; i++) {
    if (newLen < offset + chunks[i].used) { k = i; break; }
    offset += chunks[i].used;
    if (i === chunks.length - 1) k = i;
  }
  // k の開始位置を再計算する（上の走査では k 確定時点の offset が
  // k の開始位置である）。
  let kOffset = 0;
  for (let i = 0; i < k; i++) kOffset += chunks[i].used;
  if (k === chunks.length - 1) {
    chunks[k].used = newLen - kOffset;
    return; // Capacity は不変
  }
  const headCap = chunks[chunks.length - 1].cap;
  const newTotal = Math.max(headCap, Math.min(totalCap, totalLen + Math.floor(totalLen / 5)));
  // 畳んだチャンクの offset は前チャンクまでの used 合計（実物の
  // m_ChunkOffset）。追記のみの履歴では前チャンクが満杯のため
  // cap 合計と一致し、バッチ73の実測値は変わらない。
  const sumBefore = kOffset;
  const mergedUsed = newLen - kOffset;
  // 実物の Length セッタ：保存容量から求めた newLen が切り捨て位置の
  // チャンクの配列長を超える場合だけその大きさに作り替え、超えない
  // 場合はそのチャンクの配列をそのまま引き継ぐ（cap はチャンクの
  // cap）。G04-R31-03 是正（修正バッチ74）で、MakeRoom が作った
  // 大きな先行チャンクへ切り捨てる形（例：cap16 の新チャンク＋
  // cap5 の旧チャンクへ Insert 後 Clear）でも実物と一致させる。
  // 追記のみの履歴では newLen 側が常に勝つためバッチ73の値は不変。
  const mergedCap = Math.max(newTotal - sumBefore, chunks[k].cap, mergedUsed);
  sb.__chunks = [...chunks.slice(0, k), { cap: mergedCap, used: mergedUsed }];
  sb.Capacity = sumBefore + mergedCap;
}
// Capacity 設定（実物のセッタ：末尾チャンクの配列の作り替え）。
function sbChunksSetCapacity(sb, value) {
  if (!sbChunksActive(sb)) return;
  const totalCap = sb.__chunks.reduce((a, c) => a + c.used, 0) - sb.__chunks[sb.__chunks.length - 1].used + sb.__chunks[sb.__chunks.length - 1].cap;
  if (value === totalCap) return;
  if (value === 0) {
    // Length 0 のときにだけ到達する（呼び出し側で Length 未満を検証）。
    sb.__chunks = [{ cap: 0, used: 0 }];
    sb.Capacity = 0;
    return;
  }
  const head = sb.__chunks[sb.__chunks.length - 1];
  const totalLen = sb.__chunks.reduce((a, c) => a + c.used, 0);
  head.cap = value - (totalLen - head.used);
  sb.Capacity = value;
}
// === G04-R31-03 是正（修正バッチ74）：Insert／Remove／Replace の
// チャンク手術 ===
// 実 .NET（dotnet/runtime v8.0 の StringBuilder 実装を一次情報として
// 移植し、SDK 8.0.428 実走で格子状に照合）の内部操作：
//   MakeRoom（index, count, doNotMoveFollowingChars）：挿入位置を
//     含むチャンクについて、(a) doNotMove でなく、そのチャンクの
//     used ≤ 32（DefaultCapacity×2）かつ空きが count 以上なら、
//     チャンク内で後続をずらして used += count（Capacity 不変）。
//     (b) それ以外は cap = max(count, 16)・used = count の新チャンクを
//     そのチャンクの直前へ挿入する（Capacity は末尾チャンクの
//     offset＝前チャンクまでの used 合計で決まるため、増分は count と
//     一致しない場合がある。例：満杯でない末尾への挿入でも used>32 の
//     チャンクでは新チャンクが入り Capacity が count 増える）。
//   Remove（private）：開始チャンクは開始位置で切り詰め、終了
//     チャンクは終了位置の後続だけを残し、間のチャンクを落とす。
//     開始位置がチャンク先頭なら開始チャンク自体も落とす。全削除
//     （start=0・count=Length）は公開 Remove が Length=0 へ委譲する。
//   Replace：チャンクごとに出現を集め、ReplaceAllInChunk が
//     delta>0 なら最初の出現位置で MakeRoom（doNotMove=true）を
//     1回、delta<0 なら最後の出現の直後から -delta 文字の Remove を
//     1回行う。delta=0 は構造不変。
// チャンクの offset は used の累積として導出するため、実物の
// m_ChunkOffset の増減は used の更新と新チャンク挿入で自動的に一致
// する。Capacity は (末尾チャンクの offset) + (末尾チャンクの cap)。
function sbChunkOffsets(sb) {
  const offs = [];
  let o = 0;
  for (const c of sb.__chunks) { offs.push(o); o += c.used; }
  return offs;
}
// 論理位置 index を含むチャンク番号（offset が index 以下の最後の
// チャンク。実物の FindChunkForIndex と同じ）。
function sbChunkIndexFor(sb, offs, index) {
  let idx = 0;
  for (let i = 0; i < sb.__chunks.length; i++) if (offs[i] <= index) idx = i;
  return idx;
}
function sbChunksMakeRoom(sb, index, count, doNotMove, fail) {
  if (!sbChunksActive(sb) || count <= 0) return;
  if (sb.Length + count > sb.MaxCapacity)
    fail("StringBuilder の最大容量を超えています", "ArgumentOutOfRangeException");
  const chunks = sb.__chunks;
  const offs = sbChunkOffsets(sb);
  const idx = sbChunkIndexFor(sb, offs, index);
  const c = chunks[idx];
  if (!doNotMove && c.used <= 32 && c.cap - c.used >= count) {
    c.used += count;
    sbChunksSync(sb);
    return;
  }
  chunks.splice(idx, 0, { cap: Math.max(count, 16), used: count });
  sbChunksSync(sb);
}
function sbChunksRemove(sb, startIndex, count) {
  if (!sbChunksActive(sb) || count <= 0) return;
  const chunks = sb.__chunks;
  const offs = sbChunkOffsets(sb);
  const endIndex = startIndex + count;
  const sIdx = sbChunkIndexFor(sb, offs, startIndex);
  const eIdx = sbChunkIndexFor(sb, offs, endIndex);
  const indexInChunk = startIndex - offs[sIdx];
  const endIndexInChunk = endIndex - offs[eIdx];
  const startChunk = chunks[sIdx], endChunk = chunks[eIdx];
  if (eIdx !== sIdx) {
    startChunk.used = indexInChunk;
    endChunk.used -= endIndexInChunk; // copyTargetIndexInChunk = 0
    if (indexInChunk === 0) chunks.splice(sIdx, eIdx - sIdx);
    else chunks.splice(sIdx + 1, eIdx - sIdx - 1);
  } else {
    endChunk.used -= endIndexInChunk - indexInChunk;
  }
  sbChunksSync(sb);
}
// positions は置換前の論理位置（出現開始位置、昇順）。チャンク単位に
// まとめ、実物どおり左から順に手術する（前段の手術による位置の
// ずれは shift で補正する）。
function sbChunksReplace(sb, positions, oldLen, newLen, fail) {
  if (!sbChunksActive(sb) || positions.length === 0 || oldLen === newLen) return;
  const per = newLen - oldLen;
  let shift = 0;
  let i = 0;
  while (i < positions.length) {
    // 置換前のチャンク境界でグループ化する。
    const offs0 = sbChunkOffsets(sb);
    // 現在位置（shift 補正前）の所属チャンクを求めるため、補正前の
    // 境界が必要だが、既に手術済みの前段より後ろの境界は shift 分
    // だけずれている。所属判定は「補正後の位置」を現在のチャンク列
    // で引くことで等価になる。
    const curPos = positions[i] + shift;
    const idx = sbChunkIndexFor(sb, offs0, curPos);
    const chunkStart = offs0[idx];
    const chunkEnd = chunkStart + sb.__chunks[idx].used;
    const group = [];
    while (i < positions.length && positions[i] + shift >= chunkStart && positions[i] + shift < chunkEnd) {
      group.push(positions[i] + shift);
      i++;
    }
    if (group.length === 0) { group.push(curPos); i++; } // 到達しない想定の保険（出現を取りこぼさない）
    const delta = per * group.length;
    if (delta > 0) {
      sbChunksMakeRoom(sb, group[0], delta, true, fail);
    } else {
      const rLastLocal = group[group.length - 1] - chunkStart;
      const endLocal = rLastLocal + (group.length - 1) * per + newLen;
      sbChunksRemove(sb, chunkStart + endLocal, -delta);
    }
    shift += delta;
  }
  sbChunksSync(sb);
}
function makeReadOnlyList(list) {
  return { __adv: "ReadOnlyList", __src: list };
}
// out 引数への書き戻し（TryParse と同じ経路。ディスカードは書き込まない）。
function writeOutValue(ctx, argIndex, value) {
  const target = ctx.args?.[argIndex];
  if (!target) return;
  if (target.k === "var" && target.name === "__tryParseDiscard") return;
  ctx.api.write(target, value, ctx.s, ctx.node);
}
// コレクション値から要素列を取り出す（文字列は UTF-16 コード単位、
// Dictionary はスロット順の生存エントリ、ReadOnlyList はラップ先）。
function collectionItems(v) {
  if (typeof v === "string") return v.split("");
  if (Array.isArray(v)) {
    if (v.__adv === "Dictionary") return dictEntries(v);
    return [...v];
  }
  if (v?.__adv === "ReadOnlyList") return [...v.__src];
  return null;
}
// foreach 用：Dictionary／ReadOnlyList の列挙要素列（c-family から使う）。
export function advancedCollectionItems(value) {
  if (value?.__adv === "Dictionary") return dictEntries(value);
  // G04-R30-03 是正（修正バッチ73）：HashSet の foreach 要素列は開始
  // 時点のスナップショットにする。実物の列挙子はスロットを辿るため、
  // 列挙中の要素削除で後続要素がずれない（ライブ配列の splice を
  // そのまま読むと削除位置より後ろが1つずれて要素を取りこぼす）。
  // 削除済み要素のスキップは版数ガードのライブフィルタが担う。
  if (value?.__adv === "HashSet") return [...value];
  if (value?.__adv === "ReadOnlyList") return value.__src;
  // === 拡張フェーズ3 ブロックY2（C#）：ラッパー値の列挙 ===
  if (value?.__adv === "OrderedEnumerable") return value.__items;
  if (value?.__adv === "Grouping") return value.__items;
  if (value?.__adv === "Lookup") return value.__groups;
  return null;
}
function splitTypeArgs(argsText) {
  // 修正バッチ70（UC-XPARSE-R27-03 の欠陥化・是正）：配列ランク
  // 指定子内のカンマ（int[,] 等）で型引数を分割しないよう、角括弧
  // の深さも追跡する。従来は List<int[,]> の型引数が「int[」と
  // 「]」に割れ、字句レベルの不正文言で停止していた（実 csc は
  // 受理する正当形）。
  const out = [];
  let depth = 0, bdepth = 0, cur = "";
  for (const ch of argsText) {
    if (ch === "<") depth++;
    else if (ch === ">") depth--;
    else if (ch === "[") bdepth++;
    else if (ch === "]") bdepth--;
    if (ch === "," && depth === 0 && bdepth === 0) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim() !== "") out.push(cur.trim());
  return out;
}
function growListInPlace(list) {
  if (list.length >= (list.Capacity ?? 0))
    list.Capacity = (list.Capacity ?? 0) === 0 ? Math.max(4, list.length) : (list.Capacity ?? 0) * 2;
}
// === 拡張フェーズ2 ブロックX7（C#）：new 式の高度構築（ここから） ===
// c-family の construct 評価から委譲される。対象は StringBuilder と
// ジェネリックコレクション5型（List／Dictionary／HashSet／Queue／Stack）
// の宣言・new で到達できる生成形のみ。それ以外は null を返し、従来の
// 「new X(...) は未対応です（X 型の生成）」へ委ねる。
export function advancedConstruct(node, H) {
  const { s, api } = H;
  const fail = (msg, category) => api.fail(msg, node, category);
  const unsupported = (what) => fail(`${what} は未対応です`, "未対応");
  const name = node.name || "";
  const m = /^([A-Za-z_][\w.]*)(?:<([\s\S]*)>)?$/.exec(name);
  if (!m) return null;
  const base = m[1].split(".").pop();
  const typeArgs = m[2] !== undefined ? splitTypeArgs(m[2]) : null;
  const values = (node.args || []).map((a) => api.read(a, s));
  const initNodes = node.initValues || [];
  const readInit = (n) => api.read(n, s);
  // 修正バッチ67（XSEM-R24-01／XPARSE-R24-01）：コレクション初期化子
  // の要素位置も void 戻りの値位置であり（実 csc CS1950／CS1503）、
  // 要素型への暗黙変換が存在しない要素は実 csc が CS1950 で拒否
  // する。従来はどちらの検査も無く、void が空文字列／null に
  // 具体化し、型違いの値がそのまま格納されていた（バッチ66で
  // 是正した Add 等の「呼び出し位置」の検査が、初期化子という
  // 別経路に届いていなかった）。格納値には暗黙変換（char→数値
  // 等）も適用する（XPARSE-R24-07 の隣接表面）。
  const checkInitElem = (elemNode, elemTypeText) => {
    const vm = advancedIsVoidCall(elemNode, s, H.typeOf, H.callName);
    if (vm)
      fail(`void を返すメソッド ${vm} の結果は値として使えません`, "CompileError");
    const et = csNormTypeName(elemTypeText);
    if (!et) return;
    if (elemNode.k === "literal" && elemNode.value === null) {
      // 修正バッチ69（XPARSE-R26-05）：nullable 値型（int? 等）の
      // 要素への null は正当形であり、実 csc は受理する。従来は
      // 基底型名で値型集合に一致し、CS1950 の虚偽原因で拒否して
      // いた。nullable 判定は型テキストの "?" を基底型より先に見る。
      if (csIsNullableTypeText(elemTypeText)) return;
      // 値型名集合は PascalCase 収録のため、正規形とは大小文字を
      // 無視して照合する（DateTime 等が素通ししていた）。
      if ([...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === et.toLowerCase()))
        fail(`初期化子の要素を ${elemTypeText} へ変換できません（CS1950）`, "CompileError");
      return;
    }
    const at = csStaticTypeOfNode(H, elemNode, s);
    // 修正バッチ70（XPARSE-R27-02）：暗黙の定数式変換（int 定数→
    // byte／short 等）もコレクション初期化子の要素位置へ届かせる。
    // 従来は型格子だけを見ていたため、配列初期化子では受理される
    // 定数がこの位置では CS1950 で虚偽拒否されていた。範囲外の
    // 定数は定数式変換が成立しないため従来どおり CS1950 で止まる
    // （実 csc も List<byte>{ 300 } を CS1950＋CS1503 で拒否する）。
    // 静的型が解決できない単項符号付きリテラル（-1 等）も、構文的
    // に int 定数式と確定し範囲外なら同じく止める（従来は無検査で
    // -1 が byte 要素に格納されていた）。
    if (at && !csImplicitConvertible(at, et)) {
      if (csConstExprConvertible(elemNode, at, et) !== true)
        fail(`初期化子の要素を ${elemTypeText} へ変換できません（CS1950）`, "CompileError");
    } else if (!at && csConstExprConvertible(elemNode, null, et) === false) {
      fail(`初期化子の要素を ${elemTypeText} へ変換できません（CS1950）`, "CompileError");
    }
    // 修正バッチ68（XPARSE-R25-02）：要素位置の配列初期化子
    // （new int[]{"a"} 等）の内側要素にも変換検査を届かせる。
    // 従来は外側の配列型同士の照合だけで、内側の誤値がそのまま
    // 格納されていた（実 csc は CS0029）。
    if (elemNode.k === "array" && elemNode.elemType)
      for (const sub of elemNode.values || []) checkNestedArrayElem(sub, elemNode.elemType);
  };
  const checkNestedArrayElem = (subNode, innerTypeText) => {
    const it = csNormTypeName(innerTypeText);
    if (!it) return;
    if (subNode?.k === "literal" && subNode.value === null) {
      // 修正バッチ69（XPARSE-R26-05）：nullable 基底型は null を受理。
      if (csIsNullableTypeText(innerTypeText)) return;
      if ([...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === it.toLowerCase()))
        fail(`型 'null' を '${innerTypeText}' へ変換できません（CS0029）`, "CompileError");
      return;
    }
    const at = csStaticTypeOfNode(H, subNode, s);
    // 修正バッチ70（XPARSE-R27-02）：ネストした配列要素にも定数式
    // 変換を届かせる（List<byte[]>{ new byte[]{ 5 } } の虚偽拒否）。
    if (at && !csImplicitConvertible(at, it)) {
      if (csConstExprConvertible(subNode, at, it) !== true)
        fail(`型 '${at}' を '${innerTypeText}' へ変換できません（CS0029）`, "CompileError");
    } else if (!at && csConstExprConvertible(subNode, null, it) === false) {
      fail(`型 'int' を '${innerTypeText}' へ変換できません（CS0029）`, "CompileError");
    }
    if (subNode?.k === "array" && subNode.elemType)
      for (const sub2 of subNode.values || []) checkNestedArrayElem(sub2, subNode.elemType);
  };
  const convertInitValue = (v, elemNode, elemTypeText) =>
    csConvertStoredValue(v, csStaticTypeOfNode(H, elemNode, s), elemTypeText);
  const needCapacity = (v) => {
    if (typeof v !== "number" || !Number.isInteger(v))
      fail("容量は整数です", "CompileError");
    if (v < 0) fail("容量が負です", "ArgumentOutOfRangeException");
    return v;
  };
  if (base === "StringBuilder" && !typeArgs) {
    let sb;
    if (values.length === 0) sb = makeStringBuilder("", 16);
    else if (values.length === 1) {
      const v = values[0];
      if (typeof v === "number") sb = makeStringBuilder("", needCapacity(v));
      else if (typeof v === "string" || v === null)
        sb = makeStringBuilder(v ?? "", Math.max(16, (v ?? "").length));
      else if (isUnk(H, v)) {
        // XPATH-R15-01（修正バッチ58）：未確定文字列で構築した
        // StringBuilder は内容が未確定であり、長さは構築時の基底
        // 内容アトム＋具体長の線形式で合成する（従来は未対応で
        // 止まっていた到達形のうち、長さの合成が可能な形）。
        sb = makeStringBuilder("", 16);
        sb.__unk = true;
        // XPATH-R17-02（修正バッチ60）：構築時の内容も部品列として保持
        // する（ToString() の正準形のため）。
        sb.__parts = [v];
        const dec = sbConcatDecompose(H, v);
        if (dec && dec.base) {
          sb.__lenBase = dec.base;
          sb.__lenOffset = dec.len;
          sbRefreshLength(sb);
        } else {
          sb.Length = derivedUnknown("未確定の StringBuilder の長さ", v);
        }
        sb.Capacity = derivedUnknown("未確定の StringBuilder の容量", v);
      }
      else return null;
    } else if (values.length === 2) {
      const [v, cap] = values;
      if (!(typeof v === "string" || v === null) || typeof cap !== "number") return null;
      const text = v ?? "";
      sb = makeStringBuilder(text, Math.max(needCapacity(cap), text.length));
    } else if (values.length === 4) {
      const [v, start, len, cap] = values;
      if (typeof v !== "string" || ![start, len, cap].every((x) => Number.isInteger(x))) return null;
      if (start < 0 || len < 0 || start + len > v.length)
        fail("StringBuilder の部分文字列の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
      if (cap < 0) fail("容量が負です", "ArgumentOutOfRangeException");
      const text = v.slice(start, start + len);
      sb = makeStringBuilder(text, Math.max(cap, text.length));
    } else return null;
    if (initNodes.length) unsupported("StringBuilder の初期化子");
    return { handled: true, value: sb };
  }
  // === 拡張フェーズ3 ブロックY2（C#）：CultureInfo のコンストラクタ ===
  if (base === "CultureInfo" && !typeArgs) {
    if (values.length === 1 && typeof values[0] === "string")
      return { handled: true, value: cultureFromName(values[0], fail, unsupported) };
    if (values.length === 0)
      unsupported("CultureInfo の引数なし生成（カルチャ名が必要です）");
    return null;
  }
  if (!typeArgs) return null;
  const collArg = (v) => {
    const items = collectionItems(v);
    if (items === null) fail("コンストラクタの引数はコレクションです", "CompileError");
    return items;
  };
  // 修正バッチ65（XPARSE-R22-03）：IEnumerable<T> を取るコレク
  // ションコンストラクタの引数も、要素型の変換が存在しなけれ
  // ば実 csc が CS1503 で拒否する（new List<int>(string[])）。
  // 従来は無検査で、型の違う要素がそのまま入っていた。共変が
  // 効くのは参照型要素から object 要素への場合だけ（値型要素
  // の IEnumerable 共変は存在しない）。
  const ctorCollectionArgIncompat = (targetElem) => {
    const argNode = (node.args || [])[0];
    if (!argNode) return false;
    let srcElem = null;
    if (argNode.k === "array") srcElem = argNode.elemType || null;
    else if (argNode.k === "construct") {
      const nm = String(argNode.name || "");
      if (nm.endsWith("]")) srcElem = nm.slice(0, nm.lastIndexOf("[")).replace(/\[\s*\]$/, "") || null;
      else srcElem = elemTypeOfTypeText(nm);
    } else {
      const t = exprStaticType({ typeOf: H.typeOf, callName: H.callName }, argNode, s);
      if (t) {
        const ts = String(t).replace(/^System\./, "");
        srcElem = ts === "string" ? "char" : elemTypeOfTypeText(ts);
      }
    }
    if (!srcElem) return false;
    const te = String(targetElem).replace(/^System\./, "");
    if (srcElem === te) return false;
    if (te === "object" && (srcElem === "string" || srcElem.endsWith("]") || parseGenericTypeText(srcElem))) return false;
    return true;
  };
  const checkCtorCollectionArg = (targetElem) => {
    if (ctorCollectionArgIncompat(targetElem))
      fail(`コンストラクタの引数を IEnumerable<${targetElem}> へ変換できません（CS1503）`, "CompileError");
  };
  // CFAM-CS-R17-01（修正バッチ60）：引数コレクションの「個数」が未確定
  // かどうか。要素の未確定とは別軸で、実体化されたコレクション値
  // （Range(0, n) から作った List 変数・ネストしたコンストラクタ結果
  // 等）は __unkColl／未確定の Count を持ちながら物理要素は空〜部分
  // 的であり、collectionItems の要素列だけを見ると空コレクションへ
  // 具体化してしまう（Count 0 の捏造）。個数が未確定なソースから
  // 構築した結果は、要素を引き継いだ上で状態を未確定にする。
  const collCountUnknown = (v) => {
    if (!v || typeof v !== "object") return false;
    if (v.__unkColl) return true;
    if (Array.isArray(v) && (isUnk(H, v.Count) || isUnk(H, v.Length))) return true;
    if (v.__adv === "ReadOnlyList") return collCountUnknown(v.__src);
    return false;
  };
  if (base === "List" && typeArgs.length === 1) {
    const sys = aliasToSys(typeArgs[0]);
    let list;
    if (values.length === 0) list = makeList([], sys);
    else if (values.length === 1) {
      const v = values[0];
      if (typeof v === "number") {
        list = makeList([], sys);
        list.Capacity = needCapacity(v);
      } else if (isUnk(H, v)) {
        // CFAM-CS-R16-11（修正バッチ59）：未確定を含むシーケンス
        // （Range(0, n) や述語結果が定まらない Where 等）はコレク
        // ションでないと判定せず、未確定状態のコレクションとして
        // 構築する（虚偽原因の CompileError で止めない）。
        checkCtorCollectionArg(typeArgs[0]);
        list = makeList([], sys);
        markCollUnknown(H, list, v);
      } else {
        checkCtorCollectionArg(typeArgs[0]);
        list = makeList(collArg(v), sys);
        // CFAM-CS-R17-01（修正バッチ60）：実体コレクションでも個数
        // 自体が未確定なら、その個数の未確定を結果へ引き継ぐ。
        if (collCountUnknown(v)) markCollUnknown(H, list, v);
      }
    } else return null;
    for (const n of initNodes) {
      if (n.k === "dictPair" || n.k === "dictIndexPair")
        fail("この初期化子の要素の形は未対応です（辞書形式の要素は Dictionary 専用です）", "CompileError");
      checkInitElem(n, typeArgs[0]);
      growListInPlace(list);
      list.push(convertInitValue(readInit(n), n, typeArgs[0]));
      // 個数未確定の状態では初期化子の追加後も Count を実数へ戻さない。
      syncCollection(list);
    }
    return { handled: true, value: list };
  }
  if (base === "HashSet" && typeArgs.length === 1) {
    const sys = aliasToSys(typeArgs[0]);
    let items = [];
    let srcUnk = false;
    if (values.length === 1) {
      if (isUnk(H, values[0])) { checkCtorCollectionArg(typeArgs[0]); srcUnk = true; } // R16-11（List と同根）
      else if (typeof values[0] !== "number") { checkCtorCollectionArg(typeArgs[0]); items = collArg(values[0]); if (collCountUnknown(values[0])) srcUnk = true; } // R17-01：個数未確定の実体コレクション
      else needCapacity(values[0]);
    } else if (values.length > 1) return null;
    for (const n of initNodes) {
      if (n.k === "dictPair" || n.k === "dictIndexPair")
        fail("この初期化子の要素の形は未対応です（辞書形式の要素は Dictionary 専用です）", "CompileError");
      checkInitElem(n, typeArgs[0]);
      items.push(convertInitValue(readInit(n), n, typeArgs[0]));
    }
    // CFAM-CS-R15-02（修正バッチ58）：HashSet コンストラクタの
    // 重複排除も、要素数が確定しない場合は状態を未確定にする。
    const hsNew = makeHashSet(items, sys);
    if (srcUnk) markCollUnknown(H, hsNew, values[0]);
    else if (dedupCountIndeterminate(H, hsNew)) markCollUnknown(H, hsNew, items);
    return { handled: true, value: hsNew };
  }
  if (base === "Queue" && typeArgs.length === 1) {
    const sys = aliasToSys(typeArgs[0]);
    let items = [];
    let srcUnk = false;
    if (values.length === 1) {
      if (isUnk(H, values[0])) { checkCtorCollectionArg(typeArgs[0]); srcUnk = true; } // R16-11（List と同根）
      else if (typeof values[0] !== "number") { checkCtorCollectionArg(typeArgs[0]); items = collArg(values[0]); if (collCountUnknown(values[0])) srcUnk = true; } // R17-01
      else needCapacity(values[0]);
    } else if (values.length > 1) return null;
    if (initNodes.length)
      fail("Queue<T> はコレクション初期化子を使えません（Add メソッドがありません）", "CompileError");
    const qNew = makeQueue(items, sys);
    if (srcUnk) markCollUnknown(H, qNew, values[0]);
    return { handled: true, value: qNew };
  }
  if (base === "Stack" && typeArgs.length === 1) {
    const sys = aliasToSys(typeArgs[0]);
    let items = [];
    let srcUnk = false;
    if (values.length === 1) {
      if (isUnk(H, values[0])) { checkCtorCollectionArg(typeArgs[0]); srcUnk = true; } // R16-11（List と同根）
      else if (typeof values[0] !== "number") { checkCtorCollectionArg(typeArgs[0]); items = collArg(values[0]); if (collCountUnknown(values[0])) srcUnk = true; } // R17-01
      else needCapacity(values[0]);
    } else if (values.length > 1) return null;
    if (initNodes.length)
      fail("Stack<T> はコレクション初期化子を使えません（Add メソッドがありません）", "CompileError");
    const stNew = makeStack([...items].reverse(), sys);
    if (srcUnk) markCollUnknown(H, stNew, values[0]);
    return { handled: true, value: stNew };
  }
  if (base === "Dictionary" && typeArgs.length === 2) {
    const dict = makeDictionary(typeArgs[0], typeArgs[1]);
    const presetCap = (count) => { dict.__cap = count === 0 ? 0 : hashGetPrime(count); };
    // CFAM-CS-R16-02／03（修正バッチ59）：未確定キーを含む構築は
    // 状態を未確定にする。従来は初期化子が未確定キーを「既存キー
    // と相異なる」ものとして具体処理し（重複キー例外の抑圧・
    // インデックス形式の上書き漏れ）、コピー構築は未確定キーで
    // 登録された要素を脱落させていた（Add 側の是正と同根）。
    let sawUnkKey = false;
    let srcCountUnk = false; // R17-01：個数未確定の KeyValuePair 列からの構築
    if (values.length === 1) {
      const v = values[0];
      if (typeof v === "number") {
        const cap = needCapacity(v);
        dict.__cap = cap === 0 ? 0 : hashGetPrime(cap);
      } else if (isUnk(H, v)) {
        markDictUnknown(H, dict, v);
        return { handled: true, value: dict };
      } else if (v?.__adv === "Dictionary") {
        const entries = dictEntries(v);
        presetCap(entries.length);
        for (const e of entries) { if (isUnk(H, e.Key)) sawUnkKey = true; dictPut(dict, e.Key, e.Value, fail, "set"); }
        if (v.__unkColl) sawUnkKey = true;
      } else if (Array.isArray(v)) {
        const items = collectionItems(v);
        if (collCountUnknown(v)) srcCountUnk = true;
        presetCap(items.length);
        for (const e of items) {
          if (e?.__adv !== "KeyValuePair")
            fail("Dictionary のコンストラクタの引数は KeyValuePair のコレクションです", "CompileError");
          if (isUnk(H, e.Key)) sawUnkKey = true;
          dictPut(dict, e.Key, e.Value, fail, "add");
        }
      } else return null;
    } else if (values.length > 1) return null;
    for (const n of initNodes) {
      if (n.k === "dictPair") { checkInitElem(n.key, typeArgs[0]); checkInitElem(n.value, typeArgs[1]); const k = convertInitValue(api.read(n.key, s), n.key, typeArgs[0]); if (isUnk(H, k)) sawUnkKey = true; dictPut(dict, k, convertInitValue(api.read(n.value, s), n.value, typeArgs[1]), fail, "add"); }
      else if (n.k === "dictIndexPair") { checkInitElem(n.key, typeArgs[0]); checkInitElem(n.value, typeArgs[1]); const k = convertInitValue(api.read(n.key, s), n.key, typeArgs[0]); if (isUnk(H, k)) sawUnkKey = true; dictPut(dict, k, convertInitValue(api.read(n.value, s), n.value, typeArgs[1]), fail, "set"); }
      else fail("Dictionary の初期化子の要素の形が正しくありません", "CompileError");
    }
    // エントリが1件だけなら未確定キーでも要素数は決定的に正しい
    // ため具体化してよい。2件以上では重複・上書きが起こり得る。
    if (sawUnkKey && dictEntries(dict).length >= 2) markDictUnknown(H, dict, dict);
    // R17-01：ソース列の個数自体が未確定なら、登録できた件数に
    // かかわらず要素数は未確定（物理要素が空でも実要素が存在し得る）。
    else if (srcCountUnk) markDictUnknown(H, dict, dict);
    return { handled: true, value: dict };
  }
  return null;
}
// === 拡張フェーズ2 ブロックX7（C#）：new 式の高度構築（ここまで） ===
// === 拡張フェーズ2 ブロックX7（C#）：添字の高度読み書き（ここから） ===
// Dictionary の添字（キー）と StringBuilder の Chars、ReadOnlyList の
// 添字を c-family の添字経路から委譲で処理する。Queue／Stack は
// インデクサを持たないため、その事実を名指して止める（配列として
// 誤って読ませない）。
export function advancedIndexRead(value, indexNode, indexValue, H) {
  const fail = H.fail;
  const kind = value?.__adv;
  if (kind === "Dictionary") {
    if (indexValue === null || indexValue === undefined)
      fail("キーが null です", "ArgumentNullException");
    // 修正バッチ77（XF2-XSEM-01 の格納変換の対）：キー型へ変換可能
    // な添字（char→int 等）は、メソッド側の検索引数変換
    // （csSearchArgValue）と同水準に変換してから照合する。セッター
    // 側が変換後のキーで格納するため、読み取り側も変換しないと
    // 正当なキーが見つからない。型不一致の添字は変換せず従来どおり
    // 実行時照合へ進める（ゲッターの段階差＝候補 UC-XF2-XSEM-02 は
    // 保持し、ここでは帰属を変えない）。
    if (H.s && H.typeOf && indexNode) {
      const keyT = value.__keyAlias || "object";
      const kt = csStaticTypeOfNode(H, indexNode, H.s);
      if (kt) {
        if (csImplicitConvertible(kt, keyT))
          indexValue = csConvertStoredValue(indexValue, kt, keyT);
      } else {
        const typedK = csConstIntTyped(indexNode);
        if (typedK && csConstExprConvertible(indexNode, null, keyT) === true)
          indexValue = csConvertStoredValue(indexValue, typedK.t, keyT);
      }
    }
    // 修正バッチ59（R16-02 同根）：状態自体が未確定の辞書の添字
    // 読みは、未確定キーの上書き可能性を切り分けられないため
    // 伝播させる（searchColl の確定一致で具体値を捏造しない）。
    if (value.__unkColl) return { handled: true, value: derivedUnknown("未確定のキーを含む辞書の値", value) };
    // XSEM-R14-02 同根（修正バッチ57）：未確定のキー・既存キーは
    // 「キーが存在しません」へ化かさず伝播させる。
    const sr = searchColl(H, dictEntries(value).map((e) => e.Key), indexValue);
    if (sr.unknown) return { handled: true, value: H.unknown("未確定のキーによる値") };
    if (sr.index < 0) fail("キーが辞書に存在しません", "KeyNotFoundException");
    return { handled: true, value: dictEntries(value)[sr.index].Value };
  }
  if (kind === "StringBuilder") {
    // XSEM-R14-05（修正バッチ57）：未確定の添字は「整数でなければ
    // なりません」の虚偽原因で止めず、取得側と同じ正直な文言で
    // 停止する。
    if (indexValue?.kind === "unknown") fail("未確定の添字によるメモリ参照は未対応です", "未対応");
    // 修正バッチ59（R16-08 同根の隣接表面）：内容が未確定の
    // StringBuilder の Chars 読みは、具体部分の長さで範囲外を
    // 捏造せず伝播させる。
    if (value.__unk) return { handled: true, value: derivedUnknown("未確定の内容の文字", value) };
    if (!Number.isInteger(indexValue))
      fail("添字は整数型でなければなりません", "CompileError");
    if (indexValue < 0 || indexValue >= value.__str.length)
      fail("インデックスが範囲外です", "IndexOutOfRangeException");
    return { handled: true, value: value.__str[indexValue] };
  }
  if (kind === "Queue" || kind === "Stack")
    fail(`${kind}<T> にはインデクサがありません`, "CompileError");
  // CFAM-CS-R17-01 スイープ派生（修正バッチ60）：個数が未確定の
  // List の添字読みは、物理要素数（未確定シーケンスから構築した
  // 場合は 0）で範囲外を捏造せず未確定の要素として伝播させる。
  // 負の添字は個数によらず決定的に範囲外のため従来どおり止める。
  // 通常の List は null を返して従来経路（範囲検査＋要素読み）へ委ねる。
  if (kind === "List") {
    if (!value.__unkColl) return null;
    if (Number.isInteger(indexValue) && indexValue < 0)
      fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
    return { handled: true, value: derivedUnknown("未確定のコレクションの要素", value) };
  }
  // === 拡張フェーズ3 ブロックY2（C#）：Lookup のインデクサ ===
  // 実 .NET の ILookup インデクサは、キーが無ければ例外ではなく
  // 空のシーケンスを返す（実測：ToLookup 後に無いキーで要素数 0）。
  if (kind === "Lookup") {
    const g = value.__groups.find((gr) => valueEquals(gr.Key, indexValue));
    return { handled: true, value: withElemSys(g ? [...g.__items] : [], value.__elemSys) };
  }
  if (kind === "ReadOnlyList") {
    if (!Number.isInteger(indexValue))
      fail("添字は整数型でなければなりません", "CompileError");
    // R17-01 スイープ派生：ラップ先の個数が未確定なら範囲外を捏造しない。
    if (value.__src?.__unkColl && indexValue >= 0)
      return { handled: true, value: derivedUnknown("未確定のコレクションの要素", value.__src) };
    if (indexValue < 0 || indexValue >= value.__src.length)
      fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
    return { handled: true, value: value.__src[indexValue] };
  }
  return null;
}
// 修正バッチ82（VGCS-F7-01／xsem 残差）：indexer への ++・-- の格納値。
// 実 Roslyn csc 8.0.428 実測：sub-int 型（byte／sbyte／short／ushort）の
// ++・-- は要素型の幅で折り返す（byte 255++→0、sbyte -128--→127 等）、
// char の ++・-- は文字コード±1 を文字へ戻す（'a'++→'b'）。従来は
// List 引継ぎ格納・Dictionary 格納とも、計算値（数値）をそのまま保存
// していたため、List／Dictionary の sub-int 境界で折り返しが無く
// （"256"／"-129" 等の誤値）、char は数値のまま読み戻され "98" と
// 表示されていた。複合代入は compoundStoredValue が同じ変換を担い
// 一致していた。値ノードが pre／post の場合だけ、要素型への
// キャストバック（幅折り返し／文字化）を適用する。通常代入・複合
// 代入の値には触れない。
function csIncDecStoredValue(newValue, valueNode, elemText) {
  if (!valueNode || (valueNode.k !== "pre" && valueNode.k !== "post")) return newValue;
  if (typeof newValue !== "number" || !Number.isFinite(newValue)) return newValue;
  const en = csNormTypeName(elemText);
  if (!en) return newValue;
  if (en === "char") return String.fromCharCode(csConstWrapValue(Math.trunc(newValue), "char"));
  if (CS_CONST_TYPE_WIDTH[en]) return csConstWrapValue(Math.trunc(newValue), en);
  return newValue;
}
export function advancedIndexWrite(value, indexNode, indexValue, newValue, H) {
  const fail = H.fail;
  const kind = value?.__adv;
  // 修正バッチ71（XPARSE-R28-04）：List／Dictionary 添字への複合代入
  // にも変換意味論を届かせる。従来は複合代入の書き込み経路に定数
  // 検査もキャストバックも無く、格納できない値（byte 要素への
  // 305／260）がそのまま保持・表示されていた（値の捏造）。実 csc
  // の規則：定数の右辺は定数式変換が成立しなければ CS0031／
  // CS0266、結果は対象型へのキャストバックで折り返す（250+10→4）。
  // 戻り値：対象要素型が整数系なら折り返し後の格納値、それ以外は
  // undefined（従来経路へ委ねる）。
  const compoundStoredValue = (elemText) => {
    const elemN = csNormTypeName(elemText);
    if (!elemN) return undefined;
    // 修正バッチ73（XPARSE-B-R30-01／02）：浮動小数点・decimal 対象も
    // 複合代入の検査・格納をここで担う。従来は整数系の幅表に無い型が
    // undefined で素通りし、List 経路は汎用 cast（型名が List<T> の
    // まま整数化）で結果が切り捨てられ（R30-01：List<double> への
    // += 1.5 が 6）、Dictionary 経路は無検査で dictPut され、float／
    // decimal 対象×double 右辺の拒否が欠落し、List<decimal> への
    // decimal 右辺は汎用 cast の「数値型が一致しません」で虚偽拒否
    // されていた（R30-02）。実 csc（dotnet 8.0.428、対象型×右辺型×
    // 位置〈List／Dictionary／配列／スカラー〉の全格子実測）：
    // float×double は CS0266、decimal と float／double の混合は
    // どちらの向きも CS0019（演算子自体が存在しない）、浮動小数点・
    // decimal 対象への &／|／^ 複合代入も CS0019。受理形の格納は
    // float は単精度へ丸め、double／decimal は計算値そのまま。
    if (elemN === "float" || elemN === "double" || elemN === "decimal") {
      if (H.compoundOp !== "<<=" && H.compoundOp !== ">>=") {
        const opBase = H.compoundOp.slice(0, -1);
        const checkFpRhs = (node) => {
          if (!node || typeof node !== "object") return;
          if (node.k === "ternary") {
            checkFpRhs(node.then);
            checkFpRhs(node.els);
            return;
          }
          const src = csNormTypeName(csStaticTypeOfNode(H, node, H.s)) || null;
          if (!src) return; // 静的型が解決できない形は断定しない
          if (
            (elemN === "decimal" && (src === "float" || src === "double")) ||
            (src === "decimal" && elemN !== "decimal")
          )
            fail(
              `演算子 '${opBase}' は '${elemN}' と '${src}' には適用できません（CS0019）`,
              "CompileError",
            );
          if (opBase === "&" || opBase === "|" || opBase === "^")
            fail(
              `演算子 '${opBase}' は '${elemN}' には適用できません（CS0019）`,
              "CompileError",
            );
          if (csImplicitConvertible(src, elemN)) return;
          fail(
            `複合代入では ${src} から ${elemText} への暗黙の変換はできません（CS0266）`,
            "CompileError",
          );
        };
        checkFpRhs(H.valueNode);
      }
      return elemN === "float" && typeof newValue === "number"
        ? Math.fround(newValue)
        : newValue;
    }
    if (!CS_CONST_TYPE_WIDTH[elemN]) return undefined;
    const typed = csConstIntTyped(H.valueNode);
    if (typed && CS_CONST_EXPR_TARGETS[elemN]) {
      if (typed.t === "long" && elemN !== "ulong")
        fail(`型 'long' を '${elemText}' へ変換できません（CS0266）`, "CompileError");
      if (typed.t === "int" || (typed.t === "long" && elemN === "ulong")) {
        const [cMin, cMax] = CS_CONST_EXPR_TARGETS[elemN];
        if (typed.v < cMin || typed.v > cMax)
          fail(`定数値 '${typed.v}' を '${elemText}' へ変換できません（CS0031）`, "CompileError");
      }
    }
    // 修正バッチ72（XPARSE-B-R29-01）：右辺の型の一般形に対する
    // 許容性検査。バッチ71の検査は定数整数式（int／long リテラル形）
    // だけを見ており、char／uint 等の右辺（リテラル・変数・キャスト・
    // 二項式・三項の分岐を含む一般形）が素通りして誤値で受理されて
    // いた（実 csc は CS0266）。実 csc の規則（dotnet 8.0.428 実測）：
    // 複合代入が受理されるのは、右辺の型から対象型への暗黙変換が
    // 存在する場合（同一型・拡大変換。char→byte／short、uint→byte、
    // int→char、sbyte→byte 等は存在しない）と、int 定数式→狭型の
    // 定数式変換（範囲内のみ。範囲外は CS0031）、long 定数→ulong
    // （非負のみ。上の既存ブロックが担う）に限る。シフト複合代入の
    // 右辺はカウントであり対象外（スカラー経路と同じ規則）。
    if (H.compoundOp !== "<<=" && H.compoundOp !== ">>=") {
      const checkCompoundRhs = (node) => {
        if (!node || typeof node !== "object") return;
        if (node.k === "ternary") {
          checkCompoundRhs(node.then);
          checkCompoundRhs(node.els);
          return;
        }
        const typedR = csConstIntTyped(node);
        const src =
          csNormTypeName(csStaticTypeOfNode(H, node, H.s)) || typedR?.t || null;
        if (!src) return; // 静的型が解決できない形は断定しない
        if (typedR && src === "int") {
          // int 定数式：定数式変換の対象型は範囲判定（CS0031 は
          // 既存ブロックが先に担うため、ここでは受理だけを返す）。
          if (CS_CONST_EXPR_TARGETS[elemN]) return;
          if (csImplicitConvertible(src, elemN)) return;
          fail(
            `複合代入では ${src} から ${elemText} への暗黙の変換はできません（CS0266）`,
            "CompileError",
          );
        }
        if (typedR && src === "long" && elemN === "ulong") return; // 既存ブロックが範囲を担う
        if (csImplicitConvertible(src, elemN)) return;
        fail(
          `複合代入では ${src} から ${elemText} への暗黙の変換はできません（CS0266）`,
          "CompileError",
        );
      };
      checkCompoundRhs(H.valueNode);
    }
    if (typeof newValue !== "number" || !Number.isFinite(newValue)) return newValue;
    const wrapped = csConstWrapValue(Math.trunc(newValue), elemN);
    return elemN === "char" ? String.fromCharCode(wrapped) : wrapped;
  };
  // R17-01 スイープ派生（修正バッチ60）：個数が未確定の List への
  // 添字書き込みは、物理要素数で範囲外を捏造せず受理する（状態は
  // 元々未確定であり、書き込みで具体化しない）。負の添字は決定的
  // に範囲外。通常の List は false を返して従来経路へ委ねる。
  if (kind === "List") {
    // G04-R29-03 是正（修正バッチ72）：実 .NET の List 添字セッタは版数を
    // 上げるため、foreach 中の添字代入も次の MoveNext で例外になる。
    bumpEnumVer(value);
    // 修正バッチ71（XPARSE-R28-04）：複合代入は定数検査＋折り返し
    // 格納をここで行う（通常代入の検査ブロックより前に処理する）。
    if (H.compoundOp && H.valueNode && value.__elem) {
      // 修正バッチ82（VGCS-F7-02／VGCS-F7-03 内包）：List 要素への
      // TimeSpan／DateTime 複合代入。compoundStoredValue は対象外
      // （undefined）で、従来は従来 cast 経路へ落ち「数値型が一致し
      // ません」で虚偽拒否されていた（Dictionary／配列／ローカルは
      // 一致。実 Roslyn csc 8.0.428 実測）。受理形は、TimeSpan 要素
      // への ±TimeSpan と ×÷数値（decimal を除く）、DateTime 要素
      // への ±TimeSpan のみ（二項演算の評価は通過済みで、結果値は
      // そのまま格納する。Dictionary の dictPut 委ねと同規則）。
      // 右辺の静的型が受理形に合わない形（TimeSpan への += int、
      // DateTime への *= 等）は従来の停止へ委ねる。
      const elemAliasC = sysToAlias(value.__elem);
      const enC = elemAliasC ? csNormTypeName(elemAliasC) : null;
      if ((enC === "timeSpan" || enC === "dateTime") && !value.__unkColl && !(newValue?.kind === "unknown")) {
        const rhsT = csNormTypeName(csStaticTypeOfNode(H, H.valueNode, H.s));
        const baseOpC = H.compoundOp.slice(0, -1);
        // TimeSpan /= TimeSpan の結果は double であり、要素型へは
        // 変換できない（実 csc CS0029）。二項演算自体は成功するため、
        // 従来は double がそのまま格納される虚偽受理だった（後続の
        // .Days 読みで初めて止まる形のみ両者停止に見えていた）。
        if (enC === "timeSpan" && baseOpC === "/" && rhsT === "timeSpan")
          fail(`型 'double' を '${elemAliasC}' へ変換できません（CS0029）`, "CompileError");
        let okC = false;
        if (enC === "timeSpan") {
          if ((baseOpC === "+" || baseOpC === "-") && rhsT === "timeSpan") okC = true;
          if (
            (baseOpC === "*" || baseOpC === "/") &&
            !!rhsT &&
            ["sbyte", "byte", "short", "ushort", "char", "int", "uint", "long", "ulong", "float", "double"].includes(rhsT)
          )
            okC = true;
        } else if ((baseOpC === "+" || baseOpC === "-") && rhsT === "timeSpan") okC = true;
        if (okC) {
          if (Number.isInteger(indexValue) && indexValue >= 0 && indexValue < value.length)
            value[indexValue] = newValue;
          return true;
        }
      }
      const stored = compoundStoredValue(sysToAlias(value.__elem));
      if (stored !== undefined) {
        newValue = stored;
        if (!value.__unkColl) {
          if (Number.isInteger(indexValue) && indexValue >= 0 && indexValue < value.length)
            value[indexValue] = newValue;
          return true;
        }
      }
    }
    // 修正バッチ70（XPARSE-R27-02 列挙派生）：List 添字代入の値にも
    // 定数範囲検査を届かせる。従来は従来経路の型検査（文字列等は
    // 止まる）だけで、範囲外の int 定数（byte 要素への 300／-1）が
    // そのまま格納・表示されていた（値の捏造）。範囲内の定数式
    // 変換は従来経路が受理するため、範囲外の場合だけここで止める。
    if (H.valueNode && !H.compoundOp && value.__elem) {
      const elemAliasL = sysToAlias(value.__elem);
      if (elemAliasL && csConstExprConvertible(H.valueNode, csStaticTypeOfNode(H, H.valueNode, H.s), elemAliasL) === false) {
        // 修正バッチ78 G06FIX：帰属コードを実 csc の格子実測で
        // 出し分ける。従来は一律 CS0029 で、int 定数式の範囲外
        // （byte への 300 等）も CS0029 になっていたが、実
        // Roslyn csc 8.0.428 は CS0031 を返し、long／uint／char
        // 定数は CS0266 を返す（csConstFailCode）。
        const codeL = csConstFailCode(H.valueNode, csStaticTypeOfNode(H, H.valueNode, H.s), elemAliasL);
        if (codeL === "CS0031") {
          // 定数条件の三項は選択分岐へ畳んで値を取り出す。
          const foldV = (n) =>
            n?.k === "ternary" && n.test?.k === "literal" && typeof n.test.value === "boolean"
              ? foldV(n.test.value ? n.then : n.els)
              : csConstIntTyped(n)?.v;
          fail(`定数値 '${foldV(H.valueNode)}' を '${elemAliasL}' へ変換できません（CS0031）`, "CompileError");
        }
        const srcL = csConstIntTyped(H.valueNode)?.t || csStaticTypeOfNode(H, H.valueNode, H.s) || "int";
        fail(`型 '${srcL}' を '${elemAliasL}' へ変換できません（${codeL}）`, "CompileError");
      }
    }
    // 修正バッチ78（XF3-XSEM-01）：List の indexer セッターにも、
    // バッチ77で Dictionary セッターへ接続したのと同水準の値型
    // 検査を展開する。従来は通常の List が従来経路へ委ねられ、
    // 汎用 cast が型不一致の値を変換・切捨てして格納していた
    // （List<string> への int／double／char が無言受理され "5"／
    // "1"／"99" と読み戻される。実 Roslyn csc 8.0.428 実測では
    // 全て CS0029。List<int> への double／long も切捨て受理され
    // ていたが実物は CS0266）。規則は Dictionary 値側と同一：
    // 値ノードの静的型から要素型への暗黙変換が無く定数式変換も
    // 成立しなければ停止する。帰属コードは実測に合わせ、明示
    // 変換が存在する数値系同士は CS0266、それ以外は CS0029、
    // null リテラル→値型要素は CS0037 とする。複合代入は対象外
    // （従来経路のまま。List<string> 要素への複合代入の受理欠け
    // は候補 UC-XF3-XSEM-01 として保持）。
    if (H.valueNode && !H.compoundOp && value.__elem) {
      const elemAlias = sysToAlias(value.__elem);
      if (elemAlias) {
        if (H.valueNode.k === "literal" && H.valueNode.value === null) {
          // 修正バッチ80（XSEM 新規2）：値型判定を大小無視にする
          // （csIsValueTypeName）。従来は "dateTime" が集合の
          // "DateTime" と一致せず、List<DateTime>／<TimeSpan> への
          // null が無言受理されていた（実 csc は CS0037）。
          if (csIsValueTypeName(elemAlias))
            fail(`null を '${elemAlias}' へ変換できません（CS0037：null 非許容の値型です）`, "CompileError");
        } else {
          const vt = csStaticTypeOfNode(H, H.valueNode, H.s);
          if (vt && !csImplicitConvertible(vt, elemAlias) && csConstExprConvertible(H.valueNode, vt, elemAlias) !== true)
            fail(
              `型 '${vt}' を '${elemAlias}' へ変換できません（${csSetterFailCode(H.valueNode, vt, elemAlias)}）`,
              "CompileError",
            );
          else if (!vt) {
            // 修正バッチ78 G06FIX：静的型が解決できない定数式
            // （単項符号付きリテラル等）は、式の自然な型で同じ
            // 判定を行う。従来はこの形が素通りし、List<char>
            // への -1 が虚偽受理されていた（実 csc は CS0266。
            // 定数式変換の対象型では上の定数検査が先に担う）。
            const typedF = csConstIntTyped(H.valueNode);
            if (typedF && !csImplicitConvertible(typedF.t, elemAlias) && csConstExprConvertible(H.valueNode, typedF.t, elemAlias) !== true)
              fail(
                `型 '${typedF.t}' を '${elemAlias}' へ変換できません（${csExplicitConvCode(typedF.t, elemAlias)}）`,
                "CompileError",
              );
          }
        }
      }
    }
    // 修正バッチ79（XSEM・共通根是正）：通常の List の格納もここで
    // 担う。従来は false を返して従来 cast 格納経路へ委ねていたが、
    // その経路は数値前提の cast で、(1) string／bool 等の非数値の
    // 正当値を「数値型が一致しません」で虚偽拒否し、(2) double／
    // float の小数部を切り捨て、(3) uint（3000000000u）／ushort
    // （40000 等）／decimal の正当値を符号付き範囲や汎用文言で
    // 虚偽停止していた（F4 送り(1)(2) と格子・List 面）。上の型
    // 検査を通過した値は、要素型への正規の変換（char→数値の
    // 文字コード化、float の単精度丸め）だけを適用してそのまま
    // 保存する。対象外の要素型（列挙・DateTime 等）と範囲外添字・
    // 未確定値は従来経路へ委ねる（範囲外の帰属は従来どおり
    // ArgumentOutOfRangeException）。
    if (!value.__unkColl && H.valueNode && !H.compoundOp && value.__elem) {
      const elemAliasS = sysToAlias(value.__elem);
      const enS = elemAliasS ? csNormTypeName(elemAliasS) : null;
      // 修正バッチ80（XSEM (16)）：引継ぎ対象に DateTime／TimeSpan
      // 要素型を加える。従来は対象外として従来 cast 経路へ委ねられ、
      // その経路が「型 'DateTime' を 'List<DateTime>' へ変換できま
      // せん（CS0029）」と虚偽拒否していた（実 csc は受理・値一致。
      // Dictionary 値セッターと配列要素は従来から受理できていた）。
      // 上の型検査（不一致は CS0029 等で停止）を通過した値だけが
      // ここへ届き、格納変換は同型のため値をそのまま保持する。
      const takeover =
        !!enS &&
        (CS_NUMERIC_ALIASES.has(enS) || enS === "char" || enS === "bool" || enS === "string" || enS === "object" || enS === "dateTime" || enS === "timeSpan");
      if (
        takeover &&
        Number.isInteger(indexValue) &&
        indexValue >= 0 &&
        indexValue < value.length &&
        !(newValue?.kind === "unknown")
      ) {
        let stored = csConvertStoredValue(
          newValue,
          csStaticTypeOfNode(H, H.valueNode, H.s),
          elemAliasS,
        );
        // 修正バッチ82（VGCS-F7-01／xsem 残差）：++/-- の場合は要素型
        // へのキャストバック（sub-int の幅折り返し／char の文字化）
        // を適用する。通常代入では値ノードが pre／post でないため不変。
        stored = csIncDecStoredValue(stored, H.valueNode, elemAliasS);
        if (enS === "float" && typeof stored === "number") stored = Math.fround(stored);
        value[indexValue] = stored;
        return true;
      }
    }
    if (!value.__unkColl) return false;
    // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換を適用する。
    if (H.valueNode)
      newValue = csConvertStoredValue(newValue, csStaticTypeOfNode(H, H.valueNode, H.s), sysToAlias(value.__elem));
    if (Number.isInteger(indexValue) && indexValue < 0)
      fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
    if (Number.isInteger(indexValue) && indexValue < value.length)
      value[indexValue] = newValue;
    return true;
  }
  if (kind === "Dictionary") {
    // 修正バッチ77（XF2-XSEM-01）：indexer セッターのキー型検査を
    // メソッド側（Remove／ContainsKey／TryGetValue は
    // advancedElemArgIncompat で CS1503）と同水準に接続する。従来は
    // セッターだけが無検査で、型不一致キーが無言で実挿入されていた
    // （dict[1] = 5; が受理され Count が増え foreach にキーが出現。
    // 実 Roslyn csc 8.0.428 の2経路＝csc.dll 直接／dotnet build で
    // CS1503 を実測）。規則はメソッド側と同一：キーノードの静的型
    // からキー型への暗黙変換が無く、定数式変換も成立しなければ
    // CS1503。null リテラルはキー型が非 nullable 値型の場合だけ
    // CS1503 とし、参照型キーでは従来どおり dictPut の実行時
    // ArgumentNullException に委ねる（実 csc も受理し実行時停止）。
    // 複合代入形（dict[1] += 5）も実測 CS1503 のため、複合代入の
    // 処理より前に検査する。受理したキーは値側と同様に格納変換
    // （char→int 等）を適用してから格納する。
    let keyValue = indexValue;
    if (indexNode) {
      const keyT = value.__keyAlias || "object";
      const keyTN = csNormTypeName(keyT);
      if (indexNode.k === "literal" && indexNode.value === null) {
        // 修正バッチ80（XSEM 新規2 と同根）：キー型の値型判定も
        // 大小無視にする（DateTime キーへの null が素通りしていた）。
        if (keyTN && csIsValueTypeName(keyT) && !csIsNullableTypeText(keyT))
          fail(`引数を Dictionary のキー型 '${keyT}' へ変換できません（CS1503）`, "CompileError");
      } else {
        const kt = csStaticTypeOfNode(H, indexNode, H.s);
        if (kt) {
          if (!csImplicitConvertible(kt, keyT) && csConstExprConvertible(indexNode, kt, keyT) !== true)
            fail(`引数を Dictionary のキー型 '${keyT}' へ変換できません（CS1503）`, "CompileError");
          keyValue = csConvertStoredValue(indexValue, kt, keyT);
        } else if (csConstExprConvertible(indexNode, null, keyT) === false) {
          fail(`引数を Dictionary のキー型 '${keyT}' へ変換できません（CS1503）`, "CompileError");
        } else {
          // 静的型は解決できないが定数式として変換可能な形（char
          // リテラル等）も格納変換の対象にする。
          const typedK = csConstIntTyped(indexNode);
          if (typedK) keyValue = csConvertStoredValue(indexValue, typedK.t, keyT);
        }
      }
    }
    // 修正バッチ71（XPARSE-R28-04）：複合代入は定数検査＋折り返し
    // 格納をここで行う（通常代入の検査ブロックより前）。
    if (H.compoundOp && H.valueNode) {
      const stored = compoundStoredValue(value.__valAlias || "object");
      if (stored !== undefined) {
        dictPut(value, keyValue, stored, fail, "set");
        return true;
      }
      dictPut(value, keyValue, newValue, fail, "set");
      return true;
    }
    // 修正バッチ67（XPARSE-R24-02）：辞書の添字代入の値も、値型
    // への暗黙変換が存在しなければ実 csc が CS0029 で拒否する。
    // 従来は無検査で、型違いの値がそのまま格納されていた（配列・
    // List の添字代入は検査されるのと対照的）。値ノードが分かる
    // 場合だけ静的に照合し、格納値には暗黙変換を適用する。
    // 修正バッチ79（XSEM 新規）：Dictionary<string,string> の値への
    // ++／-- は実 csc が CS0023（string に演算子を適用できない）。
    // 従来は自己代入形 `dds["n"] = dds["n"]++;` が無言受理されて
    // いた。値ノードが前置／後置で、その対象の静的型が数値・char
    // でなければ CS0023 で止める（数値値型の ++ は値まで一致済み
    // のため壊さない）。
    if (H.valueNode && (H.valueNode.k === "pre" || H.valueNode.k === "post")) {
      const tt = csStaticTypeOfNode(H, H.valueNode.target, H.s);
      const tn = tt ? csNormTypeName(tt) : null;
      if (tt && tn !== "char" && !CS_NUMERIC_ALIASES.has(tn))
        fail(
          `演算子 '${H.valueNode.op || "++"}' を '${tt}' へ適用できません（CS0023）`,
          "CompileError",
        );
    }
    if (H.valueNode) {
      const vt = csStaticTypeOfNode(H, H.valueNode, H.s);
      const valT = value.__valAlias || "object";
      if (H.valueNode.k === "literal" && H.valueNode.value === null) {
        // 修正バッチ79（XSEM 格子・Dictionary）：null→値型の帰属は
        // 実 csc CS0037（従来は一律 CS0029）。
        // 修正バッチ80（XSEM 新規2）：値型判定を大小無視にする
        // （csIsValueTypeName）。Dictionary<string,DateTime> への
        // null が従来は素通りしていた（実 csc は CS0037）。
        if (csIsValueTypeName(valT))
          fail(`null を '${valT}' へ変換できません（CS0037：null 非許容の値型です）`, "CompileError");
      } else if (vt && !csImplicitConvertible(vt, csNormTypeName(valT))) {
        // 修正バッチ70（XPARSE-R27-02）：Dictionary 添字代入の値にも
        // 定数式変換を届かせる（d["k"] = 5、値型 byte 等）。
        // 修正バッチ79（XSEM 格子・Dictionary）：帰属を一律 CS0029
        // から共通規則（csSetterFailCode：int 定数範囲外＝CS0031、
        // 数値系同士＝CS0266、double リテラル→float／decimal＝
        // CS0664、それ以外＝CS0029）へ統一する。実測14セル中
        // 11セルがこの一律帰属で実 csc と不一致だった。
        if (csConstExprConvertible(H.valueNode, vt, valT) !== true)
          fail(
            `型 '${vt}' を '${valT}' へ変換できません（${csSetterFailCode(H.valueNode, vt, valT)}）`,
            "CompileError",
          );
      } else if (!vt) {
        // 修正バッチ70（列挙派生）：静的型が解決できない単項符号付き
        // 定数が範囲外なら同じく止める（ushort 値への -1 等）。
        // 修正バッチ79：char 値への -1 の虚偽受理もこの経路で塞ぐ
        // （実 csc は CS0266。char は定数式変換の対象外のため
        // csConstExprConvertible が null を返す形も、自然な型から
        // 暗黙変換が無ければ止める）。
        const convD = csConstExprConvertible(H.valueNode, null, valT);
        const typedD = csConstIntTyped(H.valueNode);
        if (
          convD === false ||
          (typedD && convD !== true && !csImplicitConvertible(typedD.t, csNormTypeName(valT)))
        )
          fail(
            `型 'int' を '${valT}' へ変換できません（${csSetterFailCode(H.valueNode, "int", valT)}）`,
            "CompileError",
          );
      }
      // 修正バッチ82（VGCS-F7-01／xsem 残差）：++/-- の場合は値型への
      // キャストバック（sub-int の幅折り返し／char の文字化）を適用
      // する（List 引継ぎ格納と同規則）。通常代入では不変。
      dictPut(value, keyValue, csIncDecStoredValue(csConvertStoredValue(newValue, vt, valT), H.valueNode, valT), fail, "set");
      return true;
    }
    dictPut(value, keyValue, newValue, fail, "set");
    return true;
  }
  if (kind === "StringBuilder") {
    // XSEM-R14-05（修正バッチ57）：読み取り側と同じく、未確定の
    // 添字は正直な文言で停止する。
    if (indexValue?.kind === "unknown") fail("未確定の添字によるメモリ参照は未対応です", "未対応");
    if (!Number.isInteger(indexValue))
      fail("添字は整数型でなければなりません", "CompileError");
    if (indexValue < 0 || indexValue >= value.__str.length)
      fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
    // 修正バッチ78（XF3-XSEM-02）：StringBuilder の Chars セッター
    // にも値型検査を接続する。従来は値の実行時型だけで受理を決め
    // ており、数値は文字コード化され、長さ1文字列はそのまま文字
    // として格納されていた（sb[0] = 120 → "xb"、sb[0] = "x" →
    // "xb"。実 Roslyn csc 8.0.428 実測：int／double／long は
    // CS0266、string／bool は CS0029、char と (char) キャストの
    // み受理）。値ノードの静的型が char でなければ、明示変換の
    // 有無で CS0266／CS0029 を出し分けて止める。静的型が解決
    // できない形は従来の値ベース判定へ委ねる。複合代入は実物も
    // キャストバックで受理するため対象外。
    // 修正バッチ79（XSEM 送り(3)）：SB セッター null の帰属は実 csc
    // CS0037（従来は CS0029）。
    if (H.valueNode && !H.compoundOp && H.valueNode.k === "literal" && H.valueNode.value === null)
      fail(`null を 'char' へ変換できません（CS0037：null 非許容の値型です）`, "CompileError");
    // 修正バッチ79（XSEM 送り(3)）：Chars 複合代入の無言受理を塞ぐ。
    // 実 csc は `sb[0] += 1`／`-= 1`／`+= 65`／`*= 2`／`+= dv`／
    // `+= lv` を全て CS0266 で止める（結果型が int／double／long に
    // なり char へ暗黙変換できない）。右辺の静的型が char の形
    // （`+= 'x'`、受理・値一致済み）だけを通す。bool／string 右辺も
    // 停止方向は実 csc と一致する（帰属は実 CS0019／CS0029 と差が
    // あるが F4 で範囲外と裁定済み）。
    if (H.valueNode && H.compoundOp) {
      // 修正バッチ80（XSEM (17)）：複合代入の帰属を右辺型で出し分ける。
      // 実 Roslyn csc 8.0.428 で演算子5種×右辺型の格子を実測：
      // bool 右辺は全演算子 CS0019（演算子自体が存在しない）、
      // string 右辺は += のみ CS0029（連結結果の代入変換不可）で
      // 他は CS0019、null 右辺は CS0037。従来は一律 CS0266 か、
      // 文経路では二項演算の汎用文言（コードなし）に化けていた。
      // 数値右辺の CS0266 と char 右辺の受理は従来どおり。
      const baseOpC = String(H.compoundOp).replace(/=$/, "");
      if (H.valueNode.k === "literal" && H.valueNode.value === null)
        fail(`null を 'char' へ変換できません（CS0037：null 非許容の値型です）`, "CompileError");
      const vtC = csStaticTypeOfNode(H, H.valueNode, H.s);
      const vnC = vtC ? csNormTypeName(vtC) : null;
      if (vnC === "bool")
        fail(`演算子 '${baseOpC}' は 'char' と 'bool' には適用できません（CS0019）`, "CompileError");
      else if (vnC === "string")
        fail(
          baseOpC === "+"
            ? `型 'string' を 'char' へ変換できません（CS0029）`
            : `演算子 '${baseOpC}' は 'char' と 'string' には適用できません（CS0019）`,
          "CompileError",
        );
      else if (vtC && vnC !== "char")
        fail(`型 '${vtC}' を 'char' へ変換できません（CS0266）`, "CompileError");
      else if (!vtC && csConstIntTyped(H.valueNode))
        fail(`型 'int' を 'char' へ変換できません（CS0266）`, "CompileError");
    }
    if (H.valueNode && !H.compoundOp) {
      const vt = csStaticTypeOfNode(H, H.valueNode, H.s);
      if (vt && csNormTypeName(vt) !== "char")
        fail(
          `型 '${vt}' を 'char' へ変換できません（${csExplicitConvCode(vt, "char")}）`,
          "CompileError",
        );
      else if (!vt) {
        // 修正バッチ78 G06FIX：List 分岐と同型に、静的型が解決
        // できない定数式（単項符号付きリテラル等）も自然な型で
        // 止める。従来は sb[0] = -1 が文字コード化されて虚偽
        // 受理されていた（実 csc は CS0266）。
        const typedS = csConstIntTyped(H.valueNode);
        if (typedS)
          fail(
            `型 '${typedS.t}' を 'char' へ変換できません（${csExplicitConvCode(typedS.t, "char")}）`,
            "CompileError",
          );
      }
    }
    let ch;
    if (typeof newValue === "string" && newValue.length === 1) ch = newValue;
    else if (typeof newValue === "number") ch = String.fromCharCode(((Math.trunc(newValue) % 65536) + 65536) % 65536);
    else fail("Chars への代入は char 型です", "CompileError");
    value.__str = value.__str.slice(0, indexValue) + ch + value.__str.slice(indexValue + 1);
    return true;
  }
  if (kind === "Queue" || kind === "Stack")
    fail(`${kind}<T> にはインデクサがありません`, "CompileError");
  if (kind === "ReadOnlyList")
    fail("コレクションは読み取り専用です", "NotSupportedException");
  return false;
}
// === 拡張フェーズ2 ブロックX7（C#）：添字の高度読み書き（ここまで） ===
function sysElemName(H, node2, s, arrValue) {
  const alias = elemAliasOf(H, node2, s, arrValue);
  return alias ? (CS_SYSTEM_NAMES[alias] || alias) : "Object";
}
// ================= 要素型タグ（__elemSys） =================
// CS-F05 処置（生成側）：式結果として生成された配列は宣言型の情報が
// 値から失われ、表示側（c-family の csArrayTypeName）が要素型を
// Double へ誤導出していた。生成・返却する配列に、要素の System 型名を
// 非列挙プロパティ __elemSys として付ける（表示側が読む）。
// 非列挙のため JSON 化・最終状態表示・列挙には漏れない。
function elemSysOfValue(arr) {
  if (!Array.isArray(arr)) return null;
  if (typeof arr.__elemSys === "string") return arr.__elemSys;
  if (typeof arr.__elem === "string") return arr.__elem; // List／HashSet
  return null;
}
function inferElemSysFromValues(vals) {
  let seen = null;
  for (const x of vals) {
    if (x === null || x === undefined) continue;
    let t = null;
    if (typeof x === "number") t = Number.isInteger(x) ? "Int32" : "Double";
    else if (typeof x === "string") t = "String";
    else if (typeof x === "boolean") t = "Boolean";
    else if (x?.__adv === "DateTime") t = "DateTime";
    else if (x?.__adv === "TimeSpan") t = "TimeSpan";
    else return null;
    if (seen === null) seen = t;
    else if (seen !== t) {
      if ((seen === "Int32" && t === "Double") || (seen === "Double" && t === "Int32")) seen = "Double";
      else return null;
    }
  }
  return seen;
}
function withElemSys(arr, sys) {
  if (Array.isArray(arr) && sys) {
    try {
      Object.defineProperty(arr, "__elemSys", {
        value: sys, enumerable: false, writable: true, configurable: true,
      });
    } catch { /* タグ付けできない場合は表示側の従来推定に委ねる */ }
  }
  return arr;
}
// 修正バッチ72（XPARSE-B-R29-02）：配列リテラル／サイズ付き生成の
// 値に、生成式が名指す要素型を __elemSys タグとして付ける。従来は
// new T[]{...} の値が無タグで、宣言型が System.Array の変数へ格納
// されると要素型が値から復元できず、Array.Copy／CopyTo の要素型
// 検査（copyStaticElemOf のタグ経路）が素通りして要素型不一致が
// 無言で正常終了していた（実ランタイムは
// ArrayTypeMismatchException）。入れ子配列（多次元・ジャグの値
// 形状）は要素型が最内型とずれるため対象外とし、値形状側の
// ランク復元に委ねる。
export function advancedTagArrayElemSys(arr, elemTypeText) {
  if (!Array.isArray(arr) || !elemTypeText) return arr;
  if (arr.some((e) => Array.isArray(e))) return arr;
  const alias = csNormTypeName(elemTypeText);
  if (!alias) return arr;
  return withElemSys(arr, aliasToSys(alias));
}
// 修正バッチ73（XPARSE-B-R30-03）：配列リテラルの要素ノードの静的型
// 列を __elemTypes タグとして付ける。従来は宣言初期化子（{ ... } 形）
// の経路でしか付かず、new object[]{ 5 } を System.Array 型変数へ
// 格納した形では要素の正確な型が失われ、object 元の Array.Copy の
// アンボクシング検査が値ベースの数値変換格子へ落ちて無言で正常
// 終了していた（実ランタイムは InvalidCastException）。object[]
// の静的検索（IndexOf 等）の実行時型判定も同じタグを使う。
export function advancedTagArrayElemTypes(arr, elemNodes, s, typeOfFn) {
  if (!Array.isArray(arr) || !Array.isArray(elemNodes)) return arr;
  try {
    Object.defineProperty(arr, "__elemTypes", {
      value: elemNodes.map((el) => {
        try { return typeOfFn(el, s); } catch { return null; }
      }),
      enumerable: false, writable: true, configurable: true,
    });
  } catch { /* タグ付けできない場合は値からの推定に委ねる */ }
  return arr;
}
// 配列の複製（Clone 等）へ __elemTypes タグを引き継ぐ。
export function advancedCarryElemTypes(dst, src) {
  if (Array.isArray(dst) && Array.isArray(src?.__elemTypes)) {
    try {
      Object.defineProperty(dst, "__elemTypes", {
        value: src.__elemTypes, enumerable: false, writable: true, configurable: true,
      });
    } catch { /* 引き継げない場合は値からの推定に委ねる */ }
  }
  return dst;
}
// 要素型の判定順：入力配列のタグ → 入力の宣言型（csArrayShape 経由）
// → 結果要素の値からの推定。判定できない場合は null（タグを付けない）。
// 宣言型が取れない場合に elemAliasOf の値フォールバック（先頭要素だけ
// からの推定）へ落とすと、int と double の混在を取り違えるため、
// 値からの推定は全要素を見る inferElemSysFromValues で行う。
function sysForResult(H, sourceNode, s, sourceVal, resultVals) {
  const tagged = elemSysOfValue(sourceVal);
  if (tagged) return tagged;
  if (sourceNode) {
    const shape = H.csArrayShape(sourceNode, s, null);
    if (shape?.elem) return CS_SYSTEM_NAMES[shape.elem] || shape.elem;
  }
  return inferElemSysFromValues(resultVals);
}
function sysForSingleValue(H, v, node, s) {
  if (node) {
    const t = H.typeOf(node, s);
    if (t && CS_SYSTEM_NAMES[t]) return CS_SYSTEM_NAMES[t];
    if (t === "DateTime" || t === "TimeSpan") return t;
  }
  return inferElemSysFromValues([v]);
}
// ================= LINQ =================
const LINQ_LAMBDA_METHODS = ["Where", "Select", "SelectMany", "GroupBy", "Join", "GroupJoin", "OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending", "Aggregate", "SkipWhile", "TakeWhile", "ToDictionary", "ToLookup", "Zip"];
function enumerableCall(receiver, receiverNode, method, env, isStatic) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  // === 拡張フェーズ3 ブロックY2（C#）：ラムダ基盤の導入 ===
  // セレクタ／述語メソッドは、引数がラムダ値の場合に各ケースで実行
  // する（ラムダでない引数は lambdaArg が形を名指して止める）。
  // GroupJoin だけは結果セレクタ＋グループの二重ラムダのため対象外。
  if (method === "GroupJoin") {
    unsupported("Enumerable.GroupJoin（結果セレクタとグループの二重ラムダ）");
    return null;
  }
  if (method === "Cast" || method === "OfType") {
    // === 拡張フェーズ2 ブロックX7（C#）：ジェネリックメソッド構文 ===
    // パーサが型引数を node.target.typeArgs に保持できた場合だけ実行
    // する（到達できない形は従来どおり名指し停止）。
    if (!ctx.node?.target?.typeArgs?.length) {
      unsupported(`Enumerable.${method}（ジェネリックメソッド構文のため到達できません）`);
      return null;
    }
    // ソース確定後に switch 側で処理する。
  }
  // バッチ85 fin-verify（V5-CS-02 是正）：明示型引数の照合。第1型引数
  // はシーケンスの要素型と一致しなければならず、Select の第2型引数
  // はメソッドグループセレクタの戻り型と一致しなければならない
  // （実 csc は不一致を CS0411 で拒否する）。要素型・戻り型が確定
  // しない形は断定しない。
  {
    const taE = ctx.node?.target?.typeArgs;
    if (taE && taE.length && LINQ_LAMBDA_METHODS.includes(method)) {
      const srcVal = isStatic ? values[0] : receiver;
      const recvElem = elemSysOfValue(srcVal) || inferElemSysFromValues(Array.isArray(srcVal) ? srcVal : []);
      const want0 = aliasToSys(String(taE[0]).replace(/^System\./, ""));
      if (recvElem && want0 && recvElem !== "Object" && want0 !== recvElem)
        fail(`型引数 '${taE[0]}' がシーケンスの要素型と一致しません（CS0411）`, "CompileError");
      if (taE.length >= 2 && method === "Select") {
        const selNode = (ctx.args || [])[isStatic ? 1 : 0];
        if (selNode && selNode.k === "member") {
          const sigE = advancedMethodGroupSig85(selNode.target?.name, selNode.name);
          const retE = sigE && !sigE.multi ? sigE.ret : null;
          const want1 = aliasToSys(String(taE[1]).replace(/^System\./, ""));
          if (retE && want1 && aliasToSys(retE) !== want1)
            fail(`型引数 '${taE[1]}' がセレクタの戻り型と一致しません（CS0411）`, "CompileError");
        }
      }
    }
  }
  if (method === "Empty") {
    if (!isStatic) return null;
    // 修正バッチ76（CFAM-CS-F1-02）：Empty<T> の余分な引数が
    // 無視され誤受理されていた（Enumerable.Empty<int>(1) が
    // 0 要素列として受理され Count() が 0 を出力）。実 csc
    // 8.0.428 は CS1501（主経路／対照経路の2経路で実測）。
    // Range／Repeat と同じく静的メソッドの個数帰属へ接続する。
    if (values.length !== 0)
      fail(`'Empty' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    // 修正バッチ68（CFAM-CS-R25-06）：要素型タグ付きの空列を返す。
    const ta = ctx.node?.target?.typeArgs?.[0];
    return { value: withElemSys([], ta ? aliasToSys(String(ta).replace(/^System\./, "")) : "Object") };
  }
  if (method === "Range") {
    if (!isStatic) return null;
    if (values.length !== 2) return null;
    const [start, count] = values;
    // CFAM-CS-R15-01（修正バッチ58）：未確定の開始値・個数を具体化
    // しない。具体的な個数の検証（負数・上限）は値に依存しないため
    // 先に行い、開始値が未確定なら要素は開始値から派生する未確定値
    // （start+i の相関を保つ）にする。個数が未確定なら列自体を
    // 未確定として返す（従来は Array.from の length 変換で 0 要素の
    // 空列へ具体化し、要素読みでは "[object Object]0" が漏出して
    // いた。実 .NET 8.0.428 では Range(0,n).Count() は n そのもの）。
    const countC = !isUnk(H, count) && typeof count === "number" ? count : null;
    if (countC !== null && countC < 0) fail("Enumerable.Range の範囲が Int32 の範囲外です", "ArgumentOutOfRangeException");
    if (countC !== null && countC > 10000) fail("Enumerable.Range の要素数がモデルの上限（10000）を超えています", "limit");
    if (isUnk(H, count)) return { value: H.unknown("未確定の個数による Range") };
    if (isUnk(H, start))
      return { value: withElemSys(Array.from({ length: count }, (_, i) => derivedUnknown(`未確定の開始値による Range の要素（開始値+${i}）`, start)), "Int32") };
    if (typeof start !== "number" || typeof count !== "number")
      fail("Enumerable.Range の引数は整数です", "CompileError");
    if (start + count - 1 > 2147483647) fail("Enumerable.Range の範囲が Int32 の範囲外です", "ArgumentOutOfRangeException");
    return { value: withElemSys(Array.from({ length: count }, (_, i) => start + i), "Int32") };
  }
  if (method === "Repeat") {
    if (!isStatic) return null;
    if (values.length !== 2) return null;
    const [v, count] = values;
    // CFAM-CS-R15-01（修正バッチ58）：Range と同じく、未確定の個数
    // を空列へ具体化しない。具体的な負数・上限の検証は先に行う。
    const countC = !isUnk(H, count) && typeof count === "number" ? count : null;
    if (countC !== null && countC < 0) fail("Enumerable.Repeat の回数が負です", "ArgumentOutOfRangeException");
    if (countC !== null && countC > 10000) fail("Enumerable.Repeat の要素数がモデルの上限（10000）を超えています", "limit");
    if (isUnk(H, count)) return { value: H.unknown("未確定の回数による Repeat") };
    if (typeof count !== "number") fail("Enumerable.Repeat の回数は整数です", "CompileError");
    return { value: withElemSys(Array.from({ length: count }, () => v), sysForSingleValue(H, v, args[0], s)) };
  }
  // ソースの確定
  let source, sourceNode, restVals, restArgs;
  if (isStatic) {
    if (values.length < 1) return null;
    source = values[0]; sourceNode = args[0];
    restVals = values.slice(1); restArgs = args.slice(1);
  } else {
    source = receiver; sourceNode = receiverNode;
    restVals = values; restArgs = args;
  }
  if (isUnk(H, source)) return { value: H.unknown("未確定のコレクション") };
  if (source === null) fail("ソースが null です", "ArgumentNullException");
  if (typeof source === "string" && !isStatic) {
    // string は IEnumerable<char>。CS-R10-09／22：UTF-16 コード
    // 単位で分割し（サロゲートペアは2要素）、要素型タグ Char を
    // 付けて LINQ 拡張メソッドのレシーバとして扱う。
    source = withElemSys(source.split(""), "Char");
  }
  if (source?.__adv === "ReadOnlyList") source = [...source.__src];
  // === 拡張フェーズ3 ブロックY2（C#）：ラッパー値のソース展開 ===
  // 順序付き（ThenBy がキー列を引き継ぐ）／グループ化／ルックアップ
  // のソースは要素列へ展開する。要素型はラッパーが保持する型名を
  // ラムダ仮引数の型として優先する。
  let orderedTuples = null, orderedDirs = null, orderedKeySysList = null;
  const sourceElemSys = source?.__elemSys ?? source?.__elem ?? null;
  if (source?.__adv === "OrderedEnumerable") {
    orderedTuples = source.__keyTuples;
    orderedDirs = source.__keyDirs;
    orderedKeySysList = source.__keySysList;
    source = source.__items;
  }
  if (source?.__adv === "Grouping") source = source.__items;
  if (source?.__adv === "Lookup") source = source.__groups;
  if (!Array.isArray(source)) return null;
  // 修正バッチ57：状態自体が未確定のコレクションへの LINQ 操作は
  // 要素数を含め具体化しない。
  // 修正バッチ62（XSEM-R19-01）：ただしメンバー存在・引数個数の
  // 検証は値に依存しないため、未確定を理由に落とさず発火させる
  // （プレーン配列レシーバは arrayInstance より先にここへ届く）。
  if (source.__unkColl) {
    const kind = unknownCollKindOf(source.__adv) ?? "Array";
    if (validateUnknownCollCall(kind, method, isStatic ? Math.max(0, values.length - 1) : values.length, unsupported) === "stop")
      return null;
    return { value: H.unknown("未確定のコレクション") };
  }
  // X7：Dictionary の列挙はスロット順の生存エントリ（KeyValuePair）。
  if (source.__adv === "Dictionary") source = dictEntries(source);
  const src = [...source];
  // CS-R10-05：スプレッド複製は非列挙タグ __elemSys を落とすため、
  // 要素型の判定は複製前の source に対して行う。
  const elem = elemAliasOf(H, sourceNode, s, source) ?? sysToAlias(sourceElemSys);
  // CS-F05：結果配列へ付ける要素型（入力タグ→宣言型→値推定の順）。
  const srcSys = sysForResult(H, sourceNode, s, source, src);
  // Y2：ラムダ仮引数の型（宣言・ラッパー保持の型名から引く）。
  // 修正バッチ89（F14-XPARSE-B-01）：elemAliasOf は csArrayShape の
  // 最内要素型（int[][] なら "int"）を返すため、ジャグ配列や
  // List<int[]> の要素型（1段の要素型＝配列型）が潰れ、明示ラムダ
  // 引数（int[] a）の照合が CS0411 で虚偽拒否されていた。ソースの
  // 静的型が引ける場合は elemTypeOfTypeText で1段の要素型を取る。
  let elemForLambda = elem ?? sysToAlias(sourceElemSys) ?? sysToAlias(srcSys);
  {
    const st89 = sourceNode ? exprStaticType(H, sourceNode, s) : null;
    const et89 = st89 ? elemTypeOfTypeText(String(st89).replace(/^System\./, "")) : null;
    if (et89) elemForLambda = et89;
  }
  const noPredArg = () => {
    if (restVals.length > 0) unsupported(`Enumerable.${method} の引数付きオーバーロード`);
  };
  switch (method) {
    case "Count": case "LongCount": {
      // Y2：述語付きオーバーロード（ラムダ）を実行する。
      if (restVals.length === 0) return { value: src.length };
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} の述語`);
      if (!lam) return null;
      let n = 0;
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) n++;
      }
      return { value: n };
    }
    case "Any": {
      if (restVals.length === 0) return { value: src.length > 0 };
      const lam = lambdaArg(env, restVals[0], "Enumerable.Any の述語");
      if (!lam) return null;
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) return { value: true };
      }
      return { value: false };
    }
    case "All": {
      const lam = lambdaArg(env, restVals[0], "Enumerable.All の述語");
      if (!lam) return null;
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r !== true) return { value: false };
      }
      return { value: true };
    }
    case "First": case "Last": {
      if (restVals.length === 0) {
        if (!src.length) fail("シーケンスに要素がありません", "InvalidOperationException");
        return { value: method === "First" ? src[0] : src[src.length - 1] };
      }
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} の述語`);
      if (!lam) return null;
      const order = method === "First" ? src.map((_, i) => i) : src.map((_, i) => src.length - 1 - i);
      for (const i of order) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) return { value: src[i] };
      }
      fail("シーケンスに一致する要素がありません", "InvalidOperationException");
      return null;
    }
    case "FirstOrDefault": case "LastOrDefault": {
      // （既定値）だけのオーバーロードは述語なしで受理する。
      if (restVals.length === 1 && !isLambdaValue(restVals[0])) {
        if (!src.length) return { value: restVals[0] };
        return { value: method === "FirstOrDefault" ? src[0] : src[src.length - 1] };
      }
      if (restVals.length === 0) {
        if (!src.length) return { value: defaultOf(elem) };
        return { value: method === "FirstOrDefault" ? src[0] : src[src.length - 1] };
      }
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} の述語`);
      if (!lam) return null;
      const order = method === "FirstOrDefault" ? src.map((_, i) => i) : src.map((_, i) => src.length - 1 - i);
      for (const i of order) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) return { value: src[i] };
      }
      return { value: restVals.length > 1 ? restVals[1] : defaultOf(elem) };
    }
    case "Single": case "SingleOrDefault": {
      // SingleOrDefault（既定値）だけのオーバーロード。
      if (method === "SingleOrDefault" && restVals.length === 1 && !isLambdaValue(restVals[0])) {
        if (src.length > 1) fail("シーケンスに要素が2つ以上あります", "InvalidOperationException");
        if (!src.length) return { value: restVals[0] };
        return { value: src[0] };
      }
      if (restVals.length === 0) {
        if (src.length > 1) fail("シーケンスに要素が2つ以上あります", "InvalidOperationException");
        if (!src.length) {
          if (method === "Single") fail("シーケンスに要素がありません", "InvalidOperationException");
          return { value: defaultOf(elem) };
        }
        return { value: src[0] };
      }
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} の述語`);
      if (!lam) return null;
      let found = null, count = 0;
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) { found = src[i]; count++; }
      }
      if (count > 1) fail("シーケンスに一致する要素が2つ以上あります", "InvalidOperationException");
      if (count === 0) {
        if (method === "Single") fail("シーケンスに一致する要素がありません", "InvalidOperationException");
        return { value: restVals.length > 1 ? restVals[1] : defaultOf(elem) };
      }
      return { value: found };
    }
    case "ElementAt": {
      if (restVals.length !== 1) return null;
      const i = restVals[0];
      // 修正バッチ57：未確定の添字は範囲外へ化かさず伝播させる。
      if (isUnk(H, i)) return { value: H.unknown("未確定の添字による要素") };
      if (i < 0 || i >= src.length) fail("インデックスが範囲外です", "ArgumentOutOfRangeException");
      return { value: src[i] };
    }
    case "ElementAtOrDefault": {
      if (restVals.length !== 1) return null;
      const i = restVals[0];
      if (isUnk(H, i)) return { value: H.unknown("未確定の添字による要素") };
      if (i < 0 || i >= src.length) return { value: defaultOf(elem) };
      return { value: src[i] };
    }
    case "Sum": {
      // Y2：セレクタ付きオーバーロード（ラムダ）を実行する。
      if (restVals.length > 0) {
        const lam = lambdaArg(env, restVals[0], "Enumerable.Sum のセレクタ");
        if (!lam) return null;
        const mapped = src.map((x, i) => callSelector(env, lam, x, i, elemForLambda));
        if (mapped.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の要素を含む合計") };
        // CS-R10-10：decimal 要素の Sum は decimal のまま合計する。
        if (mapped.length && mapped.every((x) => x?.__adv === "Decimal")) {
          let decTotal = makeDecimal(0n, 0);
          for (const x of mapped) decTotal = decAddSub(decTotal, x, false, fail);
          return { value: decTotal };
        }
        let selTotal = 0;
        let allInt = mapped.length > 0;
        for (const x of mapped) {
          if (typeof x !== "number") fail("Enumerable.Sum のセレクタの結果は数値です", "CompileError");
          if (!Number.isInteger(x)) allInt = false;
          selTotal += x;
        }
        if (allInt && Number.isInteger(selTotal) && (selTotal > 2147483647 || selTotal < -2147483648))
          fail("Enumerable.Sum の結果が範囲外です", "OverflowException");
        return { value: selTotal };
      }
      // CS-R10-10：decimal[] の Sum（decimal オーバーロード）。
      if (src.length && src.every((x) => x?.__adv === "Decimal")) {
        let decTotal = makeDecimal(0n, 0);
        for (const x of src) decTotal = decAddSub(decTotal, x, false, fail);
        return { value: decTotal };
      }
      let total = 0;
      for (const x of src) {
        if (isUnk(H, x)) return { value: H.unknown("未確定の要素を含む合計") };
        if (typeof x !== "number") fail("Enumerable.Sum の要素は数値です", "CompileError");
        total += x;
      }
      if ((elem === "int" || elem === null && src.every((x) => Number.isInteger(x))) && Number.isInteger(total) && (total > 2147483647 || total < -2147483648))
        fail("Enumerable.Sum の結果が範囲外です", "OverflowException");
      return { value: total };
    }
    case "Average": {
      noPredArg();
      if (!src.length) fail("シーケンスに要素がありません", "InvalidOperationException");
      let total = 0;
      for (const x of src) {
        if (isUnk(H, x)) return { value: H.unknown("未確定の要素を含む平均") };
        if (typeof x !== "number") fail("Enumerable.Average の要素は数値です", "CompileError");
        total += x;
      }
      return { value: total / src.length };
    }
    case "Min": case "Max": {
      noPredArg();
      // 修正バッチ57：未確定要素を含む最小・最大は伝播させる。
      if (src.some((x) => isUnk(H, x))) return { value: H.unknown("未確定の要素を含む集計") };
      if (!src.length) {
        if (elem === "string") return { value: null };
        fail("シーケンスに要素がありません", "InvalidOperationException");
      }
      const nums = src.filter((x) => typeof x === "number");
      if (nums.length === src.length && nums.length) {
        if (method === "Min") {
          if (nums.some((x) => Number.isNaN(x))) return { value: NaN };
          return { value: Math.min(...nums) };
        }
        const nonNaN = nums.filter((x) => !Number.isNaN(x));
        if (!nonNaN.length) return { value: NaN };
        return { value: Math.max(...nonNaN) };
      }
      let best = src[0];
      for (const x of src.slice(1)) {
        const c = compareValues(x, best);
        if (c === null) fail("要素を比較できません", "InvalidOperationException");
        if (method === "Min" ? c < 0 : c > 0) best = x;
      }
      return { value: best };
    }
    case "Distinct": {
      noPredArg();
      // CFAM-CS-R15-02／XSEM-R15-01（修正バッチ58）：未確定要素を
      // 「他の要素と相異なるもの」として具体化しない。
      const ded = makeHashSet(src, null).slice();
      if (dedupCountIndeterminate(H, ded)) return { value: H.unknown("未確定の要素を含む Distinct") };
      return { value: withElemSys(ded, srcSys) };
    }
    case "Reverse": noPredArg(); return { value: withElemSys(src.reverse(), srcSys) };
    case "Skip": if (restVals.length !== 1) return null; if (isUnk(H, restVals[0])) return { value: H.unknown("未確定の個数による Skip") }; return { value: withElemSys(src.slice(Math.max(0, restVals[0])), srcSys) };
    case "Take": if (restVals.length !== 1) return null; if (isUnk(H, restVals[0])) return { value: H.unknown("未確定の個数による Take") }; return { value: withElemSys(restVals[0] <= 0 ? [] : src.slice(0, restVals[0]), srcSys) };
    case "Concat": {
      if (restVals.length !== 1) return null;
      const other = restVals[0];
      if (isUnk(H, other)) return { value: H.unknown("未確定のコレクションの連結") };
      if (!Array.isArray(other)) fail("Enumerable.Concat の引数はコレクションです", "CompileError");
      const combined = [...src, ...other];
      return { value: withElemSys(combined, srcSys ?? elemSysOfValue(other) ?? inferElemSysFromValues(combined)) };
    }
    case "Append": if (restVals.length !== 1) return null; { const av = csSearchArgValue(H, s, isStatic ? args?.[1] : args?.[0], restVals[0], srcSys ? sysToAlias(srcSys) : elem); return { value: withElemSys([...src, av], srcSys ?? inferElemSysFromValues([...src, av])) }; }
    case "Prepend": if (restVals.length !== 1) return null; { const pv = csSearchArgValue(H, s, isStatic ? args?.[1] : args?.[0], restVals[0], srcSys ? sysToAlias(srcSys) : elem); return { value: withElemSys([pv, ...src], srcSys ?? inferElemSysFromValues([pv, ...src])) }; }
    case "Contains": {
      if (restVals.length !== 1) return null;
      // XSEM-R14-02（修正バッチ57）：LINQ の Contains も未確定の
      // 要素・検索値を False へ具体化せず伝播させる。
      // 修正バッチ69（XPARSE-R26-03）：要素引数の変換も格納系と揃える。
      const sr = searchColl(H, src, csSearchArgValue(H, s, isStatic ? args?.[1] : args?.[0], restVals[0], srcSys ? sysToAlias(srcSys) : elem));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    case "SequenceEqual": {
      if (restVals.length !== 1) return null;
      const other = restVals[0];
      if (isUnk(H, other)) return { value: H.unknown("未確定のコレクションとの比較") };
      if (!Array.isArray(other)) fail("Enumerable.SequenceEqual の引数はコレクションです", "CompileError");
      if (src.some((x) => isUnk(H, x)) || other.some((x) => isUnk(H, x)))
        return { value: H.unknown("未確定の要素を含む比較") };
      return { value: src.length === other.length && src.every((x, i) => valueEquals(x, other[i])) };
    }
    case "Except": case "Intersect": case "Union": {
      if (restVals.length !== 1) return null;
      const other = restVals[0];
      // 修正バッチ57：未確定の要素を含む集合演算は伝播させる。
      if (isUnk(H, other)) return { value: H.unknown("未確定のコレクションとの集合演算") };
      if (!Array.isArray(other)) fail(`Enumerable.${method} の引数はコレクションです`, "CompileError");
      if (src.some((x) => isUnk(H, x)) || other.some((x) => isUnk(H, x)))
        return { value: H.unknown("未確定の要素を含む集合演算") };
      if (method === "Except") return { value: withElemSys(makeHashSet(src.filter((x) => !other.some((y) => valueEquals(x, y))), null).slice(), srcSys) };
      if (method === "Intersect") return { value: withElemSys(makeHashSet(src.filter((x) => other.some((y) => valueEquals(x, y))), null).slice(), srcSys) };
      return { value: withElemSys(makeHashSet([...src, ...other], null).slice(), srcSys) };
    }
    case "DefaultIfEmpty": {
      if (src.length) return { value: withElemSys(src, srcSys) };
      const dv = restVals.length ? restVals[0] : defaultOf(elem);
      return { value: withElemSys([dv], srcSys ?? inferElemSysFromValues([dv])) };
    }
    case "Cast": case "OfType": {
      // === 拡張フェーズ2 ブロックX7（C#）：Cast／OfType の実行 ===
      // 規則は dotnet 8.0.428 実走：Cast は変換ではなく型の一致を要求し
      // （ボックス化された int を long へは変換できない）、不一致は
      // InvalidCastException。OfType は一致する要素だけを残す。
      // 要素型がソースから判明している場合は値の見た目より優先する。
      if (restVals.length) return null;
      const targetRaw = ctx.node.target.typeArgs[0];
      const targetSys = aliasToSys(targetRaw);
      const integralSys = ["SByte", "Byte", "Int16", "UInt16", "Int32", "UInt32", "Int64", "UInt64"];
      const knownTarget =
        [...integralSys, "Single", "Double", "Boolean", "Char", "String", "DateTime", "TimeSpan", "Object"].includes(targetSys) ||
        /^KeyValuePair</.test(targetRaw.replace(/\s+/g, ""));
      if (!knownTarget) { unsupported(`Enumerable.${method}（対象型 ${targetRaw}）`); return null; }
      const valueTypeTarget = [...integralSys, "Single", "Double", "Boolean", "Char", "DateTime", "TimeSpan"].includes(targetSys);
      const matchesTarget = (x) => {
        if (x === null || x === undefined) return false;
        if (targetSys === "Object") return true;
        if (typeof x === "number") {
          if (integralSys.includes(targetSys)) return Number.isInteger(x);
          return targetSys === "Single" || targetSys === "Double";
        }
        if (typeof x === "string") {
          if (targetSys === "String") return true;
          if (targetSys === "Char") return x.length === 1;
          return false;
        }
        if (typeof x === "boolean") return targetSys === "Boolean";
        if (x?.__adv === "DateTime") return targetSys === "DateTime";
        if (x?.__adv === "TimeSpan") return targetSys === "TimeSpan";
        if (x?.__adv === "KeyValuePair") return /^KeyValuePair</.test(targetRaw.replace(/\s+/g, ""));
        return false;
      };
      // CFAM-CS-R16-01（修正バッチ59）：未確定要素は「型不明の
      // object」として扱わず、その要素の宣言型（配列初期化子の要素
      // 式の型、またはソースの要素型）で裁定する。宣言型が対象型と
      // 一致すれば要素は決定的に対象型であり、OfType で脱落させた
      // り Cast で虚偽の InvalidCastException にしてはいけない
      // （実 .NET 8.0.428：object[]{u}.OfType<string>() は u が
      // string 変数なら要素数1）。宣言型が判明しない未確定要素は
      // 結果全体を未確定として伝播させる。
      const unkElemSys = (x, i) => {
        if (sourceNode?.k === "array" && Array.isArray(sourceNode.values) && sourceNode.values[i]) {
          const t = H.typeOf(sourceNode.values[i], s);
          if (t) return aliasToSys(t);
        }
        if (srcSys && srcSys !== "Object" && srcSys !== "object") return srcSys;
        return null;
      };
      const unkMatches = (x, i) => {
        const es = unkElemSys(x, i);
        if (es === null) return null;
        if (targetSys === "Object") return true;
        return es === targetSys;
      };
      if (method === "OfType") {
        const out = [];
        for (let i = 0; i < src.length; i++) {
          const x = src[i];
          if (isUnk(H, x)) {
            const m = unkMatches(x, i);
            if (m === null) return { value: H.unknown("未確定の要素の型による OfType") };
            if (m) out.push(x);
            continue;
          }
          if (matchesTarget(x)) out.push(x);
        }
        return { value: withElemSys(out, targetSys) };
      }
      const casted = [];
      for (let i = 0; i < src.length; i++) {
        const x = src[i];
        if (x === null || x === undefined) {
          if (valueTypeTarget) fail("null を値型へキャストできません", "NullReferenceException");
          casted.push(null);
          continue;
        }
        if (isUnk(H, x)) {
          const m = unkMatches(x, i);
          if (m === null) return { value: H.unknown("未確定の要素の型による Cast") };
          if (!m) fail(`要素を ${targetSys} へキャストできません`, "InvalidCastException");
          casted.push(x);
          continue;
        }
        if (srcSys && srcSys !== "Object" && srcSys !== "object" && srcSys !== targetSys && targetSys !== "Object")
          fail(`要素を ${targetSys} へキャストできません`, "InvalidCastException");
        if (!matchesTarget(x))
          fail(`要素を ${targetSys} へキャストできません`, "InvalidCastException");
        casted.push(x);
      }
      return { value: withElemSys(casted, targetSys) };
    }
    // === 拡張フェーズ3 ブロックY2（C#）：ラムダ必須 LINQ の実行 ===
    // 遅延実行ではなく即時評価で実行する（モデルの Cast／OfType と
    // 同じ規約。反転項目の caution に開示）。順序・例外・既定値は
    // 実 .NET 8.0.428 の実測どおり。
    case "Where": {
      const lam = lambdaArg(env, restVals[0], "Enumerable.Where の述語");
      if (!lam) return null;
      const out = [];
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) out.push(src[i]);
      }
      return { value: withElemSys(out, srcSys) };
    }
    case "Select": {
      const lam = lambdaArg(env, restVals[0], "Enumerable.Select のセレクタ");
      if (!lam) return null;
      const out = src.map((x, i) => callSelector(env, lam, x, i, elemForLambda));
      // CS-R10-05：空の結果では値から要素型を推定できないため、
      // セレクタ本体の静的型（仮引数に要素型を割り当てて typeOf）
      // から推定する。これが無いと後段の *OrDefault が default(T)
      // でなく null を返していた。
      let selectSys = inferElemSysFromValues(out);
      if (!selectSys && !out.length) selectSys = lambdaResultSys(env, lam, elemForLambda);
      return { value: withElemSys(out, selectSys) };
    }
    case "SelectMany": {
      const collLam = lambdaArg(env, restVals[0], "Enumerable.SelectMany のコレクションセレクタ");
      if (!collLam) return null;
      const rsLam = restVals.length > 1 ? lambdaArg(env, restVals[1], "Enumerable.SelectMany の結果セレクタ") : null;
      if (restVals.length > 1 && !rsLam) return null;
      const out = [];
      for (let i = 0; i < src.length; i++) {
        const coll = callSelector(env, collLam, src[i], i, elemForLambda);
        if (isUnk(H, coll)) return { value: H.unknown("未確定のコレクション") };
        const items = seqItems(coll);
        if (items === null) fail("Enumerable.SelectMany のセレクタの結果はコレクションです", "CompileError");
        for (const y of items)
          out.push(rsLam ? invokeLambda(env, rsLam, [src[i], y], [elemForLambda, null]) : y);
      }
      return { value: withElemSys(out, inferElemSysFromValues(out)) };
    }
    case "OrderBy": case "OrderByDescending": {
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} のキーセレクタ`);
      if (!lam) return null;
      const keys = src.map((x, i) => callSelector(env, lam, x, i, elemForLambda));
      if (keys.some((k) => isUnk(H, k))) return { value: H.unknown("未確定のキーによる並べ替え") };
      const tuples = keys.map((k) => [k]);
      const dirs = [method === "OrderByDescending"];
      const idx = sortIndexByKeyTuples(src, tuples, dirs, fail);
      return {
        value: makeOrdered(
          idx.map((i) => src[i]),
          idx.map((i) => tuples[i]),
          dirs,
          srcSys,
          [inferElemSysFromValues(keys)],
        ),
      };
    }
    case "ThenBy": case "ThenByDescending": {
      if (!orderedTuples)
        fail("ThenBy は OrderBy の結果に対して使います", "CompileError");
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} のキーセレクタ`);
      if (!lam) return null;
      const keys = src.map((x, i) => callSelector(env, lam, x, i, elemForLambda));
      if (keys.some((k) => isUnk(H, k))) return { value: H.unknown("未確定のキーによる並べ替え") };
      const tuples = src.map((_, i) => [...orderedTuples[i], keys[i]]);
      const dirs = [...orderedDirs, method === "ThenByDescending"];
      const idx = sortIndexByKeyTuples(src, tuples, dirs, fail);
      return {
        value: makeOrdered(
          idx.map((i) => src[i]),
          idx.map((i) => tuples[i]),
          dirs,
          srcSys,
          [...(orderedKeySysList ?? []), inferElemSysFromValues(keys)],
        ),
      };
    }
    case "GroupBy": {
      const keyLam = lambdaArg(env, restVals[0], "Enumerable.GroupBy のキーセレクタ");
      if (!keyLam) return null;
      const elemLam = restVals.length > 1 ? lambdaArg(env, restVals[1], "Enumerable.GroupBy の要素セレクタ") : null;
      if (restVals.length > 1 && !elemLam) return null;
      const groups = groupByCore(env, src, keyLam, elemLam, elemForLambda);
      if (!groups) return { value: derivedUnknown("未確定のキーによるグループ化", src) };
      const keySys = groups.length ? inferElemSysFromValues(groups.map((g) => g.key)) : "Object";
      const resultElemSys = elemLam
        ? inferElemSysFromValues(groups.flatMap((g) => g.items))
        : srcSys;
      const out = groups.map((g) => makeGrouping(g.key, g.items, resultElemSys, keySys));
      return { value: withElemSys(out, "Grouping") };
    }
    case "Join": {
      if (restVals.length !== 4) return null;
      const okLam = lambdaArg(env, restVals[1], "Enumerable.Join の外部キーセレクタ");
      if (!okLam) return null;
      const ikLam = lambdaArg(env, restVals[2], "Enumerable.Join の内部キーセレクタ");
      if (!ikLam) return null;
      const rsLam = lambdaArg(env, restVals[3], "Enumerable.Join の結果セレクタ");
      if (!rsLam) return null;
      const inner = seqItems(restVals[0]);
      if (inner === null) {
        if (isUnk(H, restVals[0])) return { value: H.unknown("未確定の内部シーケンス") };
        fail("Enumerable.Join の内部シーケンスはコレクションです", "CompileError");
      }
      // 修正バッチ93（F18-FX-02）：内部シーケンスの要素型は Zip の
      // 第2シーケンス（バッチ92）と同規則で引く。従来は値からの
      // 推定だけだったため EnumValue を解決できず null → 結果
      // セレクタ第2仮引数の静的型が int へ化け、Array.IndexOf が
      // -1、Contains／List.Contains／List.IndexOf が CS1503 の
      // 虚偽拒否になっていた（実 Roslyn csc 8.0.428 実測では
      // 0／True／True／0）。静的型→EnumValue 実型名→値推定の順。
      let innerElemAlias = null;
      {
        const stJ = args?.[0] ? exprStaticType(H, args[0], s) : null;
        const etJ = stJ ? elemTypeOfTypeText(String(stJ).replace(/^System\./, "")) : null;
        if (etJ) innerElemAlias = etJ;
      }
      if (!innerElemAlias) {
        const evJ = inner.find((x) => x?.__adv === "EnumValue");
        if (evJ) innerElemAlias = evJ.__enumType;
      }
      if (!innerElemAlias)
        innerElemAlias = sysToAlias(inferElemSysFromValues(inner));
      const out = [];
      for (let i = 0; i < src.length; i++) {
        const kx = callSelector(env, okLam, src[i], i, elemForLambda);
        if (isUnk(H, kx)) return { value: H.unknown("未確定のキーによる結合") };
        for (let j = 0; j < inner.length; j++) {
          const ky = callSelector(env, ikLam, inner[j], j, innerElemAlias);
          if (isUnk(H, ky)) return { value: H.unknown("未確定のキーによる結合") };
          if (valueEquals(kx, ky))
            out.push(invokeLambda(env, rsLam, [src[i], inner[j]], [elemForLambda, innerElemAlias]));
        }
      }
      return { value: withElemSys(out, inferElemSysFromValues(out)) };
    }
    case "Aggregate": {
      if (restVals.length < 1 || restVals.length > 3) return null;
      const func = lambdaArg(env, restVals[restVals.length === 1 ? 0 : 1], "Enumerable.Aggregate の関数");
      if (!func) return null;
      let acc, start;
      if (restVals.length === 1) {
        if (!src.length) fail("シーケンスに要素がありません", "InvalidOperationException");
        acc = src[0];
        start = 1;
      } else {
        acc = restVals[0];
        start = 0;
      }
      for (let i = start; i < src.length; i++) {
        acc = invokeLambda(env, func, [acc, src[i]], [elemForLambda, elemForLambda]);
        if (isUnk(H, acc)) return { value: H.unknown("未確定の累積値") };
      }
      if (restVals.length === 3) {
        const rs = lambdaArg(env, restVals[2], "Enumerable.Aggregate の結果セレクタ");
        if (!rs) return null;
        return { value: invokeLambda(env, rs, [acc], [elemForLambda]) };
      }
      return { value: acc };
    }
    case "SkipWhile": case "TakeWhile": {
      const lam = lambdaArg(env, restVals[0], `Enumerable.${method} の述語`);
      if (!lam) return null;
      const out = [];
      for (let i = 0; i < src.length; i++) {
        const r = callPredicate(env, lam, src[i], i, elemForLambda);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (method === "SkipWhile") {
          if (r !== true) {
            out.push(...src.slice(i));
            break;
          }
        } else {
          if (r !== true) break;
          out.push(src[i]);
        }
      }
      return { value: withElemSys(out, srcSys) };
    }
    case "ToDictionary": {
      const keyLam = lambdaArg(env, restVals[0], "Enumerable.ToDictionary のキーセレクタ");
      if (!keyLam) return null;
      const elemLam = restVals.length > 1 ? lambdaArg(env, restVals[1], "Enumerable.ToDictionary の要素セレクタ") : null;
      if (restVals.length > 1 && !elemLam) return null;
      const entries = [];
      for (let i = 0; i < src.length; i++) {
        const k = callSelector(env, keyLam, src[i], i, elemForLambda);
        if (isUnk(H, k)) return { value: H.unknown("未確定のキー") };
        entries.push([k, elemLam ? callSelector(env, elemLam, src[i], i, elemForLambda) : src[i]]);
      }
      const keySys = entries.length ? inferElemSysFromValues(entries.map((e) => e[0])) : "Object";
      const valSys = entries.length ? inferElemSysFromValues(entries.map((e) => e[1])) : "Object";
      const dict = makeDictionary(sysToAlias(keySys) || "object", sysToAlias(valSys) || "object");
      // dictPut の "add" モードが重複キーを ArgumentException にする
      // （実測：ToDictionary の重複キーは ArgumentException）。
      for (const [k, v] of entries) dictPut(dict, k, v, fail, "add");
      return { value: dict };
    }
    case "ToLookup": {
      const keyLam = lambdaArg(env, restVals[0], "Enumerable.ToLookup のキーセレクタ");
      if (!keyLam) return null;
      const elemLam = restVals.length > 1 ? lambdaArg(env, restVals[1], "Enumerable.ToLookup の要素セレクタ") : null;
      if (restVals.length > 1 && !elemLam) return null;
      const groups = groupByCore(env, src, keyLam, elemLam, elemForLambda);
      if (!groups) return { value: derivedUnknown("未確定のキーによるグループ化", src) };
      const keySys = groups.length ? inferElemSysFromValues(groups.map((g) => g.key)) : "Object";
      const resultElemSys = elemLam
        ? inferElemSysFromValues(groups.flatMap((g) => g.items))
        : srcSys;
      return {
        value: makeLookup(
          groups.map((g) => makeGrouping(g.key, g.items, resultElemSys, keySys)),
          keySys,
          resultElemSys,
        ),
      };
    }
    case "Zip": {
      if (restVals.length === 1) {
        unsupported("Enumerable.Zip のタプル形式（値タプルはモデルにありません）");
        return null;
      }
      if (restVals.length !== 2) return null;
      const second = seqItems(restVals[0]);
      if (second === null) {
        if (isUnk(H, restVals[0])) return { value: H.unknown("未確定のシーケンス") };
        fail("Enumerable.Zip の第2シーケンスはコレクションです", "CompileError");
      }
      const rsLam = lambdaArg(env, restVals[1], "Enumerable.Zip の結果セレクタ");
      if (!rsLam) return null;
      // 修正バッチ92（F17-FX-02／03）：第2シーケンスの要素型は値から
      // の推定（inferElemSysFromValues は EnumValue を解決できず
      // null → 仮引数型が未束縛になり、静的型が int へ化けて
      // IndexOf の過負荷解決が非ジェネリックへ倒れ -1 を返し、
      // Contains／IndexOf の引数照合が CS1503 で虚偽拒否していた）
      // ではなく、第2シーケンス引数の静的型から引く（第1シーケンス
      // 側の elemForLambda と同じ規則）。静的型が引けない場合は
      // EnumValue 要素の実型名、それも無い場合は従来の値推定へ落とす。
      let secondElemAlias = null;
      {
        const stZ = args?.[0] ? exprStaticType(H, args[0], s) : null;
        const etZ = stZ ? elemTypeOfTypeText(String(stZ).replace(/^System\./, "")) : null;
        if (etZ) secondElemAlias = etZ;
      }
      if (!secondElemAlias) {
        const evZ = second.find((x) => x?.__adv === "EnumValue");
        if (evZ) secondElemAlias = evZ.__enumType;
      }
      if (!secondElemAlias)
        secondElemAlias = sysToAlias(inferElemSysFromValues(second));
      const n = Math.min(src.length, second.length);
      const out = [];
      for (let i = 0; i < n; i++)
        out.push(invokeLambda(env, rsLam, [src[i], second[i]], [elemForLambda, secondElemAlias]));
      return { value: withElemSys(out, inferElemSysFromValues(out)) };
    }
    // === 拡張フェーズ3 ブロックY2（C#）：ラムダ必須 LINQ の実行（ここまで） ===
    case "AsEnumerable": noPredArg(); return { value: withElemSys(src, srcSys) };
    case "ToArray": noPredArg(); return { value: withElemSys([...src], srcSys) };
    case "ToList": noPredArg(); return { value: makeList(src, sysElemName(H, sourceNode, s, src)) };
    case "ToHashSet": {
      noPredArg();
      // CFAM-CS-R15-02（修正バッチ58）：Distinct と同じく、重複
      // 排除後の要素数が確定しない場合は集合の状態を未確定にする。
      const hs = makeHashSet(src, sysElemName(H, sourceNode, s, src));
      if (dedupCountIndeterminate(H, hs)) markCollUnknown(H, hs, src);
      return { value: hs };
    }
    default: return null;
  }
}

// CFAM-CS-R12-01 是正（バッチ55）：配列引数の内容要約。要素ごとの
// 同一性文字列（derivedUnknown の被演算子同一性と同じ規則で、要素が
// 未確定値ならその同一性、オブジェクトならオブジェクト同一性）を
// 区切り付きで流し読みし、独立した2つの32ビットハッシュと要素数で
// 要約する。要素数に閾値を置かないため、100／101要素のような境界で
// 相関の有無が変わることはない。ハッシュは二重化しており、異なる
// 内容が同じ要約になる確率は無視できる水準に抑えている。
function arrayArgIdentitySummary(arr) {
  let h1 = 0x811c9dc5,
    h2 = 5381;
  const feed = (text) => {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 33) ^ c) >>> 0;
    }
  };
  for (const el of arr) {
    feed(derivedUnknown("配列要素", el).id ?? "");
    feed("\u0001");
  }
  return `array#${arr.length}#${h1.toString(36)}.${h2.toString(36)}`;
}

// === 修正バッチ57（CFAM-CS-R14-03／XPATH-R14-01）：未確定レシーバ ===
// レシーバが未確定文字列でも、引数が具体値であれば値に依存しない
// 検証（負の開始位置・長さ、誤型引数）は実 C# と同じく先に行える。
// また結果がレシーバに依存しない形（空文字列の検索、空の検索文字
// 配列）は具体レシーバと同じく定数へ畳む。該当すれば結果オブジェクト
// を返し、検証で止める場合は fail で投げ、それ以外は null を返す。
function unknownReceiverString(method, values, env) {
  const { H, fail } = env;
  const v0 = values[0], v1 = values[1], v2 = values[2];
  const concNum = (v) => (v !== undefined && !isUnk(H, v) && typeof v === "number" ? v : null);
  const conc = (v) => (v !== undefined && !isUnk(H, v) ? v : undefined);
  switch (method) {
    case "IndexOfAny": case "LastIndexOfAny": {
      if (v0 === null) fail("検索文字の配列が null です", "ArgumentNullException");
      if (Array.isArray(v0)) {
        if (v0.length === 0) return { value: -1 };
        const st = concNum(v1), ct = concNum(v2);
        if ((st !== null && st < 0) || (ct !== null && ct < 0))
          fail(`${method} の範囲が文字列の範囲外です`, "ArgumentOutOfRangeException");
      } else if (conc(v0) !== undefined)
        fail(`${method} の引数は char[] です`, "CompileError");
      return null;
    }
    case "IndexOf": case "LastIndexOf": {
      if (conc(v0) !== undefined) {
        if (typeof v0 !== "string") fail(`String.${method} の引数 は文字列です`, "CompileError");
        if (method === "IndexOf" && v0 === "" && values.length === 1) return { value: 0 };
      }
      const st = concNum(v1);
      if (st !== null && st < 0) fail(`String.${method} の開始位置が範囲外です`, "ArgumentOutOfRangeException");
      const ct = concNum(v2);
      if (ct !== null && ct < 0) fail(`String.${method} の範囲が文字列の範囲外です`, "ArgumentOutOfRangeException");
      return null;
    }
    case "Contains": case "StartsWith": case "EndsWith": {
      if (conc(v0) !== undefined) {
        if (typeof v0 !== "string") fail(`String.${method} の引数 は文字列です`, "CompileError");
        if (v0 === "") return { value: true };
      }
      return null;
    }
    case "Substring": {
      // 修正バッチ67（UC-CFAM-CS-R24-03 を欠陥として確定・是正）：
      // 引数個数の誤りが「この関数は説明に対応していません」と
      // いう帰属ずれの汎用停止に落ちていた（実 csc は CS1501）。
      if (values.length !== 1 && values.length !== 2)
        fail(`'Substring' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const st = concNum(v0);
      if (st !== null && st < 0) fail("String.Substring の開始位置が範囲外です", "ArgumentOutOfRangeException");
      const ln = concNum(v1);
      if (ln !== null && ln < 0) fail("String.Substring の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
      return null;
    }
    case "PadLeft": case "PadRight": {
      // 修正バッチ76（CFAM-CS-F1-04）：個数不正形は CS1501 で名指し
      // する（実 csc 8.0.428 実測。折り畳み結果レシーバ経路）。
      if (values.length < 1 || values.length > 2)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const w = concNum(v0);
      if (w !== null && w < 0) fail(`String.${method} の幅が負です`, "ArgumentOutOfRangeException");
      return null;
    }
    case "Remove": {
      const st = concNum(v0);
      if (st !== null && st < 0) fail("String.Remove の開始位置が範囲外です", "ArgumentOutOfRangeException");
      const ct = concNum(v1);
      if (ct !== null && ct < 0) fail("String.Remove の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
      return null;
    }
    case "Insert": {
      const ix = concNum(v0);
      if (ix !== null && ix < 0) fail("String.Insert の位置が範囲外です", "ArgumentOutOfRangeException");
      if (conc(v1) !== undefined && v1 !== null && typeof v1 !== "string")
        fail("String.Insert の第2引数は文字列です", "CompileError");
      return null;
    }
    case "Replace": {
      if (conc(v0) !== undefined) {
        if (typeof v0 !== "string") fail("String.Replace の第1引数は文字列または文字です", "CompileError");
        if (v0 === "") fail("置換元の文字列が空です", "ArgumentException");
      }
      if (conc(v1) !== undefined && v1 !== null && typeof v1 !== "string")
        fail("String.Replace の第2引数は文字列です", "CompileError");
      return null;
    }
    case "CompareTo": {
      if (conc(v0) !== undefined && v0 !== null && typeof v0 !== "string")
        fail("String.CompareTo の引数は文字列です", "CompileError");
      return null;
    }
    case "ToCharArray": {
      const st = concNum(v0), ln = concNum(v1);
      if ((st !== null && st < 0) || (ln !== null && ln < 0))
        fail("String.ToCharArray の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
      return null;
    }
    case "Split": {
      if (typeof v1 === "number" && !isUnk(H, v1) && v1 < 0)
        fail("String.Split の個数が負です", "ArgumentOutOfRangeException");
      return null;
    }
    case "CopyTo": {
      // レシーバの長さに依存しない側（負数・コピー先の範囲）だけを
      // 検証する。長さに依存する側は未対応停止に委ねる。
      const dest = values[1];
      const sI = concNum(v0), dI = concNum(values[2]), ct = concNum(values[3]);
      if (conc(dest) !== undefined && dest === null) fail("コピー先が null です", "ArgumentNullException");
      if ((sI !== null && sI < 0) || (dI !== null && dI < 0) || (ct !== null && ct < 0))
        fail("String.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (dI !== null && ct !== null && Array.isArray(dest) && dI + ct > dest.length)
        fail("String.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      return null;
    }
    default: return null;
  }
}

// === 修正バッチ61（XSEM-R18-03）：未確定レシーバの値非依存検証 ===
// メンバーの存在・引数個数・書式指定はレシーバの値に依存しないため、
// レシーバが未確定でも具体レシーバと同じ検証を発火させる。従来は
// 未確定レシーバへの呼び出しが検証を全面素通しし、存在しない
// メンバー・引数過剰・未対応書式まで未確定結果として受理していた
// （R16-06／R17-03 と同根の汎用ディスパッチ表面。バッチ60の書式
// 是正は Format／AppendFormat 経路のみだった）。
// 戻り値："ok"＝検証通過（結果は未確定として伝播してよい）、
// "stop"＝具体レシーバでも汎用停止（ディスパッチの戻り null）に
// なる形。静的型が特定できないレシーバは "ok"（従来どおり伝播し、
// 誤停止を避ける）。検証表は具体レシーバ側ハンドラの受理範囲と
// 実 C# のオーバーロード（実 csc 8.0.428：存在しないメンバーは
// CS1061、引数個数の不一致は CS1501）に一致させる。
const UNKNOWN_RECEIVER_METHODS = {
  // 修正バッチ78（F3-CS-01）：ToUpper／ToLower の (CultureInfo) 形と
  // Split の3引数形（StringSplitOptions 付き）も実在形として伝播
  // 対象に含める（型不正形は静的照合が評価前に CS1503／CS1501 で
  // 止めるため、本表の拡張で誤受理にはならない）。
  string: { Substring: [1, 2], IndexOf: [1, 2, 3], LastIndexOf: [1, 2, 3], IndexOfAny: [1, 2, 3], LastIndexOfAny: [1, 2, 3], Contains: [1], StartsWith: [1], EndsWith: [1], PadLeft: [1, 2], PadRight: [1, 2], Remove: [1, 2], Insert: [2], Replace: [2], Split: [0, 1, 2, 3], Trim: [0, 1], TrimStart: [0, 1], TrimEnd: [0, 1], ToUpper: [0, 1], ToLower: [0, 1], ToUpperInvariant: [0], ToLowerInvariant: [0], ToCharArray: [0, 2], CompareTo: [1], Equals: [1], Clone: [0], CopyTo: [4], ToString: [0], Normalize: [0, 1] },
  decimal: { ToString: [0, 1], Equals: [1], CompareTo: [1] },
  datetime: { Add: [1], AddDays: [1], AddHours: [1], AddMilliseconds: [1], AddMinutes: [1], AddMonths: [1], AddSeconds: [1], AddTicks: [1], AddYears: [1], Subtract: [1], CompareTo: [1], Equals: [1], ToString: [0, 1], ToLongDateString: [0], ToLongTimeString: [0], ToShortDateString: [0], ToShortTimeString: [0] },
  timespan: { Add: [1], Subtract: [1], Negate: [0], Duration: [0], CompareTo: [1], Equals: [1], ToString: [0, 1] },
  char: { ToString: [0], Equals: [1], CompareTo: [1] },
};
const UNKNOWN_RECEIVER_PROPS = {
  string: new Set(["Length"]),
  decimal: new Set(),
  datetime: new Set(["Year", "Month", "Day", "Hour", "Minute", "Second", "Millisecond", "Date", "TimeOfDay", "DayOfWeek", "DayOfYear", "Ticks"]),
  timespan: new Set(["Days", "Hours", "Minutes", "Seconds", "Milliseconds", "TotalDays", "TotalHours", "TotalMinutes", "TotalSeconds", "TotalMilliseconds", "Ticks"]),
  char: new Set(),
};
// === 修正バッチ62（XSEM-R19-02／CFAM-CS-R19-01(β)）：式位置の
// 派生レシーバの静的型解決 ===
// バッチ61の検証はレシーバが「変数／キャスト／文字列を返す式」の
// 場合にだけ結線されており、(n + 1)・int.Parse(u)・u.Length・
// inner.Count・inner[0]・u.Split(',')・First() 等の式位置で得た
// 未確定スカラーは型を持たない「未確定の対象」として一律に不透明
// ディスパッチされ、メンバー存在・引数個数・プロパティ判定が
// 全面素通しになっていた（同じ値を変数へ代入すれば正しく停止
// する表面間矛盾。実 csc 8.0.428 ではいずれも CS1061／CS1501）。
// ここでは式の形から静的型が構文的に確定する範囲だけを解決し、
// 解決できない形（LINQ 遅延シーケンスの結果等）は null を返して
// 従来どおり伝播させる（誤停止を避ける）。同一性セマンティクス
// （valueIdentity＋第3ハッシュ）には触れない。
const NUMERIC_TYPE_NAMES = ["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double", "decimal"];
function splitGenericArgsText(text) {
  // 修正バッチ70（UC-XPARSE-R27-03）：splitTypeArgs と同じく、配列
  // ランク指定子内のカンマでは分割しない。
  const out = [];
  let depth = 0, bdepth = 0, cur = "";
  for (const ch of String(text)) {
    if (ch === "<") depth++;
    else if (ch === ">") depth--;
    else if (ch === "[") bdepth++;
    else if (ch === "]") bdepth--;
    if (ch === "," && depth === 0 && bdepth === 0) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
function parseGenericTypeText(t) {
  const m = String(t || "").replace(/^System\.Collections\.Generic\./, "").match(/^([A-Za-z_][\w.]*)\s*<(.+)>$/);
  if (!m) return null;
  return { base: m[1], args: splitGenericArgsText(m[2]) };
}
function elemTypeOfTypeText(t) {
  if (t.endsWith("[]")) return t.slice(0, -2);
  const g = parseGenericTypeText(t);
  if (!g) return null;
  if (["List", "HashSet", "Queue", "Stack", "IEnumerable", "IReadOnlyList", "ICollection", "IReadOnlyCollection", "ReadOnlyCollection"].includes(g.base)) return g.args[0];
  // 修正バッチ63（XSEM-R20-02）：Dictionary が要素型表に無く、
  // callResultType 内の Dictionary 分岐（GetValueOrDefault 等）が
  // 到達不能になっていた。辞書の列挙要素は KeyValuePair<K, V>。
  if (g.base === "Dictionary") return `KeyValuePair<${g.args[0]}, ${g.args[1]}>`;
  if (g.base === "KeyCollection") return g.args[0];
  if (g.base === "ValueCollection") return g.args[1];
  // 修正バッチ65（統合件1）：ToLookup の戻り ILookup<K, V> の
  // モデル型 Lookup<K, V>。列挙要素は Grouping<K, V>（IGrouping）。
  if (g.base === "Lookup") return `Grouping<${g.args[0]}, ${g.args[1]}>`;
  if (g.base === "Grouping") return g.args[1];
  return null;
}
function memberResultType(recvType, name) {
  const t = String(recvType || "").replace(/^System\./, "");
  if (t === "string") return name === "Length" ? "int" : null;
  if (t.endsWith("[]"))
    return name === "Length" ? "int" : name === "LongLength" ? "long" : name === "Rank" ? "int" : null;
  const g = parseGenericTypeText(t);
  if (g) {
    if (g.base === "List") return name === "Count" || name === "Capacity" ? "int" : null;
    if (["HashSet", "Queue", "Stack"].includes(g.base)) return name === "Count" ? "int" : null;
    // 修正バッチ63（CFAM-CS-R20-01(α)）：Dictionary の Keys／Values
    // ビューの型を合成型名で返し、ビュー要素の LINQ 連鎖
    // （d.Values.First() 等）の要素型解決が届くようにする。
    if (g.base === "Dictionary") {
      if (name === "Count") return "int";
      if (name === "Keys") return `KeyCollection<${g.args[0]}, ${g.args[1]}>`;
      if (name === "Values") return `ValueCollection<${g.args[0]}, ${g.args[1]}>`;
      return null;
    }
    if (g.base === "KeyCollection" || g.base === "ValueCollection") return name === "Count" ? "int" : null;
    // 修正バッチ65（統合件1）：Lookup／Grouping のメンバー。
    if (g.base === "Lookup") return name === "Count" ? "int" : null;
    if (g.base === "Grouping") {
      if (name === "Key") return g.args[0];
      if (name === "Count") return "int";
      return null;
    }
    // 修正バッチ64（XSEM-R21-01(γ)）：AsReadOnly の戻り型。
    if (g.base === "ReadOnlyCollection") return name === "Count" ? "int" : null;
    if (g.base === "KeyValuePair") return name === "Key" ? g.args[0] : name === "Value" ? g.args[1] : null;
    return null;
  }
  if (t === "DateTime") {
    if (["Year", "Month", "Day", "Hour", "Minute", "Second", "Millisecond", "DayOfYear"].includes(name)) return "int";
    if (name === "Ticks") return "long";
    if (name === "Date") return "DateTime";
    if (name === "TimeOfDay") return "TimeSpan";
    return null;
  }
  if (t === "TimeSpan") {
    if (["Days", "Hours", "Minutes", "Seconds", "Milliseconds"].includes(name)) return "int";
    if (["TotalDays", "TotalHours", "TotalMinutes", "TotalSeconds", "TotalMilliseconds"].includes(name)) return "double";
    if (name === "Ticks") return "long";
    return null;
  }
  if (t === "StringBuilder" || t === "Text.StringBuilder")
    return name === "Length" || name === "Capacity" ? "int" : null;
  return null;
}
const PARSE_RESULT_TYPES = { int: "int", Int32: "int", long: "long", Int64: "long", short: "short", Int16: "short", uint: "uint", UInt32: "uint", ulong: "ulong", UInt64: "ulong", ushort: "ushort", UInt16: "ushort", byte: "byte", Byte: "byte", sbyte: "sbyte", SByte: "sbyte", double: "double", Double: "double", float: "float", Single: "float", bool: "bool", Boolean: "bool", decimal: "decimal", Decimal: "decimal", DateTime: "DateTime", TimeSpan: "TimeSpan", char: "char", Char: "char" };
// === 修正バッチ65（統合件1・2）：解決表の格子化 ===
// バッチ64までの解決表はメソッド名の列挙で、列挙の外側（遅延
// シーケンス／静的形の Sum／Min／Max／Average、Contains／
// SequenceEqual、ToDictionary／ToLookup）で解決が null に落ち、
// 値非依存検証が素通しした（XSEM-R22-01／CFAM-CS-R22-01）。
// 列挙の追加ではなく、「メソッド族（個数／bool／数値集約／
// 実体化変換）×レシーバ出自（解決済み要素型／遅延シーケンス／
// 静的形／文字列）」の格子で網羅する。ConvertAll の要素型は
// レシーバ要素型ではなくラムダ出力型で解決する（統合件2）。
// ラムダ引数の静的出力型：仮引数へ要素型を一時的に割り当てて
// 本体の静的型を取り、状態は元へ戻す（実行はしない）。
function lambdaOutputType(H, argNode, s, depth, elemType) {
  if (!argNode || argNode.k !== "lambda" || !argNode.body || !elemType) return null;
  if (!s?.types) return null;
  const params = argNode.params || [];
  if (!params.length) return null;
  const saved = params.map((p) => ({
    name: p.name,
    hasT: Object.hasOwn(s.types, p.name),
    t: s.types[p.name],
  }));
  try {
    params.forEach((p, i) => {
      const t = i === 0 ? elemType : "int";
      if (t) s.types[p.name] = t;
      else delete s.types[p.name];
    });
    const t = exprStaticType(H, argNode.body, s, depth + 1);
    return t ? String(t).replace(/^System\./, "") : null;
  } catch {
    return null;
  } finally {
    for (const sv of saved) {
      if (sv.hasT) s.types[sv.name] = sv.t;
      else delete s.types[sv.name];
    }
  }
}
// 修正バッチ66（CFAM-CS-R23-01）：2引数ラムダ（Join／GroupJoin の
// 結果セレクタ）の静的出力型。第1引数・第2引数へ別々の型を割り当てる。
function lambdaOutputType2(H, argNode, s, depth, t1, t2) {
  if (!argNode || argNode.k !== "lambda" || !argNode.body) return null;
  if (!s?.types) return null;
  const params = argNode.params || [];
  if (!params.length) return null;
  const saved = params.map((p) => ({ name: p.name, hasT: Object.hasOwn(s.types, p.name), t: s.types[p.name] }));
  try {
    params.forEach((p, i) => {
      const t = i === 0 ? t1 : i === 1 ? t2 : "int";
      if (t) s.types[p.name] = t;
      else delete s.types[p.name];
    });
    const t = exprStaticType(H, argNode.body, s, depth + 1);
    return t ? String(t).replace(/^System\./, "") : null;
  } catch {
    return null;
  } finally {
    for (const sv of saved) {
      if (sv.hasT) s.types[sv.name] = sv.t;
      else delete s.types[sv.name];
    }
  }
}
// Aggregate の戻り型（インスタンス形の引数列基準）：種なし＝要素型、
// 種あり＝種の型、3引数形＝結果セレクタの出力型。
function aggregateResultType(H, args, s, depth, elem) {
  if (!args?.length) return null;
  if (args.length === 1) return elem;
  const seedT = exprStaticType(H, args[0], s, depth + 1);
  const seed = seedT ? String(seedT).replace(/^System\./, "") : null;
  if (args.length >= 3 && seed) {
    const out = lambdaOutputType(H, args[2], s, depth + 1, seed);
    return out ?? seed;
  }
  return seed;
}
// Join／GroupJoin の結果要素型（結果セレクタの出力型）。
function joinResultElem(H, node, s, depth, outerElem, innerSeqNode, resultIdx) {
  if (!outerElem) return null;
  const innerElem =
    (innerSeqNode ? seqElemType(H, innerSeqNode, s, depth + 1) : null) ??
    (() => { const t = innerSeqNode ? exprStaticType(H, innerSeqNode, s, depth + 1) : null; const ts = t ? String(t).replace(/^System\./, "") : null; return ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null; })();
  const rs = node.args?.[resultIdx];
  if (!rs) return null;
  if (node.target?.name === "GroupJoin")
    return lambdaOutputType2(H, rs, s, depth + 1, outerElem, innerElem ? `IEnumerable<${innerElem}>` : null);
  return lambdaOutputType2(H, rs, s, depth + 1, outerElem, innerElem);
}
// 数値集約族の戻り型（要素型から構文的に決まる範囲だけ）。
// Sum は要素型そのもの（char は int へ昇格）、Average は整数系
// から double、Min／Max は要素型そのもの。
function numericAggregateResult(method, elem) {
  if (!elem) return null;
  const e = String(elem).replace(/^System\./, "");
  const lower = e.toLowerCase();
  if (method === "Min" || method === "Max") return e;
  // 修正バッチ70（CFAM-CS 参考分離の欠陥化）：Sum／Average の実在
  // オーバーロードは要素型 int／long／float／double／decimal（と
  // その nullable 形）だけであり、byte／sbyte／short／ushort／
  // uint／ulong／bool には存在しない（実 csc 8.0.428 実測：
  // いずれも CS1929。uint／ulong の Sum も存在しない）。従来は
  // NUMERIC_TYPE_NAMES（数値型一般）で判定していたため、byte
  // シーケンス等の Sum／Average が素通ししていた。char は文字列
  // レシーバの確立表面のため集約照合側の免除に委ね、ここでは
  // 従来どおり int を返す。
  const aggBase = lower.endsWith("?") ? lower.slice(0, -1) : lower;
  const AGG_OVERLOAD_ELEMS = ["int", "long", "float", "double", "decimal"];
  if (method === "Sum") {
    if (lower === "char") return "int";
    return AGG_OVERLOAD_ELEMS.includes(aggBase) ? e : null;
  }
  if (method === "Average") {
    if (!AGG_OVERLOAD_ELEMS.includes(aggBase)) return null;
    if (aggBase === "float") return "float";
    if (aggBase === "double") return "double";
    if (aggBase === "decimal") return "decimal";
    return "double";
  }
  return null;
}
// 実体化変換のうち辞書化（ToDictionary／ToLookup）の戻り型。
// キー／値はラムダ出力型で決まり、値セレクタが無ければ要素型。
function dictMaterializeResult(H, node, s, depth, elem, keyArgIdx) {
  if (!elem) return null;
  const args = node.args || [];
  const keyNode = args[keyArgIdx];
  const valNode = args[keyArgIdx + 1];
  const K = (keyNode ? lambdaOutputType(H, keyNode, s, depth + 1, elem) : null) ?? elem;
  const V = valNode ? (lambdaOutputType(H, valNode, s, depth + 1, elem) ?? elem) : elem;
  return { K, V };
}
// 遅延シーケンス式の要素型：起点の解決済み要素型を、要素型を
// 保存する変換（Where／Distinct／Skip 等）越しに辿り、Select
// 系はラムダ出力型で置き換える。辿れない形は null（伝播）。
function seqElemType(H, node, s, depth) {
  if (!node || depth > 10) return null;
  const t = exprStaticType(H, node, s, depth + 1);
  if (t) {
    const ts = String(t).replace(/^System\./, "");
    if (ts === "string") return "char";
    return elemTypeOfTypeText(ts);
  }
  if (node.k === "ternary") {
    const a = seqElemType(H, node.then, s, depth + 1);
    const b = seqElemType(H, node.els, s, depth + 1);
    return a && a === b ? a : null;
  }
  if (node.k !== "call" || node.target?.k !== "member") return null;
  const m = node.target.name;
  const recvElem = seqElemType(H, node.target.target, s, depth + 1);
  // 修正バッチ68（CFAM-CS-R25-01）：要素取得メソッドの結果は
  // シーケンスではなく要素そのものである。その要素型を「結果の
  // 要素型」として返すことで、後段の集約照合（Sum 等）が要素型を
  // 入力として受け取れるようにする（従来はここで型が落ち、
  // string 要素への Sum が素通ししていた）。
  if (["First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault", "Min", "Max", "Find", "FindLast"].includes(m))
    return recvElem;
  if (m === "Select") {
    if (!recvElem) return null;
    const out = lambdaOutputType(H, node.args?.[0], s, depth + 1, recvElem);
    if (out) return out;
    // 修正バッチ67（CFAM-CS-R24-05）：セレクタ本体が遅延シーケンス
    // を返す呼び出し（入れ子の Select 等）の場合、本体の静的型は
    // 解決できないが、本体シーケンスの要素型は辿れる。その場合
    // Select の要素型は IEnumerable<本体要素型> そのものである。
    const body = node.args?.[0]?.k === "lambda" ? node.args[0].body : null;
    if (body?.k === "call") {
      const innerElem = seqElemType(H, body, s, depth + 1);
      if (innerElem) return `IEnumerable<${innerElem}>`;
    }
    return null;
  }
  if (m === "SelectMany") {
    if (!recvElem) return null;
    const out = lambdaOutputType(H, node.args?.[0], s, depth + 1, recvElem);
    let innerElem = null;
    if (out) innerElem = out === "string" ? "char" : elemTypeOfTypeText(String(out).replace(/^System\./, ""));
    // 修正バッチ67（CFAM-CS-R24-05）：コレクションセレクタの本体が
    // 遅延 Select 連鎖など静的型が解決できない形の場合、ラムダ
    // 本体式そのものをシーケンスとして辿り直す（従来はここで
    // 要素型が落ち、平坦化後の集約が素通ししていた）。
    if (!innerElem) {
      const body = node.args?.[0]?.k === "lambda" ? node.args[0].body : null;
      if (body) innerElem = seqElemType(H, body, s, depth + 1);
    }
    if (!innerElem) return null;
    // 結果セレクタ付きオーバーロードはその出力型が要素型になる。
    const rs = node.args?.[1];
    if (rs?.k === "lambda") {
      const rout = lambdaOutputType2(H, rs, s, depth + 1, recvElem, innerElem);
      if (rout) return rout;
    }
    return innerElem;
  }
  if (m === "Cast" || m === "OfType") {
    // 修正バッチ66（CFAM-CS-R23-01(γ)）：要素型は型引数 <T> から辿る。
    const ta = node.target?.typeArgs?.[0];
    return ta ? String(ta).replace(/^System\./, "") : null;
  }
  if (m === "Join" || m === "GroupJoin") {
    if (!recvElem) return null;
    return joinResultElem(H, node, s, depth, recvElem, node.args?.[0], 3);
  }
  if (m === "ConvertAll") {
    if (!recvElem) return null;
    return lambdaOutputType(H, node.args?.[0], s, depth + 1, recvElem) ?? recvElem;
  }
  if (m === "GroupBy") {
    if (!recvElem) return null;
    const k = lambdaOutputType(H, node.args?.[0], s, depth + 1, recvElem);
    if (!k) return null;
    // 修正バッチ67（CFAM-CS-R24-02）：第2引数の要素セレクタは
    // Grouping の要素型へ反映する（従来はレシーバ要素型のまま
    // で、グループ内集約の適用可能性が誤判定されていた。
    // ToLookup 側は dictMaterializeResult で正しく消費されて
    // いた対照）。2引数ラムダは結果セレクタ形として扱う。
    const second = node.args?.[1];
    let elemOut = recvElem;
    if (second?.k === "lambda") {
      if ((second.params || []).length >= 2) {
        const rout = lambdaOutputType2(H, second, s, depth + 1, k, `IEnumerable<${recvElem}>`);
        return rout ?? null;
      }
      const eout = lambdaOutputType(H, second, s, depth + 1, recvElem);
      if (eout) elemOut = eout;
    }
    // 修正バッチ68（CFAM-CS-R25-05）：キー＋要素＋結果セレクタの
    // 3引数形では、シーケンスの要素型は Grouping ではなく結果
    // セレクタの出力型である。従来は要素セレクタ併用時に結果
    // セレクタを無視して Grouping を返していたため、正当な結果
    // セレクタ形が集約不適合（CS1929）と誤判定されていた。
    const third = node.args?.[2];
    if (third?.k === "lambda" && (third.params || []).length >= 2) {
      const rout = lambdaOutputType2(H, third, s, depth + 1, k, `IEnumerable<${elemOut}>`);
      if (rout) return rout;
    }
    return `Grouping<${k}, ${elemOut}>`;
  }
  if (m === "Zip") {
    // 修正バッチ67（CFAM-CS-R24-01）：Zip の要素型は結果セレクタ
    // の出力型で決まる（従来は第1レシーバ要素型を保持し、素通し
    // と行き過ぎの両方向が起きていた。バッチ66の Join／GroupJoin
    // の結果セレクタ解決と同機構）。セレクタ無し形の要素は
    // ValueTuple であり、数値ではない型として返す。
    if (!recvElem) return null;
    const secondNode = node.args?.[0];
    const secondElem = secondNode
      ? (seqElemType(H, secondNode, s, depth + 1) ??
        (() => { const t = exprStaticType(H, secondNode, s, depth + 1); const ts = t ? String(t).replace(/^System\./, "") : null; return ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null; })())
      : null;
    const sel = node.args?.[1];
    if (sel?.k === "lambda") {
      const out = lambdaOutputType2(H, sel, s, depth + 1, recvElem, secondElem);
      return out ?? null;
    }
    if (secondElem) return `(${recvElem}, ${secondElem})`;
    return null;
  }
  if (
    ["Where", "Distinct", "Skip", "Take", "SkipWhile", "TakeWhile", "OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending", "Reverse", "AsEnumerable", "Concat", "Union", "Intersect", "Except", "Append", "Prepend", "DefaultIfEmpty", "ToList", "ToArray", "ToHashSet", "FindAll", "AsReadOnly"].includes(m)
  )
    return recvElem;
  return null;
}
// 遅延シーケンス（要素型が解決できない出自）に対する格子。
// 個数／bool 族は要素型に依存せず常に解決する。数値集約は
// 要素型（辿れる場合）から決まる。要素抽出（First 等）と
// ToList／ToArray の実体化は意図的伝播の境界として解決しない
// （統合報告書64 §3）。辞書化変換は戻り型が確定するため解決
// する（CFAM-CS-R22-01(δ)）。
function deferredLatticeResult(H, node, method, elem, s, depth) {
  if (method === "Count") return "int";
  if (method === "LongCount") return "long";
  if (["Any", "All", "Contains", "SequenceEqual"].includes(method)) return "bool";
  if (["Sum", "Min", "Max", "Average"].includes(method)) {
    let eff = elem;
    const sel = node.args?.[0];
    if (sel?.k === "lambda" && elem) {
      const out = lambdaOutputType(H, sel, s, depth + 1, elem);
      if (out) eff = out;
    }
    return numericAggregateResult(method, eff);
  }
  if (method === "Aggregate") return aggregateResultType(H, node.args, s, depth, elem);
  if (method === "ToDictionary" || method === "ToLookup") {
    const kv = dictMaterializeResult(H, node, s, depth, elem, 0);
    if (!kv) return null;
    return method === "ToDictionary" ? `Dictionary<${kv.K}, ${kv.V}>` : `Lookup<${kv.K}, ${kv.V}>`;
  }
  return null;
}
function callResultType(H, node, s, depth) {
  const target = node.target;
  if (!target || target.k !== "member") return null;
  const method = target.name;
  if (method === "ToString") return "string";
  // 静的呼び出し（型名.メソッド名）
  const staticName = typeof H.callName === "function" ? H.callName(target) : null;
  if (staticName) {
    const dot = staticName.lastIndexOf(".");
    const typePart = dot >= 0 ? staticName.slice(0, dot) : "";
    const baseName = typePart.slice(typePart.lastIndexOf(".") + 1);
    if (PARSE_RESULT_TYPES[baseName] && method === "Parse") return PARSE_RESULT_TYPES[baseName];
    if (PARSE_RESULT_TYPES[baseName] && method === "TryParse") return "bool";
    if ((baseName === "string" || baseName === "String") && ["Concat", "Join", "Format", "Copy", "Intern"].includes(method)) return "string";
    if (staticName === "Console.ReadLine") return "string";
    if (staticName === "Convert.ToString") return "string";
    // 修正バッチ63（XSEM-R20-01(a)(c)）：Math／Convert のスカラー
    // 戻りと Enumerable の生成系戻りも解決する。従来は表に無く、
    // 戻りレシーバへの未収録名・個数過剰・書式が全て素通しだった
    // （実 csc 8.0.428 では CS1061）。Math.Max／Min／Clamp／Abs は
    // 引数型、Pow／Sqrt 等は double、Round／Floor／Ceiling／
    // Truncate は引数型（double／decimal）を返す実 API どおり。
    if (baseName === "Convert") {
      const conv = { ToInt32: "int", ToInt64: "long", ToInt16: "short", ToUInt32: "uint", ToUInt64: "ulong", ToUInt16: "ushort", ToDouble: "double", ToSingle: "float", ToDecimal: "decimal", ToBoolean: "bool", ToChar: "char", ToByte: "byte", ToSByte: "sbyte", ToDateTime: "DateTime" }[method];
      if (conv) return conv;
      // 修正バッチ129（RG-1596）：文字列・配列・object を返す Convert
      // メソッドも実 API どおり解決する。従来は表に無く、呼び出し側
      // （c-family の配列照合 csRhsArrayIncompat 等）が変換元型を特定
      // できず、byte[] 宣言・代入への FromBase64String の不一致が
      // 素通しになっていた（実 Roslyn csc 8.0.428 実測：戻り型は
      // FromBase64String／FromBase64CharArray／FromHexString が
      // byte[]、ToBase64CharArray が char[]、ToBase64String／
      // ToHexString が string、ChangeType が object）。
      const conv2 = { ToBase64String: "string", ToHexString: "string", FromBase64String: "byte[]", FromBase64CharArray: "byte[]", FromHexString: "byte[]", ToBase64CharArray: "char[]", ChangeType: "object" }[method];
      if (conv2) return conv2;
    }
    if (baseName === "Char" || baseName === "char") {
      // 修正バッチ129（RG-1596）：Char の数値・大小変換も実 API どおり
      // 解決する（GetNumericValue は double、ToLower／ToUpper 系は
      // char。従来は表に無く int 倒れで変換検査をすり抜けていた）。
      if (method === "GetNumericValue") return "double";
      if (["ToLower", "ToUpper", "ToLowerInvariant", "ToUpperInvariant"].includes(method)) return "char";
      return null;
    }
    if (baseName === "Math") {
      let argT = node.args?.length ? exprStaticType(H, node.args[0], s, depth + 1) : null;
      // 修正バッチ129（RG-1596）：単項 -, +, ~ で包んだ引数（Math.Abs
      // (-1.5) 等）は exprStaticType が単項形を解決しないため、内側の
      // 型へ C# の単項昇格（sbyte／byte／short／ushort／char→int、
      // uint→long）を適用して引く。
      if (!argT && node.args?.[0]?.k === "unary" && ["-", "+", "~"].includes(node.args[0].op)) {
        const inner = exprStaticType(H, node.args[0].arg, s, depth + 1);
        if (inner) argT = ["sbyte", "byte", "short", "ushort", "char"].includes(inner) ? "int" : inner === "uint" ? "long" : inner;
      }
      if (["Max", "Min", "Clamp", "Abs"].includes(method))
        return argT && NUMERIC_TYPE_NAMES.includes(String(argT).toLowerCase()) ? String(argT) : null;
      if (["Round", "Floor", "Ceiling", "Truncate"].includes(method))
        return argT === "double" || argT === "decimal" ? argT : null;
      if (method === "Sign") return "int";
      if (method === "BigMul") return "long";
      if (["Pow", "Sqrt", "Log", "Log2", "Log10", "Exp", "Sin", "Cos", "Tan", "Asin", "Acos", "Atan", "Atan2", "Sinh", "Cosh", "Tanh", "Cbrt", "IEEERemainder"].includes(method)) return "double";
      return null;
    }
    if (baseName === "Enumerable") {
      // 修正バッチ68（CFAM-CS-R25-06）：Empty<T> は引数なしの
      // ジェネリック静的呼び出しで、要素型は型引数から確定する。
      if (method === "Empty") {
        const ta = target.typeArgs?.[0];
        return ta ? `IEnumerable<${String(ta).replace(/^System\./, "")}>` : null;
      }
      // Range／Repeat は要素型が定義から構文的に確定する
      // （IEnumerable<int>／IEnumerable<T>）ため、遅延シーケンスの
      // 意図的伝播（Where／Select 系）とは区別して解決する。
      if (method === "Range") return "IEnumerable<int>";
      if (method === "Repeat") {
        const argT = node.args?.length ? exprStaticType(H, node.args[0], s, depth + 1) : null;
        return argT ? `IEnumerable<${argT}>` : null;
      }
      // 修正バッチ64（XSEM-R21-01(ε)）：拡張メソッドの静的呼出形
      // （Enumerable.Count(inner) 等）。第1引数がレシーバになる
      // 形で、インスタンス形は是正済みだったのに静的形だけが
      // 表に無く検証が素通しだった（実 csc CS1061）。集約戻り
      // （int／long／bool）は要素型に依存しないため、第1引数の
      // 型が遅延シーケンス等で解決できない場合も返す。要素・
      // 実体化の戻りは第1引数の要素型が確定する場合だけ返す。
      if (node.args?.length) {
        if (method === "Count") return "int";
        if (method === "LongCount") return "long";
        if (method === "Any" || method === "All") return "bool";
        // 修正バッチ65（統合件1）：bool 族の残り（Contains／
        // SequenceEqual）も要素型に依存せず解決する。数値集約・
        // 辞書化は第1引数が遅延シーケンスでも要素型を辿る。
        if (method === "Contains" || method === "SequenceEqual") return "bool";
        // 修正バッチ66（CFAM-CS-R23-01）：静的形の Aggregate／Join／
        // Cast／OfType も解決する（Aggregate は引数が1つずれる）。
        if (method === "Aggregate") {
          const srcElem =
            (() => { const t0 = exprStaticType(H, node.args[0], s, depth + 1); const ts = t0 ? String(t0).replace(/^System\./, "") : null; return ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null; })() ??
            seqElemType(H, node.args[0], s, depth + 1);
          const rest = (node.args || []).slice(1);
          if (rest.length === 1) return srcElem;
          if (rest.length >= 2) {
            const seedT = exprStaticType(H, rest[0], s, depth + 1);
            const seed = seedT ? String(seedT).replace(/^System\./, "") : null;
            if (rest.length >= 3 && seed) return lambdaOutputType(H, rest[2], s, depth + 1, seed) ?? seed;
            return seed;
          }
          return null;
        }
        if (method === "Cast" || method === "OfType") {
          const ta = target.typeArgs?.[0];
          if (ta) return `IEnumerable<${String(ta).replace(/^System\./, "")}>`;
        }
        if (method === "Join" || method === "GroupJoin") {
          const t0 = exprStaticType(H, node.args[0], s, depth + 1);
          const ts0 = t0 ? String(t0).replace(/^System\./, "") : null;
          const outerElem = (ts0 === "string" ? "char" : ts0 ? elemTypeOfTypeText(ts0) : null) ?? seqElemType(H, node.args[0], s, depth + 1);
          const out = joinResultElem(H, node, s, depth, outerElem, node.args?.[1], 4);
          return out ? `IEnumerable<${out}>` : null;
        }
        const argT = exprStaticType(H, node.args[0], s, depth + 1);
        const argRts = argT ? String(argT).replace(/^System\./, "") : null;
        const aElem =
          (argRts === "string" ? "char" : argRts ? elemTypeOfTypeText(argRts) : null) ??
          seqElemType(H, node.args[0], s, depth + 1);
        if (aElem) {
          if (["First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault", "Min", "Max"].includes(method)) return aElem;
          if (["Sum", "Average"].includes(method)) {
            let eff = aElem;
            const sel = node.args[1];
            if (sel?.k === "lambda") {
              const out = lambdaOutputType(H, sel, s, depth + 1, aElem);
              if (out) eff = out;
            }
            return numericAggregateResult(method, eff);
          }
          if (method === "ToList") return `List<${aElem}>`;
          if (method === "ToArray") return `${aElem}[]`;
          // 修正バッチ67（CFAM-CS-R24-04）：静的形の ToHashSet も
          // 実体化格子へ加える（インスタンス形と同バッチ）。
          if (method === "ToHashSet") return `HashSet<${aElem}>`;
          // 修正バッチ67（CFAM-CS-R24-01）：静的形の Zip は結果
          // セレクタの出力型のシーケンス（セレクタ無し形は
          // ValueTuple のシーケンス）。
          if (method === "Zip") {
            const bNode = node.args[1];
            const bElem = bNode
              ? (seqElemType(H, bNode, s, depth + 1) ??
                (() => { const t = exprStaticType(H, bNode, s, depth + 1); const ts = t ? String(t).replace(/^System\./, "") : null; return ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null; })())
              : null;
            const sel = node.args[2];
            if (sel?.k === "lambda") {
              const out = lambdaOutputType2(H, sel, s, depth + 1, aElem, bElem);
              return out ? `IEnumerable<${out}>` : null;
            }
            return bElem ? `IEnumerable<(${aElem}, ${bElem})>` : null;
          }
          if (method === "ToDictionary" || method === "ToLookup") {
            const kv = dictMaterializeResult(H, node, s, depth, aElem, 1);
            if (kv) return method === "ToDictionary" ? `Dictionary<${kv.K}, ${kv.V}>` : `Lookup<${kv.K}, ${kv.V}>`;
          }
        }
      }
      return null;
    }
    // 修正バッチ64（XSEM-R21-01(ζ)）：TimeSpan の静的ファクトリ。
    // 三項の分岐に現れると分岐型が解決できず三項全体が検証対象
    // から落ちていた（単独形は具体値経路で停止する）。
    if (baseName === "TimeSpan") {
      if (["FromDays", "FromHours", "FromMinutes", "FromSeconds", "FromMilliseconds", "FromMicroseconds", "FromTicks"].includes(method)) return "TimeSpan";
      return null;
    }
  }
  const rt = exprStaticType(H, target.target, s, depth + 1);
  if (!rt) {
    // 修正バッチ64（XSEM-R21-01(δ)）＋修正バッチ65（統合件1）：
    // 遅延シーケンス上の戻りを格子で解決する。Where／Select 等
    // の戻りは要素型が解決できない（意図的残置の境界）ため rt
    // が null になるが、個数／bool 族の戻り型は要素型に依存せ
    // ず、数値集約の戻り型は起点の要素型から辿って決まり、
    // 辞書化変換の戻り型も確定する。要素抽出（First 等）と
    // ToList／ToArray の実体化は従来どおり伝播のまま（境界の
    // 維持）。レシーバが遅延チェーンの形をしていない場合は
    // 従来どおり解決しない（行き過ぎ防止）。
    if (
      target.target?.k === "call" &&
      target.target.target?.k === "member" &&
      ["Where", "Select", "SelectMany", "OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending", "Skip", "Take", "SkipWhile", "TakeWhile", "Distinct", "Cast", "OfType", "Concat", "Union", "Intersect", "Except", "Reverse", "AsEnumerable", "DefaultIfEmpty", "GroupBy", "Zip", "Append", "Prepend", "ToList", "ToArray", "ToHashSet", "FindAll", "AsReadOnly", "ConvertAll", "ToDictionary", "ToLookup", "Join", "GroupJoin", "Aggregate"].includes(target.target.target.name)
    ) {
      const elem = seqElemType(H, target.target, s, depth + 1);
      return deferredLatticeResult(H, node, method, elem, s, depth);
    }
    return null;
  }
  const rts = String(rt).replace(/^System\./, "");
  if (rts === "string") {
    if (["Substring", "Replace", "ToUpper", "ToLower", "ToUpperInvariant", "ToLowerInvariant", "Trim", "TrimStart", "TrimEnd", "Insert", "Remove", "PadLeft", "PadRight", "Normalize", "Clone"].includes(method)) return "string";
    if (method === "Split") return "string[]";
    if (method === "ToCharArray") return "char[]";
    if (["IndexOf", "LastIndexOf", "IndexOfAny", "LastIndexOfAny", "CompareTo"].includes(method)) return "int";
    if (["Contains", "StartsWith", "EndsWith", "Equals"].includes(method)) return "bool";
    // 修正バッチ64（XSEM-R21-01(c)）：文字列レシーバの LINQ 集約・
    // 要素の戻り。メソッド名自体の不透明伝播（R13-02 慣用形）は
    // 維持し、戻りが確定型に解決される場合だけその先の検証を
    // 効かせる（コレクション レシーバでバッチ63が是正した集計
    // 戻りと同形。実 csc では CS1061／プロパティ不存在）。
    if (method === "Count") return "int";
    if (method === "LongCount") return "long";
    if (method === "Any" || method === "All") return "bool";
    if (["First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault"].includes(method)) return "char";
    if (method === "ToList") return "List<char>";
    if (method === "ToArray") return "char[]";
    // 修正バッチ65（統合件1）：文字列レシーバ（IEnumerable<char>）
    // でも格子の残り族を解決する。SequenceEqual は bool、数値
    // 集約は char 要素として、辞書化は char を要素型として扱う。
    if (method === "SequenceEqual") return "bool";
    if (["Sum", "Min", "Max", "Average"].includes(method)) {
      let eff = "char";
      const sel = node.args?.[0];
      if (sel?.k === "lambda") {
        const out = lambdaOutputType(H, sel, s, depth + 1, "char");
        if (out) eff = out;
      }
      return numericAggregateResult(method, eff);
    }
    if (method === "ToDictionary" || method === "ToLookup") {
      const kv = dictMaterializeResult(H, node, s, depth, "char", 0);
      if (kv) return method === "ToDictionary" ? `Dictionary<${kv.K}, ${kv.V}>` : `Lookup<${kv.K}, ${kv.V}>`;
    }
    return null;
  }
  if (rts === "StringBuilder" || rts === "Text.StringBuilder") {
    if (["Append", "AppendLine", "AppendFormat", "AppendJoin", "Insert", "Remove", "Replace", "Clear"].includes(method)) return "StringBuilder";
    return null;
  }
  if (rts === "DateTime") {
    if (["Add", "AddDays", "AddHours", "AddMilliseconds", "AddMinutes", "AddMonths", "AddSeconds", "AddTicks", "AddYears", "Subtract"].includes(method)) return "DateTime";
    if (method === "CompareTo") return "int";
    if (method === "Equals") return "bool";
    return null;
  }
  if (rts === "TimeSpan") {
    if (["Add", "Subtract", "Negate", "Duration"].includes(method)) return "TimeSpan";
    if (method === "CompareTo") return "int";
    if (method === "Equals") return "bool";
    return null;
  }
  const elem = elemTypeOfTypeText(rts);
  if (elem) {
    // 修正バッチ63（CFAM-CS-R20-01(δ)）：集計系の戻り型は要素型に
    // 依存しない（Count→int／LongCount→long／Any・All→bool）。
    // 遅延シーケンスの要素型が解決不能という境界の論拠は及ばない。
    if (method === "Count") return "int";
    if (method === "LongCount") return "long";
    if (method === "Any" || method === "All") return "bool";
    // 修正バッチ65（統合件1）：bool 族の残り。Contains は従来
    // List 分岐にだけあり、配列・HashSet・Queue 等の解決済み
    // レシーバで落ちていた。SequenceEqual も同じ bool 族。
    if (method === "Contains" || method === "SequenceEqual") return "bool";
    if (["First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault", "Min", "Max"].includes(method)) return elem;
    // 修正バッチ63（XSEM-R20-01(b)）：Queue／Stack の要素取り出し。
    const gb = parseGenericTypeText(rts);
    if ((gb?.base === "Queue" || gb?.base === "Stack") && ["Peek", "Dequeue", "Pop"].includes(method)) return elem;
    // 修正バッチ65（統合件1）：数値集約族。セレクタ形はラムダ
    // 出力型で要素型を置き換え、Average は実 API どおり整数系
    // から double を返す（従来は要素型をそのまま返していた）。
    if (["Sum", "Min", "Max", "Average"].includes(method)) {
      let eff = elem;
      const sel = node.args?.[0];
      if (sel?.k === "lambda") {
        const out = lambdaOutputType(H, sel, s, depth + 1, elem);
        if (out) eff = out;
      }
      const agg = numericAggregateResult(method, eff);
      if (agg) return agg;
      if (method === "Sum" || method === "Average") return null;
    }
    // 修正バッチ66（CFAM-CS-R23-01）：Aggregate／Join／GroupJoin／
    // Cast／OfType の戻り。Aggregate は種／結果セレクタで、Join 系は
    // 結果セレクタの出力型のシーケンスとして、Cast 系は型引数で決まる。
    if (method === "Aggregate") return aggregateResultType(H, node.args, s, depth, elem);
    if (method === "Join" || method === "GroupJoin") {
      const out = joinResultElem(H, node, s, depth, elem, node.args?.[0], 3);
      return out ? `IEnumerable<${out}>` : null;
    }
    if (method === "Cast" || method === "OfType") {
      const ta = target.typeArgs?.[0];
      if (ta) return `IEnumerable<${String(ta).replace(/^System\./, "")}>`;
    }
    // 修正バッチ64（XSEM-R21-01(α)(β)）：実体化変換の戻り。
    // ToList は分岐自体が無く、ToArray は List 分岐内に限定され
    // ていたため、解決済みレシーバ（IEnumerable／Queue／Stack／
    // HashSet／配列／Split 結果／Dictionary ビュー）からの実体化
    // で型が失われ、後続の値非依存検証が素通しだった（実 csc
    // CS1061／CS1501）。変換先（List<T>／T[]）は要素型から構文的
    // に確定する。遅延シーケンス レシーバは rt が解決できない
    // ため、ここには到達せず従来どおり伝播する（境界の維持）。
    if (method === "ToList") return `List<${elem}>`;
    if (method === "ToArray") return elem + "[]";
    // 修正バッチ67（CFAM-CS-R24-04）：ToHashSet が実体化変換の
    // 格子から漏れており、戻り上の集約・検証が素通ししていた
    // （バッチ64・65で ToList／ToArray／ToDictionary／ToLookup を
    // 格子化した際の列挙漏れ）。
    if (method === "ToHashSet") return `HashSet<${elem}>`;
    // 修正バッチ65（統合件1）：辞書化変換の戻り。バッチ64の
    // 実体化列挙は ToList／ToArray／FindAll／AsReadOnly／
    // ConvertAll までで、ToDictionary／ToLookup が漏れていた。
    if (method === "ToDictionary" || method === "ToLookup") {
      const kv = dictMaterializeResult(H, node, s, depth, elem, 0);
      if (kv) return method === "ToDictionary" ? `Dictionary<${kv.K}, ${kv.V}>` : `Lookup<${kv.K}, ${kv.V}>`;
    }
    const g = parseGenericTypeText(rts);
    if (g?.base === "List") {
      if (method === "GetRange") return rts;
      // 修正バッチ64（XSEM-R21-01(γ)）：コレクションを返す変換。
      // FindAll／ConvertAll は List<T>、AsReadOnly は
      // ReadOnlyCollection<T> を返す（実 csc CS1061）。
      if (method === "FindAll") return rts;
      // 修正バッチ65（統合件2）：ConvertAll の要素型はレシーバ
      // 要素型ではなくラムダ（コンバータ）の出力型で決まる。
      // バッチ64のセルは List<レシーバ要素型> を返していたため、
      // 型が変わる変換で素通し（string→int）と行き過ぎ
      // （int→string で R13-02 裁定に反する停止）が両方向に
      // 発生していた（CFAM-CS-R22-02／XSEM-R22-01(c)）。
      if (method === "ConvertAll") {
        const out = lambdaOutputType(H, node.args?.[0], s, depth + 1, elem);
        return `List<${out ?? elem}>`;
      }
      if (method === "AsReadOnly") return `ReadOnlyCollection<${elem}>`;
      if (["IndexOf", "LastIndexOf", "BinarySearch"].includes(method)) return "int";
      if (["Contains", "Exists", "Remove"].includes(method)) return "bool";
      if (["Find", "FindLast"].includes(method)) return elem;
    }
    if (g?.base === "Dictionary") {
      if (method === "GetValueOrDefault") return g.args[1];
      if (["ContainsKey", "ContainsValue", "TryAdd", "TryGetValue", "Remove"].includes(method)) return "bool";
    }
    if (rts.endsWith("[]") && method === "Clone") return rts;
  }
  return null;
}
function exprStaticType(H, node, s, depth = 0) {
  if (!node || depth > 10) return null;
  switch (node.k) {
    case "var": case "cast": case "type": case "literal": {
      const t = H.typeOf(node, s);
      return t ? String(t) : null;
    }
    // 修正バッチ63（CFAM-CS-R20-01 隣接セル）：生成式そのものの型。
    // 三項の分岐に生成式（new List<int>()）を含むと分岐の型が
    // 解決できず三項全体が検証対象から落ちていた。
    case "construct": return node.name ? String(node.name) : null;
    case "array": return node.elemType ? `${node.elemType}[]` : null;
    case "comma": return exprStaticType(H, node.b, s, depth + 1);
    case "post": case "pre": return exprStaticType(H, node.target, s, depth + 1);
    case "assign": return exprStaticType(H, node.value, s, depth + 1);
    case "binary": {
      if (["==", "!=", "<>", "<", ">", "<=", ">=", "&&", "||", "and", "or"].includes(node.op)) return "bool";
      const lt = exprStaticType(H, node.a, s, depth + 1);
      const rt = exprStaticType(H, node.b, s, depth + 1);
      if (node.op === "+" && (lt === "string" || rt === "string")) return "string";
      if (!lt || !rt) return null;
      // 修正バッチ81（XSEM-N4）：DateTime／TimeSpan の二項演算の結果型は
      // C# の演算子定義そのもので決まる（実 Roslyn csc 8.0.428 実測：
      // TimeSpan±TimeSpan＝TimeSpan、DateTime＋TimeSpan＝DateTime、
      // DateTime−TimeSpan＝DateTime、DateTime−DateTime＝TimeSpan）。
      // 従来は汎用 typeOf へ委ねて "int" に落ち、セッター全表面
      // （List／Dictionary／配列）で正当な二項式右辺が CS0029 の
      // 虚偽拒否になっていた（ローカル宣言形は別経路で一致）。
      {
        const ln = csNormTypeName(lt), rn = csNormTypeName(rt);
        if ((ln === "timeSpan" || ln === "dateTime" || rn === "timeSpan" || rn === "dateTime") && (node.op === "+" || node.op === "-")) {
          if (ln === "timeSpan" && rn === "timeSpan") return "TimeSpan";
          if (ln === "dateTime" && rn === "timeSpan") return "DateTime";
          if (node.op === "-" && ln === "dateTime" && rn === "dateTime") return "TimeSpan";
          // 注：TimeSpan＋DateTime は実 csc CS0019（演算子なし）のため
          // ここでは型を与えない（従来経路の停止に委ねる）。
        }
        // 修正バッチ82（VGCS-F7-03）：TimeSpan の乗除の結果型も接続する。
        // 実 Roslyn csc 8.0.428 実測：TimeSpan × 数値（int／long／float／
        // double 等、decimal は CS0019 で対象外）＝TimeSpan、数値 ×
        // TimeSpan＝TimeSpan、TimeSpan ÷ 数値＝TimeSpan、TimeSpan ÷
        // TimeSpan＝double。従来はこの分岐が無く、汎用 typeOf の誤型
        // （long／float 等）へ落ち、セッター全表面（List／Dictionary／
        // 配列）で正当な乗除二項式右辺が CS0029 で虚偽拒否されていた
        // （ローカル代入形は別経路で一致）。TimeSpan × TimeSpan は
        // CS0019 のため型を与えない。
        if (node.op === "*" || node.op === "/") {
          const tsNum = (n) =>
            !!n &&
            ["sbyte", "byte", "short", "ushort", "char", "int", "uint", "long", "ulong", "float", "double"].includes(n);
          if (node.op === "*") {
            if (ln === "timeSpan" && tsNum(rn)) return "TimeSpan";
            if (rn === "timeSpan" && tsNum(ln)) return "TimeSpan";
          } else {
            if (ln === "timeSpan" && tsNum(rn)) return "TimeSpan";
            if (ln === "timeSpan" && rn === "timeSpan") return "double";
          }
        }
      }
      // 修正バッチ88（F13-XSEM-02）：二項算術の被演算子が Nullable
      // 値型（混合 null 三項の実効型を含む）なら、結果も Nullable
      // （lifted 演算子）。従来は汎用 typeOf の非 Nullable 型へ落ち、
      // スロット・初期化子要素・引数の照合をすり抜けていた（実
      // Roslyn csc 8.0.428 実測：(c ? 3 : null) + 1 の型は int?、
      // int スロットへは CS0266、int 引数へは CS1503）。
      // 修正バッチ89（F14-XSEM-01）：ビット演算／シフト（& | ^ << >>）
      // も lifted 演算子として Nullable を伝播する（実 Roslyn csc
      // 8.0.428 実測：(c ? 3 : null) & 1 の型は int?、bool? & bool
      // は bool?）。従来は算術演算子のみ接続されていた。
      if (["+", "-", "*", "/", "%", "&", "|", "^", "<<", ">>"].includes(node.op)) {
        const nullableSide = [lt, rt].find(
          (x) => x && String(x).endsWith("?") && csIsValueTypeName85(String(x).slice(0, -1)),
        );
        if (nullableSide) {
          const t = H.typeOf(node, s);
          if (t && csIsValueTypeName85(t)) return `${t}?`;
        }
      }
      const t = H.typeOf(node, s);
      return t ? String(t) : null;
    }
    case "ternary": {
      const lt = exprStaticType(H, node.then, s, depth + 1);
      const rt = exprStaticType(H, node.els, s, depth + 1);
      if (lt && rt && lt === rt) return lt;
      // 修正バッチ87（CP0-2）：一方の分岐が null で他方が非 Nullable
      // 値型 T の三項の実効型は Nullable<T>（T?）。従来は汎用 typeOf
      // へ落ちて T と誤判定され、引数・要素位置の照合をすり抜けて
      // いた。両分岐 null は型が定まらないため従来経路へ委ねる。
      if (lt && rt && (lt === "null") !== (rt === "null")) {
        const other = lt === "null" ? rt : lt;
        if (other !== "null") {
          if (String(other).endsWith("?")) return other;
          if (csIsValueTypeName85(other)) return `${other}?`;
        }
      }
      // 修正バッチ93（F18-XSEM-01）：一方の分岐が Nullable 値型 T?
      // （二項埋め込み三項 null の実効型等）で他方が T（または T へ
      // 暗黙変換できる値型）の三項の実効型は T? である。従来は汎用
      // typeOf の非 Nullable 型へ落ち、List<T> の要素型を目標と
      // する位置（コレクション初期化子要素・List.Add 引数）の照合
      // をすり抜け虚偽受理されていた（実 Roslyn csc 8.0.428 実測：
      // List<int>{ true ? ((true ? 3 : null) & 1) : 4 } は
      // CS1503＋CS1950、Add 形は CS1503）。
      if (lt && rt) {
        const qBase = (x) => (String(x).endsWith("?") ? String(x).slice(0, -1) : null);
        const lq = qBase(lt), rq = qBase(rt);
        const widensTo = (from, toBase) => {
          const fn = csNormTypeName(from), tn = csNormTypeName(toBase);
          return !!fn && !!tn && (fn === tn || (CS_IMPLICIT_WIDENING[fn] ?? []).includes(tn));
        };
        if (lq && !rq && csIsValueTypeName85(lq) && widensTo(rt, lq)) return lt;
        if (rq && !lq && csIsValueTypeName85(rq) && widensTo(lt, rq)) return rt;
      }
      if (!lt || !rt) return null;
      const t = H.typeOf(node, s);
      return t ? String(t) : null;
    }
    case "member": {
      // 修正バッチ64（XSEM-R21-01(ζ)）：TimeSpan の静的メンバー。
      // 三項の分岐に TimeSpan.Zero が現れると分岐型が解決できず
      // 三項全体が検証対象から落ちていた。
      if (node.target?.k === "var" && node.target.name === "TimeSpan" && ["Zero", "MinValue", "MaxValue"].includes(node.name)) return "TimeSpan";
      // 修正バッチ88（F13-G05-08）：既知 enum 型のメンバー参照の
      // 静的型は enum 型自身（基底の int ではない）。従来は型が
      // 解決できず汎用 typeOf の int へ落ち、配列初期化子要素・
      // セッター等の変換検査で enum メンバーが int と誤分類され
      // CS0029 で虚偽拒否されていた（実 Roslyn csc は受理）。
      if (
        node.target?.k === "var" &&
        ["DayOfWeek", "ConsoleColor", "StringComparison", "MidpointRounding", "CultureTypes", "DateTimeKind", "StringSplitOptions", "NumberStyles", "DateTimeStyles", "CompareOptions", "UnicodeCategory"].includes(node.target.name)
      )
        return node.target.name;
      const rt = exprStaticType(H, node.target, s, depth + 1);
      if (!rt) return null;
      return memberResultType(rt, node.name);
    }
    case "index": {
      const rt = exprStaticType(H, node.target, s, depth + 1);
      if (!rt) return null;
      const rts = String(rt).replace(/^System\./, "");
      if (rts === "string") return "char";
      // 修正バッチ78（GF3-G04-04）：Dictionary の indexer 読みの
      // 静的型は値型 V であり、列挙要素型 KeyValuePair<K, V> では
      // ない。従来は elemTypeOfTypeText が先に KeyValuePair を返し
      // 下の Dictionary 分岐が到達不能だったため、代入文の右辺に
      // 置いた d["n"]++／++d["n"] 等（post／pre 経由で本関数へ
      // 届く形）だけが KeyValuePair→int の虚偽 CS0029 で停止して
      // いた（実 Roslyn csc 8.0.428 実測では前置・後置とも受理。
      // 宣言初期化形・式文形は別経路のため一致していた）。
      // Dictionary の判定を要素型より前に置く。列挙要素型が要る
      // 呼び出しは elemTypeOfTypeText を直接使うため影響しない。
      const gIdx = parseGenericTypeText(rts);
      if (gIdx?.base === "Dictionary") return gIdx.args[1];
      const elem = elemTypeOfTypeText(rts);
      if (elem) return elem;
      const g = parseGenericTypeText(rts);
      if (g?.base === "Dictionary") return g.args[1];
      // 修正バッチ65（統合件1）：ILookup の添字は IEnumerable<V>。
      if (g?.base === "Lookup") return `IEnumerable<${g.args[1]}>`;
      return null;
    }
    case "call": return callResultType(H, node, s, depth);
    default: return null;
  }
}
// c-family のメンバー読み取り（式位置の対象へのプロパティ参照）
// から使う。式の静的型を解決できればその型文字列、できなければ
// null を返す。
export function advancedExprTypeOf(node, s, typeOfFn, callNameFn) {
  return exprStaticType({ typeOf: typeOfFn, callName: callNameFn }, node, s);
}
// === 修正バッチ65（XSEM-R22-02）：void メソッドの値位置使用 ===
// void を返すメソッド呼び出しの結果は値の世界では null として
// 表現され、連鎖位置では NullReferenceException という虚偽原因
// で止まり、引数位置では無言で受理されていた（実 C# ではいず
// れもコンパイルエラー：CS0023 等）。型の世界（代入・条件）で
// は従来どおり void として止まるため、届いていない値位置
// （メンバーレシーバ・添字対象・引数）で使う側が判定できる
// よう、呼び出しノードが void 戻りかを静的に判定する。
// 戻り値：void メソッド名（文字列）または null。
export const VOID_INSTANCE_METHODS = {
  List: ["Add", "AddRange", "Insert", "InsertRange", "RemoveAt", "RemoveRange", "Reverse", "Sort", "Clear", "CopyTo", "TrimExcess", "ForEach"],
  HashSet: ["Clear", "CopyTo", "TrimExcess", "UnionWith", "IntersectWith", "ExceptWith", "SymmetricExceptWith"],
  Queue: ["Enqueue", "Clear", "CopyTo", "TrimExcess"],
  Stack: ["Push", "Clear", "CopyTo", "TrimExcess"],
  Dictionary: ["Add", "Clear", "CopyTo", "TrimExcess"],
};
// === 修正バッチ70（XSEM-R27-01／02）：void 一覧の一本化 ===
// 従来は (a) advancedIsVoidCall の静的分岐の手列挙、(b) dispatchInstance
// の汎用委譲側 voidLike、(c) 各 __unkColl ハンドラの手列挙が独立に
// 管理され、列挙漏れが繰り返した（R26-01／02、R27-01／02）。本バッチ
// で全ての void 一覧を本節の正本表から機械的に導出する一本化を行い、
// 回帰テスト（tests/fix70-xsem.test.js）が「正本表⇔実装済みメソッド
// 全数」の一致を機械検証する。
// 修正バッチ71（XSEM-R28-01）：fix70 の機械検証は静的側のみ実装との
// 突合せで、インスタンス側は正本表自身との自己整合しか見ておらず、
// 正本表からの整合的な削除（Queue／Stack の TrimExcess を両表から
// 削除）が全関連テストを通過した。tests/fix71-xsem.test.js が、正本
// 表の内容そのものを実 csc リフレクション由来の独立リストと全数
// 突合する完全性検証（名前・個数・各ハンドラ実装済み case との積・
// __unkColl フィルタの除外集合の固定）を追加した。
// 静的 void の正本：アプリが実装する静的メソッドのうち実 C# で void
// のもの。導出元は dispatchStatic の実装そのもの——staticArray の
// switch ケース（Sort／Reverse／Clear／Copy／Resize）と predMethods
// 経由の ForEach、staticConsole の Write／WriteLine。Array.Fill は
// アプリ未実装（文位置でも均一に未対応停止）ため含めない。
// Array.SetValue は静的メソッドではない（実 csc CS0120、インスタンス
// メソッド）ため静的表には含めず、配列インスタンス側で扱う。
export const VOID_STATIC_METHODS = {
  Console: ["WriteLine", "Write"],
  Array: ["Sort", "Reverse", "Clear", "Copy", "Resize", "ForEach"],
};
// 配列インスタンスの void メソッド（advancedIsVoidCall の配列分岐用）。
export const VOID_ARRAY_INSTANCE_METHODS = ["CopyTo", "SetValue"];
// 未確定レシーバの汎用委譲（dispatchInstance）側の void 一覧は、正本
// VOID_INSTANCE_METHODS の全値と配列インスタンス分を機械的に合算して
// 導出する（手列挙に戻さないこと）。Append／AppendLine は実 C# では
// StringBuilder の fluent メソッド（void ではない）が、未確定レシーバ
// への委譲ではバッチ69以前から未対応停止として扱ってきた表面であり、
// void 表とは別枠の明示的な追加として保持する。
export const UNKNOWN_RECEIVER_VOID_METHODS = [
  ...new Set([
    ...Object.values(VOID_INSTANCE_METHODS).flat(),
    ...VOID_ARRAY_INSTANCE_METHODS,
    "Append", "AppendLine",
  ]),
];
// void 判定は引数個数が実在するオーバーロードの範囲のときだけ
// 行う。個数不一致の形（Reverse(1) 等）は従来の個数検証の停止
// 文言が正本であり、void 側で先行して奪わない。
export const VOID_INSTANCE_COUNTS = {
  // 修正バッチ71（XSEM-R28-01／UC-XSEM-R28-01 の確定分）：個数表を実 csc
  // （dotnet SDK 8.0.428）リフレクション全数列挙と突合せて是正した。
  //   List.CopyTo は実在形が [1, 2, 4]（3引数形は実在せず CS7036、
  //   4引数形は実在 void で値位置 CS1503）。
  //   HashSet.CopyTo は実在形が [1, 2, 3]（3引数形は実在 void、CS1503）。
  //   Dictionary.TrimExcess は実在形が [0, 1]（TrimExcess(int) は実在
  //   void で、従来の [0] では値位置で空文字列が捏造されていた）。
  // Dictionary.Add の 1 はアプリ実装済みの KeyValuePair 形（実 public
  // Add は [2] のみ）、Dictionary.CopyTo の [1] はアプリ側宣言（実
  // public 形は無く、明示的インターフェース実装は 2 引数）であり、
  // いずれも tests/fix71-xsem.test.js の独立リストで例外として明記する。
  List: { Add: [1], AddRange: [1], Insert: [2], InsertRange: [2], RemoveAt: [1], RemoveRange: [2], Reverse: [0, 2], Sort: [0, 1, 3], Clear: [0], CopyTo: [1, 2, 4], TrimExcess: [0], ForEach: [1] },
  HashSet: { Clear: [0], CopyTo: [1, 2, 3], TrimExcess: [0], UnionWith: [1], IntersectWith: [1], ExceptWith: [1], SymmetricExceptWith: [1] },
  Queue: { Enqueue: [1], Clear: [0], CopyTo: [2], TrimExcess: [0] },
  Stack: { Push: [1], Clear: [0], CopyTo: [2], TrimExcess: [0] },
  Dictionary: { Add: [1, 2], Clear: [0], CopyTo: [1], TrimExcess: [0, 1] },
};
export function advancedIsVoidCall(node, s, typeOfFn, callNameFn) {
  if (!node || node.k !== "call" || !node.target) return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  // 修正バッチ69（XSEM-R26-01）：advancedConstruct 経由の呼び出しでは
  // callNameFn が渡らない（c-family の construct 委譲は callName を
  // 含まない）。その場合、静的呼び出しの名前は呼び出し対象の
  // member／var 連鎖から直接導出する。従来は staticName が null に
  // なり、インスタンス形の判定（レシーバの静的型）にも届かないため、
  // Console.WriteLine／Array.Sort 等の静的 void 呼び出しが初期化子
  // 要素位置で素通しになっていた（実 csc CS1950／CS1503）。
  const derivedName = (t) => {
    if (!t) return null;
    if (t.k === "var") return t.name;
    if (t.k === "member") {
      const inner = derivedName(t.target);
      return inner ? `${inner}.${t.name}` : null;
    }
    return null;
  };
  const staticName = (typeof callNameFn === "function" ? callNameFn(node.target) : null) || derivedName(node.target);
  if (staticName) {
    if (staticName === "Console.WriteLine" || staticName === "Console.Write") return staticName;
    const parts = staticName.split(".");
    const method = parts[parts.length - 1];
    const base = parts[parts.length - 2];
    if (base === "Console" && (method === "WriteLine" || method === "Write")) return staticName;
    // 修正バッチ70（XSEM-R27-01）：静的 void の判定は正本表
    // VOID_STATIC_METHODS から引く（従来の手列挙には Array.ForEach
    // が無く、値位置で受理され null が捏造されていた。実 csc は
    // CS1503／CS1950／CS0019）。
    if (base && VOID_STATIC_METHODS[base]?.includes(method)) return staticName;
    if (node.target?.k === "member" && staticName.includes(".")) {
      // 型名始まりでない静的形はインスタンス形として下で判定する。
      const head = parts[0];
      if (["Console", "Array", "Math", "Convert", "Enumerable", "string", "String", "DateTime", "TimeSpan", "Char", "Int32", "Int64", "Double", "Decimal", "Boolean", "Guid", "Random", "Enum", "GC", "Environment", "BitConverter", "Buffer"].includes(head)) return null;
    }
  }
  if (node.target?.k !== "member") return null;
  const method = node.target.name;
  const rt = exprStaticType(H, node.target.target, s);
  if (!rt) return null;
  const rts = String(rt).replace(/^System\./, "");
  if (rts.endsWith("[]")) return VOID_ARRAY_INSTANCE_METHODS.includes(method) ? method : null;
  if (rts === "string") return method === "CopyTo" ? method : null;
  const g = parseGenericTypeText(rts);
  const list = g ? VOID_INSTANCE_METHODS[g.base] : null;
  if (!list || !list.includes(method)) return null;
  const counts = g ? VOID_INSTANCE_COUNTS[g.base]?.[method] : null;
  if (counts && !counts.includes((node.args || []).length)) return null;
  return method;
}
// === 修正バッチ66（XSEM-R23-01(b)）：数値集約の適用可能性 ===
// Sum／Average は数値要素（または数値を返すセレクタ）にしか存在
// しない（実 csc CS1929／CS0029）。要素型・セレクタ出力型の追跡
// 自体は存在するが、集約の「存在」判定がそれを消費していなかった。
// 戻り値：適用できない形であれば true。
// 修正バッチ68（CFAM-CS-R25-01）：集約照合の入力要素型。要素取得
// メソッド（First 等）の結果はシーケンス型ではなく要素型そのもの
// であるため、通常の「型→要素型」変換では string 要素が char に
// 化けて素通ししていた。要素取得・添字の結果はレシーバ要素型を
// そのまま要素として返す。
const AGG_ELEMENT_TAKE_METHODS = ["First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault", "Min", "Max", "Find", "FindLast", "Peek", "Dequeue", "Pop", "GetValueOrDefault"];
function aggregateElemOf(H, srcNode, s) {
  if (!srcNode) return null;
  const elemFromSeqType = (t) => {
    const ts = t ? String(t).replace(/^System\./, "") : null;
    return ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null;
  };
  if (srcNode.k === "call" && srcNode.target?.k === "member" && AGG_ELEMENT_TAKE_METHODS.includes(srcNode.target.name)) {
    const isStaticForm = srcNode.target.target?.k === "var" && ["Enumerable", "System.Linq.Enumerable"].includes(srcNode.target.target.name);
    const seqNode = isStaticForm ? srcNode.args?.[0] : srcNode.target.target;
    if (seqNode) {
      const e = seqElemType(H, seqNode, s, 0) ?? elemFromSeqType(exprStaticType(H, seqNode, s));
      if (e) return e;
    }
  }
  if (srcNode.k === "index") {
    const e = seqElemType(H, srcNode.target, s, 0) ?? elemFromSeqType(exprStaticType(H, srcNode.target, s));
    if (e) return e;
  }
  const st = exprStaticType(H, srcNode, s);
  return elemFromSeqType(st) ?? seqElemType(H, srcNode, s, 0);
}
export function advancedAggregateIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  if (!["Sum", "Average"].includes(method)) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const srcNode = isStatic ? argNodes?.[0] : receiverNode;
  if (!srcNode) return false;
  let elem = aggregateElemOf(H, srcNode, s);
  if (!elem) return false;
  const sel = isStatic ? argNodes?.[1] : argNodes?.[0];
  let viaSelector = false;
  if (sel?.k === "lambda") {
    const out = lambdaOutputType(H, sel, s, 0, elem);
    if (out) { elem = out; viaSelector = true; }
  }
  if (viaSelector) {
    // セレクタ形は、出力型から実在オーバーロードの要素型へ暗黙
    // 変換できれば受理される（byte 出力→int オーバーロード等。
    // 実 csc 8.0.428 実測：List<byte>.Sum(x => x) は受理）。
    // 修正バッチ71（CFAM-CS-R28-05＋格子拡張）：(1) ulong／ulong?
    // 出力は float／double／decimal（nullable 形を含む）の複数へ
    // 変換でき候補が一意に定まらないため実 csc は CS0121（曖昧）
    // で拒否する——受理しない（帰属は
    // advancedAggregateAmbiguousError が CS0121 で行う）。
    // (2) nullable 出力は nullable オーバーロードへの変換で判定
    // する（uint? 出力→long? 等。従来は非 nullable 側だけを見て
    // 正当な nullable 小型出力を誤停止していた。実測で確定）。
    const base = String(elem).replace(/^System\./, "").toLowerCase().replace(/\?$/, "");
    if (["int", "long", "float", "double", "decimal"].includes(base)) return false;
    if (base === "ulong") return true;
    const targets = String(elem).trim().endsWith("?")
      ? ["int?", "long?", "float?", "double?", "decimal?"]
      : ["int", "long", "float", "double", "decimal"];
    return !targets.some((t) => csImplicitConvertible(elem, t));
  }
  if (elem === "char") {
    // 文字列レシーバの確立表面だけが対象外。List<char> 等の char
    // シーケンスへの Sum／Average は実 csc が CS1929 で拒否する
    // ため、レシーバの静的型が string の場合に限って免除する
    // （修正バッチ70：集約族の要素型解決の横断確認で確定）。
    const rt = exprStaticType(H, srcNode, s);
    if (rt && String(rt).replace(/^System\./, "") === "string") return false;
    return true;
  }
  return numericAggregateResult(method, elem) === null;
}
// === 修正バッチ71（CFAM-CS-R28-05）：Sum／Average セレクタ形の
// ulong 曖昧性（CS0121）の帰属 ===
// セレクタ出力が ulong／ulong? の場合、実在オーバーロード候補
// （float／double／decimal 系）への暗黙変換が複数成立し、実 csc
// は候補を一意に決められず CS0121 で拒否する。advancedAggregate
// Incompat は boolean のため、帰属専用の照合を分離する。戻り値：
// 曖昧な形であれば { code, message }、無ければ null。実測範囲は
// セレクタ出力型24種×Sum／Average の格子で、曖昧なのは ulong 系
// のみ（byte／uint／char 等は変換先が一意に定まり受理）。
export function advancedAggregateAmbiguousError(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  if (!["Sum", "Average"].includes(method)) return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const srcNode = isStatic ? argNodes?.[0] : receiverNode;
  if (!srcNode) return null;
  const elem0 = aggregateElemOf(H, srcNode, s);
  if (!elem0) return null;
  const sel = isStatic ? argNodes?.[1] : argNodes?.[0];
  if (sel?.k !== "lambda") return null;
  const out = lambdaOutputType(H, sel, s, 0, elem0);
  if (!out) return null;
  const base = String(out).replace(/^System\./, "").toLowerCase().replace(/\?$/, "");
  if (base !== "ulong") return null;
  return {
    code: "CS0121",
    message: `'${method}' の呼び出しが曖昧です（CS0121：セレクタの戻り型 'ulong' から適用可能なオーバーロードを一意に決められません）`,
  };
}
// === 修正バッチ67（CFAM-CS-R24-02）：ラムダ本体内の数値集約 ===
// Select 等のセレクタ本体に現れる Sum／Average（例：GroupBy の
// グループへの g.Sum()）は、本体が未確定要素に対して評価され
// ない形では呼び出し側の集約照合が届かない。ラムダ仮引数へ
// レシーバ要素型を束縛した状態で本体内の集約呼び出しを静的に
// 照合する。戻り値：適用できない集約メソッド名または null。
function findNestedAggregateCalls(node, out) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const n of node) findNestedAggregateCalls(n, out);
    return;
  }
  if (node.k === "lambda") return; // 入れ子のラムダ内部は別文脈のため対象外
  if (node.k === "call" && node.target?.k === "member" && ["Sum", "Average"].includes(node.target.name))
    out.push(node);
  for (const v of Object.values(node)) findNestedAggregateCalls(v, out);
}
export function advancedLambdaAggregateIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const srcNode = isStatic ? argNodes?.[0] : receiverNode;
  if (!srcNode) return null;
  const elem = aggregateElemOf(H, srcNode, s);
  if (!elem) return null;
  const lambdas = (argNodes || []).filter((a) => a?.k === "lambda");
  for (const lam of lambdas) {
    const params = lam.params || [];
    if (!params.length || !s?.types) continue;
    const saved = params.map((p) => ({
      name: p.name,
      hasT: Object.hasOwn(s.types, p.name),
      t: s.types[p.name],
    }));
    try {
      params.forEach((p, i) => {
        let t = i === 0 ? elem : "int";
        // 修正バッチ68（CFAM-CS-R25-05）：GroupBy の結果セレクタ
        // では第1引数はキー型、第2引数は要素セレクタ適用後の
        // グループ（IEnumerable<要素型>）である。従来の「第2引数
        // は int」束縛では g.Sum() の照合が届かなかった。
        if (method === "GroupBy" && params.length >= 2) {
          const lamArgs = (argNodes || []).filter((a) => a?.k === "lambda");
          const keyT = lamArgs[0] ? lambdaOutputType(H, lamArgs[0], s, 0, elem) : null;
          const elemSel = lamArgs.find((a) => a !== lam && (a.params || []).length < 2 && a !== lamArgs[0]);
          const eo = elemSel ? lambdaOutputType(H, elemSel, s, 0, elem) : null;
          t = i === 0 ? (keyT ?? "int") : `IEnumerable<${eo ?? elem}>`;
        }
        if (t) s.types[p.name] = t;
        else delete s.types[p.name];
      });
      const calls = [];
      findNestedAggregateCalls(lam.body, calls);
      for (const c of calls) {
        const mName = c.target.name;
        const recvT = c.target.target;
        const isStaticInner =
          recvT?.k === "var" && (recvT.name === "Enumerable" || recvT.name === "System.Linq.Enumerable");
        if (
          advancedAggregateIncompat(
            isStaticInner ? null : recvT,
            mName,
            c.args || [],
            s,
            typeOfFn,
            callNameFn,
            isStaticInner,
          )
        )
          return mName;
      }
    } finally {
      for (const sv of saved) {
        if (sv.hasT) s.types[sv.name] = sv.t;
        else delete s.types[sv.name];
      }
    }
  }
  return null;
}
// === 修正バッチ67（CFAM-CS-R24-03）：集合演算・Concat・
// SequenceEqual の第2シーケンス要素型照合 ===
// Union／Intersect／Except／Concat／SequenceEqual は型引数 T の
// 推論が前提であり、レシーバ要素型と第2シーケンス要素型が
// 一致しなければ実 csc が拒否する（インスタンス形 CS1929、
// 静的形 CS0411）。値型同士は拡大変換があっても推論できない
// （int と long で CS0411 を実測）。参照型同士で一方が他方へ
// 暗黙変換できる場合（string と object 等）だけ共通の T が
// 推論できる。戻り値：不一致であれば true。
export function advancedSecondSeqIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  if (!["Union", "Intersect", "Except", "Concat", "SequenceEqual"].includes(method)) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const srcNode = isStatic ? argNodes?.[0] : receiverNode;
  const secondNode = isStatic ? argNodes?.[1] : argNodes?.[0];
  if (!srcNode || !secondNode) return false;
  const elemOf = (n) => {
    const t = exprStaticType(H, n, s);
    const ts = t ? String(t).replace(/^System\./, "") : null;
    return (ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null) ?? seqElemType(H, n, s);
  };
  const a = elemOf(srcNode);
  const b = elemOf(secondNode);
  if (!a || !b) return false;
  if (a === b) return false;
  const an = csNormTypeName(a);
  const bn = csNormTypeName(b);
  if (an && bn && an === bn) return false;
  const aVal = CS_VALUE_TYPE_NAMES.has(an);
  const bVal = CS_VALUE_TYPE_NAMES.has(bn);
  if (!aVal && !bVal && (csImplicitConvertible(a, b) || csImplicitConvertible(b, a))) return false;
  return true;
}
// === 修正バッチ68（CFAM-CS-R25-02）：Join／GroupJoin のキー
// セレクタ型照合 ===
// 外側キー型と内側キー型が一致しなければ型引数 TKey を推論でき
// ず、実 csc は CS0411 で拒否する。バッチ68ではバッチ67の第2
// シーケンス照合と同型の規則（参照型同士で一方が他方へ変換できる
// 場合だけ共通型が推論できる）を適用したが、バッチ69で実 csc の
// TKey 推論は型の種類によらず一方向の暗黙変換可能性で決まること
// を実測し、規則をそちらへ改めた（CFAM-CS-R26-03。本文参照）。
// 戻り値：不一致なら true。
export function advancedJoinKeyIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  if (!["Join", "GroupJoin"].includes(method)) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const outerNode = isStatic ? argNodes?.[0] : receiverNode;
  const innerNode = isStatic ? argNodes?.[1] : argNodes?.[0];
  const outerKeySel = isStatic ? argNodes?.[2] : argNodes?.[1];
  const innerKeySel = isStatic ? argNodes?.[3] : argNodes?.[2];
  if (!outerNode || !innerNode || outerKeySel?.k !== "lambda" || innerKeySel?.k !== "lambda") return false;
  const elemOf = (n) => {
    const t = exprStaticType(H, n, s);
    const ts = t ? String(t).replace(/^System\./, "") : null;
    return (ts === "string" ? "char" : ts ? elemTypeOfTypeText(ts) : null) ?? seqElemType(H, n, s, 0);
  };
  const oe = elemOf(outerNode);
  const ie = elemOf(innerNode);
  if (!oe || !ie) return false;
  const ok = lambdaOutputType(H, outerKeySel, s, 0, oe);
  const ik = lambdaOutputType(H, innerKeySel, s, 0, ie);
  if (!ok || !ik) return false;
  const a = csNormTypeName(ok);
  const b = csNormTypeName(ik);
  if (a && b && a === b) return false;
  // 修正バッチ69（CFAM-CS-R26-03）：キー型照合を実 csc の TKey
  // 推論に一致させる。実 csc は、どちらか一方向でも暗黙変換が
  // 存在すれば TKey を変換先の型に推論して受理する（値型の
  // 数値拡大ペア int→long／double／decimal、char→int、byte→short
  // 等を含む。dotnet 8.0.428 実測）。従来は免除が「両方とも
  // 非値型」の場合に限られ、数値拡大ペアを CS0411 で誤停止
  // していた。逆に、どちらの方向にも暗黙変換が無いペア
  // （int↔uint、byte↔sbyte、double↔decimal、int↔string）は
  // 実 csc も CS0411 であり、共通の上位型が存在しても推論
  // できない（実測）。よって判定は一方向変換可能性そのもの。
  if (csImplicitConvertible(ok, ik) || csImplicitConvertible(ik, ok)) return false;
  return true;
}
// === 修正バッチ68（CFAM-CS-R25-03）：述語ラムダの bool 戻り照合 ===
// Where／Count／Any／All／TakeWhile／SkipWhile／First 系等の述語
// 位置のラムダは bool を返さなければならず、実 csc は CS0029＋
// CS1662 で拒否する。従来はセレクタ形の戻り照合だけがあり、述語
// 位置は無検査で非 bool 述語が素通ししていた。戻り型が静的に
// bool でないと確定した場合だけ不一致として返す（解決できない
// 形は通す）。戻り値：不一致なら true。
const PREDICATE_METHOD_ARGS = {
  Where: [0], SkipWhile: [0], TakeWhile: [0],
  Count: [0], LongCount: [0], Any: [0], All: [0],
  First: [0], FirstOrDefault: [0], Last: [0], LastOrDefault: [0],
  Single: [0], SingleOrDefault: [0],
};
export function advancedPredicateIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn, isStatic) {
  const idxs = PREDICATE_METHOD_ARGS[method];
  if (!idxs) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const srcNode = isStatic ? argNodes?.[0] : receiverNode;
  if (!srcNode) return false;
  const elem = aggregateElemOf(H, srcNode, s) ?? seqElemType(H, srcNode, s, 0);
  if (!elem) return false;
  for (const ix of idxs) {
    const lam = argNodes?.[isStatic ? ix + 1 : ix];
    if (lam?.k !== "lambda") continue;
    const out = lambdaOutputType(H, lam, s, 0, elem);
    if (out && csNormTypeName(out) !== "bool") return true;
  }
  return false;
}
// === 修正バッチ68（CFAM-CS-R25-04）：解決表経由レシーバの
// Substring 引数個数照合 ===
// レシーバが呼び出し式で、その静的型が string（または要素型
// string の要素取得結果）と確定し、引数個数が 1／2 でない場合は
// CS1501 の不一致として返す。変数レシーバと ToString() 終端の
// レシーバは修正バッチ67の統合裁定で汎用停止がピンされている
// ため対象に含めない（停止自体はそちらで維持される）。
export function advancedSubstringArityIncompat(receiverNode, argCount, s, typeOfFn, callNameFn) {
  if (argCount === 1 || argCount === 2) return false;
  if (!receiverNode || receiverNode.k !== "call" || receiverNode.target?.k !== "member") return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const m = receiverNode.target.name;
  const inner0 = receiverNode.target.target;
  if (!AGG_ELEMENT_TAKE_METHODS.includes(m)) return false;
  // 要素取得の内側が遅延チェーン（Select／Where 等の呼び出し）の
  // 場合だけを対象にする。変数・メンバー終端の直接レシーバ
  // （ls.First()、d.Keys.First()、u.Substring(1) 終端等）は、
  // 修正バッチ62／63／67の統合裁定で汎用停止がピンされている
  // 確立表面のため対象に含めない（停止自体はそちらで維持）。
  if (inner0?.k !== "call") return false;
  return aggregateElemOf(H, receiverNode, s) === "string";
}
// === 修正バッチ68（候補 UC-CFAM-CS-R25-01 の確定・是正）：
// ToLookup の比較子位置のラムダ ===
// ToLookup の第3引数（要素セレクタ併用時は比較子位置）にラムダ
// を渡す形は、実 csc では CS1660（ラムダを IEqualityComparer へ
// 変換できない）。従来は結果セレクタと誤認され CS1929 で止まって
// いた（停止はするが理由の帰属が違う）。戻り値：該当すれば true。
// === 修正バッチ69（CFAM-CS-R26-01）：比較子照合の全オーバーロード
// 形への到達 ===
// バッチ68の照合は「要素セレクタ併用時の第3引数」固定であり、
// 要素セレクタ無しの2引数形で第2引数が比較子位置になる形には
// 届かなかった（実 csc は CS1660、アプリは素通し）。比較子の
// 位置は引数個数で決まるため、個数で分岐する：
//   （ソース除く）3引数形＝キー＋要素＋比較子で第3引数が比較子。
//   2引数形＝キー＋要素セレクタ／キー＋比較子の曖昧な位置であり、
//   ラムダの引数個数で判別する（要素セレクタは1引数ラムダ、
//   比較子位置のラムダは実 csc が CS1660。0引数ラムダも同様に
//   CS1660 を実測）。ToDictionary も同一のオーバーロード形状を
//   持ち、実 csc で同じ CS1660 になることを実測したため、同じ
//   照合を届かせる（バッチ68時点では ToDictionary 側は全形素通し
//   だった）。
export function advancedToLookupComparerIncompat(method, argNodes, isStatic) {
  if (method !== "ToLookup" && method !== "ToDictionary") return false;
  const off = isStatic ? 1 : 0;
  const n = (argNodes?.length ?? 0) - off;
  if (n === 3) return argNodes[off + 2]?.k === "lambda";
  if (n === 2) {
    const a = argNodes[off + 1];
    return a?.k === "lambda" && (a.params || []).length !== 1;
  }
  return false;
}
// === 修正バッチ69（CFAM-CS-R26-02）：ElementAtOrDefault の
// オーバーロード実在（引数個数）照合 ===
// ElementAtOrDefault の実在オーバーロードは（インデックス）の
// 1引数形だけであり、defaultValue 付き形は存在しない（実 csc
// は CS1501）。従来は要素型の解決経路によって停止したり素通し
// したりと非対称だった（string レシーバは汎用停止、int レシーバ
// は素通し）。引数個数だけを見る照合なら要素型によらず届く。
// 戻り値：実在しない引数個数であれば true。
export function advancedElementAtOrDefaultArityIncompat(method, argNodes, isStatic) {
  if (method !== "ElementAtOrDefault") return false;
  const expected = isStatic ? 2 : 1;
  return (argNodes?.length ?? 0) !== expected;
}
// === 修正バッチ70（CFAM-CS-R27-01〜04＋UC-CFAM-CS-R27-03 の一部）：
// LINQ オーバーロード実在・引数種別の統一照合 ===
// バッチ69の是正は ElementAtOrDefault の個数照合と ToLookup／
// ToDictionary のラムダ比較子照合という個別メソッド単位であり、
// 同機構（引数個数で決まるオーバーロード実在／セレクタ・述語・
// 比較子位置の引数種別）が同族メソッドへ届いていなかった。
// 本照合は機構そのものを単一の表として実装する：
//   ・引数個数の実在（ToLookup／ToDictionary／GroupBy／OrderBy 系／
//     Contains／Distinct／集合演算／First・Last・Single 系／
//     ElementAt）
//   ・セレクタ／述語位置の非ラムダ引数（静的型が判明し Func へ
//     変換できない場合は推論失敗として拒否）
//   ・比較子位置の引数種別（ラムダ＝CS1660、判明した非比較子型
//     ＝CS1503。GroupBy／OrderBy 系／Contains／Distinct／集合
//     演算の比較子位置を含む）
//   ・OrDefault 系の defaultValue 型（要素型へ変換できない場合）
// 期待挙動は全て実 csc 8.0.428 の実測（本バッチのプローブ
// 87件：個数×非ラムダ×別メソッドの3軸格子）に基づく。静的型が
// 解決できない引数は通す（行き過ぎ防止は従来照合と同規則）。
// 戻り値：拒否すべき形であれば { code, message }、無ければ null。
export function advancedLinqOverloadError(method, argNodes, isStatic, receiverNode, s, typeOfFn, callNameFn) {
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const args = argNodes || [];
  const off = isStatic ? 1 : 0;
  const n = args.length - off;
  const A = (i) => args[off + i];
  const err = (code, message) => ({ code, message });
  const arityErr = (name) =>
    err("CS1501", `'${name}' に引数 ${args.length} 個のオーバーロードはありません（CS1501）`);
  // 引数の静的型（解決できなければ null）。
  const typeOfArg = (node) => {
    if (!node) return null;
    if (node.k === "literal") {
      if (node.value === null) return "null";
      if (typeof node.value === "string") return node.value.length === 1 && node.__char ? "char" : "string";
      if (typeof node.value === "number") return Number.isInteger(node.value) ? "int" : "double";
      if (typeof node.value === "boolean") return "bool";
      return null;
    }
    return csStaticTypeOfNode(H, node, s);
  };
  const isFuncType = (t) => {
    if (!t) return false;
    const g = parseGenericTypeText(String(t).replace(/^System\./, ""));
    return !!g && ["Func", "Action", "Predicate"].includes(g.base);
  };
  // 修正バッチ72（CFAM-CS-R29-10）：要素型が非 nullable の値型か
  // （null リテラルが要素型へ変換できない相手か）。csNormTypeName
  // は "?" を基底型へ畳むため、nullable の判定は畳む前のテキスト
  // で見る。
  const elemNonNullableValue = (elem) => {
    if (!elem) return false;
    if (String(elem).trim().endsWith("?")) return false;
    const en = csNormTypeName(elem);
    return !!en && [...CS_VALUE_TYPE_NAMES].some((v) => v.toLowerCase() === String(en).toLowerCase());
  };
  const isComparerType = (t) => !!t && String(t).includes("Comparer");
  // セレクタ／述語位置：ラムダと Func 型と null は通し、判明した
  // 非 Func 型だけを code で拒否する。型が解決できなければ null。
  const selBad = (node, code) => {
    if (!node || node.k === "lambda") return null;
    // 修正バッチ85（G05-5）：メソッドグループ（静的メソッド参照）
    // はデリゲート署名へ変換して通す。既知の静的メソッドだけを
    // 対象とし、不一致な形は実行段の V8 照合（合成ラムダの引数
    // 型）が従来どおり CS0411 で止める。
    if (node.k === "member" && advancedMethodGroupSig85(node.target?.name, node.name)) return null;
    const t = typeOfArg(node);
    if (!t || t === "null" || isFuncType(t)) return null;
    return err(code, `型引数を推論できません（${code}：セレクタ／述語の引数が関数型ではありません）`);
  };
  // 比較子位置：ラムダ＝CS1660、null と比較子型は通し、判明した
  // 非比較子型は CS1503。型が解決できなければ通す。
  const cmpBad = (node) => {
    if (!node) return null;
    if (node.k === "lambda")
      return err("CS1660", `ラムダ式を型 'IEqualityComparer／IComparer' へ変換できません（CS1660）`);
    const t = typeOfArg(node);
    if (!t || t === "null" || isComparerType(t)) return null;
    return err("CS1503", `引数を IEqualityComparer／IComparer へ変換できません（CS1503）`);
  };
  // 述語ラムダの引数個数（First 系は1引数形しか存在しない）。
  const predLamBad = (node, code) => {
    if (node?.k !== "lambda") return null;
    if ((node.params || []).length === 1) return null;
    return err(code, `ラムダ式を述語型へ変換できません（${code}）`);
  };
  // 修正バッチ71（CFAM-CS-R28-01）：セレクタ／述語位置のラムダの
  // 引数個数の一般照合。バッチ70の selBad はラムダを無条件で通し、
  // predLamBad は First 系にしか配線されていなかったため、0引数・
  // 3引数以上・非インデックス系メソッドでの2引数ラムダが素通し
  // していた。allowed は実在オーバーロードのラムダ引数個数（Where／
  // Select／SkipWhile／TakeWhile はインデックス付き形があるため
  // [1,2]、それ以外は位置ごとに実 csc 8.0.428 実測で確定）。
  const lamBad = (node, allowed, code) => {
    if (node?.k !== "lambda") return null;
    if (allowed.includes((node.params || []).length)) return null;
    return err(code, `ラムダ式の引数個数がオーバーロードと一致しません（${code}）`);
  };
  // 修正バッチ71（CFAM-CS-R28-04）：スカラー（int）引数位置の型
  // 照合（Take／Skip の個数、ElementAt 系のインデックス）。判明した
  // 型が int へ暗黙変換できなければ CS1503、ラムダは CS1660。
  // Range 型（Take の Range オーバーロード）と解決できない型は通す。
  const scalarIntBad = (node) => {
    if (!node) return null;
    if (node.k === "lambda")
      return err("CS1660", `ラムダ式を型 'int' へ変換できません（CS1660）`);
    // char リテラルは int へ暗黙変換できる（実 csc 受理）。
    // リテラルの種別は quote が正本（c-family の typeOf と同じ）。
    if (node.k === "literal" && node.quote === "'") return null;
    const t = typeOfArg(node);
    if (!t) return null;
    // 修正バッチ72（CFAM-CS-R29-03）：int は非 nullable であり、
    // null リテラルは実 csc が CS1503 で拒否する（Take／Skip／
    // ElementAt／ElementAtOrDefault の全位置で実測）。従来は
    // 「解決できない型は通す」規則が null へ拡張され素通しした。
    if (t === "null")
      return err("CS1503", `引数 'null' を 'int' へ変換できません（CS1503）`);
    if (String(t).includes("Range")) return null;
    if (csImplicitConvertible(t, "int")) return null;
    return err("CS1503", `引数を 'int' へ変換できません（CS1503）`);
  };
  // 修正バッチ72（CFAM-CS-R29-01／04）：シーケンス引数位置の種別
  // 照合。ラムダはシーケンスではない（Zip では CS0411、集合・連結
  // 系では CS1660 を実測）。静的型が判明しシーケンス型でない引数
  // は scalarCode で拒否する。null の扱いは位置で異なる（Zip は
  // 推論不能 CS0411、集合・連結系は実 csc も受理）ため nullIsBad
  // で切り替える。型が解決できない引数は通す。
  const isSeqTypeText = (t) => {
    const ts = String(t).replace(/^System\./, "");
    if (ts === "string") return true;
    if (ts.endsWith("[]")) return true;
    const g = parseGenericTypeText(ts);
    if (g)
      return [
        "IEnumerable", "IOrderedEnumerable", "List", "HashSet", "Queue",
        "Stack", "Dictionary", "IDictionary", "IReadOnlyList",
        "IReadOnlyCollection", "ICollection", "IList", "ReadOnlyCollection",
        "Lookup", "Grouping", "KeyCollection", "ValueCollection",
        "SortedSet", "LinkedList",
      ].includes(g.base);
    return false;
  };
  const seqBad = (node, lamCode, scalarCode, nullIsBad) => {
    if (!node) return null;
    if (node.k === "lambda")
      return err(lamCode, `ラムダ式をシーケンス型へ変換できません（${lamCode}）`);
    // char リテラルの種別は quote が正本（scalarIntBad と同じ）。
    const t = node.k === "literal" && node.quote === "'" ? "char" : typeOfArg(node);
    if (!t) return null;
    if (t === "null")
      return nullIsBad
        ? err(scalarCode, `型引数を推論できません（${scalarCode}：シーケンス引数が null です）`)
        : null;
    if (isSeqTypeText(t)) return null;
    return err(scalarCode, `引数をシーケンス型へ変換できません（${scalarCode}）`);
  };

  // 修正バッチ84（F9-FX-01／03）：ラムダ引数の宣言型の束縛時検証
  // （CP0 第2部 V7〜V9）。従来は宣言型を一切照合せず、要素型と
  // 違う宣言型・第2引数（インデックス）の非 int 型が虚偽受理され
  // ていた（実 csc は形状により CS0411／CS1660／CS1661+CS1678。
  // チェックは形状非依存に1本化し、送出コードは LINQ 拡張形の
  // 表面慣行 CS0411 に合わせる）。反変が成立するのは要素型が
  // 参照型で宣言型が object の場合だけ（値型要素への object 反変
  // は実 csc も CS0411）。
  {
    // 修正バッチ85（G05-6）：FX_VAL_EXTRA の足し算を廃し、統一後
    // の CS_VALUE_TYPE_NAMES（同一の根）から引く。
    const fxIsVal = (t) => {
      if (!t) return false;
      const n = String(csNormTypeName(t) ?? t).replace(/\?$/, "").toLowerCase();
      return [...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === n);
    };
    const fxElemOf = (node) => {
      const t = node ? csStaticTypeOfNode(H, node, s) : null;
      if (!t) return null;
      const rt = String(t).replace(/^System\./, "");
      if (rt.endsWith("[]")) return rt.slice(0, -2);
      const g = parseGenericTypeText(rt);
      if (g && g.args?.length)
        // 修正バッチ90（F15-XPARSE-B-01）：Dictionary の列挙要素は
        // 値型ではなく KeyValuePair<K,V>（elemTypeOfTypeText と同
        // 規則）。従来は値型を返していたため、明示 KVP 引数が
        // CS0411 で虚偽拒否されていた。
        return g.args.length === 2 && ["Dictionary", "IDictionary"].includes(g.base) ? `KeyValuePair<${g.args[0]},${g.args[1]}>` : g.args[0];
      if (rt === "string") return "char";
      return null;
    };
    const fxElem = isStatic ? fxElemOf(args[0]) : fxElemOf(receiverNode);
    const fxLamNode = A(isStatic ? 0 : 0) && isStatic ? A(0) : A(0);
    const FX_IDX_METHODS = ["Select", "SelectMany", "Where", "SkipWhile", "TakeWhile"];
    const FX_SEL_METHODS = [...FX_IDX_METHODS, "OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending", "First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "All", "Any", "Count", "LongCount", "Sum", "Average", "Min", "Max", "MinBy", "MaxBy", "GroupBy", "ToLookup", "ToDictionary", "Join", "GroupJoin"];
    const fxCheckLam = (node, allowIndex, countCs0411) => {
      if (node?.k !== "lambda") return null;
      const ps = node.params || [];
      // 個数不一致の帰属はメソッドで確定済み（述語系は CS1593／
      // OrDefault 系は CS1660 等、バッチ70／71 のピン）。CS0411 に
      // 帰属するのは Select／SelectMany のみで、それ以外は個数が
      // 合わない形には介入せず既存の帰属へ委ねる。
      if (ps.length > (allowIndex ? 2 : 1)) {
        if (!countCs0411) return null;
        return err("CS0411", `ラムダ式の引数個数がオーバーロードと一致しません（CS0411）`);
      }
      if (ps[0]?.type && fxElem) {
        // 修正バッチ90（F15-XPARSE-B-01）：空白差を除いて照合。
        const d = csNormTypeName(ps[0].type)?.replace(/\s+/g, "");
        const e = csNormTypeName(fxElem)?.replace(/\s+/g, "");
        if (d && e && String(d).toLowerCase() !== String(e).toLowerCase() && !(d === "object" && !fxIsVal(e)))
          return err("CS0411", `ラムダ式の引数型 '${ps[0].type}' が要素型と一致しません（CS0411）`);
      }
      if (allowIndex && ps.length === 2 && ps[1]?.type) {
        const d2 = csNormTypeName(ps[1].type);
        if (d2 && String(d2).toLowerCase() !== "int")
          return err("CS0411", `ラムダ式の第2引数（インデックス）の型は int でなければなりません（CS0411）`);
      }
      // 修正バッチ85（G04-CS2／CP0 §3.5）：本体のメンバー検査は
      // 宣言引数型で行う。仮引数を対象とするプロパティ参照が宣言
      // 型に存在しなければ CS1061（要素型で代用しない）。メソッド
      // 呼出の対象になっているメンバーは呼出側の検証へ委ねる。
      if (ps[0]?.type && node.body) {
        const decl85 = String(ps[0].type).replace(/^System\./, "");
        const callTargets85 = new Set();
        const collectCalls85 = (nd) => {
          if (!nd || typeof nd !== "object") return;
          if (Array.isArray(nd)) { nd.forEach(collectCalls85); return; }
          if (nd.k === "call" && nd.target) callTargets85.add(nd.target);
          for (const v of Object.values(nd)) collectCalls85(v);
        };
        collectCalls85(node.body);
        let bad85 = null;
        const walk85 = (nd) => {
          if (bad85 || !nd || typeof nd !== "object") return;
          if (Array.isArray(nd)) { nd.forEach(walk85); return; }
          if (
            nd.k === "member" &&
            nd.target?.k === "var" &&
            nd.target.name === ps[0].name &&
            !callTargets85.has(nd)
          ) {
            const verdict85 =
              decl85.toLowerCase() === "object"
                ? "missing"
                : advancedUnknownMemberVerdict(decl85, nd.name);
            if (verdict85 === "missing")
              bad85 = err("CS1061", `'${decl85}' に '${nd.name}' の定義がありません（CS1061）`);
            return;
          }
          for (const v of Object.values(nd)) walk85(v);
        };
        walk85(node.body);
        if (bad85) return bad85;
      }
      return null;
    };
    if (FX_SEL_METHODS.includes(method)) {
      const r = fxCheckLam(
        fxLamNode,
        FX_IDX_METHODS.includes(method),
        method === "Select" || method === "SelectMany",
      );
      if (r) return r;
    }
  }

  if (method === "ToLookup" || method === "ToDictionary") {
    if (isStatic ? n < 1 || n > 3 : n < 1 || n > 3) {
      if (!isStatic && n === 0 && method === "ToDictionary")
        return err("CS1061", `'ToDictionary' の定義がありません（CS1061：キーセレクタが必要です）`);
      return arityErr(method);
    }
    // 修正バッチ73（CFAM-CS 追加検出）：キーセレクタ位置の null は
    // 全引数個数形で TKey を推論できず実 csc CS0411（主経路／対照
    // 経路の2経路で実測）。selBad は null を通すため明示的に閉じる。
    // 第2引数位置の null（2引数形）は要素セレクタ／比較子の解釈で
    // 実 csc も受理するため対象外（実測で切り分け済み）。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：キーセレクタの引数が null です）`);
    let r = selBad(A(0), "CS0411");
    if (r) return r;
    // バッチ71（R28-01）：キーセレクタのラムダは1引数形のみ実在
    // （0／2引数以上は実 csc CS0411）。
    r = lamBad(A(0), [1], "CS0411");
    if (r) return r;
    if (n === 2) {
      const a = A(1);
      if (a?.k === "lambda") {
        if ((a.params || []).length !== 1) return cmpBad(a);
      } else {
        const t = typeOfArg(a);
        if (t && t !== "null" && !isFuncType(t) && !isComparerType(t))
          return err("CS1503", `引数を要素セレクタ／比較子へ変換できません（CS1503）`);
      }
    }
    if (n === 3) {
      // 修正バッチ73（CFAM-CS 追加検出）：3引数形の要素セレクタ位置
      // の null は TElement を推論できず実 csc CS0411（2経路実測）。
      // 第3引数（比較子）位置の null は実 csc も受理するため不変。
      if (typeOfArg(A(1)) === "null")
        return err("CS0411", `型引数を推論できません（CS0411：要素セレクタの引数が null です）`);
      r = selBad(A(1), method === "ToLookup" ? "CS1503" : "CS0411");
      if (r) return r;
      // バッチ71（R28-01）：要素セレクタのラムダも1引数形のみ実在
      // （実 csc は ToLookup／ToDictionary とも CS0411）。
      r = lamBad(A(1), [1], "CS0411");
      if (r) return r;
      return cmpBad(A(2));
    }
    return null;
  }

  if (method === "GroupBy") {
    if (n < 1 || n > 4) return arityErr(method);
    // 修正バッチ73（CFAM-CS-R30-04）：キーセレクタ位置の null は
    // 全引数個数形（1〜4引数）で型推論不能となり実 csc は CS0411
    // （主経路／対照経路の2経路で実測）。selBad は null を通すため
    // ここで明示的に閉じる。バッチ72の R29-09 は3引数形の第2引数
    // null のみを対象としており、キーセレクタ位置は残っていた。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：キーセレクタの引数が null です）`);
    // バッチ71（UC-CFAM-CS-R28-02(c) の確定）：キーセレクタ位置の
    // 非ラムダは実 csc が CS0411（5／int 変数／文字列で実測）。
    // 従来の CS1660 帰属を是正する。
    let r = selBad(A(0), "CS0411");
    if (r) return r;
    // バッチ71（R28-01）：キーセレクタのラムダは1引数形のみ実在。
    r = lamBad(A(0), [1], "CS0411");
    if (r) return r;
    if (n === 2) {
      const a = A(1);
      if (a?.k === "lambda") {
        const pc = (a.params || []).length;
        if (pc !== 1 && pc !== 2) return cmpBad(a);
        return null;
      }
      const t = typeOfArg(a);
      if (t && t !== "null" && !isFuncType(t) && !isComparerType(t))
        return err("CS1503", `引数を要素セレクタ／結果セレクタ／比較子へ変換できません（CS1503）`);
      return null;
    }
    if (n === 3) {
      // バッチ71（CFAM-CS-R28-02）：3引数形の残存セルを閉じる。
      // 実在形は (キー, 要素セレクタ, 比較子)／(キー, 要素セレクタ,
      // 結果セレクタ)／(キー, 結果セレクタ, 比較子) の3形のみで、
      // 第2引数（A(1)）の形で A(2) の解釈が決まる。全て実 csc
      // 8.0.428 実測（格子 gb3-* 14件）に基づく。
      const a1 = A(1);
      if (a1?.k === "lambda") {
        const pc = (a1.params || []).length;
        if (pc === 1) {
          // 要素セレクタ形：A(2) は結果セレクタ（2引数ラムダ）か
          // 比較子。2引数でないラムダは比較子への変換失敗として
          // CS1660、判明した非関数・非比較子型は CS1503。
          const a2 = A(2);
          if (a2?.k === "lambda") {
            if ((a2.params || []).length === 2) return null;
            return err("CS1660", `ラムダ式を型 'IEqualityComparer／IComparer' へ変換できません（CS1660）`);
          }
          const t2 = typeOfArg(a2);
          if (!t2 || t2 === "null" || isComparerType(t2) || isFuncType(t2)) return null;
          return err("CS1503", `引数を結果セレクタ／比較子へ変換できません（CS1503）`);
        }
        if (pc === 2) return cmpBad(A(2));
        return err("CS0411", `型引数を推論できません（CS0411：要素／結果セレクタの引数個数が一致しません）`);
      }
      const t1 = typeOfArg(a1);
      // 修正バッチ72（CFAM-CS-R29-09）：3引数形の第2引数 null は、
      // 要素セレクタ／結果セレクタのどちらの解釈でも変換できず
      // 実 csc は CS0411（実測）。2引数形の null（比較子位置）は
      // 実 csc も受理するため、欠落は3引数形のセルに限る。
      if (t1 === "null")
        return err("CS0411", `型引数を推論できません（CS0411：第2引数が要素／結果セレクタではありません）`);
      if (t1 && t1 !== "null" && !isFuncType(t1))
        return err("CS0411", `型引数を推論できません（CS0411：第2引数が要素／結果セレクタではありません）`);
      if (isFuncType(t1)) return cmpBad(A(2));
      return null;
    }
    if (n === 4) {
      // バッチ71（R28-02 の4引数形への到達）：(キー, 要素セレクタ,
      // 結果セレクタ, 比較子) のみ実在。要素セレクタ位置・結果
      // セレクタ位置の不適合は実 csc CS0411（gb4-* 実測）。
      const a1 = A(1);
      if (a1?.k === "lambda") {
        const r4 = lamBad(a1, [1], "CS0411");
        if (r4) return r4;
      } else {
        const t1 = typeOfArg(a1);
        // 修正バッチ73（CFAM-CS-R30-04）：4引数形の要素セレクタ位置
        // の null は単独でも（比較子が正当でも）型推論不能で実 csc
        // CS0411（2経路実測）。従来は null を明示的に通していた。
        if (t1 === "null")
          return err("CS0411", `型引数を推論できません（CS0411：要素セレクタの引数が null です）`);
        if (t1 && t1 !== "null" && !isFuncType(t1) && !isComparerType(t1))
          return err("CS0411", `型引数を推論できません（CS0411：要素セレクタの引数が関数型ではありません）`);
      }
      const a2 = A(2);
      if (a2?.k === "lambda") {
        const r4 = lamBad(a2, [2], "CS0411");
        if (r4) return r4;
      } else {
        const t2 = typeOfArg(a2);
        // 修正バッチ73（CFAM-CS-R30-04）：4引数形の結果セレクタ位置
        // の null も同様に実 csc CS0411（2経路実測）。第4引数（比較子）
        // 位置の null は実 csc も受理するため cmpBad 側で通す。
        if (t2 === "null")
          return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が null です）`);
        if (t2 && t2 !== "null" && !isFuncType(t2) && !isComparerType(t2))
          return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が関数型ではありません）`);
      }
      return cmpBad(A(3));
    }
    return null;
  }

  if (["OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending"].includes(method)) {
    if (n < 1 || n > 2) return arityErr(method);
    // 修正バッチ72（CFAM-CS-R29-08）：ThenBy 系は IOrderedEnumerable
    // レシーバ専用であり、順序付きでないことが静的に確定する
    // レシーバ（List<T> 等）は実 csc が CS1061 で拒否する（実測）。
    // 従来は string 要素レシーバでのみ実行時文言で止まり、List<int>
    // レシーバは素通ししていた。順序付きか判定できない形は通す。
    if (method === "ThenBy" || method === "ThenByDescending") {
      const srcNode = isStatic ? args[0] : receiverNode;
      let ordered = null;
      if (srcNode?.k === "call" && srcNode.target?.k === "member") {
        // 呼び出し形のレシーバは、順序付きを返すメソッド（OrderBy
        // 系／ThenBy 系）以外は IOrderedEnumerable ではない（Where／
        // Select／ToList 等の戻りは通常のシーケンス／List）。
        ordered = ["OrderBy", "OrderByDescending", "ThenBy", "ThenByDescending"].includes(srcNode.target.name);
      } else if (srcNode) {
        const rt = exprStaticType(H, srcNode, s);
        if (rt) ordered = String(rt).replace(/^System\./, "").startsWith("IOrderedEnumerable");
      }
      if (ordered === false)
        return err("CS1061", `'${method}' の定義がありません（CS1061：レシーバが IOrderedEnumerable ではありません）`);
    }
    // 修正バッチ73（CFAM-CS-R30-06）：キーセレクタ位置の null は
    // TKey を推論できず、OrderBy／OrderByDescending／ThenBy／
    // ThenByDescending の全形で実 csc CS0411（主経路／対照経路の
    // 2経路で実測）。バッチ72の R29-08 はレシーバ照合のみで、
    // レシーバが正当な場合のこの位置が残っていた。selBad は null
    // を通すため明示的に閉じる。比較子位置（第2引数）の null は
    // 実 csc も受理するため cmpBad 側で通す。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：キーセレクタの引数が null です）`);
    let r = selBad(A(0), "CS0411");
    if (r) return r;
    // バッチ71（R28-01）：キーセレクタのラムダは1引数形のみ実在
    // （実 csc CS0411）。
    r = lamBad(A(0), [1], "CS0411");
    if (r) return r;
    if (n === 2) return cmpBad(A(1));
    return null;
  }

  // 修正バッチ75（CFAM-CS-R32-03）：string インスタンスメソッドの
  // 引数個数不一致が汎用停止に落ちていた（Substring／Replace／
  // IndexOf／StartsWith。いずれも対応済みメソッドで、実 csc は
  // CS1501）。実在形は実 csc 8.0.428 リフレクション列挙と突合：
  // Substring [1,2]／Replace [2]（＋StringComparison 付き 3 引数形
  // と bool＋CultureInfo の 4 引数形が実在）／IndexOf・LastIndexOf
  // [1,2,3]（＋StringComparison 付き 4 引数形）／StartsWith・
  // EndsWith [1,2,3]／Contains [1,2]。個数の誤りは CS1501、
  // 個数が実在形に合っても型が変換できない位置（StartsWith の
  // 第2引数＝StringComparison、IndexOf の第2引数、Replace の
  // 第3引数＝StringComparison 等に文字列が来る形）は実測どおり
  // CS1503 で止める（主経路／対照経路の2経路で実測）。型が解決
  // できない引数は通す（従来照合と同規則）。Contains の 0 引数形
  // は後段の Contains ブロックがピンのため素通りさせるので、
  // string と判明した場合の照合は本ブロックが先に担う。
  // 到達範囲は当初は変数・リテラルレシーバに限っていた：呼び出し
  // 連鎖の結果（u.Substring(1).Substring(...) 等）の個数過多は、
  // 修正バッチ62／63／67 の統合裁定で汎用停止がピンされている
  // 確立表面（fix62 R19-02）であり、要素取得連鎖の表面は
  // advancedSubstringArityIncompat が別途担うため、本ブロック
  // では対象に含めなかった。バッチ77（F2-04）で連鎖／折り畳み
  // レシーバへ拡張した範囲とピンの保持範囲は直後の注記どおり。
  // 修正バッチ77（CFAM-CS-F2-04）：未確定文字列レシーバの連鎖形
  // （u.Substring(1).PadLeft() 等）と折り畳み形（(u + "x").PadLeft()）
  // では、レシーバが呼び出し／二項式になるため本照合が届かず、
  // 全 string メソッド共通に汎用停止へ落ちていた。個数・型の
  // 帰属はレシーバ値の未確定性に依存しない静的性質であり、実
  // Roslyn csc 8.0.428 の2経路実測（連鎖1〜3段・折り畳み形の
  // 17セル）で CS1501／CS7036／CS1503／CS0176 を確認した。
  // 静的型が string と解決できる連鎖／折り畳みレシーバへも本
  // 照合を届かせる。具体値の連鎖は stringInstance 側の正帰属が
  // 従来どおり優先される（本照合は引数評価前の静的照合で、正常
  // 形は素通しする）。連鎖レシーバの Substring 個数超過形は
  // バッチ77までピンのため対象外だったが、バッチ78（F3-CS-03）
  // で是正対象に含めた（Substring 分岐の注記を参照）。
  // 修正バッチ79（CS-03＋N1）：メンバー式・添字式レシーバ（string）
  // にも本照合を届かせる。従来はレシーバ種別が var／literal／call／
  // binary に限られ、d.First().Key.Substring(1, 2, 3)（メンバー式）
  // や ls[0].Substring(1, 2, 3)（添字式）は汎用停止、Trim(1) 等の
  // 型不正形は未確定伝播の誤受理になっていた（実 Roslyn csc
  // 8.0.428 実測：メンバー式・添字式とも個数超過＝CS1501、型不正
  // ＝CS1501／CS1503）。exprStaticType はメンバー（KeyValuePair の
  // Key／Value 等）と添字（List<T> の要素型等）の静的型を解決でき
  // るため、呼び出し連鎖形と同一経路へ接続する。
  if (!isStatic && receiverNode && (receiverNode.k === "var" || receiverNode.k === "literal" || receiverNode.k === "call" || receiverNode.k === "binary" || receiverNode.k === "member" || receiverNode.k === "index") && ["Substring", "Replace", "IndexOf", "LastIndexOf", "StartsWith", "EndsWith", "Contains", "PadLeft", "PadRight", "Equals", "Clone", "CompareTo", "CopyTo", "Insert", "Remove", "ToCharArray", "ToString", "Trim", "TrimStart", "TrimEnd", "ToUpper", "ToLower", "ToUpperInvariant", "ToLowerInvariant", "Split"].includes(method)) {
    const rtS = exprStaticType(H, receiverNode, s);
    if (rtS && String(rtS).replace(/^System\./, "") === "string") {
      const t1 = typeOfArg(A(1));
      const t2 = typeOfArg(A(2));
      const t3 = typeOfArg(A(3));
      const isCmpType = (t) => !!t && String(t).includes("StringComparison");
      const isProviderType = (t) => !!t && (String(t).includes("CultureInfo") || String(t).includes("IFormatProvider") || String(t).includes("NumberFormatInfo"));
      // 修正バッチ80（CFAM-CS N3）：Contains／StartsWith／EndsWith／
      // IndexOf／LastIndexOf の第1引数は string／char への変換が必須で、
      // 型が解決できる非 string／非 char（int／double／bool 等）は実
      // Roslyn csc 8.0.428 実測で全て CS1503。従来は個数と第2引数以降
      // だけを照合し、第1引数の型不正形がメンバー式レシーバ
      // （d.First().Key 等）でのみ素通りしていた（直接／添字／連鎖
      // レシーバは unknownReceiverString の値検証で停止していた）。
      // null は string 形へ変換できるため通し、型が解決できない
      // 引数は従来どおり通す。
      const firstArgBad = () => {
        const t0 = typeOfArg(A(0));
        return t0 && t0 !== "null" && t0 !== "string" && t0 !== "char"
          ? err("CS1503", `引数を 'string'／'char' へ変換できません（CS1503）`)
          : null;
      };
      // 修正バッチ81（F6-CFAM-CS-01）：Substring／PadLeft／PadRight／
      // Remove／Insert の引数型照合。バッチ80 N3 で第1引数型照合を
      // 接続した5メソッド（Contains／StartsWith／EndsWith／IndexOf／
      // LastIndexOf）の隣接表面で、これらのメソッドは個数だけが
      // 照合され、型不正形が未確定伝播で誤受理されていた（実
      // Roslyn csc 8.0.428 実測：全形 CS1503）。int 位置は
      // scalarIntBad（char リテラル・char 型は int へ暗黙変換可、
      // long／double／string／bool／null は変換不可）、PadLeft／
      // PadRight の第2引数（char 位置）は char 型／char リテラル
      // のみ受理（byte 変数・int リテラル定数も実測 CS1503）。
      const charArgBad = (node) => {
        if (!node || node.k === "lambda") return null;
        if (node.k === "literal" && node.quote === "'") return null;
        // 修正バッチ82（cfam-cs 残差＋fix56 R13-02 ピンのモデル見直し）：
        // 従来は「1文字の文字列リテラルは char として通す」モデル
        // （fix56 R13-02 ピン）だったが、これは値表現（char 値を
        // 長さ1文字列で保持する内部表現）と静的型の混同であり、実
        // Roslyn csc 8.0.428 実測では PadLeft／PadRight の char 位置
        // への string 型引数は長さ・レシーバ確定性・他引数の確定性
        // を問わず全て CS1503（u.PadLeft(5, "x")／s.PadLeft(5, "x")／
        // t.PadRight(n, "*")／string 変数 sv を渡す形まで実測）。
        // char 型の式（文字リテラル・char 変数等）だけを受理し、
        // string 型は長さ1でも CS1503 とする。ピンの変更は
        // fix56-cfamily.test.js の R13-02 セル（t.PadRight(n, "*")）を
        // CS1503 期待へ追随させた（バッチ82レーン報告に実測を記録）。
        const t = typeOfArg(node);
        if (!t) return null;
        if (t === "char") return null;
        return err("CS1503", `引数を 'char' へ変換できません（CS1503）`);
      };
      const stringArgBad = (node) => {
        if (!node) return null;
        // char リテラルの種別は quote が正本（typeOfArg は長さ1の
        // 文字列として返す形があるため、char は明示的に弾く）。
        if (node.k === "literal" && node.quote === "'")
          return err("CS1503", `引数を 'string' へ変換できません（CS1503）`);
        const t = typeOfArg(node);
        if (!t || t === "string" || t === "null") return null;
        return err("CS1503", `引数を 'string' へ変換できません（CS1503）`);
      };
      if (method === "Substring") {
        // 修正バッチ78（F3-CS-03）：連鎖レシーバの個数超過形（3個
        // 以上）も CS1501 で止める。バッチ77までは fix62／fix67 の
        // ピン（汎用停止）のため連鎖側では不足形のみ対象だったが、
        // 集中ラウンド F3 で欠陥化し、実 Roslyn csc 8.0.428 実測
        // （u.Substring(1).Substring(1, 2, 3)／(1, 2, 3, 4)、
        // (u + "x")・string.Join・ToUpper 連鎖、Aggregate 連鎖の
        // ToString().Substring(1, 2, 3) の全形 CS1501）に基づき、
        // fix62 の2セル・fix67 UC-CFAM-CS-03・fix77 のピンを
        // CS1501 期待へ追随させた（ピン追随の内訳はバッチ78の
        // レーン報告に明記）。
        if (n !== 1 && n !== 2) return arityErr(method);
        // 修正バッチ81（F6-CFAM-CS-01）：(開始位置, 長さ) は共に int。
        if (n >= 1) { const b = scalarIntBad(A(0)); if (b) return b; }
        if (n === 2) { const b = scalarIntBad(A(1)); if (b) return b; }
      } else if (method === "Trim" || method === "TrimStart" || method === "TrimEnd") {
        // 修正バッチ78（F3-CS-01）：Trim 系の型照合が未確定レシー
        // バ（直接形・連鎖形とも）に届かず、Trim(1) 等が誤受理に
        // なっていた。実在形は ()／(char)／(char[])／(params
        // char[]) で、実 Roslyn csc 8.0.428 実測：int・string・
        // bool 引数と params 位置の非 char は CS1503、char／
        // char[]／null は受理。型が解決できない引数・メンバー形
        // は従来どおり通す。
        // char リテラルの種別は quote が正本（scalarIntBad と同じ）。
        const isCharArg = (node) => (node?.k === "literal" && node.quote === "'") || typeOfArg(node) === "char";
        if (n === 1) {
          const t0 = typeOfArg(A(0));
          const isCharArr = !!t0 && /char\[\]/i.test(String(t0).replace(/\s/g, ""));
          if (t0 && t0 !== "null" && !isCharArg(A(0)) && !isCharArr && A(0)?.k !== "member")
            return err("CS1503", `引数を 'char' へ変換できません（CS1503）`);
        } else if (n >= 2) {
          for (let i = 0; i < n; i++) {
            const ti = typeOfArg(A(i));
            if (ti && !isCharArg(A(i)) && A(i)?.k !== "member")
              return err("CS1503", `引数を 'char' へ変換できません（CS1503）`);
          }
        }
      } else if (method === "ToUpper" || method === "ToLower") {
        // 修正バッチ78（F3-CS-01）：ToUpper／ToLower の型照合も
        // 未確定レシーバへ届かせる（従来は汎用停止）。実在形は
        // ()／(CultureInfo) で、実 csc 実測：int・string 引数は
        // CS1503、2個以上は CS1501、null／CultureInfo は受理。
        if (n >= 2) return arityErr(method);
        if (n === 1) {
          const t0 = typeOfArg(A(0));
          if (t0 && t0 !== "null" && !isProviderType(t0) && A(0)?.k !== "member")
            return err("CS1503", `引数を 'System.Globalization.CultureInfo' へ変換できません（CS1503）`);
        }
      } else if (method === "ToUpperInvariant" || method === "ToLowerInvariant") {
        // 修正バッチ78（F3-CS-01）：Invariant 形は引数なしのみ
        // 実在し、1引数形は実 csc CS1501（実測）。
        if (n !== 0) return arityErr(method);
      } else if (method === "Split") {
        // 修正バッチ78（F3-CS-01）：Split の型照合も未確定レシー
        // バへ届かせる（従来は汎用停止）。実 csc 8.0.428 実測：
        // 第1引数の int は CS1503、(区切り, 文字列) の2引数形は
        // CS1503、3引数形の第3引数が StringSplitOptions へ変換
        // できない形（int 等。リテラル 0 は列挙変換可）は
        // CS1503、4引数以上も CS1503（4／5引数で実測）。
        if (n >= 4)
          return err("CS1503", `引数を 'StringSplitOptions' へ変換できません（CS1503）`);
        if (n >= 1) {
          const t0 = typeOfArg(A(0));
          if (t0 && t0 !== "null" && t0 !== "char" && t0 !== "string" && !String(t0).endsWith("[]"))
            return err("CS1503", `引数を区切り文字／文字列へ変換できません（CS1503）`);
        }
        if (n === 2 && t1 === "string")
          return err("CS1503", `引数を個数／'StringSplitOptions' へ変換できません（CS1503）`);
        if (n === 3) {
          const optsOk = A(2)?.k === "member" || (A(2)?.k === "literal" && A(2).value === 0) || (!!t2 && String(t2).includes("StringSplitOptions"));
          if (t2 && !optsOk)
            return err("CS1503", `引数を 'System.StringSplitOptions' へ変換できません（CS1503）`);
        }
      } else if (method === "ToString") {
        // 修正バッチ77（CFAM-CS-F2-04）：string の ToString は
        // ()／(IFormatProvider) のみ実在。連鎖レシーバの
        // ToString(1) が汎用停止だった（実 csc 2経路実測：
        // 1引数の変換不能形＝CS1503、2引数以上＝CS1501）。
        // 変換できる形（CultureInfo 等）・型が解決できない形は通す。
        if (n >= 2) return arityErr(method);
        if (n === 1) {
          const t0 = typeOfArg(A(0));
          if (t0 && t0 !== "null" && !isProviderType(t0) && A(0)?.k !== "member")
            return err("CS1503", `引数を 'System.IFormatProvider' へ変換できません（CS1503）`);
        }
      } else if (method === "Replace") {
        // 修正バッチ77（CFAM-CS-F2-03）：0個形も CS1501（2経路実測）。
        if (n === 0 || n === 1) return arityErr(method);
        // 修正バッチ82（G05-F7-04）：第1・第2引数の型照合が本ブロック
        // に無く、値が未確定になるレシーバ形（List<string>.First()／
        // FirstOrDefault() 等）では型不正形が未確定として通過して
        // いた（直接レシーバ等は値経路の検証で停止していた）。実
        // Roslyn csc 8.0.428 実測：実在形は (string, string)／
        // (char, char) の同種ペアのみで、非 string／非 char スカラー
        // （int 等）と string／char の異種ペア、(char, null) は全て
        // CS1503。(string, null)／(null, string) は受理、型が解決
        // できない引数は従来どおり通す。3引数形の第1引数スカラー
        // 不正も CS1503（実測）として同じ「bad」判定だけを届かせる。
        // 射程は要素取得系レシーバ（call／member／index）に限る：
        // 直接レシーバ（var／literal／binary）は値経路の検証が従来
        // どおり担い、その帰属（fix56 R13-03 の名指し文言ピン、
        // 候補 C1 のコードなし固有文言）は変更しない。
        if (["call", "member", "index"].includes(receiverNode.k)) {
          const kindOf = (node) => {
            if (!node) return null;
            if (node.k === "literal" && node.quote === "'") return "char";
            const t = typeOfArg(node);
            if (!t) return null;
            if (t === "string" || t === "char" || t === "null") return t;
            return "bad";
          };
          const k0 = kindOf(A(0)), k1 = kindOf(A(1));
          if (k0 === "bad" || k1 === "bad")
            return err("CS1503", `引数を 'string'／'char' へ変換できません（CS1503）`);
          if (n === 2 && k0 && k1) {
            if ((k0 === "char" && k1 !== "char") || (k0 === "string" && k1 === "char") || (k0 === "null" && k1 === "char"))
              return err("CS1503", `引数を 'string'／'char' へ変換できません（CS1503）`);
          }
        }
        if (n === 3 && t2 && !isCmpType(t2))
          return err("CS1503", `引数を 'StringComparison' へ変換できません（CS1503）`);
        if (n === 4 && ((t2 && t2 !== "bool") || (t3 && !isProviderType(t3))))
          return err("CS1503", `引数を置換オプションの型へ変換できません（CS1503）`);
        if (n >= 5) return arityErr(method);
      } else if (method === "IndexOf" || method === "LastIndexOf") {
        if (n === 0) return arityErr(method);
        { const fb = firstArgBad(); if (fb) return fb; }
        if (n === 2 && t1 === "string")
          return err("CS1503", `引数を開始位置／StringComparison へ変換できません（CS1503）`);
        // 3 引数形の第3引数は個数（int）か StringComparison で、
        // 文字列はどちらにも変換できない（実測 CS1503）。
        if (n === 3 && t2 === "string")
          return err("CS1503", `引数を個数／StringComparison へ変換できません（CS1503）`);
        if (n === 4 && t3 && !isCmpType(t3))
          return err("CS1503", `引数を 'StringComparison' へ変換できません（CS1503）`);
        if (n >= 5) return arityErr(method);
      } else if (method === "StartsWith" || method === "EndsWith") {
        if (n === 0 || n >= 4) return arityErr(method);
        { const fb = firstArgBad(); if (fb) return fb; }
        // 2 引数形は (string, StringComparison) のみで、文字列・
        // bool はどちらにも変換できない（実測 CS1503）。
        if (n === 2 && (t1 === "string" || t1 === "bool"))
          return err("CS1503", `引数を 'StringComparison' へ変換できません（CS1503）`);
      } else if (method === "Contains") {
        if (n === 0) return arityErr(method);
        { const fb = firstArgBad(); if (fb) return fb; }
        // 修正バッチ82（VGCS-F7-04）：第2引数（StringComparison 位置）
        // の照合が string 型だけに届いておらず、非 string スカラー
        // （int／bool／double／null 等）が未確定レシーバで誤受理に
        // なっていた。実 Roslyn csc 8.0.428 実測：1／true／1.5／
        // null／"y" は全て CS1503、定数 0 は列挙型への変換で受理、
        // StringComparison メンバーは受理。型が解決できない引数
        // （メンバー式等）は従来どおり通す。
        if (n === 2 && t1 && !isCmpType(t1) && A(1)?.k !== "member" && !(A(1)?.k === "literal" && A(1).value === 0))
          return err("CS1503", `引数を 'StringComparison' へ変換できません（CS1503）`);
      } else if (method === "PadLeft" || method === "PadRight") {
        // 修正バッチ76（CFAM-CS-F1-04）：実在形 [1,2] の外は CS1501
        // （実 csc 8.0.428 実測）。
        if (n !== 1 && n !== 2) return arityErr(method);
        // 修正バッチ81（F6-CFAM-CS-01）：第1引数（幅）は int、
        // 第2引数（埋め文字）は char（実測 CS1503）。
        { const b = scalarIntBad(A(0)); if (b) return b; }
        if (n === 2) { const b = charArgBad(A(1)); if (b) return b; }
      } else if (method === "Clone") {
        if (n !== 0) return arityErr(method);
      } else if (method === "CompareTo") {
        if (n !== 1) return arityErr(method);
      } else if (method === "Remove") {
        if (n === 0 || n >= 3) return arityErr(method);
        // 修正バッチ81（F6-CFAM-CS-01）：(開始位置, 個数) は共に int。
        { const b = scalarIntBad(A(0)); if (b) return b; }
        if (n === 2) { const b = scalarIntBad(A(1)); if (b) return b; }
      } else if (method === "Insert") {
        if (n < 2)
          return err("CS7036", `'Insert' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${n} 個では呼び出せません）`);
        if (n > 2) return arityErr(method);
        // 修正バッチ81（F6-CFAM-CS-01 隣接）：第1引数は int、
        // 第2引数は string（実測 CS1503。char も string へは変換不可）。
        { const b = scalarIntBad(A(0)); if (b) return b; }
        { const b = stringArgBad(A(1)); if (b) return b; }
      } else if (method === "ToCharArray") {
        if (n === 1)
          return err("CS7036", `'ToCharArray' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 1 個では呼び出せません）`);
        if (n >= 3) return arityErr(method);
      } else if (method === "CopyTo") {
        if (n === 2 || n === 3)
          return err("CS7036", `'CopyTo' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${n} 個では呼び出せません）`);
        if (n !== 4) return arityErr(method);
      } else if (method === "Equals") {
        // 修正バッチ76（CFAM-CS-F1-04）：0 引数・4 引数以上は
        // CS1501、2 引数形で第2引数が StringComparison（定数 0
        // 含む）でない形は静的 Object.Equals へのアクセスとして
        // CS0176、3 引数形の第3引数の変換不能は CS1503（いずれも
        // 実 csc 8.0.428 実測）。型が解決できない引数は通す。
        if (n === 0) return arityErr(method);
        if (n === 2) {
          // メンバーアクセス形（StringComparison.…）は静的型が
          // 解決できないため構文でも通す（stringInstance 側と対称。
          // conv-r8 R8-7 の名指し停止ピンを維持）。
          const isCmpArg = (A(1)?.k === "literal" && A(1).value === 0) || A(1)?.k === "member" || isCmpType(t1);
          if (!isCmpArg && t1)
            return err("CS0176", `静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`);
        }
        if (n === 3) {
          const isCmpArg = (A(2)?.k === "literal" && A(2).value === 0) || A(2)?.k === "member" || isCmpType(t2);
          if (!isCmpArg && t2)
            return err("CS1503", `引数を 'StringComparison' へ変換できません（CS1503）`);
        }
        if (n >= 4) return arityErr(method);
      }
    }
  }

  // 修正バッチ81（G05-F6-01）：未確定 DateTime／TimeSpan レシーバの
  // Add 系・Subtract の引数型照合。F6-CFAM-CS-01 と同一機構
  // （未確定レシーバの引数型未照合）で、個数照合（バッチ80
  // G05-F5-04 で CS1501 接続済み）に対し型だけが未接続であり、
  // dt.AddDays("x") 等が未確定として通過していた。実 Roslyn csc
  // 8.0.428 実測：AddDays／AddHours／AddMilliseconds／AddMinutes／
  // AddSeconds は double 位置（数値・char は暗黙変換可、string／
  // bool／null は CS1503）、AddMonths／AddYears は int 位置
  // （1.5／string／bool は CS1503）、AddTicks は long 位置
  // （1.5 は CS1503、int は可）、Subtract は DateTime では
  // TimeSpan／DateTime、TimeSpan では TimeSpan のみ受理
  // （string／int／null は CS1503）。CompareTo は object
  // オーバーロードが実在し string 引数も受理されるため対象外
  // （実測で受理を確認）。型が解決できない引数は通す。
  if (!isStatic && receiverNode && (receiverNode.k === "var" || receiverNode.k === "literal" || receiverNode.k === "call" || receiverNode.k === "binary" || receiverNode.k === "member" || receiverNode.k === "index") && ["AddDays", "AddHours", "AddMilliseconds", "AddMinutes", "AddSeconds", "AddMonths", "AddYears", "AddTicks", "Subtract"].includes(method)) {
    const rtD = exprStaticType(H, receiverNode, s);
    const baseD = rtD ? String(rtD).replace(/^System\./, "").toLowerCase() : null;
    if ((baseD === "datetime" || baseD === "timespan") && n === 1) {
      const numBad = (target) => {
        const node = A(0);
        if (!node || node.k === "lambda") return null;
        const t = typeOfArg(node);
        if (!t) return null;
        if (t === "null")
          return err("CS1503", `引数 'null' を '${target}' へ変換できません（CS1503）`);
        if (csImplicitConvertible(t, target)) return null;
        return err("CS1503", `引数を '${target}' へ変換できません（CS1503）`);
      };
      if (method === "Subtract") {
        const t0 = typeOfArg(A(0));
        const tn = t0 ? String(t0).replace(/^System\./, "").toLowerCase() : null;
        const okTypes = baseD === "datetime" ? ["timespan", "datetime"] : ["timespan"];
        if (tn && !okTypes.includes(tn))
          return err("CS1503", `引数を '${baseD === "datetime" ? "TimeSpan／DateTime" : "TimeSpan"}' へ変換できません（CS1503）`);
      } else if (baseD === "datetime") {
        if (method === "AddMonths" || method === "AddYears") {
          const b = scalarIntBad(A(0)); if (b) return b;
        } else if (method === "AddTicks") {
          const b = numBad("long"); if (b) return b;
        } else {
          const b = numBad("double"); if (b) return b;
        }
      }
    }
  }

  if (method === "Contains") {
    if (isStatic) {
      if (args.length < 2 || args.length > 3) return arityErr(method);
      if (args.length === 3) return cmpBad(args[2]);
      return null;
    }
    if (n === 1) return null;
    // 0引数形は fix62（R19-01）のピン留め表面（未確定レシーバでの
    // 具体／未確定対称の対照ケース）があるため対象外にする。
    // 修正バッチ75（CFAM-CS-R32-02 の隣接セル）：Dictionary の
    // Contains は明示的インターフェース形のみで、0 引数形は実 csc
    // CS1501（主経路／対照経路の2経路で実測）。ピンの対象は
    // List／HashSet／Queue／Stack の未確定側対称であり Dictionary
    // は含まないため、Dictionary と判明した場合だけここで止める。
    if (n === 0) {
      const rt0 = receiverNode ? exprStaticType(H, receiverNode, s) : null;
      const g0 = rt0 ? parseGenericTypeText(String(rt0).replace(/^System\./, "")) : null;
      if (g0?.base === "Dictionary") return arityErr(method);
      return null;
    }
    if (n >= 3) return arityErr(method);
    // n === 2：インスタンス Contains を持つレシーバ（List 等）では
    // 2引数形自体が存在せず CS1501（配列は CS1929）。LINQ 連鎖の
    // 結果がレシーバなら Enumerable.Contains の比較子位置として
    // 照合する。レシーバ種別が判明しない形は通す。
    const rt = receiverNode ? exprStaticType(H, receiverNode, s) : null;
    const rts = rt ? String(rt).replace(/^System\./, "") : null;
    if (rts === "string") return null;
    if (receiverNode?.k === "call") {
      // バッチ71（UC-CFAM-CS-R28-02(b) の確定）：LINQ 連鎖結果が
      // レシーバの Contains で比較子位置が不適合な形は、実 csc が
      // ラムダ・スカラーとも CS1929（C01 系を実測で確定）。レシー
      // バの静的型が具体コレクション（List 等）と判明している形は
      // 従来の帰属（CS1501 等）が正本のため対象に含めない。
      if (!rts || rts.startsWith("IEnumerable") || rts.startsWith("IOrderedEnumerable")) {
        const cb = cmpBad(A(1));
        return cb
          ? err("CS1929", `'Contains' はこのレシーバには適用できません（CS1929：比較子引数が変換できません）`)
          : null;
      }
      // 修正バッチ75（XSEM-R32-01 の対照セル）：呼び出し連鎖の結果
      // でも、静的型が具体コレクション（AsReadOnly() の
      // ReadOnlyCollection、GetRange() の List 等）と判明している
      // 形はインスタンス Contains の 2 引数形が存在せず、実 csc は
      // CS1501（主経路／対照経路で実測。従来は比較子位置の照合に
      // 落ちて CS1503 に誤帰属していた）。
      {
        const gC = parseGenericTypeText(rts);
        if (gC && ["List", "HashSet", "Queue", "Stack", "Dictionary", "ReadOnlyCollection"].includes(gC.base))
          return arityErr(method);
      }
      return cmpBad(A(1));
    }
    if (rts && rts.endsWith("[]"))
      return err("CS1929", `'Contains' はこのレシーバには適用できません（CS1929）`);
    if (rts) return arityErr(method);
    return null;
  }

  if (method === "Distinct") {
    if (n > 1) return arityErr(method);
    if (n === 1) return cmpBad(A(0));
    return null;
  }
  if (["Union", "Intersect", "Except", "SequenceEqual"].includes(method)) {
    if (n < 1 || n > 2) return arityErr(method);
    // 修正バッチ72（CFAM-CS-R29-04）：第1引数（第2シーケンス位置）
    // の種別も照合する。スカラーは CS1503、ラムダは CS1660（とも
    // に実測。静的形も同コード）。null とシーケンス型は通し、
    // 要素型の不一致は advancedSecondSeqIncompat が正本。
    const sb = seqBad(A(0), "CS1660", "CS1503", false);
    if (sb) return sb;
    if (n === 2) return cmpBad(A(1));
    return null;
  }

  if (["First", "Last", "Single"].includes(method)) {
    if (n > 1) return arityErr(method);
    if (n === 1) {
      // バッチ71（UC-CFAM-CS-R28-02 の確定）：述語ラムダの引数個数
      // 不一致は実 csc が CS1593（First の0／2引数ラムダと静的形で
      // 実測）。従来の CS1503 帰属を是正する。非ラムダは CS1503。
      const r = predLamBad(A(0), "CS1593");
      if (r) return r;
      return selBad(A(0), "CS1503");
    }
    return null;
  }

  if (["FirstOrDefault", "LastOrDefault", "SingleOrDefault"].includes(method)) {
    if (n > 2) return arityErr(method);
    // バッチ71（UC-CFAM-CS-R28-02(a) の確定）：述語ラムダの引数
    // 個数不一致は3メソッドとも実 csc CS1660（実測で確定。従来の
    // SingleOrDefault の CS0411 帰属を是正）。defaultValue の型
    // 不一致は、1引数形（defaultValue のみ）＝CS1503、2引数形
    // （述語＋defaultValue）＝CS1929 が実測の規則。
    const lamCode = "CS1660";
    const elem = receiverNode || isStatic ? aggregateElemOf(H, isStatic ? args[0] : receiverNode, s) : null;
    const dvBad = (node, code) => {
      if (!node || node.k === "lambda" || !elem) return null;
      const t = typeOfArg(node);
      if (!t || t === "null" || isFuncType(t)) return null;
      if (csImplicitConvertible(t, elem)) return null;
      return err(code, `引数を要素型 '${elem}' へ変換できません（${code}：defaultValue の型が一致しません）`);
    };
    if (n === 1) {
      const r = predLamBad(A(0), lamCode);
      if (r) return r;
      if (A(0)?.k !== "lambda") {
        // 修正バッチ72（CFAM-CS-R29-10）：1引数形の null は、要素型
        // が非 nullable 値型なら述語形として実 csc も受理するが、
        // 参照型／nullable 要素では述語形と defaultValue 形の双方
        // へ変換できて曖昧になり実 csc は CS0121（List<string>／
        // List<int?> で実測）。
        if (typeOfArg(A(0)) === "null") {
          if (elem && !elemNonNullableValue(elem))
            return err("CS0121", `呼び出しが曖昧です（CS0121：述語と defaultValue のどちらのオーバーロードか決められません）`);
          return null;
        }
        return dvBad(A(0), "CS1503");
      }
      return null;
    }
    if (n === 2) {
      const r = predLamBad(A(0), lamCode);
      if (r) return r;
      const sb = selBad(A(0), "CS1503");
      if (sb) return sb;
      // 修正バッチ72（CFAM-CS-R29-10）：2引数形の defaultValue
      // 位置の null は、要素型が非 nullable 値型なら変換できず
      // 実 csc は CS1503（実測）。参照型／nullable 要素では受理。
      if (typeOfArg(A(1)) === "null") {
        if (elem && elemNonNullableValue(elem))
          return err("CS1503", `引数を要素型 '${elem}' へ変換できません（CS1503：defaultValue の型が一致しません）`);
        return null;
      }
      return dvBad(A(1), "CS1929");
    }
    return null;
  }

  if (method === "ElementAt") {
    if (n !== 1) return arityErr(method);
    // バッチ71（R28-04）：インデックスの型も照合する（CS1503）。
    return scalarIntBad(A(0));
  }
  if (method === "ElementAtOrDefault") {
    // 個数は advancedElementAtOrDefaultArityIncompat が正本。
    // ここではインデックスの型だけを照合する（実 csc CS1503）。
    if (n === 1) return scalarIntBad(A(0));
    return null;
  }

  // === 修正バッチ71（CFAM-CS-R28-01／03／04）：統一照合の表外
  // メソッドへ、個数実在・ラムダ引数個数・非ラムダ引数の型の
  // 3軸を届かせる。期待挙動は全て実 csc 8.0.428 の格子実測
  // （メソッド×引数個数×ラムダ／非ラムダ×型、251件）に基づく。
  // Join／Concat は String.Join／String.Concat と同名のため、
  // レシーバが宣言済み変数でない裸の型名（String 等）の形は
  // 静的メソッド呼び出しとして対象外にする。
  const receiverIsTypeName =
    !isStatic &&
    receiverNode?.k === "var" &&
    !(s?.types && Object.hasOwn(s.types, receiverNode.name));
  if (["Where", "SkipWhile", "TakeWhile"].includes(method)) {
    if (n !== 1) return arityErr(method);
    // 修正バッチ73（CFAM-CS 追加検出）：述語位置の null は、インデッ
    // クスなし形（Func<T,bool>）とインデックス付き形
    // （Func<T,int,bool>）の双方へ変換できて曖昧になり、実 csc は
    // CS0121（主経路／対照経路の2経路で実測。静的形・要素型を問わ
    // ず同コード）。selBad は null を通すため明示的に閉じる。
    // Any／All／Count 等の述語位置はインデックス付き形が無く実
    // csc も受理するため対象外（実測で切り分け済み）。
    if (typeOfArg(A(0)) === "null")
      return err("CS0121", `呼び出しが曖昧です（CS0121：述語の引数が null で、インデックスなし／インデックス付きのどちらのオーバーロードか決められません）`);
    const r = selBad(A(0), "CS1503");
    if (r) return r;
    // インデックス付きオーバーロードがあるため2引数ラムダは実在。
    return lamBad(A(0), [1, 2], "CS1593");
  }
  if (method === "Select") {
    if (n !== 1) return arityErr(method);
    // 修正バッチ73（CFAM-CS 追加検出）：セレクタ位置の null は
    // TResult を推論できず実 csc CS0411（2経路実測。静的形も同じ）。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：セレクタの引数が null です）`);
    const r = selBad(A(0), "CS0411");
    if (r) return r;
    return lamBad(A(0), [1, 2], "CS0411");
  }
  if (method === "SelectMany") {
    if (n < 1 || n > 2) return arityErr(method);
    // 修正バッチ73（CFAM-CS 追加検出）：コレクションセレクタ位置
    // （第1引数）と結果セレクタ位置（2引数形の第2引数）の null は
    // いずれも型推論不能で実 csc CS0411（2経路実測）。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：コレクションセレクタの引数が null です）`);
    let r = selBad(A(0), "CS0411");
    if (r) return r;
    r = lamBad(A(0), [1, 2], "CS0411");
    if (r) return r;
    if (n === 2) {
      if (typeOfArg(A(1)) === "null")
        return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が null です）`);
      r = selBad(A(1), "CS0411");
      if (r) return r;
      return lamBad(A(1), [2], "CS0411");
    }
    return null;
  }
  if (method === "Any") {
    if (n > 1) return arityErr(method);
    if (n === 1) {
      const r = selBad(A(0), "CS1503");
      if (r) return r;
      return lamBad(A(0), [1], "CS1593");
    }
    return null;
  }
  if (method === "All") {
    if (n !== 1) return arityErr(method);
    const r = selBad(A(0), "CS1503");
    if (r) return r;
    return lamBad(A(0), [1], "CS1593");
  }
  if (method === "Count" || method === "LongCount") {
    if (n > 1) return arityErr(method);
    if (n === 1) {
      // 非ラムダ述語：インスタンス形は CS1929、静的形は CS1503
      // （実測）。ラムダの引数個数不一致は CS1593 だが、Count の
      // インスタンス形の0引数ラムダだけ CS1929（実測で確定）。
      const r = selBad(A(0), isStatic ? "CS1503" : "CS1929");
      if (r) return r;
      if (A(0)?.k === "lambda" && (A(0).params || []).length === 0 && method === "Count" && !isStatic)
        return err("CS1929", `'Count' はこのレシーバには適用できません（CS1929）`);
      return lamBad(A(0), [1], "CS1593");
    }
    return null;
  }
  if (method === "Sum" || method === "Average") {
    if (n > 1) return arityErr(method);
    if (n === 1) {
      const r = selBad(A(0), "CS1503");
      if (r) return r;
      return lamBad(A(0), [1], "CS1593");
    }
    return null;
  }
  if (method === "Aggregate") {
    if (n === 0) return arityErr(method);
    // 4引数以上は実 csc が CS1061（実測）。
    if (n > 3) return err("CS1061", `'Aggregate' の定義がありません（CS1061：引数 ${args.length} 個のオーバーロードは存在しません）`);
    if (n === 1) {
      const r = selBad(A(0), "CS1503");
      if (r) return r;
      return lamBad(A(0), [2], "CS1593");
    }
    // 修正バッチ73（CFAM-CS-R30-05）：シード位置の null は、要素型が
    // 値型でも参照型（string）でも TAccumulate を推論できず実 csc
    // CS0411（主経路／対照経路の2経路で実測）。func 位置の null は
    // 関数型がシードと要素型から決まるため実 csc も受理する
    // （AG11 対照）ので、シード位置だけをここで閉じる。
    if (typeOfArg(A(0)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：シードの引数が null です）`);
    {
      const r = selBad(A(1), "CS1503");
      if (r) return r;
      const l = lamBad(A(1), [2], "CS1593");
      if (l) return l;
    }
    if (n === 3) {
      // 修正バッチ73（CFAM-CS-R30-05）：3引数形の結果セレクタ位置の
      // null は TResult を推論できず実 csc CS0411（2経路実測）。
      // selBad は null を通すため明示的に閉じる。
      if (typeOfArg(A(2)) === "null")
        return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が null です）`);
      const r = selBad(A(2), "CS0411");
      if (r) return r;
      return lamBad(A(2), [1], "CS0411");
    }
    return null;
  }
  if (method === "DefaultIfEmpty") {
    if (n > 1) return arityErr(method);
    if (n === 1) {
      const a0 = A(0);
      if (a0?.k === "lambda")
        return err("CS1660", `ラムダ式を要素型へ変換できません（CS1660）`);
      // defaultValue の型：要素型へ変換できなければ CS1929（実測）。
      const elem = receiverNode || isStatic ? aggregateElemOf(H, isStatic ? args[0] : receiverNode, s) : null;
      if (elem && a0) {
        const t = typeOfArg(a0);
        // 修正バッチ72（CFAM-CS-R29-10）：defaultValue 位置の null
        // は、要素型が非 nullable 値型なら変換できず実 csc は
        // CS1503（実測）。参照型／nullable 要素では受理される。
        if (t === "null") {
          if (elemNonNullableValue(elem))
            return err("CS1503", `引数を要素型 '${elem}' へ変換できません（CS1503：defaultValue の型が一致しません）`);
        } else if (t && !csImplicitConvertible(t, elem))
          return err("CS1929", `'DefaultIfEmpty' はこのレシーバには適用できません（CS1929：defaultValue の型が一致しません）`);
      }
    }
    return null;
  }
  if (method === "Take" || method === "Skip") {
    if (n !== 1) return arityErr(method);
    return scalarIntBad(A(0));
  }
  if (method === "Concat" && !receiverIsTypeName) {
    if (n !== 1) return arityErr(method);
    // 修正バッチ72（CFAM-CS-R29-04）：Concat の第2シーケンス位置
    // も集合系と同じく種別照合する（スカラー CS1503／ラムダ
    // CS1660、実測。静的形も同コード）。
    return seqBad(A(0), "CS1660", "CS1503", false);
  }
  if ((method === "Join" || method === "GroupJoin") && !receiverIsTypeName) {
    // 実在は（ソース除く）4引数形のみ。不足は CS1501、超過は
    // 実 csc が CS1503（実測）。
    if (n < 4) return arityErr(method);
    if (n > 4) return err("CS1503", `引数が多すぎます（CS1503：'${method}' に引数 ${args.length} 個のオーバーロードはありません）`);
    // 修正バッチ72（CFAM-CS-R29-06）：内側シーケンス位置のラムダは
    // 関数型だがシーケンスではなく、実 csc は CS0411（実測。静的
    // 形でも同じ）。従来は数値型しか見ておらず素通ししていた。
    // 修正バッチ73（CFAM-CS-R30-03）：内側シーケンス位置の種別照合を
    // seqBad の一般形へ広げる。null リテラルは型推論不能で実 csc
    // CS0411（主経路 csc.dll／対照経路 dotnet build の2経路で実測）。
    // 従来はラムダと数値型しか見ておらず null が素通ししていた。
    // string は IEnumerable<char> として正当なため seqBad が通す。
    {
      const zb = seqBad(A(0), "CS0411", "CS0411", true);
      if (zb) return zb;
    }
    let r = selBad(A(1), "CS1503");
    if (r) return r;
    r = lamBad(A(1), [1], "CS1593");
    if (r) return r;
    r = selBad(A(2), "CS1503");
    if (r) return r;
    r = lamBad(A(2), [1], "CS1593");
    if (r) return r;
    // 修正バッチ73（CFAM-CS 追加検出）：結果セレクタ位置（第4引数）
    // の null は TResult を推論できず実 csc CS0411（主経路／対照
    // 経路の2経路で実測。Join／GroupJoin・静的形とも同コード）。
    // 外側／内側キーセレクタ位置の null は他方から TKey を推論
    // できるため実 csc も受理し対象外（実測で切り分け済み）。
    if (typeOfArg(A(3)) === "null")
      return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が null です）`);
    r = selBad(A(3), "CS0411");
    if (r) return r;
    return lamBad(A(3), [2], "CS0411");
  }
  // === 修正バッチ72（CFAM-CS-R29-07）：List<T> の述語・アクション・
  // 比較メソッド群（Exists／Find／FindAll／FindIndex／RemoveAll／
  // TrueForAll／ForEach／Sort）の引数照合。述語照合の対象表は
  // Enumerable 系に限られ、この群は統一照合・述語照合のどちらの
  // 表にも載っておらず全面的に無検査だった。期待挙動は実 csc
  // 8.0.428 実測：述語／アクション位置のラムダ引数個数違い＝
  // CS1593、非ラムダの判明した非関数型＝CS1503、Sort の比較
  // ラムダの引数個数違い＝CS1660、Sort の非ラムダ＝CS1503。
  // Array.Exists 等の静的形（レシーバが型名）は対象外にする。
  if (!isStatic && !receiverIsTypeName &&
      (receiverNode?.k === "var" || receiverNode?.k === "call")) {
    // 修正バッチ74（UC-CFAM-CS-R31-02 の欠陥化・是正）：List<T>
    // インスタンスメソッドの引数個数の誤りが、メソッド自体の
    // 未対応と読める汎用停止（この関数は説明に対応していません）
    // に落ちていた（Reverse(5) が典型。Reverse 自体は対応済みで
    // 実 csc は CS7036）。実在形の正本は UNKNOWN_COLL_METHODS.List
    // （Clear／TrimExcess は VOID_INSTANCE_COUNTS.List）から引き、
    // 個数不一致は実 csc 8.0.428 実測の帰属で止める：個数超過は
    // CS1501、必須引数不足は原則 CS7036（例外として、複数
    // オーバーロードを持つ CopyTo／BinarySearch／IndexOf／
    // LastIndexOf／FindIndex／FindLastIndex の 0 引数形は実測で
    // CS1501）。Contains は fix62 のピン（0 引数形を対象外とする
    // 表面）があるため本表に含めない。
    // 修正バッチ75（CFAM-CS-R32-01／02）：同機構を List 以外の
    // コレクション（HashSet／Dictionary／Queue／Stack／
    // ReadOnlyCollection）へ一般化する。バッチ74の是正が List／
    // LINQ に限られ、HashSet（Add／UnionWith／Remove）・
    // Dictionary／Queue／Stack（Add／ContainsKey／Enqueue／Push／
    // Remove／Clear）の個数不一致が汎用停止に残っていた。実在形は
    // 各型の UNKNOWN_COLL_METHODS（Clear／TrimExcess／Dictionary の
    // CopyTo は VOID_INSTANCE_COUNTS）から機械的に引き、帰属は
    // 実 csc 8.0.428 の主経路（csc.dll＋参照パック）＋対照経路
    // （dotnet build）の2経路実測：個数超過は CS1501、必須引数
    // 不足は原則 CS7036。例外（不足側でも CS1501）は実測で確定
    // した HashSet.CopyTo／Dictionary.Remove／Dictionary.Contains／
    // Dictionary.GetValueOrDefault／Dictionary.CopyTo の 0 引数形
    // （List の既存例外と同扱い）。Contains は List と同じく
    // fix62 ピンの表面のため Dictionary を除き本表に含めない
    // （Dictionary.Contains は Contains 照合ブロックが 2 引数
    // 以上を先行処理し、0 引数形だけが本表に届く。実測 CS1501）。
    {
      const COLL_ARITY_COUNTS = {
        List: { ...UNKNOWN_COLL_METHODS.List, Clear: [0], TrimExcess: [0] },
        HashSet: { ...UNKNOWN_COLL_METHODS.HashSet, Clear: [0], TrimExcess: [0] },
        Dictionary: { ...UNKNOWN_COLL_METHODS.Dictionary, Clear: [0], CopyTo: [1], TrimExcess: [0, 1] },
        Queue: { ...UNKNOWN_COLL_METHODS.Queue, Clear: [0], TrimExcess: [0] },
        Stack: { ...UNKNOWN_COLL_METHODS.Stack, Clear: [0], TrimExcess: [0] },
        ReadOnlyCollection: { ...UNKNOWN_COLL_METHODS.ReadOnlyCollection },
      };
      const rtA = receiverNode ? exprStaticType(H, receiverNode, s) : null;
      const gA = rtA ? parseGenericTypeText(String(rtA).replace(/^System\./, "")) : null;
      const arityCounts = gA?.base ? COLL_ARITY_COUNTS[gA.base]?.[method] : undefined;
      // 修正バッチ76（UC-CFAM-CS-F1-05 の欠陥化・是正）：Dictionary.
      // CopyTo の 1 引数 null 形は、アプリ側宣言モデル（CopyTo [1]）
      // では個数照合を通過して汎用停止に落ちていたが、実 csc
      // 8.0.428 の2経路実測では CS1061（Dictionary に public な
      // CopyTo は無く、null は明示インターフェース実装の相手にも
      // ならない）。到達可能なこの形だけを局所的に CS1061 へ揃え、
      // 宣言モデル自体（[1]）と他の個数形の帰属（0／2／3 引数 null
      // 形＝CS1501 で実測一致）は保持する。
      if (gA?.base === "Dictionary" && method === "CopyTo" && n === 1 && A(0)?.k === "literal" && A(0).value === null)
        return err("CS1061", `'Dictionary' に 'CopyTo' の定義がありません（CS1061）`);
      if (arityCounts && !arityCounts.includes(n)) {
        const CS1501_LOW = {
          List: { CopyTo: [0], BinarySearch: [0], IndexOf: [0], LastIndexOf: [0], FindIndex: [0], FindLastIndex: [0] },
          HashSet: { CopyTo: [0] },
          Dictionary: { Remove: [0], Contains: [0], GetValueOrDefault: [0], CopyTo: [0] },
        };
        if (n > Math.max(...arityCounts) || (CS1501_LOW[gA.base]?.[method] || []).includes(n))
          return arityErr(method);
        return err("CS7036", `'${method}' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${n} 個では呼び出せません）`);
      }
      // Dictionary.Add の 1 引数形は KeyValuePair 引数の場合だけ
      // 実在し、通常キーを 1 個だけ渡す形は実 csc CS7036（主経路
      // ／対照経路の2経路で実測。個数表の [1, 2] だけでは切り
      // 分けられないため、引数の静的型が判明し KeyValuePair で
      // ない場合に限ってここで止める。dictInstance の未確定側
      // 分岐にある同旨の形照合と対になる）。
      if (gA?.base === "Dictionary" && method === "Add" && n === 1) {
        const tAdd = typeOfArg(A(0));
        if (tAdd && !String(tAdd).includes("KeyValuePair"))
          return err("CS7036", `'Add' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 1 個では呼び出せません）`);
      }
    }
    if (["Exists", "Find", "FindAll", "FindLast", "RemoveAll", "TrueForAll", "ForEach"].includes(method)) {
      if (n === 1) {
        if (method === "ForEach" && A(0)?.k === "lambda" && (A(0).params || []).length !== 1)
          return err("CS1593", `List<T>.ForEach のアクションは引数が1個のラムダ式が必要です（CS1593）`);
        const r = selBad(A(0), "CS1503");
        if (r) return r;
        return lamBad(A(0), [1], "CS1593");
      }
      return null;
    }
    if (method === "FindIndex" || method === "FindLastIndex") {
      // （述語）／（開始位置, 述語）／（開始位置, 個数, 述語）の
      // 3形とも述語は末尾引数。
      // 修正バッチ73（CFAM-CS-R30-02）：述語より前の位置は int
      // （開始位置／個数）であり、null／文字列は実 csc CS1503、
      // ラムダは CS1660（scalarIntBad の規則どおり）。従来は末尾
      // 述語しか照合せず、FindIndex(null, pred) 等が素通しした。
      // 2引数形の第2引数は述語であり null は正当（実測で受理）。
      if (n >= 1 && n <= 3) {
        for (let i = 0; i < n - 1; i++) {
          const ib = scalarIntBad(A(i));
          if (ib) return ib;
        }
        const pred = A(n - 1);
        const r = selBad(pred, "CS1503");
        if (r) return r;
        return lamBad(pred, [1], "CS1593");
      }
      return null;
    }
    // 修正バッチ73（CFAM-CS-R30-01）：ConvertAll は Converter<T,TOut>
    // を取り、TOut は引数からのみ推論されるため、非ラムダ／null／
    // 引数個数違いラムダは全て実 csc CS0411（実測。null も含む：
    // 他の述語位置の null 受理とは異なる）。従来は表に無く無検査。
    if (method === "ConvertAll") {
      if (n === 1) {
        const a0 = A(0);
        if (a0?.k === "lambda") return lamBad(a0, [1], "CS0411");
        if (typeOfArg(a0) === "null")
          return err("CS0411", `型引数を推論できません（CS0411：変換子の引数が null です）`);
        return selBad(a0, "CS0411");
      }
      return null;
    }
    if (method === "Sort") {
      if (n === 1) {
        const a0 = A(0);
        if (a0?.k === "lambda") {
          if ((a0.params || []).length !== 2)
            return err("CS1660", `ラムダ式を型 'Comparison' へ変換できません（CS1660）`);
          return null;
        }
        const t = typeOfArg(a0);
        // 修正バッチ73（CFAM-CS-R30-01）：Sort(null) は Comparison
        // 形と IComparer 形の双方へ変換できて曖昧になり、実 csc
        // は CS0121（実測）。従来は null を無条件で通していた。
        if (t === "null")
          return err("CS0121", `呼び出しが曖昧です（CS0121：Comparison と IComparer のどちらのオーバーロードか決められません）`);
        if (t && !isComparerType(t) && !isFuncType(t) && !String(t).includes("Comparison"))
          return err("CS1503", `引数を IComparer／Comparison へ変換できません（CS1503）`);
      }
      if (n === 3) {
        // （開始位置, 個数, 比較子）：int 位置の null／文字列は
        // CS1503、比較子位置の null は正当（いずれも実測）。
        const ib = scalarIntBad(A(0)) || scalarIntBad(A(1));
        if (ib) return ib;
        return cmpBad(A(2));
      }
      return null;
    }
    // 修正バッチ73（CFAM-CS-R30-02）：コレクション引数位置
    // （AddRange／InsertRange の系列引数）の種別照合。スカラーは
    // CS1503、ラムダは CS1660、null は正当（いずれも実測）。系列
    // 型でも要素型がレシーバ要素型へ変換できなければ CS1503
    // （AddRange("x") は IEnumerable<char> だが要素不一致）。
    const collBad = (node) => {
      if (!node) return null;
      if (node.k === "lambda")
        return err("CS1660", `ラムダ式をシーケンス型へ変換できません（CS1660）`);
      const t = node.k === "literal" && node.quote === "'" ? "char" : typeOfArg(node);
      if (!t || t === "null") return null;
      if (!isSeqTypeText(t))
        return err("CS1503", `引数をシーケンス型へ変換できません（CS1503）`);
      const recvElem = aggregateElemOf(H, receiverNode, s);
      const argElem = t === "string" ? "char" : elemTypeOfTypeText(String(t).replace(/^System\./, ""));
      // 系列要素の変換は IEnumerable<T> の共変（参照型のみ）で
      // 決まり、char→int のような数値の暗黙変換は効かない
      // （AddRange("x") は List<int> でも実 csc CS1503、実測）。
      // 統合調整（バッチ73）：文字列系列（要素 char の出所が
      // string そのもの）の場合は上記の厳密一致（と object への
      // 共変）だけを正当とする。一方、配列・コレクション系列の
      // 要素は、バッチ66の確立ピン（B66-CS 欠陥5(iv)：List<long>
      // への int[] の AddRange は要素ごとの暗黙変換で受理）が
      // アプリのモデルとして固定されているため、暗黙変換が
      // 成り立つ要素型も正当とする。
      if (recvElem && argElem) {
        const re = csNormTypeName(recvElem);
        const ae = csNormTypeName(argElem);
        // 修正バッチ74（UC-CFAM-CS-R31-01 の表面検証で検出した
        // 認可範囲超過分）：string 系列（要素 char）から
        // List<object> への受理は、char が値型のため参照型の
        // 共変ではなく実 csc は CS1503 であり、文字列系列は
        // 厳密一致のみとする統合調整の範囲を超えていた。
        // object への許容は、要素が参照型（真の共変）の場合と、
        // 配列・コレクション系列（暗黙変換の一般形が認可済み）
        // の場合だけに限る。
        const aeIsRef = !CS_VALUE_TYPE_NAMES.has(ae) && !String(argElem).trim().endsWith("?");
        const elemOk =
          ae === re ||
          (re === "object" && (aeIsRef || t !== "string")) ||
          (t !== "string" && csImplicitConvertible(argElem, recvElem));
        if (!elemOk)
          return err("CS1503", `引数をシーケンス型へ変換できません（CS1503：要素型が一致しません）`);
      }
      return null;
    };
    if (method === "AddRange") {
      if (n === 1) return collBad(A(0));
      return null;
    }
    if (method === "InsertRange") {
      if (n === 2) {
        const ib = scalarIntBad(A(0));
        if (ib) return ib;
        return collBad(A(1));
      }
      return null;
    }
    // 修正バッチ74（UC-CFAM-CS-R31-01 の表面検証で検出した
    // 認可範囲超過分）：HashSet<T> の集合演算メソッド群
    // （UnionWith／IntersectWith／ExceptWith／
    // SymmetricExceptWith／IsSubsetOf／IsProperSubsetOf／
    // IsSupersetOf／IsProperSupersetOf／Overlaps／SetEquals）は
    // 引数が IEnumerable<T> そのものであり、要素の暗黙変換に
    // よる受理は認可済みのモデル差（AddRange／InsertRange の
    // collBad 一般形）の範囲外である。従来は要素型を無検査で
    // 受理し、実 csc CS1503 の形（int[]→HashSet<long>、
    // long[]→HashSet<int> の双方向を含む）を全て通していた。
    // 実 csc に合わせ、要素型の一致と参照型要素の共変
    // （string[]→HashSet<object> 等）だけを正当とする。
    // 型が解決できない引数と null は従来どおり通す。
    if (["UnionWith", "IntersectWith", "ExceptWith", "SymmetricExceptWith", "IsSubsetOf", "IsProperSubsetOf", "IsSupersetOf", "IsProperSupersetOf", "Overlaps", "SetEquals"].includes(method)) {
      if (n === 1) {
        const rtH = receiverNode ? exprStaticType(H, receiverNode, s) : null;
        const gH = rtH ? parseGenericTypeText(String(rtH).replace(/^System\./, "")) : null;
        if (gH?.base === "HashSet") {
          const a0 = A(0);
          if (a0?.k === "lambda")
            return err("CS1660", `ラムダ式をシーケンス型へ変換できません（CS1660）`);
          const tH = a0?.k === "literal" && a0.quote === "'" ? "char" : typeOfArg(a0);
          if (tH && tH !== "null") {
            if (!isSeqTypeText(tH))
              return err("CS1503", `引数をシーケンス型へ変換できません（CS1503）`);
            const recvElemH = gH.args[0];
            const argElemH = tH === "string" ? "char" : elemTypeOfTypeText(String(tH).replace(/^System\./, ""));
            if (recvElemH && argElemH) {
              const reH = csNormTypeName(recvElemH);
              const aeH = csNormTypeName(argElemH);
              const aeIsRefH = !CS_VALUE_TYPE_NAMES.has(aeH) && !String(argElemH).trim().endsWith("?");
              const elemOkH = aeH === reH || (aeIsRefH && csImplicitConvertible(argElemH, recvElemH));
              if (!elemOkH)
                return err("CS1503", `引数をシーケンス型へ変換できません（CS1503：要素型が一致しません）`);
            }
          }
        }
      }
    }
    // 修正バッチ73（CFAM-CS-R30-02 の一般形）：残りの int 位置群。
    // GetRange／RemoveRange／Reverse（2引数形）／BinarySearch
    // （4引数形）／IndexOf／LastIndexOf（開始位置・個数）／CopyTo
    // の int 位置は全て scalarIntBad の規則（null／文字列＝
    // CS1503、ラムダ＝CS1660）で実 csc と一致する（格子実測）。
    // 従来は advancedIndexArgIncompat が第1引数だけを見ており、
    // GetRange は対象外、他は第2引数以降が無検査だった。
    if (method === "GetRange" || method === "RemoveRange") {
      if (n === 2) return scalarIntBad(A(0)) || scalarIntBad(A(1));
      return null;
    }
    if (method === "Reverse") {
      if (n === 2) return scalarIntBad(A(0)) || scalarIntBad(A(1));
      return null;
    }
    if (method === "BinarySearch") {
      if (n === 4) return scalarIntBad(A(0)) || scalarIntBad(A(1)) || cmpBad(A(3));
      if (n === 2) return cmpBad(A(1));
      return null;
    }
    if (method === "IndexOf" || method === "LastIndexOf") {
      if (n === 2) return scalarIntBad(A(1));
      if (n === 3) return scalarIntBad(A(1)) || scalarIntBad(A(2));
      return null;
    }
    if (method === "CopyTo") {
      if (n === 2) return scalarIntBad(A(1));
      if (n === 4) return scalarIntBad(A(0)) || scalarIntBad(A(2)) || scalarIntBad(A(3));
      return null;
    }
  }
  if (method === "Zip") {
    if (n < 1 || n > 2) return arityErr(method);
    // 修正バッチ72（CFAM-CS-R29-01）：第1引数（第2シーケンス位置）
    // の種別を照合する。ラムダ／スカラー／null は全て実 csc
    // CS0411（静的形も同コード、実測）。string は IEnumerable<char>
    // として正当なシーケンスであるため通す。
    const zb = seqBad(A(0), "CS0411", "CS0411", true);
    if (zb) return zb;
    if (n === 2) {
      // 第2引数は結果セレクタ（2引数ラムダ）か、第3シーケンス
      // （3シーケンス形 Zip<TFirst,TSecond,TThird>、実測で受理を
      // 確認）。ラムダの引数個数不一致は CS0411（実測）。null と
      // 判明した非ラムダ・非シーケンス型は CS0411（実測）。
      const a1 = A(1);
      if (a1?.k === "lambda") return lamBad(a1, [2], "CS0411");
      if (a1) {
        const t1 = a1.k === "literal" && a1.quote === "'" ? "char" : typeOfArg(a1);
        if (t1 === "null")
          return err("CS0411", `型引数を推論できません（CS0411：結果セレクタ／第3シーケンスの引数が null です）`);
        if (t1 && !isFuncType(t1) && !isSeqTypeText(t1))
          return err("CS0411", `型引数を推論できません（CS0411：結果セレクタの引数が関数型ではありません）`);
      }
    }
    return null;
  }
  // 修正バッチ72（CFAM-CS-R29-02）：Append／Prepend の要素引数の
  // 型照合。要素型へ暗黙変換できない判明した型は、インスタンス形
  // CS1929／静的形 CS0411、null（値型要素）は CS1503、ラムダは
  // CS1660（全て実 csc 8.0.428 実測）。汎用メソッドの型推論で
  // 固定されるため、定数式変換（int 定数→byte 等）は実 csc でも
  // 成立しない（List<byte>.Append(5) が CS1929 であることを実測）
  // ので、変換判定は csImplicitConvertible のみで行う。要素型が
  // 解決できないレシーバ（StringBuilder 等）は対象外。
  if ((method === "Append" || method === "Prepend") && !receiverIsTypeName) {
    const elem = aggregateElemOf(H, isStatic ? args[0] : receiverNode, s);
    if (!elem) return null;
    // 統合調整（バッチ72）：個数検査は要素型が解決できるレシーバに
    // 限る。StringBuilder 等の対象外レシーバでは、個数が合わない
    // 形でも従来の未確定側検証（説明に対応していません）に委ねる
    // （cfamcs-a の当初実装は個数検査が先行し、未確定 StringBuilder
    // の Append() の停止文言が CS1501 に化けていた。fix62 R19-03）。
    if (n !== 1) return arityErr(method);
    const a0 = A(0);
    if (a0?.k === "lambda")
      return err("CS1660", `ラムダ式を要素型 '${elem}' へ変換できません（CS1660）`);
    const t = a0?.k === "literal" && a0.quote === "'" ? "char" : typeOfArg(a0);
    if (!t) return null;
    if (t === "null") {
      if (csIsNullableTypeText(elem)) return null;
      if (csIsValueTypeName85(elem))
        return err("CS1503", `引数 'null' を要素型 '${elem}' へ変換できません（CS1503）`);
      return null;
    }
    if (csImplicitConvertible(t, elem)) return null;
    return isStatic
      ? err("CS0411", `型引数を推論できません（CS0411：要素引数の型が一致しません）`)
      : err("CS1929", `'${method}' はこのレシーバには適用できません（CS1929：要素引数の型が一致しません）`);
  }
  // 修正バッチ72（CFAM-CS-R29-05）：変換系3メソッドの引数照合。
  // ToList／ToArray に引数付き形は存在せず CS1501（静的形の余分な
  // 引数も同じ、実測）。ToHashSet は比較子形が実在するため、引数
  // の種別を比較子位置として照合する（5／文字列は CS1503、ラムダ
  // は CS1660、null と比較子型は受理、2引数以上は CS1501、全て
  // 実測）。
  if (method === "ToList" || method === "ToArray") {
    if (n !== 0) return arityErr(method);
    return null;
  }
  if (method === "ToHashSet") {
    if (n > 1) return arityErr(method);
    if (n === 1) return cmpBad(A(0));
    return null;
  }
  // 修正バッチ75（CFAM-CS-R32-04）：Enumerable 静的メソッド
  // Range／Repeat の引数個数不一致が汎用停止に落ちていた。
  // 実在形は [2] のみで、実 csc 8.0.428 は不足を CS7036、
  // 超過を CS1501 と帰属する（主経路／対照経路の2経路で実測）。
  if (isStatic && (method === "Range" || method === "Repeat")) {
    // Range／Repeat はソース引数を持たない静的メソッドのため、
    // 本関数の n（ソースを除いた個数）ではなく書かれた引数個数
    // （args.length）で照合する。
    if (args.length < 2)
      return err("CS7036", `'${method}' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${args.length} 個では呼び出せません）`);
    if (args.length > 2) return arityErr(method);
    return null;
  }
  return null;
}
// === 修正バッチ65（XPARSE-R22-03）：引数位置の要素型変換 ===
// コレクションの要素追加メソッド（Add／Insert／Enqueue／Push、
// Dictionary.Add のキー・値）の引数は、要素型への暗黙変換が
// 存在しなければ実 csc が CS1503 で拒否する。従来は無検査で、
// List<int>.Add("a") が受理され文字列が要素になっていた。
// 戻り値：変換できない引数があれば true。
const CS_IMPLICIT_WIDENING = {
  sbyte: ["short", "int", "long", "float", "double", "decimal"],
  byte: ["short", "ushort", "int", "uint", "long", "ulong", "float", "double", "decimal"],
  short: ["int", "long", "float", "double", "decimal"],
  ushort: ["int", "uint", "long", "ulong", "float", "double", "decimal"],
  int: ["long", "float", "double", "decimal"],
  uint: ["long", "ulong", "float", "double", "decimal"],
  long: ["float", "double", "decimal"],
  ulong: ["float", "double", "decimal"],
  char: ["ushort", "int", "uint", "long", "ulong", "float", "double", "decimal"],
  float: ["double"],
};
// 修正バッチ78（XF3-XSEM-01／02）：格納位置の型不一致の帰属
// コード出し分け。実 Roslyn csc 8.0.428 実測の規則：変換先との
// 間に明示変換が存在する組合せ（数値型・char 同士）では CS0266
// （明示変換はあるが暗黙変換は無い）、変換自体が存在しない
// 組合せ（string／bool が絡む形等）では CS0029 になる。
function csExplicitConvCode(from, to) {
  // 修正バッチ88（F13-XSEM-02）：Nullable 値型からの変換は基底型の
  // 明示変換が存在する（int?→int は CS0266。実 Roslyn csc 実測）。
  // 従来は "int?" が数値別名に一致せず CS0029 へ落ちていた。
  const fromText = String(from ?? "");
  const f = csNormTypeName(fromText.endsWith("?") ? fromText.slice(0, -1) : fromText);
  const t = csNormTypeName(to);
  const numericOrChar = (x) => !!x && (CS_NUMERIC_ALIASES.has(x) || x === "char");
  return numericOrChar(f) && numericOrChar(t) ? "CS0266" : "CS0029";
}
// 修正バッチ78 G06FIX（XF3-XSEM-01 の帰属コード是正）：定数式
// 変換が成立しない場合の帰属コード。実 Roslyn csc 8.0.428 で
// List／Dictionary／配列／ローカル変数の各代入面を格子実測し、
// 全面で一致を確認した規則：
// - int 定数式（接尾辞なしリテラル・単項符号・二項定数式）が
//   定数式変換の対象型（sbyte／byte／short／ushort／uint／
//   ulong）の範囲外 → CS0031（「定数値を変換できない」）。
//   従来はこの面が一律 CS0029 になっており、G-06 検証で
//   List<byte> への 300 が実 csc の CS0031 と不一致だった。
// - long／uint／char 等の定数式は、範囲内・範囲外を問わず
//   明示変換のみが存在するため CS0266。
// - 定数式でなければ csExplicitConvCode（型同士の規則）へ委ねる。
// 複合代入側の既存実装（compoundStoredValue）と同じ規則である。
function csConstFailCode(node, fromType, toType) {
  // 三項演算子：条件が定数 bool の場合は選択された分岐の定数
  // として畳まれる（実 csc 実測：`true ? 300 : 1` の byte への
  // 代入は CS0031、条件が非定数の場合は型 int からの CS0266）。
  if (node?.k === "ternary" && node.test?.k === "literal" && typeof node.test.value === "boolean")
    return csConstFailCode(node.test.value ? node.then : node.els, fromType, toType);
  const typed = csConstIntTyped(node);
  if (!typed) return csExplicitConvCode(fromType, toType);
  const t = csNormTypeName(toType);
  if (typed.t === "int" && t && CS_CONST_EXPR_TARGETS[t]) {
    const range = CS_CONST_EXPR_TARGETS[t];
    if (typed.v < range[0] || typed.v > range[1]) return "CS0031";
  }
  return csExplicitConvCode(typed.t, toType);
}
// 修正バッチ79（XSEM・統括裁定「従来 cast 格納経路の共通根」）：
// 格納位置（List／Dictionary／配列要素のセッターとローカル変数面）
// 共通の帰属コード出し分け。実 Roslyn csc 8.0.428 実測の規則：
// - double リテラル（接尾辞なし浮動小数リテラル）→ float／decimal
//   は、リテラル専用コード CS0664。double 変数形は CS0266 系。
// - int 定数式の範囲外は CS0031（csConstFailCode）、それ以外は
//   明示変換の有無で CS0266／CS0029（csExplicitConvCode）。
function csIsDoubleLiteralNode(node) {
  if (!node || node.k !== "literal" || typeof node.value !== "number") return false;
  const raw = typeof node.raw === "string" ? node.raw : "";
  if (/[fFmMdD]$/.test(raw)) return false;
  return /[.eE]/.test(raw) || !Number.isInteger(node.value);
}
function csSetterFailCode(node, fromType, toType) {
  const t = csNormTypeName(toType);
  if ((t === "float" || t === "decimal") && csIsDoubleLiteralNode(node)) return "CS0664";
  return csConstFailCode(node, fromType, toType);
}
// 配列要素セッター（c-family の従来 cast 経路）から使う共通検査。
// 戻り値：拒否すべき場合は { message, category }、無ければ null。
// 規則は List／Dictionary セッターと同一（暗黙変換か定数式変換が
// 成立すれば受理、成立しなければ csSetterFailCode の帰属で停止、
// null→値型は CS0037）。
export function advancedSetterValueError(elemTypeText, valueNode, s, typeOfFn, callNameFn) {
  if (!elemTypeText || !valueNode || typeof valueNode !== "object") return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const et = csNormTypeName(elemTypeText) || elemTypeText;
  if (valueNode.k === "literal" && valueNode.value === null) {
    if (csIsValueTypeName(et) && !csIsNullableTypeText(elemTypeText))
      return {
        message: `null を '${elemTypeText}' へ変換できません（CS0037：null 非許容の値型です）`,
        category: "CompileError",
      };
    return null;
  }
  const vt = csStaticTypeOfNode(H, valueNode, s);
  if (vt) {
    if (csImplicitConvertible(vt, et)) return null;
    if (csConstExprConvertible(valueNode, vt, et) === true) return null;
    const code = csSetterFailCode(valueNode, vt, et);
    return {
      message: `型 '${vt}' を '${elemTypeText}' へ変換できません（${code}）`,
      category: "CompileError",
    };
  }
  const typed = csConstIntTyped(valueNode);
  if (typed && !csImplicitConvertible(typed.t, et) && csConstExprConvertible(valueNode, typed.t, et) !== true) {
    const code = csSetterFailCode(valueNode, typed.t, et);
    return {
      message: `型 '${typed.t}' を '${elemTypeText}' へ変換できません（${code}）`,
      category: "CompileError",
    };
  }
  return null;
}
// 修正バッチ80（XSEM (15)／新規1）：前置／後置 ++・-- の対象型検査。
// 実 Roslyn csc 8.0.428 実測では string／bool／DateTime／TimeSpan
// への ++・-- は全て CS0023（演算子を適用できない）。従来は対象の
// 読み取り→二項演算（"+" は文字列連結として "x1" を捏造、"-" は
// 汎用文言）→書き込みという経路で、単独文の Dictionary<string,
// string> ++ が虚偽受理され、他の形も帰属がコードなしにずれていた。
// 書き込み側の値ノード検査（バッチ79）は自己代入形にしか届かない
// ため、評価より前に静的型で止める共通検査として切り出す。対象の
// 静的型が解決できない形と、++・-- が定義される型（数値・char・
// decimal・列挙等）は通す。戻り値：拒否すべき場合は
// { message, category }、無ければ null。
export function advancedIncDecError(node, s, typeOfFn, callNameFn) {
  if (!node || (node.k !== "pre" && node.k !== "post") || !node.target) return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const tt = csStaticTypeOfNode(H, node.target, s);
  if (!tt) return null;
  const low = String(tt).replace(/^System\./, "").toLowerCase();
  // 修正バッチ81（XSEM-N3）：object も対象に加える。実 Roslyn csc
  // 8.0.428 実測では object 要素（List<object>／Dictionary<string,
  // object> 値／object[] 要素）への ++・-- は全形 CS0023 だが、従来は
  // 検査対象外で格納された int の実値で演算する捏造受理になっていた。
  if (!["string", "bool", "boolean", "datetime", "timespan", "object"].includes(low)) return null;
  return {
    message: `演算子 '${node.op || "++"}' を '${tt}' へ適用できません（CS0023）`,
    category: "CompileError",
  };
}
// 修正バッチ80（XSEM (17)）：StringBuilder Chars への複合代入の
// 事前検査。文経路では右辺との二項演算が書き込み側の検査より前に
// 評価され、bool 右辺は汎用文言（コードなし）で、null 右辺は
// CS0266 で止まっていた（実 csc は CS0019／CS0037。格子実測は
// advancedIndexWrite 側の同名分岐のコメント参照）。対象が
// StringBuilder の添字で、右辺が null リテラル／bool／string の
// 場合だけ、評価より前に正しい帰属で止める。数値・char 右辺は
// 書き込み側の従来検査（CS0266／受理）に委ねる。
export function advancedCompoundAssignError(node, s, typeOfFn, callNameFn) {
  if (!node || node.k !== "assign" || !node.op || node.op === "=") return null;
  const base = String(node.op).replace(/=$/, "");
  // 修正バッチ89（F14-XSEM-01）：ビット／シフト複合代入（&= 等）も
  // 三項 null 検査の対象にする。ただし後段の StringBuilder／object
  // スロット検査は算術専用のため、非算術は三項 null 検査だけを通す。
  const arithBase89 = ["+", "-", "*", "/", "%"].includes(base);
  if (!arithBase89 && !["&", "|", "^", "<<", ">>"].includes(base)) return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  // 修正バッチ90（F15-XSEM-02・回帰是正）：シフト複合代入（<<=／
  // >>=）の右辺はカウント位置であり、実 csc は対象型付けで受理
  // する（実 Roslyn csc 8.0.428 実測：x <<= (c?1:null) は受理・
  // 実走値一致、二項埋め込み形・単項ラップ形・両分岐 null 形も
  // 全て受理）。バッチ89 がビット複合代入（&= 等。実 csc も
  // CS0037）と同経路で接続したためシフトへ過剰発火していた。
  // シフトでは三項 null 検査ブロック自体を発火させない。
  const shiftBase90 = base === "<<" || base === ">>";
  // 修正バッチ88（F13-XSEM-03）：複合代入も三項 null の消費者。
  // 右辺が混合 null 三項で代入先（変数・スロット）の型が非 Nullable
  // 値型なら CS0037（実 Roslyn csc 8.0.428 実測：x += c ? 3 : null
  // ／a[0] += c ? 3 : null とも CS0037）。バッチ87 では別機構として
  // 対象外だったが、F13 統合裁定で是正範囲に含まれた。文字列への
  // 複合代入（s += c ? "b" : null）は実 csc も受理するため、値型
  // 目標に限る。
  {
    const tt = csStaticTypeOfNode(H, node.target, s);
    if (!shiftBase90 && tt && !csIsNullableTypeText(tt) && csIsValueTypeName85(tt)) {
      const tb = csMixedNullTernaryBaseAdv87(H, node.value, s);
      if (
        tb === "bothnull" ||
        (tb && !String(tb).endsWith("?") && csIsValueTypeName85(tb))
      )
        return {
          message: `null を '${tt}' へ変換できません（CS0037：null 非許容の値型です）`,
          category: "CompileError",
        };
      // 二項算術へ埋め込まれた形は実効型 Nullable<T> の伝播として
      // CS0266（実 Roslyn csc 8.0.428 実測：x += (c ? 3 : null) + 1）。
      // 修正バッチ89（F14-XSEM-01）：ビット／シフト二項も伝播対象。
      // bool 三項はビット演算でのみ lifted になるため、親演算子を
      // 伝えて判定する（算術では従来どおり対象外）。
      const effNullC88 = (e, depth, parentOp = null) => {
        if (!e || typeof e !== "object" || depth > 6) return null;
        if (e.k === "ternary") {
          const b = csMixedNullTernaryBaseAdv87(H, e, s);
          if (b === "bothnull") return null;
          if (!b)
            // 修正バッチ92（F17-XSEM-02）：複合代入右辺の三項の分岐
            // 内部へも降下する（実 csc CS0266、実測：x += true ?
            // ((true ? 3 : null) & 1) : 4）。バッチ91 家族A の降下と
            // 同規則を複合代入消費者へ届ける。
            return (
              effNullC88(e.then, depth + 1, null) ??
              effNullC88(e.els, depth + 1, null)
            );
          if (String(b).endsWith("?")) return null;
          if (!csIsValueTypeName85(b)) return null;
          if (String(csNormTypeName(b) ?? b).toLowerCase() === "bool" &&
              !["&", "|", "^"].includes(parentOp)) return null;
          return b;
        }
        if (e.k === "binary" && ["+", "-", "*", "/", "%", "&", "|", "^", "<<", ">>"].includes(e.op))
          return effNullC88(e.a, depth + 1, e.op) ?? effNullC88(e.b, depth + 1, e.op);
        // 修正バッチ90（F15-XSEM-01）：単項ラップ形も複合代入位置
        // へ伝播する（x += -((c?3:null)&1) は実 csc CS0266）。
        if (e.k === "unary" && ["-", "+", "~", "!"].includes(e.op))
          return effNullC88(e.arg, depth + 1, parentOp);
        return null;
      };
      const eb = effNullC88(node.value, 0);
      if (eb)
        return {
          message: `型 '${eb}?' を '${tt}' へ変換できません（CS0266）`,
          category: "CompileError",
        };
    }
  }
  // 修正バッチ133（RG-1605）：TimeSpan 変数への /= TimeSpan。複合代入は
  // 左辺÷右辺（TimeSpan÷TimeSpan＝double）の結果を左辺型へ戻す形だが、
  // double から TimeSpan への変換は存在せず実 csc は CS0029。従来は
  // 右辺が先に数値へ崩れ、左辺÷数値（TimeSpan÷数値＝TimeSpan）と
  // して受理され誤った値が格納されていた。右辺の静的型が TimeSpan
  // の /= だけを対象とする（/= 数値は正当形のため対象外）。要素位置
  // は compoundStoredValue 側の既存帰属が担うため変数位置に限る。
  if (node.target?.k === "var" && base === "/") {
    const tt133 = csStaticTypeOfNode(H, node.target, s);
    if (tt133 && csNormTypeName(tt133) === "timeSpan") {
      const rt133 = exprStaticType(H, node.value, s);
      if (rt133 && csNormTypeName(rt133) === "timeSpan")
        return {
          message: `型 'double' を 'TimeSpan' へ変換できません（CS0029）`,
          category: "CompileError",
        };
    }
  }
  if (!arithBase89) return null;
  if (node.target?.k !== "index" || !node.target.target) return null;
  // 修正バッチ86（XPARSE-B N3）：object 要素スロットへの複合代入。
  // 左辺の静的型が object の場合、どの二項演算子も object には
  // 定義されず実 csc は CS0019 で拒否する（object[] o の o[0] += 5
  // 等）。従来は対象が StringBuilder 添字（char）の場合しか検査が
  // 無く、object スロットは無言で受理されていた。右辺の静的型が
  // 判明しない形は断定しない。
  {
    const slotT = csStaticTypeOfNode(H, node.target, s);
    if (slotT && (slotT === "object" || slotT === "Object")) {
      const vt0 = csStaticTypeOfNode(H, node.value, s);
      // 例外：右辺が string の '+' は定義済みの文字列連結
      // （object, string）が適用され実 csc も受理する（本バッチで
      // 実測し、当初の全面 CS0019 化を自己是正した）。
      if (vt0 && !(base === "+" && (vt0 === "string" || vt0 === "String")))
        return {
          message: `演算子 '${base}' は 'object' と '${vt0}' には適用できません（CS0019）`,
          category: "CompileError",
        };
    }
  }
  const rt = csStaticTypeOfNode(H, node.target.target, s);
  if (!rt || (csNormTypeName(rt) !== "stringBuilder" && rt !== "StringBuilder")) return null;
  const rhs = node.value;
  if (rhs?.k === "literal" && rhs.value === null)
    return {
      message: `null を 'char' へ変換できません（CS0037：null 非許容の値型です）`,
      category: "CompileError",
    };
  const vt = csStaticTypeOfNode(H, rhs, s);
  const vn = vt ? csNormTypeName(vt) : null;
  if (vn === "bool")
    return {
      message: `演算子 '${base}' は 'char' と 'bool' には適用できません（CS0019）`,
      category: "CompileError",
    };
  if (vn === "string")
    return {
      message:
        base === "+"
          ? `型 'string' を 'char' へ変換できません（CS0029）`
          : `演算子 '${base}' は 'char' と 'string' には適用できません（CS0019）`,
      category: "CompileError",
    };
  return null;
}
function csImplicitConvertible(from, to) {
  // 修正バッチ68（XPARSE-R25-01）：両側を csNormTypeName で正規化
  // してから比較する。従来は変換先だけが正規化され、クラス型名
  // （StringBuilder／DateTime／List<int> 等）が camelCase 化した
  // 正規形と PascalCase の静的型で不一致になり、正当な new 式要素
  // を変換不可と誤判定していた（CS1950 の虚偽拒否）。
  const f = csNormTypeName(from) ?? String(from || "").replace(/^System\./, "");
  const t = csNormTypeName(to) ?? String(to || "").replace(/^System\./, "");
  if (!f || !t) return true; // 判定不能は通す（行き過ぎ防止）
  if (f === t) return true;
  // 修正バッチ69（XPARSE-R26-05）：nullable 値型の包み。実 csc では
  // T → T? と基底同士で変換可能な T? → U? は暗黙変換があり、
  // T? → T（非 nullable）への暗黙変換は無い。従来は格子が "?" を
  // 知らず、List<int?>{ 5 } のような正当形まで変換不可と誤判定
  // していた（CS1950 の虚偽拒否）。
  const isValBase = (x) => [...CS_VALUE_TYPE_NAMES].some((v) => v.toLowerCase() === String(x).toLowerCase());
  if (t.endsWith("?") && isValBase(t.slice(0, -1))) {
    const tb = t.slice(0, -1);
    const fb = f.endsWith("?") ? f.slice(0, -1) : f;
    if (fb === tb) return true;
    if (CS_IMPLICIT_WIDENING[fb]?.includes(tb)) return true;
    return false;
  }
  if (f.endsWith("?") && isValBase(f.slice(0, -1)))
    return t === "object" || t === "Object";
  if (t === "object" || t === "Object") return true;
  // 修正バッチ76（XPARSE-B 裁定・欠陥化）：全ての配列型は
  // System.Array への暗黙の参照変換を持つ（実 Roslyn csc 8.0.428
  // の2経路実測：Dictionary<string, Array>／List<Array> の初期化子
  // と Add、Array[] の配列初期化子は全て受理）。従来はこの規則が
  // 格子に無く、要素型 Array の格納位置だけが CS1950／CS1503／
  // CS0029 で虚偽拒否されていた（要素型 object の同形は受理済み
  // だった）。宣言モデルは拡張せず、変換格子へ規則を1つ足すだけ
  // で既存の初期化子→Add 変換機構に届く。
  if (t.toLowerCase() === "array" && /\[[^\]]*\]/.test(f)) return true;
  if (CS_IMPLICIT_WIDENING[f]?.includes(t)) return true;
  // 参照型の配列共変（string[] → object[] 等）。
  if (f.endsWith("[]") && t.endsWith("[]")) {
    const fe = f.slice(0, -2);
    const te = t.slice(0, -2);
    if (te === "object" && (fe === "string" || fe.endsWith("]") || parseGenericTypeText(fe))) return true;
    if (fe === te) return true;
  }
  return false;
}
// === 修正バッチ67：格納位置の変換（XPARSE-R24-01／07／10 共通基盤） ===
// 値型の型名集合（null リテラルが変換できない相手の判定用）。
const CS_VALUE_TYPE_NAMES = new Set([
  "sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong",
  "float", "double", "decimal", "bool", "char", "DateTime", "TimeSpan",
  // 修正バッチ85（G05-6／CP0 §3.2）：c-family の3層規則の層1
  // （24型）と同一の根へ統一する。従来は Guid／DateTimeOffset／
  // DateOnly／TimeOnly と名前つき列挙型が欠け、表面ごとに null
  // 拒否の有無が食い違っていた。
  "Guid", "DateTimeOffset", "DateOnly", "TimeOnly",
  "DayOfWeek", "ConsoleColor", "StringComparison", "MidpointRounding", "CultureTypes",
  // 修正バッチ86（F11-CFAMCS-01／CP0-3）：c-family の値型葉リストと
  // 同一の根へ、逆引きで判明した漏れ7型を追加する。
  "DateTimeKind", "StringSplitOptions", "NumberStyles", "DateTimeStyles",
  "CompareOptions", "UnicodeCategory", "ConsoleKeyInfo",
  // 修正バッチ90（F15-CFAMCS-03）：c-family の値型葉リストと同一の
  // 根へ nint／nuint を追加（実 csc は値型として CS0037／CS0029）。
  "nint", "nuint",
]);
// 修正バッチ85（G05-6）：層3の派生規則（Nullable は基底で判定、
// ジェネリック構造体は基底名で判定）を含む単一の値型述語。
function csIsValueTypeName85(t) {
  if (!t) return false;
  let x = String(t).trim().replace(/^System\./, "");
  // 本述語の用途は null リテラル拒否の判定であり、Nullable 形は
  // null を受理するため値型として数えない。
  if (x.endsWith("?")) return false;
  const lt = x.indexOf("<");
  if (lt >= 0) x = x.slice(0, lt);
  const n = csNormTypeName(x) ?? x;
  return [...CS_VALUE_TYPE_NAMES].some((v) => v.toLowerCase() === String(n).toLowerCase());
}
// 修正バッチ80（XSEM 新規2）：値型判定は既存の csIsValueTypeName
// （バッチ67／68、大小無視で照合）を使う。csNormTypeName は
// DateTime／TimeSpan を "dateTime"／"timeSpan"（先頭小文字）へ
// 畳むため、集合の PascalCase 表記への直接の has() では一致せず、
// List／Dictionary セッター面では null→DateTime／TimeSpan の
// CS0037 検査が素通りしていた（配列面は c-family の cast が
// 宣言表記のまま担っていたため一致していた）。
const CS_NUMERIC_ALIASES = new Set([
  "sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong",
  "float", "double", "decimal",
]);
// 型名（エイリアス／CLR 名／System. 付き）をエイリアスへ正規化する。
function csNormTypeName(t) {
  if (!t) return null;
  return sysToAlias(aliasToSys(String(t).replace(/^System\./, "")));
}
// ノードの静的型（解決できなければ null）。H は {typeOf, callName}。
function csStaticTypeOfNode(H, node, s) {
  if (!node) return null;
  try {
    let t = exprStaticType(H, node, s);
    if (!t && ["literal", "var", "member", "index", "cast"].includes(node.k)) {
      try { t = H.typeOf(node, s); } catch { t = null; }
    }
    return t ? String(t).replace(/^System\./, "") : null;
  } catch {
    return null;
  }
}
// 修正バッチ69（XPARSE-R26-05）：型テキストが nullable 値型
// （int?／bool?／DateTime? 等）かどうか。csNormTypeName は "?" を
// 基底型へ畳むため、null 受理の判定は畳む前のテキストで見る。
function csIsNullableTypeText(t) {
  const x = String(t || "").trim().replace(/^System\./, "");
  if (!x.endsWith("?")) return false;
  const base = csNormTypeName(x.slice(0, -1));
  return !!base && [...CS_VALUE_TYPE_NAMES].some((v) => v.toLowerCase() === base.toLowerCase());
}
// 修正バッチ69（XPARSE-R26-01／候補 UC-XPARSE-R26-01）：配列
// 初期化子の要素位置の変換検査を、初期化子の全形式（明示
// new T[]{...}・暗黙 { ... }・矩形の葉・ネスト）に届く単一の
// 機構として切り出す。従来はコレクション初期化子側にしか再帰
// 検査が無く、暗黙配列初期化子の要素位置にある new 式配列の
// 内側は無検査で誤値が格納されていた（実 csc は CS0029）。
// 戻り値：拒否すべき要素があれば { message, category }、無ければ
// null。静的型が解決できない要素は通す（行き過ぎ防止は格子側と
// 同規則）。整数定数式の定数変換（int 定数→範囲内の狭型／char）
// は実 csc どおり受理する。
function csConstIntValue(node) {
  if (!node || typeof node !== "object") return null;
  if (node.k === "literal" && typeof node.value === "number" && Number.isInteger(node.value))
    return node.value;
  if (node.k === "unary" && (node.op === "-" || node.op === "+")) {
    const v = csConstIntValue(node.arg);
    return v === null ? null : node.op === "-" ? -v : v;
  }
  if (node.k === "unary" && node.op === "~") {
    const v = csConstIntValue(node.arg);
    return v === null ? null : ~v;
  }
  if (node.k === "cast") return csConstIntValue(node.arg);
  // 修正バッチ71（XPARSE-R28-01）：二項形の定数式（1 + 2 等）も
  // 定数として畳む。従来は二項ノードが定数と認められず、初期化子・
  // 引数位置で正当形が虚偽拒否されていた。整数除算・剰余は実 C#
  // どおりゼロ方向への切り捨て（G-02 候補 UC-G02-R28-12 のピン）。
  // 0 除算・安全整数を超える結果は定数として扱わない（null）。
  if (node.k === "binary") {
    const a = csConstIntValue(node.a);
    const b = csConstIntValue(node.b);
    if (a === null || b === null) return null;
    let r;
    switch (node.op) {
      case "+": r = a + b; break;
      case "-": r = a - b; break;
      case "*": r = a * b; break;
      case "/": if (b === 0) return null; r = Math.trunc(a / b); break;
      case "%": if (b === 0) return null; r = a - Math.trunc(a / b) * b; break;
      case "<<": r = a << (b & 31); break;
      case ">>": r = a >> (b & 31); break;
      case "&": r = a & b; break;
      case "|": r = a | b; break;
      case "^": r = a ^ b; break;
      default: return null;
    }
    return Number.isSafeInteger(r) ? r : null;
  }
  return null;
}
// 修正バッチ71（XPARSE-R28-02／G05-R28-01）：定数整数式の値と
// 「自然な型」（リテラル接尾辞・昇格規則で決まる int／long／uint／
// ulong／狭型）を併せて返す。定数式変換は変換元の型に依存する
// （int 定数→狭型、long 定数→ulong のみ）ため、値だけでは裁定
// できない。cast は対象型への折り返し後の値とその型を返す。
const CS_CONST_TYPE_WIDTH = { sbyte: 8, byte: 8, short: 16, ushort: 16, char: 16, int: 32, uint: 32, long: 64, ulong: 64 };
const CS_CONST_TYPE_SIGNED = { sbyte: true, byte: false, short: true, ushort: false, char: false, int: true, uint: false, long: true, ulong: false };
function csConstWrapValue(v, t) {
  const w = CS_CONST_TYPE_WIDTH[t];
  if (!w || !Number.isSafeInteger(v)) return v;
  const b = BigInt(v);
  const r = CS_CONST_TYPE_SIGNED[t] ? BigInt.asIntN(w, b) : BigInt.asUintN(w, b);
  return r >= BigInt(-Number.MAX_SAFE_INTEGER) && r <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(r) : v;
}
function csConstLiteralType(node) {
  const raw = typeof node.raw === "string" ? node.raw : "";
  const v = node.value;
  if (/[uU][lL]$|[lL][uU]$/.test(raw)) return "ulong";
  if (/[lL]$/.test(raw)) return v >= 0 ? "long" : "long";
  if (/[uU]$/.test(raw)) return v >= 0 && v <= 4294967295 ? "uint" : "ulong";
  if (v >= -2147483648 && v <= 2147483647) return "int";
  if (v >= 0 && v <= 4294967295) return "uint";
  return "long";
}
function csConstIntTyped(node) {
  if (!node || typeof node !== "object") return null;
  if (node.k === "literal" && typeof node.value === "number" && Number.isInteger(node.value))
    return { v: node.value, t: csConstLiteralType(node) };
  if (node.k === "unary" && (node.op === "-" || node.op === "+" || node.op === "~")) {
    const a = csConstIntTyped(node.arg);
    if (!a) return null;
    if (node.op === "~") return { v: ~a.v, t: a.t === "long" || a.t === "ulong" ? a.t : "int" };
    return { v: node.op === "-" ? -a.v : a.v, t: a.t };
  }
  if (node.k === "cast") {
    const ct = csNormTypeName(node.type);
    const a = csConstIntTyped(node.arg);
    if (!a || !ct || !CS_CONST_TYPE_WIDTH[ct]) return null;
    return { v: csConstWrapValue(a.v, ct), t: ct };
  }
  if (node.k === "binary") {
    const a = csConstIntTyped(node.a);
    const b = csConstIntTyped(node.b);
    if (!a || !b) return null;
    const v = csConstIntValue(node);
    if (v === null) return null;
    // 二項数値昇格（定数式の範囲）：ulong 混在は long へ寄せられ
    // ないため対象外。long があれば long、uint と int 系の混在は
    // long、それ以外は int（uint 同士は uint）。
    if (a.t === "ulong" || b.t === "ulong") return null;
    let t = "int";
    if (a.t === "long" || b.t === "long") t = "long";
    else if (a.t === "uint" && b.t === "uint") t = "uint";
    else if (a.t === "uint" || b.t === "uint") t = "long";
    return { v, t };
  }
  return null;
}
const CS_CONST_INT_RANGES = {
  sbyte: [-128, 127], byte: [0, 255], short: [-32768, 32767],
  ushort: [0, 65535], char: [0, 65535], int: [-2147483648, 2147483647],
  uint: [0, 4294967295], long: [-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ulong: [0, Number.MAX_SAFE_INTEGER],
};
// 修正バッチ70（XPARSE-R27-02）：暗黙の定数式変換（C# 仕様：int 定数式
// → sbyte／byte／short／ushort／uint／ulong、値が対象型の範囲内の場合
// のみ）。csImplicitConvertible の型格子には含まれない変換であり、
// 格納・初期化子・引数の各位置で個別に判定する。char は実 csc が定数
// 変換を認めないため対象外（配列初期化子の char はモデル規則として
// 別経路で受理がピン済み）。戻り値：定数式変換が成立すれば true、
// int 定数式だが範囲外なら false、定数式変換の判定対象でなければ
// null（従来の格子判定に委ねる）。fromType が解決できない単項符号
// 付きリテラル等も、構文的に int 定数式と確定すれば判定する。
const CS_CONST_EXPR_TARGETS = {
  sbyte: [-128, 127], byte: [0, 255], short: [-32768, 32767],
  ushort: [0, 65535], uint: [0, 4294967295], ulong: [0, Number.MAX_SAFE_INTEGER],
};
function csConstExprConvertible(node, fromType, toType) {
  // 修正バッチ71（XPARSE-R28-03）：nullable で包んだ対象型（byte? 等）
  // は包みを剥がして基底型で判定する。従来は "byte?" が変換表に
  // 無く null（対象外）となり、正当形が虚偽拒否されていた。
  let t = csNormTypeName(toType);
  if (t && t.endsWith("?") && CS_CONST_EXPR_TARGETS[t.slice(0, -1)]) t = t.slice(0, -1);
  if (!t || !CS_CONST_EXPR_TARGETS[t]) return null;
  // 修正バッチ71（G05-R28-01）：三項演算子の分岐位置にも定数変換
  // 検査を届かせる。両分岐とも定数式変換が成立すれば true、
  // 定数式だが変換できない分岐があれば false、分岐が定数式で
  // なければ null（従来の格子判定に委ねる）。
  if (node?.k === "ternary") {
    const a = csConstExprConvertible(node.then, null, t);
    const b = csConstExprConvertible(node.els, null, t);
    if (a === false || b === false) return false;
    if (a === true && b === true) return true;
    return null;
  }
  const typed = csConstIntTyped(node);
  if (!typed) return null;
  const f = csNormTypeName(fromType);
  // 変換元の型：呼び出し側が解決した型が整数系ならそれを優先し、
  // 解決できていない場合は式の自然な型で裁定する。double 等の
  // 非整数系が解決している場合は定数式変換の対象外。
  let src = typed.t;
  if (f) {
    if (!["sbyte", "byte", "short", "ushort", "char", "int", "uint", "long", "ulong"].includes(f)) return null;
    src = f;
  }
  return csConstTypedConvertible(src, typed.v, t);
}
// 定数式変換の成否（変換元の自然な型 src・値 v・対象型 t）。
// 実 csc の規則：int 定数→sbyte／byte／short／ushort／uint／ulong
// （範囲内のみ）、long 定数→ulong（非負のみ）。それ以外の整数系
// 定数は、暗黙の拡大変換があるか対象型の範囲が変換元を完全に
// 含む場合だけ成立する。char への int 定数は変換が無い（CS0266）。
function csConstTypedConvertible(src, v, t) {
  if (src === t) return true;
  const [min, max] = CS_CONST_EXPR_TARGETS[t];
  if (src === "int") return v >= min && v <= max;
  if (src === "long") return t === "ulong" ? v >= 0 : false;
  if (["sbyte", "byte", "short", "ushort", "char", "uint"].includes(src)) {
    if (v < min || v > max) return false;
    if (CS_IMPLICIT_WIDENING[src]?.includes(t)) return true;
    const sr = CS_CONST_INT_RANGES[src];
    return !!sr && sr[0] >= min && sr[1] <= max;
  }
  return null;
}
// 修正バッチ87（CP0-2）：三項の null 分岐の実効型（c-family 側
// csMixedNullTernaryBase87 と同規則の静的型版）。戻り値：混合形
// なら他分岐の静的型、両分岐 null なら "bothnull"、それ以外は
// null。
function csMixedNullTernaryBaseAdv87(H, node, s, depth = 0) {
  if (!node || node.k !== "ternary" || depth > 6) return null;
  const info = (e) => {
    if (!e || typeof e !== "object") return null;
    if (e.k === "literal" && e.value === null) return { nullOnly: true };
    if (e.k === "ternary") {
      const inner = csMixedNullTernaryBaseAdv87(H, e, s, depth + 1);
      if (inner === "bothnull") return { nullOnly: true };
      if (inner) return { nullMixed: true, base: inner };
      const t = csStaticTypeOfNode(H, e, s);
      return t ? { type: t } : null;
    }
    const t = csStaticTypeOfNode(H, e, s);
    return t ? { type: t } : null;
  };
  const A = info(node.then), B = info(node.els);
  if (!A || !B) return null;
  const isNullSide = (x) => x.nullOnly || x.nullMixed;
  if (A.nullOnly && B.nullOnly) return "bothnull";
  if (isNullSide(A) && isNullSide(B))
    return A.nullMixed && B.nullMixed && A.base === B.base ? A.base : null;
  if (isNullSide(A)) {
    if (A.nullMixed) return B.type === A.base ? A.base : null;
    return B.type ?? null;
  }
  if (isNullSide(B)) {
    if (B.nullMixed) return A.type === B.base ? B.base : null;
    return A.type ?? null;
  }
  return null;
}
export function advancedArrayInitElemError(elemNode, elemTypeText, s, typeOfFn, callNameFn) {
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const et = csNormTypeName(elemTypeText);
  if (!et || !elemNode || typeof elemNode !== "object") return null;
  // 修正バッチ87（CP0-2）：配列初期化子の要素位置の三項 null 分岐も
  // 実効型 Nullable<T> として裁定する（実 csc は CS0037）。
  if (elemNode.k === "ternary" && !csIsNullableTypeText(elemTypeText) &&
      [...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === String(et).toLowerCase())) {
    const base87 = csMixedNullTernaryBaseAdv87(H, elemNode, s);
    if (
      base87 === "bothnull" ||
      (base87 && !String(base87).endsWith("?") && csIsValueTypeName85(base87))
    )
      return {
        message: `null を '${elemTypeText}' へ変換できません（CS0037：null 非許容の値型です）`,
        category: "CompileError",
      };
  }
  if (elemNode.k === "literal" && elemNode.value === null) {
    if (csIsNullableTypeText(elemTypeText)) return null;
    if ([...CS_VALUE_TYPE_NAMES].some((x) => x.toLowerCase() === et.toLowerCase()))
      return {
        message: `null を '${elemTypeText}' へ変換できません（CS0037：null 非許容の値型です）`,
        category: "CompileError",
      };
    return null;
  }
  const at = csStaticTypeOfNode(H, elemNode, s);
  // 修正バッチ70（XPARSE-R27-01 列挙派生）：静的型が解決できない
  // 単項符号付き定数（-1 等）も、構文的に int 定数式と確定し対象
  // 型の範囲外なら、宣言位置の cast と同じ帰属で止める。従来は
  // 型不明として素通りし、ushort／uint／ulong 要素に -1 がその
  // まま格納されていた（暗黙ジャグ要素位置で検出）。
  if (!at) {
    const cv0 = csConstIntValue(elemNode);
    if (cv0 !== null && CS_CONST_INT_RANGES[et]) {
      const [cMin0, cMax0] = CS_CONST_INT_RANGES[et];
      if (cv0 < cMin0 || cv0 > cMax0)
        return { message: "整数への変換が範囲外です", category: "OverflowException" };
    }
  }
  if (at && !csImplicitConvertible(at, et)) {
    // int 定数式→整数系要素型は、範囲内の定数変換（実 csc 受理）と
    // 範囲外の定数（従来の cast 経路が OverflowException で停止する
    // ことが UC-XPARSE-R24-02 の保持裁定でピン済み）の両方を含む
    // ため、この検査では扱わず従来経路へ委ねる。ulong 定数（u 接尾辞
    // の大リテラル）も同様に、cast 側の確定文言（「ulong から uint
    // への暗黙の変換はできません」、muse-fix-batch4 の R25-N25 で
    // ピン済み）へ委ねる。long／uint 定数は cast が誤って受理する
    // 組合せ（int 要素への 5L 等、実 csc は CS0266）を含むため
    // 委譲対象に含めない。
    // 修正バッチ71（G05-R28-01）：三項分岐の定数も配列初期化子の
    // 要素位置で裁定する（範囲内は受理、範囲外は宣言位置の cast と
    // 同じ OverflowException のピン帰属で止める）。
    if (elemNode.k === "ternary") {
      const tr = csConstExprConvertible(elemNode, at, et);
      if (tr === true) return null;
      if (tr === false)
        return { message: "整数への変換が範囲外です", category: "OverflowException" };
    }
    const cv = csConstIntValue(elemNode);
    // 修正バッチ71（XPARSE-R28-02）：long 定数→ulong の定数式変換も
    // 配列初期化子の要素位置へ届かせる（非負のみ受理、負値は宣言
    // 位置の cast と同じ OverflowException のピン帰属で止める）。
    if (cv !== null && csNormTypeName(at) === "long" && et === "ulong") {
      if (cv >= 0) return null;
      return { message: "整数への変換が範囲外です", category: "OverflowException" };
    }
    if (cv !== null && ["int", "ulong"].includes(csNormTypeName(at)) && CS_CONST_INT_RANGES[et]) {
      // 修正バッチ70（XPARSE-R27-01）：int 定数式の範囲判定はこの
      // 検査機構自身が行う。従来は「宣言位置の cast 経路が止める」
      // 前提で委譲していたが、暗黙ジャグ初期化子の要素位置・代入
      // 位置・式位置では cast 経路が存在せず、範囲外の定数（byte
      // 要素への 300）が無検査で格納・表示されていた（値の捏造）。
      // 範囲内は定数変換として受理し、範囲外は宣言位置の cast と
      // 同じ確定帰属（OverflowException「整数への変換が範囲外で
      // す」、UC-XPARSE-R24-02 のピン）で止める。ulong 定数は従来
      // どおり cast 側の確定文言へ委ねる。
      if (csNormTypeName(at) === "int") {
        const [cMin, cMax] = CS_CONST_INT_RANGES[et];
        if (cv >= cMin && cv <= cMax) return null;
        return { message: "整数への変換が範囲外です", category: "OverflowException" };
      }
      return null;
    }
    // 修正バッチ88（F13-XSEM-02）：Nullable 値型の要素は基底の明示
    // 変換が存在するため CS0266（実 Roslyn csc 実測：int? 要素を
    // int[] 初期化子へ置くと CS0266）。非 Nullable 形の CS0029
    // 帰属は従来どおり。
    return {
      message: `型 '${at}' を '${elemTypeText}' へ変換できません（${String(at).endsWith("?") ? csExplicitConvCode(at, et) : "CS0029"}）`,
      category: "CompileError",
    };
  }
  if (elemNode.k === "array" && elemNode.elemType) {
    for (const sub of elemNode.values || []) {
      const r = advancedArrayInitElemError(sub, elemNode.elemType, s, typeOfFn, callNameFn);
      if (r) return r;
    }
  }
  return null;
}
// 配列初期化子の要素の格納変換（char→数値等、格納系と同規則）。
// ネストした new 式配列の要素は読み取り側で再帰的に変換される
// ため、ここでは要素そのものの変換だけを行う。
export function advancedConvertArrayInitValue(elemNode, value, elemTypeText, s, typeOfFn, callNameFn) {
  const H = { typeOf: typeOfFn, callName: callNameFn };
  return csConvertStoredValue(value, csStaticTypeOfNode(H, elemNode, s), elemTypeText);
}
// 修正バッチ69（XPARSE-R26-03）：検索系の要素引数（Contains／
// IndexOf／LastIndexOf／Remove／BinarySearch／TryGetValue 等）にも
// 格納系と同じ暗黙変換を適用する。従来は格納系（Add／Insert／
// 初期化子）だけが csConvertStoredValue を通し、検索系は未変換の
// 引数値（char は1文字の文字列）で照合していたため、char→int 等
// の変換が効く形で誤値・虚偽例外になっていた。
function csSearchArgValue(H, s, argNode, rawValue, elemAlias) {
  if (!elemAlias) return rawValue;
  return csConvertStoredValue(rawValue, csStaticTypeOfNode(H, argNode, s), elemAlias);
}
// 格納時の暗黙変換のうち、内部表現が変わるものだけを適用する。
// JS の数値は数値型同士では同一表現のため、実際に変換が要るのは
// char→数値（文字コード化）と byte／ushort→char（文字化）だけ。
// 未確定値・参照型値はそのまま返す。
function csConvertStoredValue(v, fromType, toType) {
  if (v === null || v === undefined) return v;
  // 修正バッチ69（XPARSE-R26-05）：nullable 値型の内部表現は基底型と
  // 同じため、変換判定では "?" を剥がして基底型同士で見る
  // （char→int? で文字コード化が漏れていた）。
  const stripQ = (x) => (x && x.endsWith("?") ? x.slice(0, -1) : x);
  const f = stripQ(csNormTypeName(fromType));
  const t = stripQ(csNormTypeName(toType));
  if (!f || !t || f === t) return v;
  if (f === "char" && CS_NUMERIC_ALIASES.has(t)) {
    if (typeof v === "string" && v.length === 1) return v.charCodeAt(0);
    return v;
  }
  if (t === "char" && (f === "byte" || f === "ushort")) {
    if (typeof v === "number" && Number.isFinite(v))
      return String.fromCharCode(Math.trunc(v) & 0xffff);
    return v;
  }
  return v;
}
// 修正バッチ67（UC-XPARSE-R24-01 を欠陥として確定・是正）：
// インデックス引数（RemoveAt／Insert／InsertRange／RemoveRange の
// 位置引数）の型検査が無く、文字列等が黙って受理され要素が削除・
// 挿入されていた（実 csc は CS1503）。要素引数検査
// （advancedElemArgIncompat）と対称に、静的型が判明していて int へ
// 暗黙変換できない場合は不一致として返す。対象はコレクション型の
// レシーバだけ（String.Insert 等の同名メソッドを避ける）。
export function advancedIndexArgIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn) {
  if (!receiverNode || !argNodes?.length) return false;
  if (!["RemoveAt", "Insert", "InsertRange", "RemoveRange"].includes(method)) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const rt = exprStaticType(H, receiverNode, s);
  if (!rt) return false;
  const rts = String(rt).replace(/^System\./, "");
  const g = parseGenericTypeText(rts);
  if (g && !["List", "HashSet", "Queue", "Stack", "Dictionary"].includes(g.base)) return false;
  if (!g && !rts.endsWith("[]")) return false;
  const argNode = argNodes[0];
  if (!argNode) return false;
  let at = exprStaticType(H, argNode, s);
  if (!at && ["literal", "var", "member", "index", "cast"].includes(argNode.k)) {
    try { at = typeOfFn(argNode, s); } catch { at = null; }
  }
  if (!at) return false;
  return !["byte", "sbyte", "short", "ushort", "char", "int"].includes(csNormTypeName(at));
}

export function advancedElemArgIncompat(receiverNode, method, argNodes, s, typeOfFn, callNameFn) {  if (!receiverNode || !argNodes?.length) return false;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  // 修正バッチ69（XPARSE-R26-03 機構の到達範囲）：静的形の
  // Enumerable.Contains(source, item) はレシーバが型名のため、
  // 第1引数のシーケンス要素型を item の変換先として照合する。
  if (
    method === "Contains" &&
    receiverNode?.k === "var" &&
    ["Enumerable", "System.Linq.Enumerable"].includes(receiverNode.name) &&
    argNodes.length >= 2
  ) {
    const srcNode = argNodes[0];
    let elem = null;
    const st = exprStaticType(H, srcNode, s);
    if (st) { const sts = String(st).replace(/^System\./, ""); elem = sts === "string" ? "char" : elemTypeOfTypeText(sts); }
    if (!elem) elem = seqElemType(H, srcNode, s);
    if (!elem) return false;
    const itemNode = argNodes[1];
    if (itemNode.k === "literal" && itemNode.value === null)
      return csIsValueTypeName85(elem);
    let at = exprStaticType(H, itemNode, s);
    if (!at && ["literal", "var", "member", "index", "cast"].includes(itemNode.k)) {
      try { at = typeOfFn(itemNode, s); } catch { at = null; }
    }
    if (!at) return csConstExprConvertible(itemNode, null, elem) === false;
    // 修正バッチ70（XPARSE-R27-02）：定数式変換を検索系の引数にも。
    return !csImplicitConvertible(at, elem) && csConstExprConvertible(itemNode, at, elem) !== true;
  }
  const rt = exprStaticType(H, receiverNode, s);
  if (!rt) return false;
  const rts = String(rt).replace(/^System\./, "");
  const g = parseGenericTypeText(rts);
  // 対象は要素追加メソッドを持つ実コレクションだけにする。
  // 辞書ビュー（KeyCollection 等）には Add 自体が無く、従来の
  // 存在検証の停止が正本であるため、ここでは扱わない。
  // 修正バッチ69（XPARSE-R26-03）：ReadOnlyCollection も要素型を
  // 持つ照会先として対象に加える。
  if (g && !["List", "HashSet", "Queue", "Stack", "Dictionary", "ReadOnlyCollection"].includes(g.base)) return false;
  if (!g && !rts.endsWith("[]")) return false;
  const pairs = [];
  // 修正バッチ66（XPARSE-R23-05／06）：範囲追加と照会系も要素型で照合する。
  if (method === "AddRange" || method === "InsertRange") {
    const argNode = method === "AddRange" ? argNodes[0] : argNodes[1];
    if (!argNode) return false;
    const elem = rts === "string" ? "char" : elemTypeOfTypeText(rts);
    if (!elem) return false;
    let argElem = null;
    if (argNode.k === "array" && argNode.elemType) argElem = argNode.elemType;
    if (!argElem) {
      const at = exprStaticType(H, argNode, s);
      if (at) { const ats = String(at).replace(/^System\./, ""); argElem = ats === "string" ? "char" : elemTypeOfTypeText(ats); }
    }
    if (!argElem) argElem = seqElemType(H, argNode, s);
    if (argElem && !csImplicitConvertible(argElem, elem)) return true;
    return false;
  }
  if (["Contains", "Remove", "IndexOf", "LastIndexOf", "BinarySearch", "ContainsKey", "ContainsValue", "TryGetValue", "GetValueOrDefault"].includes(method)) {
    // 修正バッチ69（XPARSE-R26-03）：Dictionary のキー／値を受ける
    // 照会メソッドも要素引数の変換規則の対象にする（従来は辞書
    // レシーバだけが検査の外にあり、型違いのキーが黙って受理
    // されていた。実 csc は CS1503）。Contains（KeyValuePair 引数）
    // と添字系は対象外として従来どおり素通しする。
    if (g?.base === "Dictionary") {
      if (["Contains", "IndexOf", "LastIndexOf", "BinarySearch"].includes(method)) return false;
      const elemD = method === "ContainsValue" ? g.args[1] : g.args[0];
      if (!elemD || !argNodes[0]) return false;
      pairs.push([argNodes[0], elemD]);
    } else {
      // 修正バッチ68（XPARSE-R25-06）：BinarySearch の要素引数も
      // Contains 等と同型に照合する（4引数形では要素は第3引数）。
      const itemNode = method === "BinarySearch" && argNodes.length >= 4 ? argNodes[2] : argNodes[0];
      if (!itemNode) return false;
      const elem = rts === "string" ? "char" : elemTypeOfTypeText(rts);
      if (!elem) return false;
      pairs.push([itemNode, elem]);
    }
  } else if (method === "Add" && g?.base === "Dictionary") {
    if (argNodes[0]) pairs.push([argNodes[0], g.args[0]]);
    if (argNodes[1]) pairs.push([argNodes[1], g.args[1]]);
  } else {
    const idx = { Add: 0, Insert: 1, Enqueue: 0, Push: 0 }[method];
    if (idx === undefined || !argNodes[idx]) return false;
    const elem = rts === "string" ? "char" : elemTypeOfTypeText(rts);
    if (!elem) return false;
    pairs.push([argNodes[idx], elem]);
  }
  for (const [argNode, elem] of pairs) {
    // 修正バッチ67（XPARSE-R24-10）：null リテラルは値型の要素へは
    // 変換できない（実 csc CS1503）。従来は型不明として検査を
    // すり抜け、List<int>.Add(null) が受理されていた。参照型・
    // object 要素への null は正当なため、値型要素の場合だけ
    // 不一致として返す。
    if (argNode.k === "literal" && argNode.value === null) {
      if (csIsValueTypeName85(elem)) return true;
      continue;
    }
    let at = exprStaticType(H, argNode, s);
    if (!at && ["literal", "var", "member", "index", "cast"].includes(argNode.k)) {
      try { at = typeOfFn(argNode, s); } catch { at = null; }
    }
    // 修正バッチ70（XPARSE-R27-02）：要素引数位置（Add／Insert／
    // Enqueue／Push／Dictionary.Add／検索系）にも暗黙の定数式変換
    // （int 定数→byte／short 等、範囲内のみ）を届かせる。従来は
    // 型格子だけのため、正当な定数が CS1503 で虚偽拒否されて
    // いた。範囲外の定数と非定数の int は従来どおり不一致。
    // 静的型が解決できない単項符号付きリテラルも、構文的に int
    // 定数式で範囲外なら不一致として返す。
    if (!at) {
      if (csConstExprConvertible(argNode, null, elem) === false) return true;
      // 修正バッチ125（RG-1587 引数面）：静的型が解決できない単項
      // 形（-1／+65／~0 等）は上の定数式変換判定が char を対象外
      // として null を返すため素通りしていた（List<char>.Add(-1)
      // が受理され、実 csc は CS1503）。char 要素への整数定数式は
      // 定数式変換の対象外であり、型が char の定数（(char)65 等）
      // を除いて常に不一致とする。
      const typedA125 = csConstIntTyped(argNode);
      if (typedA125 && elem === "char" && typedA125.t !== "char") return true;
      continue;
    }
    if (!csImplicitConvertible(at, elem) && csConstExprConvertible(argNode, at, elem) !== true) return true;
  }
  return false;
}
// 修正バッチ76（XF1-XSEM-02／UC-CFAM-CS-F1-01／UC-CFAM-CS-F1-05 の
// 是正）：Dictionary.Contains の引数照合。Dictionary の Contains は
// KeyValuePair<K, V> を取る明示インターフェース実装しかなく、通常の
// 要素型照合（advancedElemArgIncompat）では Dictionary.Contains だけ
// が対象外として素通しされ、型不一致引数が False へ具体化していた
// （実 csc は CS1929）。あわせて同メソッドの到達可能形の帰属を実
// csc 8.0.428 の2経路（csc.dll 主経路＋dotnet build 対照経路）実測
// に揃える：
//   1引数・型不一致（int／string／double／Dictionary 等）＝CS1929
//   1引数・null リテラル＝CS1503（KeyValuePair は値型で変換不可。
//     実測で CS1929 でなく CS1503）
//   2引数（型を問わず）＝CS1929（適用可能なオーバーロードが無い。
//     (1, 2) 形と (kvp, kvp) インライン形の双方で実測）
//   0引数・3引数以上は既存の個数照合（CS1501、実測一致）に委ねる。
//   1引数・KeyValuePair 互換（dict.First() の戻り等）は正当形として
//   通す（実 csc は Enumerable.Contains 拡張として受理）。
// 戻り値：{ code, message }＝不一致、null＝判定しない／正当形。
export function advancedDictContainsError(receiverNode, argNodes, s, typeOfFn, callNameFn) {
  if (!receiverNode || !argNodes) return null;
  const H = { typeOf: typeOfFn, callName: callNameFn };
  const rt = exprStaticType(H, receiverNode, s);
  if (!rt) return null;
  const g = parseGenericTypeText(String(rt).replace(/^System\./, ""));
  if (!g || g.base !== "Dictionary") return null;
  const kvp = `KeyValuePair<${g.args[0]}, ${g.args[1]}>`;
  if (argNodes.length === 2)
    return { code: "CS1929", message: `'Contains' は Dictionary の要素型 ${kvp} には適用できません（CS1929：引数 2 個で呼び出せるオーバーロードがありません）` };
  if (argNodes.length !== 1) return null;
  const argNode = argNodes[0];
  if (!argNode) return null;
  if (argNode.k === "literal" && argNode.value === null)
    return { code: "CS1503", message: `引数を ${kvp} へ変換できません（CS1503）` };
  let at = exprStaticType(H, argNode, s);
  if (!at && ["literal", "var", "member", "index", "cast"].includes(argNode.k)) {
    try { at = typeOfFn(argNode, s); } catch { at = null; }
  }
  if (!at) {
    if (csConstExprConvertible(argNode, null, kvp) === false)
      return { code: "CS1929", message: `'Contains' は Dictionary の要素型 ${kvp} には適用できません（CS1929）` };
    return null;
  }
  const norm = (x) => String(x).replace(/^System\.Collections\.Generic\./, "").replace(/^System\./, "").replace(/\s+/g, "");
  if (norm(at) === norm(kvp)) return null;
  if (csImplicitConvertible(at, kvp)) return null;
  return { code: "CS1929", message: `'Contains' は Dictionary の要素型 ${kvp} には適用できません（CS1929）` };
}
// c-family のメンバー読み取り（未確定値へのプロパティ参照）から使う。
// 戻り値："ok"＝実在するプロパティ、"missing"＝その型に無い、
// null＝型が特定できず判定しない（従来どおり伝播させる）。
export function advancedUnknownMemberVerdict(typeName, memberName) {
  const raw = String(typeName || "").replace(/^System\./, "");
  const base = raw.toLowerCase();
  if (["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double", "bool", "boolean"].includes(base))
    return "missing";
  // 修正バッチ62：配列・コレクション・StringBuilder のプロパティ
  // 判定も値非依存に行う（式位置の派生レシーバの判定に使う）。
  if (raw.endsWith("[]"))
    return ["Length", "LongLength", "Rank"].includes(memberName) ? "ok" : "missing";
  const g = parseGenericTypeText(raw);
  if (g) {
    if (g.base === "List") return ["Count", "Capacity"].includes(memberName) ? "ok" : "missing";
    if (["HashSet", "Queue", "Stack"].includes(g.base)) return memberName === "Count" ? "ok" : "missing";
    if (g.base === "Dictionary") {
      if (memberName === "Count") return "ok";
      if (["Keys", "Values", "Comparer"].includes(memberName)) return null;
      return "missing";
    }
    if (g.base === "KeyValuePair") return ["Key", "Value"].includes(memberName) ? "ok" : "missing";
    if (g.base === "KeyCollection" || g.base === "ValueCollection") return memberName === "Count" ? "ok" : "missing";
    if (g.base === "ReadOnlyCollection") return memberName === "Count" ? "ok" : "missing";
    // 修正バッチ65（統合件1）：ToLookup の戻り型のメンバー判定。
    if (g.base === "Lookup") return memberName === "Count" ? "ok" : "missing";
    if (g.base === "Grouping") return ["Key", "Count"].includes(memberName) ? "ok" : "missing";
    if (g.base === "IEnumerable") return "missing";
    if (g.base === "IReadOnlyList" || g.base === "ICollection" || g.base === "IReadOnlyCollection") return memberName === "Count" ? "ok" : "missing";
    return null;
  }
  if (base === "stringbuilder" || base === "text.stringbuilder")
    return ["Length", "Capacity"].includes(memberName) ? "ok" : "missing";
  const props = UNKNOWN_RECEIVER_PROPS[base];
  if (!props) return null;
  return props.has(memberName) ? "ok" : "missing";
}
function validateUnknownReceiverCall(H, receiverNode, method, values, s, fail, unsupported, isStringReceiver) {
  // 静的型が確実に分かるレシーバだけを検証対象にする（宣言変数・
  // キャスト・文字列を返す式）。typeOf の int 既定に落ちる形（戻り
  // 型を特定できない呼び出し結果等）で検証すると、LINQ 等の正当な
  // 未確定伝播まで汎用停止へ化けてしまうため、対象外は伝播させる。
  // 修正バッチ62（XSEM-R19-02）：式位置の派生レシーバも、式の形
  // から静的型が構文的に確定する範囲（メンバー・添字・二項・
  // 三項・Parse 等の呼び出し結果）では検証対象に含める。
  // exprStaticType が解決できない形は従来どおり対象外（伝播）。
  const resolvedType = exprStaticType(H, receiverNode, s);
  const gated =
    receiverNode?.k === "var" || receiverNode?.k === "cast" || isStringReceiver || resolvedType !== null;
  if (!gated) return "ok";
  const t = isStringReceiver
    ? "string"
    : String(resolvedType ?? (H.typeOf(receiverNode, s) || "")).replace(/^System\./, "");
  const base = t.toLowerCase();
  // 修正バッチ68（CFAM-CS-R25-01 行き過ぎ側）：要素取得メソッドの
  // 戻り（FirstOrDefault(5) 等）への ToString() は、要素型が解決
  // できている場合に限り未確定として伝播させる。従来は数値要素
  // の戻りが「数値レシーバのメンバーは未収録」という汎用停止へ
  // 落ち、実 csc が受理する正当形を誤帰属で止めていた。
  if (
    method === "ToString" && values.length === 0 &&
    receiverNode?.k === "call" && receiverNode.target?.k === "member" &&
    AGG_ELEMENT_TAKE_METHODS.includes(receiverNode.target.name)
  )
    return "ok";
  // 数値・bool のインスタンスメンバーはモデル未収録であり、具体
  // レシーバでは全て汎用停止になる。未確定でも同じ停止へ委ねる
  // （ToString("ZZZ") のような書式検証以前の問題として扱う）。
  // 修正バッチ78（G05-F3-08）：Equals／ToString の個数・型不正形
  // の帰属と、有効形 ToString() の未確定伝播だけは接続する
  // （従来は数値・StringBuilder とも未接続で、有効形すら汎用
  // 停止に化けていた。文字列レシーバだけ接続済みの非対称）。
  // 実 Roslyn csc 8.0.428 実測：Equals は 0個＝CS1501、2個＝
  // CS0176、3個以上＝CS1501。ToString は数値型で 3個以上＝
  // CS1501、1引数の非変換形＝CS1503、1引数 null＝CS0121
  // （string／IFormatProvider の曖昧）、2引数の非変換形＝
  // CS1503。bool の ToString は実在形が ()／(IFormatProvider)
  // のみで、1引数の非変換形＝CS1503、2個以上＝CS1501。
  // Equals の1引数形は具体側（primitiveInstance）も汎用停止で、
  // fix62 のピン（(n + 1).Equals(3) の汎用停止）とも一致する
  // ため従来どおり "stop" に委ねる。
  if (["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "float", "double", "bool", "boolean"].includes(base)) {
    const isBoolRecv = base === "bool" || base === "boolean";
    if (method === "Equals") {
      if (values.length === 0)
        fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 2)
        fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
      if (values.length >= 3)
        fail(`'Equals' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return "stop";
    }
    if (method === "ToString") {
      const conc = (i) => (values[i] !== undefined && !isUnk(H, values[i]) ? values[i] : undefined);
      const isProvVal = (i) => values[i]?.__adv === "CultureInfo";
      if (isBoolRecv) {
        if (values.length >= 2)
          fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
        if (values.length === 1) {
          const c0 = conc(0);
          if (c0 !== undefined && c0 !== null && !isProvVal(0))
            fail(`引数を 'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
        }
        return "ok";
      }
      if (values.length >= 3)
        fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 1) {
        const c0 = conc(0);
        if (c0 === null)
          fail(`'ToString' の呼び出しが 'ToString(string)' と 'ToString(IFormatProvider)' の間で曖昧です（CS0121）`, "CompileError");
        if (c0 !== undefined && typeof c0 !== "string" && !isProvVal(0))
          fail(`引数を 'string'／'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
        // 書式文字列引数の形は G05-F3-08 の是正範囲外であり、
        // 未確定数値レシーバの書式検証は従来の汎用停止表面
        // （R20-01(a)／B65 統合件1 のピン）を維持する。
        if (typeof c0 === "string") return "stop";
      }
      if (values.length === 2) {
        const c0 = conc(0), c1 = conc(1);
        if (c0 !== undefined && c1 !== undefined) {
          const firstOk = typeof c0 === "string" || c0 === null;
          const secondOk = c1 === null || isProvVal(1);
          if (!firstOk || !secondOk)
            fail(`引数を '(string, IFormatProvider)' へ変換できません（CS1503）`, "CompileError");
        }
      }
      return "ok";
    }
    return "stop";
  }
  // 修正バッチ62：コレクション／配列／StringBuilder 型のレシーバ
  // （変数・式位置とも）はコレクション検証表で存在・引数個数を
  // 検証する（XSEM-R19-01 のスカラー未確定経由の表面）。
  const collKind = unknownCollKindOf(t);
  if (collKind)
    return validateUnknownCollCall(collKind, method, values.length, unsupported) === "stop" ? "stop" : "ok";
  // 修正バッチ63（XSEM-R20-02）：KeyValuePair レシーバのメソッドは
  // 実在集合（ToString／Equals／GetHashCode／Deconstruct）だけが
  // 通り、それ以外は具体レシーバと同じ汎用停止にする。従来は型が
  // 解決されず検証表にも無いため全て伝播していた。
  if (parseGenericTypeText(t)?.base === "KeyValuePair") {
    if (method === "ToString") return values.length === 0 ? "ok" : "stop";
    if (method === "Equals") return values.length === 1 ? "ok" : "stop";
    if (method === "GetHashCode") return "stop";
    return "stop";
  }
  // 修正バッチ65（統合件1）：Lookup／Grouping レシーバ（ToLookup
  // の戻りとその要素）も検証対象にする。LINQ 拡張と Object の
  // メソッド以外は具体レシーバと同じ汎用停止へ委ねる。
  if (["Lookup", "Grouping"].includes(parseGenericTypeText(t)?.base)) {
    if (method === "ToString") return values.length === 0 ? "ok" : "stop";
    if (method === "Equals") return values.length === 1 ? "ok" : "stop";
    if (
      LINQ_LAMBDA_METHODS.includes(method) ||
      ["Count", "LongCount", "Sum", "Average", "Min", "Max", "Any", "All", "First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAt", "ElementAtOrDefault", "Contains", "Skip", "Take", "Distinct", "Reverse", "ToArray", "ToList", "Concat", "Union", "Intersect", "Except", "SequenceEqual", "Cast", "OfType", "ToDictionary", "ToLookup", "DefaultIfEmpty"].includes(method)
    )
      return "ok";
    return "stop";
  }
  // 修正バッチ79（CS-01）：Trim／TrimStart／TrimEnd の params
  // char[] 形（2個以上の char 引数）は実在オーバーロードであり、
  // 実 Roslyn csc 8.0.428 は全形を受理する（Trim('x','y') 等を
  // 実測）。従来は検証表 Trim [0, 1] の個数照合で汎用停止に落ち
  // ていた。引数の型不正（int 混在等）は静的照合
  // （advancedLinqOverloadError の Trim 分岐）が CS1503 で先に止
  // めるため、ここでは char らしい値（1文字の文字列・char 型の
  // 数値表現・未確定値）の並びだけを通す。
  if (base === "string" && ["Trim", "TrimStart", "TrimEnd"].includes(method) && values.length >= 2) {
    const allCharLike = values.every(
      (v) => isUnk(H, v) || (typeof v === "string" && v.length === 1) || typeof v === "number",
    );
    if (allCharLike) return "ok";
  }
  // 修正バッチ79（CS-04／CS-05）：decimal／DateTime／TimeSpan／
  // char の未確定レシーバでも ToString の帰属を接続する。従来は
  // 検証表の個数だけで判定され、ToString(1, 2) が汎用停止、
  // decimal の ToString(1) が誤受理になっていた（バッチ78で接続
  // した int／double／bool／long との非対称）。実 Roslyn csc
  // 8.0.428 実測：decimal／DateTime／TimeSpan の実在形は ()／
  // (string)／(IFormatProvider)／(string, IFormatProvider) で、
  // 1引数の非変換形と2引数の非変換ペアは CS1503、1引数 null は
  // CS0121、3引数以上は CS1501。char の実在形は ()／
  // (IFormatProvider) のみで、2引数以上は CS1501、1引数の非変換
  // 形は CS1503、null は受理。書式文字列・プロバイダ形と未確定
  // 引数は従来どおり検証表側（書式検証を含む）へ委ねる。
  if (method === "ToString" && ["decimal", "datetime", "timespan", "char"].includes(base)) {
    const concV = (i) => (values[i] !== undefined && !isUnk(H, values[i]) ? values[i] : undefined);
    const isProvV = (i) => values[i]?.__adv === "CultureInfo";
    if (base === "char") {
      if (values.length >= 2)
        fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 1) {
        const c0 = concV(0);
        if (c0 !== undefined && c0 !== null && !isProvV(0))
          fail(`引数を 'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
      }
      return "ok";
    }
    if (values.length >= 3)
      fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (values.length === 2) {
      const c0 = concV(0), c1 = concV(1);
      if (c0 !== undefined && c1 !== undefined) {
        const firstOk = typeof c0 === "string" || c0 === null;
        const secondOk = c1 === null || isProvV(1);
        if (!firstOk || !secondOk)
          fail(`引数を '(string, IFormatProvider)' へ変換できません（CS1503）`, "CompileError");
      }
      return "ok";
    }
    if (values.length === 1) {
      const c0 = concV(0);
      // 修正バッチ80（CFAM-CS N1）：TimeSpan には ToString(IFormatProvider)
      // の1引数オーバーロードが実在しない（実在は ()／(string)／
      // (string, IFormatProvider)。実 Roslyn csc 8.0.428 実測）。
      // そのため null は ToString(string) へ一意に解決して受理され
      // （CS0121 にならない）、IFormatProvider 単独形は CS1503。
      // DateTime／decimal は従来どおり同格子（null＝CS0121、
      // プロバイダ受理）を維持する。
      if (base === "timespan" && isProvV(0))
        fail(`引数を 'string' へ変換できません（CS1503：TimeSpan.ToString に IFormatProvider 単独のオーバーロードはありません）`, "CompileError");
      if (c0 === null && base !== "timespan")
        fail(`'ToString' の呼び出しが 'ToString(string)' と 'ToString(IFormatProvider)' の間で曖昧です（CS0121）`, "CompileError");
      if (c0 !== undefined && c0 !== null && typeof c0 !== "string" && !isProvV(0))
        fail(`引数を 'string'／'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
      // 書式文字列／プロバイダ／未確定引数は検証表側へ委ねる。
    }
    if (values.length === 0) return "ok";
  }
  // 修正バッチ80（CFAM-CS N2／G05-F5-04）：decimal／DateTime／
  // TimeSpan／char の未確定レシーバでは、ToString 以外のメソッド側
  // 帰属が未接続で、検証表の個数不一致が全て汎用停止（「この関数
  // は説明に対応していません」）に化けていた。対象範囲は
  // UNKNOWN_RECEIVER_METHODS の当該4型に載るメソッド全体とし、
  // 実 Roslyn csc 8.0.428 実測の帰属へ接続する：Equals は
  // 0個＝CS1501／2個＝CS0176（静的 Object.Equals へのインスタンス
  // 経由）／3個以上＝CS1501（数値・bool の接続済み格子と同一）。
  // Equals 以外（Add／AddDays 等の Add 系、Subtract、CompareTo、
  // Negate／Duration、ToLongDateString 等）は、実在個数を超過する
  // 形を CS1501 とする（AddDays(1, 2)／CompareTo(1, 2)／
  // ToLongDateString(1) を実測）。不足形は実 csc で CS7036 と
  // CS1501 が混在するため従来の汎用停止に委ね、対象外とする。
  if (["decimal", "datetime", "timespan", "char"].includes(base)) {
    if (method === "Equals") {
      if (values.length === 0)
        fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 2)
        fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
      if (values.length >= 3)
        fail(`'Equals' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return "ok";
    }
    const counts0 = UNKNOWN_RECEIVER_METHODS[base]?.[method];
    if (counts0 && method !== "ToString" && !counts0.includes(values.length) && values.length > Math.max(...counts0))
      fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
  }
  const table = UNKNOWN_RECEIVER_METHODS[base];
  if (!table) return "ok";
  // string レシーバの LINQ 拡張メソッドは具体レシーバでも受理され
  // る（enumerableCall へ委譲）ため、存在検証の対象外として伝播
  // させる（引数側の検証は従来どおり各ハンドラの範囲）。
  if (base === "string" && LINQ_LAMBDA_METHODS.includes(method)) return "ok";
  if (["Count", "Any", "All", "First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "Sum", "Average", "Min", "Max", "Contains", "ElementAt", "ElementAtOrDefault", "Skip", "Take", "Distinct", "Reverse", "ToArray", "ToList", "Concat", "Union", "Intersect", "Except", "SequenceEqual", "Cast", "OfType", "ToDictionary", "ToLookup", "DefaultIfEmpty"].includes(method) && base === "string") return "ok";
  if (method === "GetType") unsupported("GetType（型オブジェクト）");
  if (method === "GetHashCode") return "stop";
  const counts = table[method];
  if (!counts) {
    // 統合裁定（修正バッチ61）：string レシーバについては、モデルに
    // 収録の無いメソッド名の存在判定を行わない。未確定文字列への
    // 未収録名の呼び出しを不透明な派生未確定として伝播させる挙動は
    // R13-02／RG-890（修正バッチ56）以来の相関検証の基盤であり、
    // 存在判定を入れるとその基盤ごと壊れる。監査 R18-03 の実証
    // ケース（int レシーバの不存在メンバー、string の収録メンバー
    // の引数個数過剰、ToString の書式）は全て本裁定でも停止する。
    // 収録メンバーの個数・書式の検証は従来どおり行う。
    if (base === "string") return "ok";
    return "stop";
  }
  if (!counts.includes(values.length)) return "stop";
  // ToString(書式) の書式指定は値に依存しないため、書式文字列が
  // 具体的に与えられていれば具体レシーバと同じ検証を通す
  // （R17-03 の Format 経路是正と同根のインスタンス表面）。
  if (method === "ToString" && values.length === 1 && typeof values[0] === "string")
    validateFormatSpecForUnknown(H, values[0], t, fail);
  return "ok";
}

// === 修正バッチ62（XSEM-R19-01／CFAM-CS-R19-01(α)／XSEM-R19-03）：
// 状態が未確定のコレクション／内容が未確定の StringBuilder の
// レシーバに対する値非依存検証 ===
// バッチ61の是正（validateUnknownReceiverCall）は型付きスカラー
// 変数レシーバの経路にだけ結線されており、実体が未知オブジェク
// トとして保持されるコレクション実体（個数未確定の List／
// HashSet／Queue／Stack、未知キーを含む Dictionary、辞書ビュー、
// 未確定配列）と StringBuilder（内容未確定）では、各ハンドラ冒頭
// の __unkColl／__unk 早期返却がメンバー存在・引数個数の検証より
// 先に未確定を返し、検証が全面素通しになっていた（実 csc
// 8.0.428：存在しないメンバーは CS1061、引数個数の不一致は
// CS1501／CS7036 で、いずれも値に依存しないコンパイル時検証）。
// 本表は具体レシーバ側ハンドラの受理範囲（実測マトリクス）と
// 実 C# のオーバーロードに一致させる。具体側が個数を検査せず
// 受理する表面（コレクションの Contains／ToString／Equals）は
// 未確定側も同じく受理し、具体側が汎用停止／未対応停止になる形
// だけを止める。Clear／TrimExcess と List／Queue／Stack の
// ToArray は、修正バッチ72で具体側も個数検証するようになった
// ため、未確定側も正本表（VOID_INSTANCE_COUNTS）／実在形で
// 検証する（XSEM-R29-01／02／04）。
// LINQ 拡張メソッドは、引数なしオーバーロードしか無いもの
// （Average／Min／Max／Distinct／Reverse／AsEnumerable）は具体側
// enumerableCall の noPredArg と同じ未対応停止、1引数のものは
// 個数検証、それ以外（ラムダ系・述語付き集計）は従来どおり伝播
// させる（ラムダの形の検証は具体側でもラムダ値に対して行われる
// もので、未確定コレクションでは従来の伝播を維持する）。
// 修正バッチ72（XSEM-R29-02／03）：本表を export し、内容そのものを
// 実 csc リフレクション由来の独立リストと全数突合する完全性検証
// （tests/fix72-xsem.test.js）の対象にした。あわせて実在形とずれ
// ていた行を是正した（いずれも実 csc 8.0.428 リフレクション全数
// 列挙で実測）：
//   List.BinarySearch [1,2,3]→[1,2,4]（3引数形は実在せず CS7036、
//     4引数形が実在）／List.TrueForAll "min1"→[1]／Array.GetValue
//     "min1"→[1,2,3]／Array.SetValue "min2"→[2,3,4]／
//     ReadOnlyCollection.IndexOf [1,2,3]→[1]・CopyTo [1,2,3]→[2]
//     （UC-XSEM-R29-01 の確定分。具体ハンドラの受理範囲とも一致）。
//   CopyTo 行は void 正本表 VOID_INSTANCE_COUNTS から機械的に導出
//   する（手列挙に戻さないこと。バッチ71で是正された正本側の個数
//   [List 1,2,4／HashSet 1,2,3] が本表へ自動的に届く）。
//   ToArray は具体側ハンドラがバッチ72で個数検証するようになった
//   ため "any" を廃し [0] に揃える。
//   StringBuilder.CopyTo の実在形は [3,4] だが 3 引数形は Span 形
//   でアプリのモデル外（具体側も 4 引数のみ実装）であり、
//   AppendLine の実在形 [0,1,2] の 2 引数形は補間ハンドラ形で
//   モデル外（具体側も汎用停止）のため、本表では従来値を維持する
//   （独立リスト側でもアプリ例外として明記する）。
export const UNKNOWN_COLL_METHODS = {
  List: { Add: [1], AddRange: [1], Insert: [2], InsertRange: [2], Remove: [1], RemoveAt: [1], RemoveRange: [2], RemoveAll: [1], BinarySearch: [1, 2, 4], IndexOf: [1, 2, 3], LastIndexOf: [1, 2, 3], GetRange: [2], Exists: [1], Find: [1], FindAll: [1], FindIndex: [1, 2, 3], FindLast: [1], FindLastIndex: [1, 2, 3], ForEach: [1], ConvertAll: [1], AsReadOnly: [0], TrueForAll: [1], Sort: [0, 1, 3], Reverse: [0, 2], CopyTo: VOID_INSTANCE_COUNTS.List.CopyTo, ToArray: [0] },
  HashSet: { Add: [1], Remove: [1], RemoveWhere: [1], UnionWith: [1], IntersectWith: [1], ExceptWith: [1], SymmetricExceptWith: [1], IsSubsetOf: [1], IsProperSubsetOf: [1], IsSupersetOf: [1], IsProperSupersetOf: [1], Overlaps: [1], SetEquals: [1], CopyTo: VOID_INSTANCE_COUNTS.HashSet.CopyTo, TryGetValue: [2] },
  Queue: { Enqueue: [1], Dequeue: [0], Peek: [0], TryDequeue: [1], TryPeek: [1], CopyTo: VOID_INSTANCE_COUNTS.Queue.CopyTo, ToArray: [0] },
  Stack: { Push: [1], Pop: [0], Peek: [0], TryPop: [1], TryPeek: [1], CopyTo: VOID_INSTANCE_COUNTS.Stack.CopyTo, ToArray: [0] },
  Dictionary: { Add: [1, 2], ContainsKey: [1], ContainsValue: [1], Contains: [1], Remove: [1, 2], TryAdd: [2], TryGetValue: [2], GetValueOrDefault: [1, 2], EnsureCapacity: [1] },
  ReadOnlyCollection: { IndexOf: [1], Contains: [1], CopyTo: [2] },
  Array: { Clone: [0], CopyTo: [2], GetLength: [1], GetUpperBound: [1], GetLowerBound: [1], GetValue: [1, 2, 3], SetValue: [2, 3, 4] },
  StringBuilder: { Append: [1, 2, 3], AppendLine: [0, 1], AppendJoin: [2], Insert: [2, 3, 4], Remove: [2], Replace: [2, 4], Clear: [0], CopyTo: [4], ToString: [0, 2], EnsureCapacity: [1], Equals: [1] },
};
const LINQ_ZERO_ARG_METHODS = ["Average", "Min", "Max", "Distinct", "Reverse", "AsEnumerable"];
const LINQ_ONE_ARG_METHODS = ["Skip", "Take", "Concat", "Union", "Intersect", "Except", "SequenceEqual", "ElementAt", "Append", "Prepend"];
const LINQ_ANY_ARG_METHODS = [...LINQ_LAMBDA_METHODS, "Count", "LongCount", "Sum", "Any", "All", "First", "FirstOrDefault", "Last", "LastOrDefault", "Single", "SingleOrDefault", "ElementAtOrDefault", "ToArray", "ToList", "ToHashSet", "ToDictionary", "ToLookup", "Cast", "OfType", "DefaultIfEmpty"];
// 戻り値："ok"＝検証通過（未確定として伝播してよい）、"stop"＝
// 具体レシーバでも汎用停止になる形（呼び出し側は戻り null で委ね
// る）。GetType／GetHashCode と引数付き LINQ は具体側と同じ
// 未対応停止を unsupported 経由で発火させる。
function validateUnknownCollCall(kind, method, count, unsupported) {
  if (method === "GetType") unsupported("GetType（型オブジェクト）");
  if (method === "GetHashCode")
    unsupported(kind === "Array" ? "GetHashCode（配列の同一性ハッシュはモデル化できません）" : "GetHashCode（同一性ハッシュはモデル化できません）");
  if (kind !== "StringBuilder") {
    // 具体側ハンドラが個数を検査しない表面は未確定側も受理する。
    if (method === "ToString" || method === "Equals") return "ok";
    // 修正バッチ72（XSEM-R29-01 の未確定側）：Clear／TrimExcess は
    // 具体側ハンドラが正本 VOID_INSTANCE_COUNTS で検証するように
    // なったため、未確定側も同表から機械的に個数を引いて検証する
    // （従来は無条件に受理し、実在しない形が素通しになっていた）。
    // VOID 表に無い種別（Array／ReadOnlyCollection）は従来どおり
    // 受理する。
    if (method === "Clear" || method === "TrimExcess") {
      const vc = VOID_INSTANCE_COUNTS[kind]?.[method];
      if (vc) return vc.includes(count) ? "ok" : "stop";
      return "ok";
    }
    if (method === "Contains" && ["List", "HashSet", "Queue", "Stack"].includes(kind)) return "ok";
  }
  const counts = UNKNOWN_COLL_METHODS[kind]?.[method];
  if (counts !== undefined) {
    if (counts === "any") return "ok";
    if (counts === "min1") return count >= 1 ? "ok" : "stop";
    if (counts === "min2") return count >= 2 ? "ok" : "stop";
    return counts.includes(count) ? "ok" : "stop";
  }
  if (kind === "StringBuilder") {
    // AppendFormat は (書式, 対象...) の可変長であり、書式検証は
    // 呼び出し側（sbInstance の __unk 冒頭）が別途行う。
    if (method === "AppendFormat") return count >= 1 ? "ok" : "stop";
    return "stop";
  }
  if (LINQ_ZERO_ARG_METHODS.includes(method)) {
    if (count === 0) return "ok";
    unsupported(`Enumerable.${method} の引数付きオーバーロード`);
  }
  if (LINQ_ONE_ARG_METHODS.includes(method)) return count === 1 ? "ok" : "stop";
  if (LINQ_ANY_ARG_METHODS.includes(method)) return "ok";
  return "stop";
}
// レシーバ種別名（__adv／型文字列）から検証種別への対応。
function unknownCollKindOf(advOrType) {
  const t = String(advOrType || "");
  if (t === "List" || t === "HashSet" || t === "Queue" || t === "Stack" || t === "Dictionary" || t === "StringBuilder") return t;
  if (t.endsWith("[]")) return "Array";
  const gm = t.replace(/^System\.Collections\.Generic\./, "").match(/^([A-Za-z]+)\s*</);
  if (gm && ["List", "HashSet", "Queue", "Stack", "Dictionary", "ReadOnlyCollection"].includes(gm[1])) return gm[1];
  if (/^(System\.)?Text\.StringBuilder$/.test(t) || t === "StringBuilder") return "StringBuilder";
  return null;
}

// ================= インスタンスディスパッチ =================
function dispatchInstance(receiver, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { s } = ctx;
  // XPATH-R17-01（修正バッチ60）：レシーバが「文字列を返す呼び出し式」
  // の場合、typeOf は呼び出し結果型を int 既定へ落とすため、レシーバ
  // 式の形からも文字列かどうかを判定する。従来はこの判定に落ちた
  // 経路（Concat／Join の結果や入れ子の Substring、ToString() の結果を
  // レシーバとする Substring）では検証と __subBase の付与が丸ごと
  // 届かず、長さ導出が途切れていた。文字列を返すメソッドの集合は
  // 実 C# の API の戻り型どおり（c-family の csCallTypeStrOf と同じ）。
  const receiverIsString = (node, depth = 0) => {
    if (!node || depth > 8) return false;
    if (H.typeOf(node, s) === "string") return true;
    if (node.k === "call" && node.target?.k === "member") {
      const m = node.target.name;
      const inner = node.target.target;
      if (m === "ToString") return true;
      if (inner?.k === "var" && (inner.name === "string" || inner.name === "String"))
        return ["Concat", "Join", "Format", "Copy", "Intern"].includes(m);
      if (["Substring", "Replace", "ToUpper", "ToLower", "ToUpperInvariant", "ToLowerInvariant", "Trim", "TrimStart", "TrimEnd", "Insert", "Remove", "PadLeft", "PadRight", "Normalize"].includes(m))
        return receiverIsString(inner, depth + 1);
    }
    return false;
  };
  if (receiver === null || receiver === undefined) {
    // 静的型名でない変数の null に対する呼び出しは NullReferenceException。
    fail("null参照です", "NullReferenceException");
  }
  if (isUnk(H, receiver)) {
    // 修正バッチ57：CopyTo は void 系だが、コピー先側の範囲検証は
    // レシーバの値に依存しないため、未対応で止める前に行う。
    if (method === "CopyTo" && receiverIsString(receiverNode))
      unknownReceiverString(method, ctx.values ?? [], env);
    // 修正バッチ61（XSEM-R18-03）：値に依存しない検証（メンバー
    // 存在・引数個数・書式指定）を、未確定を理由に落とさず具体
    // レシーバと同じく発火させる。"stop" の形は戻り null で具体
    // レシーバと同じ汎用停止（この関数は説明に対応していません）
    // へ委ねる。
    if (validateUnknownReceiverCall(H, receiverNode, method, ctx.values ?? [], s, fail, unsupported, receiverIsString(receiverNode)) === "stop")
      return null;
    // 修正バッチ69（XSEM-R26-02）：ForEach も void 系に含める。未確定
    // 値そのものがレシーバの場合（Select(...).ToList() の戻り等）も、
    // Sort／Clear 等と同じく void 結果を未確定値として返さない。
    // 修正バッチ70（XSEM-R27-02）：一覧は正本 VOID_INSTANCE_METHODS
    // から導出した UNKNOWN_RECEIVER_VOID_METHODS を使う。従来の手
    // 列挙には List／HashSet の範囲系9メソッド（AddRange／
    // InsertRange／RemoveRange／TrimExcess／UnionWith／
    // IntersectWith／ExceptWith／SymmetricExceptWith／TrimExcess）が
    // 無く、条件系位置で存在しない分岐パスが捏造されていた
    // （実 csc は CS0029）。
    if (UNKNOWN_RECEIVER_VOID_METHODS.includes(method)) fail(`未確定の対象への ${method} は未対応です`, "未対応");
    // XPATH-R11-02 是正（バッチ54）：結果の同一性にメソッド名（source）
    // とレシーバだけでなく全引数も含める。従来はレシーバだけだった
    // ため、Substring(0,1) と Substring(1,1)、IndexOf("a") と
    // IndexOf("b") 等の引数違いの呼び出しが同一視され、同時成立パス
    // の欠落と虚偽相関が生じていた（H.unknown 本体はバッチ53で是正
    // 済みだが、この早期返却経路は derivedUnknown を直接使っており
    // 引数が落ちていた）。同一引数の繰り返しは同一の同一性になり
    // 相関を維持する。配列引数（char[] 等）は内容の要約を同一性に
    // 入れる：配列リテラルは評価ごとに別オブジェクトになるため、
    // オブジェクト同一性のままでは同一内容の繰り返しまで別値に
    // 化けてしまう（要素が未確定値ならその同一性がそのまま入る）。
    // CFAM-CS-R12-01 是正（バッチ55）：バッチ54の要約は「100要素
    // までは要素展開、超過分はオブジェクト同一性」という要素数
    // 境界を持ち、101要素以上で同一内容の繰り返しの相関が失われ
    // 実在しないパスを返していた。要素数で挙動が変わる境界自体が
    // 欠陥であるため、要素数によらない内容要約（全要素の同一性を
    // 流し読みする二重ハッシュ＋要素数）へ一本化する。要約は
    // 長さ有界であり、巨大配列でも同一性キーが膨らまない。
    const argsForId = [];
    for (const v of ctx.values ?? []) {
      if (Array.isArray(v)) argsForId.push(arrayArgIdentitySummary(v));
      else argsForId.push(v);
    }
    // 修正バッチ57：未確定レシーバでも、値に依存しない検証と
    // レシーバ非依存の結果の畳み込みは具体レシーバと同じく行う
    // （文字列型のレシーバに限る）。
    // XPATH-R17-01（修正バッチ60）：レシーバ判定は receiverIsString
    // （呼び出し式レシーバの形も見る）へ広げた。
    if (receiverIsString(receiverNode)) {
      const folded = unknownReceiverString(method, ctx.values ?? [], env);
      if (folded) return folded;
      // XPATH-R16-02（修正バッチ59）：Substring の結果には、開始位置・
      // 長さが具体的な場合に限り導出情報（__subBase／__subStart／
      // __subLen）を持たせる。.Length の読み取り側（c-family の
      // csDerivedLengthForm）が基底文字列の長さ形式から部分文字列の
      // 長さを導くためで、従来は結果全体から作った無関係なアトムに
      // なり、基底の長さ条件と相関しなかった。検証（負数等）は
      // unknownReceiverString 側で実施済み。
      if (method === "Substring") {
        const vals = ctx.values ?? [];
        const start = vals[0];
        const len = vals.length === 2 ? vals[1] : null;
        if (typeof start === "number" && (vals.length === 1 || typeof len === "number"))
          return {
            value: {
              ...derivedUnknown(`未確定の対象の ${method}`, receiver, ...argsForId),
              __subBase: receiver,
              __subStart: start,
              __subLen: len,
            },
          };
      }
      // 修正バッチ63（UC-XPATH-R20-01 の裁定・是正分）：長さを保存
      // する生産者（ToUpper／ToLower 系と、同長置換の Replace）は
      // 結果の長さがレシーバの長さと同一であるため、Substring の
      // 開始位置0形と同じ導出情報を持たせ、.Length の相関を格納形
      // でも保つ。Replace は置換元・置換先がともに具体文字列で
      // 同長の場合に限る（出現回数に依存せず長さが保存される）。
      // PadLeft／PadRight は結果長が max(幅, L) のクランプ形であり
      // C# 側の線形式（条件精緻化は共有 refineCondition）では表現
      // できないため、候補のまま保持する（理由は統合報告に明記）。
      if (["ToUpper", "ToLower", "ToUpperInvariant", "ToLowerInvariant"].includes(method))
        return {
          value: {
            ...derivedUnknown(`未確定の対象の ${method}`, receiver, ...argsForId),
            __subBase: receiver,
            __subStart: 0,
            __subLen: null,
          },
        };
      if (method === "Replace") {
        const vals = ctx.values ?? [];
        if (
          vals.length === 2 &&
          typeof vals[0] === "string" && typeof vals[1] === "string" &&
          vals[0].length === vals[1].length && vals[0].length > 0
        )
          return {
            value: {
              ...derivedUnknown(`未確定の対象の ${method}`, receiver, ...argsForId),
              __subBase: receiver,
              __subStart: 0,
              __subLen: null,
            },
          };
      }
    }
    return { value: derivedUnknown(`未確定の対象の ${method}`, receiver, ...argsForId) };
  }
  if (typeof receiver === "string") {
    const t = H.typeOf(receiverNode, s);
    if (t === "char") return charInstance(receiver, method, env);
    const strResult = stringInstance(receiver, receiverNode, method, env);
    if (strResult) return strResult;
    // CS-R10-22：string は IEnumerable<char> を実装するため、LINQ
    // 拡張メソッド（Reverse／Where 等）もレシーバとして使える
    // （実 .NET 8.0.428 実測）。String の固有メソッドで処理できな
    // かった場合だけ LINQ へ委譲する。
    return enumerableCall(receiver, receiverNode, method, env, false);
  }
  // 数値・bool のインスタンスメンバーは棚卸しの項目に無いため
  // 正常形は対象外（従来の汎用停止のまま）。ただし Equals／ToString
  // の個数・型不正形の帰属は、修正バッチ76（CFAM-CS-F1-01 の隣接
  // 表面・検証ラウンド検出分）で primitiveInstance に接続した。
  // Char は項目があるため別扱い。
  if (typeof receiver === "number") return primitiveInstance(receiver, receiverNode, method, env);
  if (typeof receiver === "boolean") return primitiveInstance(receiver, receiverNode, method, env);
  if (Array.isArray(receiver)) {
    if (receiver.__adv === "List") return listInstance(receiver, receiverNode, method, env);
    if (receiver.__adv === "HashSet") return hashSetInstance(receiver, receiverNode, method, env);
    // === 拡張フェーズ2 ブロックX7（C#）：生成経路のコレクション ===
    if (receiver.__adv === "Queue") return queueInstance(receiver, receiverNode, method, env);
    if (receiver.__adv === "Stack") return stackInstance(receiver, receiverNode, method, env);
    if (receiver.__adv === "Dictionary") return dictInstance(receiver, receiverNode, method, env);
    const linq = enumerableCall(receiver, receiverNode, method, env, false);
    if (linq) return linq;
    return arrayInstance(receiver, receiverNode, method, env);
  }
  // === 拡張フェーズ2 ブロックX7（C#）：文字列ビルダー等の値 ===
  if (receiver?.__adv === "StringBuilder") return sbInstance(receiver, receiverNode, method, env);
  if (receiver?.__adv === "ReadOnlyList") return readOnlyInstance(receiver, receiverNode, method, env);
  // === 拡張フェーズ3 ブロックY2（C#）：新しい値のインスタンス振り分け ===
  if (receiver?.__adv === "Decimal") return decimalInstance(receiver, method, env);
  if (receiver?.__adv === "Type")
    return objectFallback(receiver, method, env, receiver.FullName);
  if (receiver?.__adv === "CultureInfo")
    return objectFallback(receiver, method, env, receiver.Name);
  if (receiver?.__adv === "Grouping" || receiver?.__adv === "Lookup") {
    const linq = enumerableCall(receiver, receiverNode, method, env, false);
    if (linq) return linq;
    return objectFallback(receiver, method, env, advancedValueText(receiver));
  }
  if (receiver?.__adv === "EnumValue")
    return objectFallback(receiver, method, env, receiver.__name);
  if (receiver?.__adv === "KeyValuePair")
    // R17-02：対の表示は advancedValueText に一元化する（未確定の
    // キー／値を含む場合は未確定値が返り、内部表現を焼き込まない）。
    return objectFallback(receiver, method, env, advancedValueText(receiver));
  if (receiver?.__adv === "DateTime") return dateTimeInstance(receiver, method, env);
  if (receiver?.__adv === "TimeSpan") return timeSpanInstance(receiver, method, env);
  if (receiver?.__class) {
    // 修正バッチ76（CFAM-CS-F1-01）：クラス値レシーバも Object
    // メソッドの個数検証対象に含める（objectFallback と同旨）。
    if (method === "ToString") { collObjMethodArity(fail, method, ctx.values.length); return { value: receiver.__class }; }
    if (method === "Equals") { collObjMethodArity(fail, method, ctx.values.length); return { value: receiver === ctx.values[0] }; }
    if (method === "GetHashCode") unsupported("GetHashCode（オブジェクトの同一性ハッシュはモデル化できません）");
    if (method === "GetType") unsupported("GetType（型オブジェクト）");
    return null;
  }
  return null;
}
function decimalInstance(v, method, env) {
  const { ctx, fail, unsupported } = env;
  const { values } = ctx;
  switch (method) {
    case "ToString": {
      if (values.length === 0) return { value: decToString(v) };
      if (values.length === 1 && typeof values[0] === "string")
        return { value: decFormat(v, values[0], fail, unsupported) };
      unsupported("Decimal.ToString のこのオーバーロード");
      return null;
    }
    // 修正バッチ76（CFAM-CS-F1-01）：decimal の Equals() が False
    // を捏造していた（実 csc は CS1501、Equals(1, 2) は CS0176。
    // 主経路／対照経路の2経路で実測）。ToString は実在の書式／
    // IFormatProvider オーバーロードがあるため対象外。
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: valueEquals(v, values[0]) };
    case "CompareTo": {
      if (values.length !== 1) return null;
      const o = values[0];
      const d = isDecimal(o) ? o
        : typeof o === "number" && Number.isInteger(o) ? makeDecimal(BigInt(o), 0)
        : isInt64Exact(o) ? makeDecimal(o.__big, 0)
        : null;
      if (!d) fail("Decimal.CompareTo の引数は decimal です", "CompileError");
      return { value: decCompare(v, d) };
    }
    case "GetHashCode": unsupported("Decimal.GetHashCode"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
// decimal の G 書式（精度 p ≥ 1）：有効数字 p 桁へ away-from-zero で
// 丸め、丸め後の指数が p 以上または -4 未満なら科学表記、それ以外は
// 固定表記で末尾ゼロを省く（実 .NET 8.0.428 の ja-JP 実測：
// G3 の 12345m は "1.23E+04"、G2 の 125m は "1.3E+02"（同点は
// away。double の half-to-even と異なる）、G5 の 123.4500m は
// "123.45"）。旧実装は精度を無視して decToString を返していた。
function decFormatGeneral(d, p, lower) {
  if (d.__mant === 0n) return "0";
  const neg = d.__mant < 0n;
  let digits = (neg ? -d.__mant : d.__mant).toString();
  let exp = digits.length - 1 - d.__scale;
  if (digits.length > p) {
    const keep = digits.slice(0, p);
    const up = digits[p] >= "5";
    digits = up ? (BigInt(keep) + 1n).toString() : keep;
    if (digits.length > p) { digits = digits.slice(0, p); exp += 1; }
  }
  digits = digits.replace(/0+$/, "") || "0";
  let out;
  if (exp >= p || exp < -4) {
    out = digits.length > 1 ? digits[0] + "." + digits.slice(1) : digits;
    out += (lower ? "e" : "E") + (exp < 0 ? "-" : "+") + String(Math.abs(exp)).padStart(2, "0");
  } else if (exp >= 0) {
    const ip = digits.length > exp + 1 ? digits.slice(0, exp + 1) : digits.padEnd(exp + 1, "0");
    const fp = digits.length > exp + 1 ? digits.slice(exp + 1) : "";
    out = fp ? ip + "." + fp : ip;
  } else {
    out = "0." + "0".repeat(-exp - 1) + digits;
  }
  return (neg ? "-" : "") + out;
}
// Decimal の書式指定（F／N／C／E／G／P／R＋任意の桁数）。丸めは書式化の
// 実測規則（away-from-zero）。F／N／P の既定小数桁は ja-JP の
// NumberDecimalDigits = 3（実 .NET 実測。旧実装は 2 桁だった）。
// 通貨は ja-JP 固定規約（記号 ￥、
// 小数桁 0、負数は -￥…。実測：1234.5m の C は "￥1,235"）。
function decFormat(v, spec, fail, unsupported) {
  const m = /^([A-Za-z])(\d{0,2})$/.exec(spec);
  if (!m) {
    unsupported(`Decimal の書式 '${spec}'`);
    return null;
  }
  const kind = m[1].toUpperCase();
  const digits = m[2] === "" ? null : parseInt(m[2], 10);
  if (kind === "G") {
    if (digits === null) return decToString(v);
    // G0 はスケールを保たず末尾ゼロを省く（実測：123.4500m の G0 は
    // "123.45"。精度なし G は "123.4500" のまま）。
    if (digits === 0) {
      const t = decToString(v);
      return t.includes(".") ? t.replace(/0+$/, "").replace(/\.$/, "") : t;
    }
    return decFormatGeneral(v, digits, m[1] === "g");
  }
  if (kind === "R") return decToString(v);
  if (kind === "F") return decFormatFixed(v, digits ?? 3, false);
  if (kind === "N") return decFormatFixed(v, digits ?? 3, true);
  if (kind === "P") {
    // ×100 は仮数を正確に100倍する（実測：0.1234m は "12.340%"、
    // 123.4567m の P2 は桁区切りつき "12,345.67%"）。
    const scaled = makeDecimal(v.__mant * 100n, v.__scale);
    return decFormatFixed(scaled, digits ?? 3, true) + "%";
  }
  if (kind === "C") {
    const body = decFormatFixed(v, digits ?? 0, true);
    return body.startsWith("-") ? "-￥" + body.slice(1) : "￥" + body;
  }
  if (kind === "E") return decFormatExp(v, digits ?? 6, m[1] === "e");
  unsupported(`Decimal の書式 '${spec}'`);
  return null;
}
// 修正バッチ75（XSEM-R32-02）：コレクションレシーバの Object
// メソッド（ToString／Equals）の個数検証。実 csc 8.0.428 の帰属
// （主経路／対照経路の2経路で実測）：ToString の引数付き形と
// Equals() は CS1501、Equals の 2 引数形は静的 Object.Equals への
// インスタンス経由アクセスとして CS0176。該当すれば fail で止める。
function collObjMethodArity(fail, method, count) {
  if (method === "ToString" && count !== 0)
    fail(`'ToString' に引数 ${count} 個のオーバーロードはありません（CS1501）`, "CompileError");
  if (method === "Equals" && count === 0)
    fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
  if (method === "Equals" && count >= 2)
    fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
}
// 修正バッチ75（XSEM-R32-01）：具体コレクションの Contains の
// 個数検証（0 引数形＝CS7036、超過形＝CS1501。いずれも主経路／
// 対照経路の2経路で実測）。該当すれば fail で止める。
function collContainsArity(fail, count) {
  if (count === 0)
    fail(`'Contains' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
  if (count !== 1)
    fail(`'Contains' に引数 ${count} 個のオーバーロードはありません（CS1501）`, "CompileError");
}
// 修正バッチ76（CFAM-CS-F1-01 の隣接表面・検証ラウンド検出分）：
// 基本型レシーバ（数値各型／bool）の Equals／ToString の個数・型
// 不正形が汎用停止に落ち、実 csc の帰属と一致していなかった。
// 基本型の正常形は棚卸し対象外のため従来どおり汎用停止へ委ね
// （null を返す）、不正形だけを実 csc 8.0.428 の帰属（主経路＝
// csc.dll＋.NET 8.0 リファレンスパック／対照経路＝dotnet build、
// net8.0 の2経路で実測）で止める。実測格子は数値10型（int／long／
// double／float／byte／sbyte／short／ushort／uint／ulong）で同型：
// Equals は 0 個＝CS1501、2 個＝CS0176、3 個以上＝CS1501（1 個は
// object オーバーロードで常時受理）。ToString は実在形が ()／
// (string)／(IFormatProvider)／(string, IFormatProvider) で、
// 1 引数の非変換形＝CS1503、1 引数 null は string と
// IFormatProvider の両義で CS0121、2 引数の非変換形＝CS1503、
// 3 引数以上＝CS1501。bool は実在形が ()／(IFormatProvider) のみ
// で、1 引数の非変換形＝CS1503（null は IFormatProvider へ変換
// でき受理）、2 引数以上＝CS1501。静的型が object のボックス形は
// Object の帰属（collObjMethodArity）に従う。引数の静的型が
// 解決できず値も未確定の形は、誤帰属を避けて従来の停止へ委ねる。
function primitiveInstance(receiver, receiverNode, method, env) {
  const { ctx, H, fail } = env;
  const { args, values, s } = ctx;
  if (method !== "Equals" && method !== "ToString") return null;
  let rt = null;
  try { rt = H.typeOf(receiverNode, s); } catch { rt = null; }
  const rts = rt ? String(rt) : "";
  if (rts === "object" || rts === "Object") {
    collObjMethodArity(fail, method, values.length);
    return null;
  }
  const isBool = typeof receiver === "boolean" || rts === "bool" || rts === "Boolean";
  const count = values.length;
  if (method === "Equals") {
    if (count === 0)
      fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (count === 2)
      fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
    if (count >= 3)
      fail(`'Equals' に引数 ${count} 個のオーバーロードはありません（CS1501）`, "CompileError");
    return null;
  }
  // ToString
  if (count === 0) return null;
  const typeText = (i) => { try { return H.typeOf(args[i], s); } catch { return null; } };
  const isNullArg = (i) => (args[i]?.k === "literal" && args[i].value === null) || typeText(i) === "null";
  const isStringArg = (i) => {
    const t = typeText(i);
    if (t) return t === "string" || t === "String";
    return typeof values[i] === "string";
  };
  const isProviderArg = (i) => {
    const t = typeText(i);
    return values[i]?.__adv === "CultureInfo" || isNullArg(i) ||
      (!!t && (String(t).includes("CultureInfo") || String(t).includes("IFormatProvider") || String(t).includes("NumberFormatInfo")));
  };
  // 未確定でも静的型が解決できる形は型で帰属する（未確定 int の
  // ToString 引数は実 csc でも CS1503）。委ねるのは型が解決
  // できない未確定引数だけ。
  const isUnkArg = (i) => isUnk(H, values[i]) && !typeText(i);
  if (isBool) {
    if (count >= 2)
      fail(`'ToString' に引数 ${count} 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (isProviderArg(0) || isUnkArg(0)) return null;
    fail(`引数を 'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
    return null;
  }
  if (count >= 3)
    fail(`'ToString' に引数 ${count} 個のオーバーロードはありません（CS1501）`, "CompileError");
  if (count === 1) {
    if (isNullArg(0))
      fail(`'ToString' の呼び出しが 'ToString(string)' と 'ToString(IFormatProvider)' の間で曖昧です（CS0121）`, "CompileError");
    if (isStringArg(0) || isProviderArg(0) || isUnkArg(0)) return null;
    fail(`引数を 'string'／'IFormatProvider' へ変換できません（CS1503）`, "CompileError");
    return null;
  }
  // count === 2：実在形は (string, IFormatProvider) のみ
  if (((isStringArg(0) || isNullArg(0)) && isProviderArg(1)) || isUnkArg(0) || isUnkArg(1)) return null;
  fail(`引数を '(string, IFormatProvider)' へ変換できません（CS1503）`, "CompileError");
  return null;
}
function objectFallback(v, method, env, toStringValue) {
  const { ctx, H, fail, unsupported } = env;
  switch (method) {
    // 修正バッチ76（CFAM-CS-F1-01）：Object メソッドフォールバックの
    // 個数検証を非コレクションレシーバへ一般化する。従来は検証が
    // コレクション側に限られ、本経路（Type／CultureInfo／対／
    // グループ化等）では Equals() が False を、Equals(1, 2) が
    // 第1引数との比較結果を捏造していた。実 csc 8.0.428 の帰属
    // （主経路／対照経路の2経路で実測）：Equals() と ToString の
    // 引数付き形は CS1501、Equals の 2 引数形は CS0176。
    case "ToString": collObjMethodArity(fail, method, ctx.values.length); return { value: toStringValue };
    case "Equals": collObjMethodArity(fail, method, ctx.values.length); return { value: valueEquals(v, ctx.values[0]) };
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
function stringInstance(str, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  const anyUnknown = values.some((v) => isUnk(H, v));
  const needStr = (v, what) => {
    if (v === null) fail(`${what} が null です`, "ArgumentNullException");
    if (typeof v !== "string") fail(`${what} は文字列です`, "CompileError");
    return v;
  };
  switch (method) {
    case "ToString": {
      if (values.length === 0) return { value: str };
      // 修正バッチ76：2 引数以上は実 csc CS1501（実測）。1 引数形の
      // 名指し停止は UC-CFAM-CS-F1-02（候補）の現状を維持する。
      if (values.length >= 2)
        fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      unsupported("String.ToString のこのオーバーロード");
      return null;
    }
    case "Equals": {
      // 修正バッチ76（CFAM-CS-F1-04）：string の Equals の個数不正形
      // が汎用停止に落ちていた。実 csc 8.0.428 実測：0 引数＝CS1501、
      // 2 引数形（StringComparison へ変換できない形）＝CS0176（静的
      // Object.Equals へのインスタンス経由）、3 引数形の第3引数が
      // 変換できない形＝CS1503、4 引数以上＝CS1501。リテラル 0／
      // StringComparison 型の形は実在オーバーロードとして名指す。
      if (values.length === 0)
        fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 2) {
        let t2 = null;
        try { t2 = H.typeOf(args[1], s); } catch { t2 = null; }
        // メンバーアクセス形（StringComparison.OrdinalIgnoreCase
        // 等）は静的型が解決できないため構文でも判定する（conv-r8
        // R8-7 の名指し停止ピンを維持）。変換不能が型・値から確定
        // する形だけ CS0176 で止め、未確定の引数は伝播させる。
        const cmpOk = (args[1]?.k === "literal" && args[1].value === 0) || args[1]?.k === "member" || (!!t2 && String(t2).includes("StringComparison"));
        if (cmpOk) { unsupported("String.Equals のこのオーバーロード（StringComparison 指定）"); return null; }
        if (values[1] === null) return null;
        if (isUnk(H, values[1]) && !t2) return { value: H.unknown("未確定の引数を含む比較") };
        fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
      }
      if (values.length === 3) {
        let t3 = null;
        try { t3 = H.typeOf(args[2], s); } catch { t3 = null; }
        const cmpOk = (args[2]?.k === "literal" && args[2].value === 0) || args[2]?.k === "member" || (!!t3 && String(t3).includes("StringComparison"));
        if (cmpOk) { unsupported("String.Equals のこのオーバーロード（StringComparison 指定）"); return null; }
        if (values[2] === null) return null;
        if (isUnk(H, values[2]) && !t3) return { value: H.unknown("未確定の引数を含む比較") };
        fail(`引数を 'StringComparison' へ変換できません（CS1503）`, "CompileError");
      }
      if (values.length >= 4)
        fail(`'Equals' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (anyUnknown) return { value: H.unknown("未確定の文字列との比較") };
      return { value: str === values[0] };
    }
    case "GetHashCode":
      unsupported("String.GetHashCode（.NET ではプロセスごとにランダム化されるため再現できません）");
      return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    case "Clone": if (values.length === 0) return { value: str }; fail(`'Clone' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError"); return null;
    case "CompareTo": {
      // 修正バッチ76：個数不一致は実測で全形 CS1501。
      if (values.length !== 1) fail(`'CompareTo' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const v = values[0];
      // XSEM-R13-03（修正バッチ56）：未確定の引数は型停止にせず未確定を
      // 伝播させる（Equals／Compare／Concat と統一）。具体的な誤型引数
      // への名指し停止は従来どおり維持する。
      if (isUnk(H, v)) return { value: H.unknown("未確定の文字列との比較") };
      if (v === null) return { value: 1 };
      if (typeof v !== "string") fail("String.CompareTo の引数は文字列です", "CompileError");
      return { value: cultureCompare(str, v) };
    }
    case "Contains": {
      if (values.length !== 1) return null;
      // XSEM-R13-03：未確定の文字列引数を needStr の型停止より先に伝播
      // させる（従来は anyUnknown の検査が needStr の後ろにあり、未確定
      // 引数が「引数 は文字列です」の虚偽原因で停止していた）。
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の値を含む検索") };
      const v = needStr(values[0], "String.Contains の引数");
      return { value: str.includes(v) };
    }
    case "StartsWith": case "EndsWith": {
      if (values.length !== 1) return null;
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の値を含む検索") };
      const v = needStr(values[0], `String.${method} の引数`);
      return { value: method === "StartsWith" ? str.startsWith(v) : str.endsWith(v) };
    }
    case "IndexOf": case "LastIndexOf": {
      if (values.length < 1 || values.length > 3) return null;
      // XSEM-R13-02／03（修正バッチ56）：未確定の引数（検索文字列・開始
      // 位置・個数）を 0 等に具体化せず未確定を伝播させる。具体的に
      // 与えられた開始位置・個数の範囲違反は従来どおり名指しで止める。
      if (anyUnknown) {
        const startC = values.length >= 2 && !isUnk(H, values[1]) ? values[1] : null;
        if (startC !== null && typeof startC === "number" && (startC < 0 || startC > str.length))
          fail(`String.${method} の開始位置が範囲外です`, "ArgumentOutOfRangeException");
        const countC = values.length === 3 && !isUnk(H, values[2]) ? values[2] : null;
        if (countC !== null && typeof countC === "number" && countC < 0)
          fail(`String.${method} の範囲が文字列の範囲外です`, "ArgumentOutOfRangeException");
        return { value: H.unknown("未確定の引数を含む検索") };
      }
      const v = needStr(values[0], `String.${method} の引数`);
      if (method === "IndexOf") {
        const start = values.length >= 2 ? values[1] : 0;
        if (start < 0 || start > str.length) fail("String.IndexOf の開始位置が範囲外です", "ArgumentOutOfRangeException");
        if (values.length === 3) {
          const count = values[2];
          if (count < 0 || start + count > str.length) fail("String.IndexOf の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
          if (v === "") return { value: start };
          const idx = str.slice(start, start + count).indexOf(v);
          return { value: idx < 0 ? -1 : start + idx };
        }
        if (v === "") return { value: start };
        return { value: str.indexOf(v, start) };
      }
      if (values.length === 1) return { value: str.lastIndexOf(v) };
      const start = values[1];
      if (start < 0 || start > str.length) fail("String.LastIndexOf の開始位置が範囲外です", "ArgumentOutOfRangeException");
      if (values.length === 3) {
        const count = values[2];
        if (count < 0 || start - count + 1 < 0 && str.length > 0) fail("String.LastIndexOf の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        if (v === "") return { value: Math.min(start, str.length - 1) < 0 ? 0 : Math.min(start, str.length) };
        const segEnd = start + 1;
        const segStart = Math.max(0, start - count + 1);
        const idx = str.slice(segStart, segEnd).lastIndexOf(v);
        return { value: idx < 0 ? -1 : segStart + idx };
      }
      if (v === "") return { value: Math.min(start, str.length) };
      return { value: str.slice(0, start + 1).lastIndexOf(v) };
    }
    case "IndexOfAny": case "LastIndexOfAny": {
      if (values.length < 1 || values.length > 3) return null;
      const set = values[0];
      if (set === null) fail("検索文字の配列が null です", "ArgumentNullException");
      // XSEM-R13-02（修正バッチ56）：未確定の検索文字配列・開始位置・
      // 個数を具体化せず未確定を伝播させる（未確定の配列は char[] で
      // ないという虚偽原因で止めない）。
      if (anyUnknown) return { value: H.unknown("未確定の引数を含む検索") };
      if (!Array.isArray(set)) fail(`${method} の引数は char[] です`, "CompileError");
      const chars = set.map((c) => (typeof c === "string" ? c : String.fromCharCode(c)));
      const start = values.length >= 2 ? values[1] : (method === "IndexOfAny" ? 0 : str.length - 1);
      const count = values.length >= 3 ? values[2] : (method === "IndexOfAny" ? str.length - start : start + 1);
      if (method === "IndexOfAny") {
        if (start < 0 || start > str.length || count < 0 || start + count > str.length)
          fail("IndexOfAny の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i < start + count; i++) if (chars.includes(str[i])) return { value: i };
        return { value: -1 };
      }
      if (str.length === 0) return { value: -1 };
      if (start < 0 || start >= str.length || count < 0 || start - count + 1 < 0)
        fail("LastIndexOfAny の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
      for (let i = start; i > start - count; i--) if (chars.includes(str[i])) return { value: i };
      return { value: -1 };
    }
    case "Substring": {
      // 修正バッチ67（UC-CFAM-CS-R24-03）：引数個数の誤りは CS1501
      // として名指しする（unknownReceiverString 側と対称）。
      if (values.length !== 1 && values.length !== 2)
        fail(`'Substring' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // XSEM-R13-02（修正バッチ56）：未確定の開始位置・長さを 0 として
      // 具体化せず未確定を伝播させる（従来は "hello".Substring(n) が
      // "hello" を返す等、捏造した具体結果になっていた）。具体的に
      // 与えられた側の範囲違反は従来どおり名指しで止める。
      if (anyUnknown) {
        const startC = !isUnk(H, values[0]) ? values[0] : null;
        if (startC !== null && typeof startC === "number" && (startC < 0 || startC > str.length))
          fail("String.Substring の開始位置が範囲外です", "ArgumentOutOfRangeException");
        const lenC = values.length === 2 && !isUnk(H, values[1]) ? values[1] : null;
        if (lenC !== null && typeof lenC === "number" && lenC < 0)
          fail("String.Substring の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        return { value: H.unknown("未確定の位置による部分文字列") };
      }
      if (values.length === 1) {
        const start = values[0];
        if (start < 0 || start > str.length) fail("String.Substring の開始位置が範囲外です", "ArgumentOutOfRangeException");
        return { value: str.slice(start) };
      }
      if (values.length === 2) {
        const [start, len] = values;
        if (start < 0 || len < 0 || start + len > str.length) fail("String.Substring の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        return { value: str.slice(start, start + len) };
      }
      return null;
    }
    case "Insert": {
      // 修正バッチ76：不足＝CS7036／超過＝CS1501（実測）。
      if (values.length !== 2) {
        if (values.length < 2)
          fail(`'Insert' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${values.length} 個では呼び出せません）`, "CompileError");
        fail(`'Insert' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      const [idx, v] = values;
      if (v === null) fail("挿入する文字列が null です", "ArgumentNullException");
      // XSEM-R13-02／03：未確定の位置・文字列は具体化せず伝播させる。
      // 具体的に与えられた位置の範囲違反・誤型は従来どおり止める。
      if (!isUnk(H, v) && typeof v !== "string") fail("String.Insert の第2引数は文字列です", "CompileError");
      if (!isUnk(H, idx) && typeof idx === "number" && (idx < 0 || idx > str.length)) fail("String.Insert の位置が範囲外です", "ArgumentOutOfRangeException");
      if (anyUnknown) return { value: H.unknown("未確定の引数を含む挿入") };
      return { value: str.slice(0, idx) + v + str.slice(idx) };
    }
    case "Remove": {
      // 修正バッチ76（CFAM-CS-F1-04 の同機構拡張）：0 引数・3 引数
      // 以上は CS1501（実 csc 実測）。未確定引数でも個数は先に止める。
      if (values.length === 0 || values.length >= 3)
        fail(`'Remove' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // XSEM-R13-02：未確定の開始位置・個数を具体化せず伝播させる
      // （従来は "hello".Remove(n) が "" を返していた）。
      if (anyUnknown) {
        const startC = !isUnk(H, values[0]) ? values[0] : null;
        if (startC !== null && typeof startC === "number" && (startC < 0 || startC > str.length))
          fail("String.Remove の開始位置が範囲外です", "ArgumentOutOfRangeException");
        const countC = values.length === 2 && !isUnk(H, values[1]) ? values[1] : null;
        if (countC !== null && typeof countC === "number" && countC < 0)
          fail("String.Remove の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        return { value: H.unknown("未確定の位置による削除") };
      }
      if (values.length === 1) {
        const start = values[0];
        if (start < 0 || start > str.length) fail("String.Remove の開始位置が範囲外です", "ArgumentOutOfRangeException");
        return { value: str.slice(0, start) };
      }
      if (values.length === 2) {
        const [start, count] = values;
        if (start < 0 || count < 0 || start + count > str.length) fail("String.Remove の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        return { value: str.slice(0, start) + str.slice(start + count) };
      }
      return null;
    }
    case "Replace": {
      // 修正バッチ77（CFAM-CS-F2-03）：Replace の不足引数形が汎用
      // 停止に落ちていた（0個形は変数レシーバでも本分岐到達前に
      // 統一照合が届かない連鎖レシーバ等で残存）。実 Roslyn csc
      // 8.0.428 の2経路実測で 0個・1個とも CS1501。3／4個形
      // （StringComparison／CultureInfo 付き実在形）は従来どおり。
      if (values.length < 2)
        fail(`'Replace' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length !== 2) return null;
      const [oldV, newV] = values;
      if (typeof oldV === "string" && oldV.length === 1 && typeof newV === "string" && newV.length === 1 && H.typeOf(args[0], s) === "char") {
        return { value: str.split(oldV).join(newV) };
      }
      if (oldV === null) fail("置換元の文字列が null です", "ArgumentNullException");
      // XSEM-R13-03（修正バッチ56）：未確定の置換元・置換先は型停止に
      // せず未確定を伝播させる。具体的な誤型引数への名指し停止は維持。
      if (anyUnknown) return { value: H.unknown("未確定の引数を含む置換") };
      if (typeof oldV !== "string") fail("String.Replace の第1引数は文字列または文字です", "CompileError");
      if (oldV === "") fail("置換元の文字列が空です", "ArgumentException");
      const rep = newV === null ? "" : newV;
      if (typeof rep !== "string") fail("String.Replace の第2引数は文字列です", "CompileError");
      return { value: str.split(oldV).join(rep) };
    }
    case "Split": {
      const r = stringSplit(str, env);
      if (r) withElemSys(r.value, "String");
      return r;
    }
    case "Trim": case "TrimStart": case "TrimEnd": {
      // XSEM-R13-02（修正バッチ56）：未確定の除去文字・配列は未確定を
      // 伝播させる（従来は未対応に化けていた）。
      if (anyUnknown) return { value: H.unknown("未確定の文字による Trim") };
      let chars = null;
      if (values.length === 1) {
        const v = values[0];
        if (Array.isArray(v)) chars = v.map((c) => (typeof c === "string" ? c : String.fromCharCode(c)));
        else if (typeof v === "string" && v.length === 1) {
          // 修正バッチ77（CFAM-CS-F2-01）：1文字でも string 型の値は
          // char へ変換できない（実 csc CS1503）。char 型の式
          // （文字リテラル等）だけを受理する。型が解決できない形は
          // 従来どおり通す。
          let tS = null;
          try { tS = H.typeOf(args[0], s); } catch { tS = null; }
          if (tS === "string") fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
          chars = [v];
        }
        else if (typeof v === "number") {
          // 修正バッチ77（CFAM-CS-F2-01）：Trim(1) の int 引数を文字
          // コードとして無検証で受理していた（実 Roslyn csc
          // 8.0.428 の2経路実測で CS1503：int は char／char[] へ
          // 変換不能）。数値が char 型の式から来た場合だけ従来の
          // 文字コード解釈を維持し、それ以外は CS1503 で止める。
          let tA = null;
          try { tA = H.typeOf(args[0], s); } catch { tA = null; }
          if (tA === "char") chars = [String.fromCharCode(v)];
          else fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
        }
        else if (v === null) chars = null;
        // 修正バッチ77（CFAM-CS-F2-01）：char／char[]／null のいずれ
        // でもない具体引数（bool／複数文字の文字列等）は実 csc
        // CS1503（Trim(1) と同根の2経路実測）。
        else fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
      } else if (values.length > 1) {
        // 修正バッチ79（CS-01）：params char[] 形（2個以上の char
        // 引数）は実在オーバーロードで、実 Roslyn csc 8.0.428 は
        // 全形を受理する（実測）。従来は2引数以上が未処理で汎用
        // 停止に落ちていた。全引数が char（1文字の文字列、または
        // char 型の式から来た数値）なら除去文字集合として計算し、
        // それ以外は従来どおり委ねる（型不正は静的照合が CS1503
        // で先に止める）。
        const multi = [];
        let multiOk = true;
        for (let i = 0; i < values.length; i++) {
          const v = values[i];
          if (typeof v === "string" && v.length === 1) multi.push(v);
          else if (typeof v === "number") {
            let tA = null;
            try { tA = H.typeOf(args[i], s); } catch { tA = null; }
            if (tA === "char") multi.push(String.fromCharCode(v));
            else { multiOk = false; break; }
          } else { multiOk = false; break; }
        }
        if (!multiOk) return null;
        chars = multi;
      }
      const test = chars ? (c) => chars.includes(c) : (c) => /\s/.test(c) || c === "\u00A0";
      let a = 0, b = str.length;
      if (method !== "TrimEnd") while (a < b && test(str[a])) a++;
      if (method !== "TrimStart") while (b > a && test(str[b - 1])) b--;
      return { value: str.slice(a, b) };
    }
    case "PadLeft": case "PadRight": {
      // 修正バッチ76（CFAM-CS-F1-04）：個数不正形は CS1501 で名指し
      // する（実 csc 8.0.428 実測。従来は汎用停止に落ちていた）。
      if (values.length < 1 || values.length > 2)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // XSEM-R13-02（修正バッチ56）：未確定の幅・パディング文字を 0 や
      // 文字コード 0 として具体化せず未確定を伝播させる（従来は幅が
      // 未確定だと無変化、文字が未確定だと NUL 埋めになっていた）。
      // 具体的に与えられた負の幅は従来どおり止める。
      if (!isUnk(H, values[0]) && typeof values[0] === "number" && values[0] < 0)
        fail(`String.${method} の幅が負です`, "ArgumentOutOfRangeException");
      if (anyUnknown) return { value: H.unknown("未確定の幅によるパディング") };
      const width = values[0];
      if (width < 0) fail(`String.${method} の幅が負です`, "ArgumentOutOfRangeException");
      // 修正バッチ82（cfam-cs 残差＋fix56 R13-02 ピンのモデル見直し）：
      // 第2引数（char 位置）に string 型の値が来たら、長さ1でも
      // 実 csc どおり CS1503（Trim の F2-01 と同型の具体側防御。
      // 静的照合が届かないレシーバ形でも値計算へ落とさない）。
      // 数値も char 型の式から来た場合だけ文字コードとして扱う。
      if (values.length === 2 && !isUnk(H, values[1])) {
        let tP = null;
        try { tP = H.typeOf(args[1], s); } catch { tP = null; }
        if (tP === "string")
          fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
        if (typeof values[1] === "number" && tP && tP !== "char")
          fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
        if (tP === "null")
          fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
        if (typeof values[1] !== "string" && typeof values[1] !== "number" && values[1] !== null && tP)
          fail(`引数を 'char' へ変換できません（CS1503）`, "CompileError");
      }
      const padChar = values.length === 2 ? (typeof values[1] === "string" ? values[1] : String.fromCharCode(values[1])) : " ";
      if (str.length >= width) return { value: str };
      const pad = padChar.repeat(width - str.length);
      return { value: method === "PadLeft" ? pad + str : str + pad };
    }
    case "ToLower": case "ToUpper": {
      // 修正バッチ77（CFAM-CS-F2-01）：ToUpper(1)／ToLower(1) が
      // 引数を無検証で無視し値を返していた（誤受理）。実在形は
      // ()／(CultureInfo) のみで、実 Roslyn csc 8.0.428 の2経路
      // 実測では int・string 引数は CS1503（CultureInfo へ変換
      // 不能）、2個以上は CS1501。CultureInfo／IFormatProvider
      // へ変換できる形と型が解決できない形・未確定引数は従来
      // どおり受理／伝播する。
      if (values.length >= 2)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 1) {
        if (isUnk(H, values[0])) return { value: H.unknown("未確定のカルチャによる変換") };
        if (values[0] !== null) {
          let tU = null;
          try { tU = H.typeOf(args[0], s); } catch { tU = null; }
          const providerOk = args[0]?.k === "member" || (!!tU && (String(tU).includes("CultureInfo") || String(tU).includes("IFormatProvider")));
          if (tU && !providerOk)
            fail(`引数を 'System.Globalization.CultureInfo' へ変換できません（CS1503）`, "CompileError");
        }
      }
      return { value: method === "ToLower" ? str.toLowerCase() : str.toUpperCase() };
    }
    case "ToLowerInvariant": case "ToUpperInvariant": {
      // 修正バッチ77（CFAM-CS-F2-01 隣接）：Invariant 形は引数なし
      // のみ実在し、1引数形は実 csc CS1501（2経路実測）。
      if (values.length !== 0)
        fail(`'${method}' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return { value: method === "ToLowerInvariant" ? str.toLowerCase() : str.toUpperCase() };
    }
    case "ToCharArray": {
      // CS-F06 処置：char[] であることを要素型タグ __elemSys:"Char" で
      // 保持する（表示側が System.Char[] と導出できるようにする）。
      // 要素の表現は基礎の char 値の表現（1文字の文字列）に合わせる：
      // 本ツリーの基礎 char／char[] は一貫して1文字の文字列で保持され
      // （宣言 char[] の最終状態・char スカラーとも実測）、文字コードの
      // 数値に変えると添字アクセス・foreach・Join の既存の正しい表示
      // （'t' 等）がコード値表示（116 等）に壊れることを実測で確認した
      // ため、要素表現は変えずタグで型を保持する。
      // CS-R10-09：ToCharArray は UTF-16 コード単位（System.Char）
      // 単位でコピーする。[...str] はコードポイント単位のため、
      // サロゲートペアが1要素に化けていた。split("") はコード単位
      // で分割する（要素は1コード単位の文字列＝char の表現と一致）。
      // 修正バッチ76（CFAM-CS-F1-04 の同機構拡張）：1 引数形は
      // CS7036、3 引数以上は CS1501（実 csc 実測）。
      if (values.length === 1)
        fail(`'ToCharArray' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 1 個では呼び出せません）`, "CompileError");
      if (values.length >= 3)
        fail(`'ToCharArray' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 0) return { value: withElemSys(str.split(""), "Char") };
      if (values.length === 2) {
        // XSEM-R13-02（修正バッチ56）：未確定の開始位置・長さを具体化
        // せず未確定を伝播させる。
        if (anyUnknown) return { value: H.unknown("未確定の範囲による ToCharArray") };
        const [start, len] = values;
        if (start < 0 || len < 0 || start + len > str.length) fail("String.ToCharArray の範囲が文字列の範囲外です", "ArgumentOutOfRangeException");
        return { value: withElemSys(str.slice(start, start + len).split(""), "Char") };
      }
      return null;
    }
    case "CopyTo": {
      // 修正バッチ76（CFAM-CS-F1-04 の同機構拡張）：0 引数・5 引数
      // 以上は CS1501、2・3 引数形は CS7036（実 csc 実測）。
      if (values.length !== 4) {
        if (values.length === 2 || values.length === 3)
          fail(`'CopyTo' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 ${values.length} 個では呼び出せません）`, "CompileError");
        fail(`'CopyTo' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      const [srcIdx, dest, destIdx, count] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      // XSEM-R13-02（修正バッチ56）：未確定の引数がある場合は、コピー
      // 範囲が定まらないため書き込み先の要素は全て未確定になったもの
      // として扱う（具体化した古い要素を残さない）。コピー先自体が
      // 未確定なら書き込み先が無いので何もしない。
      if (anyUnknown) {
        // XSEM-R14-03（修正バッチ57）：具体的に与えられた側の範囲は
        // 値に依存せず検証できるため先に行う。
        const cn = (v) => (v !== undefined && !isUnk(H, v) && typeof v === "number" ? v : null);
        const sI = cn(srcIdx), dI = cn(destIdx), ct = cn(count);
        if (
          (sI !== null && (sI < 0 || sI > str.length)) ||
          (dI !== null && dI < 0) ||
          (ct !== null && ct < 0) ||
          (sI !== null && ct !== null && sI + ct > str.length) ||
          (dI !== null && ct !== null && Array.isArray(dest) && dI + ct > dest.length)
        )
          fail("String.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (Array.isArray(dest))
          for (let i = 0; i < dest.length; i++) dest[i] = H.unknown("未確定のコピーによる要素");
        return { value: null };
      }
      if (!Array.isArray(dest)) fail("String.CopyTo のコピー先は char[] です", "CompileError");
      if (srcIdx < 0 || destIdx < 0 || count < 0 || srcIdx + count > str.length || destIdx + count > dest.length)
        fail("String.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      for (let i = 0; i < count; i++) dest[destIdx + i] = str[srcIdx + i];
      return { value: null };
    }
    default: return null;
  }
}
function stringSplit(str, env) {
  const { ctx, H, fail } = env;
  const { values } = ctx;
  // 修正バッチ77（CFAM-CS-F2-02）：Split の3引数形の第3引数は
  // StringSplitOptions であり、int 等の変換不能な型を無検証で
  // 受理していた（t.Split(',', 1, 2) が配列を返した）。実
  // Roslyn csc 8.0.428 の2経路実測で CS1503。StringSplitOptions
  // のメンバー形・型が解決できない形・列挙への変換が可能な
  // リテラル 0 は従来どおり通す（Equals の StringComparison
  // 照合と同規則）。
  if (values.length >= 3) {
    let tSp = null;
    try { tSp = H.typeOf(ctx.args[2], ctx.s); } catch { tSp = null; }
    const optsOk = ctx.args[2]?.k === "member" || (ctx.args[2]?.k === "literal" && ctx.args[2].value === 0) || (!!tSp && String(tSp).includes("StringSplitOptions"));
    if (!optsOk && tSp)
      fail(`引数を 'System.StringSplitOptions' へ変換できません（CS1503）`, "CompileError");
  }
  // XSEM-R14-03（修正バッチ57）：個数が具体的な負数であれば、区切りが
  // 未確定でも値に依存せず検証できるため先に行う。
  if (values.length >= 2 && typeof values[1] === "number" && !isUnk(H, values[1]) && values[1] < 0)
    fail("String.Split の個数が負です", "ArgumentOutOfRangeException");
  // XSEM-R13-02（修正バッチ56）：未確定の区切り・個数を具体化せず
  // 未確定を伝播させる（個数が未確定だと StringSplitOptions の
  // オーバーロード未対応に化けていた面も含む）。
  if (values.some((v) => isUnk(H, v)))
    return { value: H.unknown("未確定の引数を含む分割") };
  const splitOnChars = (chars) => {
    let parts = [""];
    for (const c of str) {
      if (chars.includes(c)) parts.push("");
      else parts[parts.length - 1] += c;
    }
    return parts;
  };
  const applyCount = (parts, count, sepLenAt) => parts; // count は分割時に処理する
  if (values.length === 0) {
    // 空白区切り（連続区切り間の空要素は残る）
    let parts = [""];
    for (const c of str) {
      if (/\s/.test(c) || c === "\u00A0") parts.push("");
      else parts[parts.length - 1] += c;
    }
    return { value: parts };
  }
  const sepArg = values[0];
  const count = values.length >= 2 ? values[1] : null;
  if (values.length >= 2 && typeof values[1] !== "number") {
    // StringSplitOptions 等の列挙型オーバーロードは引数評価で到達しない。
    fail("String.Split のこのオーバーロードは未対応です（StringSplitOptions 指定）", "未対応");
  }
  if (count !== null && count < 0) fail("String.Split の個数が負です", "ArgumentOutOfRangeException");
  // CS-R10-14：count が 0 の場合は空配列を返す（Microsoft Learn
  // String.Split(Char, Int32)：count が 0 なら空の配列）。
  if (count === 0) return { value: withElemSys([], "String") };
  if (Array.isArray(sepArg)) {
    const chars = sepArg.map((c) => (typeof c === "string" ? c : String.fromCharCode(c)));
    if (!chars.length) {
      let parts = [""];
      for (const c of str) { if (/\s/.test(c)) parts.push(""); else parts[parts.length - 1] += c; }
      return { value: parts };
    }
    if (count === null) return { value: splitOnChars(chars) };
    // count 指定：最後の要素に残りを残す
    let parts = [];
    let cur = "";
    let splits = 0;
    for (const c of str) {
      if (chars.includes(c) && splits < count - 1) { parts.push(cur); cur = ""; splits++; }
      else cur += c;
    }
    parts.push(cur);
    return { value: parts };
  }
  if (typeof sepArg === "string") {
    if (sepArg.length === 1 && values.length <= 2 && ctx.args[0] && H.typeOf(ctx.args[0], ctx.s) === "char") {
      if (count === null) return { value: splitOnChars([sepArg]) };
      let parts = [];
      let cur = "";
      let splits = 0;
      for (const c of str) {
        if (c === sepArg && splits < count - 1) { parts.push(cur); cur = ""; splits++; }
        else cur += c;
      }
      parts.push(cur);
      return { value: parts };
    }
    if (sepArg === "") fail("区切り文字列が空です", "ArgumentException");
    if (count === null) return { value: str.split(sepArg) };
    let parts = [];
    let rest = str;
    while (parts.length < count - 1) {
      const idx = rest.indexOf(sepArg);
      if (idx < 0) break;
      parts.push(rest.slice(0, idx));
      rest = rest.slice(idx + sepArg.length);
    }
    parts.push(rest);
    return { value: parts };
  }
  if (sepArg === null) {
    let parts = [""];
    for (const c of str) { if (/\s/.test(c)) parts.push(""); else parts[parts.length - 1] += c; }
    return { value: parts };
  }
  return null;
}
function charInstance(ch, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  switch (method) {
    case "ToString": {
      // 修正バッチ76（CFAM-CS-F1-01）：char の ToString は引数を
      // 無視して文字を返し捏造していた。実 csc 8.0.428 の帰属
      // （主経路／対照経路の2経路で実測）：ToString(1) は
      // IFormatProvider への変換不能として CS1503、2 引数形は
      // CS1501、ToString(null)（IFormatProvider の null）は受理。
      if (values.length === 0) return { value: ch };
      if (values.length === 1 && values[0] === null) return { value: ch };
      if (values.length === 1)
        fail(`引数 1 を 'System.IFormatProvider' へ変換できません（CS1503）`, "CompileError");
      fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return null;
    }
    // 修正バッチ76（CFAM-CS-F1-01）：Equals()／Equals(1, 2) の
    // 捏造を是正（実 csc は CS1501／CS0176、2経路実測）。
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: values[0] === ch };
    case "CompareTo": {
      if (values.length !== 1 || typeof values[0] !== "string") return null;
      return { value: ch.charCodeAt(0) - values[0].charCodeAt(0) };
    }
    case "GetHashCode": return { value: ch.charCodeAt(0) | (ch.charCodeAt(0) << 16) };
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
function arrayDepth(arr) {
  let d = 0, cur = arr;
  while (Array.isArray(cur)) { d++; cur = cur[0]; }
  return d;
}
// 修正バッチ78（F3-XPARSE-B-03）：配列インスタンスの次元系メソッド
// （GetLength／GetUpperBound／GetLowerBound／GetValue／SetValue）
// が使うランク。従来は arrayDepth（値の入れ子の深さ）で判定して
// いたため、ジャグ（ランク1・深さ2以上）への次元1以上の照会や
// 2添字アクセスを無言で受理していた（実 Roslyn csc 8.0.428 実測：
// 実物は IndexOutOfRangeException／ArgumentException）。ランクは
// 静的接尾辞→__rectRank タグの順（staticSearchRankOf）で決め、
// どちらでも決まらない入れ子値はジャグ＝ランク1として扱う
// （F3-XPARSE-B-01 の rankOfValue 是正と同じ規則）。
function arrayInstanceRank(H, node, s, arr) {
  const r = staticSearchRankOf(H, node, s, arr);
  return typeof r === "number" ? r : 1;
}
function arrayInstance(arr, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  // 修正バッチ57：状態自体が未確定の配列は結果を具体化しない
  // （ToString の型名だけは値に依存しないため従来どおり返す）。
  // 修正バッチ62（XSEM-R19-01）：値非依存検証（listInstance と同旨）。
  if (arr.__unkColl && method !== "ToString" && method !== "Equals") {
    if (validateUnknownCollCall("Array", method, values.length, unsupported) === "stop") return null;
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  switch (method) {
    case "Clone": {
      if (values.length !== 0) return null;
      // 修正バッチ73：slice は非列挙タグを落とすため __elemTypes も引き継ぐ。
      // 修正バッチ75（XPARSE-B-R32-01／02）：矩形タグ __rectRank も
      // 引き継ぐ（Clone した多次元配列を System.Array 型変数経由で
      // 反復・検索する形でもランクが復元できるように）。
      const cloned = advancedCarryElemTypes(withElemSys(arr.slice(), sysForResult(H, receiverNode, s, arr, arr)), arr);
      if (Array.isArray(cloned) && typeof arr.__rectRank === "number") {
        try {
          Object.defineProperty(cloned, "__rectRank", {
            value: arr.__rectRank, enumerable: false, writable: true, configurable: true,
          });
        } catch { /* 引き継げない場合は静的型経路に委ねる */ }
      }
      return { value: cloned };
    }
    case "CopyTo": {
      if (values.length !== 2) return null;
      const [dest, destIdx] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      // 修正バッチ69（XPARSE-R26-04）：配列インスタンス CopyTo の
      // 宛ては Array 型のため、多次元配列宛てはコンパイルエラー
      // ではなく実行時の ArgumentException が正しい（実ランタイム
      // dotnet 8.0.428 実測：開始位置の値によらず送出される。
      // コレクション CopyTo の CS1503 是正＝R25-05 の対の残部）。
      // 判定は元・宛ての静的型テキストの矩形接尾辞で行う。
      {
        const isRectType = (t) => typeof t === "string" && /\[\s*,/.test(t);
        // 修正バッチ83（XB-F7-03）：例外カテゴリは元／宛てで異なる
        // （実 Roslyn csc 8.0.428 実測）。宛てが矩形なら
        // ArgumentException、元が矩形（宛ては1次元）なら
        // RankException。両方矩形の形は ArgumentException が先に
        // 立つため、宛ての検査を先に行う。文言は当初従来どおりとしたが、
        // バッチ83 G-06 是正（G06-3）で RankException 側のみ実ランタイム
        // 文面（次元数不一致）へ是正した。
        if (isRectType(csStaticTypeOfNode(H, args[0], s)))
          fail("1次元配列のみがサポートされます（Only single dimensional arrays are supported for the requested action）", "ArgumentException");
        // バッチ83 G-06 是正（G06-3）：元が矩形の RankException の文面は
        // ArgumentException 側の文面ではなく、実ランタイム（dotnet
        // 8.0.428 実測）の次元数不一致の文面が正しい。カテゴリは
        // XB-F7-03 の是正どおり RankException のまま。
        if (isRectType(csStaticTypeOfNode(H, receiverNode, s)))
          fail("指定された配列同士の次元数が一致しません（The specified arrays must have the same number of dimensions.）", "RankException");
      }
      // 修正バッチ78（F3-XPARSE-B-02）：静的型テキストだけでは、
      // System.Array 型変数経由で保持された矩形（__rectRank タグ
      // 付きの値）が素通りし、行配列そのものを1次元宛てへ書き込む
      // 無言の誤値になっていた（実 Roslyn csc 8.0.428 実測）。
      // タグ／静的接尾辞によるランク判定（staticSearchRankOf）を
      // 併用する：元が多次元なら RankException、宛てが多次元なら
      // ArgumentException（いずれも実ランタイムの帰属どおり）。
      if (staticSearchRankOf(H, receiverNode, s, arr) > 1)
        fail("Array.CopyTo の元配列が多次元配列です（RankException：The specified arrays must have the same number of dimensions.）", "RankException");
      if (Array.isArray(dest) && staticSearchRankOf(H, args[0], s, dest) > 1)
        fail("1次元配列のみがサポートされます（Only single dimensional arrays are supported for the requested action）", "ArgumentException");
      // 修正バッチ57：未確定のコピー先位置は書き込み先を未確定にする。
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      if (!Array.isArray(dest)) fail("Array.CopyTo のコピー先は配列です", "CompileError");
      // CS-R10-18：負の destIdx は ArgumentOutOfRangeException、
      // コピー先不足は ArgumentException（Learn Array.CopyTo 例外欄）。
      if (destIdx < 0) fail("Array.CopyTo の範囲が配列の範囲外です", "ArgumentOutOfRangeException");
      if (destIdx + arr.length > dest.length) fail("Array.CopyTo の範囲が配列の範囲外です", "ArgumentException");
      // 修正バッチ66（追加裁定）：Array.Copy と同じ要素型互換の
      // 判定を CopyTo にも適用する（実ランタイムで同一の挙動）。
      checkArrayCopyTypes(H, receiverNode, args[0], s, arr, dest, fail);
      const snap = arr.slice();
      // 修正バッチ67（XPARSE-R24-05／07）：Array.Copy と同じ要素
      // 検査と値変換を CopyTo にも適用する。
      const seT = copyStaticElemOf(H, receiverNode, s, arr);
      const deT = copyStaticElemOf(H, args[0], s, dest);
      // 修正バッチ79（XB-01）：元が System.Array 型変数経由のジャグの
      // 場合、copyStaticElemOf は要素型の配列性を復元できず（値タグ
      // からは最内スカラーか null になる）、checkArrayCopyTypes を
      // 素通りして行配列をスカラー宛てへ無言で書き込んでいた（実物
      // は ArrayTypeMismatchException、実 Roslyn csc 8.0.428 実測：
      // int[]／string[]／long[] 宛て・開始位置1の全形）。静的
      // Array.Copy 側のバッチ78是正と同じ規則で、コピー対象の実
      // 要素が配列で、宛て要素型が判明した非配列型（object 宛ては
      // 正当、object 元は要素検査経路に委ねる）なら型不一致として
      // 止める。
      {
        const seN = copyElemNorm(seT);
        const deN = copyElemNorm(deT);
        // 修正バッチ81（XB-F6-05）：宛て要素型が System.Array の
        // 形（Array[] 宛て）は行の格納先として正当なため対象外
        // （静的 Array.Copy 側と同規則）。
        if (deN && deN !== "object" && deN !== "Array" && !deN.endsWith("[]") &&
            seN !== "object" && seN !== "object[]" &&
            snap.some((v) => Array.isArray(v)))
          fail("Array.CopyTo の元配列とコピー先配列の要素型が一致しません（ArrayTypeMismatchException）", "ArrayTypeMismatchException");
      }
      checkCopyElementsFit(seT, deT, snap, fail, copySourceElemTypes(H, receiverNode, s, arr, 0, snap.length));
      // 修正バッチ86（N1）：宛ての実要素型への検査（静的 object 宛ての素通り是正）。
      checkCopyDstActualFit(H, args[0], s, snap, dest, fail, copySourceElemTypes(H, receiverNode, s, arr, 0, snap.length));
      // 修正バッチ81（XB-F6-03）：ジャグ行の符号再解釈変換を
      // 格納時に適用する（静的 Array.Copy 側と同規則）。
      const srcRowT = copyEffectiveSrcRowType(H, receiverNode, s, arr, snap);
      const dstRowT = copyEffectiveDstRowType(H, args[0], s, dest);
      for (let i = 0; i < snap.length; i++) dest[destIdx + i] = copyConvertStored(snap[i], seT, deT, srcRowT, dstRowT);
      syncCollection(dest);
      return { value: null };
    }
    case "GetLength": {
      if (values.length !== 1) return null;
      const dim = values[0];
      const rank = arrayInstanceRank(H, receiverNode, s, arr);
      if (dim < 0 || dim >= rank) fail("次元が範囲外です", "IndexOutOfRangeException");
      let cur = arr;
      for (let i = 0; i < dim; i++) cur = cur[0];
      return { value: Array.isArray(cur) ? cur.length : 0 };
    }
    case "GetUpperBound": {
      if (values.length !== 1) return null;
      const dim = values[0];
      const rank = arrayInstanceRank(H, receiverNode, s, arr);
      if (dim < 0 || dim >= rank) fail("次元が範囲外です", "IndexOutOfRangeException");
      let cur = arr;
      for (let i = 0; i < dim; i++) cur = cur[0];
      return { value: (Array.isArray(cur) ? cur.length : 0) - 1 };
    }
    case "GetLowerBound": {
      if (values.length !== 1) return null;
      const dim = values[0];
      if (dim < 0 || dim >= arrayInstanceRank(H, receiverNode, s, arr)) fail("次元が範囲外です", "IndexOutOfRangeException");
      return { value: 0 };
    }
    case "GetValue": {
      if (!values.length) return null;
      // 修正バッチ57：未確定の添字は範囲外へ化かさず伝播させる。
      if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の添字による要素") };
      // 修正バッチ78（F3-XPARSE-B-03）：添字の個数はランクと一致
      // しなければならない（実物は ArgumentException）。
      if (values.length !== arrayInstanceRank(H, receiverNode, s, arr))
        fail("Array.GetValue の添字の個数が配列の次元数と一致しません（ArgumentException）", "ArgumentException");
      let cur = arr;
      for (const idx of values) {
        if (!Array.isArray(cur) || !Number.isInteger(idx) || idx < 0 || idx >= cur.length)
          fail("配列範囲外です", "IndexOutOfRangeException");
        cur = cur[idx];
      }
      return { value: cur };
    }
    case "SetValue": {
      if (values.length < 2) return null;
      const [val, ...idxs] = values;
      // 修正バッチ57：未確定の添字への書き込みは配列の状態を
      // 未確定にする。
      if (idxs.some((v) => isUnk(H, v))) { markCollUnknown(H, arr, idxs[0]); return { value: null }; }
      // 修正バッチ78（F3-XPARSE-B-03）：添字の個数はランクと一致
      // しなければならない（実物は ArgumentException。従来は
      // ジャグへの2添字 SetValue が入れ子への書き込みとして
      // 無言で実行されていた）。
      if (idxs.length !== arrayInstanceRank(H, receiverNode, s, arr))
        fail("Array.SetValue の添字の個数が配列の次元数と一致しません（ArgumentException）", "ArgumentException");
      let cur = arr;
      for (let i = 0; i < idxs.length - 1; i++) {
        const idx = idxs[i];
        if (!Array.isArray(cur) || idx < 0 || idx >= cur.length) fail("配列範囲外です", "IndexOutOfRangeException");
        cur = cur[idx];
      }
      const last = idxs[idxs.length - 1];
      if (!Array.isArray(cur) || last < 0 || last >= cur.length) fail("配列範囲外です", "IndexOutOfRangeException");
      // 修正バッチ88（F13-XPARSE-B-01／02）：Array.SetValue の値変換
      // 規則（実 .NET 8.0.428 の csc＋実走で一次実測）：
      //   ・null は要素型の既定値として格納される（値型：0／False／
      //     '\0' 等、参照型：null のまま）。
      //   ・プリミティブ拡大変換（widening）は変換して格納される
      //     （char→int は 65。decimal が絡む変換は拡大表にあっても
      //     実 .NET の SetValue では成立せず InvalidCastException）。
      //   ・拡大でないプリミティブ同士の変換（long→int、int→byte、
      //     bool→int、int→char 等）は ArgumentException。それ以外
      //     の不適合は従来どおり InvalidCastException（下の検査）。
      // 三項 null（実効型 Nullable<T>）の値引数も本規則の対象：
      // 静的検査は引数型 object のため正しく不発であり、実行時に
      // 選ばれた分岐の値が変換規則で格納される（CP0-7 の消費者
      // 列挙で SetValue を三項 null とあわせて扱う裁定）。
      let storeVal = val;
      let bypassMismatch88 = false;
      {
        let elemT = null;
        try { elemT = elemAliasOf(H, receiverNode, s, arr); } catch { elemT = null; }
        if (elemT) {
          let lvl = idxs.length - 1;
          while (lvl > 0 && /\[[^\]]*\]\s*$/.test(elemT)) {
            elemT = elemT.replace(/\[[^\]]*\]\s*$/, "");
            lvl--;
          }
        }
        const elemN = elemT
          ? (csNormTypeName(elemT) ?? String(elemT).replace(/^System\./, ""))
          : null;
        let srcN = null;
        let srcStatic = null;
        let boxedCast91 = false;
        try { srcStatic = args?.[0] ? csStaticTypeOfNode(H, args[0], s) : null; } catch { srcStatic = null; }
        // 修正バッチ91（F16-XPARSE-B-03）：(object) キャストで得た値
        // はボックス化された実型を保持するため、SetValue の照合は
        // キャスト先の object ではなく被演算子の実型で行う（実
        // .NET：完全一致・拡大変換は成功、縮小は ArgumentException、
        // 変換不能は InvalidCastException。F16 E01〜E12 実走対照）。
        if (
          args?.[0]?.k === "cast" &&
          ["object", "Object"].includes(String(args[0].type || "").trim())
        ) {
          try {
            const inner91 = csStaticTypeOfNode(H, args[0].arg, s);
            if (inner91 && String(inner91).toLowerCase() !== "null") {
              srcStatic = inner91;
              boxedCast91 = true;
            }
          } catch { /* 実型が引けない場合は従来経路 */ }
        }
        if (srcStatic)
          srcN =
            csNormTypeName(String(srcStatic).replace(/\?$/, "")) ??
            String(srcStatic).replace(/^System\./, "").replace(/\?$/, "");
        if (!srcN && val !== null && val !== undefined) {
          if (typeof val === "number") srcN = Number.isInteger(val) ? "int" : "double";
          else if (typeof val === "boolean") srcN = "bool";
          else if (typeof val === "string") srcN = "string";
          else if (val?.__adv) srcN = csNormTypeName(val.__adv) ?? val.__adv;
        }
        const PRIM88 = ["sbyte", "byte", "short", "ushort", "int", "uint", "long", "ulong", "char", "float", "double", "bool"];
        if (elemN) {
          if (val === null || val === undefined) {
            if (csIsValueTypeName85(elemN)) {
              storeVal = defaultOf(elemN);
              bypassMismatch88 = true;
            }
          } else if (srcN && srcN !== elemN) {
            const widening =
              elemN !== "decimal" &&
              srcN !== "decimal" &&
              (CS_IMPLICIT_WIDENING[srcN] ?? []).includes(elemN);
            if (widening) {
              storeVal = csConvertStoredValue(val, srcN, elemN);
              bypassMismatch88 = true;
            } else if (PRIM88.includes(srcN) && PRIM88.includes(elemN)) {
              fail(
                `指定された型の値を配列へ格納できません（ArgumentException：'${srcN}' から '${elemN}' への拡大変換はできません）`,
                "ArgumentException",
              );
            } else if (srcN === "decimal" || elemN === "decimal") {
              fail("指定された型の値を配列へ格納できません（InvalidCastException）", "InvalidCastException");
            }
          } else if (srcN && srcN === elemN) {
            // ボックス化キャスト経由の完全一致は、値の静的型が
            // object に見えるための mismatch 検査を素通りさせる
            // （実型で一致しているため。バッチ91 F16-XPARSE-B-03）。
            bypassMismatch88 = boxedCast91 || (!!srcStatic && String(srcStatic).endsWith("?"));
          }
          // 実効型が Nullable<T> の値（混合 null 三項等）は、要素型が
          // T 本体または T からの拡大先なら通常値として格納される。
          if (
            srcStatic &&
            String(srcStatic).endsWith("?") &&
            srcN &&
            (srcN === elemN ||
              (elemN !== "decimal" && (CS_IMPLICIT_WIDENING[srcN] ?? []).includes(elemN)))
          )
            bypassMismatch88 = true;
        }
      }
      // 修正バッチ85（XB-F10-03）：Array.SetValue 経路にも実行時
      // 要素型検査を届ける（実 .NET は不適合な格納で
      // InvalidCastException）。根配列でも照合し、矩形の葉タグを拾う。
      if (
        !bypassMismatch88 &&
        (advancedArrayStoreMismatch(cur, storeVal, args?.[0], s, H.typeOf, H.callName) ||
          (cur !== arr && advancedArrayStoreMismatch(arr, storeVal, args?.[0], s, H.typeOf, H.callName)))
      )
        fail("指定された型の値を配列へ格納できません（InvalidCastException）", "InvalidCastException");
      cur[last] = storeVal;
      return { value: null };
    }
    case "ToString": {
      // 修正バッチ76（CFAM-CS-F1-01）：配列も Object メソッドの
      // 個数検証対象に含める。ToString(1) は従来汎用停止だったが
      // 実 csc は CS1501（主経路／対照経路の2経路で実測）。
      collObjMethodArity(fail, method, values.length);
      return { value: H.csArrayTypeName(receiverNode, arr, s, H.typeOf(receiverNode, s)) ?? "System.Object[]" };
    }
    // 修正バッチ76（CFAM-CS-F1-01）：Equals()／Equals(1, 2) が
    // False を捏造していた（実 csc は CS1501／CS0176、2経路実測）。
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: arr === values[0] };
    case "GetHashCode": unsupported("GetHashCode（配列の同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
function listInstance(list, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values, s } = ctx;
  // 修正バッチ57：状態自体が未確定のコレクションは、Clear で確定へ
  // 戻るまで検索・変更の結果を具体化しない。
  if (list.__unkColl) {
    // 修正バッチ72（XSEM-R29-01）：Clear も正本表の個数で検証する
    // （検証は validateUnknownCollCall より手前の本分岐で先に行う）。
    // G04-R29-03 是正（バッチ72）として版数更新も併せて行う。
    if (method === "Clear" && !VOID_INSTANCE_COUNTS.List.Clear.includes(values.length)) return null;
    if (method === "Clear") { list.length = 0; list.Count = 0; delete list.__unkColl; bumpEnumVer(list); return { value: null }; }
    collObjMethodArity(fail, method, values.length); // 修正バッチ75（XSEM-R32-02）：未確定状態でも個数は値に依存しない
    if (method === "ToString") return { value: `System.Collections.Generic.List\`1[System.${list.__elem || "Object"}]` };
    if (method === "Equals") return { value: values.length === 1 && list === values[0] };
    // 修正バッチ62（XSEM-R19-01）：未確定状態でもメンバー存在・
    // 引数個数は値に依存しないため具体レシーバと同じ検証を行う。
    if (validateUnknownCollCall("List", method, values.length, unsupported) === "stop") return null;
    // 修正バッチ69（XSEM-R26-02）：ForEach も void であり、他の void
    // メソッドと同じく null（void の表現）を返す。従来はこの一覧に
    // ForEach だけが無く、未確定値として返り、条件・代入等の値位置
    // で「実行時に決まる」値として消費されていた（実 csc CS0029）。
    // 修正バッチ70：正本 VOID_INSTANCE_METHODS.List から導出（Clear は
    // 上の分岐で状態回復を伴って処理済みのため除く）。
    if (VOID_INSTANCE_METHODS.List.filter((m) => m !== "Clear").includes(method))
      return { value: null };
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  const predMethods = ["Exists", "Find", "FindAll", "FindIndex", "FindLast", "FindLastIndex", "ForEach", "ConvertAll", "RemoveAll", "TrueForAll"];
  // === 拡張フェーズ3 ブロックY2（C#）：List の述語・変換子の実行 ===
  if (predMethods.includes(method)) {
    // 修正バッチ72（XSEM-R29-04 の同機構拡張）：FindIndex／
    // FindLastIndex（実在形 [1,2,3]、各 case 内で検証）以外の述語系
    // は実在形が [1] のみ（実 csc 8.0.428 で全形 CS1501 を実測）。
    // 従来は個数を検証せず第1引数だけで実行していたため、実在
    // しない2引数形が実結果付きで受理されていた（RemoveAll／
    // TrueForAll が監査の実証分、Exists／Find／FindAll／
    // ConvertAll／ForEach は同機構の隣接表面）。
    if (!["FindIndex", "FindLastIndex"].includes(method) && values.length !== 1) return null;
    const elemAlias = sysToAlias(list.__elem);
    const predAt = (lam, i) => callPredicate(env, lam, list[i], i, elemAlias);
    switch (method) {
      case "Exists": {
        const lam = lambdaArg(env, values[0], "List<T>.Exists の述語");
        if (!lam) return null;
        for (let i = 0; i < list.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: true };
        }
        return { value: false };
      }
      case "Find": {
        const lam = lambdaArg(env, values[0], "List<T>.Find の述語");
        if (!lam) return null;
        for (let i = 0; i < list.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: list[i] };
        }
        return { value: defaultOf(elemAlias) };
      }
      case "FindAll": {
        const lam = lambdaArg(env, values[0], "List<T>.FindAll の述語");
        if (!lam) return null;
        const out = [];
        for (let i = 0; i < list.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) out.push(list[i]);
        }
        return { value: makeList(out, list.__elem) };
      }
      case "FindIndex": {
        // （述語）／（開始位置，述語）／（開始位置，個数，述語）の3形。
        let start = 0, count = list.length, lam = null;
        if (values.length === 1) lam = lambdaArg(env, values[0], "List<T>.FindIndex の述語");
        else if (values.length === 2) { start = values[0]; lam = lambdaArg(env, values[1], "List<T>.FindIndex の述語"); count = list.length - start; }
        else if (values.length === 3) { start = values[0]; count = values[1]; lam = lambdaArg(env, values[2], "List<T>.FindIndex の述語"); }
        else return null;
        if (!lam) return null;
        if (start < 0 || start > list.length || count < 0 || start + count > list.length)
          fail("List<T>.FindIndex の範囲が範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i < start + count; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: i };
        }
        return { value: -1 };
      }
      case "FindLast": {
        const lam = lambdaArg(env, values[0], "List<T>.FindLast の述語");
        if (!lam) return null;
        for (let i = list.length - 1; i >= 0; i--) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: list[i] };
        }
        return { value: defaultOf(elemAlias) };
      }
      case "FindLastIndex": {
        let start = list.length - 1, count = list.length, lam = null;
        if (values.length === 1) lam = lambdaArg(env, values[0], "List<T>.FindLastIndex の述語");
        else if (values.length === 2) { start = values[0]; lam = lambdaArg(env, values[1], "List<T>.FindLastIndex の述語"); count = start + 1; }
        else if (values.length === 3) { start = values[0]; count = values[1]; lam = lambdaArg(env, values[2], "List<T>.FindLastIndex の述語"); }
        else return null;
        if (!lam) return null;
        if (list.length === 0) {
          if (values.length === 1) return { value: -1 };
          if (start !== -1) fail("List<T>.FindLastIndex の範囲が範囲外です", "ArgumentOutOfRangeException");
          return { value: -1 };
        }
        if (start < 0 || start >= list.length || count < 0 || start - count + 1 < 0)
          fail("List<T>.FindLastIndex の範囲が範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i > start - count; i--) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r === true) return { value: i };
        }
        return { value: -1 };
      }
      case "ForEach": {
        const lam = lambdaArg(env, values[0], "List<T>.ForEach のアクション");
        if (!lam) return null;
        // UC-XPARSE-R13-1（修正バッチ56）：List<T>.ForEach も
        // Action<T>（1引数）のため、実 csc と同じく仮引数が1個で
        // ないラムダは名指しで止める（Array.ForEach と同根）。
        if (lam.params.length !== 1)
          fail(`List<T>.ForEach のアクションは引数が1個のラムダ式が必要です（${lam.params.length}個指定されました）`, "CompileError");
        // 要素は列挙開始時点の並びで回す（実 .NET は列挙中の変更を
        // 検出して例外にするが、モデルのコレクション変更検出は
        // 持たないため、開始時点の複写で回す）。
        const items = [...list];
        for (let i = 0; i < items.length; i++)
          invokeLambda(env, lam, [items[i]], [elemAlias], true);
        return { value: null };
      }
      case "ConvertAll": {
        const lam = lambdaArg(env, values[0], "List<T>.ConvertAll の変換子");
        if (!lam) return null;
        // 修正バッチ66（XPATH-R23-02）：未確定要素でも変換子の本体
        // を記号実行し、要素の長さ形式の導出（x => x.Length 等）を
        // 出所へ届かせる（forceExec。恒等形は invokeLambda 側の
        // 近道で出自を保持する）。
        const out = list.map((x, i) => invokeLambda(env, lam, [x], [elemAlias], true));
        // 修正バッチ66（XPATH-R23-02）：要素が未確定値の場合、値から
        // 要素型を推定すると出自が落ち、要素の長さ形式の導出が届か
        // なくなる。推定できない場合は変換子の静的出力型→レシーバ
        // 要素型の順で要素型を保持する。
        const outSys = inferElemSysFromValues(out) ?? (lam ? lambdaResultSys(env, lam, elemAlias) : null) ?? list.__elem ?? null;
        return { value: makeList(out, outSys) };
      }
      case "RemoveAll": {
        const lam = lambdaArg(env, values[0], "List<T>.RemoveAll の述語");
        if (!lam) return null;
        // XSEM-R16-03（修正バッチ59）：述語を実際に実行し、決定的に
        // 定まる要素（同一同一性の一致を含む）は除去を適用する。
        // 従来は未確定の述語結果で即座に返り、戻り値だけ未確定で
        // リストの状態は具体値のまま残る不整合だった。定まらない
        // 要素がある場合は除去済みの状態へ未確定印を付け、要素数も
        // 戻り値も具体化しない。
        const keep = [];
        let removed = 0;
        let indeterminate = false;
        for (let i = 0; i < list.length; i++) {
          const r = resolveIdentityPredicate(callPredicate(env, lam, list[i], i, elemAlias, true));
          if (isUnk(H, r)) { indeterminate = true; keep.push(list[i]); continue; }
          if (r === true) removed++;
          else keep.push(list[i]);
        }
        list.length = 0;
        list.push(...keep);
        if (removed > 0) bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
        if (indeterminate) {
          markCollUnknown(H, list, list[0]);
          return { value: H.unknown("未確定の述語結果") };
        }
        list.Count = list.length;
        return { value: removed };
      }
      case "TrueForAll": {
        const lam = lambdaArg(env, values[0], "List<T>.TrueForAll の述語");
        if (!lam) return null;
        for (let i = 0; i < list.length; i++) {
          const r = predAt(lam, i);
          if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
          if (r !== true) return { value: false };
        }
        return { value: true };
      }
    }
  }
  // === 拡張フェーズ3 ブロックY2（C#）：List の述語・変換子（ここまで） ===
  const growIfNeeded = () => {
    if (list.length >= (list.Capacity ?? 0))
      list.Capacity = (list.Capacity ?? 0) === 0 ? Math.max(4, list.length) : (list.Capacity ?? 0) * 2;
  };
  // 修正バッチ69（XPARSE-R26-03）：検索系の要素引数への変換結線。
  const searchV = (v, argIdx) => csSearchArgValue(H, s, ctx.args?.[argIdx], v, sysToAlias(list.__elem));
  switch (method) {
    case "Add":
      if (values.length !== 1) return null;
      growIfNeeded();
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換
      // （char→数値等）を適用する（配列初期化子と同規則）。
      list.push(csConvertStoredValue(values[0], csStaticTypeOfNode(H, ctx.args?.[0], ctx.s), sysToAlias(list.__elem))); list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    case "AddRange": {
      if (values.length !== 1) return null;
      // 修正バッチ57：未確定のコレクションの追加は状態を未確定にする
      // （要素が未確定の配列は要素ごと追加するのが正確なモデル）。
      if (isUnk(H, values[0])) { markCollUnknown(H, list, values[0]); return { value: null }; }
      if (!Array.isArray(values[0])) return null;
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：要素ごとの暗黙変換を適用する。
      const srcElemAR = (() => { const t = csStaticTypeOfNode(H, ctx.args?.[0], ctx.s); if (!t) return seqElemType(H, ctx.args?.[0], ctx.s); return t === "string" ? "char" : elemTypeOfTypeText(t); })();
      for (const x of values[0]) { growIfNeeded(); list.push(csConvertStoredValue(x, srcElemAR, sysToAlias(list.__elem))); }
      list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    // 修正バッチ72（XSEM-R29-01）：Clear／TrimExcess の個数は正本
    // VOID_INSTANCE_COUNTS で検証する。advancedIsVoidCall は個数
    // 不一致形では意図的に判定を譲るため、譲り先の本ハンドラ側に
    // 検証が無いと不一致形が実行され、値位置で void の戻り null
    // が具体値に化けていた（実 csc は CS1501）。
    case "Clear": {
      if (!VOID_INSTANCE_COUNTS.List.Clear.includes(values.length)) return null;
      list.length = 0; list.Count = 0; bumpEnumVer(list); return { value: null }; // G04-R29-03 是正（バッチ72）：Clear は要素が無くても版数が上がる
    }
    case "Contains": {
      // 修正バッチ75（XSEM-R32-01）：具体レシーバの 0 引数形が
      // False を捏造していた（実 csc は CS7036、主経路／対照経路
      // の2経路で実測）。fix62 のピンは未確定側（__unkColl 分岐と
      // 未確定レシーバ）の未知伝播だけを固定しており、具体側の
      // 捏造は含まない。超過形は検証層が CS1501 で先行停止する
      // ため、ここでは 0 引数形を CS7036、超過形を CS1501 で止める。
      if (values.length !== 1) {
        if (values.length === 0)
          fail(`'Contains' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 0 個では呼び出せません）`, "CompileError");
        fail(`'Contains' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      }
      // XSEM-R14-02（修正バッチ57）：未確定の要素・検索値は「不在」へ
      // 具体化せず伝播させる。
      const sr = searchColl(H, list, searchV(values[0], 0));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    case "IndexOf": {
      if (values.length === 1) {
        const sr = searchColl(H, list, searchV(values[0], 0));
        if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
        return { value: sr.index };
      }
      if (values.length === 2 || values.length === 3) {
        const start = values[1];
        const count = values.length === 3 ? values[2] : list.length - start;
        // 具体的に与えられた開始位置・個数の範囲違反は先に行う。
        if (typeof start === "number" && !isUnk(H, start) && (start < 0 || start > list.length))
          fail("List.IndexOf の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (typeof count === "number" && !isUnk(H, count) && count < 0)
          fail("List.IndexOf の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (values.some((v) => isUnk(H, v))) return { value: H.unknown("未確定の引数を含む検索") };
        if (start < 0 || start > list.length || count < 0 || start + count > list.length)
          fail("List.IndexOf の範囲が範囲外です", "ArgumentOutOfRangeException");
        for (let i = start; i < start + count; i++) if (valueEquals(list[i], searchV(values[0], 0))) return { value: i };
        return { value: -1 };
      }
      return null;
    }
    case "LastIndexOf": {
      if (values.length === 1) {
        const sr = searchCollLast(H, list, searchV(values[0], 0));
        if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
        return { value: sr.index };
      }
      return null;
    }
    case "Insert": {
      if (values.length !== 2) return null;
      const [idx, v] = values;
      // XSEM-R14-02：未確定の位置は添字0への挿入に化かさず、状態を
      // 未確定にする。具体的な位置の範囲違反は従来どおり先に行う。
      if (!isUnk(H, idx) && (idx < 0 || idx > list.length)) fail("List.Insert の位置が範囲外です", "ArgumentOutOfRangeException");
      if (isUnk(H, idx)) { markCollUnknown(H, list, idx); return { value: null }; }
      growIfNeeded();
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換を適用する。
      list.splice(idx, 0, csConvertStoredValue(v, csStaticTypeOfNode(H, ctx.args?.[1], ctx.s), sysToAlias(list.__elem))); list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    case "InsertRange": {
      if (values.length !== 2) return null;
      const idx = values[0];
      if (!isUnk(H, idx) && (idx < 0 || idx > list.length)) fail("List.InsertRange の位置が範囲外です", "ArgumentOutOfRangeException");
      if (isUnk(H, idx) || isUnk(H, values[1])) { markCollUnknown(H, list, values[0]); return { value: null }; }
      if (!Array.isArray(values[1])) return null;
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：要素ごとの暗黙変換を適用する。
      const srcElemIR = (() => { const t = csStaticTypeOfNode(H, ctx.args?.[1], ctx.s); if (!t) return seqElemType(H, ctx.args?.[1], ctx.s); return t === "string" ? "char" : elemTypeOfTypeText(t); })();
      list.splice(idx, 0, ...values[1].map((x) => csConvertStoredValue(x, srcElemIR, sysToAlias(list.__elem))));
      if (list.length > (list.Capacity ?? 0)) list.Capacity = list.length;
      list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    case "Remove": {
      if (values.length !== 1) return null;
      // XSEM-R14-02：未確定の要素の削除は無言の無操作にせず、結果を
      // 伝播させ状態を未確定にする。
      const sr = searchColl(H, list, searchV(values[0], 0));
      if (sr.unknown) { markCollUnknown(H, list, values[0]); return { value: H.unknown("未確定の要素の削除結果") }; }
      if (sr.index < 0) return { value: false };
      list.splice(sr.index, 1); list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）：実際に削除した場合だけ版数が上がる
      return { value: true };
    }
    case "RemoveAt": {
      if (values.length !== 1) return null;
      const idx = values[0];
      // XSEM-R14-02：未確定の添字は添字0の削除に化かさない。
      if (isUnk(H, idx)) { markCollUnknown(H, list, idx); return { value: null }; }
      if (idx < 0 || idx >= list.length) fail("List.RemoveAt の位置が範囲外です", "ArgumentOutOfRangeException");
      list.splice(idx, 1); list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    case "RemoveRange": {
      if (values.length !== 2) return null;
      const [idx, count] = values;
      // 修正バッチ57：未確定の開始位置・個数は具体化せず状態を
      // 未確定にする（具体的な負数は従来どおり先に止める）。
      if ((typeof idx === "number" && !isUnk(H, idx) && idx < 0) || (typeof count === "number" && !isUnk(H, count) && count < 0))
        fail("List.RemoveRange の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (isUnk(H, idx) || isUnk(H, count)) { markCollUnknown(H, list, idx); return { value: null }; }
      // CS-R10-18：負は ArgumentOutOfRangeException、要素数超過は
      // ArgumentException（Learn List<T>.RemoveRange 例外欄）。
      if (idx < 0 || count < 0) fail("List.RemoveRange の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (idx + count > list.length) fail("List.RemoveRange の範囲が範囲外です", "ArgumentException");
      list.splice(idx, count); list.Count = list.length;
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    case "Reverse": {
      if (values.length === 0) { list.reverse(); bumpEnumVer(list); return { value: null }; } // G04-R29-03 是正（バッチ72）
      if (values.length === 2) {
        const [idx, count] = values;
        // 修正バッチ57：未確定の範囲は具体化せず状態を未確定にする。
        if (isUnk(H, idx) || isUnk(H, count)) { markCollUnknown(H, list, idx); return { value: null }; }
        if (idx < 0 || count < 0 || idx + count > list.length) fail("List.Reverse の範囲が範囲外です", "ArgumentOutOfRangeException");
        const seg = list.slice(idx, idx + count).reverse();
        for (let i = 0; i < count; i++) list[idx + i] = seg[i];
        bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
        return { value: null };
      }
      return null;
    }
    case "Sort": {
      if (values.length !== 0) { unsupported("List<T>.Sort の比較子付きオーバーロード"); return null; }
      // 修正バッチ57：未確定要素を含む並べ替えは順序が定まらないため
      // 状態を未確定にする（比較不能の停止に化かさない）。
      if (hasUnkElem(H, list)) { markCollUnknown(H, list, list[0]); return { value: null }; }
      const copy = [...list];
      copy.sort((a, b) => { const c = compareValues(a, b); if (c === null) fail("要素を比較できません", "InvalidOperationException"); return c; });
      for (let i = 0; i < copy.length; i++) list[i] = copy[i];
      bumpEnumVer(list); // G04-R29-03 是正（バッチ72）
      return { value: null };
    }
    case "BinarySearch": {
      if (values.length !== 1) { if (values.length > 1) unsupported("List<T>.BinarySearch のこのオーバーロード"); return null; }
      // XSEM-R14-02（修正バッチ57）：未確定の検索値・要素は伝播させる
      // （未確定文字列は比較可能な型であり「比較できません」は虚偽）。
      if (isUnk(H, values[0]) || hasUnkElem(H, list)) return { value: H.unknown("未確定の要素を含む二分探索") };
      const bsTarget = searchV(values[0], 0);
      let lo = 0, hi = list.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const c = compareValues(list[mid], bsTarget);
        if (c === null) fail("要素を比較できません", "InvalidOperationException");
        if (c === 0) return { value: mid };
        if (c < 0) lo = mid + 1; else hi = mid - 1;
      }
      return { value: ~lo };
    }
    case "GetRange": {
      if (values.length !== 2) return null;
      const [idx, count] = values;
      // CFAM-CS-R14-01（修正バッチ57）：未確定の個数を 0 へ具体化せず
      // 伝播させる。具体的な負数・開始位置超過は先に止める。
      if ((typeof idx === "number" && !isUnk(H, idx) && idx < 0) || (typeof count === "number" && !isUnk(H, count) && count < 0))
        fail("List.GetRange の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (typeof idx === "number" && !isUnk(H, idx) && idx > list.length)
        fail("List.GetRange の範囲が範囲外です", "ArgumentException");
      if (isUnk(H, idx) || isUnk(H, count)) return { value: H.unknown("未確定の範囲による GetRange") };
      if (idx < 0 || count < 0) fail("List.GetRange の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (idx + count > list.length) fail("List.GetRange の範囲が範囲外です", "ArgumentException");
      return { value: makeList(list.slice(idx, idx + count), list.__elem) };
    }
    case "ToArray": {
      // 修正バッチ72（XSEM-R29-04）：ToArray の実在形は [0] のみ
      // （実 csc CS1501）。個数無検証で実結果付きで受理されていた。
      if (values.length !== 0) return null;
      return { value: withElemSys([...list], list.__elem || inferElemSysFromValues(list)) };
    }
    case "CopyTo": {
      if (values.length < 1 || values.length > 2) return null;
      const dest = values[0];
      const destIdx = values.length === 2 ? values[1] : 0;
      // 修正バッチ57：未確定のコピー先位置は書き込み先を未確定にする。
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      // 修正バッチ68（XPARSE-R25-04）：null 宛てはコンパイル
      // エラーではなく実行時の ArgumentNullException（実 csc は
      // 受理、実ランタイムが送出。Array.Copy の null 是正と同旨）。
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      if (!Array.isArray(dest)) fail("List.CopyTo のコピー先は配列です", "CompileError");
      // 修正バッチ67（XPARSE-R24-03）：コピー先の要素型照合。
      checkCollCopyToDest(H, ctx, list.__elem, dest, fail);
      if (destIdx < 0) fail("List.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (destIdx + list.length > dest.length) fail("List.CopyTo の範囲が範囲外です", "ArgumentException");
      for (let i = 0; i < list.length; i++) dest[destIdx + i] = list[i];
      syncCollection(dest);
      return { value: null };
    }
    case "AsReadOnly": {
      // === 拡張フェーズ2 ブロックX7（C#）：ReadOnlyCollection のライブビュー ===
      // ラップ先リストへの変更がそのまま見えるビューとして返す
      // （dotnet 8.0.428 実走：ラップ後に元リストへ Add すると
      // Count が増える）。ビュー経由の変更は readOnlyInstance と
      // 添字書き込みで NotSupportedException として止める。
      if (values.length !== 0) return null;
      return { value: makeReadOnlyList(list) };
    }
    case "TrimExcess": {
      // 修正バッチ72（XSEM-R29-01）：個数は正本表で検証（List の
      // TrimExcess は [0] のみ。実 csc CS1501）。
      if (!VOID_INSTANCE_COUNTS.List.TrimExcess.includes(values.length)) return null;
      if (list.length < (list.Capacity ?? 0) * 0.9) list.Capacity = list.length;
      return { value: null };
    }
    // 修正バッチ75（XSEM-R32-02）：コレクションレシーバの Object
    // メソッドフォールバックが個数無検証で、ToString(1) 等が型名
    // 文字列を、Equals()／Equals(1, 2) が False を捏造していた。
    // 実 csc 8.0.428 の帰属（主経路／対照経路の2経路で実測）：
    // ToString の引数付き形と Equals() は CS1501、Equals の
    // 2 引数形は静的 Object.Equals へのインスタンス経由アクセス
    // として CS0176。
    case "ToString": {
      if (values.length !== 0)
        fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return { value: `System.Collections.Generic.List\`1[System.${list.__elem || "Object"}]` };
    }
    case "Equals": {
      if (values.length === 0)
        fail(`'Equals' に引数 0 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length >= 2)
        fail(`静的メソッド 'Object.Equals(object, object)' はインスタンス参照ではアクセスできません（CS0176）`, "CompileError");
      return { value: list === values[0] };
    }
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(list, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
function hashSetInstance(set, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  // 修正バッチ57：状態自体が未確定の集合（listInstance と同じ作法）。
  if (set.__unkColl) {
    // 修正バッチ72（XSEM-R29-01）：Clear の個数は正本表で検証する。
    if (method === "Clear" && !VOID_INSTANCE_COUNTS.HashSet.Clear.includes(values.length)) return null;
    if (method === "Clear") { set.length = 0; set.Count = 0; delete set.__unkColl; hsClearSlots(set); return { value: null }; }
    collObjMethodArity(fail, method, values.length); // 修正バッチ75（XSEM-R32-02）
    if (method === "ToString") return { value: `System.Collections.Generic.HashSet\`1[System.${set.__elem || "Object"}]` };
    if (method === "Equals") return { value: values.length === 1 && set === values[0] };
    // 修正バッチ62（XSEM-R19-01）：値非依存検証（listInstance と同旨）。
    if (validateUnknownCollCall("HashSet", method, values.length, unsupported) === "stop") return null;
    // XSEM-R16-01（修正バッチ59）：未確定状態の集合への Add も要素
    // 自体は登録する（決定的に重複する場合は false）。登録しないと
    // 後続のコピー構築・集合演算で要素ごと脱落する。
    if (method === "Add" && values.length === 1) {
      if (set.some((x) => valueEquals(x, values[0]))) return { value: false };
      hsAddElem(set, values[0]);
      return { value: H.unknown("未確定の要素の追加結果") };
    }
    // 修正バッチ70：正本 VOID_INSTANCE_METHODS.HashSet から導出
    // （Clear は上の分岐で処理済み、Add は上の分岐で bool として処理）。
    if (VOID_INSTANCE_METHODS.HashSet.filter((m) => m !== "Clear").includes(method))
      return { value: null };
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  const otherArr = (v) => {
    if (v === null) fail("引数が null です", "ArgumentNullException");
    if (!Array.isArray(v)) fail("引数はコレクションです", "CompileError");
    return [...v];
  };
  switch (method) {
    case "Add": {
      if (values.length !== 1) return null;
      // XSEM-R14-02（修正バッチ57）：未確定の要素は既存要素と一致し
      // 得るため、追加の成否も要素数も具体化しない。
      // XSEM-R16-01（修正バッチ59）：ただし要素自体は登録する。
      // 従来は登録せず状態だけ未確定化していたため、その集合を
      // 集合演算・コンストラクタへ渡すと未確定要素が脱落して
      // 要素数が捏造されていた（配列／List 形の引数は是正済みで、
      // HashSet 変数形だけが残っていた）。
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換を適用する。
      const addV = csConvertStoredValue(values[0], csStaticTypeOfNode(H, ctx.args?.[0], ctx.s), sysToAlias(set.__elem));
      if (isUnk(H, values[0]) || hasUnkElem(H, set)) {
        if (!set.some((x) => valueEquals(x, addV))) hsAddElem(set, addV);
        markCollUnknown(H, set, values[0]);
        return { value: H.unknown("未確定の要素の追加結果") };
      }
      if (set.some((x) => valueEquals(x, addV))) return { value: false };
      hsAddElem(set, addV); set.Count = set.length;
      return { value: true };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本 VOID_INSTANCE_COUNTS
    // で検証する（listInstance の Clear と同旨）。
    case "Clear": {
      if (!VOID_INSTANCE_COUNTS.HashSet.Clear.includes(values.length)) return null;
      set.length = 0; set.Count = 0; hsClearSlots(set); return { value: null };
    }
    case "Contains": {
      if (values.length !== 1) collContainsArity(fail, values.length); // 修正バッチ75（XSEM-R32-01）
      const sr = searchColl(H, set, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(set.__elem)));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    case "Remove": {
      if (values.length !== 1) return null;
      const sr = searchColl(H, set, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(set.__elem)));
      if (sr.unknown) { markCollUnknown(H, set, values[0]); return { value: H.unknown("未確定の要素の削除結果") }; }
      if (sr.index < 0) return { value: false };
      hsRemoveAt(set, sr.index); set.Count = set.length;
      return { value: true };
    }
    case "RemoveWhere": {
      // 修正バッチ72（XSEM-R29-04 の同機構拡張）：実在形は [1] のみ
      // （実 csc CS1501 を実測）。個数無検証で第1述語だけで実行
      // され、除去数が実結果として返っていた。
      if (values.length !== 1) return null;
      // === 拡張フェーズ3 ブロックY2（C#）：述語での一括削除 ===
      const lam = lambdaArg(env, values[0], "HashSet<T>.RemoveWhere の述語");
      if (!lam) return null;
      const elemAlias = sysToAlias(set.__elem);
      const keep = [];
      let removed = 0;
      for (let i = 0; i < set.length; i++) {
        const r = callPredicate(env, lam, set[i], i, elemAlias);
        if (isUnk(H, r)) return { value: H.unknown("未確定の述語結果") };
        if (r === true) removed++;
        else keep.push(set[i]);
      }
      // G04-R28-03：削除スロットは列挙順に空きリストへ戻す。
      const keepSet = new Set(keep);
      hsFilterInPlace(set, (x) => keepSet.has(x));
      set.Count = set.length;
      return { value: removed };
    }
    case "CopyTo": {
      if (values.length < 1 || values.length > 2) return null;
      const dest = values[0];
      const destIdx = values.length === 2 ? values[1] : 0;
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      if (!Array.isArray(dest)) fail("HashSet.CopyTo のコピー先は配列です", "CompileError");
      // 修正バッチ67（XPARSE-R24-03）：コピー先の要素型照合。
      checkCollCopyToDest(H, ctx, set.__elem, dest, fail);
      if (destIdx < 0 || destIdx + set.length > dest.length) fail("HashSet.CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      for (let i = 0; i < set.length; i++) dest[destIdx + i] = set[i];
      syncCollection(dest);
      return { value: null };
    }
    case "UnionWith": {
      if (values.length !== 1) return null;
      // 修正バッチ57：未確定の相手・要素を含む集合演算は状態を
      // 未確定にする（IntersectWith／ExceptWith 等も同じ分岐）。
      if (isUnk(H, values[0]) || (Array.isArray(values[0]) && hasUnkElem(H, values[0])) || hasUnkElem(H, set)) { markCollUnknown(H, set, values[0]); return { value: null }; }
      for (const x of otherArr(values[0])) if (!set.some((y) => valueEquals(x, y))) hsAddElem(set, x);
      set.Count = set.length;
      return { value: null };
    }
    case "IntersectWith": {
      if (values.length !== 1) return null;
      if (isUnk(H, values[0]) || (Array.isArray(values[0]) && hasUnkElem(H, values[0])) || hasUnkElem(H, set)) { markCollUnknown(H, set, values[0]); return { value: null }; }
      const other = otherArr(values[0]);
      // G04-R28-03：実 .NET はスロット昇順に走査して外れた要素を
      // 削除する（空きはその順で積まれる）。
      hsFilterInPlace(set, (x) => other.some((y) => valueEquals(x, y)));
      set.Count = set.length;
      return { value: null };
    }
    case "ExceptWith": {
      if (values.length !== 1) return null;
      if (isUnk(H, values[0]) || (Array.isArray(values[0]) && hasUnkElem(H, values[0])) || hasUnkElem(H, set)) { markCollUnknown(H, set, values[0]); return { value: null }; }
      const other = otherArr(values[0]);
      // G04-R28-03：実 .NET の ExceptWith は相手の列挙順に要素を
      // 削除する（空きはその順で積まれる）。
      for (const x of other) {
        const at = set.findIndex((y) => valueEquals(x, y));
        if (at >= 0) hsRemoveAt(set, at);
      }
      set.Count = set.length;
      return { value: null };
    }
    case "SymmetricExceptWith": {
      if (values.length !== 1) return null;
      if (isUnk(H, values[0]) || (Array.isArray(values[0]) && hasUnkElem(H, values[0])) || hasUnkElem(H, set)) { markCollUnknown(H, set, values[0]); return { value: null }; }
      const other = makeHashSet(otherArr(values[0]), null);
      // G04-R28-03：実 .NET 8.0.428 実測では、相手が HashSet の場合
      // （UniqueFields 経路）は列挙順に「あれば削除、なければ追加」
      // の逐次トグルで追加が空きスロットを再利用するが、配列等の
      // 汎用経路は「相手のうち未保有のものを先に全て追加し、その後
      // で保有していたものを削除する」順序になる（{4,2,3} への
      // SymmetricExceptWith({2,1}) が逐次形の 4,1,3 でなく 4,3,1 に
      // なることを実走で確認）。
      if (values[0]?.__adv === "HashSet") {
        for (const x of other) {
          const at = set.findIndex((y) => valueEquals(x, y));
          if (at >= 0) hsRemoveAt(set, at);
          else hsAddElem(set, x);
        }
      } else {
        const origPresent = other.filter((x) => set.some((y) => valueEquals(x, y)));
        for (const x of other) if (!set.some((y) => valueEquals(x, y))) hsAddElem(set, x);
        // 削除は相手順ではなく自スロット昇順の走査で行われる（実測：
        // {1,2,3,4} への SymmetricExceptWith({4,2}) 後の空き再利用順
        // が ExceptWith（相手順削除）と異なる）。
        hsFilterInPlace(set, (x) => !origPresent.some((y) => valueEquals(x, y)));
      }
      set.Count = set.length;
      return { value: null };
    }
    case "IsSubsetOf": case "IsProperSubsetOf": case "IsSupersetOf": case "IsProperSupersetOf": case "Overlaps": case "SetEquals": {
      if (values.length !== 1) return null;
      // 修正バッチ57：未確定の要素を含む集合比較は伝播させる。
      // CFAM-CS-R15-02（修正バッチ58）：未確定要素があっても、具体
      // 要素同士の包含だけで結論が決まる場合は決定的に答える
      // （例：{a}.IsSubsetOf({u,"a"}) は u の値によらず True。実
      // .NET 8.0.428 実測）。三値で評価し、決まらない場合だけ
      // 未確定へ伝播させる。
      if (isUnk(H, values[0])) return { value: H.unknown("未確定の要素を含む集合比較") };
      if ((Array.isArray(values[0]) && hasUnkElem(H, values[0])) || hasUnkElem(H, set)) {
        const otherU = makeHashSet(otherArr(values[0]), null);
        const sameUnk = (x, y) => isUnk(H, x) && isUnk(H, y) && (x === y || (x?.id != null && x.id === y?.id));
        const definiteIn = (x, coll) => coll.some((y) => (valueEquals(x, y) && !isUnk(H, x) && !isUnk(H, y)) || sameUnk(x, y));
        const possibleIn = (x, coll) => definiteIn(x, coll) || (coll.length > 0 && (isUnk(H, x) || coll.some((y) => isUnk(H, y))));
        // 部分集合の三値：false＝具体要素が相手に含まれ得ない／
        // true＝全要素が決定的に含まれる／unknown＝どちらでもない。
        const subTV = (a, b) => a.some((x) => !possibleIn(x, b)) ? false : a.every((x) => definiteIn(x, b)) ? true : "unknown";
        const sub = subTV(set, otherU);
        const sup = subTV(otherU, set);
        const unk = () => ({ value: H.unknown("未確定の要素を含む集合比較") });
        if (method === "IsSubsetOf") return sub === "unknown" ? unk() : { value: sub };
        if (method === "IsSupersetOf") return sup === "unknown" ? unk() : { value: sup };
        if (method === "SetEquals") {
          if (sub === false || sup === false) return { value: false };
          if (sub === true && sup === true) return { value: true };
          return unk();
        }
        if (method === "Overlaps") {
          const definite = set.some((x) => definiteIn(x, otherU));
          if (definite) return { value: true };
          const possible = set.some((x) => possibleIn(x, otherU));
          return possible ? unk() : { value: false };
        }
        // 真部分集合：包含が決定的に真で、相手に「こちらに含まれ
        // 得ない」要素があれば真。集合として決定的に等しければ偽。
        const properTV = (a, b, ab, ba) => {
          if (ab === false) return false;
          if (ab === true && b.some((y) => !possibleIn(y, a))) return true;
          if (ab === true && ba === true) return false;
          return "unknown";
        };
        const pv = method === "IsProperSubsetOf" ? properTV(set, otherU, sub, sup) : properTV(otherU, set, sup, sub);
        return pv === "unknown" ? unk() : { value: pv };
      }
      const other = makeHashSet(otherArr(values[0]), null);
      const sub = set.every((x) => other.some((y) => valueEquals(x, y)));
      const sup = other.every((x) => set.some((y) => valueEquals(x, y)));
      if (method === "IsSubsetOf") return { value: sub };
      if (method === "IsProperSubsetOf") return { value: sub && other.length > set.length };
      if (method === "IsSupersetOf") return { value: sup };
      if (method === "IsProperSupersetOf") return { value: sup && set.length > other.length };
      if (method === "Overlaps") return { value: set.some((x) => other.some((y) => valueEquals(x, y))) };
      return { value: sub && sup };
    }
    case "TryGetValue": {
      // === 拡張フェーズ2 ブロックX7（C#）：out 書き戻しの一般化 ===
      // out 引数は c-family の引数変換で通常の変数ノードになっており、
      // 高度委譲の api.write で書き戻せる（TryParse と同じ経路）。
      if (values.length !== 2) return null;
      // 修正バッチ57：未確定の検索値は False／既定値へ具体化しない。
      const sr = searchColl(H, set, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(set.__elem)));
      if (sr.unknown) {
        writeOutValue(ctx, 1, H.unknown("未確定の検索結果"));
        return { value: H.unknown("未確定の要素を含む検索") };
      }
      writeOutValue(ctx, 1, sr.index >= 0 ? set[sr.index] : defaultOf(sysToAlias(set.__elem)));
      return { value: sr.index >= 0 };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本表で検証（[0] のみ）。
    case "TrimExcess": {
      if (!VOID_INSTANCE_COUNTS.HashSet.TrimExcess.includes(values.length)) return null;
      return { value: null };
    }
    case "ToString": collObjMethodArity(fail, method, values.length); return { value: `System.Collections.Generic.HashSet\`1[System.${set.__elem || "Object"}]` }; // 修正バッチ75（XSEM-R32-02）
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: set === values[0] };
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(set, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
// === 拡張フェーズ2 ブロックX7（C#）：Queue／Stack／Dictionary／
// StringBuilder／ReadOnlyCollection のインスタンス意味論（ここから） ===
// 意味論は全て dotnet 8.0.428 実走の測定に基づく（EXP2-X7.md）。
function queueInstance(q, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  // 修正バッチ57：状態自体が未確定のコレクション（listInstance と同じ）。
  if (q.__unkColl) {
    // 修正バッチ72（XSEM-R29-01）：Clear の個数は正本表で検証する。
    if (method === "Clear" && !VOID_INSTANCE_COUNTS.Queue.Clear.includes(values.length)) return null;
    if (method === "Clear") { q.length = 0; q.Count = 0; delete q.__unkColl; bumpEnumVer(q); return { value: null }; }
    collObjMethodArity(fail, method, values.length); // 修正バッチ75（XSEM-R32-02）
    if (method === "ToString") return { value: `System.Collections.Generic.Queue\`1[System.${q.__elem || "Object"}]` };
    if (method === "Equals") return { value: values.length === 1 && q === values[0] };
    // 修正バッチ62（XSEM-R19-01）：値非依存検証（listInstance と同旨）。
    if (validateUnknownCollCall("Queue", method, values.length, unsupported) === "stop") return null;
    // 修正バッチ70：正本 VOID_INSTANCE_METHODS.Queue から導出（Clear は上の分岐で処理済み）。
    if (VOID_INSTANCE_METHODS.Queue.filter((m) => m !== "Clear").includes(method)) return { value: null };
    if (method === "TryDequeue" || method === "TryPeek") { writeOutValue(ctx, 0, H.unknown("未確定の要素")); return { value: H.unknown("未確定のコレクションの結果") }; }
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  switch (method) {
    case "Enqueue": {
      if (values.length !== 1) return null;
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換を適用する。
      q.push(csConvertStoredValue(values[0], csStaticTypeOfNode(H, ctx.args?.[0], ctx.s), sysToAlias(q.__elem))); q.Count = q.length;
      bumpEnumVer(q); // G04-R30-02 是正（修正バッチ73）：実 .NET の Queue は Enqueue で版数が上がる
      return { value: null };
    }
    case "Dequeue": {
      if (values.length !== 0) return null;
      if (!q.length) fail("キューが空です", "InvalidOperationException");
      const v = q.shift(); q.Count = q.length;
      bumpEnumVer(q); // G04-R30-02 是正（修正バッチ73）
      return { value: v };
    }
    case "Peek": {
      if (values.length !== 0) return null;
      if (!q.length) fail("キューが空です", "InvalidOperationException");
      return { value: q[0] };
    }
    case "TryDequeue": case "TryPeek": {
      if (values.length !== 1) return null;
      if (!q.length) {
        writeOutValue(ctx, 0, defaultOf(sysToAlias(q.__elem)));
        return { value: false };
      }
      writeOutValue(ctx, 0, q[0]);
      if (method === "TryDequeue") { q.shift(); q.Count = q.length; bumpEnumVer(q); } // G04-R30-02 是正（修正バッチ73）：成功時のみ版数が上がる
      return { value: true };
    }
    case "Contains": {
      if (values.length !== 1) collContainsArity(fail, values.length); // 修正バッチ75（XSEM-R32-01）
      const sr = searchColl(H, q, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(q.__elem)));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本 VOID_INSTANCE_COUNTS で検証する。
    case "Clear": {
      if (!VOID_INSTANCE_COUNTS.Queue.Clear.includes(values.length)) return null;
      q.length = 0; q.Count = 0; bumpEnumVer(q); return { value: null }; // G04-R30-02 是正（修正バッチ73）：Queue の Clear は Dictionary と違い版数が上がる
    }
    case "CopyTo": {
      if (values.length !== 2) return null;
      const [dest, destIdx] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      if (!Array.isArray(dest)) fail("Queue.CopyTo のコピー先は配列です", "CompileError");
      // 修正バッチ67（XPARSE-R24-03）：コピー先の要素型照合。
      checkCollCopyToDest(H, ctx, q.__elem, dest, fail);
      if (destIdx < 0) fail("Queue.CopyTo の開始位置が負です", "ArgumentOutOfRangeException");
      if (destIdx + q.length > dest.length) fail("Queue.CopyTo のコピー先の範囲が不足しています", "ArgumentException");
      for (let i = 0; i < q.length; i++) dest[destIdx + i] = q[i];
      syncCollection(dest);
      return { value: null };
    }
    // 修正バッチ72（XSEM-R29-04）：ToArray の実在形は [0] のみ。
    case "ToArray": {
      if (values.length !== 0) return null;
      return { value: withElemSys([...q], q.__elem || inferElemSysFromValues(q)) };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本表で検証（[0] のみ）。
    case "TrimExcess": {
      if (!VOID_INSTANCE_COUNTS.Queue.TrimExcess.includes(values.length)) return null;
      return { value: null };
    }
    case "ToString": collObjMethodArity(fail, method, values.length); return { value: `System.Collections.Generic.Queue\`1[System.${q.__elem || "Object"}]` }; // 修正バッチ75（XSEM-R32-02）
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: q === values[0] };
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(q, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
function stackInstance(st, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  // 修正バッチ57：状態自体が未確定のコレクション（listInstance と同じ）。
  if (st.__unkColl) {
    // 修正バッチ72（XSEM-R29-01）：Clear の個数は正本表で検証する。
    if (method === "Clear" && !VOID_INSTANCE_COUNTS.Stack.Clear.includes(values.length)) return null;
    if (method === "Clear") { st.length = 0; st.Count = 0; delete st.__unkColl; bumpEnumVer(st); return { value: null }; }
    collObjMethodArity(fail, method, values.length); // 修正バッチ75（XSEM-R32-02）
    if (method === "ToString") return { value: `System.Collections.Generic.Stack\`1[System.${st.__elem || "Object"}]` };
    if (method === "Equals") return { value: values.length === 1 && st === values[0] };
    // 修正バッチ62（XSEM-R19-01）：値非依存検証（listInstance と同旨）。
    if (validateUnknownCollCall("Stack", method, values.length, unsupported) === "stop") return null;
    // 修正バッチ70：正本 VOID_INSTANCE_METHODS.Stack から導出（Clear は上の分岐で処理済み）。
    if (VOID_INSTANCE_METHODS.Stack.filter((m) => m !== "Clear").includes(method)) return { value: null };
    if (method === "TryPop" || method === "TryPeek") { writeOutValue(ctx, 0, H.unknown("未確定の要素")); return { value: H.unknown("未確定のコレクションの結果") }; }
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  switch (method) {
    case "Push": {
      if (values.length !== 1) return null;
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：格納時の暗黙変換を適用する。
      st.unshift(csConvertStoredValue(values[0], csStaticTypeOfNode(H, ctx.args?.[0], ctx.s), sysToAlias(st.__elem))); st.Count = st.length;
      bumpEnumVer(st); // G04-R30-02 是正（修正バッチ73）：実 .NET の Stack は Push で版数が上がる
      return { value: null };
    }
    case "Pop": {
      if (values.length !== 0) return null;
      if (!st.length) fail("スタックが空です", "InvalidOperationException");
      const v = st.shift(); st.Count = st.length;
      bumpEnumVer(st); // G04-R30-02 是正（修正バッチ73）
      return { value: v };
    }
    case "Peek": {
      if (values.length !== 0) return null;
      if (!st.length) fail("スタックが空です", "InvalidOperationException");
      return { value: st[0] };
    }
    case "TryPop": case "TryPeek": {
      if (values.length !== 1) return null;
      if (!st.length) {
        writeOutValue(ctx, 0, defaultOf(sysToAlias(st.__elem)));
        return { value: false };
      }
      writeOutValue(ctx, 0, st[0]);
      if (method === "TryPop") { st.shift(); st.Count = st.length; bumpEnumVer(st); } // G04-R30-02 是正（修正バッチ73）：成功時のみ版数が上がる
      return { value: true };
    }
    case "Contains": {
      if (values.length !== 1) collContainsArity(fail, values.length); // 修正バッチ75（XSEM-R32-01）
      const sr = searchColl(H, st, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(st.__elem)));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本 VOID_INSTANCE_COUNTS で検証する。
    case "Clear": {
      if (!VOID_INSTANCE_COUNTS.Stack.Clear.includes(values.length)) return null;
      st.length = 0; st.Count = 0; bumpEnumVer(st); return { value: null }; // G04-R30-02 是正（修正バッチ73）：Stack の Clear も版数が上がる
    }
    case "CopyTo": {
      if (values.length !== 2) return null;
      const [dest, destIdx] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      if (!Array.isArray(dest)) fail("Stack.CopyTo のコピー先は配列です", "CompileError");
      // 修正バッチ67（XPARSE-R24-03）：コピー先の要素型照合。
      checkCollCopyToDest(H, ctx, st.__elem, dest, fail);
      if (destIdx < 0) fail("Stack.CopyTo の開始位置が負です", "ArgumentOutOfRangeException");
      if (destIdx + st.length > dest.length) fail("Stack.CopyTo のコピー先の範囲が不足しています", "ArgumentException");
      for (let i = 0; i < st.length; i++) dest[destIdx + i] = st[i];
      syncCollection(dest);
      return { value: null };
    }
    // 修正バッチ72（XSEM-R29-04）：ToArray の実在形は [0] のみ。
    case "ToArray": {
      if (values.length !== 0) return null;
      return { value: withElemSys([...st], st.__elem || inferElemSysFromValues(st)) };
    }
    // 修正バッチ72（XSEM-R29-01）：個数は正本表で検証（[0] のみ）。
    case "TrimExcess": {
      if (!VOID_INSTANCE_COUNTS.Stack.TrimExcess.includes(values.length)) return null;
      return { value: null };
    }
    case "ToString": collObjMethodArity(fail, method, values.length); return { value: `System.Collections.Generic.Stack\`1[System.${st.__elem || "Object"}]` }; // 修正バッチ75（XSEM-R32-02）
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: st === values[0] };
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(st, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
function dictInstance(d, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  // 修正バッチ57：状態自体が未確定の辞書（listInstance と同じ作法）。
  if (d.__unkColl) {
    // 修正バッチ72（XSEM-R29-01）：Clear の個数は正本表で検証する。
    // G04-R30-04 是正（バッチ73）：Clear は版数でなく Clear 世代を進める。
    if (method === "Clear" && !VOID_INSTANCE_COUNTS.Dictionary.Clear.includes(values.length)) return null;
    if (method === "Clear") { bumpEnumClearGen(d); bumpEnumClearGen(d.Keys); bumpEnumClearGen(d.Values); d.length = 0; d.__free = []; delete d.__unkColl; syncDict(d); return { value: null }; }
    collObjMethodArity(fail, method, values.length); // 修正バッチ75（XSEM-R32-02）
    if (method === "ToString") return { value: `System.Collections.Generic.Dictionary\`2[System.${d.__keyElem || "Object"},System.${d.__valElem || "Object"}]` };
    if (method === "Equals") return { value: values.length === 1 && d === values[0] };
    // 修正バッチ62（XSEM-R19-01）：値非依存検証（listInstance と同旨）。
    if (validateUnknownCollCall("Dictionary", method, values.length, unsupported) === "stop") return null;
    // 修正バッチ62：Add の1引数形は KeyValuePair 引数の場合だけ
    // 実在する（実 csc では通常キーの引数不足は CS7036）。検証表は
    // 個数だけを見るため、引数の形はこちらで具体側に揃える。
    if (method === "Add" && values.length === 1 && values[0]?.__adv !== "KeyValuePair") return null;
    // CFAM-CS-R16-03／XSEM-R16-02（修正バッチ59）：未確定状態の
    // 辞書への Add もエントリ自体は登録する（dictPut が syncDict
    // で Keys／Values も再構築する）。登録しないと後から加えた
    // 具体キーがビューから脱落していた。
    if (method === "Add" && values.length === 2) { dictPut(d, values[0], values[1], fail, "add"); return { value: null }; }
    if (method === "Add" && values.length === 1 && values[0]?.__adv === "KeyValuePair") { dictPut(d, values[0].Key, values[0].Value, fail, "add"); return { value: null }; }
    // 修正バッチ70：正本 VOID_INSTANCE_METHODS.Dictionary から導出
    // （Add／Clear は上の分岐で処理済み。CopyTo は validateUnknownCollCall
    // 側で先に汎用停止へ委ねられるため実質到達しないが表と一致させる）。
    if (VOID_INSTANCE_METHODS.Dictionary.filter((m) => m !== "Add" && m !== "Clear").includes(method)) return { value: null };
    // R17-01 スイープ派生（修正バッチ60）：Remove／TryAdd は未確定
    // キーと衝突し得るため、物理エントリを変えなくても要素数が
    // 変わり得る。ビュー側の要素数の未確定化を伴わせる（従来は
    // 結果だけ未確定で Keys.Count が操作前の実数のまま残っていた）。
    if (method === "Remove") {
      if (values.length === 2) writeOutValue(ctx, 1, H.unknown("未確定の値"));
      markDictViewsUnknown(H, d, values[0]);
      return { value: H.unknown("未確定のキーの削除結果") };
    }
    if (method === "TryAdd" && values.length === 2) {
      markDictViewsUnknown(H, d, values[0]);
      return { value: H.unknown("未確定のキーの追加結果") };
    }
    if (method === "TryGetValue") writeOutValue(ctx, 1, H.unknown("未確定の値"));
    return { value: H.unknown(`未確定のコレクションの ${method}`) };
  }
  switch (method) {
    case "Add": {
      // XSEM-R14-02（修正バッチ57）：未確定のキーは既存キーと一致し
      // 得るため、追加も要素数も具体化しない（値は未確定でもキー
      // が具体的であれば従来どおり正確に追加できる）。
      // CFAM-CS-R16-03／XSEM-R16-02（修正バッチ59）：ただしエントリ
      // 自体は登録する。従来は登録せず状態だけ未確定化していた
      // ため、コピー構築で要素が脱落し（Count 0 の捏造）、Keys／
      // Values ビューが空になっていた。同一同一性のキーが既に
      // あれば実 C# どおり決定的に ArgumentException。
      // 修正バッチ67（XPARSE-R24-07 隣接表面）：キー・値の暗黙変換を適用する。
      const convK = (v, i) => csConvertStoredValue(v, csStaticTypeOfNode(H, ctx.args?.[i], ctx.s), d.__keyAlias);
      const convV = (v, i) => csConvertStoredValue(v, csStaticTypeOfNode(H, ctx.args?.[i], ctx.s), d.__valAlias);
      if (values.length === 2 && isUnk(H, values[0])) { dictPut(d, convK(values[0], 0), convV(values[1], 1), fail, "add"); markDictUnknown(H, d, values[0]); return { value: null }; }
      if (values.length === 1 && values[0]?.__adv === "KeyValuePair" && isUnk(H, values[0].Key)) { dictPut(d, values[0].Key, values[0].Value, fail, "add"); markDictUnknown(H, d, values[0].Key); return { value: null }; }
      if (values.length === 2) { dictPut(d, convK(values[0], 0), convV(values[1], 1), fail, "add"); return { value: null }; }
      if (values.length === 1 && values[0]?.__adv === "KeyValuePair") {
        dictPut(d, values[0].Key, values[0].Value, fail, "add");
        return { value: null };
      }
      return null;
    }
    case "Clear": {
      // 修正バッチ72（XSEM-R29-01）：個数は正本 VOID_INSTANCE_COUNTS
      // で検証する（listInstance の Clear と同旨）。
      if (!VOID_INSTANCE_COUNTS.Dictionary.Clear.includes(values.length)) return null;
      // G04-R30-04 是正（修正バッチ73）：実 .NET 8 の Dictionary.Clear
      // は版数を上げない（バッチ72では List と対称に上げていたため
      // 虚偽の例外になっていた）。列挙は空になって終了するだけなの
      // で、Clear 世代カウンタを進める（ビュー側も連動させる）。
      bumpEnumClearGen(d); bumpEnumClearGen(d.Keys); bumpEnumClearGen(d.Values);
      d.length = 0; d.__free = [];
      syncDict(d);
      return { value: null };
    }
    case "ContainsKey": {
      if (values.length !== 1) return null;
      if (values[0] === null) fail("キーが null です", "ArgumentNullException");
      // XSEM-R14-02（修正バッチ57）：未確定のキー・既存キーは False
      // へ具体化せず伝播させる。
      const sr = searchColl(H, dictEntries(d).map((e) => e.Key), csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], d.__keyAlias));
      if (sr.unknown) return { value: H.unknown("未確定のキーを含む検索") };
      return { value: sr.index >= 0 };
    }
    case "ContainsValue": {
      if (values.length !== 1) return null;
      const sr = searchColl(H, dictEntries(d).map((e) => e.Value), csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], d.__valAlias));
      if (sr.unknown) return { value: H.unknown("未確定の値を含む検索") };
      return { value: sr.index >= 0 };
    }
    case "Remove": {
      if (values.length !== 1 && values.length !== 2) return null;
      const key = csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], d.__keyAlias);
      if (key === null) fail("キーが null です", "ArgumentNullException");
      // XSEM-R14-02：未確定のキーの削除は無言の無操作にしない。
      if (isUnk(H, key)) {
        markDictUnknown(H, d, key);
        if (values.length === 2) writeOutValue(ctx, 1, H.unknown("未確定の値"));
        return { value: H.unknown("未確定のキーの削除結果") };
      }
      const i = dictFind(d, key);
      if (i < 0) {
        if (values.length === 2) writeOutValue(ctx, 1, defaultOf(d.__valAlias));
        return { value: false };
      }
      const old = d[i].Value;
      d[i] = null;
      d.__free.push(i);
      syncDict(d);
      if (values.length === 2) writeOutValue(ctx, 1, old);
      return { value: true };
    }
    case "TryAdd": {
      if (values.length !== 2) return null;
      // 修正バッチ57：未確定のキーは既存キーと一致し得るため具体化
      // しない。
      // 修正バッチ59（R16-03 同根）：エントリ自体は登録する（同一
      // 同一性の既存キーは dictPut の try 規則で決定的に false）。
      if (isUnk(H, values[0])) {
        if (dictFind(d, values[0]) >= 0) return { value: false };
        dictPut(d, values[0], values[1], fail, "add");
        markDictUnknown(H, d, values[0]);
        return { value: H.unknown("未確定のキーの追加結果") };
      }
      return { value: dictPut(d, values[0], values[1], fail, "try") };
    }
    case "TryGetValue": {
      if (values.length !== 2) return null;
      const key = csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], d.__keyAlias);
      if (key === null) fail("キーが null です", "ArgumentNullException");
      // XSEM-R14-02（修正バッチ57）：未確定のキーは False／既定値へ
      // 具体化せず、成否も out 値も伝播させる。
      const sr = searchColl(H, dictEntries(d).map((e) => e.Key), key);
      if (sr.unknown) {
        writeOutValue(ctx, 1, H.unknown("未確定の値"));
        return { value: H.unknown("未確定のキーを含む検索") };
      }
      writeOutValue(ctx, 1, sr.index >= 0 ? dictEntries(d)[sr.index].Value : defaultOf(d.__valAlias));
      return { value: sr.index >= 0 };
    }
    case "GetValueOrDefault": {
      if (values.length < 1 || values.length > 2) return null;
      const key = csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], d.__keyAlias);
      if (key === null) fail("キーが null です", "ArgumentNullException");
      const sr = searchColl(H, dictEntries(d).map((e) => e.Key), key);
      if (sr.unknown) return { value: H.unknown("未確定のキーを含む検索") };
      if (sr.index >= 0) return { value: dictEntries(d)[sr.index].Value };
      return { value: values.length === 2 ? values[1] : defaultOf(d.__valAlias) };
    }
    case "EnsureCapacity": {
      if (values.length !== 1) return null;
      const n = values[0];
      // XSEM-R13-02 同根（修正バッチ56）：未確定の容量は「容量は整数
      // です」の虚偽原因で止めず、戻り値だけを未確定として伝播させる
      // （内容は変わらない）。
      if (isUnk(H, n)) return { value: H.unknown("未確定の容量") };
      if (!Number.isInteger(n)) fail("容量は整数です", "CompileError");
      if (n < 0) fail("容量が負です", "ArgumentOutOfRangeException");
      if (n > (d.__cap ?? 0)) d.__cap = hashGetPrime(n);
      return { value: d.__cap ?? 0 };
    }
    case "TrimExcess": {
      // 修正バッチ72（XSEM-R29-01）：個数は正本 VOID_INSTANCE_COUNTS
      // で検証する（Dictionary は [0, 1]）。
      if (!VOID_INSTANCE_COUNTS.Dictionary.TrimExcess.includes(values.length)) return null;
      // 修正バッチ72（G05-R29-03）：1引数形の capacity 値域を実
      // ランタイムどおり検証する。capacity < 0 または capacity <
      // Count は ArgumentOutOfRangeException（実 .NET 8.0.428 実走
      // で確認：Count=1 で TrimExcess(-1)／TrimExcess(0) が送出、
      // TrimExcess(1)／(5) は成功、Count=0 で TrimExcess(0) は
      // 成功）。未確定の capacity は例外の成否が値に依存するため
      // 具体化せず通す（EnsureCapacity の未確定容量と同じ作法）。
      if (values.length === 1) {
        const cap = values[0];
        if (typeof cap === "number" && !isUnk(H, cap) && (cap < 0 || cap < d.Count))
          fail("Dictionary.TrimExcess の容量が要素数を下回っています", "ArgumentOutOfRangeException");
      }
      const newCap = hashGetPrime(d.Count);
      if (newCap < (d.__cap ?? 0)) d.__cap = newCap;
      return { value: null };
    }
    case "ToString": collObjMethodArity(fail, method, values.length); return { value: `System.Collections.Generic.Dictionary\`2[System.${d.__keyElem || "Object"},System.${d.__valElem || "Object"}]` }; // 修正バッチ75（XSEM-R32-02）
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: d === values[0] };
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(d, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
function sbInstance(sb, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { args, values, s } = ctx;
  const anyUnknown = values.some((v) => isUnk(H, v));
  // XPATH-R10-6 是正（バッチ53）：未確定の引数を追記・挿入した
  // StringBuilder は内容自体が未確定になる。従来は sb を無変更のまま
  // 「未確定の値を含む StringBuilder」という式の値だけを返していたため、
  // 文として Append した後に ToString() すると追記前の文字列が捏造
  // されていた。sb に未確定印を付け、以後は内容を読む操作を未確定値
  // として扱う（Clear でだけ確定状態へ戻る）。
  const markUnknown = () => {
    sb.__unk = true;
    // CFAM-CS-R14-04（修正バッチ57）：内容が未確定になれば長さ・
    // 容量も未確定である。従来は Append(未確定) 後も Length が
    // 追記前の具体値のまま残り、条件分岐が単一パスに化けていた。
    // XPATH-R15-01（修正バッチ58）：加算系（Append／AppendLine の
    // 単一引数、Insert の値引数）で未確定になった場合は、長さを
    // 基底の未確定文字列＋それまでの具体長の線形式で合成する。
    const addVal =
      (method === "Append" || method === "AppendLine") && values.length === 1 && isUnk(H, values[0])
        ? values[0]
        : method === "Insert" && values.length === 2 && isUnk(H, values[1])
          ? values[1]
          : null;
    if (addVal && !sb.__lenBase) {
      // XPATH-R17-01（修正バッチ60）：追加値が部分文字列の場合は基底へ
      // 分解して基底・オフセットへ繰り込む（さもないと Length の
      // アトムが部分文字列側に付き、基底の長さ条件と相関しない）。
      const decA = addVal.__subBase ? sbConcatDecompose(H, addVal) : null;
      if (decA && decA.base) {
        sb.__lenBase = decA.base;
        sb.__lenOffset = sb.__str.length + decA.len;
      } else {
        sb.__lenBase = addVal;
        sb.__lenOffset = sb.__str.length;
      }
      sbRefreshLength(sb);
    } else if (addVal && sb.__lenBase && sb.__lenBase.id === addVal.id) {
      sbRefreshLength(sb);
    } else {
      // 基底が2つになる形・加算系でない形は線形式を維持できない。
      sb.__lenBase = null;
      sb.__lenOffset = 0;
      sb.Length = derivedUnknown("未確定の StringBuilder の長さ", sb.__str);
    }
    sb.Capacity = derivedUnknown("未確定の StringBuilder の容量", sb.__str);
    // XPATH-R17-02（修正バッチ60）：部品列の追跡は、末尾への Append
    // （単一引数）で未確定化した場合だけ継続できる。それ以外の形
    // （Insert・AppendLine・非加算系）では追跡を諦める。
    if (method === "Append" && values.length === 1 && isUnk(H, values[0])) {
      if (Array.isArray(sb.__parts)) sb.__parts.push(values[0]);
    } else sb.__parts = null;
    return { value: sb };
  };
  // XPATH-R15-01（修正バッチ58）：未確定状態での変更に合わせて
  // 長さの線形式を維持・更新・破棄する。
  const noteSbMutation = () => {
    const addVal =
      (method === "Append" || method === "AppendLine") && values.length === 1 && isUnk(H, values[0])
        ? values[0]
        : method === "Insert" && values.length === 2 && isUnk(H, values[1])
          ? values[1]
          : null;
    if (addVal) {
      if (sb.__lenBase && sb.__lenBase.id !== addVal.id) sbDropLengthForm(sb);
      return;
    }
    if (values.some((v) => isUnk(H, v))) {
      // 変化量の確定しない未確定引数の変更は線形式を維持できない。
      if (sb.__lenBase) sbDropLengthForm(sb);
      return;
    }
    if (!sb.__lenBase) return;
    if (method === "Append" && values.length === 1 && typeof values[0] === "string") {
      sb.__lenOffset += values[0].length;
      sbRefreshLength(sb);
    } else if (method === "AppendLine" && values.length === 0) {
      sb.__lenOffset += 1;
      sbRefreshLength(sb);
    } else if (method === "AppendLine" && values.length === 1 && typeof values[0] === "string") {
      sb.__lenOffset += values[0].length + 1;
      sbRefreshLength(sb);
    } else if (method === "Insert" && values.length === 2 && typeof values[1] === "string") {
      sb.__lenOffset += values[1].length;
      sbRefreshLength(sb);
    } else if (method === "Remove" && values.length === 2 && typeof values[1] === "number") {
      if (sb.__lenOffset >= values[1]) {
        sb.__lenOffset -= values[1];
        sbRefreshLength(sb);
      } else sbDropLengthForm(sb);
    } else if (method === "Replace") {
      // 置換回数が未確定のため長さ変化は確定しない（同長の置換のみ維持）。
      const sameLen =
        typeof values[0] === "string" && typeof values[1] === "string" &&
        values[0].length === values[1].length;
      if (!sameLen) sbDropLengthForm(sb);
    }
  };
  if (sb.__unk) {
    // 修正バッチ62（XSEM-R19-03）：内容が未確定でもメンバー存在・
    // 引数個数は値に依存しないため、具体 StringBuilder と同じ検証
    // を先に行う（実 csc 8.0.428：Append() は CS1501、Append の
    // 4引数は CS1501、存在しないメンバーは CS1061）。AppendFormat
    // の書式文字列も具体側と同じ検証を通す。
    // 修正バッチ78（G05-F3-08）：Insert の個数不正と AppendLine
    // の個数・型不正は、具体側（バッチ77 G05-F2-02）と実
    // Roslyn csc 8.0.428 の帰属に合わせて未確定内容側にも接続
    // する：Insert の 2〜4個以外は CS1501、AppendLine の3個
    // 以上は CS1501、2引数形の第1引数が IFormatProvider へ変換
    // できない形は CS1503。Append／Remove／ToString／Clear の
    // 個数形は fix62 R19-03 のピンのとおり従来の汎用停止を維持
    // する。あわせて fix62 の AppendLine(1, 2) ピンは CS1503
    // 期待へ追随させた（実測根拠はバッチ78レーン報告）。
    if (method === "Insert" && (values.length < 2 || values.length > 4))
      fail(`'Insert' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (method === "AppendLine" && values.length >= 3)
      fail(`'AppendLine' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
    if (method === "AppendLine" && values.length === 2) {
      let tSb = null;
      try { tSb = H.typeOf(args[0], s); } catch { tSb = null; }
      const providerOkSb = args[0]?.k === "member" || (!!tSb && (String(tSb).includes("CultureInfo") || String(tSb).includes("IFormatProvider")));
      if (tSb && !providerOkSb)
        fail(`引数を 'System.IFormatProvider' へ変換できません（CS1503）`, "CompileError");
    }
    if (validateUnknownCollCall("StringBuilder", method, values.length, unsupported) === "stop") return null;
    if (method === "AppendFormat" && typeof values[0] === "string")
      validateFormatString(values[0], values.length - 1, fail);
    // XSEM-R14-03（修正バッチ57）：内容が未確定でも、具体的に与え
    // られた範囲の検証は値に依存しないため先に行う（長さも未確定
    // なので、長さに依存しない検証だけを行う）。
    if (method === "Remove" && values.length === 2) {
      const [st, ln] = values;
      if (typeof st === "number" && !isUnk(H, st) && st < 0) fail("StringBuilder.Remove の開始位置が負です", "ArgumentOutOfRangeException");
      if (typeof ln === "number" && !isUnk(H, ln) && ln < 0) fail("StringBuilder.Remove の長さが負です", "ArgumentOutOfRangeException");
    }
    if (method === "Replace" && values.length === 4) {
      const st = values[2], ln = values[3];
      if (typeof st === "number" && !isUnk(H, st) && st < 0) fail("StringBuilder.Replace の開始位置が負です", "ArgumentOutOfRangeException");
      if (typeof ln === "number" && !isUnk(H, ln) && ln < 0) fail("StringBuilder.Replace の長さが負です", "ArgumentOutOfRangeException");
    }
    if (method === "ToString" && values.length === 2) {
      const [st, ln] = values;
      if (typeof st === "number" && !isUnk(H, st) && st < 0) fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
      if (typeof ln === "number" && !isUnk(H, ln) && ln < 0) fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
    }
    if (method === "Insert" && values.length >= 2) {
      const idx = values[0];
      if (typeof idx === "number" && !isUnk(H, idx) && idx < 0) fail("StringBuilder.Insert の位置が範囲外です", "ArgumentOutOfRangeException");
    }
    if (method === "Clear") {
      sb.__unk = false;
      sb.__str = "";
      sb.__parts = [];
      sb.Length = 0;
      sb.__lenBase = null;
      sb.__lenOffset = 0;
      sb.__chunks = null; // G04-R30-05 是正（修正バッチ73）：未確定履歴のチャンクは追跡できない
      return { value: sb };
    }
    if (["Append", "AppendLine", "Insert", "Remove", "Replace"].includes(method)) {
      // XPATH-R17-02（修正バッチ60）：部品列の維持（末尾 Append 系だけ
      // 追記でき、それ以外の変更では追跡を諦める）。
      if (Array.isArray(sb.__parts)) {
        if (method === "Append" && values.length === 1) {
          const v0 = values[0];
          if (isUnk(H, v0)) sb.__parts.push(v0);
          else if (typeof v0 === "string" || typeof v0 === "number" || typeof v0 === "boolean")
            sb.__parts.push(csToString(H, v0, args[0], s));
          else sb.__parts = null;
        } else if (method === "AppendLine" && values.length === 0) {
          sb.__parts.push("\n");
        } else if (method === "AppendLine" && values.length === 1 && typeof values[0] === "string") {
          sb.__parts.push(values[0], "\n");
        } else sb.__parts = null;
      }
      noteSbMutation();
      return { value: sb };
    }
    // XPATH-R17-02（修正バッチ60）：部品列が追跡できている場合、
    // ToString() は Concat／+ と同じ正準形（op:"+" の記号木）へ
    // 畳み込む。従来は別の派生アトムだったため、同一内容の文字列
    // との等号比較が「未対応」で停止していた。
    if (method === "ToString" && values.length === 0 && Array.isArray(sb.__parts) && sb.__parts.length > 0) {
      let accP = null;
      for (const o of sb.__parts) {
        if (accP === null) { accP = o; continue; }
        if (!isUnk(H, accP) && !isUnk(H, o) && typeof accP === "string" && typeof o === "string")
          accP = accP + o;
        else
          accP = { ...contractUnknown(`${formatModelValue(accP)} + ${formatModelValue(o)}`), op: "+", a: accP, b: o };
      }
      if (accP !== null) return { value: accP };
    }
    return { value: H.unknown("未確定の StringBuilder の内容") };
  }
  const textOf = (v, argNode) => csToString(H, v, argNode, s);
  const charArrayText = (v, argNode) => {
    if (!Array.isArray(v)) return null;
    const shape = argNode ? H.csArrayShape(argNode, s, null) : null;
    if (shape?.elem === "char" || elemSysOfValue(v) === "Char" ||
        (v.length > 0 && v.every((x) => typeof x === "string" && x.length === 1)))
      return v.map((c) => (typeof c === "string" ? c : String.fromCharCode(c))).join("");
    return null;
  };
  const appendText = (text) => {
    // G04-R30-05 是正（修正バッチ73）：追記はチャンク模型で容量を
    // 維持する（チャンク追跡が無効な履歴では従来の倍増規則）。
    if (sbChunksActive(sb)) {
      sbChunksAppend(sb, text.length, fail);
      sb.__str = sb.__str + text;
      sb.__parts = sb.__str ? [sb.__str] : [];
      sb.Length = sb.__str.length;
    } else sbSetText(sb, sb.__str + text, fail);
    return { value: sb };
  };
  switch (method) {
    case "Append": {
      // 修正バッチ76（G05-F1-04）：具体 StringBuilder の Append の
      // 個数不一致が汎用停止に落ちていた。実 csc 8.0.428 の帰属
      // （主経路／対照経路の2経路で実測）：Append() は CS1501、
      // 4 引数形も CS1501。帰属表 UNKNOWN_COLL_METHODS.
      // StringBuilder.Append の実在形 [1, 2, 3] と一致させる。
      // 未確定内容側は fix62 R19-03 のピンのとおり従来の汎用停止
      // を維持する（本分岐は具体側のみ）。
      if (values.length === 0 || values.length > 3)
        fail(`'Append' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // XSEM-R17-02 同根（修正バッチ60）：値自体は未確定でなくても、
      // その文字列化が未確定になる値（未確定のキー／値を含む対、
      // 未確定内容の StringBuilder 等）は、文字列化結果を焼き込まず
      // 内容未確定として扱う（AppendJoin の深い検査と同じ作法）。
      if (anyUnknown || anyUnkValue(H, values[0])) return markUnknown();
      if (values.length === 1) {
        const cat = charArrayText(values[0], args[0]);
        if (cat !== null) return appendText(cat);
        return appendText(textOf(values[0], args[0]));
      }
      if (values.length === 2) {
        const [v, count] = values;
        if (typeof v === "string" && v.length === 1 && typeof count === "number") {
          if (count < 0) fail("繰り返し回数が負です", "ArgumentOutOfRangeException");
          return appendText(v.repeat(count));
        }
        return null;
      }
      if (values.length === 3) {
        const [v, start, count] = values;
        if (v?.__adv === "StringBuilder") {
          if (start < 0 || count < 0 || start + count > v.Length)
            fail("StringBuilder.Append の範囲が範囲外です", "ArgumentOutOfRangeException");
          return appendText(v.__str.slice(start, start + count));
        }
        const cat = charArrayText(v, args[0]);
        if (cat !== null) {
          if (start < 0 || count < 0 || start + count > cat.length)
            fail("StringBuilder.Append の範囲が範囲外です", "ArgumentOutOfRangeException");
          return appendText(cat.slice(start, start + count));
        }
        return null;
      }
      return null;
    }
    case "AppendLine": {
      // 修正バッチ77（G05-F2-02）：具体 StringBuilder の
      // AppendLine の個数・型不正が汎用停止に落ちていた。実在形
      // は0／1個と (IFormatProvider, 補間ハンドラ) の2個形で、実
      // Roslyn csc 8.0.428 の2経路実測：AppendLine(1, 2) は
      // 第1引数が IFormatProvider へ変換不能で CS1503、3個以上
      // は CS1501。未確定内容側（__unk 分岐）は fix62 のピンの
      // とおり従来の汎用停止を維持する（本分岐は具体側のみ）。
      if (values.length >= 3)
        fail(`'AppendLine' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      if (values.length === 2) {
        let tL = null;
        try { tL = H.typeOf(args[0], s); } catch { tL = null; }
        const providerOk = args[0]?.k === "member" || (!!tL && (String(tL).includes("CultureInfo") || String(tL).includes("IFormatProvider")));
        if (tL && !providerOk)
          fail(`引数を 'System.IFormatProvider' へ変換できません（CS1503）`, "CompileError");
        return null;
      }
      if (anyUnknown || (values.length === 1 && anyUnkValue(H, values[0]))) return markUnknown(); // R17-02 同根（Append と同じ）
      if (values.length === 0) return appendText("\n");
      if (values.length === 1) return appendText(textOf(values[0], args[0]) + "\n");
      return null;
    }
    case "AppendFormat": {
      // XSEM-R13-03 同根（修正バッチ56）：未確定の書式・引数は未対応で
      // 止めず、内容が未確定になったものとして扱う（Append と統一）。
      // XSEM-R14-03（修正バッチ57）：書式が具体的であれば書式検証は
      // 値に依存しないため先に行う（String.Format と同じ）。
      if (typeof values[0] === "string" && !isUnk(H, values[0])) {
        validateFormatString(values[0], values.length - 1, fail);
        // XSEM-R17-03（修正バッチ60）：書式指定の値非依存検証を
        // 未確定で短絡する前に行う（String.Format と同根）。
        validateFormatSpecsForUnknownArgs(H, values[0], values.slice(1), args.slice(1), s, fail);
      }
      if (anyUnknown) return markUnknown();
      if (values.length < 1 || typeof values[0] !== "string") return null;
      const result = stringFormat(H, values[0], values.slice(1), args.slice(1), s, fail);
      if (isUnk(H, result)) return { value: result };
      return appendText(result);
    }
    case "AppendJoin": {
      if (values.length !== 2) return null;
      // XSEM-R13-02 同根（修正バッチ56）：未確定の区切り・コレクション
      // は内容が未確定になったものとして扱う（Append と統一）。
      // CFAM-CS-R14-02 同根（修正バッチ57）：要素が未確定のコレク
      // ションも同じ扱いにする（文字列化で漏らさない）。
      if (anyUnknown || anyUnkValue(H, values[1]) || anyUnkValue(H, values[0])) return markUnknown();
      const [sep, coll] = values;
      if (coll === null) fail("結合するコレクションが null です", "ArgumentNullException");
      const items = collectionItems(coll);
      if (items === null) fail("StringBuilder.AppendJoin の引数はコレクションです", "CompileError");
      const sepText = typeof sep === "string" ? sep : textOf(sep, args[0]);
      const parts = items.map((x, i) => (x === null ? "" : textOf(x, null)));
      return appendText(parts.join(sepText));
    }
    case "Clear": {
      if (values.length !== 0) return null;
      // G04-R30-05 是正（修正バッチ73）：Clear は Length = 0 と同じ
      // チャンク畳み込みを通り、Capacity は履歴依存の値になる。
      sbChunksTruncate(sb, 0);
      sb.__str = ""; sb.Length = 0; sb.__parts = [];
      return { value: sb };
    }
    case "CopyTo": {
      if (values.length !== 4) return null;
      const [srcIdx, dest, destIdx, count] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      // XSEM-R13-02 同根（修正バッチ56）：未確定の引数がある場合は
      // コピー範囲が定まらないため、書き込み先の要素は全て未確定に
      // なったものとして扱う（String.CopyTo と同じ扱い）。
      if (anyUnknown) {
        // XSEM-R14-03 同根（修正バッチ57）：具体的に与えられた側の
        // 範囲は値に依存せず検証できるため先に行う。
        const cn = (v) => (v !== undefined && !isUnk(H, v) && typeof v === "number" ? v : null);
        const sI = cn(srcIdx), dI = cn(destIdx), ct = cn(count);
        if (sI !== null && (sI < 0 || sI > sb.Length)) fail("StringBuilder.CopyTo の開始位置が範囲外です", "ArgumentException");
        if (ct !== null && ct < 0) fail("StringBuilder.CopyTo の個数が負です", "ArgumentOutOfRangeException");
        if (sI !== null && ct !== null && sI + ct > sb.Length) fail("StringBuilder.CopyTo の範囲が文字列の範囲外です", "ArgumentException");
        if (dI !== null && dI < 0) fail("StringBuilder.CopyTo のコピー先位置が負です", "ArgumentOutOfRangeException");
        if (dI !== null && ct !== null && Array.isArray(dest) && dI + ct > dest.length) fail("StringBuilder.CopyTo のコピー先の範囲が不足しています", "ArgumentException");
        if (Array.isArray(dest)) {
          for (let i = 0; i < dest.length; i++) dest[i] = H.unknown("未確定のコピーによる要素");
          syncCollection(dest);
        }
        return { value: null };
      }
      if (!Array.isArray(dest)) fail("StringBuilder.CopyTo のコピー先は char[] です", "CompileError");
      if (srcIdx < 0 || srcIdx > sb.Length) fail("StringBuilder.CopyTo の開始位置が範囲外です", "ArgumentException");
      if (count < 0) fail("StringBuilder.CopyTo の個数が負です", "ArgumentOutOfRangeException");
      if (srcIdx + count > sb.Length) fail("StringBuilder.CopyTo の範囲が文字列の範囲外です", "ArgumentException");
      if (destIdx < 0) fail("StringBuilder.CopyTo のコピー先位置が負です", "ArgumentOutOfRangeException");
      if (destIdx + count > dest.length) fail("StringBuilder.CopyTo のコピー先の範囲が不足しています", "ArgumentException");
      for (let i = 0; i < count; i++) dest[destIdx + i] = sb.__str[srcIdx + i];
      syncCollection(dest);
      return { value: null };
    }
    case "EnsureCapacity": {
      if (values.length !== 1) return null;
      const n = values[0];
      // XSEM-R13-02 同根（修正バッチ56）：未確定の容量は「容量は整数
      // です」の虚偽原因で止めず、戻り値だけを未確定として伝播させる
      // （内容は変わらない）。
      // CFAM-CS-R16-07（修正バッチ59）：容量の状態自体も未確定に
      // する。従来は戻り値だけ未確定で内部状態が初期値のまま残り、
      // 後続の Capacity 読みが具体値（16）を捏造していた（実
      // .NET 8.0.428：容量は max(既存, n) で n に依存する）。
      if (isUnk(H, n)) {
        sb.Capacity = derivedUnknown("未確定の StringBuilder の容量", n);
        return { value: H.unknown("未確定の容量") };
      }
      if (!Number.isInteger(n)) fail("容量は整数です", "CompileError");
      if (n < 0) fail("容量が負です", "ArgumentOutOfRangeException");
      if (n > sb.MaxCapacity) fail("StringBuilder の最大容量を超えています", "ArgumentOutOfRangeException");
      if (n > sb.Capacity) {
        // G04-R30-05 是正（修正バッチ73）：EnsureCapacity は実物では
        // Capacity セッタと同じ末尾チャンクの作り替えになる。
        if (sbChunksActive(sb)) sbChunksSetCapacity(sb, n);
        else sb.Capacity = n;
      }
      return { value: sb.Capacity };
    }
    case "Equals": {
      // 修正バッチ76（G05-F1-04）：StringBuilder も Object メソッド
      // 検証の対象に含める。Equals(1, 2) は汎用停止だったが実 csc
      // は CS0176、Equals() は CS1501（主経路／対照経路の2経路で
      // 実測）。
      collObjMethodArity(fail, method, values.length);
      const other = values[0];
      // XSEM-R13-03 同根（修正バッチ56）：未確定の比較相手を false に
      // 具体化せず未確定を伝播させる。
      if (isUnk(H, other)) return { value: H.unknown("未確定の値との比較") };
      // CFAM-CS-R16-06（修正バッチ59）：どちらか一方でも内容が
      // 未確定の StringBuilder 同士の比較は、内容の同一性が定まら
      // ないため False へ具体化せず伝播させる（実 .NET 8.0.428：
      // "ab" と u の比較は u="ab" で True）。
      if (sb.__unk || other?.__unk) return { value: H.unknown("未確定の内容との比較") };
      if (other?.__adv === "StringBuilder") return { value: other.__str === sb.__str };
      if (typeof other === "string") return { value: other === sb.__str };
      return { value: false };
    }
    case "Insert": {
      // 修正バッチ77（G05-F2-02）：具体 StringBuilder の Insert の
      // 個数不正（1個形を含む）が汎用停止に落ちていた。実在形は
      // 2〜4個で、実 Roslyn csc 8.0.428 の2経路実測では不足・
      // 超過とも CS1501（string.Insert の CS7036 とは異なる）。
      if (values.length < 2 || values.length > 4)
        fail(`'Insert' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      const idx = values[0];
      // XSEM-R13-02 同根（修正バッチ56）：未確定の挿入位置は「挿入位置
      // は整数です」の虚偽原因で止めず、内容が未確定になったものと
      // して扱う（Append の markUnknown と同じ扱い）。他の未確定引数
      // （回数・範囲）も同様。
      if (isUnk(H, idx)) return markUnknown();
      if (!Number.isInteger(idx)) fail("挿入位置は整数です", "CompileError");
      // XSEM-R14-03（修正バッチ57）：位置が具体的であれば、その範囲
      // 検証は他の未確定引数に依存しないため先に行う（従来は
      // Insert(10, 未確定) が長さ3でも素通りしていた）。
      if (idx < 0 || idx > sb.Length) fail("StringBuilder.Insert の位置が範囲外です", "ArgumentOutOfRangeException");
      if (values.length === 3 && typeof values[2] === "number" && !isUnk(H, values[2]) && values[2] < 0)
        fail("繰り返し回数が負です", "ArgumentOutOfRangeException");
      if (anyUnknown || anyUnkValue(H, values[1])) return markUnknown(); // R17-02 同根：文字列化が未確定になる挿入値

      let text;
      if (values.length === 2) {
        if (values[1] === null) return { value: sb };
        if (anyUnknown) return markUnknown();
        const cat = charArrayText(values[1], args[1]);
        text = cat !== null ? cat : textOf(values[1], args[1]);
      } else if (values.length === 3) {
        const [_, v, count] = values;
        if (typeof v !== "string") return null;
        if (count < 0) fail("繰り返し回数が負です", "ArgumentOutOfRangeException");
        text = v.repeat(count);
      } else {
        const [_, v, start, count] = values;
        const cat = charArrayText(v, args[1]);
        if (cat === null) return null;
        if (start < 0 || count < 0 || start + count > cat.length)
          fail("StringBuilder.Insert の範囲が範囲外です", "ArgumentOutOfRangeException");
        text = cat.slice(start, start + count);
      }
      // G04-R31-03 是正（修正バッチ74）：Insert は実物の MakeRoom
      // （doNotMoveFollowingChars=false）でチャンク手術を追跡する。
      // 空文字列の挿入は実物でも無変更で戻る。
      if (sbChunksActive(sb)) {
        if (text.length > 0) sbChunksMakeRoom(sb, idx, text.length, false, fail);
        sb.__str = sb.__str.slice(0, idx) + text + sb.__str.slice(idx);
        sb.__parts = sb.__str ? [sb.__str] : [];
        sb.Length = sb.__str.length;
      } else {
        sbSetText(sb, sb.__str.slice(0, idx) + text + sb.__str.slice(idx), fail);
      }
      return { value: sb };
    }
    case "Remove": {
      if (values.length !== 2) return null;
      // XSEM-R14-03（修正バッチ57）：開始位置・長さが具体的に与え
      // られた側の検証（負数・開始位置が長さを超える）は値に依存
      // しないため、他の未確定引数があっても先に行う（従来は
      // Remove(10, 未確定) が長さ3でも素通りしていた）。
      {
        const [s0, l0] = values;
        if (typeof s0 === "number" && !isUnk(H, s0)) {
          if (s0 < 0) fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
          if (s0 > sb.Length) fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
        }
        if (typeof l0 === "number" && !isUnk(H, l0) && l0 < 0)
          fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
        // XSEM-R16-06（修正バッチ59）：長さが内容の長さを超える形は
        // 開始位置（≥0 のどこでも）によらず常に範囲外であり、開始
        // 位置が未確定でも具体的な長さの超過は先に止める。
        if (typeof l0 === "number" && !isUnk(H, l0) && typeof sb.Length === "number" && l0 > sb.Length)
          fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (typeof s0 === "number" && !isUnk(H, s0) && typeof l0 === "number" && !isUnk(H, l0) && s0 + l0 > sb.Length)
          fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
      }
      // XSEM-R13-02 同根（修正バッチ56）：未確定の開始位置・長さで
      // 具体化せず、内容が未確定になったものとして扱う。
      if (anyUnknown) return markUnknown();
      const [start, len] = values;
      if (start < 0 || len < 0 || start + len > sb.Length)
        fail("StringBuilder.Remove の範囲が範囲外です", "ArgumentOutOfRangeException");
      // G04-R31-03 是正（修正バッチ74）：Remove は実物のチャンク
      // 手術（開始／終了チャンクの切り詰めと間のチャンクの除去）を
      // 追跡する。全削除は実物どおり Length=0 の畳み込みへ委譲する。
      if (sbChunksActive(sb) && len > 0) {
        if (len === sb.Length && start === 0) sbChunksTruncate(sb, 0);
        else sbChunksRemove(sb, start, len);
      }
      sb.__str = sb.__str.slice(0, start) + sb.__str.slice(start + len);
      sb.__parts = sb.__str ? [sb.__str] : [];
      sb.Length = sb.__str.length;
      return { value: sb };
    }
    case "Replace": {
      // 修正バッチ77（G05-F2-02）：具体 StringBuilder の Replace
      // の個数不正（1個形を含む）が汎用停止に落ちていた。実在形
      // は2／4個で、実 Roslyn csc 8.0.428 の2経路実測では 0／1／
      // 3個・5個以上とも CS1501。
      if (values.length !== 2 && values.length !== 4)
        fail(`'Replace' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      // XSEM-R14-03 同根（修正バッチ57）：4引数形で範囲が具体的に
      // 与えられた側の検証は、置換文字列の未確定に依存しない。
      if (values.length === 4) {
        const st = values[2], ct = values[3];
        if (typeof st === "number" && !isUnk(H, st) && st < 0) fail("StringBuilder.Replace の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (typeof ct === "number" && !isUnk(H, ct) && ct < 0) fail("StringBuilder.Replace の範囲が範囲外です", "ArgumentOutOfRangeException");
        if (typeof st === "number" && !isUnk(H, st) && typeof ct === "number" && !isUnk(H, ct) && st + ct > sb.Length)
          fail("StringBuilder.Replace の範囲が範囲外です", "ArgumentOutOfRangeException");
      }
      // XSEM-R13-03 同根（修正バッチ56）：未確定の置換元・置換先・
      // 範囲で具体化せず、内容が未確定になったものとして扱う。
      if (anyUnknown) return markUnknown();
      const start = values.length === 4 ? values[2] : 0;
      const count = values.length === 4 ? values[3] : sb.Length;
      if (start < 0 || count < 0 || start + count > sb.Length)
        fail("StringBuilder.Replace の範囲が範囲外です", "ArgumentOutOfRangeException");
      const region = sb.__str.slice(start, start + count);
      let replaced;
      const oldIsChar = H.typeOf(args[0], s) === "char";
      if (oldIsChar || (typeof values[0] === "string" && values[0].length === 1 && H.typeOf(args[0], s) !== "string")) {
        const oldCh = values[0];
        if (typeof oldCh !== "string" || oldCh.length !== 1) return null;
        const newCh = values[1];
        if (typeof newCh !== "string" || newCh.length !== 1) return null;
        replaced = region.split(oldCh).join(newCh);
      } else {
        const oldStr = values[0];
        if (oldStr === null) fail("置換前の文字列が null です", "ArgumentNullException");
        if (typeof oldStr !== "string") return null;
        if (oldStr === "") fail("置換前の文字列が空です", "ArgumentException");
        const newStr = values[1] === null ? "" : values[1];
        if (typeof newStr !== "string") return null;
        replaced = region.split(oldStr).join(newStr);
      }
      // G04-R31-03 是正（修正バッチ74）：Replace は実物の
      // ReplaceAllInChunk（チャンクごとの MakeRoom／Remove）を
      // 追跡する。出現位置は置換前の文字列・チャンク状態で確定
      // させる。char 置換と等長置換は delta=0 で構造不変。
      if (sbChunksActive(sb)) {
        const oldS = typeof values[0] === "string" ? values[0] : null;
        const newS = typeof values[1] === "string" ? values[1] : (values[1] === null ? "" : null);
        if (oldS !== null && newS !== null && oldS.length > 0 && oldS.length !== newS.length) {
          const positions = [];
          let from = 0;
          for (;;) {
            const at = region.indexOf(oldS, from);
            if (at < 0) break;
            positions.push(start + at);
            from = at + oldS.length;
          }
          // char 経由の1文字置換（oldS が1文字で型が char の場合）は
          // 実物では Replace(char, char) 相当ではなく string 形の
          // 判定が先行する経路もあるが、長さが変わらないため
          // delta=0 で構造不変（上の長さ条件で除外済み）。
          sbChunksReplace(sb, positions, oldS.length, newS.length, fail);
        }
        sb.__str = sb.__str.slice(0, start) + replaced + sb.__str.slice(start + count);
        sb.__parts = sb.__str ? [sb.__str] : [];
        sb.Length = sb.__str.length;
      } else {
        sb.__str = sb.__str.slice(0, start) + replaced + sb.__str.slice(start + count);
        sb.__parts = sb.__str ? [sb.__str] : [];
        sb.Length = sb.__str.length;
        sbEnsureCapacity(sb, sb.Length, fail);
      }
      return { value: sb };
    }
    case "ToString": {
      if (values.length === 0) return { value: sb.__str };
      if (values.length === 2) {
        // XSEM-R14-03 同根（修正バッチ57）：範囲が具体的に与えられた
        // 側の検証は先に行う。
        {
          const [s0, l0] = values;
          if (typeof s0 === "number" && !isUnk(H, s0) && s0 < 0) fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
          if (typeof l0 === "number" && !isUnk(H, l0) && l0 < 0) fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
          if (typeof s0 === "number" && !isUnk(H, s0) && typeof l0 === "number" && !isUnk(H, l0) && s0 + l0 > sb.Length)
            fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
        }
        // XSEM-R13-02 同根（修正バッチ56）：未確定の範囲を具体化せず
        // 未確定を伝播させる。
        if (anyUnknown) return { value: H.unknown("未確定の範囲による ToString") };
        const [start, len] = values;
        if (start < 0 || len < 0 || start + len > sb.Length)
          fail("StringBuilder.ToString の範囲が範囲外です", "ArgumentOutOfRangeException");
        return { value: sb.__str.slice(start, start + len) };
      }
      // 修正バッチ76（G05-F1-04）：ToString の個数不一致が汎用
      // 停止に落ちていた。実 csc 8.0.428 の帰属（主経路／対照
      // 経路の2経路で実測）：1 引数形は実在形 ToString(int, int)
      // の必須引数不足として CS7036、3 引数形は CS1501。
      if (values.length === 1)
        fail(`'ToString' の引数が不足しています（CS7036：必須引数を持つオーバーロードを引数 1 個では呼び出せません）`, "CompileError");
      fail(`'ToString' に引数 ${values.length} 個のオーバーロードはありません（CS1501）`, "CompileError");
      return null;
    }
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
// StringBuilder.Length／Capacity への代入（c-family のメンバー書き込み
// から委譲）。規則は dotnet 8.0.428 実走：Length の延長は '\0' 埋めで
// 容量は追加と同じ成長規則、Capacity は Length 未満にできない。
export function advancedMemberWrite(value, memberName, newValue, H) {
  if (value?.__adv !== "StringBuilder") return false;
  const fail = H.fail;
  const sb = value;
  if (memberName === "Length") {
    // CFAM-CS-R14-04（修正バッチ57）：Length が未確定の間は比較で
    // 化かさず、代入値が具体的であればその値を Length とし、内容の
    // 未確定（__unk）は 0 への代入（空化）でのみ解除する。
    if (typeof sb.Length !== "number") {
      if (newValue?.kind === "unknown") return true;
      if (!Number.isInteger(newValue)) fail("Length は整数です", "CompileError");
      if (newValue < 0) fail("Length が負です", "ArgumentOutOfRangeException");
      sb.Length = newValue;
      // XPATH-R15-01（修正バッチ58）：具体値が代入されたら長さの
      // 線形式は破棄する（以降の更新が代入値を上書きしないため）。
      sb.__lenBase = null;
      sb.__lenOffset = 0;
      if (newValue === 0) { sb.__str = ""; sb.__unk = false; sb.__parts = []; }
      sb.__chunks = null; // G04-R30-05 是正（修正バッチ73）：未確定履歴のチャンクは追跡できない
      return true;
    }
    if (!Number.isInteger(newValue)) fail("Length は整数です", "CompileError");
    if (newValue < 0) fail("Length が負です", "ArgumentOutOfRangeException");
    if (newValue < sb.Length) {
      // G04-R30-05 是正（修正バッチ73）：縮小はチャンク畳み込みを
      // 通り、Capacity は履歴依存の値になる（Clear と同じ規則）。
      sbChunksTruncate(sb, newValue);
      sb.__str = sb.__str.slice(0, newValue);
      sb.__parts = sb.__str ? [sb.__str] : [];
      sb.Length = newValue;
    } else if (newValue > sb.Length) {
      // 実物の延長は Append('\0', delta) であり、チャンク成長も
      // 追記と同じ規則になる。
      if (sbChunksActive(sb)) sbChunksAppend(sb, newValue - sb.Length, fail);
      else sbEnsureCapacity(sb, newValue, fail);
      sb.__str = sb.__str + "\0".repeat(newValue - sb.Length);
      sb.__parts = [sb.__str];
      sb.Length = newValue;
    }
    return true;
  }
  if (memberName === "Capacity") {
    // CFAM-CS-R14-04（修正バッチ57）：Capacity／Length が未確定の間
    // は比較で化かさず、具体的な代入はそのまま反映する。
    if (typeof sb.Capacity !== "number" || typeof sb.Length !== "number") {
      if (newValue?.kind === "unknown") return true;
      if (!Number.isInteger(newValue)) fail("Capacity は整数です", "CompileError");
      if (newValue < 0) fail("Capacity が負です", "ArgumentOutOfRangeException");
      sb.Capacity = newValue;
      sb.__chunks = null; // G04-R30-05 是正（修正バッチ73）：未確定履歴のチャンクは追跡できない
      return true;
    }
    if (!Number.isInteger(newValue)) fail("Capacity は整数です", "CompileError");
    if (newValue < sb.Length) fail("Capacity は Length 未満にできません", "ArgumentOutOfRangeException");
    if (newValue > sb.MaxCapacity) fail("StringBuilder の最大容量を超えています", "ArgumentOutOfRangeException");
    // G04-R30-05 是正（修正バッチ73）：実物のセッタは末尾チャンクの
    // 配列だけを作り替えるため、その後の切り捨てで履歴が残る。
    if (sbChunksActive(sb)) sbChunksSetCapacity(sb, newValue);
    else sb.Capacity = newValue;
    return true;
  }
  return false;
}
function readOnlyInstance(ro, receiverNode, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  const src = ro.__src;
  switch (method) {
    case "Contains": {
      if (values.length !== 1) collContainsArity(fail, values.length); // 修正バッチ75（XSEM-R32-01）
      const sr = searchColl(H, src, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(src.__elem)));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index >= 0 };
    }
    case "IndexOf": {
      if (values.length !== 1) return null;
      // 修正バッチ57：未確定の要素・検索値は -1 へ具体化しない。
      const sr = searchColl(H, src, csSearchArgValue(H, ctx.s, ctx.args?.[0], values[0], sysToAlias(src.__elem)));
      if (sr.unknown) return { value: H.unknown("未確定の要素を含む検索") };
      return { value: sr.index };
    }
    case "CopyTo": {
      if (values.length !== 2) return null;
      const [dest, destIdx] = values;
      if (dest === null) fail("コピー先が null です", "ArgumentNullException");
      if (isUnk(H, destIdx)) { if (Array.isArray(dest)) markCollUnknown(H, dest, destIdx); return { value: null }; }
      if (isUnk(H, dest)) return { value: null };
      if (!Array.isArray(dest)) fail("CopyTo のコピー先は配列です", "CompileError");
      // 修正バッチ67（XPARSE-R24-03）：コピー先の要素型照合。
      checkCollCopyToDest(H, ctx, src.__elem, dest, fail);
      if (destIdx < 0 || destIdx + src.length > dest.length)
        fail("CopyTo の範囲が範囲外です", "ArgumentOutOfRangeException");
      for (let i = 0; i < src.length; i++) dest[destIdx + i] = src[i];
      syncCollection(dest);
      return { value: null };
    }
    case "Add": case "Clear": case "Insert": case "Remove": case "RemoveAt":
    case "Reverse": case "Sort":
      fail("コレクションは読み取り専用です", "NotSupportedException");
      return null;
    case "ToString": collObjMethodArity(fail, method, values.length); return { value: `System.Collections.ObjectModel.ReadOnlyCollection\`1[System.${src.__elem || "Object"}]` }; // 修正バッチ75（XSEM-R32-02）
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: ro === values[0] };
    case "GetHashCode": unsupported("GetHashCode（同一性ハッシュはモデル化できません）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: {
      const linq = enumerableCall(src, receiverNode, method, env, false);
      if (linq) return linq;
      return null;
    }
  }
}
// === 拡張フェーズ2 ブロックX7（C#）：生成経路のインスタンス意味論（ここまで） ===
function dateTimeInstance(dt, method, env) {
  const { ctx, H, fail, unsupported } = env;
  const { values } = ctx;
  const addMs = (ms) => {
    // CSN-4（収束ラウンド1）：__keyMs 経由の加減は MaxValue 付近で
    // 丸め上がるため、成分ベースの正確な加減へ切り替える。
    return { value: dateTimeAddMsExact(dt, ms, fail) };
  };
  switch (method) {
    case "Add": {
      if (values.length !== 1 || values[0]?.__adv !== "TimeSpan") return null;
      return addMs(values[0].TotalMilliseconds);
    }
    case "AddDays": return addMs(values[0] * 86400000);
    case "AddHours": return addMs(values[0] * 3600000);
    case "AddMinutes": return addMs(values[0] * 60000);
    case "AddSeconds": return addMs(values[0] * 1000);
    case "AddMilliseconds": return addMs(values[0]);
    case "AddTicks": {
      const v = values[0];
      if (isUnk(H, v)) return { value: H.unknown("未確定のティック数による DateTime") };
      return addMs(v / 10000);
    }
    case "AddMonths": case "AddYears": {
      const n = values[0];
      if (typeof n !== "number" || !Number.isInteger(n)) fail(`DateTime.${method} の引数は整数です`, "CompileError");
      let y = dt.Year, mo = dt.Month;
      if (method === "AddYears") y += n;
      else { const total = (y * 12 + (mo - 1)) + n; y = Math.floor(total / 12); mo = total - y * 12 + 1; }
      if (y < 1 || y > 9999) fail("DateTime の範囲外です", "ArgumentOutOfRangeException");
      const d = Math.min(dt.Day, daysInMonth(y, mo));
      // CSN-4（収束ラウンド1）：時刻成分は不変なので成分から直接作る
      // （キー経由だと MaxValue 付近で丸め上がり範囲外になっていた）。
      return { value: makeDateTimeRaw(y, mo, d, dt.Hour, dt.Minute, dt.Second, dt.__msFrac) };
    }
    case "Subtract": {
      if (values.length !== 1) return null;
      const v = values[0];
      if (v?.__adv === "TimeSpan") return addMs(-v.TotalMilliseconds);
      if (v?.__adv === "DateTime") {
        // Y2 仕上げ照合：演算子 - と同じく正確ティックの差を保持する
        // （従来は倍精度ミリ秒だけだったため、MaxValue-MinValue が
        // 実 .NET の 3652058.23:59:59.9999999 でなく丸めた値になった。
        // 実 dotnet 8.0.428 実測で裁定）。
        const ta = typeof dt.Ticks === "number" ? BigInt(dt.Ticks) : dt.Ticks?.__big;
        const tb = typeof v.Ticks === "number" ? BigInt(v.Ticks) : v.Ticks?.__big;
        return { value: tsExactOverride(makeTimeSpan(dateTimeDiffMs(dt, v)), ta !== undefined && tb !== undefined ? ta - tb : undefined) };
      }
      return null;
    }
    // 修正バッチ76（CFAM-CS-F1-01）：DateTime の Equals も個数
    // 検証対象に含める（Equals()／Equals(1, 2) の False 捏造を
    // 是正。帰属は配列／decimal／char で2経路実測した Object
    // メソッド共通の CS1501／CS0176）。
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: values[0]?.__adv === "DateTime" && compareDateTimeExact(values[0], dt) === 0 };
    case "CompareTo": {
      if (values.length !== 1 || values[0]?.__adv !== "DateTime") return null;
      return { value: compareDateTimeExact(dt, values[0]) };
    }
    case "ToString": {
      if (values.length === 0) return { value: dateTimeToString(dt, null, fail) };
      if (values.length === 1 && typeof values[0] === "string") return { value: dateTimeToString(dt, values[0], fail) };
      unsupported("DateTime.ToString のこのオーバーロード（書式プロバイダ指定）");
      return null;
    }
    case "ToLongDateString": return { value: dateTimeToString(dt, "D", fail) };
    case "ToLongTimeString": return { value: dateTimeToString(dt, "T", fail) };
    case "ToShortDateString": return { value: dateTimeToString(dt, "d", fail) };
    case "ToShortTimeString": return { value: dateTimeToString(dt, "t", fail) };
    case "GetHashCode": unsupported("DateTime.GetHashCode（ティック精度をモデルで保持しないため）"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
function timeSpanInstance(ts, method, env) {
  const { ctx, fail, unsupported } = env;
  const { values } = ctx;
  switch (method) {
    case "Add": {
      if (values.length !== 1 || values[0]?.__adv !== "TimeSpan") return null;
      return { value: tsExactOverride(timeSpanChecked(ts.TotalMilliseconds + values[0].TotalMilliseconds, fail), ts.__exactTicks !== undefined && values[0].__exactTicks !== undefined ? tsExactChecked(ts.__exactTicks + values[0].__exactTicks, fail) : undefined) };
    }
    case "Subtract": {
      if (values.length !== 1 || values[0]?.__adv !== "TimeSpan") return null;
      return { value: tsExactOverride(timeSpanChecked(ts.TotalMilliseconds - values[0].TotalMilliseconds, fail), ts.__exactTicks !== undefined && values[0].__exactTicks !== undefined ? tsExactChecked(ts.__exactTicks - values[0].__exactTicks, fail) : undefined) };
    }
    case "Negate": return { value: tsExactOverride(timeSpanChecked(-ts.TotalMilliseconds, fail), ts.__exactTicks !== undefined ? tsExactChecked(-ts.__exactTicks, fail) : undefined) };
    case "Duration": return { value: tsExactOverride(makeTimeSpan(Math.abs(ts.TotalMilliseconds)), ts.__exactTicks !== undefined ? tsExactChecked(ts.__exactTicks < 0n ? -ts.__exactTicks : ts.__exactTicks, fail) : undefined) };
    // 修正バッチ76（CFAM-CS-F1-01）：TimeSpan の Equals も個数
    // 検証対象に含める（DateTime と同旨）。
    case "Equals": collObjMethodArity(fail, method, values.length); return { value: values[0]?.__adv === "TimeSpan" && values[0].TotalMilliseconds === ts.TotalMilliseconds };
    case "CompareTo": {
      if (values.length !== 1 || values[0]?.__adv !== "TimeSpan") return null;
      return { value: ts.TotalMilliseconds < values[0].TotalMilliseconds ? -1 : ts.TotalMilliseconds > values[0].TotalMilliseconds ? 1 : 0 };
    }
    case "ToString": {
      if (values.length === 0) return { value: timeSpanToString(ts, null, fail) };
      if (values.length === 1 && typeof values[0] === "string") return { value: timeSpanToString(ts, values[0], fail) };
      unsupported("TimeSpan.ToString のこのオーバーロード（書式プロバイダ指定）");
      return null;
    }
    case "GetHashCode": unsupported("TimeSpan.GetHashCode"); return null;
    case "GetType": unsupported("GetType（型オブジェクト）"); return null;
    default: return null;
  }
}
