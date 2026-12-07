# EXP3-Y5 小種別基盤スイープ 報告書

- ブロック: 拡張フェーズ3・ブロックY5（小種別基盤スイープ）
- 土台: 6a12e5c（修正バッチ39）／自ツリー `work/exp3-y5/`
- 対象種別: PowerShell、ImageJ、VBA、AutoHotkey、コマンドプロンプト（cmd）、UI.Vision、Power Automate WDL式、Power Apps
- 計画: `expansion3-plan.md`／母体: E2・E11・X4・X6 の各報告書と台帳分類

## 結論の要約

- **PowerShell: 7件を対応化**（Invoke-Command、Invoke-Expression、>、>>、??=、?.、?[]）。決め手は基盤の再判定で、(1) 高度ハンドラへスクリプトブロック実行の委譲口 `ctx.execBlock` が FIX-PS-B（Measure-Command 用）で既に追加されており、「スクリプトブロックの実行基盤が高度ハンドラの範囲に無い」という未対応理由が陳腐化していたこと、(2) 名前付きスクリプトブロックパラメータが基礎エンジンのパラメータ評価で一律に評価され到達不能だったこと（エンジン側の到達不能バグ。正規形 Where-Object -FilterScript 等も巻き込まれていた）、(3) 成功ストリームのリダイレクトは Out-File（パラメータなし）の仮想FS整形と同一処理で実装できること、の3点。
- **ImageJ: 1件を対応化**（doCommand）。未対応理由「基礎の run() 相当の委譲経路が高度ハンドラには公開されていない」は、委譲口を1つ追加すれば解消する到達不能であり、公式関数リファレンスが示す run() との差は実行スレッドだけで、モデルの逐次実行では観測できない。
- **AutoHotkey: 反転ゼロ＋未対応理由の誤記41件を是正**（ComObj ファミリー12件はクリップボードではなく COM の実オブジェクト、Drive ファミリー14件はプロセス操作ではなく実ドライブ・ボリューム、MonitorGet 5件／Sound 8件／SysGet 2件は主語の無い「操作を前提」を具体化）。
- **VBA・cmd・UI.Vision・WDL・Power Apps: 反転ゼロ**（裁定過程は下記）。Power Apps の RG-645 には触れていない。X6 申し送りの ImageJ doFit NaN 乖離（台帳 RG-708）にも触れていない。

## F-02 件数（アプリ自身の方法で独立導出）

開始時・終了時とも、アプリ自身のカタログ合成（loadAdvanced→mergeCatalog→countByStatus）で導出。problems・failed は全種別 0。

| 種別 | 開始時 総数/対応/未対応/未検証 | 終了時 総数/対応/未対応/未検証 | 変化 |
|---|---|---|---|
| PowerShell | 369 / 154 / 189 / 26 | 369 / **161 / 182** / 26 | 対応 +7 |
| ImageJ | 566 / 515 / 49 / 2 | 566 / **516 / 48** / 2 | 対応 +1 |
| VBA | 539 / 482 / 57 / 0 | 539 / 482 / 57 / 0 | なし |
| AutoHotkey | 431 / 124 / 307 / 0 | 431 / 124 / 307 / 0 | なし（理由文のみ是正） |
| cmd | 331 / 62 / 269 / 0 | 331 / 62 / 269 / 0 | なし |
| UI.Vision | 133 / 89 / 44 / 0 | 133 / 89 / 44 / 0 | なし |
| Power Automate WDL | 137 / 116 / 21 / 0 | 137 / 116 / 21 / 0 | なし |
| Power Apps | 221 / 165 / 52 / 4 | 221 / 165 / 52 / 4 | なし |

## PowerShell（対応 +7）

### 基盤の再判定

- パイプライン／オブジェクト基盤は存在する（Where-Object／ForEach-Object／Select-Object 等が対応済み）。スクリプトブロック実行の委譲口 `ctx.execBlock` は engine.js から高度ハンドラへ提供済み（FIX-PS-B）。したがって Invoke-Command の未対応理由は**ローカル形については前提誤り**だった。
- 実測で確認したモデルの性質（反転可否の判定材料）:
  - モデルのコマンドエラーは終了性として扱われパスが止まる（`Get-Content missing.txt` は ItemNotFoundException で停止）。
  - `Write-Error 'oops'` の後の `$?` は **True**（実 PowerShell では False）。非終了性エラーの `$?` 偽化が再現されていない。
  - `$null.Name` はエラーなく null、`$null[0]` は RuntimeException（いずれも実物と一致）。

### 反転項目と根拠

1. **Invoke-Command**（対応化）: ローカル実行（-ScriptBlock）のみ。根拠は Microsoft Learn の Invoke-Command ヘルプと execBlock 基盤の存在。実行は現在のスコープ（実物の -NoNewScope 指定時相当で、ブロック内の代入が外側へ残る）を caution で開示。リモート系パラメータ・-AsJob・-FilePath・パイプライン入力／-InputObject（$input の受け渡し）は形を名指して停止する。あわせて、文字列から文列を実行する委譲口 `ctx.execSource`（基礎の $() 展開と同じ parsePS を使用）を追加した。
2. **Invoke-Expression**（対応化）: 文字列を execSource で現在のスコープで実行。入力の受け渡しは名指し停止。構文として不正な文字列は解析エラーとして停止する。
3. **名前付きスクリプトブロック束縛の到達不能を是正**（基盤修正）: 基礎エンジンの名前付きパラメータ評価がブロック値を一律に read で評価し「未対応：PowerShell式 block」で止めていたため、ブロック型パラメータの正規形が全て到達不能だった。ブロックを取ることが確定しているパラメータ（基礎側: Where-Object -FilterScript、ForEach-Object -Process／高度側: レジストリの `blocks` 宣言＝Measure-Command -Expression、Invoke-Command -ScriptBlock、Trace-Command -Expression）だけ未評価のまま渡すよう変更した。対象外パラメータへのブロック（例: Get-Content -Path { 1 }）は従来どおり正直に停止する。**高度モード時のみに限定**し、簡易モードの挙動は不変（プローブで対照確認済み）。
4. **>** / **>>**（対応化）: Microsoft Learn about_Redirection（> は Out-File と等価、>> は Out-File -Append と等価）に基づき、パイプライン末尾でのみ、Out-File（パラメータなし）と同一の整形で仮想FSへ書く。未確定値の出力は未確認として停止、オブジェクト値の整形は表示ホスト依存のため Out-File と同じく未検証として停止、リダイレクト先が未確定なら未確認として停止する。代入の右辺に置いた場合の値は null になる。パーサ側は、stage の引数ループの終端に ">" を加え（実 PowerShell でも裸の > は引数にならない）、式ループでは > / >> を二項演算子として扱わず pipeline 側へ委ねた（> は式の演算子では決してない。比較は -gt）。ストリーム番号付き（2> 等）とマージ形（>&1 等）は従来どおり名指し停止。
5. **??=**（対応化）: Microsoft Learn about_Null_Coalescing_Operator。代入文・代入式（括弧・条件・右辺連鎖・キャスト形を含む）の位置でのみ受理する。左辺が null のときだけ右辺を評価して代入し（短絡。副作用の出力をプローブで確認）、左辺が未確定値なら未確認として停止する。
6. **?.** / **?[]**（対応化）: Microsoft Learn about_Operators の null 条件アクセス（PowerShell 7.1+）。接着形（?. / ?[]）のみ受理し、対象が null なら名前・添字の式を評価せず null を返し、同一連鎖の後続アクセスへ短絡を伝播させる（括弧は実物どおり連鎖を切る）。対象が未確定値の場合、?. は結果も未確定値（対象を名指す）、?[] は基礎の添字と同じく未確認として停止する。メソッド呼び出しと代入先・++/-- の対象は対象外として名指し停止する。

### 据え置きと具体化した理由

- **&& / ||**（未対応のまま、理由を具体化）: パーサの汎用理由とカタログ caution の両方を再判定理由へ差し替えた。「コマンドの成功・失敗（$?）はモデルのエラー模型では非終了性エラーを再現できず（Write-Error の後も $? が真のままになる）、連鎖の条件を実物どおりに判定できないため」。この模型のまま開くと実物と逆の挙動を教えるため開かない。
- **& 呼出し演算子**（据え置き）: 実行時に決まる名前からコマンドノードを構築する段階パーサの改修が必要で、本ブロックの範囲に対して不釣り合い。caution は現行のまま正しい。
- **別名ファミリー5件**（New/Set/Remove/Export/Import-Alias、据え置き）: 静的別名表は command() の正規化・refs 計算・パイプライン副作用分析の複数箇所から参照されており、セッション可変表の導入は基礎エンジンの再構成が要る。Get-Alias は読み取りのみ対応済みのまま。
- **$Error / Get-Error**（据え置き）: 状態にエラー記録コレクションが保持されていない。
- **Trace-Command**（据え置き、理由を具体化）: 「トレース基盤と式の実行基盤がモデルに無いため」→「コマンド実行のトレース（実行過程の記録とリスナーへの出力）の基盤がモデルに無いため」（式の実行基盤の節は execBlock の存在で陳腐化）。あわせて -Expression のブロック束縛を通し、汎用の「PowerShell式 block」ではなく本理由で止まるようにした。
- **未検証26件**（コマンドレット13＋自動変数13）: X6 が全件理由具体化済み。全て据え置き。

### 既知の残余エッジ（開示）

- ハッシュリテラル値位置 `@{k = $a ??= 5}` と @(...) 要素位置では ??= が汎用エラーになる（pipeline() 経由で assignDepth が立たないため）。実 PowerShell でも稀な形として受容する。
- パイプライン途中（ステージ間）のリダイレクト `Get-Date > f | Out-String` は受理しない（末尾のみ）。

## ImageJ（対応 +1）

- **doCommand**（対応化）: 基礎 engine.js の高度委譲箇所に `H.runCommand`（基礎 simRunCmd への委譲口。FIX-IJB の readRef 追加と同型の前例）を追加し、高度ハンドラで run() と同一実行にした。公式関数リファレンス（imagej.net/ij/developer/macro/functions.html）の doCommand／run 記述が根拠で、差は実行スレッドのみでありモデルでは観測不能であることを caution で開示する。プローブで run() との完全一致を確認（Measure の実行、未知コマンドの名指し停止、画素無効化の意味論、実行継続）。非文字列・未確定のコマンド名は未確認として停止する。
- **未検証2件（getImageInfo・Overlay.xor）は据え置き**: X6 が公式ソース（v1.54p）全読で理由具体化済みであり、再検証の結果、確定できる一次情報は増えていない。
- その他の残置（runMacro は外部ファイル読込＝ホストFS、eval／Table.applyMacro は基礎エンジンの意図的なモデル除外、String.copyResults は結果表の選択状態が未モデル化、saveSettings/restoreSettings はオプション状態を持たない、Plot.drawBoxes／Plot.eneableLive／Math.sinh 等は実 ImageJ に存在しない名前の説明項目）は現行扱いが正しいと再確認した。
- X6 申し送りの doFit NaN 乖離は台帳 RG-708 の収束候補であり、本ブロックでは触れていない。

## VBA（反転ゼロ）

- 高度差分残部47件を分離して精査し、主要な文項目（ReDim、Erase、Const、While...Wend、End、LSet、RSet）をエンジンで実走プローブした。全て基礎パーサが正直に名指し停止しており、**前提誤りは無い**。47件にファイルモデル項目はゼロ（E11/X4 でファイル面は完結している）。
- 分類: (a) ホスト/OS 前提（レジストリ設定系、CreateObject/GetObject、Shell、Environ、Beep、SendKeys、AppActivate、MacID/MacScript）、(b) 基礎文法文（ReDim/Erase/Const/While...Wend/Static/With/Property Get・Let・Set/Enum/Type/Function 系宣言。基礎パーサ作業が必要で、メモリ内ファイルモデルの延長という本ブロックの範囲外）、(c) ラベル跳躍（GoTo/GoSub…Return、On...GoTo/GoSub。パス列挙モデルと不整合で、UI.Vision の goto と同型の裁定）、(d) UserForm／イベントモデル（Load/Unload/Event/RaiseEvent/Implements）。
- Randomize は Rnd が未確定値モデル（シード意味論を再現できない）ため残置が正しい。
- (b) は将来の「基礎文法ブロック」候補として親へ申し送る。

## AutoHotkey（反転ゼロ＋理由是正41件）

- 未対応307件は全て原理的残置（実ファイルシステムモデルなし、関数オブジェクトなし、GUI／フック／ホスト必須。設定のみの関数は Send 等が未対応のため観測可能な効果がない）と再確認した。
- caution の誤記を是正（状態は不変、全て「未対応」を含む文面を維持）:
  - ComObj ファミリー12件: 「クリップボードを前提」→「COM（Windows のコンポーネントオブジェクト）の実オブジェクトを前提」。本来クリップボード前提の ClipboardAll／ClipWait／OnClipboardChange は従来の理由のまま。
  - Drive ファミリー14件: 「プロセス操作を前提」→「実ドライブ・ボリュームの状態を前提」。ExitApp／Reload／Shutdown の「プロセス操作」は従来のまま（スクリプト／OS の操作として妥当）。
  - MonitorGet 5件: →「実モニター（ディスプレイ）の構成情報を前提」。Sound 8件: →「実サウンドデバイスを前提」。SysGet／SysGetIPAddresses: →「実システム（OS・ハードウェア）の情報を前提」。
- EnvGet／EnvSet は caution 自身が「仮想環境変数での代替は最終判断事項として保留」と明記する最終判断事項であり、反転しない。

## cmd／UI.Vision／WDL／Power Apps（反転ゼロ）

- **cmd（未対応269件）**: 全て外部プログラム／DiskPart・DiskShadow のサブコマンドで、理由具体化済み。言語コアの取りこぼしは無い。
- **UI.Vision（未対応44件）**: 全てブラウザ／デスクトップ／OCR／視覚／ホスト必須。gotoIf／gotoLabel はパス列挙モデルの不変条件と製品側の非推奨により据え置き。
- **WDL（未対応21件）**: 全てワークフロー実行時コンテキスト前提。
- **Power Apps（未対応52件＋未検証4件）**: 全てデータソース／ホスト／コントロール／デバイス前提。RG-645（Blank() 等値性）は一次資料で確定できないため不動（本ブロックでも触れていない）。

## 変更ファイル

- PowerShell: `js/types/powershell/parser.js`（??= の受理位置、?. / ?[] の連鎖短絡、> / >> の委譲、stage 引数終端、&& / ||・??= の理由具体化）、`js/types/powershell/engine.js`（名前付きブロック束縛、execSource 委譲口、リダイレクト実行、??= 評価、?. / ?[] 評価）、`js/types/powershell/engine-advanced-cmdlets.js`（Invoke-Command／Invoke-Expression ハンドラ、Trace-Command 理由と blocks 宣言、Measure-Command blocks 宣言、スイッチ追加）、`js/types/powershell/engine-advanced.js`（レジストリ形式コメント）、`js/types/powershell/reference-advanced.js`（反転7件＋理由具体化3件＋Measure-Command caution 是正）
- ImageJ: `js/types/imagej/engine.js`（H.runCommand 委譲口）、`js/types/imagej/engine-advanced-state.js`（doCommand ハンドラ）、`js/types/imagej/reference-advanced.js`（doCommand 対応化）
- AutoHotkey: `js/types/autohotkey/reference-advanced.js`（caution 41件）
- テスト: 新規 `tests/exp3-y5-powershell.test.js`（12件）、`tests/exp3-y5-imagej-ahk.test.js`（6件）。既存ピンの追随（反転に伴う正規の更新、弱体化ではない）: `tests/lane-a3-psb.test.js` と `tests/adv-b3-powershell.test.js`（レジストリ件数 run 60→62／unsupported 177→175、注記コメント付き）、`tests/adv-b3-ps-operators.test.js`（?. / ?[] の停止ピン→新挙動の確認＋代入先停止の維持確認へ再構成）、`tests/lane-a3-psa.test.js`（FIX-PS-A D5/D10 の ??=・> / >> 停止ピン→実行される形へ更新。&& / ||・2>・2>>・2>&1 の名指し停止は維持）、`tests/adv-b3-imagej-state.test.js`（未対応一覧から doCommand を除外し注記。未知コマンドは run() と同じ名指し停止になる）。

## 収束ラウンドへの申し送り（新規観察）

1. **PowerShell の $? 模型**: `Write-Error` の後も `$?` が True のまま（実物は False）。&& / || を開かない裁定の根拠であり、エラー模型そのものの是非は収束ラウンドの判断事項。
2. ??= のハッシュ値位置・配列要素位置エッジ（上記「既知の残余エッジ」）。
3. ImageJ doFit NaN 乖離は RG-708 の現状記録のとおり（本ブロック未着手）。

## ゲート

全スイート（`node --test tests/*.test.js`、総数 8,040 件）をテストファイルの4グループに分けて実行した（単一実行は本 VM の実行時間制限で打ち切られるため。土台 6a12e5c 時点の総数は 8,022 件で、本ブロックの新規18件を加えて 8,040 件）。

- **UTC: fail 0**（pass 8,039、skip 1＝adv-b4-r-data2 の物理照合 RG-684 の既知 skip）。
- **JST（Asia/Tokyo）: 実質 fail 0**（skip 1 は同じ）。グループ実行時にパス上限テスト2件（cmd path cap／powershell path explosion）が内部予算の約10秒を超過して失敗したが、環境要因と裁定する: (1) 土台ツリー（6a12e5c、無変更）でも同一グループ実行で同種のパス上限テストが同じ約10秒超過で失敗した（対照実行で確認）、(2) 両テストとも JST・UTC の単独実行では通過する（powershell path explosion は単独でも 8.9 秒と予算際で、本 VM の CPU スロットリング下の負荷依存であることが裏づけられる）、(3) UTC のグループ再実行では両件とも通過した。本ブロックの変更（PowerShell／ImageJ／AutoHotkey）とは無関係の面である。
- 簡易モードの不変は専用プローブで対照確認した（名前付きブロック・リダイレクト・??=・?.・Invoke-Command は簡易モードで従来どおり停止し、位置引数のブロックは従来どおり動作する）。precache は再生成していない（統合時に実施）。
