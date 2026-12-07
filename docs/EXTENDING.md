# 言語・ツールの追加

## モジュール契約

`js/types/<id>/index.js` から `definition` をexportします。コアUIは種類名による条件分岐を持たず、定義の能力を読み取ります。

```js
export const definition = {
  id: "sample",
  name: "表示名",
  extensions: [".sample", ".txt"],
  syntax: { name: "構文名", caseSensitive: true, lineComment: "#" },
  reference: [
    {
      name: "print",
      category: "出力",
      syntax: "print(value)",
      description: "説明",
      example: "print(1)",
      caution: "注意",
      supported: true,
      returns: "戻り値の説明",
      source: "https://一次資料のURL",
    },
  ],
  templates: [
    {
      id: "sample-basic",
      title: "基礎",
      level: "基礎", // 基礎 / 実践 / 応用
      code: "...",
      intro: "解説",
      refs: ["print"],
    },
  ],
  glossary: [["用語", "意味"]],
  model: {
    kind: "json",
    title: "モデル",
    hint: "編集方法",
    defaults: { variables: {} },
  },
  semantics: {
    description: "意味論",
    support: "対応範囲・未対応・未確認",
    sources: [{ title: "一次資料", url: "https://..." }],
  },
  scan(code) {
    return ["使用項目の名前"];
  },
  async simulate(code, model, limits) {
    return { paths: [], truncated: false };
  },
};
```

`js/types/registry.js` のimportと配列に登録し、`node scripts/build-ref-levels.mjs` でリファレンスのレベル表（`js/core/ref-levels-data.js`）を再生成してから、`node scripts/precache.mjs` でオフライン一覧を更新します。レベル表の再生成を省くと、新しい種類のリファレンス項目がすべてレベル3扱いになり、既定のレベル1表示では「該当する項目はありません。」（0件）になってしまいます（修正バッチ53・XPLAT-10）。登録時に必須項目とidの重複を検証します。

## 共通の結果

```js
{
  paths: [{
    id: 0, // 出現順で安定したID。ソートと選択の保持に使用
    trace: [{ line: 3, nodeId: 'action-2', text: '説明', kind: 'step', refs: ['print'] }],
    outputs: [{ channel: 'stdout', text: '出力', line: 3 }],
    groups: [{ title: '終了時のモデル状態', entries: [['名前', '表示文字列']] }],
    error: { line: 3, message: '原因', category: 'エラー種別' } // 任意
  }],
  error: { line: 1, message: '構文エラー等' }, // 解析そのものが失敗した場合だけ
  truncated: false,
  limits: { paths: 2000 },
  reasons: []
}
```

- 行番号は元ソースの1始まり。繰り返し文・重複文字列でも文字列検索で対応付けないでください。
- `nodeId` はアクション編集プラグインが提供する任意の識別子です。
- `trace.refs` はその手順で実際に評価した項目を出現順に入れます。未選択分岐の項目を混ぜません。
- `groups.entries` は変数・メモリ・モデル状態などを表示文字列へ整形したものです。コアUIは各言語の型を推定しません。
- 未確定値は `core/contract.js` の `unknown(source, id)` を使えます。固定の外部状態のIDと、呼び出すたびに変わる入力のIDを区別してください。
- 用語集（`glossary`）には中核語「未確定（値）」を必ず定義してください。これは全種類共通の実質契約です（G-N6。テスト `muse-fix-gloss` が全種類の用語集に当該項目があることを担保します）。定義は、値を仮定して作らず未確定のまま扱い到達可能な分岐をすべて表示する、というモデル記述と表示層の説明に一致させてください。この義務は従来この文書に未記載でした（収束ラウンド第4試行 XPLAT レーンの観察に基づき、修正バッチ47で追記）。
- 対応外・未確認・未定義動作は明示して停止し、後続の確定結果を生成しません。

## 再利用できる基盤

- `core/script.js`：字句・式・ブロックの構文解析、制御フローの実行、スコープ、予算管理。各モジュールの意味論フックで演算・入出力・メモリを定義します。
- `core/conditions.js`：未確定条件の論理積・論理和・等値／不等値・線形式の制約。一般的な定理証明器ではないため、対応外の比較は停止します。
- `core/data.js`：位置情報付きJSON解析。JSON構造からアクションの元行を対応付けます。
- `core/actions.js`：平坦なアクション列からIf / Else / End、ループのASTを生成します。
- `core/action-editor.js`：パレットの定義から追加・編集・上下移動・削除を行う編集画面を作ります。`editor.mount()` を定義に指定します。
- `core/c-family.js`：C系の構文を共有し、C/C++の未定義動作とC#の例外・オーバーフローを分けます。意味論をJavaScriptの挙動で代用しません。
- `types/shell/model.js` と `runtime.js`：cmd／PowerShell用のモデルFSと実行予算のアダプター。種類ごとのパーサ・意味論をコアUIへ追加せず実装します。
- VBA、Python、ImageJは独立した既存エンジンをアダプターで共通結果へ変換します。
- `worker.js`：種類のidで該当するsimulateを実行します。コアUIはWorkerを2.5秒で終了できます。

## 制限と試験

上限は共通契約の2,000パスを超えないようにしてください。探索回数と総時間にも制限を付けます。上限時は `truncated` と理由を返し、継続中のループを「完了」としないでください。

最低限、通常例・型／境界・未知条件・エラー行・対応外・大きい入力・拡張子・ブラウザ切替・保存復元・オフラインを試験します。新しいエンジンに応じた一次資料と独立した期待値を追加してください。

## 本体の保存状態

各種類の下書きはidで分離します。テンプレートには任意の `model` を指定でき、そのテンプレートを読み込んだときだけ初期モデルを切り替えます。表示中のモデルは自動で実環境から取得しません。

## 練習テンプレートの段階と入口

本体は練習モードのみです。テンプレート集のカードは、練習画面へ移ってそのコードを読み込む入口です。対象17種類では最低6件とし、基礎・実践・応用を含めます。現在の全112件の内訳は `docs/audit/REQUIREMENTS.md` に記録しています。応用も実装済みの部分集合内で構成し、未対応APIを実行できる教材に見せないでください。

`level` は定義データです。教材が増えた種類は `additional-templates.js` 等へデータを分離し、種類モジュールから取り込めます。コアUIに種類別の分岐を追加する必要はありません。モデルの起動イベント等が前提になる教材は `model` も明示し、ほかのテンプレートから選び直しても正しい前提で練習できるようにします。期待出力・状態のfixtureと、カード選択→画面遷移→コード全文一致の操作試験も更新してください。

契約試験の数値基準は、各種類でテンプレート6件以上（基礎・実践・応用を各1件以上）、リファレンス7件以上、意味論の一次資料1件以上です。種類数そのものはregistryから取得する契約試験もありますが、絶対件数を固定した試験も存在します。種類を追加したときは、下記「固定件数を持つ試験の更新」を必ず実施してください（書き換えずに済むわけではありません。第28試行 XPLAT-R29-01 で実測）。

## 固定件数を持つ試験の更新（種類追加時に必須）

種類を1つ追加すると、生成物側（registry登録＋レベル表再生成＋precache再生成）は設計どおり機能しますが、絶対件数を固定した次の8テストファイル・計10件のテストが失敗します（第28試行でダミー種類 `dummyxplat` を手順どおり追加して実測：L1 合計 1,407→1,415、F-02 総数 30,223→30,231 等）。追加した種類の実数に合わせて、各ファイルの固定値を更新してください。

| テストファイル | 失敗件数 | 固定されている値の例 |
|---|---|---|
| `tests/muse-fix-gloss.test.js` | 2 | `definitions.length == 16`、用語集の種類別件数マップ＋合計140 |
| `tests/muse-batch52-mode-levels.test.js` | 2 | L1 合計 1,407、F-02 総数 30,223、「全17種」前提 |
| `tests/muse-add-pseudo.test.js` | 1 | `definitions.length == 16` |
| `tests/muse-fix-batch9-pseudo-ui.test.js` | 1 | `definitions.length == 16` |
| `tests/conv-r8-xdata.test.js` | 1 | カタログ総数（F-02 総数 30,223 等） |
| `tests/conv-r9-xdata.test.js` | 1 | カタログ総数（F-02 総数 30,223 等） |
| `tests/muse-fix-batch4-docs.test.js` | 1 | リファレンス総数 1,407 等 |
| `tests/muse-fix-r22-ui.test.js` | 1 | リファレンス総数 1,407 等 |
| **合計** | **10** | |

あわせて、README／PROGRESS 等にある現行の件数表示（種類数、テンプレート件数、リファレンス総数等）も追加時に陳腐化するため、実数に合わせて更新してください。対照として、registry駆動の契約系（例：`tests/audit.test.js`、`tests/conv-r10-xplat-fix.test.js`）は種類追加後もそのまま合格します。
