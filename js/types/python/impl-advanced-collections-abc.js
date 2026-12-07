/* 高度モード B7 G4：collections.abc モジュール（27件）。
 * ABC 群は isinstance 登録用のクラスとして収載する。エンジンの isinstance は
 * ネイティブクラスの継承チェーンに対してのみ働くため、組み込み値（dict/list 等）に
 * 対する isinstance は再現できない。単独実体化は CPython どおり
 * 抽象クラスとして TypeError。ビュー（*View）は mapping を受けて実体化できる。 */
import { registerStdlibModule, registerStdlibClass } from './stdlib-registry.js';
import { BOOL, I, NONE, TUPLE, isDict, dictPairs } from './impl-advanced-g4-common.js';
import { pairsOfValue } from './impl-advanced-collections.js';

function abstractDef(typeName, parents) {
  return {
    typeName,
    abcMeta: true, // UC-PYENGINE-R29-03 是正（バッチ72）：type(ABC) は ABCMeta
    parents: parents || [],
    construct: (ctx) => ctx.err('TypeError',
      "Can't instantiate abstract class " + typeName + ' without an implementation for abstract methods',
      'collections.abc のクラスは継承して使うためのもので、単独では実体化できません'),
  };
}

/* ビュー：mapping を包み、len/iter/contains/repr を辞書ビューらしく振る舞う */
function viewDef(typeName, kind) {
  return {
    typeName,
    abcMeta: true, // UC-PYENGINE-R29-03 是正（バッチ72）
    parents: kind === 'values'
      ? ['collections.abc.MappingView', 'collections.abc.Collection']
      : ['collections.abc.MappingView', 'collections.abc.Set'],
    construct: (ctx, args) => {
      if (!args.length) ctx.err('TypeError', typeName + ' expected 1 argument, got 0', '');
      const pairs = pairsOfValue(args[0]);
      if (pairs === null) ctx.err('TypeError', typeName + ' の引数にはマッピングを使ってください', '');
      return ctx.native('collections.abc.' + typeName, { mapping: args[0], kind });
    },
    len: (ctx, self) => (pairsOfValue(self.data.mapping) || []).length,
    iter: (ctx, self) => {
      const pairs = pairsOfValue(self.data.mapping) || [];
      if (self.data.kind === 'keys') return pairs.map(([k]) => k);
      if (self.data.kind === 'values') return pairs.map(([, v]) => v);
      return pairs.map(([k, v]) => TUPLE([k, v]));
    },
    contains: (ctx, self, item) => {
      const pairs = pairsOfValue(self.data.mapping) || [];
      if (self.data.kind === 'keys') return pairs.some(([k]) => ctx.eq(k, item) === true);
      if (self.data.kind === 'values') return pairs.some(([, v]) => ctx.eq(v, item) === true);
      return false;
    },
    repr: (ctx, self) => {
      const name = self.data.kind === 'keys' ? 'dict_keys' : self.data.kind === 'values' ? 'dict_values' : 'dict_items';
      const pairs = pairsOfValue(self.data.mapping) || [];
      const body = self.data.kind === 'keys' ? pairs.map(([k]) => ctx.repr(k)).join(', ')
        : self.data.kind === 'values' ? pairs.map(([, v]) => ctx.repr(v)).join(', ')
        : pairs.map(([k, v]) => '(' + ctx.repr(k) + ', ' + ctx.repr(v) + ')').join(', ');
      return name + '([' + body + '])';
    },
    truthy: (ctx, self) => (pairsOfValue(self.data.mapping) || []).length > 0,
  };
}

/* PYENGINE-TYPE-R28-51 是正（バッチ71）：collections.abc の全 ABC（26種）に
 * 対し、実 CPython 3.12.3 から機械列挙した isinstance／issubclass 行列
 * （組み込み型＋エンジンがモデル化する標準ライブラリ型×全 ABC）どおりの
 * builtinTypes を宣言する。従来は Mapping／MutableMapping の dict のみで、
 * Iterable／Collection／Sized／Hashable 等が実 True → アプリ False の
 * 偽陰性になっていた。基盤の照合は対象 ABC の builtinTypes だけを見る
 * （親 ABC へ辿らない）ため、各 ABC に到達可能な型名を直接列挙する。
 * 型名はエンジンの typeName 語彙（組み込み型名・ビュー名・イテレータ
 * 種別名・ネイティブ型名）で書く。イテレータ種別は全て Iterable／
 * Iterator／Hashable（generator 種別は Generator も）。dict_values と
 * ValuesView／MappingView は同一性ハッシュを持つため Hashable に入る
 * （実 CPython 実測）。UserDict／ChainMap は Reversible でない、
 * mappingproxy は Hashable かつ Reversible で MutableMapping でない、
 * 等の非対称も実測どおりに反映した。 */
const ITER_KINDS_BT = ['list_iterator', 'tuple_iterator', 'str_iterator', 'str_ascii_iterator', 'bytes_iterator', 'bytearray_iterator', 'range_iterator', 'dict_keyiterator', 'dict_valueiterator', 'dict_itemiterator', 'dict_reversekeyiterator', 'dict_reversevalueiterator', 'dict_reverseitemiterator', 'set_iterator', 'list_reverseiterator', 'memory_iterator', 'iterator', 'enumerate', 'zip', 'map', 'filter', 'reversed'];
const VIEW_BT = ['dict_keys', 'dict_items', 'dict_values', 'odict_keys', 'odict_items', 'odict_values'];
const MAP_BT = ['dict', 'OrderedDict', 'Counter', 'defaultdict', 'UserDict', 'ChainMap', 'mappingproxy'];
const SIZED_BT = ['dict', 'list', 'tuple', 'set', 'frozenset', 'str', 'bytes', 'bytearray', 'range', 'memoryview', ...VIEW_BT, ...MAP_BT, 'deque', 'array', 'UserList', 'UserString', 'KeysView', 'ItemsView', 'ValuesView', 'MappingView'];
const withBT = (def, builtinTypes) => Object.assign(def, { builtinTypes });

registerStdlibModule('collections.abc', {
  classes: {
    AsyncGenerator: abstractDef('AsyncGenerator', ['collections.abc.AsyncIterator']),
    AsyncIterable: abstractDef('AsyncIterable'),
    AsyncIterator: abstractDef('AsyncIterator', ['collections.abc.AsyncIterable']),
    Awaitable: abstractDef('Awaitable'),
    /* PYENGINE-TYPE-R32-01 是正（バッチ75）：ByteString のメタクラスは実
     * CPython 3.12.3 実測で collections.abc._DeprecateByteStringMeta
     * （廃止警告用の特殊メタクラス。従来は ABCMeta に誤同定） */
    ByteString: withBT(Object.assign(abstractDef('ByteString', ['collections.abc.Sequence']), { meta: 'collections.abc._DeprecateByteStringMeta' }), ['bytes', 'bytearray']),
    Callable: withBT(abstractDef('Callable'), ['function', 'builtin_function_or_method', 'type', 'method']),
    Collection: withBT(abstractDef('Collection', ['collections.abc.Sized', 'collections.abc.Iterable', 'collections.abc.Container']), SIZED_BT),
    Container: withBT(abstractDef('Container'), SIZED_BT),
    Coroutine: abstractDef('Coroutine', ['collections.abc.Awaitable']),
    Generator: withBT(abstractDef('Generator', ['collections.abc.Iterator']), ['generator']),
    Hashable: withBT(abstractDef('Hashable'), ['int', 'float', 'complex', 'bool', 'NoneType', 'str', 'tuple', 'frozenset', 'bytes', 'range', 'dict_values', 'odict_values', 'mappingproxy', 'memoryview', 'slice', 'type', 'function', 'builtin_function_or_method', 'method', 'ellipsis', 'NotImplementedType', 'UserString', 'ValuesView', 'MappingView', ...ITER_KINDS_BT, 'generator']),
    ItemsView: withBT(viewDef('ItemsView', 'items'), ['dict_items', 'odict_items', 'ItemsView']),
    Iterable: withBT(abstractDef('Iterable'), [...SIZED_BT, ...ITER_KINDS_BT, 'generator']),
    Iterator: withBT(abstractDef('Iterator', ['collections.abc.Iterable']), [...ITER_KINDS_BT, 'generator']),
    KeysView: withBT(viewDef('KeysView', 'keys'), ['dict_keys', 'odict_keys', 'KeysView']),
    /* PYENGINE-R27-02 是正（バッチ70）：dict は CPython では Mapping／
     * MutableMapping の仮想サブクラスとして登録されている（実 3.12.3：
     * isinstance({}, Mapping)／issubclass(dict, Mapping) ともに True）。
     * numbers の builtinTypes と同じ接続で組み込み dict を結ぶ */
    Mapping: withBT(abstractDef('Mapping', ['collections.abc.Collection']), MAP_BT),
    MappingView: withBT(abstractDef('MappingView', ['collections.abc.Sized']), [...VIEW_BT, 'KeysView', 'ItemsView', 'ValuesView']),
    MutableMapping: withBT(abstractDef('MutableMapping', ['collections.abc.Mapping']), ['dict', 'OrderedDict', 'Counter', 'defaultdict', 'UserDict', 'ChainMap']),
    MutableSequence: withBT(abstractDef('MutableSequence', ['collections.abc.Sequence']), ['list', 'bytearray', 'deque', 'array', 'UserList']),
    MutableSet: withBT(abstractDef('MutableSet', ['collections.abc.Set']), ['set']),
    Reversible: withBT(abstractDef('Reversible', ['collections.abc.Iterable']), ['dict', 'list', 'tuple', 'str', 'bytes', 'bytearray', 'range', 'memoryview', ...VIEW_BT, 'OrderedDict', 'Counter', 'defaultdict', 'mappingproxy', 'deque', 'array', 'UserList', 'UserString']),
    Sequence: withBT(abstractDef('Sequence', ['collections.abc.Reversible', 'collections.abc.Collection']), ['list', 'tuple', 'str', 'bytes', 'bytearray', 'range', 'memoryview', 'deque', 'array', 'UserList', 'UserString']),
    Set: withBT(abstractDef('Set', ['collections.abc.Collection']), ['set', 'frozenset', 'dict_keys', 'dict_items', 'odict_keys', 'odict_items', 'KeysView', 'ItemsView']),
    Sized: withBT(abstractDef('Sized'), SIZED_BT),
    ValuesView: withBT(viewDef('ValuesView', 'values'), ['dict_values', 'odict_values', 'ValuesView']),
    Buffer: withBT(abstractDef('Buffer'), ['bytes', 'bytearray', 'memoryview', 'array']),
  },
});
