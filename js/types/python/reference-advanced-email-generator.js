/* 高度モード B7 G10：email.generator のリファレンス差分（9件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.generator.BytesGenerator",
  "category": "標準ライブラリ",
  "syntax": "email.generator.BytesGenerator",
  "description": "Message オブジェクトツリーのバイト列版を生成するクラス。基底の Generator と機能は同じだが、出力が文字列ではなくバイト列になる。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.BytesGenerator"
 },
 {
  "name": "email.generator.BytesGenerator.clone",
  "category": "標準ライブラリ",
  "syntax": "email.generator.BytesGenerator.clone()",
  "description": "まったく同じオプションでこのジェネレータの複製を作り、出力先だけを指定したファイルへ替える。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.BytesGenerator.clone"
 },
 {
  "name": "email.generator.BytesGenerator.flatten",
  "category": "標準ライブラリ",
  "syntax": "email.generator.BytesGenerator.flatten()",
  "description": "msg を根とするメッセージオブジェクトツリーを、生成時に指定した出力ファイルへ書き出す。unixfrom を真にすると Unix From_ ヘッダを強制的に付ける。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.BytesGenerator.flatten"
 },
 {
  "name": "email.generator.BytesGenerator.write",
  "category": "標準ライブラリ",
  "syntax": "email.generator.BytesGenerator.write()",
  "description": "文字列を受け取り、出力先へバイト列として書き込む（内部で使われる書き込みメソッド）。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.BytesGenerator.write"
 },
 {
  "name": "email.generator.DecodedGenerator",
  "category": "標準ライブラリ",
  "syntax": "email.generator.DecodedGenerator",
  "description": "メッセージのテキスト表現を生成するクラス。Generator と同様だが、テキストでないパートは書式文字列による表現へ置き換えられる。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.DecodedGenerator"
 },
 {
  "name": "email.generator.Generator",
  "category": "標準ライブラリ",
  "syntax": "email.generator.Generator",
  "description": "Message オブジェクトツリーから出力を生成する基底クラス。メッセージを指定したファイルオブジェクトへプレーンテキストとして書き出す。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.Generator"
 },
 {
  "name": "email.generator.Generator.clone",
  "category": "標準ライブラリ",
  "syntax": "email.generator.Generator.clone()",
  "description": "まったく同じオプションでこのジェネレータの複製を作り、出力先だけを指定したファイルへ替える。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.Generator.clone"
 },
 {
  "name": "email.generator.Generator.flatten",
  "category": "標準ライブラリ",
  "syntax": "email.generator.Generator.flatten()",
  "description": "msg を根とするメッセージオブジェクトツリーを、生成時に指定した出力ファイルへ書き出す。unixfrom を真にすると Unix From_ ヘッダを強制的に付ける。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.Generator.flatten"
 },
 {
  "name": "email.generator.Generator.write",
  "category": "標準ライブラリ",
  "syntax": "email.generator.Generator.write()",
  "description": "文字列を出力先へ書き込む（内部で使われる書き込みメソッド）。",
  "example": "import email.generator",
  "caution": "メッセージの平坦化・書き出しは出力路と一体で再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.generator.html#email.generator.Generator.write"
 }
];
