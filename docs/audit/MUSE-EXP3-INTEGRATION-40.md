# MUSE-EXP3-INTEGRATION-40：拡張フェーズ3 統合バッチ1（Python Y4）報告書

- 実施日：2026-11-20
- 対象：拡張フェーズ3のブロック Y4（Python 深部再棚卸し、報告書 `docs/audit/EXP3-Y4.md`）の正本ツリーへの統合、および統合側裁定の欠陥修正（RG-705 解消／wave.WAVE_FORMAT_IEEE_FLOAT 不在反転／enum 名指し停止化）
- 正本ツリー：`repo-reffix`（ブランチ batch17-integration）。土台は修正バッチ39 の 6a12e5c
- 本統合は拡張フェーズ3の途中経過であり、収束判定ではない（収束判定は拡張フェーズ3の全統合後の統合ビルドで行う）

## 1. 取り込み方法と和集合の証明

- Y4 は土台 6a12e5c のブロック側コピー（`work/exp3-y4/`）で実施され1コミット（f4c42dc）。統合側へ cherry-pick（--no-commit）で取り込み、統合側の裁定修正・記録編集・precache 再生成と合わせて1コミット（修正バッチ40）へまとめた。
- 土台が同一のため競合は発生しなかった。取り込み後の差分統計（46ファイル、追加 30,659／削除 478）がブロック側の差分統計と完全一致し、取り込みが和集合であることを証明した。
- Y4 の変更は Python 種別ファイル（impl／reference）とテスト・報告書に閉じており、台帳・PROGRESS・DEVELOPMENT・precache には触れていない。

## 2. 統合側裁定・修正（RG-710）

### 2.1 RG-705 の解消（bytearray.resize／bytearray.take_bytes／memoryview.index／memoryview.count）

- バッチ38でリファレンス状態を未対応へ反転した4件は、ディスパッチが状態を見ないため実行されていた。Y4 の実測（報告書 §2）で memoryview.index（実在要素に ValueError）と memoryview.count（2であるべきところ 0）の誤答が確定しており、統合側でも同一コードで再実測して同じ結果を確認した。
- 修正は最も狭く一貫した方法とした。bytearray 側は `js/types/python/engine.js` の callBytesMethod 入口に、引数の確定性に依存しない名指し停止を2件入れた。memoryview 側は callMethod の memoryview 分岐で count／index ケースの先頭に名指し停止を入れた。停止文面はいずれも項目固有（「モデル対象の CPython 3.12.3 には存在しない」＋追加バージョン）で、既存の名指し停止（unsupportedFn）と同じ「未対応」種別・文面構成に寄せた。B6 の docs 基準実装は休眠としてコード内に残置した（バッチ38の方針を維持）。
- 対照確認：bytes.index／count、list.index、str.index、bytearray.append、memoryview.tolist／tobytes は従来どおり動作する。
- 既存ピンの扱い：`tests/muse-adv-b6-pytypes.test.js` の当該4件の実行ピン（休眠実装の docs 基準挙動の固定）は、本裁定で役割を終えたため停止の固定へ置き換えた。アサーションの削除・緩和ではなく、裁定変更に伴う表明の置き換えである。新規回帰テスト `tests/muse-exp3-integration40.test.js` で4件とも「実行されず名指し停止になる」ことを固定した。

### 2.2 wave.WAVE_FORMAT_IEEE_FLOAT の不在反転

- Y4 報告書 §7-3 の申し送り。統合側で実 CPython 3.12.3 の不在を再実測した（hasattr は False。wave に実在する定数は WAVE_FORMAT_PCM と WAVE_FORMAT_EXTENSIBLE のみ）。
- Y4 の不在反転127件と同じ扱いとし、リファレンス（reference-advanced-wave.js）を未対応へ改め（理由を項目 caution に明記）、あわせて impl-advanced-wave.js の data 登録を外した。これにより属性アクセスは実物と同じく AttributeError（「モジュール「wave」には属性「WAVE_FORMAT_IEEE_FLOAT」はありません」）で止まる。
- 既存ピンの追随：G11 テストの件数ピン {対応 240／未対応 250／未検証 1}→{239／251／1}、期待出力表から当該項目を除去。Y4 テストの F-02 ピン {4,950／5,970／197}→{4,949／5,971／197}。

### 2.3 enum.member／nonmember／global_enum の名指し停止化

- Y4 報告書 §7-4 の観測（member／nonmember）を統合側で実測し、カタログ未対応のまま diag のみで包んだ値を返して実行されることを確認した（member(5) は 5 を表示して完走）。
- RG-705 と同族の不整合として、impl-advanced-enum.js の memberNonmember を名指し停止（unsupportedFn と同じ文面構成、理由はカタログ caution と同じ「メタクラスのフックが無く class 構文による Enum 定義は再現できない」）へ変更した。
- global_enum は申し送り対象外だったが、同じ登録ブロックで同一パターン（未対応＋diag のみで値を返す）だったため、同根の兄弟面としてあわせて名指し停止へ変更した。
- 対照確認：関数型 API（Enum('C', ['A', 'B'])）と FlagBoundary は従来どおり動作する。既存テストに当該3件の実行ピンは存在しなかった。

## 3. F-02 再導出（アプリ自身の方法）

- Python：開始時（6a12e5c）11,117 ＝ 対応 4,943／未対応 5,859／未検証 315 → Y4 統合で 4,950／5,970／197 → 統合側の wave 反転で **4,949／5,971／197**。Y4 の自己導出と一致し、裁定分（対応 −1／未対応 ＋1）で算術が閉じる。
- 全体：総数 30,169（不変）＝ 対応 11,540→**11,546**（＋6 ＝ Y4 純増7 − wave 1）／未対応 18,282→**18,394**（＋112 ＝ Y4 の111 ＋ wave 1）／未検証 347→**229**（−118）。problems 0。

## 4. ゲート

- 全スイート `npm test`：UTC／Asia/Tokyo の両環境で fail 0（テスト総数 8,035）。
  初回 UTC 実行では batch9-docs PRG-5 が1件失敗した。これは PROGRESS.md の最新
  「現在の状態」bullet を照合するテストのピンが修正バッチ21のままで、本バッチで
  新しい bullet（修正バッチ40 時点）を追加したことに追従していなかったためである。
  テスト自身の規約どおりピンを修正バッチ40へ追従させ（数値列は基礎側実測
  全16種類／112教材／1,407リファレンス（対応1,332／参照専用75）／用語集140件と
  一致）、再実行で両環境とも全通過を確認した。アプリ本体の回帰ではない。
- native-audit：all_passed。
- precache：再生成し `node scripts/precache.mjs --check` を通過（全ファイル変更の後に実施）。
