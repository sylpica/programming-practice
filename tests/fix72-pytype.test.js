import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ72 pytype レーンの回帰テスト
// （PYENGINE-TYPE-R29-01〜05、集計裁定 (B) の例外型メタデータ誤値、
// 候補 UC-PYENGINE-R29-02／03 の是正部分と UC-PYENGINE-R29-01 残部の保持）。
// 期待値はすべて実 CPython 3.12.3 の定義分離実走で裏付けた。
// __subclasshook__ のフック表は _collections_abc.py 原典（3.12.3）から
// 機械確認した（フックを持つのは16種のみで、Set／Mapping／Sequence 等
// には構造的判定が効かないことも含めて固定する）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const errKind = async (code) => {
  const r = await run(code);
  const es = errors(r);
  assert.equal(es.length, 1, code);
  const m = String(es[0].message || "").match(/^([A-Za-z_][A-Za-z0-9_.]*)/);
  return m && m[1];
};
const ABC = "from collections.abc import *\n";

test("R29-01: ABC .register() がユーザー定義クラスに効く（基本形・デコレータ形・戻り値）", async () => {
  assert.equal(await out1(ABC + "class Foo:\n    def __iter__(self):\n        return iter([1])\nIterable.register(Foo)\nprint(isinstance(Foo(), Iterable), issubclass(Foo, Iterable))"), "True True");
  assert.equal(await out1(ABC + "@Iterable.register\nclass Foo:\n    def __iter__(self):\n        return iter([1])\nprint(isinstance(Foo(), Iterable))"), "True");
  assert.equal(await out1(ABC + "class Foo:\n    pass\nr = Iterable.register(Foo)\nprint(r is Foo)"), "True");
  // 登録はサブクラスにも届くが、他の ABC へは伝播しない
  assert.equal(await out1(ABC + "class Foo:\n    pass\nclass Bar(Foo):\n    pass\nIterable.register(Foo)\nprint(isinstance(Bar(), Iterable), issubclass(Bar, Iterable), isinstance(Foo(), Sized), issubclass(Foo, Sized))"), "True True False False");
  // 二重登録は実物どおり無害
  assert.equal(await out1(ABC + "class Foo:\n    pass\nIterable.register(Foo)\nIterable.register(Foo)\nprint(isinstance(Foo(), Iterable))"), "True");
});

test("R29-01: register() の引数が型でない場合は TypeError（無言受理しない）", async () => {
  assert.equal(await errKind(ABC + "Iterable.register(42)"), "TypeError");
  assert.equal(await errKind(ABC + "class Foo:\n    pass\nIterable.register(Foo())"), "TypeError");
  assert.equal(await errKind(ABC + "Iterable.register()"), "TypeError");
});

test("R29-01: numbers／io／os.PathLike の ABC にも register がある（非対称の解消）", async () => {
  assert.equal(await out1("import numbers\nclass MyNum:\n    pass\nnumbers.Number.register(MyNum)\nprint(isinstance(MyNum(), numbers.Number), issubclass(MyNum, numbers.Number))"), "True True");
  assert.equal(await out1("import io\nclass Foo:\n    pass\nio.IOBase.register(Foo)\nprint(isinstance(Foo(), io.IOBase))"), "True");
  assert.equal(await out1("import os\nclass Foo:\n    pass\nos.PathLike.register(Foo)\nprint(isinstance(Foo(), os.PathLike))"), "True");
  assert.equal(await out1("import abc\nclass Foo:\n    pass\nabc.ABC.register(Foo)\nprint(isinstance(Foo(), abc.ABC))"), "True");
});

test("R29-01: 組み込み型・例外クラスの register（基底経由でも届く）", async () => {
  assert.equal(await out1(ABC + "print(Iterable.register(int), isinstance(1, Iterable), issubclass(int, Iterable))"), "<class 'int'> True True");
  assert.equal(await out1(ABC + "class MyInt(int):\n    pass\nIterable.register(int)\nprint(isinstance(MyInt(1), Iterable), issubclass(MyInt, Iterable))"), "True True");
  assert.equal(await out1(ABC + "class MyErr(ValueError):\n    pass\nIterable.register(ValueError)\nprint(isinstance(MyErr('x'), Iterable), issubclass(MyErr, Iterable), issubclass(ValueError, Iterable))"), "True True True");
});

test("R29-02: __subclasshook__ の構造的判定（Iterable／Sized／Container／Collection／Callable／Iterator）", async () => {
  const duck = "class Duck:\n    def __iter__(self):\n        return iter([])\n    def __len__(self):\n        return 0\n    def __contains__(self, x):\n        return False\n";
  assert.equal(await out1(ABC + duck + "print(isinstance(Duck(), Iterable), isinstance(Duck(), Sized), isinstance(Duck(), Container), isinstance(Duck(), Collection))\nprint(issubclass(Duck, Iterable), issubclass(Duck, Sized), issubclass(Duck, Collection))"), "True True True True\nTrue True True");
  assert.equal(await out1(ABC + "class Caller:\n    def __call__(self):\n        return 1\nprint(isinstance(Caller(), Callable), issubclass(Caller, Callable))"), "True True");
  assert.equal(await out1(ABC + "class It:\n    def __iter__(self):\n        return self\n    def __next__(self):\n        raise StopIteration\nprint(isinstance(It(), Iterator), issubclass(It, Iterator), isinstance(It(), Iterable))"), "True True True");
  // メソッドは親クラスから継承されても届く
  assert.equal(await out1(ABC + "class Sub:\n    def __iter__(self):\n        return iter([])\nclass Child(Sub):\n    pass\nprint(isinstance(Child(), Iterable), issubclass(Child, Iterable))"), "True True");
  // 組み込み基底を持つクラスが追加で定義したメソッドも届く
  assert.equal(await out1(ABC + "class SD(dict):\n    def __call__(self):\n        return 1\nprint(isinstance(SD(), Callable), isinstance(SD(), Mapping))"), "True True");
});

test("R29-02: Hashable の構造的判定（既定 __hash__／None／__eq__ の暗黙 None／明示 __hash__）", async () => {
  assert.equal(await out1(ABC + "class Plain:\n    pass\nprint(isinstance(Plain(), Hashable), issubclass(Plain, Hashable))"), "True True");
  assert.equal(await out1(ABC + "class NoHash:\n    __hash__ = None\nprint(isinstance(NoHash(), Hashable))"), "False");
  assert.equal(await out1(ABC + "class EqOnly:\n    def __eq__(self, o):\n        return True\nprint(isinstance(EqOnly(), Hashable))"), "False");
  // __eq__ のみの親を継承しても __hash__ は None のまま
  assert.equal(await out1(ABC + "class EqOnly:\n    def __eq__(self, o):\n        return True\nclass Kid(EqOnly):\n    pass\nprint(isinstance(Kid(), Hashable), issubclass(Kid, Hashable))"), "False False");
  assert.equal(await out1(ABC + "class EqHash:\n    def __eq__(self, o):\n        return True\n    def __hash__(self):\n        return 1\nprint(isinstance(EqHash(), Hashable))"), "True");
  // 親の __hash__ = None を子が明示 __hash__ で上書きすれば届く
  assert.equal(await out1(ABC + "class Parent:\n    __hash__ = None\nclass Kid(Parent):\n    def __hash__(self):\n        return 1\nprint(isinstance(Kid(), Hashable), isinstance(Parent(), Hashable))"), "True False");
  // 例外インスタンスもユーザー定義クラスのインスタンスとして判定する
  assert.equal(await out1(ABC + "class MyErr(Exception):\n    pass\nprint(isinstance(MyErr('x'), Hashable), isinstance(MyErr('x'), Iterable))"), "True False");
});

test("R29-02: Generator／Awaitable／Coroutine／Reversible／AsyncIterator のフックと、フックの無い ABC の非構造性", async () => {
  const gen = "class G:\n    def __iter__(self):\n        return self\n    def __next__(self):\n        raise StopIteration\n    def send(self, v):\n        return None\n    def throw(self, *a):\n        raise StopIteration\n";
  assert.equal(await out1(ABC + gen + "print(isinstance(G(), Generator), isinstance(G(), Iterator))"), "False True");
  assert.equal(await out1(ABC + gen + "    def close(self):\n        pass\nprint(isinstance(G(), Generator))"), "True");
  assert.equal(await out1(ABC + "class Aw:\n    def __await__(self):\n        return iter([])\nprint(isinstance(Aw(), Awaitable), isinstance(Aw(), Coroutine))"), "True False");
  assert.equal(await out1(ABC + "class Rev:\n    def __iter__(self):\n        return iter([])\n    def __reversed__(self):\n        return iter([])\nprint(isinstance(Rev(), Reversible), isinstance(Rev(), Iterable))"), "True True");
  assert.equal(await out1(ABC + "class AI:\n    def __aiter__(self):\n        return self\n    def __anext__(self):\n        pass\nprint(isinstance(AI(), AsyncIterator), isinstance(AI(), AsyncIterable))"), "True True");
  // フックの無い ABC（Set／Mapping／Sequence 等）はメソッドが揃っても構造的には届かない
  const full = "class M:\n    def __getitem__(self, k):\n        return 1\n    def __len__(self):\n        return 1\n    def __iter__(self):\n        return iter([])\n    def __contains__(self, x):\n        return False\n";
  assert.equal(await out1(ABC + full + "print(isinstance(M(), Mapping), isinstance(M(), Sequence), isinstance(M(), Set), isinstance(M(), MutableSet))"), "False False False False");
});

test("R29-03: 束縛メソッドの型（method／builtins／Callable・Hashable）", async () => {
  const code = "class C:\n    def m(self):\n        pass\nprint(type(C().m).__name__, type(C().m).__module__, repr(type(C().m)))\n" + ABC + "print(isinstance(C().m, Callable), isinstance(C().m, Hashable), callable(C().m))";
  assert.equal(await out1(code), "method builtins <class 'method'>\nTrue True True");
});

test("R29-04: property／classmethod／staticmethod／super の素名はクラス（type の名前は 'type'）", async () => {
  assert.equal(await out1("print(type(property).__name__, type(classmethod).__name__, type(staticmethod).__name__, type(super).__name__, type(object).__name__, type(type).__name__)"), "type type type type type type");
  assert.equal(await out1("print(isinstance(property, type), isinstance(super, type), repr(type(property)), repr(property))"), "True True <class 'type'> <class 'property'>");
  // デスクリプタ型自体を第2引数にした isinstance も実物どおり受理する
  assert.equal(await out1("def f():\n    pass\np = property(f)\nprint(type(p).__name__, isinstance(p, property), isinstance(f, property))"), "property True False");
});

test("R29-05: typing.Union／Optional を第2引数にした isinstance／issubclass", async () => {
  assert.equal(await out1("from typing import Union, Optional\nprint(isinstance(1, Union[int, str]), isinstance(1, Optional[int]), isinstance('a', Union[int, str]), isinstance(1.5, Union[int, str]))"), "True True True False");
  assert.equal(await out1("from typing import Optional\nprint(isinstance(None, Optional[int]), isinstance(None, Optional[str]))"), "True True");
  assert.equal(await out1("from typing import Union\nprint(issubclass(int, Union[int, str]), issubclass(float, Union[int, str]))"), "True False");
  // パラメータ化ジェネリクス要素は実物どおり TypeError
  assert.equal(await errKind("from typing import Union\nisinstance(1, list[str])"), "TypeError");
});

test("裁定(B): 基底経由で捕捉したユーザー定義例外の型メタデータ（__module__／is）", async () => {
  const mk = "class MyErr(Exception):\n    pass\ntry:\n    raise MyErr('x')\nexcept Exception as e:\n    print(type(e).__name__, type(e).__module__, type(e) is MyErr)";
  assert.equal(await out1(mk), "MyErr __main__ True");
  const mk2 = "class MyErr(ValueError):\n    pass\ntry:\n    raise MyErr('x')\nexcept ValueError as e:\n    print(type(e).__name__, type(e).__module__, type(e) is MyErr, e.__class__ is MyErr)";
  assert.equal(await out1(mk2), "MyErr __main__ True True");
  // サブクラスの例外を基底のユーザー定義例外経由で捕捉しても実クラスを返す
  const mk3 = "class Base(Exception):\n    pass\nclass Sub(Base):\n    pass\ntry:\n    raise Sub('x')\nexcept Base as e:\n    print(type(e).__name__, type(e) is Sub, type(e) is Base)";
  assert.equal(await out1(mk3), "Sub True False");
});

test("UC-PYENGINE-R29-02 是正部分: 型・組み込み関数のシングルトン同一性は決定的", async () => {
  assert.equal(await out1("print(int is int, type(1) is int, len is len, type is type)"), "True True True True");
  assert.equal(await out1("x = int\nprint(x is int)"), "True");
  assert.equal(await out1("print(type(1) is str, len is print, int is float)"), "False False False");
  assert.equal(await out1("def f():\n    pass\nprint(type(f) is type(f), type(len) is type(len))"), "True True");
  // 合併型は評価ごとに新しいオブジェクトなので未確定のまま（保持）
  assert.equal(await out1("print((int | str) is (int | str))"), "実行時に決まる：値");
  // 数値リテラルの同一性は実装依存なので未確定のまま（保持）
  assert.equal(await out1("print(1 is 1)"), "実行時に決まる：値");
});

test("UC-PYENGINE-R29-03 是正: ABC の type() は ABCMeta、通常クラスは type", async () => {
  assert.equal(await out1(ABC + "import numbers\nimport abc\nprint(type(Iterable).__name__, type(numbers.Number).__name__, type(dict).__name__, type(abc.ABC).__name__, type(abc.ABCMeta).__name__)"), "ABCMeta ABCMeta type ABCMeta type");
  // G06-R30-01 是正（バッチ73）：期待値は実 CPython 3.12.3 の "<class 'abc.ABCMeta'>"
  // （ABCMeta の __module__ は abc）。従来の "<class 'ABCMeta'>" は製品の誤形を固定していた。
  assert.equal(await out1(ABC + "print(repr(type(Iterable)))"), "<class 'abc.ABCMeta'>");
});

test("UC-PYENGINE-R29-01 残部の更新: 静的に確定する組み込み例外の型は実 CPython どおり確定する（バッチ105 CP4 ピン更新）", async () => {
  // ピン更新の根拠（裁定 fix105-gate-adjudge-report §1）: 対象形はリテラル同士の
  // 1/0 であり、実 CPython 3.12.3 では例外型は決定的に ZeroDivisionError
  // （type(e) is ZeroDivisionError = True を実測）。旧ピンの前提「束縛値自体が
  // 未確定値として作られる経路があるため未確定が正直」は、バッチ105 A2 家族1
  // PYCORE-01（binOp ゼロ除算等の送出サイトへの excStr 付与）の是正で
  // 静的確定演算については消滅したため、期待を実 CPython どおりへ更新する。
  assert.equal(await out1("try:\n    1/0\nexcept Exception as e:\n    print(type(e).__name__)"), "ZeroDivisionError");
  // 決定的同族（いずれも実 CPython 3.12.3 実測と一致）
  assert.equal(await out1("try:\n    1//0\nexcept Exception as e:\n    print(type(e).__name__)"), "ZeroDivisionError");
  assert.equal(await out1("try:\n    {}['k']\nexcept Exception as e:\n    print(type(e).__name__)"), "KeyError");
  assert.equal(await out1("try:\n    int('x')\nexcept Exception as e:\n    print(type(e).__name__)"), "ValueError");
});

test("UC-PYENGINE-R29-01 隣接形の保持: 入力依存形では例外型を確定しない（捏造しない）", async () => {
  // 裁定レーンの隣接形列挙（N1／N2／N4／N3）の保持確認: 確定化は静的に演算と
  // 被演算子が確定している形に限局され、入力依存形へは波及しない。
  // N1: x=int(input()); 1/x の汎用 except 形 → 型の確定出力なし
  const n1 = await run("x = int(input())\ntry:\n    1/x\nexcept Exception as e:\n    print(type(e).__name__)");
  assert.deepEqual(errors(n1), []);
  assert.equal(n1.paths.length, 1);
  assert.deepEqual(n1.paths[0].outputs, []);
  // N2: s=input(); int(s) の汎用 except 形 → 同上
  const n2 = await run("s = input()\ntry:\n    int(s)\nexcept Exception as e:\n    print(type(e).__name__)");
  assert.deepEqual(errors(n2), []);
  assert.deepEqual(n2.paths[0].outputs, []);
  // N4: 未確定値への添字 u[0]（u=input()）→ 同上
  const n4 = await run("u = input()\ntry:\n    u[0]\nexcept Exception as e:\n    print(type(e).__name__)");
  assert.deepEqual(errors(n4), []);
  assert.deepEqual(n4.paths[0].outputs, []);
  // N3: 入力依存分岐で ZeroDivisionError／KeyError を切り替えるユーザー関数
  // 呼び出し → 単一確定ではなく2パスにフォークし、各パスでその世界の型を返す
  const n3 = await run("def f():\n    x = int(input())\n    if x:\n        return 1/0\n    return {}['k']\ntry:\n    f()\nexcept Exception as e:\n    print(type(e).__name__)");
  assert.deepEqual(errors(n3), []);
  assert.equal(n3.paths.length, 2);
  assert.deepEqual(
    n3.paths.map((p) => p.outputs.map((o) => o.text).join("\n")).sort(),
    ["KeyError", "ZeroDivisionError"],
  );
});
