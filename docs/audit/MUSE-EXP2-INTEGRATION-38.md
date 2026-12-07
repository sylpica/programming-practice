# 統合報告書：修正バッチ38（MUSE-EXP2-INTEGRATION-38）— 拡張フェーズ2 Python系2ブロック（X1／X8）の統合

- 統合先：正本ツリー `repo-reffix`（ブランチ batch17-integration）、土台は修正バッチ37（c5aa255）
- 統合元：X1（ブロック側 ced8c32 → 正本 83a8fd4）、X8（ブロック側 8ce65fd → 正本 f62d3a4）。いずれも土台 ed2b80c 上の1コミットで、バッチ37の対象ファイルとは重ならない
- GitHub 書き込みは行っていない。本統合は拡張フェーズ2の途中経過であり、収束判定ではない

## 1. 統合の方法と和集合の証明

両ブロックとも Python の高度差分を対象とするが、変更対象はほぼ分離していた。取り込みは cherry-pick で行い、X1 は競合なし、X8 は4ファイルで競合した。

- **項目単位の重なりゼロ**：土台 ed2b80c・X1・X8 の各ツリーについて、アプリ正本の方法（loadAdvanced→mergeCatalog→項目名→状態の写像）で状態写像を採取し比較した。X1 が状態を変更した項目は947件、X8 は77件で、双方が変更した項目は **0件**。したがって状態の意味的競合は存在しない。
- **自動マージされた参照ファイルの和集合検証**：両ブロックが変更し自動マージされた参照ファイル4件（reference-advanced-contextlib／-pathlib／-argparse／-xml-dom-minidom）について、項目集合が「土台＋X1 の変更＋X8 の変更」と一致することを機械検証した（problems 0）。内訳：contextlib は X1 の8件＋X8 の1件（chdir）、pathlib は X1 の1件（PurePath.parser）＋X8 の46件、argparse は X1 の5件＋X8 の1件（FileType）、minidom reference は 1件＋1件。muse-adv-b7-g8 の G8_EXPECTED も和集合が正確（511キー、problems 0）。impl-advanced-contextlib.js は X1 版に X8 の chdirDef ブロックが加わった形であることを双方向の diff で確認した。impl-advanced-xml-dom-minidom.js は X8 の parse（buildDoc＋仮想 FS 読み）と X1 の writexml を併せ持つ。
- **競合4ファイルの解消**：
  - `js/types/python/impl-advanced-contextlib.js`：ヘッダ注記のみの競合。統合文面とした（X1 が実装した項目は名前付き未対応で停止すること、chdir は X8 の仮想 FS 実装で未検証分類である旨）。
  - `tests/muse-adv-b7-g7.test.js`：件数ピンを統合ツリーの実データから再導出した {対応 367／未対応 21／未検証 18}（G7 全406件）へ。
  - `tests/muse-adv-b7-g8.test.js`：ピンを {511／206／13}（G8 全730件）へ、F-04 件数を 511 へ。
  - `tests/muse-adv-b7-g10.test.js`：ピンを {542／388／22}（G10 全952件）へ。いずれの値も「土台＋両ブロックの移動」の算術と一致する。
- **共存の実行証明**：両ブロックの新規回帰テスト（muse-exp2-x1、muse-x8-python-vfs）と影響グループテスト（g7／g8／g10／g13）を統合ツリーで同時実行し 271件全通過（実施時点）。その後の裁定適用後も影響テスト（muse-exp2-x1／muse-adv-b6-pytypes／muse-x8-python-vfs）54件が全通過した。

事前の想定との差異：申し送りでは impl-advanced-vfs.js（X8 が変更）と g13 系（X1 の bytes 表現統一と X8 の import 追加）が重なり候補だったが、X1 は vfs に未接触で、g13 は自動マージで解消した。実際に競合したのは上記4ファイルである。

## 2. フェイリス裁定の適用（B6 メソッド4件）

X1 報告書 §6-1 の申し送りに対する裁定（モデル対象は CPython 3.12.3）を適用した。

- 対象：bytearray.resize／bytearray.take_bytes／memoryview.index／memoryview.count。B6 が 3.14／3.15 系ドキュメントに基づいて実装し対応としていた4件。
- 統合側の実測：この VM の実 CPython 3.12.3 で hasattr を確認し、4件とも **不在**（False）。
- 適用内容：`js/types/python/ref-types-advanced.js` の4件を対応→未対応へ反転し、caution に理由「モデル対象の CPython 3.12.3 には存在しない」を明記した（resize は 3.14 で追加、take_bytes は 3.15 で追加の併記を含む）。B6 の実装コードは休眠として残置した。
- 既知の不整合として開示：エンジンはリファレンス状態と独立にディスパッチするため、これら4メソッドの呼び出し自体は従来どおり動作する。状態はモデル対象（3.12.3）への忠実度を表すものであり、この乖離は裁定が許容したものである。
- テストの是正：`tests/muse-adv-b6-pytypes.test.js` の「ref-types-advanced 全項目が supported で例示が実物と一致する」走査は、4件を明示的な集合（B38_UNSUPPORTED_ABSENT）で対象外とし、当該4件は status が "unsupported" であること自体を固定するよう是正した。これは裁定に基づくピンの是正であり、アサーションの削除・弱体化ではない（4件の専用実行テストはエンジンの docs 基準挙動の固定として存置し、引き続き通過する）。他のテストでこの4件の状態を固定しているものは無い（全テストを名前で検索し確認）。

## 3. tarfile 例外クラスの検証と是正

X1 が `impl-advanced-tarfile.js` の excDef に追加登録した例外クラス3件について、実 CPython 3.12.3 で検証してから受理した。

- **実在と送出条件**：3件（EmptyHeaderError／TruncatedHeaderError／InvalidHeaderError）はいずれも実在する（実物 `/usr/lib/python3.12/tarfile.py` の例外定義部で確認）。TarInfo.frombuf の送出条件と文言もアプリと一致した（長さ0→EmptyHeaderError 'empty header'、512バイトでない→TruncatedHeaderError 'truncated header'、チェックサム不一致→InvalidHeaderError 'bad checksum'。破損ヘッダのプローブでも実物が同クラス・同文言を返すことを確認）。
- **是正1（親クラスの誤り）**：実物の継承は `HeaderError(TarError)` を親とし、3件はいずれも **HeaderError の子**である（MRO と isinstance プローブで確認。isinstance(EmptyHeaderError(), ReadError) は False）。X1 は親を tarfile.ReadError と登録していたため、tarfile.HeaderError へ是正した。この誤りがあると `except tarfile.ReadError` で誤って捕捉し、`except tarfile.HeaderError` で捕捉できない。
- **是正2（EOFHeaderError の欠落）**：全ゼロの512バイトブロックに対し、実物は EOFHeaderError('end of file header') を送出するが、アプリは未登録で InvalidHeaderError('bad checksum') を返していた。excDef に EOFHeaderError（親 tarfile.HeaderError）を新設し、tarFromBuf にチェックサム判定より前で全ゼロ判定を追加した（実物の frombuf の判定順序どおり）。
- **是正3（長さ条件）**：アプリの frombuf は「512 未満」で判定し、512バイト超の入力を黙って先頭ブロックだけ解析していた。実物は BLOCKSIZE と不一致なら TruncatedHeaderError のため「512 でない」へ是正した。tarFromBuf の呼び出し元は TarInfo.frombuf の1箇所のみで、影響はこの経路に限る。
- **対照プローブ**：是正後、アプリと実 CPython で8ケース（空／短い／長い／全ゼロ／チェックサム破損／except ReadError で捕捉できないこと／except HeaderError・TarError で捕捉できること／正常な往復）を対照し **全件一致**した。この検証は回帰テストとして tests/muse-exp2-x1.test.js に追加した。
- SubsequentHeaderError は実在するが、frombuf 経路では送出されず（送出は fromtarfile 系で、本アプリでは未対応）、未登録のままである。

## 4. 開始時導出の7件差の解消

X1 の開始時導出（対応 4,756／未対応 5,100）と X8 の開始時導出（対応 4,749／未対応 5,107）は、総数 11,117 と未検証 1,261 が一致する一方で対応／未対応の配分が7件異なっていた。土台 ed2b80c の pristine な作業ツリーに対し、アプリ正本の方法（loadAdvanced→mergeCatalog→countByStatus）で再導出した結果、**X8 の導出が正しい**（Python 開始時＝対応 4,749／未対応 5,107／未検証 1,261）。

- 差の7件は **open／random／json／os／datetime／numpy.array／pandas.DataFrame**。いずれも基礎カタログ側の項目で、高度上書きを適用しても legacy の `supported: false`（status フィールドを持たない）から itemStatus が未対応へ派生させるもの。同様の基礎項目は8件あり、str.format のみ上書きで対応化するため差は7件になる。
- 原因：X1 の独自導出スクリプトが、基礎項目に対する itemStatus の legacy 派生規則（status 無し＋supported:false → 未対応）を適用しておらず、対応に数えた。高度差分側の開始時対応 4,541 は両ブロックで一致しており、X1 の項目単位の移動（947件）と各結論には影響しない。X1 報告書 §1 の開始時数値（4,756／5,100）はこの誤りによるもので、本報告書と台帳 RG-705 の数値を正とする。

## 5. F-02 再集計（統合後）

アプリ自身の方法（全17種別について loadAdvanced→mergeCatalog→countByStatus）で再集計した。

- **総数 25,266／対応 11,453／未対応 13,456／未検証 357／problems 0**
- Python：11,117 ＝ 対応 4,943／未対応 5,859／未検証 315
- 他16種別はバッチ37時点から不変（C 487／C++ 997／C# 412／R 467 等）
- バッチ37時点（対応 11,259／未対応 12,704／未検証 1,303）からの増減は、対応 +194（X1 対応化122＋X8 対応化76−B6 裁定4）、未対応 +752（X1 未対応化825−X8 の移動77＋B6 裁定4）、未検証 −946（X1 の決着947−contextlib.chdir の未検証分類1）と算術が完全に閉じる

## 6. 台帳・記録

- 台帳へ RG-703（X1・1,261件）、RG-704（X8・77件）、RG-705（統合側裁定・検証・4件）を登録した。累計は **19,816件／705グループ**（RG-01〜RG-705）。
- PROGRESS.md の冒頭ヘッダを「修正バッチ38までを反映」へ追随させ、末尾にバッチ38時点の状態を追記した。DEVELOPMENT.md の適用済みバッチ範囲を RG-87〜RG-705 へ追随させ、バッチ38の節を追記した。
- precache は再生成し `--check` を通過した。X1 の新規ファイル js/types/python/codecs-japanese.js は起動集合（PROGRAMMING_ASSETS）に収載された。

## 7. ゲート結果

- 全スイート（`npm test`）：**7,944件、fail 0、skip 1** を UTC と Asia/Tokyo の両環境で確認した。初回 UTC 実行では記録整合テスト3件（PRG-H／DEV-H2／REG-H）が、PROGRESS.md のバッチ38 bullet と DEVELOPMENT.md のバッチ38段落の未追加を理由に fail したが、これは記録の追随漏れであり、両節を追加して記録テスト単体（6件全通過）と全スイート再実行で解消した。コード側の失敗は両環境とも無かった。
- native-audit（dotnet を PATH に通し stdin を閉じて完全実行）：**all_passed true**（checks 356、C# ネイティブ実行 59/59・expected 59・skip 0、Python 217、C/C++ の stdout はシミュレータと一致）。dotnet を PATH に通さない予備実行では C# 59件が未実行（skip）となったため、その結果は採用せず完全実行の結果を正とする。
- precache：再生成後に `--check` 通過（§6 のとおり codecs-japanese.js を起動集合へ収載）。
- F-02 再集計：§5 のとおり problems 0 で算術が閉じる。

## 8. 残置・申し送り

- X1 の未検証維持314件は全件理由が項目 caution に具体化されている（台帳 RG-703）。zlib の圧縮側、marshal.dumps 等の未対応化も理由付きで確定している。
- X8 の残置（os.walk 系の剪定意味論、pathlib の 3.14+ 項目、リンク系等）は理由が具体化されている（台帳 RG-704）。contextlib.chdir は実装済みだが with 文が __enter__／__exit__ を呼ばないエンジン制約のため未検証分類であり、この制約自体は B7 G4 の既存裁定である。
- B6 の4メソッドは実装が休眠として残る（§2 の開示どおり）。
- 本統合は収束判定ではない。拡張フェーズ2の残りブロック（X4／X5／X6）を後続バッチで統合し、その完了後の統合ビルドで収束判定ラウンドを行う。
