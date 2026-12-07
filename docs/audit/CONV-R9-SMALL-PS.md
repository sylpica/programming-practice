# CONV-R9-SMALL-PS 監査報告書（収束判定ラウンド第8試行・SMALL-PS レーン）

- 対象ビルド: バッチ50統合済み 4861cd1（branch batch17-integration）
- レーン: PowerShell 意味論（SMALL-PS）
- 一次情報: PowerShell-Docs 7.4（スナップショット268ファイル）、PowerShell 本体 v7.4.6 ソース（codeload tarball から展開し [Cmdlet] クラスの [Parameter] プロパティ・[Alias]・SupportsShouldProcess を継承解決つきで機械抽出。278コマンドレット）
- 結論: **新規の実質的欠陥 12件を検出し、全件を自ツリー内で是正・回帰テスト追加済み。よって本レーンは未収束**（是正済みビルドでの再判定は統合側の次ラウンドに委ねる）。
- RG-826 申し送りは全件裁定済み（確定捏造 94件。リファレンス文面への漏れ1件＝欠陥として是正。挙動への漏れは無し＝全件停止を実測）。

## 1. RG-826 裁定（未対応／未検証パラメータ表の宣言側捏造候補）

### 1.1 検証経路（第7試行と別経路）

第7試行は自作抽出器（Docs の節 YAML＋SYNTAX）で候補化した。本試行は独立経路で再実施した：

1. 本体 v7.4.6 ソースから [Parameter] プロパティ名・型・[Alias]・SupportsShouldProcess を基底クラス解決つきで抽出したオラクル（278コマンドレット）を構築。
2. Docs 7.4 は見出し（### -Param）＋SYNTAX ブロック＋全文出現の3層で照合。
3. アプリ側テーブル（高度レジストリ run 62／unsupported 175／unverified 13、基礎 known 20、psValueParams、基礎スイッチ11、ADVANCED_SWITCHES 187）を機械抽出し、（ソース ∪ Docs ∪ エイリアス ∪ ShouldProcess の Confirm/WhatIf）との差分を生候補化（unsupported 90／unverified 5／run 2／スイッチ 6）。
4. 生候補は全件、Docs 原文の文脈とソース原文（クラス属性・プロパティ実体）で1件ずつ裁定した。文脈確認で溶解したもの：new-pstransportoption -idletimeout（WSMan の実在パラメータ。Docs 出現25件）、convertfrom-json -datekind（保持対象。第7試行裁定どおり 7.5 実在・意図的モデル化）、write-error -erroraction（共通パラメータ）、スイッチ候補の debug／verbose（共通パラメータ）。

### 1.2 裁定結果：確定捏造 94件

一次情報の双方（Docs・本体ソース）に不在を確認した宣言側捏造は **unsupported 表 89件＋unverified 表 5件＝94件**。内訳の型：

- **誤字・誤名**（実在名の取り違え）: throttlemlimit（正：ThrottleLimit。COMMON_REMOTE 経由で7コマンドレット）、select-xml -namespacemanager（実在は -Namespace）、set-authenticodesignature -includeschain（実在は -IncludeChain）、trace-command -file（実在は -FilePath）、set-tracesource -filelistener（実在は -FilePath／-RemoveFileListener）、new-module -asautomation（実在は -AsCustomObject）、new-pssession -networkaccess（実在は -EnableNetworkAccess）、protect-cmsmessage -outfilepath（実在は -OutFile）、get-module -pscimsession（実在は -CimSession）ほか。
- **ShouldProcess でないコマンドレットへの confirm／whatif 付与 29件**：export-formatdata、export-pssession、import-localizeddata、import-pssession、new-psrolecapabilityfile、new-pssessionconfigurationfile、register-engineevent、register-objectevent、remove-alias、save-help、show-markdown、remove-psreadlinekeyhandler、set-psreadlinekeyhandler、set-psreadlineoption（各2件）＋get-typedata -confirm（1件）。全件、本体ソースの Cmdlet 属性に SupportsShouldProcess が無く、Docs にも -Confirm／-WhatIf の記載が無いことを確認した。
- **5.1 残存・別コマンドレットからの混入**：get-clipboard -format／-textformat、get-process -computername／-includesystemname（実在は -IncludeUserName）、get-service -computername／-includestatus、disconnect-pssession／remove-pssession への COMMON_REMOTE 過剰適用（-credential／-port／-usessl／-authentication／-sessionoption 各2件）、get-pssession -session、get-psbreakpoint -function／-line／-action、set-psbreakpoint -function、new-winevent -logname／-level／-message／-data、add-type -ignoreparseerrors（実在は -IgnoreWarnings）、set-clipboard -ashtml、show-markdown -ashtml、get-event／remove-event -subscriptionid、get-tracesource -listavailable、convertto-clixml／convertfrom-clixml のパラメータ群（コマンドレット自体が 7.5 導入で 7.4 に不在）ほか。
- unverified 表 5件：convertto-xml -noconsoleinput、get-module -cimmodule／-pscimsession、get-typedata -confirm、import-clixml -encoding（Docs の出現は BOM 検出の散文でありパラメータではない）。

全94件の一覧は本報告書の付録に記載する。

### 1.3 第7試行の「68件」との差異

第7試行の数え落としと誤りが判明したため、台帳 RG-826 の記述は次のとおり訂正されるべきである：

- 68件は**過少**だった。主因は confirm／whatif を一律に正当とみなした死角（本試行の確定分のうち29件）。ShouldProcess はコマンドレットごとの属性であり一律ではない。
- 第7試行 O1 の代表例「Disconnect-PSSession の -ComputerName は 5.1 残存」は**誤り**：-ComputerName は 7.4.6 ソース・Docs の双方に実在する。同コマンドレットの真の捏造は COMMON_REMOTE 過剰適用の5件＋誤字 throttlemlimit である。
- 「挙動への影響はない」との第7試行の主張は、本試行の実測でも支持された（§1.5）。ただし「リファレンス文面への漏れもない」は1件だけ誤りだった（§1.4）。

### 1.4 リファレンス文面への漏れ：1件（欠陥 D1 として是正）

確定94件の全名について、学習者可視の文面（reference-advanced.js の項目単位、templates-advanced.js、glossary-advanced.js）を走査した。パラメータとして実在を主張する記述は1件だけ存在した：

- **Set-TraceSource のリファレンス例文** `Set-TraceSource -Name ParameterBinding -Level All` が捏造パラメータ -Level を提示していた（実在は -Option）。→ 例文を Docs の実例に倣い `Set-TraceSource -Name ParameterBinding -Option All -PSHost` に是正した。
- なお Get-Culture 項目の「-ListAvailable は未検証です」は漏れではない：Get-Culture -ListAvailable は 7.4.6 ソースに実在し、項目の記述はアプリの処分（未検証）を正しく述べている。対照的に Get-TraceSource への同名の混入が捏造である。

### 1.5 挙動への漏れ：無し（全件停止を実測）

実行時フローを一次情報としてコードで確定した：高度コマンドレットでは、未対応／未検証の停止（engine.js）より前に宣言表との照合があり、表に無い名前は「未対応のパラメータ」で停止する。プローブ実測（代表24形）：

- 捏造名（表にある）→ コマンドレット単位の未対応／未検証停止。
- 実在だが未宣言の名前（Select-Xml -Namespace、Set-Clipboard -AsOsc52、Disconnect-PSSession -CertificateThumbprint 等）→ パラメータ単位の停止。
- どちらも受理・実行には至らず、捏造名が実在であるかのような出力は一切ない。差分は停止の帰属（コマンドレット単位かパラメータ単位か）のみ。

したがって94件の宣言自体は、学習者に誤った成功体験も誤った値も与えない。ただし宣言データの事実誤りであることに変わりはなく、台帳の F-02 件数（対応／未対応の集計）にも含まれるため、**統合側での一括是正を推奨**する（本レーンでは共有台帳・件数不変条件に触れないため宣言表自体は編集していない。確定リストは付録）。

### 1.6 スイッチ表の誤分類（ADVANCED_SWITCHES）の影響裁定

実在のスイッチでない名前は ashtml／ignoreparseerrors／listlog／listprovider の4件（第7試行の指摘と一致。debug／verbose は共通パラメータで正当）。

- listlog／listprovider は Get-WinEvent の**値パラメータ**（String[]）の誤分類。プローブ実測：末尾形・値あり形・後続パラメータあり形のいずれも、Get-WinEvent 自体が未対応のためコマンドレット単位の停止に至る。
- ashtml／ignoreparseerrors は §1.2 の捏造名と同根。run コマンドレットに与えた場合（Get-Date -ListLog 等）も「未対応のパラメータ」で停止する。
- 結論：誤分類の観測可能な影響は「値なし位置での停止文言の選択」のみ。無言の受理・誤値は無い。**観察として閉じる**（スイッチ表はパーサ全体で共有されるため、本レーンでは編集せず統合側に裁定材料を渡す）。

## 2. 新規の実質的欠陥と是正（12件）

いずれも一次情報で裏取りし、自ツリー内で修正＋回帰テスト（tests/conv-r9-small-ps.test.js、13テスト）を追加した。

| # | 欠陥 | 一次情報 | 是正 |
|---|---|---|---|
| D1 | Set-TraceSource のリファレンス例文が捏造 -Level を提示（§1.4） | Docs 7.4 Set-TraceSource／本体 SetTracerCommand（実在は -Option） | 例文を実在パラメータのみの形に是正 |
| D2 | Get-Alias の -Scope が無検証（-Scope Banana を黙って受理し結果を返す） | 兄弟 Get-Variable の検証（第7試行 D3 家族） | 同じ受理集合（local／global／script／0）と開示文面で検証を追加 |
| D3 | Get-PSDrive の -Scope が無検証（同上） | 同上 | 同上 |
| D4 | Get-Command の -Verb／-Noun が無言で無視され全件を返す（観測可能な誤結果） | 本体 GetCommandCommand.IsNounVerbMatch（最初のハイフンで分割・ワイルドカード照合） | 実規則どおり絞り込みを実装。あわせて -Module／-ListImported／-ParameterName／-ShowCommandInfo も無言で無視されていたため、兄弟（-Syntax 等）と同じ開示停止に統一 |
| D5 | ConvertFrom-Json の -Depth が無言で無視（深い入力を黙って受理） | Docs 7.4（既定1024、上限超過は解析エラー） | 入れ子深さを数え、上限超過で解析エラーにする |
| D6 | Compare-Object の -SyncWindow が無言で無視（-SyncWindow 0 でも「差分なし」を返す） | 本体 CompareObjectCommand（位置許容幅で結果が変わる） | 開示停止（未検証）に統一 |
| D7 | ConvertTo-Csv が入力なしでも空結果を返す | 本体 CsvCommands.cs（InputObject は Mandatory = true） | ConvertTo-Json と同じ必須チェックを追加 |
| D8 | Export-Csv が -Path のみで入力なしでも空ファイルを書く | 同上 | 必須チェックを追加 |
| D9 | Start-Sleep が引数なしで成功する | 本体 StartSleepCommand.cs（全セットで時間指定が必須） | いずれかの時間指定（またはパイプライン入力）を必須化 |
| D10 | Tee-Object が出力先なしで成功する | 本体 Tee-Object.cs（全セットで FilePath／LiteralPath／Variable が必須） | 出力先の必須チェックを追加 |
| D11 | Select-String の -Raw が無言で無視され MatchInfo を返す | 本体 MatchString.cs（Raw セットでは行文字列を返す） | -Raw 時は一致行そのものを文字列として返すよう実装 |
| D12 | Add-Member の -TypeName が無言で無視（CSV の #TYPE 行に現れない） | 本体 Add-Member（型名は TypeNames 先頭に入る） | 型名の上書きとして保持し、csvLines の #TYPE 行で優先 |

## 3. 保持確認（第7試行是正の兄弟表面を含む）

- **$? 決定規則**：保持（conv-r8 テスト7件＋本試行スモークで確認）。兄弟表面の新規実測：三項演算子の条件は式であり条件確定規則の対象外で、代入パイプラインの自然な成否が残る（実規則と整合）。関数呼び出しを含む条件は真へ確定（保持）。パイプライン条件も同様。do-until は構文自体が未対応で開示停止する（$? の問題ではない。観察 O-a）。
- **エスケープ**：保持。兄弟表面：`` `u `` の波括弧なし／7桁は構文エラー、小文字16進は受理、単一引用符内はリテラル、未知エスケープは文字そのもの（本体 tokenizer.cs の Backtick の default と一致）。文字列内のバッククォート＋改行は、本体 Backtick が改行自体を返すためアプリの現挙動（改行を保持）が**正しい**ことを原文で確認した。
- **-Scope 検証**：第7試行是正分（Remove／Clear-Variable）は保持。本試行で同家族の残存2件（D2／D3）を是正し、run コマンドレットの scope 持ちは全件検証済みになった。
- **Write-Error 必須引数**：保持。
- **ConvertFrom-Json -DateKind**：保持（第7試行裁定どおり欠陥扱いしない）。

## 4. 観察（欠陥としないもの）

- O-a: do-until 構文は未対応（開示停止）。$? 意味論の範囲外の既存制約。
- O-b: Get-Date に -Date なしで成分（-Year 等）だけを与えた場合、成分は「実行時に決まる現在日時」の未確定値に吸収される。現在日時自体が未確定値モデルであり、誤った具体値は出ない。
- O-c: ConvertTo-Json -EnumsAsStrings は、モデルの値に列挙型という値種が存在しないため観測可能な差分を持たない（DayOfWeek は文字列としてモデル化）。Write-Error のエラーレコード系パラメータ（-Category 等）、各コマンドレットの -Credential（モデルに資格情報の次元がない）も同種。
- O-d: Select-String -NoEmphasis は表示ホストの強調表示のみに効くため、オブジェクト出力への影響はない。
- O-e: Get-Command -All はモデル内で名前が一意なため自然な無作用で正しい。ConvertTo-Html の -InputObject は本体でも必須でない（現挙動が正しい）。Write-Progress の -Activity は本体の属性に Mandatory が無く必須でない（現挙動が正しい）。いずれも必須走査の過程で原文裁定した。
- O-f: 宣言表の94件（§1.2）とスイッチ誤分類4件（§1.6）は、挙動・文面（D1 を除く）への漏れが無いことを証拠づけたうえで観察として閉じる。統合側での宣言データ是正を推奨する。

## 5. 角度別台帳（カタログ対応）

| 角度 | 実施内容 | 結果 |
|---|---|---|
| A-01 一次情報照合 | パラメータ表・必須性・スイッチ分類を Docs 7.4＋本体 v7.4.6 ソースと全数照合（§1、§2） | 欠陥 D1〜D12、捏造94件を確定 |
| A-03 差分ファジング対実物 | 対象外：VM に PowerShell 実ランタイムが無い（pwsh 不在を確認）。代替として本体ソース原文を実物の一次情報として照合した | — |
| A-04 演算子・型変換テーブル | PS のパラメータ束縛・ShouldProcess・パラメータセット必須性を仕様表として照合（§1.2、§2 の必須系） | D7〜D10 |
| A-07 条件位置の truthy／falsy | $? の条件位置（三項・関数呼出・パイプライン条件・do-until）を実測（§3） | 保持＋観察 O-a |
| A-13 スコープ・シャドーイング | -Scope 家族の全数点検（run コマンドレットの scope 持ちを静的走査＋実測） | D2／D3 |
| A-14 非決定要素の宣言一貫性 | Get-Date の現在日時・成分上書きの扱いを点検 | 観察 O-b |
| B-01 パーサ受理構文のファズ | 対象外（本レーンは意味論担当。パーサ受理の全数ファズは XPLAT／パーサ担当レーンの所掌）。ただしスイッチ分類のパーサ影響は実測で裁定（§1.6） | 観察として §1.6 |
| B-04 エスケープ・文字列リテラル全表 | `` `e ``／`` `u{...} `` の兄弟形（波括弧なし・桁数・サロゲート・単一引用符・未知エスケープ・行継続）を本体 tokenizer.cs と照合（§3） | 保持（全形一致） |
| B-08 大文字小文字規則 | パラメータ名の大文字小文字非区別を全プローブで併せて確認 | 問題なし |
| C-10 組み込み関数バッテリー | run 62＋基礎20の全コマンドレットを引数なし実行し、Docs／ソースの Required・Mandatory と照合（必須走査） | D7〜D10（溶解5件は §4 O-e 等） |
| C-11 公式カタログ完全性 | 宣言表⇔公式一覧の3方向照合（過剰＝§1.2 の94件、欠落＝実在だが未宣言の名前はパラメータ単位の停止として正直な側に倒れることを実測） | §1 |
| C-12 宣言と振る舞いのマトリクス | RG-826 の本体：宣言（未対応／未検証）と実挙動の食い違いを全件裁定（§1.5、§1.6） | 漏れ無し（D1 を除く） |
| C-14 実行の独立性 | 各プローブは独立した simulate 実行で実施（状態漏れの兆候なし） | 問題なし |
| F-01 関数挙動の全数検証 | 担当範囲（PS コマンドレット）について典型値／境界（必須欠落・深さ上限・スコープ外値）／異常値（捏造名・誤名）を実施（§1〜§3） | D1〜D12 |
| F-02 リファレンス完全性 | リファレンス項目と宣言・実装の突き合わせは §1.4 の漏れ走査で実施（項目単位で捏造名の提示を全数検査） | D1 |
| F-04 リファレンス文面の正確性 | 使用例の実在性を一次情報と照合（Set-TraceSource 例文ほか、特徴的な捏造名は全ファイル走査） | D1（他の例文に同種の提示なし） |
| M-01 エラーメッセージ全数監査 | 本試行で触れた停止文言は全て真因を指すことを再現で確認（帰属の差分は §1.5 に記録） | 問題なし |
| D群（UI・ブラウザ） | 対象外：BROWSER レーンの所掌 | — |
| E-02／E-08（PWA・公開整合） | 対象外：統合ゲートの所掌（precache は本レーンでは再生成禁止） | — |
| E-07 テスト実測 | §6 のとおり実測 | — |
| その他 A／B／C／T／J／N／X 群 | 本レーンの対象（PowerShell 意味論）に該当する範囲は上記で網羅。言語横断・教材・日本語校正の角度は各担当レーンの所掌のため対象外 | — |

新規に追加した角度（カタログ外）：**宣言パラメータの死蔵走査**（params に宣言されながら run() が読まない名前を静的走査し、観測可能なものから実測裁定）。D4／D5／D6／D11／D12 はこの角度から検出した。読み取り側の動的アクセス（Get-Date の成分、Set-MarkdownOption の色）等の誤検知は実測で溶解した。

## 6. テスト実測

- 新規回帰テスト tests/conv-r9-small-ps.test.js：13件 全合格。
- 第7試行の回帰テスト tests/conv-r8-small-ps.test.js：7件 全合格（保持）。
- フルスイート（npm test）：本 VM（共有1.5 CPU）では約11分経過しても完走しなかったため、**統合ゲート委任**とする。代替として PowerShell 関連テスト一式（510件）を対象実行した：失敗はパス上限の時間系テスト2件（tests/powershell.test.js の path explosion、tests/conv-r7-xpath.test.js の C-01）のみで、いずれも無変更の土台 4861cd1 の対照ツリーでも同じ2件が失敗することを確認した（対照：123件中121合格・同2件失敗。対象ファイルが 4861cd1 とバイト一致であることも照合済み）。本試行の変更による回帰ではない。

## 7. 規律の遵守

- 共有ファイル（台帳・PROGRESS・DEVELOPMENT・precache）は書いていない。precache 再生成はしていない。
- GitHub 書き込みコール数：0件。
- 作業は自ツリー（conv-r9-small-ps）内のみ。成果のコミットは、本 VM のシェル経由の書き込みが環境全体で EPERM となる障害（git の loose object 書き込みを含む。ファイル作成・削除は可、write のみ不可。間隔を空けて4回再試行しても解けず）のため作成できなかった。全成果（修正2ファイル・本報告書・回帰テスト・scratch 証拠一式）はツリーに完全な形で残してあるので、統合側でそのまま1コミットにまとめること。

## 付録：確定捏造94件の一覧

### unsupported 表（89件）

add-type: ignoreparseerrors／connect-pssession: throttlemlimit／convertfrom-clixml: inputobject／convertto-clixml: inputobject, depth, as, noconsoleinput／copy-itemproperty: recurse／disconnect-pssession: credential, port, usessl, authentication, sessionoption, throttlemlimit／enter-pssession: throttlemlimit／export-formatdata: includemoduleheaders, confirm, whatif／export-pssession: confirm, whatif／get-clipboard: format, textformat／get-event: subscriptionid／get-pfxcertificate: loadcertificate／get-process: computername, includesystemname／get-psbreakpoint: function, line, action／get-pssession: session, throttlemlimit／get-service: computername, includestatus／get-tracesource: listavailable／import-localizeddata: confirm, whatif／import-pssession: confirm, whatif／new-module: asautomation／new-psrolecapabilityfile: confirm, whatif／new-pssession: throttlemlimit, networkaccess／new-pssessionconfigurationfile: force, confirm, whatif／new-pstransportoption: culture, maxpacketbytes／new-winevent: logname, level, message, data／protect-cmsmessage: outfilepath／receive-job: autosize／receive-pssession: throttlemlimit／register-engineevent: confirm, whatif／register-objectevent: confirm, whatif／remove-alias: confirm, whatif／remove-event: subscriptionid／remove-psreadlinekeyhandler: confirm, whatif／remove-pssession: credential, port, usessl, authentication, sessionoption, throttlemlimit／save-help: confirm, whatif／select-xml: namespacemanager／set-authenticodesignature: includeschain／set-clipboard: ashtml／set-psbreakpoint: function／set-psreadlinekeyhandler: confirm, whatif／set-psreadlineoption: confirm, whatif／set-tracesource: level, filelistener／show-command: command／show-markdown: ashtml, confirm, whatif／switch-process: mitigationparameters／trace-command: file／unprotect-cmsmessage: outfilepath

### unverified 表（5件）

convertto-xml: noconsoleinput／get-module: cimmodule, pscimsession／get-typedata: confirm／import-clixml: encoding

### スイッチ表（ADVANCED_SWITCHES）の誤分類（4件）

ashtml／ignoreparseerrors／listlog／listprovider（§1.6。debug／verbose は共通パラメータとして正当）
