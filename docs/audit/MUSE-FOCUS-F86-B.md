# 集中ラウンド F86-B（ゲート側）報告書

- 担当：ゲート側（全スイート両TZ／native-audit／precache／記録系／fix145／fix144／レジスタ照合）
- 起点 HEAD：2eaa858a（製品 js/ はバッチ145ツリー 95ffb764 と差分0行を着手時・終了時に実測）
- 集中ラウンドは高速回転層であり、収束判定は行わない。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f86-evidence/`（b86- 接頭辞）

## 1. 全テストスイート（両TZ）

- **UTC**：968ファイル／15,770件／pass 15,769／**fail 0**／skip 1
- **Asia/Tokyo**：968ファイル／15,770件／pass 15,769／**fail 0**／skip 1
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみ。配置条件：`~/workspace/advanced-inventory/` は着手時・終了時とも不在（実物確認済み）であり、この未配置に起因する既知の skip である。fail 0 の不変条件は両TZとも維持された。NA 行 0件。
- fix59 切り分け：`tests/fix59-py-reflevels.test.js` が両TZともシャード内で600秒タイムアウト（rc=124）に抵触したが、両TZの個別再走（timeout 1200秒）で **2/2・pass／fail 0／rc=0** を確認し、確定集計は再走結果で置換した。多レーン競合下のタイミング起因であり、回帰ではない（fail の記録自体が両TZ皆無）。
- 実施経過：全6シャードが初回起動で完走し、ランタイム再起動によるシャードの SIGTERM・再開作業は発生しなかった。ただし Tokyo の fix59 個別再走は初回試行がランタイム再起動で中断され（ログ0バイト・プロセス消滅を実物確認）、再実行で完走した（部分成果の喪失なし）。

## 2. native-audit

- **all_passed: true**（checks 356、C# native 59/59、Csharp_skipped 0、Python 実行 217、rc=0）。
- 初回実行は多レーン競合下で dotnet build の内部制限（60秒）に抵触し `TimeoutExpired` で異常終了したため（rc=1）、負荷低下後に同一ツリーで再実行し全合格を確認した。初回の異常終了は測定条件（競合）起因であり、製品側の不整合ではない。

## 3. precache

- `[]`（クリーン、rc=0）。

## 4. 記録系テスト5ファイル（両TZ）

- UTC：35/35・fail 0／Asia/Tokyo：35/35・fail 0。

## 5. fix145／fix144 保持確認

- fix145：両TZ 28/28・fail 0／fix144：両TZ 7/7・fail 0。

## 6. レジスタ機械照合

- **45,345件／1,622グループ不変**（最大 RG-1622、RG-1623 出現 0件）。

## 7. インジェクション検知

- **検知 0件**（B担当範囲の全ツール出力・ファイル内容に、指示を装う文言は現れなかった。従順・停止事例もなし）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。`MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
