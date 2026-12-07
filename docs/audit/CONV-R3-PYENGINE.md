# 収束判定ラウンド第2試行 PY-ENGINE レーン報告書

- 担当：Python の実行意味論（F2 リセット基盤の保持確認と網羅性掃引、del 墓標の兄弟面、引き継ぎ裁定2件、分岐パス上限とウォッチドッグの再確認）
- 土台：b0511d9（修正バッチ44）。作業コピー `work/conv-r3-pyengine` で実施し、自ツリー内のみ変更した（共有ファイル・precache には触れていない）。
- 照合先：実 CPython 3.12.3（この VM の /usr/bin/python3）。全プローブはアプリ出力を見る前に実 Python で期待値を確定し、差分照合した。
- **判定：本レーンでは新規の実質的欠陥を3件発見し、全件を自ツリーで是正した。したがって本レーン単独では「新規欠陥ゼロ」とは報告しない**（収束の最終判定は統合側で全レーン合流後に行うもの）。

## 1. F2 リセット基盤：保持確認（再実測）

第1試行で漏洩していた表面は、新ビルドでも分岐パス間で漏れないことをピンの目視ではなく新規プローブで再実測した。全件、実 CPython 3.12.3 と一致した。

| 表面 | プローブ形状（新規） | 結果 |
|---|---|---|
| calendar／csv／decimal／mimetypes／logging／gettext／モジュール属性代入／共有コンテナ定数／random | 第1試行の回帰テスト27件を新ビルドで再実行 | 全件合格（保持） |
| codecs.register（検索関数） | 分岐内で登録→他パスで lookup | 登録パス 'utf-8'／他パス LookupError（実物一致） |
| keyword.kwlist（共有コンテナ定数） | 分岐内で append | True 36／False 35（実物一致） |
| html.entities.html5 | 分岐内でキー追加 | True／False（実物一致） |
| gc.garbage | 分岐内で append | 1／0（実物一致） |
| abc.get_cache_token＋register | 分岐内で ABC.register(Decimal) | トークン差 1／0、isinstance True／False（実物一致。parents 原状復元も保持） |
| difflib HtmlDiff 接頭辞カウンタ | 分岐内で make_file→外で2台目 | (False,True)／(True,False)（実物一致） |
| contextvars／dataclasses／functools／reprlib／sched／unittest 等の登録済み固有状態 | 登録済みリセット20モジュールの棚卸しと突き合わせ（下記2） | 登録漏れは bdb のみ（欠陥1） |

## 2. リセット登録の網羅性掃引と新規欠陥1（bdb）

状態を持つ stdlib 実装を全数棚卸しし、`stdlib-registry` のスナップショット復元（属性上書き表・del 墓標・プレーンなコンテナ定数・parents）と `registerRunStateReset` 登録（20モジュール）と突き合わせた。未登録の状態持ちは次の1件だけだった。

### 欠陥1（実質的・F2 と同根）：bdb のブレークポイント登録表がリセット対象外

- `impl-advanced-debugtools.js` の `bpState = { list: [], byNumber: [] }` はモジュールスコープの登録表で、`bdb.Breakpoint(...)` 構築・`Bdb.set_break` のたびに蓄積される。登録済みリセットは番号カウンタ `bpNextNumber = 1` のみで、登録表は消去されていなかった。
- 実測（是正前）：分岐内で構築したブレークポイントが他パスにも見え（bpbynumber が 1／1、さらに蓄積で増加）、別インスタンスの `get_all_breaks()` にも残り、次の simulate 呼び出しでも残存した（跨ぎ読みで 5 件まで蓄積）。番号だけ戻るため番号と byNumber の対応もずれる。
- 是正：リセット登録を拡張し `bpState.list`／`bpState.byNumber` も空へ戻す（`impl-advanced-debugtools.js`）。
- 是正後の実測：bpbynumber 1／0、get_all_breaks 1／0、跨ぎ 0、番号は実行ごとに 1 から再開。回帰テスト4件を固定した。
- なお `Breakpoint.bplist` が常に空辞書なのは B7 で「実辞書の再現ができないため未検証」と裁定済みの表面であり、本件とは別（変更していない）。`Bdb.set_break` が存在しないファイルにも登録する点も B7 の模型の範囲として触れていない。

棚卸しで安全と確認した主な表面：linecache／filecmp／fileinput／tempfile（ctx.run の実行単位状態）、warnings／sys／os／gc の照会系／zoneinfo（スタブまたは未確定値で状態を持たない）、logging.config・handlers（保持対象の loggerRegistry 経由でリセット済み）、functools の lru_cache／singledispatch（呼出ごとの値の内部状態）、json／queue／copy／doctest／secrets（モジュール状態なし）、enum の enumSeq（内部 qualname 専用で利用者から観測できない。リセット登録済み）。

### 単体（シングルトン）値への属性代入という攻撃面の確認

モジュール data に載るネイティブ単体（email.policy の各ポリシー、typing.AnyStr、datetime.timezone.utc、csv の方言オブジェクト、reprlib.aRepr）について、分岐内代入→他パス読みの漏洩プローブを実施した。いずれも**漏洩なし**。これらのクラス定義は getter のみの attrs で、エンジンの属性代入は実データへ届かない（代入は無言で効かない）ため、そもそも書けない。ただしこれは裏を返すと単一実行の忠実性の観察になる（§6 観察1）。

## 3. del 墓標の兄弟面

実 CPython 3.12.3 と照合し、全件一致した（保持）。

- クラス属性の del（分岐内）：`del bdb.Breakpoint.bpbynumber` → そのパスだけ AttributeError、他パスは読める。
- モジュール属性の del（分岐内）：そのパスだけ AttributeError、他パスは '0123456789'。
- del 後の再 import：`del string.digits` の後に `import string` しても戻らない（実物どおり、モジュールはキャッシュされる）。
- ユーザー定義クラスの属性 del（分岐内）：del 自体はパス内に閉じる（他パスは値が残る）。ただし削除したパスでの読みは AttributeError でなく未確定値になる（§6 観察3）。

## 4. 引き継ぎ裁定(i)：decimal.localcontext の with 内 prec

**裁定：模型限界（エンジンの with 文がネイティブ値の __enter__／__exit__ を呼ばない制約）。ただし「無言で誤った結果を出す」点は欠陥として是正した。**

根拠：
- decimal 実装自体は正しい。手動形式 `cm.__enter__()` → `c.prec = 3` → 除算は 0.333、__exit__ 後に 28 桁へ復帰、と実物どおり動作することを対照プローブで確認した（ContextManager の __enter__／__exit__＋CM_SAVED の実装は到達すれば正しい）。
- エンジンの with 文はユーザー定義クラスのインスタンスと memoryview だけ __enter__／__exit__ を発火し、それ以外の値では as 変数に未確定値を束縛して本体を実行する（engine.js の with 節）。この制約は contextlib の WITH_REASON 文面や unittest のコンテキストマネージャ形式の未対応文面が前提にしてきた、コードベース全体で裁定済みの模型である。収束判定ラウンドでこの契約自体を覆す（全ネイティブ CM の発火）のは、chdir の VFS 切り替えやファイルオブジェクト等、制約を前提に設計・監査された他表面へ波及するため、本レーンの局所是正の範囲を超える。
- 一方で、localcontext の with 形は従来**無言**で外側のコンテキスト（prec 28）のまま計算し、実物（0.333）と違う数値を何の断りもなく表示していた。他の with 依存表面が未対応の停止や WITH_REASON の注意で正直にしているのと不整合であり、この「無言」だけは局所的に是正した：with 文で `__enter__` を持つネイティブ値を使う場合に、「出入りは再現されず、本体は外側の状態のまま実行される」旨の注意（非停止の診断）を出す（engine.js）。結果の値は変えていない。
- 第1試行のピン（with 内除算が 28 桁のまま）は、模型限界としての現行値として維持される。注意が出ることは新規回帰テストで固定した。ユーザー定義 CM では注意が出ず __enter__ が実際に呼ばれることもあわせて固定した。

## 5. 引き継ぎ裁定(ii)：hasattr が標準ライブラリクラス値の classAttrs を見ない

**裁定：実質的欠陥。是正した。**

根拠と範囲：
- 原因は2層だった。(a) 組み込み関数 getattr／hasattr が使う `pyGetAttr`（engine.js）に、標準ライブラリのクラス値（`__ncls`）・インスタンス（`__native`）・モジュール値の分岐が無く、ドット参照（stdlibClassAttr／stdlibNativeAttr／stdlibModuleMember）で解決できる属性が「無い」になっていた。(b) 組み込み関数側はモジュール値を未確定値として素通りさせており、pyGetAttr に到達すらしていなかった。さらに pyGetAttr のモジュール判定は `.mod` を持つ値全般に当てる形だとネイティブ値まで誤認するため、「未確定値かつ .mod 付き」をモジュールの条件として特定した（ネイティブ値・クラス値も `.mod` を持つ）。
- 影響は hasattr に留まらなかった。getattr（既定値付き含む）、setattr、delattr の各組み込み関数が、ドット参照・ドット代入・del 文でできる操作と食い違っていた（例：`getattr(uuid.SafeUUID, 'safe', 'FB')` が 'FB' を返す、`setattr(decimal.Context の値, 'prec', 4)` が AttributeError、`delattr(string, 'digits')` が消えない）。同根の兄弟面として4組み込み関数すべてを是正した。
- 是正内容（engine.js）：pyGetAttr にモジュール／クラス値／インスタンスの分岐を追加し、ドット参照と同じ解決順（上書き表→墓標→classAttrs→基本属性→メソッド／attrs→属性バッグ→メソッド→classAttrs→動的フォールバック）を例外なしで再現。pySetAttr／pyDelAttr にもドット代入・del 文と同じ保存先（def.setattr／属性バッグ／上書き表／墓標）の分岐を追加し、呼び出し側から env を渡す。getattr／hasattr／setattr／delattr の各ケースはモジュール値を未確定値の素通りから除外した。
- 是正の過程で見つけた整合条件：取得中に AttributeError が出る属性（`zipfile.ZipInfo._for_archive` の getter が条件付きで AttributeError を出す形）は、CPython の getattr／hasattr と同じく「無い」として扱う必要がある。pyGetAttr の getter 呼び出しで AttributeError だけを捕捉して未発見に変換した（それ以外のエラーは伝播）。直接のドット参照では従来どおり AttributeError が出る。
- 実測（是正後）：hasattr(uuid.SafeUUID, 'safe')=True、Decimal インスタンスの as_tuple／is_finite=True、datetime.date の min・date インスタンスの year=True、モジュールの digits=True＋getattr が実値を返す、bdb.Bdb.set_break／Breakpoint.bpbynumber=True、ZipInfo._for_archive は hasattr=False・getattr 既定値・ドット参照は AttributeError（全て実物一致）。回帰テスト9件を固定した。
- 副作用の確認：既存の G11 スイート（ZipInfo の例を含む）が当初この AttributeError 変換なしで1件失敗し、変換を入れて回復した経緯も含め、対象スイート全件で再確認済み（§8）。

## 6. 棚卸しの過程で見つけた新規欠陥3：sched の連番がモジュール共有

- CPython 3.12.3 の sched は連番（sequence）がスケジューラごとのカウンタ（`_sequence_generator = count()`）で、2台の scheduler の最初のイベントはどちらも sequence 0 になる（実走で確認）。アプリは モジュール変数 SEQ を全インスタンスで共有していたため、2台目の最初のイベントが 1 になっていた（実測 0／1 → 実物 0／0）。パス間の漏洩ではない（リセットは効いていた）が、単一実行で観測できる意味論の食い違いとして実質的欠陥と判定した。
- 是正：連番をインスタンスの data 側のカウンタへ移し、モジュール変数 SEQ とそのリセット登録を除去した（`impl-advanced-sched.js`）。回帰テスト1件を固定した。

## 7. 分岐パス上限・ウォッチドッグの再確認（担当4）

- パス上限2,000＋打ち切り告知：第1試行の回帰テスト（未知分岐の連続で `truncated: true` と理由が返る）を新ビルドで再実行し合格。エンジン側の定数（MAX_PATHS=2000、MAX_PATH_RUNS=8000、MAX_PATH_MS=1200）も現行のまま。
- ウォッチドッグ分離：`js/app.js` に FIX-PYTHON-FLOW の2段階定義（ACTIVATION_WATCHDOG_MS=30000／RUN_WATCHDOG_MS=2500）が現行のまま存在することを確認。無限ループが理由付きで打ち切られることは第1試行のテストの再実行で確認した（この VM は共有 CPU でスロットリングがあるため、実時間の絶対値ではなく「打ち切り＋理由」という構造で判定した）。
- 分岐パス状態意味論の仕様照合：接頭辞（分岐前の変更は全パスに効く）と分岐内変更（通ったパスにだけ効く）の対照は、第1試行テストの再実行と本ラウンドの新規プローブ（abc.register の isinstance 反映を含む）で保持を確認した。

## 8. 実行したテスト（実測）

自ツリーで対象を絞って実行し、全件合格した（合計 2,042 件・失敗 0）。

- 新規：`tests/muse-conv-r3-pyengine.test.js` 25件（本報告書の是正・保持・裁定を固定）。
- 再実行：`muse-conv-r2-pyengine` 27件、`muse-conv-r2-pyref`＋`muse-adv-b6-pybuiltins` 36件、`muse-x8-python-vfs`＋`fix-python-flow`＋`muse-conv-r1-python` 26件、`muse-adv-b7-g12`＋`g4`＋`foundation` 59件、`muse-adv-b7-g11`＋`muse-adv-b6-pyspecial`＋`muse-adv-b6-pytypes` 77件（是正過程で g11 が一時1件失敗→AttributeError 変換で回復し、g11 単独の再実行でも 12／12 合格。土台ツリー b0511d9 でも g11 が合格することを対照済み）、`muse-adv-b7-g1,g2,g3,g5,g6,g7` 940件、`g8,g9,g10,g13,math,u` 370件、`muse-e1-python-unverified`＋`e3-python-nonu`＋`e10-python-u`＋`muse-fix-python`＋`muse-fix-ref-python` 88件、fix-batch 系 python 10ファイル 394件。
- フルゲート（npm test 全体・native-audit・両 TZ）は統合側の責務として実施していない。

## 9. 実行角度と対象外

実行した角度：A-01（一次情報照合：全プローブを実 CPython 3.12.3 と差分照合）、A-02（ブラインド再導出：期待値はアプリ出力を見る前に実 Python の実走で確定）、A-15（入力の意味論：input() 由来の分岐パスで全プローブを実施）、C-01（パス列挙の完全性・上限告知の再確認）、C-03（パスごとの最終状態の正直さ：状態分離プローブ群）、C-04（無言の打ち切り総点検：truncated 告知の再確認＋localcontext の無言解消）、C-05（ループ上限の告知：再実行で確認）、C-07（合成プログラム検証：register＋isinstance、setattr＋読み＋delattr＋hasattr 等の組み合わせプローブで実施）、C-14（実行の独立性・再実行の状態漏れ：本レーンの中核として全数掃引）、E-07（テスト実測：上記 2,042 件）、F-01（関数挙動の検証：担当表面の getattr／hasattr／setattr／delattr、bdb、sched、abc、codecs、decimal について典型値と境界で実施）。

対象外と理由：A-03 の文法ランダムファジング（本レーンは状態分離に絞った差分プローブで代替。ファズ自体は他レーン・既往ラウンドの担当）、A-04〜A-14 の他言語・他表面（他レーン担当。本レーンは Python 実行意味論のみ）、B群（パーサ：本ラウンドでパーサに変更なし）、D群（UI・表示：BROWSER-UI レーン担当。本レーンはエンジン側の truncated フラグと app.js のウォッチドッグ定数の存在までを確認）、E-01〜E-06・E-08〜E-11（保存・公開は STORAGE-DATA／統合の担当、E-08 は配信後検証）、F-02／F-03／F-04（PY-REF／CATALOG-SWEEP レーン担当。裁定(ii) は F-04 由来の申し送りとして本レーンが引き受けた）、T-01／M-01／J-01／N-01／X-01／D-17／S-01／P-01／アクセシビリティ（他レーン担当。M-01 については本レーンが追加した注意文の原因表示が正しいことをプローブで確認した範囲のみ実施）。

## 10. 観察（欠陥と判定せず、記録のみ）

1. **getter のみのネイティブ単体への属性代入が無言で効かない**：reprlib.aRepr.maxlevel（実物では効く）、email.policy 単体の属性（実物では AttributeError）、typing.AnyStr への任意属性（実物では効く）、datetime.timezone.utc への属性（実物では AttributeError）、csv 方言の属性（実物では AttributeError）。いずれも漏洩はなく、食い違いの向きは「書けない・効かない」側。クラス定義ごとの attrs/setattr の模型の差であり、エンジン全体の setattr 意味論に触れるため本レーンでは是正せず、PY-REF／統合の判断に委ねる。
2. **copyreg.dispatch_table が属性として公開されていない**：実物では公開辞書（初期2件）だが、アプリでは AttributeError になる。登録自体（copyreg.pickle）の状態は dispatchTable（リセット登録済み）で保持されるため漏洩はない。公開可否はカタログの忠実性の問題として PY-REF 側の判断に委ねる。
3. **ユーザー定義クラスの未定義属性の読みが未確定値になる**：インスタンス経由は AttributeError になる一方、クラス経由は「実行時に決まる値」になる（del した属性も同様）。分岐マージで属性の有無が確定しない模型と一体であり、本レーンでは触れない。
4. **C 組み込み型のクラス属性 del のエラー種別**：実物は `del decimal.Context.prec` で TypeError（immutable type）だが、アプリは del 文・delattr とも AttributeError（属性が無い扱い）。B7 以来の del 機構の近似として記録する（本ラウンドの delattr 是正は del 文との一貫性を揃えたもので、この種別差は従来どおり）。
5. **クラス定義の構文上の制約**：標準ライブラリクラスを基底にする継承と、metaclass キーワード引数は未対応の停止（名前付き）。enum のクラス構文が使えないため、enumSeq の利用者観測面は機能 API のクラス別採番に限られ、これは定義局所で漏洩面がないことをコードで確認した。

## 11. 未確認事項

- フルゲート（全 8,279 件規模・両 TZ・native-audit）は未実施（統合側の責務）。本レーンの変更（engine.js の属性解決・with 節、debugtools、sched）が他種別へ影響する経路は無いが、Python の全スイート以外の回帰は統合で確認されたい。
- タイミング絶対値（無限ループの打ち切り実時間など）は共有 VM のスロットリングのため未実測。構造（打ち切り＋理由）でのみ判定した。
- 実機・実ブラウザでの表示（注意文の見え方を含む）は BROWSER-UI レーンの担当範囲として未確認。

## 12. 変更ファイル

- `js/types/python/impl-advanced-debugtools.js`：欠陥1（bpState のリセット）。
- `js/types/python/impl-advanced-sched.js`：欠陥3（連番をインスタンスごとへ）。
- `js/types/python/engine.js`：裁定(ii)（pyGetAttr／pySetAttr／pyDelAttr と組み込み関数のモジュール値の扱い）、裁定(i)（with 文のネイティブ CM への注意）。
- `tests/muse-conv-r3-pyengine.test.js`：新規25件。
- 本報告書。
