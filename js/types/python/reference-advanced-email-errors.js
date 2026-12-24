/* 高度モード B7 G10：email.errors のリファレンス差分（20件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.errors.BoundaryError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.BoundaryError",
  "description": "終了境界（ターミネーティングバウンダリ）が見つからなかったことを表す例外。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.BoundaryError"
 },
 {
  "name": "email.errors.CloseBoundaryNotFoundDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.CloseBoundaryNotFoundDefect",
  "description": "開始境界は見つかったが、対応する終了境界が見つからなかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.CloseBoundaryNotFoundDefect"
 },
 {
  "name": "email.errors.FirstHeaderLineIsContinuationDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.FirstHeaderLineIsContinuationDefect",
  "description": "メッセージの最初のヘッダ行が継続行だったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.FirstHeaderLineIsContinuationDefect"
 },
 {
  "name": "email.errors.HeaderDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.HeaderDefect",
  "description": "ヘッダに関する欠陥（defect）の基底クラス。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.HeaderDefect"
 },
 {
  "name": "email.errors.HeaderParseError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.HeaderParseError",
  "description": "ヘッダの解析中のエラーを表す例外。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.HeaderParseError"
 },
 {
  "name": "email.errors.HeaderWriteError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.HeaderWriteError",
  "description": "ヘッダの書き出し中のエラーを表す例外。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.HeaderWriteError"
 },
 {
  "name": "email.errors.InvalidBase64CharactersDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.InvalidBase64CharactersDefect",
  "description": "Base64 エンコードされた列に Base64 アルファベット以外の文字が含まれていたことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.InvalidBase64CharactersDefect"
 },
 {
  "name": "email.errors.InvalidBase64LengthDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.InvalidBase64LengthDefect",
  "description": "Base64 エンコードされた列の長さが不正（4で割って1余る長さ）だったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.InvalidBase64LengthDefect"
 },
 {
  "name": "email.errors.InvalidBase64PaddingDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.InvalidBase64PaddingDefect",
  "description": "Base64 エンコードされた列の長さが不正確だったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.InvalidBase64PaddingDefect"
 },
 {
  "name": "email.errors.InvalidDateDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.InvalidDateDefect",
  "description": "ヘッダの日付が解析できない、または不正であることを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.InvalidDateDefect"
 },
 {
  "name": "email.errors.MalformedHeaderDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MalformedHeaderDefect",
  "description": "空白行より前に、先頭に空白が無くコロンも無い行が見つかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MalformedHeaderDefect"
 },
 {
  "name": "email.errors.MessageDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MessageDefect",
  "description": "メッセージに関する欠陥（defect）の基底クラス。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MessageDefect"
 },
 {
  "name": "email.errors.MessageError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MessageError",
  "description": "email パッケージのエラーの基底クラス。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MessageError"
 },
 {
  "name": "email.errors.MessageParseError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MessageParseError",
  "description": "メッセージ解析エラーの基底クラス。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MessageParseError"
 },
 {
  "name": "email.errors.MisplacedEnvelopeHeaderDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MisplacedEnvelopeHeaderDefect",
  "description": "ヘッダブロックの途中に Unix-from ヘッダが見つかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MisplacedEnvelopeHeaderDefect"
 },
 {
  "name": "email.errors.MissingHeaderBodySeparatorDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MissingHeaderBodySeparatorDefect",
  "description": "ヘッダと本文を区切る空行が見つからなかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MissingHeaderBodySeparatorDefect"
 },
 {
  "name": "email.errors.MultipartConversionError",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MultipartConversionError",
  "description": "マルチパートへの変換が禁止されていることを表す例外。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MultipartConversionError"
 },
 {
  "name": "email.errors.MultipartInvariantViolationDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.MultipartInvariantViolationDefect",
  "description": "マルチパートを名乗りながらサブパートが1つも見つからなかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.MultipartInvariantViolationDefect"
 },
 {
  "name": "email.errors.NoBoundaryInMultipartDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.NoBoundaryInMultipartDefect",
  "description": "マルチパートを名乗りながら boundary パラメータが無かったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.NoBoundaryInMultipartDefect"
 },
 {
  "name": "email.errors.StartBoundaryNotFoundDefect",
  "category": "標準ライブラリ",
  "syntax": "email.errors.StartBoundaryNotFoundDefect",
  "description": "宣言された開始境界が最後まで見つからなかったことを表す欠陥（defect）。",
  "example": "import email.errors",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.errors.html#email.errors.StartBoundaryNotFoundDefect"
 }
];
