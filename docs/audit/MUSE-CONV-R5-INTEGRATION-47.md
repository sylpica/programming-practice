# 統合報告書：修正バッチ47（収束判定ラウンド第4試行の統合）

土台：7c347bd（修正バッチ46）。対象：収束判定ラウンド第4試行の16レーン
（各レーンは土台のコピーで作業し、報告書 docs/audit/CONV-R5-<LANE>.md と
1コミットを作成）。16レーンのうち13レーンが新規の実質欠陥を報告し各レーンで
是正した。DOCS／XPLAT は新規ゼロ、BROWSER はブラウザ基盤崩壊で部分完了
（実施範囲は新規ゼロ、未実施角度あり。§6）。統合側では裁定 (A)〜(H) を実施した。

## 1. cherry-pick 結果

DOCS 56407e3 → 9741453、CATALOG 4bf8f1e → 9829838、STORAGE be95572 →
75e16f5、XPLAT 3b59cdc → 23a311b、XDATA 6ec0a2b → 60c1a74、XPATH
da90f76 → ce1303e、XSEM 9097d8f → 8544996、XFUNC 6a32ba9 → ca9a783、
SMALL 74fa4a5 → d1388c8、CFAM 3cd2713 → c6bf790、PY-REF 40235cd →
1361dbc、PY-ENGINE 5ad30db → fc033d2、VBA-IJ 1a739d5 → 88ff67b、
R-JS 7dd1315 → a93ebfc、XPARSE 1d16eb7 → 025bb5f、BROWSER 557088a →
274bb15（適用順）。DOCS／CATALOG／XPLAT／BROWSER は報告書のみのレーン。

競合は2箇所のみで、いずれも R-JS レーンに集中した。予期されていた
js/types/python/engine.js（PY-REF／PY-ENGINE／XPARSE）、js/core/script.js
（R-JS／XPARSE）、js/types/python/impl-advanced-types.js（PY-REF／
PY-ENGINE）の重なりは全てテキスト自動マージで両レーンの意図が残った。

### 競合1：js/types/r/index.js の truth()（XSEM × R-JS）

XSEM は truth() を実 R の asLogical 意味論へ全面的に書き換え（バッチ2の
R-01 裁定の一部を実測で覆した）、R-JS は同じ truth() へ複素数の条件強制を
追加していた（同根の独立発見）。統合側が実 R 4.3.3 で係争点を全件再実測した：

- `if (NaN)` → エラー「argument is not interpretable as logical」
  （**XSEM が正しい**。R-JS 側の暗黙の前提＝警告つき TRUE は誤り）
- `if (NA)` → エラー「missing value where TRUE/FALSE needed」
- `if (NA_real_)` → エラー「argument is not interpretable as logical」
- `if (1+0i)` → TRUE、`if (0+0i)` → FALSE（**R-JS の複素数意味論が正しい**）
- 虚部・実部に NaN を含む複素数 → エラー「argument is not interpretable as
  logical」（R-JS 側の複素数 NaN 用文言も実物と異なっていた）

解決：XSEM の数値・文字列・NA の意味論を正とし、R-JS の複素数分岐を
取り込んだうえで複素数 NaN のエラー文言を実測値へ是正した truth() に統合した。
コメントには両レーンと統合側の再実測を明記した。どちらか一方を丸ごと捨てた
箇所はない。

### 競合2：tests/muse-fix-batch2-fc-rjs.test.js と R-JS の NaN ピン

バッチ2ピンは両レーンの変更が重なったため、両レーンの固定内容を併合した。
あわせて R-JS レーン自身の回帰テスト tests/conv-r5-rjs.test.js にあった
`if (NaN)` のピン（実 R ではエラーになる条件を TRUE と固定していた誤り）を、
統合側の実測証拠（上記）に基づきエラー側へ是正し、証拠コメントを付した。
検証：xsem／rjs／batch2 の3テストファイル計115件が全合格し、xparse／
pyengine／pyref のテストファイルも fail 0 を統合ツリーで確認した。

## 2. 統合裁定 (A)〜(H)

### (A) CATALOG C-11 の項目別裁定（115件、全件を実 CPython 3.12.3 で再検証）

CATALOG の逆照合が「アプリが解決するのに実 CPython の列挙に無い」115件を
検出した。統合側がクラスレベル getattr 連鎖＋インスタンスレベル確認で
115件全件を実 CPython 3.12.3 に対して再検証し、**96件を是正・19件を維持**
と裁定した（96＋19＝115）。

維持19件の内訳：string.Template.braceidpattern（クラスレベルで実在）、
csv の excel／excel_tab／unix_dialect の escapechar（クラスレベルで実在）、
configparser.SectionProxy の getint／getfloat／getboolean（インスタンス
委譲で実在）、shlex.shlex.posix（インスタンス属性）、
functools._lru_cache_wrapper.cache_parameters（インスタンス属性）、
ast の TemplateStr／Interpolation の _fields／_attributes 計4件（クラスは
項目付きで対応。ただし 3.14 系 API のため開示 caution つき）、pathlib の
copy 家族4件（Path.copy／copy_into／move／move_into。項目は既に未対応で
不在理由を明記済みであり、実装側の未対応名指し停止と整合）、queue の
LifoQueue.shutdown／PriorityQueue.shutdown 計2件（項目 queue.Queue.shutdown
が対応で 3.13 の開示 caution を明記済み。家族モデリングとして記録）。

是正96件の内訳（全て実装登録の除去または項目の未対応反転で、実在しない名前を
解決しなくなった）：
- weakref 38件：impl-advanced-weakref.js を書き換え、型ごとのプロファイル
  （'ref'＝__callback__ のみ／'finalize'＝detach・peek と alive・atexit／
  'bare'）で実在表面だけを公開するようにした。
- pathlib 9綴り：PurePath.full_match、Path.from_uri、PurePath.parser の
  実装登録を除去。うち full_match と from_uri の項目は不在理由を明記して
  未対応へ反転した（parser の項目は既に未対応）。from_uri の説明文の
  「3.14 追加」は実測により「3.13 追加」へ訂正した。
- contextlib 12件：aclose の登録を除去し、ContextDecorator を専用定義へ
  分離（__enter__／__exit__／aclose を持たない）、ExitStack から非同期系
  4件と aclose を除去した。
- symtable 5件：モジュール公開からの data（typeEnum.instances の別名
  漏れ）を除去した。SymbolTableType 自体は項目が存在し対応であるため
  クラス辞書には残した（除去すると G8 の F-04 テストが示すとおり項目と
  実装が不整合になる。再検証で確認済み）。
- unittest 5件：mock._DefaultSentinel と unittest の内部クラス3件を
  モジュール公開から外して独立登録へ移し、TestResult.getDescription を除去。
- csv 3件：プリセット方言のクラス属性 strict を除去（reader／writer の
  方言値が strict を実在として公開する点は実測で確認し維持）。
- queue：SimpleQueue から full／maxsize／unfinished_tasks／is_shutdown と
  引数つき構築を除去し、実物のエラーメッセージで名指し停止する引数0構築へ
  置換した（115件の範囲外だが共有定義の同根スイープ）。
- statistics 2件・functools.CacheInfo・time.clock_info・
  datetime.IsoCalendarDate：戻り値型クラスをモジュール公開から外し独立登録へ
  移した（ネイティブな型付けは従来どおり機能する）。
- functools singledispatch 2件：ラッパーの修飾名を実物の
  functools._singledispatch_wrapper へ是正した。
- array 2件：fromstring／tostring（Python 3.9 で削除済み）を除去。
- gettext 3件：bind_textdomain_codeset（3.12 で削除済み）と
  NullTranslations の output_charset／set_output_charset を除去。
- typing 2件：evaluate_bound／evaluate_constraints は TypeVar のみに実在
  するため、TypeVarTuple から除去した（has_default／evaluate_default は
  項目が存在し 3.13 開示つきのため維持）。
- io 2件：_fill／_check をモジュールスコープの内部関数へ移し、メソッド表
  から除去した。
- logging 1件：BufferingFormatter.flush（3.12.3 で不在を実測）を除去。
- secrets 1件：SystemRandom.randbelow（モジュール関数とは別物。不在）を除去。
- minidom 4件：getAttribute／setAttribute／hasAttribute を要素専用、
  getElementsByTagName を要素＋文書専用に種別ゲート化し、誤った種別では
  実物の型名で AttributeError を出すようにした。
- tempfile 1件：SpooledTemporaryFile.peek を、ロールオーバー前は
  AttributeError、後は実ファイルへ委譲するよう是正した。

検証：プローブで是正対象84件がクラス参照レベルで AttributeError になること、
維持19件が引き続き解決すること、インスタンスレベルのゲート（minidom の
文書／要素、SpooledTemporaryFile の前後、SimpleQueue、csv 方言値の strict、
io の peek／read、singledispatch の登録・ディスパッチ、ExitStack の
hasattr）を個別に確認した。残る12件の見かけ上の不一致は裁定済みである：
minidom 4件と tempfile 1件はインスタンスゲート側で確認済み、contextlib の
closing 家族の aclose 5件と singledispatch 2件は「関数値への任意の属性
アクセスがエンジン全体で未確定値を返す」というモデル観察に帰着する
（対照プローブ：実在しない属性名でも math.sqrt 等あらゆる関数値で同様に
解決する。名前固有の捏造ではないため台帳 RG-769 にモデル観察として記録）。

あわせて「解決され実在するが項目が無い1,269名」は本バッチでは項目を作らず、
母集団として台帳 RG-754／RG-769 に記録した。

### (B) reference-r2.json の同期

vba の If 行（index 23）の fields.caution を「複数行形式のみ対応します。
条件がNullの場合はエラー94で停止します（Else側へは進みません）。」へ更新し、
sha256 を c21647b55bba3dc1afa002c0bc89a74ec090610995ec99dbc1a233170b0189d6
とした。統合側が pyDumps 方式（json.dumps(fields, sort_keys=True,
ensure_ascii=False, separators=(', ', ': ')) の sha256）で独自に再計算し、
レーンの値と**完全一致**を確認した。同じテストが要求する同根の同期2件も
実施した：csharp の int.TryParse 行（index 869。CFAM が fields を同期済み
だったがハッシュ未同期。アプリ側の文面は js/core/c-family.js:4882 で同一を
確認）の sha256 を 597b26c110e961da9ecfbe5060a3c4eb35f8619880d77ffd80afa4c29cef1a4e
へ、r の c 行（index 370。R-JS の型階層 caution 是正）の fields.caution と
sha256 e353d577d42bbce9805f9fda7b475cff6faa75526856436a885eeedaf639f719 へ
更新した。round3／muse-fix-batch10-records／muse-fix-batch2-fc-vba の
各テストが全合格した。

### (C) EXTENDING.md への注記

「共通の結果」の未確定値の箇条書きの直後に、用語集コア語「未確定（値）」の
定義義務（G-N6、テスト muse-fix-gloss で強制）が従来未記載だった旨の
箇条書きを追加した（XPLAT の観察に基づく。ドキュメントのみの変更）。

### (D) RG-653 家族の台帳注記

RG-653 の登録項目へ付記を追加した：C++ 53種・AHK 2種のチップ名は同機構に
属するが RG-653 の列挙範囲外である。注記のみで修正はしない（誤リンクの
危険があるため不用意に直さないという既存裁定どおり）。

### (E) 台帳の裁定変更・文言更新

(i) RG-161 の登録項目へ裁定変更の注記を追記した（truth() の書き換えにより
R-01 裁定の一部が変更になった旨）。(ii) RG-645 の登録項目へ追記した：
Power Fx の `Blank() = 0`／`Blank() = ""` は XSEM が公式インタプリタ
Microsoft.PowerFx.Interpreter 1.8.1 で実測し現行挙動が正しいと確定したため、
文言を「未確認で閉鎖」から「実測で裏付け済み」へ更新した（isFloat の
NaN／Infinity の点は未確定のまま）。(iii) Power Fx の `"5" + 3`（実物は 8、
アプリは停止）、Decimal 精度、`1 = "1"`（実物はコンパイルエラー、アプリは
値を返す）はモデル範囲の判断として現状維持（実装しない）と RG-769 に記録した。

### (F) PY-ENGINE の申し送り裁定

io.StringIO／BytesIO の項目 caution は with 挙動を過大に主張していなかったが、
両項目の caution へ開示文を追加した（with 形式では as 束縛が未確定になり、
close も注意文も出ない＝モデル制約である旨）。logging.root にはカタログ
項目が存在しないため過大主張はなく、項目を作らずに「実在する公開属性だが
未収載」として RG-769 に記録した。挙動の実装変更はしていない。

### (G) R-JS 残件の台帳記録

RG-769 に記録した：meanabsdev は CRAN 索引・rdrr・公式マニュアルの探索で
実在未確認のため未確認候補とし、捏造も削除もしない（概念としては aad／
MeanAD が存在）。引数末尾ドット名（na. 等）をアプリの R 字句解析が受理
できない観察。fz0155（NA と NaN の区別）は宣言済みの整数なし double
モデルの帰結として記録した。

### (H) F-02 の再導出

§4 に記載する。

## 3. レーン由来のピン追随

- muse-adv-b7-g13（Python 高度 G13）：裁定 (A) の pathlib 2件の未対応反転に
  伴い、ステータス分布ピンを対応 224→222／未対応 30→32、F-04 件数を
  224→222 へ追随し、期待値表から full_match／from_uri を除去、両名の
  ケースを AttributeError を期待する ERROR_CASES へ移した。いずれも
  実 CPython 3.12.3 の不在実測に基づく。
- muse-conv-r5-pyref.test.js：Python 件数ピンを 11,125 件＝対応 4,930／
  未対応 5,995／未検証 200 へ追随した（PY-REF の io 3件追加と裁定 (A) の
  反転2件の合算。§4 の再導出と一致）。
- muse-fix-batch9-docs.test.js（PRG-5）：最後の「現在の状態」bullet の
  バッチピンを修正バッチ46→47 へ追随した（数値列は基礎側の実測と一致）。
- muse-exp3-integration40.test.js／muse-exp3-y4.test.js の F-02 件数ピン：
  PY-REF の io 追加分まで追随済みだった値（対応 4,932／未対応 5,993）へ
  裁定 (A) の反転分（対応 −2／未対応 +2）を統合側の再導出実測で追随し、
  対応 4,930／未対応 5,995 とした。
- muse-exp-e8-cfn.test.js（E8）：XFUNC D-5 の型分離で AWS::MediaLive::Channel
  の列挙ブロック2件が辞書順の位置から外れ、総列挙数が 44,054→44,055 に
  なった。統合側で両ブロックを辞書順の位置（CmafIngestOutputSettings は
  CmafIngestWatermarkingSettings の直前、FrameCaptureOutputSettings は
  FrameCaptureSettings の直前）へ並べ替え、総数ピンを公式仕様照合の
  証拠（実在する2型は各1件ずつ数えるのが正）で 44,055 へ追随した。

## 4. F-02 前後

統合ツリーで全17種別を機械再導出した（loadAdvanced→mergeCatalog→
countByStatus。全種別でマージ異常0）。

- バッチ46：総数 30,174 ＝ 対応 11,893／未対応 18,049／未検証 232。
  Python 11,122 ＝ 4,929／5,993／200。
- バッチ47：総数 **30,177 ＝ 対応 11,894／未対応 18,051／未検証 232**。
  Python **11,125 ＝ 4,930／5,995／200**。
- 変動の内訳（全て説明可能）：総数 +3 は PY-REF の io.SEEK_SET／
  SEEK_CUR／SEEK_END の項目追加（全て対応）。対応の純増 +1 は
  +3（io 追加）−2（裁定 (A) の pathlib full_match／from_uri の未対応
  反転）。未対応 +2 は同反転分。未検証は不変。他の16種別は不変
  （vba 539＝482/57/0、imagej 566＝516/48/2、cloudformation 2024＝
  2016/8/0、powerautomate 15＝15/0/0、autohotkey 431＝124/307/0、
  uivision 133＝89/44/0、powerapps 221＝165/52/4、r 7622＝604/7018/0、
  c 638＝487/151/0、cpp 4948＝1231/3717/0、csharp 493＝468/25/0、
  javascript 528＝371/157/0、cmd 331＝62/269/0、powershell 369＝
  161/182/26、pseudo 57＝57/0/0、powerautomatecloud 137＝116/21/0）。

台帳は RG-753〜RG-769 を新設し、累計 **28,141件／769グループ**
（27,911＋230＝28,141、752＋17＝769。算術は閉じている）。

## 5. ゲート結果

- `npm test`（UTC）：8,709件・pass 8,708・**fail 0**・skip 1（RG-684 の既知 skip）。
- `npm test`（TZ=Asia/Tokyo）：8,709件・pass 8,708・**fail 0**・skip 1。
- native-audit：**all_passed: true**（checks 356、C# 59/59・Python 217）。
  CFAM レーン内で環境要因により完走しなかった分も本ゲートで確認した。
- precache：`node scripts/precache.mjs` で再生成し `--check` 合格。

初回実行では fail 6件が出たが、全て統合側の追随漏れとして切り分けて是正した：
PRG-5／PRG-H／REG-H はバッチ47 の「現在の状態」bullet の追加で解消し、
muse-exp3-integration40／muse-exp3-y4 の F-02 件数ピンと muse-exp-e8-cfn の
列挙順・総数ピンは §3 のとおり実測・公式仕様の証拠で追随した。いずれも
アサーションの弱体化はない。

## 6. 残余・未確認（隠さず列挙）

- BROWSER レーンは今回も部分完了である。実施範囲（F11 実ブラウザ 11/11、
  設定24状態、D-02 の80セル格子、テンプレート269件走査、オフライン
  precache 140/140、apple-touch-icon の実物 180×180 PNG、RG-83／RG-37 の
  解消確認）では新規ゼロだが、約330状態のマトリクス本体、F10 の再測定、
  モード不変性の決着対照は未実施のまま残る（ブラウザ基盤が起動時 SIGTRAP で
  崩壊し、ベンチマークゲートにも到達しなかった）。
- F10a（高度リファレンスが全項目を一括描画し Python で DOM 約106,668
  ノードになる件）はユーザー判断／設計事項として手付かずのまま。
- XSEM の未確認候補：ImageJ の &&／|| の短絡評価、WDL の評価厳密性。
- R の meanabsdev は実在未確認の候補（§2 (G)）。
- 「解決され実在するが項目が無い1,269名」は項目を作らず母集団として
  台帳に記録した（§2 (A)）。
- 関数値への任意の属性アクセスが未確定値を返すモデル観察（§2 (A)）。
- minidom のクラス参照形（単一クラスモデル）では種別ゲートが効かない
  限界を記録した（到達可能な検証は文書／要素のインスタンス経路で実施済み）。
