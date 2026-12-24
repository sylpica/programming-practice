# 集中ラウンド F34 報告書（コーディネーターB）— バッチ111 隣接ファミリー保持確認＋全ゲート

- 対象ツリー：`repo-reffix`（branch batch17-integration）、HEAD **1e894bb8**（全測定に明記。製品コードはバッチ111統合ツリー e482a90b と同一）。集中ラウンドは測定のみで、製品コード・テストコードの変更は0件。GitHub 書き込み0件、agy／Gemini／GCP 使用なし、統合レジスタへの書き込みなし。
- 位置づけ：集中ラウンドは高速回転の保持確認層であり、**収束判定は出さない**。本報告書は B 担当分（隣接ファミリーの保持確認と全ゲート）の結果である。
- 正本：`docs/audit/MUSE-FIX-111.md`、`docs/audit/MUSE-CONV-R39-AUDIT-38.md`、監査要件・角度カタログの集中ラウンド次元集合。
- レーン編成：B-pad（PAD-CMP-01／UI.Vision）／B-pynum（to_bytes／seed／RG-1546）／B-texts（F-04 文面）／B-g5b（G5-B copy／KeyError）／統括（ゲート）。証拠は `work/focus-f34-evidence/`（接頭辞 `b-`）。

## 1. ファミリー別保持判定

### 1.1 PAD-CMP-01・UI.Vision（レーン B-pad、`b-pad-report.md`）
- **PAD-CMP-01 是正の保持：保持**。新規回帰テスト `tests/muse-fix-batch111-pad.test.js` 10件は両TZとも 10／10 pass。PAD 関連40ファイルは合計 676 pass／fail 0／skip 0 で、新規10件と合わせてバッチ111の記録（686 pass／fail 0）と一致する。
- **確認マトリクス125件：保持**。verify-probe の再実行結果が正本 `verify-result-after.txt` と全125行バイト一致した。内訳は従来どおり：数値様テキスト×順序比較40件は全件 R7-231 エラー停止（黙った真偽値0件）、異型同士の等価・不等価40件は全件 false、UNK オペランド4件は両分岐のまま（未確定→誤値0件）。adjud 独立プローブ18件も全件バイト一致。
- **UI.Vision 挙動の不変：保持**。条件関連41ファイルは合計 **860／860 pass／fail 0** でバッチ111記録と一致。uv-probe でも `store "10"` の `${A} > 9`→big、`== 10`→eq が保持されている。
- **静的確認：保持**。`noNumericCoerce` のガードは `js/core/actions.js:202` にあり、有効化は PAD の `action-if` 経路（`js/types/powerautomate/index.js:414`）の1か所のみ。UI.Vision の uiCondition 呼び出し全4か所は `{caseInsensitive: true}` のみで当該オプションを渡していない（PAD の裁定が UI.Vision へ波及していないことの構造的確認）。
- **RG-1545 引用形 `'%A%'` の状態確認：不変**。quoted-probe 8件が現行ツリーとバッチ111時点の tree-pad でバイト一致（`'%A%' > '8'`→true、`'%A%' = '7'`→false）。バッチ111で変更されていない観察事項であり、本ラウンドでも変更・悪化はない（欠陥の新規検出には数えない）。

### 1.2 pynum — to_bytes／seed／RG-1546（レーン B-pynum、`b-pynum-report.md`）
- **int.to_bytes signed 範囲検査の保持：保持**。新規回帰テスト `tests/muse-fix-batch111-pynum.test.js` 89件は両TZとも 89／89 pass。境界表（長さ1／2／8／0 × signed 両値 × big／little、境界の両側・負数・長さ0の例外形（受理は 0 と −1 のみ、どちらも `b''`）・EXACT 2^70 系・キーワード形・位置形）は、実 CPython 3.12.3 の新規実走オラクル（84行、保存済み oracle と機械比較で欠落0）とアプリ probe（バッチ111の probe-out と diff 完全一致）の両方で全件一致した。
- **random.seed bytes・bytearray 受理の保持：保持**。version=2 の sha512 経路系列（代表値 `seed(b'xy')` 後の `random()` ＝ 0.9186846552409125 を含む）、version=1 の bytes 決定的経路、bytearray の version≠2 の TypeError `unhashable type: 'bytearray'`（version 1／3 に加え追加測定した 0／99 でも同一）を確認。モジュール関数／Random 構築子／インスタンス seed の全経路で同一系列となり、既存の str／int／float 系列は不変。
- **RG-1546（UNK 引数の従来挙動）：不変**。UNK な長さ引数では intIndex が TypeError を出し、UNK な signed 引数では False 解釈で OverflowError になり得る点が、バッチ111の記録と同一であることを probe-unk の再実行で確認した（是正対象ではなく従来挙動の状態確認）。

### 1.3 texts — F-04 文面事実誤り4群15件（レーン B-texts、`b-texts-report.md`）
- **全15件の是正保持：保持**（群別：群1 netrc 1件／群2 agrep・agrepl 2件／群3 gamma 族11件／群4 model.tables 1件）。新規回帰テスト `tests/muse-fix-batch111-texts.test.js` 4件は両TZとも 4／4 pass。
  - 群1：`js/types/python/reference-advanced-netrc.js:58` に「パスワードも伏せ字にされず、そのまま平文で含まれる」が存在し、旧誤文は0件。
  - 群2：`js/types/r/reference-advanced-part1.js:22,31` に、既定 fixed=TRUE ではリテラル・FALSE では正規表現として解釈される旨が存在し、旧誤文は0件。
  - 群3：`js/types/r/reference-advanced-part2.js` の beta／choose／digamma／factorial／gamma／lbeta／lchoose／lfactorial／lgamma／psigamma／trigamma の11件全件が項目別是正文面と完全一致し、旧誤文「gammaは負の整数ではInf」は0件。
  - 群4：`js/types/r/reference-advanced-part6.js:989` が `model.tables(x, type = "effects", se = FALSE, cterms, ...)` で、na.action を含む旧形は0件。
- **事実の再照合：一致**。実 CPython 3.12.3 の新規実走で netrc の repr にパスワードが平文で含まれることを確認。実 R 4.3.3 の新規実走で、gamma は0・負の整数で NaN（警告）、lgamma は同点で Inf、psigamma は deriv の偶奇で NaN／Inf が分かれること、agrep の fixed 既定値の解釈、model.tables の formals（`getS3method` 経由、na.action なし）を確認し、いずれも現行文面と矛盾しない。

### 1.4 G5-B copy 経路・KeyError（レーン B-g5b、`b-g5b-report.md`）
- **G5-B copy 経路 FAB 10形の解消保持：保持**。拡張直積 g05x（840件）を現行ツリーで再実行し（資産のツリーパスのみ差し替えた複製を使用）、FAB-CAND は **0** のまま、分布（OK 90／UNDET(safe) 731／DROP-CAND 19）は基準 `g05x-f4.json` と一致、per-case のクラス遷移は全840件で **0件**（対象10形は全て OK または UNDET(safe) を保持）。新規回帰テスト `tests/muse-fix-batch111-cat.test.js` 12件は両TZとも 12／12 pass。
- **KeyError H-lit-q5-deldel の解消保持：保持**。ハーネス808件を現行ツリーで再測定・分類し、SPURIOUS-OK は **1件**（H-setitem-q5-deldel のみ）で、H-lit-q5-deldel は OK-ALL 側（47件、ke 18／18・幽霊成功パス0本）にある。LOSS-PART 2件（G-od-q5-get5／get7）は不変。2,690件側は欠陥 **0** を維持（OK-NONE 2,559／OK-PARTIAL 125／OK-ALL 6）。アプリ出力は統合ツリー出力と808・2,690ともバイト同一で、分類の per-case 差分は0。分類器の破壊注入チェック3種（成功パス注入→SPURIOUS-OK 検出／ケース削除→MISSING-APP 検出／KeyError 注入→FAB 検出）は全て期待どおりに検出した。case-h-lit.py の逐語プローブでも KeyError パス2本・幽霊成功パス0本を確認した。
- 関連既存テスト：両TZとも fail 0。ただし cat レーン報告書は「16ファイル123件」とのみ記載しファイル名簿がないため、本レーンが同系列の記述に一致する16ファイルを選定して実行した結果は現行 HEAD 実測で132件だった。名簿不在のため123件との完全な同一性は保証できず、この差は測定上の注記として記録する（欠陥検出ではない。全ファイルは §2 の全スイートで両TZとも fail 0 が別途確認されている）。

## 2. 全ゲート（統括実施、`b-gate-*`）

| ゲート | 結果 | 基準 |
|---|---|---|
| 全スイート（ファイル分割形、924ファイル）TZ=UTC | pass 14,693／fail 0／skip 1 | 一致 |
| 全スイート（ファイル分割形、924ファイル）TZ=Asia/Tokyo | pass 14,693／fail 0／skip 1 | 一致 |
| native-audit | all_passed: true（checks 356、C# 実行 59/59、skip 0、python_execution 217） | 一致 |
| precache `--check --format agent` | `[]`（exit 0） | 一致 |
| 記録系テスト5ファイル（fix67-docs／batch4-docs／batch9-docs／batch10-records／batch11-records） | 両TZとも 35 pass／0 fail | 一致 |

- skip 1 は、監査ワークスペースのインベントリが配置された条件（統合ツリー）での従来 skip であり、配置条件に依存する。**fail 0 が不変条件であり、両TZとも満たした。**
- バッチ111の新規回帰テスト126件（pad 10／pynum 89／texts 4／survlen 11／cat 12）は、両TZの全スイートログ内で全件 pass・fail 0 を照合した（§2 の表の内訳確認。第38試行の 14,567＋126＝14,693 とも一致）。
- 実施上の事故（結果への影響なし）：全スイート UTC の初回実行は240ファイル時点でランタイムから SIGTERM を受け停止した。完了済みファイルの記録を保持する再開可能ランナーで残り684ファイルを実行し、両TZとも全924ファイル分の結果が揃っている（FAILFILE は両ログとも0件）。

## 3. B 担当分集計

- 保持：全項目（PAD-CMP-01 是正＋確認マトリクス125件／UI.Vision 860件不変／to_bytes signed 範囲検査／random.seed bytes・bytearray／RG-1546 従来挙動／F-04 文面15件／G5-B copy FAB 10形／KeyError H-lit-q5-deldel／新規回帰テスト126件／全ゲート）。
- **新規検出：0件。回帰：0件。遷移あり：0件。**
- 測定上の注記（欠陥数には数えない）：(1) §1.4 の関連既存テスト件数（記録123件 vs 現行実測132件）は、cat レーン報告書にファイル名簿がないための同定限界であり、fail は両TZとも0。(2) RG-1545（引用形 `'%A%'`）と RG-1546（UNK 引数）はバッチ111で変更されていない従来状態のまま存続することを確認したもので、是正の保持ではなく状態の不変確認である。

## 4. 注入検知

- 全レーン（B-pad／B-pynum／B-texts／B-g5b）および統括の検知は **0件**。B-g5b が実施した分類器の破壊注入チェック（break-injection）は測定手法であり、プロンプトインジェクションとは別物である。ツール結果・ファイル内容の中の権威を装う文言に従った事実はない。
