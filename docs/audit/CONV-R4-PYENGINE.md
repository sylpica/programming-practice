# 収束判定ラウンド第3試行 PY-ENGINE レーン報告書

- 土台：統合バッチ45（HEAD 2500b18）。作業ツリー：`work/conv-r4-pyengine/`。
- 担当：Python エンジン基盤（F2 リセット基盤の保持、ChainMap×`__missing__` の裁定、dict(mapping) 4経路の保持、decimal.localcontext の注意、パス上限とウォッチドッグ）。
- 検証方法：全プローブは実 CPython 3.12.3（`/usr/bin/python3`）の実走で期待値を先に確定してからアプリと差分照合した（ブラインド方式）。
- 結論：**新規の実質的欠陥1件（バッチ45残件1の ChainMap×`__missing__` 乖離）を是正した**。担当範囲の保持確認は全て合格。範囲外の既存観察3件（§7）を統合裁定へ回す。

## 1. ChainMap×Counter／defaultdict の `__missing__` 相互作用（バッチ45残件1・裁定と是正）

### 実測で特定した乖離（是正前）

実 CPython の `ChainMap.__getitem__` は「key in mapping」ではなく `mapping[key]` を順に試し、KeyError のときだけ次のマップへ進む（CPython ソースのコメントも "can't use 'key in mapping' with defaultdict" と明記）。アプリの模型は存在ベースの検索だったため、部品が Counter／defaultdict の全形状で無言の誤値になっていた。実機→アプリ（是正前）の代表例：

| 形状 | 実 CPython 3.12.3 | アプリ（是正前） |
|---|---|---|
| `dict(ChainMap(Counter('ab'), {'c': 3}))` | `[('c', 0), ('a', 1), ('b', 1)]` | `[('c', 3), ('a', 1), ('b', 1)]` |
| 同 cm の `cm['c']`／`cm.get('c')`／`list(cm.items())`／`list(cm.values())` | `0`／`0`／c=0 の組／`[0, 1, 1]` | `3`／`3`／c=3／`[1, 1, 3]` |
| 同 cm の `cm['z']`（どこにも無いキー） | `0`（KeyError にならない） | KeyError |
| `ChainMap(Counter('ab'), Counter('cd'))['c']`／`['d']` | `0`／`0` | KeyError |
| 入れ子 `ChainMap(ChainMap(Counter('ab')), {'c': 3})['c']` | `0` | `3` |
| `{**cm}`／`d.update(cm)`／`f(**cm)`（同 cm） | c=0 で取り込み | c=3 で取り込み |
| impl 側供給源 `defaultdict(int, cm)`／`OrderedDict(cm)`／`Counter(cm)`／`UserDict(cm)`／各 `.update(cm)` | c=0 | c=3 |
| `ChainMap(dd, {'b': 2})['b']`（dd = defaultdict(int, {'a': 1})） | `0`、かつ **dd に `('b', 0)` が挿入される** | `2`、挿入なし |
| 同 cm の `cm['z']` | `0`＋dd へ挿入 | KeyError |
| 同 cm の `dict(cm)` | `[('b', 0), ('a', 1)]`＋dd へ挿入 | `[('b', 2), ('a', 1)]`、挿入なし |
| 同 cm の `list(cm.values())` | `[0, 1]`＋dd へ挿入 | `[2, 1]`、挿入なし |

乖離は全て同根（存在ベース検索 vs `mapping[key]` 試行＋KeyError 捕捉）であり、キー集合・キー順・len・`__contains__` は是正前から実機と一致していた。

### 裁定

模型の範囲で正せるため**是正する**（無言の誤値のまま放置はしない）。意味論は次のとおり固定した：

- `__getitem__` 系（添字、get の値解決、items／values、取り込み経路）：マップごとに格納ヒット→Counter の miss は `0`→defaultdict の miss は factory があれば生成＋そのマップへ挿入（factory が None なら素通り）→入れ子 ChainMap は再帰。
- `__contains__` は実物どおり存在ベース（`__missing__` は効かない）。
- `get` は実物どおり「存在で門をかけてから `__getitem__` 解決」。どこにも無いキーは factory を発火させず既定値を返す。後方マップにあるキーは先頭 defaultdict の `__missing__` で解決し挿入も起きる（実機で確認）。
- `keys()`／反復／`len()`／真偽は実物どおり値を見ない（defaultdict への挿入は起きない）。`values()` は値を引くため挿入が起きる（実機で確認）。

### 是正内容

- `js/types/python/impl-advanced-collections.js`：
  - `chainGetitemLookup(ctx, maps, key)` を新設し、ChainMapDef の getitem／get／items／values（chainMergedPairs 経由）を `__getitem__` 意味論へ切替。contains は存在ベースの `chainLookup` のまま。
  - `chainKeyOrder(ctx, self)` を新設し、keys／iter／len／truthy を値を見ない経路へ分離（副作用の出ない側）。
  - `pairsOfValue(v, ctx)` に任意の ctx を追加：コンストラクタ・update 等の取り込み経路（initDict、counterUpdate、ChainMap.new_child の kwargs 基底）では値を `__getitem__` 解決する。等価比較・表示などの保存値経路は ctx なしで従来どおり。
- `js/types/python/engine.js`：`mappingPairsOf(v, env, line)` の ChainMap 分岐で、キー統合（従来どおり格納済み統合）後に各値を impl 側 ChainMap の getitem へ委譲して解決する（意味論の一本化）。呼び出し4箇所（dict()、`{**}`、f(**)、dict.update）へ env／line を伝播。
- 回帰テスト：`tests/muse-conv-r4-pyengine.test.js`（18件、新規）。A／B 両系列の全形状、impl 側供給源、分岐パスの分離（挿入は通ったパスにだけ残る）、simulate 跨ぎの非漏洩を含む。

是正後、実機バッテリー全形状（Counter 部品14形・defaultdict 部品12形・取り込み経路8形・dict-first 形・入れ子形）が値・キー順・副作用まで実 CPython と一致した。

## 2. 第2試行の是正3件と F2 リセット基盤の保持（課題1）

- **bdb 登録表のリセット**：第2試行の回帰テスト（bpbynumber／get_all_breaks のパス別残存）を本ビルドで再実行し合格。保持。
- **getattr／hasattr／setattr／delattr の stdlib 解決**：第2試行テスト再実行に加え、新規形状でも再実測（`hasattr(uuid.SafeUUID, 'safe')` → True、`hasattr(Decimal インスタンス, ...)` → True が実機と一致）。保持。
- **sched のインスタンス側連番**：第2試行のプローブは lambda を使っており本アプリでは lambda 自体が名前付き停止（未対応の正直な停止）になるため、def 形の呼び出し可能オブジェクトで再実測した。2つのスケジューラの初回イベント連番が `(0, 0)` で実機と一致。保持（回帰テストにも追加）。
- **リセット登録の網羅性掃引（再実施）**：(a) `registerRunStateReset` の登録は19ファイル（abc／calendar／codecs／contextvars／copyreg／csv／dataclasses／debugtools／decimal／difflib／enum／functools／g1-random／gettext／locale／logging／mimetypes／reprlib／unittest）。(b) モジュールスコープの `let` 状態（cacheToken、CURRENT、fieldSizeLimit、dcSeq、bpNextNumber、CUR、enumSeq 等）は全て登録済みファイル内にある。(c) 未登録ファイルのモジュールスコープ容器は ast のクラス登録表・キーワード集合・MD5 定数等の初期化時にだけ書かれる不変テーブルで、実行時状態ではない。(d) **バッチ45の差分（b0511d9→2500b18）で追加されたモジュールスコープ状態・リセット登録はゼロ**（dict() 経路、(iv)(b) の classMethods フォールバック、TreeBuilder スタブ不在化はいずれも状態を持たない）。(e) 本是正で生じた新しい副作用（`__missing__` の挿入）も分岐パス分離と simulate 跨ぎ分離を実測で確認した。**状態持ちの表面は増えていない。**

## 3. バッチ45裁定(ii) dict(mapping) 4経路の保持（課題3）

実機と再照合し、全て保持を確認した：dict(Counter)／dict(OrderedDict)／dict(ChainMap 素)／dict(defaultdict) の取り込み、dict(ChainMap) 結果の変更可能性と元からの独立、update の上書き順（既存キーの位置維持）、f(**ChainMap)、dict(cm, キーワード併用)。`__missing__` 部品を含む形は §1 で是正と同時に固定した。

## 4. decimal.localcontext の注意と模型限界（課題4）

保持を確認した。第2試行の回帰テスト（with 形で非停止の注意が trace に出て本体が外側 prec の結果になること、手動 `__enter__`／`__exit__` が実物どおり効くこと）は本ビルドで再実行し合格。注意文（engine.js の with 処理、「この with の出入り（__enter__／__exit__）はこの説明では再現しません…」）は現行の模型（ネイティブ値の `__enter__`／`__exit__` を呼ばない）の記述として正確なままである。バッチ45は with 処理に触れていない。

## 5. パス上限とウォッチドッグ（課題5）

現行を確認した：`MAX_PATHS = 2000`（engine.js）、上限到達時に `truncated` を立てて告知する経路は不変。ウォッチドッグは `ACTIVATION_WATCHDOG_MS = 30000`／`RUN_WATCHDOG_MS = 2500`（js/app.js）の2段階で不変。関連ピン（engine.test.js、muse-conv-r2-pyengine の truncated 系）は再実行し合格。

## 6. テスト結果

- 対象スイート（muse-conv-r3-pyengine 25件、muse-conv-r2-pyengine 27件、muse-conv-r3-integration45、muse-conv-r3-pyref、muse-adv-b7-g4、muse-adv-b6-stdlib-classes／registry、engine.test.js）：137件全合格。
- 新規回帰テスト muse-conv-r4-pyengine：18件全合格。
- フルスイート（自ツリー）：UTC 8,434件 pass 8,433／fail 0／skip 1（既知の RG-684）。Asia/Tokyo も再実行で同数（pass 8,433／fail 0／skip 1）。
  - 東京TZの初回実行で fail 3、2回目で fail 1 が出たが、特定できた失敗は `tests/cmd.test.js` の「cmd path cap is explicit…」のみで、これは cmd エンジン側の実時間予算（10,000ms）内に 2,000 パスへ到達できるかを assert するテストが、10レーン同時のフルスイート実行による CPU スロットリングで 10,003ms を消費して落ちたもの。土台 2500b18 の抽出ツリーと自ツリーの双方で同ファイルを単独実行すると 41/41 合格し、負荷低下後のフルスイート再実行でも fail 0 だったため、**本レーンの変更とは無関係な負荷フレークと切り分けた**（cmd エンジンは本変更の対象コードと共有部を持たない）。

## 7. 範囲外の既存観察（統合裁定へ・本レーンでは修正しない）

いずれも本ラウンドの変更前から存在し、カタログ（reference-advanced-collections）に ChainMap の個別項目が無い（ChainMap 系は本体・.maps・.new_child・.parents のみ）。

1. `ChainMap.pop`／`ChainMap.setdefault` がアプリでは AttributeError（実 CPython には存在し、素の ChainMap でも `pop('c')` = 3、`setdefault` が効く）。メソッド自体の未実装であり、`__missing__` とは別根。
2. `ChainMap == dict` の等価：実 CPython は `dict(self) == dict(other)` で両方向 True、アプリは False（ChainMapDef に eq が無い）。等価が絡むため単独では触らない。
3. 保存値意味論の残り面：等価比較（impl の eq 系、types の eqVal）は `__getitem__` 解決ではなく格納値で比較する。実 CPython の `ChainMap.__eq__` は dict 化（＝解決値）で比較するため、Counter 部品を含む場合は結果がずれうる（観察2と同根）。また collections-abc のビュー（data.mapping 経由）と types.SimpleNamespace の pairsOfValue 呼び出しも保存値のまま（いずれも exotic な経路で、実測の乖離は未確認）。

## 8. 実行角度と対象外

実行した角度：A-01（一次情報照合：全プローブを実 CPython 3.12.3 と差分照合）、A-02（ブラインド再導出：期待値をアプリ出力の前に実機で確定）、A-15（入力の意味論：input() 分岐パスで実施）、C-01（パス列挙の完全性・上限告知の再確認）、C-03（パスごとの最終状態の正直さ：`__missing__` 挿入のパス別分離）、C-04（無言の打ち切り・無言の誤値の総点検：ChainMap 是正が本丸）、C-07（合成プログラム検証：ChainMap×コンストラクタ／update／get／展開の組み合わせ）、C-14（実行の独立性・状態漏れ：リセット網羅性掃引＋simulate 跨ぎ）、E-07（テスト実測：フルスイート両TZ 8,434件）、F-01（関数挙動の検証：担当表面の典型値と境界）。

対象外（他レーン担当）：ブラウザ実操作系（BROWSER）、カタログ文面の正確性（PY-REF／CATALOG）、保存・ストレージ系（STORAGE）、他言語エンジン（各担当レーン）。共有ファイル・precache には触れていない。GitHub 書き込み 0件。

## 9. 変更ファイル

- `js/types/python/impl-advanced-collections.js`（ChainMap `__getitem__` 意味論、pairsOfValue の ctx 伝播）
- `js/types/python/engine.js`（mappingPairsOf の値解決委譲と呼び出し伝播）
- `tests/muse-conv-r4-pyengine.test.js`（新規18件）
- `docs/audit/CONV-R4-PYENGINE.md`（本報告書）
