# CONV-R8-PYENGINE：収束判定ラウンド第7試行 PYENGINE レーン報告書（フィニッシャー）

- 担当：PYENGINE レーン 3代目フィニッシャー（初代＝成果物ゼロで無言終了、2代目＝中断し未検証の部分作業を残した）
- 土台：4f2e237（修正バッチ49）、branch batch17-integration
- 検証基準：実 CPython 3.12.3（/usr/bin/python3）との差分バッテリー（自作ハーネスでアプリ simulate と実 CPython の出力＋エラー種別を機械突合）
- 結論要旨：2代目の部分作業は変更単位で検証し、**採用13単位／要修正採用3単位／却下0単位**。申し送り裁定3件・O-A〜O-C・UserList 申し送り・追加申し送り O-R8-5／O-R8-6 を全て裁定し、直せるものは全て是正した。新規欠陥は **kwargs 名前検証の家族（コンストラクタ・関数・メソッド計20件超の表面）** を発見・是正。残存乖離は全て裁定済みのモデル境界（表示・同一性・未確定への正直な倒し方）であり、新規の実質的欠陥は残っていない。

## 1. 2代目の部分作業の判定（変更単位）

2代目の変更は5ファイル（engine.js、impl-advanced-collections.js、impl-advanced-g1.js、impl-advanced-re.js、impl-advanced-typing.js）。全変更を git diff で精読し、自作ハーネス（scratch-r8f/）で両側を再生成して突合した。2代目自身の scratch-r8/ バッテリーも未検証素材として自分のハーネスで再実行した（nt 10/10・objda 12/12・native 20/20 一致を確認）。

| # | 変更単位 | 判定 | 根拠 |
|---|---|---|---|
| 1 | engine.js：OBJDA マーカー（object.__delattr__ の対象印） | 採用 | objda バッテリー 12/12 一致 |
| 2 | engine.js：SEALED_NATIVE_QNAMES（封印ネイティブ値への属性代入の AttributeError／UUID は TypeError） | 採用 | native バッテリー 20/20 一致 |
| 3 | engine.js：NamedTuple クラス構文の合成（buildNamedTupleClass＋基底検出＋多重継承 TypeError） | 採用 | probe_e pe12〜pe16 全一致（既定値・メソッド・継承・_replace・不正フィールド） |
| 4 | engine.js：組み込み例外の raise 経路と stdlibConstruct への excAttrs.args 保持 | 採用 | hold1 19/22（残差分は裁定済み境界のみ）、probe_e pe03/pe19 一致 |
| 5 | engine.js：excAttrFallback（例外値の未知属性→AttributeError、`__dict__` スナップショット） | 採用 | pe04/pe25（属性代入・削除・object.__setattr__ 経路）一致 |
| 6 | engine.js：setAttrNative／delAttrNative 共通経路 | 採用 | native／objda バッテリー一致 |
| 7 | engine.js：O-A スロット意味論（slotsNamesOf／classSlotNames／instanceHasDict、applySlotsDecl、setAttrInstance のスロット振り分け、instDict のスロット値除外） | **要修正採用** | 本体は slots バッテリーで一致したが、組み込み関数経路（getattr／setattr／delattr）が素通りする実穴3件と衝突判定の誤りを検出→§3 で是正 |
| 8 | engine.js：O-C の objectGetAttr／objectSetAttr／objectDelAttr 一般化 | 採用 | objda 12/12 一致 |
| 9 | engine.js：isinstanceCheck の _IOClass／_SpecialForm-IO の型引数変換 | 採用 | io バッテリー 8/8、pe13・pi12・pi13 一致 |
| 10 | engine.js：nativeBuiltinAncestors（isinstance／issubclass の builtinParents 接続） | 採用 | nt／io バッテリー一致 |
| 11 | engine.js：classInfoOf の IO 認識 | 採用 | pi13 一致 |
| 12 | engine.js：subGet の classGetitem フック | 採用 | reflag バッテリーの是正表面（compile の flags・`['IGNORECASE']`・search・演算）一致 |
| 13 | impl-advanced-re.js：RegexFlag の黙って誤る表面の是正（`__members__` 追加、`RegexFlag['名前']` の classGetitem、定数 TEMPLATE／T） | 採用＋追随是正 | 是正表面は一致。`__members__` の並び順が実物と食い違っていたため定義順へ是正（§2 (a)） |
| 14 | impl-advanced-typing.js：typing.IO／TextIO／BinaryIO の登録クラス（construct＋`__mro__` classAttrs）、specialFormDef の IO 呼び出し→インスタンス、namedTupleFn 追随 | **要修正採用** | 構築・isinstance は機能（pa13〜pa15 一致）したが、クラス値そのものへの `__mro__`／`__name__` 読みが届いていなかった（pa11/pa12）→§2 (c) で是正 |
| 15 | impl-advanced-collections.js：namedtuple def の tuple サブクラス接続と不変性 | 採用 | nt 10/10 一致 |
| 16 | impl-advanced-g1.js：FractionDef の toFloat／toInt フック | 採用 | probe_c 8/8（float(Fraction)／int(Fraction)）一致 |
| 17 | engine.js：isinstanceOfType の 'type' 判定 | **要修正採用** | `__ncls` 値を落としており isinstance(typing.IO, type)・isinstance(namedtuple クラス, type)・isinstance(enum クラス, type) が False になっていた→§3 で是正 |

却下した変更単位はない（全単位が実測と整合するか、局所的な穴の是正で救済可能だった）。

## 2. 申し送り裁定3件

### (a) re.RegexFlag の IntFlag 変換 → **整数モデルの維持（変換しない）**
実測：フラグの機能面（compile の flags、Pattern.flags が int、bool／hash、演算、`RegexFlag['名前']`、search）は整数モデルで全て一致する。乖離は表示（repr が re.IGNORECASE 等）、型同一性（isinstance(x, RegexFlag)）、.name／.value の表面のみで、これはエンジン全体の数値・列挙の表示モデルに属する。黙って誤る表面（`__members__` 欠落、`['名前']` が GenericAlias を返す、定数 TEMPLATE／T 欠落）は2代目が是正済みで採用。フィニッシャーの追随是正：`__members__` の並びを実 CPython の定義順（NOFLAG, ASCII, A, IGNORECASE, I, LOCALE, L, UNICODE, U, MULTILINE, M, DOTALL, S, VERBOSE, X, TEMPLATE, T, DEBUG）に是正した（従来は TEMPLATE 先頭・別名後置で順序が食い違っていた）。

### (b) NamedTuple のクラス構文 → **実装する（実装済みを採用）**
2代目の buildNamedTupleClass 合成を検証し採用。クラス構文（既定値、メソッド定義、サブクラス化、_replace、アンパック、isinstance(x, tuple)）が実 CPython と一致（probe_e pe12〜pe16、nt バッテリー 10/10）。多重継承は TypeError で一致。

### (c) typing.IO の構築 → **クラスとして実装する（実装済みを採用＋追随是正）**
typing.IO／TextIO／BinaryIO をクラス値として登録し、構築・isinstance・issubclass を実物どおりにした2代目の実装を採用。フィニッシャーの追随是正：クラス値そのものに対する `__mro__`（IO→(IO, Generic, object)、TextIO／BinaryIO→(自クラス, IO, Generic, object)）、`__name__`／`__qualname__`／`__module__` の読みを specialFormDef.attrFallback と _IOClass def の attrs に追加した（従来は AttributeError）。残存境界：`type(typing.IO).__name__` はアプリでは '_SpecialForm'（実物は 'type'）——ネイティブ値の型名モデルに属する表示差異として記録し、本レーンでは是正しない。

## 3. RG-799 観察 O-A／O-B／O-C の裁定と是正

- **O-A（__slots__ 意味論）→ 実装する（2代目実装を採用し、残りの実穴を是正）**
- 是正1：pyGetAttr（getattr／hasattr 経路）の `__dict__` 分岐が instanceHasDict を見ず、スロット値込みの辞書を返していた → `__dict__` を持たなければ「無い」、持てば instDict（スロット値除外）を返すよう是正（sl03／sl19 の実穴）。
- 是正2：pySetAttr（setattr 経路）が attrs 直書きでスロット規則を素通りしていた（未知属性への代入が無言成功）→ スロット関与クラスでは setAttrInstance へ委譲するよう是正（sl16 の実穴）。
- 是正3：pyDelAttr（delattr 経路）の削除時に `__slotVals` の印が残っていた → 同時に消すよう是正。
- 是正4：applySlotsDecl の衝突判定が関数・property・classmethod／staticmethod を除外していたが、実 CPython では種類を問わず同名クラス変数は全て ValueError（実測）→ 除外を撤回。
- 残存境界：`__weakref__` スロット付きでも weakref の deref 結果は未確定（weakref モジュール全体の裁定済みモデル。pa08 の「スロット無しは TypeError」は一致）。
- **O-B（ネイティブ値への属性代入 attrsBag 簡略化）→ 現行モデルで妥当（追加是正なし）**。SEALED_NATIVE_QNAMES による封印（datetime 系・Decimal・Fraction・re.Match/Pattern・deque・array・Context・pathlib 系は AttributeError、UUID は TypeError）が実測と一致し、それ以外は attrsBag で実物どおり保持される（native 20/20）。
- **O-C（object.__delattr__ 一律停止）→ 一般化を採用**。object.__getattribute__／__setattr__／__delattr__ の対象種別ごとの振り分け（型→TypeError、プリミティブ→AttributeError、例外値・ネイティブ値は通常経路へ委譲）が実測と一致（objda 12/12）。

あわせて §1 #17 の是正：isinstanceOfType の 'type' 判定に `__ncls` と IO クラス形式値を追加（classInfoOf のクラス認識と同条件にそろえた）。

## 4. UserList 申し送り（PYREF-A フィニッシャー）と kwargs 家族

申し送りは**乖離と確定**：`UserList(initlist=[1,2])` は実 CPython が受理するのにエンジンは noKwargs で TypeError にしていた。是正：initlist の束縛（位置との二重指定は TypeError、None は空、未知のキーワードは TypeError）。

申し送りの指示どおりキーワード引数の名前検証まわりを広く実測したところ、同根の家族が多数見つかった（偽キーワード走査40件＋名前つき束縛の個別実測）。是正した表面：

- **無言で飲んでいた（アプリ受理／実 TypeError）**：deque、Decimal、Fraction、namedtuple() ファクトリ、contextvars.Context、enum.Enum 関数型呼び出し、io.StringIO、io.BytesIO、json.JSONDecoder／JSONEncoder（loads／dumps 経由含む）、random.Random、weakref.ref、logging.Logger、queue.Queue、re.purge → 全て未知キーワードを TypeError に是正。
- **正規の名前を落として誤値になっていた**：UserList(initlist=)、UserString(seq=。引数なしの無言 '' 化も是正）、deque(iterable= を落として空になっていた）、Decimal(value= を落として 0 になっていた）、Fraction（未知名称の無言受理）、logging.Logger(name= を無視して 'root' になっていた）、io.BytesIO(initial_bytes= を丸ごと無視）、json.loads(s=)／dumps(obj=)／dump(obj=, fp=)／load(fp=)（対象が「不明」に落ちて虚偽 TypeError）、re のモジュール関数と Pattern メソッドの pattern=／string=／repl= 等（引数不足の虚偽 TypeError）、enum.Enum(value= の落下）。
- **二重指定（位置＋キーワード）の無言受理**：UserList／UserString／deque／Decimal（value／context）／Fraction（既存の束縛に検証追加）／StringIO／BytesIO／Queue（maxsize）／Logger（name／level）／json.loads／dumps／re 関数・メソッド全般 → 全て TypeError に是正。
- **引数の形そのもの**：weakref.ref の引数0個（TypeError）とキーワード全面拒否、random.Random のキーワード全面拒否（seed= の誤束縛を撤去）、JSONDecoder／JSONEncoder の位置引数拒否（キーワード専用 init の実測）、contextvars.Context のキーワード全面拒否、namedtuple の正規名は rename／defaults／module のみ（verbose は 3.12.3 で受理されないことを実測し除外）。
- **裁定して直さなかったもの**：pathlib.Path(zzz=1) は実 CPython が受理する（PurePath の kwargs は非推奨・無視、3.14 で削除予定）。アプリの TypeError は正直な名前指し停止として妥当と裁定し、観察として記録のみ。threading.Thread はモジュール自体が未対応の正直な停止で対象外。namedtuple(module='mymod') は受理するが生成クラスの `__module__` 反映はモデル化していない（合成限定名の規約に属する観察）。

## 5. 追加申し送り（XPARSE レーン完了報告 §3）

- **O-R8-5（`**` と明示キーワードの実行時衝突）→ 乖離と確定し是正**。実測：`f(**{'a': 1}, a=2)`、`f(a=2, **{'a': 1})`、`f(**{'a': 1}, **{'a': 2})`、`**kw` 受けの関数、メソッド呼び出し、`dict(**{'a': 1}, a=2)` の全てが実 CPython では TypeError（got multiple values for keyword argument）だが、アプリは無言で片方の値を返していた。位置引数との衝突（`f(1, **{'a': 2})`）は既存の束縛検査で一致していたため、穴は `**` 展開と明示キーワード（および `**` 同士）の合成点に限局。evalCall の `**` 展開マージに重複検出を追加して是正した。検出には Object.hasOwn を使う（`in` だと 'constructor'／'toString' 等の Object.prototype 名を誤検出する——自バッテリー pj01/pj02 で検出・是正済み）。残存観察：`**kw` 辞書内の挿入順序はアプリでは「明示キーワード先行」で、実物の呼び出し位置順と異なる場合がある（AST の kwargs 表現が順序を持たないためのモデル境界。値そのものは一致）。
- **O-R8-6（値なし注釈つき代入（添字・属性）の評価省略）→ 乖離と確定し是正**。実測で確定した CPython の意味論：対象（オブジェクト→添字の順）と注釈が評価される。関数内では注釈は評価しないが対象は評価する（`d[未定義キー]: int` は関数内でも NameError、`d['k']: 未定義注釈` は関数内では素通り）。PEP 563 有効時は注釈を評価しないが対象は評価する。値あり形は「右辺→代入→注釈評価」の順で、注釈の NameError 時も代入は残る。格納は添字・属性対象では行わない。是正：execStmt の annassign に添字・属性対象の評価を追加し、assign（値あり形）でも代入後に注釈を評価するよう拡張。注釈を評価するスコープの判定にはクラス本体 env への印（`__classBody`）を新設した（モジュール直下とクラス本体のみ評価する CPython の規則どおり）。
- **統合時の突合材料**：XPARSE の engine.js 変更は、評価側（Interp）に触れるものが R8-4（eval の 'walrus' ケース、compResults、genPull）と R8-14 の bindAs のみで、残りは全てパーサ側（parseSimple／字句／検証）であることを同レーン報告書で確認した。本レーンの engine.js 変更は評価側（execStmt／evalCall／属性経路／isinstanceOfType／applySlotsDecl）と、R8-8 のパーサ受理化ハンクの**同一文面移植**（parseSimple の注釈経路拡張＋連鎖・複合代入の SyntaxError ガード2件。評価側の追随が無いと受理だけが先行するため、統合時に XPARSE 側の同一ハンクと重複する場合は同一文面として突合できる）に限られる。R8-4／R8-14 の領域には触れていない。

## 6. 第5・6試行の例外機構是正の保持確認（別経路で再検証）

2代目の mine/ バッテリー（hold1〜4、probe1〜3、fuzz1 408件）を自分のハーネスで再生成・再突合し、加えて自作の保持バッテリー（probe_e 25件：カスタム __str__/__repr__、super().__init__ の args、複数引数の例外、捕捉した例外への属性代入／削除、object.__setattr__ 経路、Generic 基底の構築、ChainMap の hash、コンテナ内の例外 repr）を実施した。

- 保持を確認：excValueStr／excValueRepr（pe01・pe18）、excArgsCoerce（hold2 6/6、pe02・pe03）、例外値への属性代入／削除（pe04・pe25）、typing.Generic 基底（pe21）、weakref の構築時型検査（pa08）。
- 残存する差分は全て裁定済みの境界：捕捉した組み込み例外の `__context__`／`__cause__` と、演算由来の例外値の `args`／`__dict__` は未確定に倒れる（エンジン内部エラーの文面が日本語の説明文であり、CPython の英語メッセージを args として捏造しないための正直な境界）。組み込み例外クラスの値としての構築（`ValueError('hello')` を変数に受ける形）は名前指しの未対応停止。GenericAlias の同一性（`Box[int] is Box[int]`）は実物のキャッシュを再現せず False（エンジンの同一性モデル全体の境界）。

## 7. 差分ファズ（新規欠陥探索）

- 2代目の fuzz1（408件、文法認識ランダム生成）を再実行：393件一致、差分15件は全て既知の正直な停止・表示規約（lambda／% 書式／ジェネレータの名前指し停止、zip repr・float 表示精度の規約、組み込みリテラルへのダンダー呼び出しの既知観察、fz396 のパース時 PATHS=0＝XPARSE 管轄の構文エラー表現）。自分の是正前後で差分集合は同一＝**回帰なし**。
- 自作の追加バッテリー（probe_g 22件、probe_h 18件、probe_i 30件、probe_j 3件、probe_k 2件。例外・クラス・属性・kwargs・注釈まわりを厚く配分）：O-R8-5／O-R8-6 の確定、re.purge のキーワード無言受理（§4 に追加是正）、kwargs マージの Object.prototype 誤検出（§5）を新規に検出・是正した。残りは裁定済み境界と表示規約のみ。
- バッテリー総計（本レーン実施分）：kwprobe 40件（38一致、残2件は §4 の裁定済み）、probe_a〜k 計193件、2代目バッテリー nt／io／objda／reflag／slots／native 計90件、mine/ 計462件。

## 8. 角度別台帳（角度カタログ準拠）

| 角度 | 実施内容 | 結果 |
|---|---|---|
| A-01 一次情報照合 | 裁定3件・O-A〜O-C・kwargs 家族・O-R8-5／O-R8-6 の全件を実 CPython 3.12.3 の実走で照合 | 是正は全て実測に基づく |
| A-03 差分ファジング対実物 | fuzz1 408件の再実行＋自作バッテリー計193件（例外・クラス・属性厚め） | §7 のとおり。新規欠陥は kwargs 家族・purge・誤検出の3系統を是正 |
| A-08 短絡評価・評価順序 | 注釈つき代入の評価順序（対象→注釈、右辺→代入→注釈）を副作用プローブで実測し実装と突合 | 一致（ph11 の副作用計数含む） |
| A-12 未初期化・初期値 | 値なし注釈つき代入で名前が作られないこと、UserList(None) の空化等 | 一致 |
| A-13 スコープ・シャドーイング | 注釈評価のスコープ規則（モジュール／クラス本体／関数）を実測し実装 | 一致（probe_g ph06〜ph08、probe_h ph_09/ph_10） |
| A-14 非決定要素の宣言一貫性 | weakref deref の未確定への倒し方が全表面で一貫するか | 一貫（裁定済みモデル） |
| A-17 値表示形式 | RegexFlag の表示差異を裁定 (a) として切り分け、誤る表面のみ是正 | §2 (a) |
| B-01 パーサ受理ファズ | 注釈つき代入の受理形（添字・属性、値あり／なし、連鎖・複合の拒否）を XPARSE R8-8 と同一文面で移植し検証 | 一致（probe_h ph_11/ph_12 は構文診断として発火） |
| B-09／B-11 エラーバッテリー・帰属 | kwargs 家族の TypeError が全表面で正しい種別・対象で出ること | 一致（回帰テストで固定） |
| C-07 合成プログラム検証 | probe_e／i の複合プログラム（slots＋property、例外＋属性操作、IO＋isinstance 連鎖等） | 一致 |
| C-10 組み込み関数バッテリー | getattr／setattr／delattr／hasattr／isinstance の組み込み経路を slots・IO・名前付きタプルで総点検 | 実穴3件を是正（§3） |
| C-12 宣言と振る舞いのマトリクス | kwargs の受理／拒否が実物の宣言（シグネチャ）と一致するか全数走査（40件＋個別実測） | §4 の家族を是正 |
| E-07 テスト実測 | Python 関連群（96ファイル＋本レーン新規テスト）を両TZで実行 | §9 |
| A-02／A-04〜A-07／A-09〜A-11／A-15／A-16／A-18、B-02〜B-08／B-10／B-12〜B-17、C-01〜C-06／C-08／C-09／C-11／C-13〜C-16、F-01 | 本レーンの管轄（Python エンジン意味論の申し送り範囲）外。他レーン（XPARSE／PYREF／CATALOG／DOCS 等）が本試行で担当。エンジン範囲で触れた部分は上記の角度で実施済み | 対象外（理由明記） |
| D群（UI・表示・連携）、E-01〜E-06／E-08〜E-11、F-02〜F-04、T-01／M-01／J-01／S-01 等 | UI・保存・公開・リファレンス文面は本レーンの変更範囲（エンジン意味論）に含まれない。precache・共有ファイルには触れていない | 対象外（理由明記） |

## 9. テスト実測

- Python 関連群（tests/ のうち Python を参照する96ファイル）：UTC **4,409件 pass 4,409／fail 0**、Asia/Tokyo **4,418件 pass 4,418／fail 0**（新規回帰テスト9件を含む）。
- 本レーン新規の回帰テスト tests/conv-r8-pyengine.test.js（9テスト）：両TZとも全合格。
- 既存テストの期待値是正1件：tests/muse-adv-b6-pyspecial.test.js の「B6P3 dunder attributes」——__slots__ 未モデル化時代の期待値（`c.a = 1` 成功・`c.__dict__` が辞書）が O-A 是正後の実 CPython 意味論と矛盾したため、実走証拠つきコメントとともに実物どおりへ是正（スロットへの代入形に変更し、`c.a = 1` と `c.__dict__` は AttributeError であることを errKind で固定）。
- パス上限・壁時計系の失敗：両TZとも無し（土台対照は不要だった）。

## 10. 変更ファイルとコミット

- 変更：js/types/python/engine.js、impl-advanced-collections.js、impl-advanced-contextvars.js、impl-advanced-decimal.js、impl-advanced-enum.js、impl-advanced-g1.js、impl-advanced-g1-random.js、impl-advanced-io.js、impl-advanced-json.js、impl-advanced-logging.js、impl-advanced-queue.js、impl-advanced-re.js、impl-advanced-typing.js、impl-advanced-weakref.js（計14ファイル。うち5ファイルは2代目の部分作業を含む）
- 新規：tests/conv-r8-pyengine.test.js、docs/audit/CONV-R8-PYENGINE.md（本報告書）
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には触れていない。precache 再生成なし。GitHub 書き込みなし。
- コミット：本報告書を含む1コミット（ハッシュは親への最終報告に記載）
