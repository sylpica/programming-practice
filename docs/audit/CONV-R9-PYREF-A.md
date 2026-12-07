# 収束判定ラウンド第8試行 PYREF-Aレーン報告書（フィニッシャー完遂分）

- 土台：4861cd1（修正バッチ50 統合済みビルド）。作業ツリー：`work/conv-r9-pyref-a/`。
- 前任レーンは起動直後（2026-11-22 21:32〜21:33 JST）に `scratch-r9/`（harvest.mjs・items.json・resolve.py）を置いただけで無言停止し、製品変更・報告書・テストは皆無だった。本報告書はフィニッシャーが全作業を新規に実施した結果である。
- 担当範囲：Python リファレンス A 側＝実在・バージョンゲート・定数・引数個数／引数名・文面の正確性（F-04／F-12 系）。挙動の全数検証は PYREF-B／PYENGINE の範囲。
- 本試行の重点課題：(a) バージョンゲートの再掃引、(b) キーワード名捏造家族（第7試行 K1 UserList `initlist`、K2 lru_cache `user_function` の兄弟表面）、(c) TypeVarTuple の caution 開示（RG-826 引き継ぎ）。

## 1. 前任素材（items.json）の独立検証

前任の `items.json`（4.3MB）は未検証素材として扱い、正規経路で再導出して突き合わせた。

- アプリ正規経路（`mergeCatalog`＋`itemStatus()`）で新鮮に収穫した 11,125 件と、名前集合・slim フィールド（name／syntax／description／caution／returns／category）の内容差分を全件比較：**差分ゼロ**。件数は **11,125 = 対応 4,914／未対応 6,011／未検証 200** で F-02 アンカーと一致。
- 注意点（解決済み）：items.json 自体に status フィールドは無い（前任 harvest.mjs は `x.status` を読んでいたが merged item に当該プロパティは無く undefined）。正規の状態は `itemStatus()`（item.status が有効値ならそれ、なければ `supported === false` → 未対応、それ以外は対応）で導出する。以後の分析は全てこの正規導出（`scratch-r9/harvest-print.mjs`、stdout パイプ経由）で行った。
- センチネル方式の実在解決（前任 resolve.py と同一方式を再実行）：総数 11,125／解決 9,118／未解決 2,007／対応かつ未解決 584。

## 2. 新規の実質的欠陥（全件、実 CPython 3.12.3 実走＋公式ドキュメントで裏取りし自ツリー内で修正）

いずれも文面（リファレンス表示）級の欠陥で、status の変更は無く F-02 への影響はゼロ。アプリ挙動そのものが誤っていた件は無い（V9-1 は挙動が正しく文面だけが虚偽だったケース）。

### V9-1（重点課題 c）. typing.TypeVarTuple の分散属性3件が虚偽の不在開示（RG-826 引き継ぎの本体）

- 対象：`typing.TypeVarTuple.__covariant__`／`__contravariant__`／`__infer_variance__`（`js/types/python/reference-advanced-typing.js`）。
- 欠陥：caution が「この名前はモデル対象の CPython 3.12.3 には存在しない（新しい版で追加されたもの。3.12.3 では AttributeError になる）」と主張していた。
- 実測（CPython 3.12.3）：3件とも TypeVarTuple インスタンスに**存在し、値は全て False**（`__name__` も存在。`__bound__`／`__constraints__`／`__default__`／`has_default` は正しく不在で、それらの caution は正確）。アプリの挙動も False／False／False を返し**正しい**——誤っていたのは文面だけである。
- 修正：3件の caution を「モデル対象の CPython 3.12.3 にも存在し、TypeVarTuple では分散を指定できないため常に False です（CPython 3.12.3 実走で確認）」へ是正。兄弟確認：TypeVar／ParamSpec の分散属性項目は caution 空欄で正確（属性は実在）。

### K9-1（重点課題 b）. decimal.Decimal.canonical が実在しない引数 context を教えていた（文面捏造級）

- 対象：`decimal.Decimal.canonical`（`js/types/python/reference-advanced-decimal.js`）、syntax `x.canonical(context=None)`。
- 実測：実シグネチャは `($self, /)` で引数なし。`Decimal('1.5').canonical(context=None)` は TypeError。公式ドキュメント（3.12／3.15 とも）も `canonical()` と無引数表記。どの版にも存在しない名前であり、第7試行 K1／K2 と同級の捏造。
- 兄弟走査：Decimal の全メソッドを実テキストシグネチャと突合し、context を教える他34件は全て実在を確認。**捏造は canonical のみ**。
- 修正：syntax を `x.canonical()` へ是正。

### K9-2（重点課題 b）. random.Random の引数名 a は 3.12.3 の実名ではない

- 対象：`random.Random`（`js/types/python/reference-advanced-random.js`）、syntax `class random.Random(a=None)`。
- 実測：CPython 3.12.3 の `Lib/random.py` 第126行は `def __init__(self, x=None)`（3.12 で a から x へ改名）。`Random(a=1)` は TypeError、`Random(x=1)` は正常。公式 3.12 ドキュメントの表記は `class random.Random([seed])` で、a はドキュメント表記名でもない。
- 修正：syntax を `class random.Random(x=None)` へ是正し、caution に「シードをキーワードで渡すときの引数名は、モデル対象の CPython 3.12.3 では x です（a という名前の引数はなく、a= と書くと TypeError になります）」を追記。

### V9-2（重点課題 a）. itertools.batched の strict（3.13 追加）に不在開示が無い

- 対象：`itertools.batched`（`js/types/python/reference-advanced-itertools.js`）、syntax `itertools.batched(iterable, n, *, strict=False)`。
- 実測：3.12.3 の batched は引数2つのみで `strict=` は TypeError（公式 3.12 ドキュメントも `batched(iterable, n)` のみ）。アプリは strict を再現しており（strict=True で最終バッチ不足時に ValueError、実測確認）、説明文には「（3.13 以降）」の言及はあるが、caution に第7試行 V1 の定型（モデル対象に存在せず TypeError になる旨）の開示が無かった。
- 修正：caution に「strict 引数は Python 3.13 で追加されたもので、モデル対象の CPython 3.12.3 には存在せず、指定すると TypeError になります。本アプリでは 3.13 以降の公式ドキュメントに基づいて再現しています」を追加（既存文は保持）。

### V9-3（重点課題 a）. binascii.a2b_hex の ignorechars（3.15 追加）が版タグのみで開示不足

- 対象：`binascii.a2b_hex`（`js/types/python/reference-advanced-binascii.js`）、caution は「3.15 で ignorechars が追加された」のみ。
- 実測：前提（3.15 で追加）は公式 3.15 ドキュメント `a2b_hex(hexstr, *, ignorechars=b'')` で確認し正しい。しかし 3.12.3 では `ignorechars=` は TypeError で、**アプリでも TypeError**（再現していない）。版タグだけでは「対応」項目の引数がアプリでも実物でも使えないことが伝わらない。
- 修正：第7試行 D9（pathlib follow_symlinks）の先例どおり syntax は維持し、caution を「ignorechars は Python 3.15 で追加された引数で、モデル対象の CPython 3.12.3 には存在せず、指定すると TypeError になります。本アプリでも 3.12.3 と同じく TypeError になります」へ強化。

## 3. 重点課題の実施結果

### (a) バージョンゲート再掃引

- 対応かつ 3.12.3 で（モジュール水準で）解決できない項目 257 件を全件分類：25 件はドット無しの概念項目（`for`／`if`／`rangeの属性` 等、文法・概念を教える土台項目で解決不能は設計どおり）、232 件はドット付き。
- ドット付き 232 件のうち不在開示が無いものは 31 件で、**全て第7試行で裁定済みのバンドル子項目の人工物**（collections.somenamedtuple.* ×5、csv.csvreader／csvwriter.* ×6、hashlib.hash.* ×7、hashlib.shake.* ×2、re.PatternError.* ×5＝親項目 re.PatternError 自身が開示を持つ、zlib.Decompress.* ×6）。新規の V 家族は Pass A 自体からはゼロ。
- 逆方向（不在を主張するが実在する）の走査で V9-1 を検出（§2）。その他の「不在主張」項目は全件、適切な水準（インスタンス等）で実在しないことを実測確認（locale ×21 は「モデルに無いロケール」の言及で項目不在の主張ではない、zipfile.ZipInfo.CRC／header_offset は新規生成インスタンスでは実測どおり不在、typing.TypeAliasType.__qualname__ はインスタンス水準で不在を確認、textwrap.TextWrapper.tabsize の caution は実在の肯定文で誤検出、等）。
- 副次検出：V9-2／V9-3（§2）は「項目は実在するが引数が新しい版の追加」というゲートの亜型で、本走査と (b) の交点で検出した。

### (b) キーワード名捏造家族の兄弟走査

- 方法：対応項目 464 件が syntax で教えるキーワード名を抽出し、実 `inspect.signature` のパラメータ名と突合（VAR_KEYWORD 持ちは除外）。385 件を照合、59 件はシグネチャ取得不可、20 件は名前解決不可で別途スポット照合。
- フラグ 29 件の裁定内訳：
  - **捏造（修正）2 件**：K9-1（Decimal.canonical の context）、K9-2（random.Random の a）。
  - **公式ドキュメント表記名であり捏造ではない 26 件**：bytes／bytearray の fillbyte ×6（公式 stdtypes ドキュメント表記 `bytes.center(width[, fillbyte])`）、同 chars ×6（`bytes.strip([chars])`）、binascii.crc32 の value（`crc32(data[, value])`）、hashlib 構成子13件の data（`hashlib.md5([data,], *, usedforsecurity=True)`）。判定規約は第7試行どおり「実シグネチャにも公式ドキュメント表記にも無い名前のみが捏造」。
  - **版追加引数 1 件**：binascii.a2b_hex の ignorechars → V9-3 として開示是正。
- シグネチャ取得不可 59 件・解決不可 20 件は全件スポット照合し、教える名前が実態／ドキュメント表記と一致することを確認（csv.reader／writer の dialect・**fmtparams、ContextVar.get の default、deque.index の start／stop、singledispatch.register の cls（3.12.3 実装の実名）、zlib.Decompress の max_length／length 等）。sentinel／frozendict.fromkeys／ast.compare／math.integer.perm／statistics.kde／uuid6／uuid8 等の新版項目は不在開示の存在を確認済み。

### (c) TypeVarTuple の caution 開示

- V9-1（§2）として検出・修正・回帰テスト固定まで完了。RG-826 の引き継ぎ事項はこれで処理済み。

### 定数の正確性（範囲内スポット再検証）

- math.pi／e／tau／inf、sys.byteorder、os.sep、string.ascii_letters／digits、decimal.MAX_PREC（実値 999999999999999999 と一致）等を実物と照合し、説明文の数値・値の誤記は検出ゼロ。
- 第7試行の定数残件（hashlib.blake2 の UNDET、typing.NewType.__name__／__module__ の UNDET）はエンジン／表示側の保持裁定であり、本試行でも維持（申し送り §5）。

## 4. F-02 への影響

- なし。全修正は文面のみで status は不変。実測：**Python 11,125 = 対応 4,914／未対応 6,011／未検証 200**（統合ビルド 4861cd1 の土台値と一致、回帰テストでも固定）。

## 5. 申し送り（他レーン／統合側）

- **エンジン側キーワード寛容性（PYENGINE 領分）**：アプリは実 3.12.3 がキーワードを一切受けない箇所でも一部キーワードを受理する（bytes.center の fillbyte=／fillchar=、hashlib.md5 の data=、Decimal.canonical の context=）。逆に random.Random は a=／x= の双方を拒否する（実物は x= を受理）。いずれもリファレンス文面の欠陥ではなく、エンジンの引数検証の粒度の問題として記録する（第7試行 PYENGINE の kwargs 検証家族と同根の可能性）。
- 定数残件2件（hashlib.blake2 UNDET、typing.NewType.__name__／__module__ UNDET）は従来裁定どおり保持。

## 6. テスト結果

- 新規回帰テスト `tests/muse-conv-r9-pyref-a.test.js`（8 件）：**UTC／JST 両方で 8/8 通過**。
- 関連サブセット（UTC）：第7試行 PYREF-A 18/18、PYREF-B 28/28、PYENGINE 9/9、XPARSE 14/14、旧 pyref ラウンド群（r1〜r7・fix-ref）計 105 件全通過、r8-integration-50 8/8。変更した旧文面を固定する既存テストは存在しない（grep で確認）。
- 全スイート（UTC、`node --test tests/*.test.js` をパイプ経由で集計）：**9,333 件／通過 9,332／失敗 0／スキップ 1**（スキップは既知の adv-b4-r-data2、RG-684）。土台 9,325 件＋本レーン新規 8 件と一致。なお `npm test` 自体は npm のログ書き込みが VM の EPERM で落ちるため、等価な node 直接実行で代替した（初回のファイルリダイレクト実行は出力が 0 バイト化し証跡として採用していない）。JST での全スイートは統合ゲートに委ねる（新規テストと関連サブセットは両 TZ 確認済み）。

## 7. 角度別台帳

| 角度ID | 実施方法と結果 |
|---|---|
| F-04 文面の正確性（版帰属・シグネチャ・定数・既定値） | 全 11,125 件の syntax／caution を実 CPython 3.12.3 実測＋公式ドキュメント（3.12／3.13／3.15）で照合。新規に V9-1（虚偽の不在開示3件）、K9-1／K9-2（引数名捏造2件）、V9-2／V9-3（開示不足2件）を検出・是正 |
| R7-V 版ゲート再走査（F-04 の版ゲート特化）＝重点課題 (a) | 対応×3.12.3不在 257 件を全件分類・裁定（§3a）。バンドル子 31 件は第7試行裁定の人工物と再確認。新規 V 家族は引数水準の V9-2／V9-3 のみ |
| F-12 実在走査 | センチネル解決で 11,125 件を実物と照合（解決 9,118／未解決 2,007）。未解決は概念項目・バンドル子・版差・プラットフォーム定数等の人工物と分類し、新規の項目水準捏造は検出ゼロ。逆方向（虚偽の不在主張）で V9-1 を検出 |
| 引数個数・引数名（F-04 の引数特化）＝重点課題 (b) | 教えるキーワード名を持つ対応 464 件を走査（照合 385／シグネチャ不可 59／解決不可 20 はスポット照合）。フラグ 29 件を全件裁定：捏造2件を修正、ドキュメント表記名26件は非欠陥と裁定し回帰テストで固定、版追加1件は開示是正（§3b） |
| 定数の正確性 | 高頻度定数をスポット再検証し誤記ゼロ（§3）。blake2／NewType の UNDET 保持裁定は維持 |
| クラス経路の属性実在（classattr） | 本試行の新規走査対象外：第7試行で 312 件を分類・裁定済み（plain-data は是正済み、記述子型293件はエンジンのモデル境界）。V9-1 の検証で TypeVarTuple／TypeVar／ParamSpec の属性実在をインスタンス水準で再実測し裁定と一致 |
| F-02 完全性 | 件数テストで実測：11,125 = 4,914／6,011／200、土台から不変（§4） |
| F-01 挙動（参照面の範囲内） | 修正項目の例文・関連挙動をアプリ実走で裏取り（TypeVarTuple 分散属性 False、batched strict の ValueError、a2b_hex の TypeError、canonical()、Random(42) の乱数列が実物と一致）。全関数の挙動全数は PYREF-B／PYENGINE の範囲 |
| A-01 一次情報照合 | 版帰属・引数名は公式ドキュメント（3.12 stdtypes／itertools／decimal／random、3.15 binascii／typing）と実物（実走・Lib/random.py ソース）の双方で照合 |
| C-11／C-12（公式カタログ完全性／宣言と振る舞い） | 対象外：CATALOG レーンの担当。本レーンは参照項目の実在・文面に限定し、F-12 と F-02 件数で部分的に担保 |
| A群の意味論角度（A-02〜A-18）、B群（パーサ）、C群（実行モデル）、D群（UI）、E群（保存・基盤）、F-03（用語集）、T-01、M-01、J-01、A-01（アクセシビリティ）、P-01、S-01、D-17、N-01、X-01 | 対象外：いずれも他レーン（PYENGINE／PYREF-B／XPARSE／BROWSER／DOCS 等）の担当範囲であり、本レーンの参照面（実在・版・定数・引数・文面）には属さない。境界で検出したエンジン寛容性は申し送り（§5）として記録した |

## 8. 成果物

- 製品修正（5 ファイル）：`js/types/python/reference-advanced-typing.js`（V9-1、3項目）、`js/types/python/reference-advanced-decimal.js`（K9-1）、`js/types/python/reference-advanced-random.js`（K9-2）、`js/types/python/reference-advanced-itertools.js`（V9-2）、`js/types/python/reference-advanced-binascii.js`（V9-3）。
- 新規テスト：`tests/muse-conv-r9-pyref-a.test.js`（8 件）。
- 本報告書：`docs/audit/CONV-R9-PYREF-A.md`。
- 作業素材：`scratch-r9/`（前任分＋フィニッシャーの harvest-print.mjs／kwarg_sweep.py／probe 群。コミット対象外）。
- コミット：成功（7ae08af、本報告書のプレースホルダ確定のための amend を含む最終形は git log で確認可能）。コミット後、全7ファイルの blob を `git show HEAD:<path>` の sha256 と実ファイルで突合しバイト一致を確認済み（EPERM 期の教訓に基づく検証）。
- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）には一切触れていない。GitHub 書き込みなし。precache 再生成なし（製品修正は全てリファレンス文面で precache 対象の実行コードではないが、統合側の通常手順どおり統合時に再生成・検査される想定）。
