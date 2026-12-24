/* 高度モード B7 G10：email.encoders のリファレンス差分（4件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.encoders.encode_7or8bit",
  "category": "標準ライブラリ",
  "syntax": "email.encoders.encode_7or8bit()",
  "description": "メッセージ本文をそのままにし、Content-Transfer-Encoding ヘッダを 7bit または 8bit に設定する（本文の内容に応じて選ばれる）。",
  "example": "import email.encoders",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.encoders.html#email.encoders.encode_7or8bit"
 },
 {
  "name": "email.encoders.encode_base64",
  "category": "標準ライブラリ",
  "syntax": "email.encoders.encode_base64()",
  "description": "メッセージ本文を Base64 でエンコーディングし、Content-Transfer-Encoding ヘッダを base64 に設定する。",
  "example": "import email.encoders",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.encoders.html#email.encoders.encode_base64"
 },
 {
  "name": "email.encoders.encode_noop",
  "category": "標準ライブラリ",
  "syntax": "email.encoders.encode_noop()",
  "description": "何もしないエンコーダ。本文もヘッダも変更しない。",
  "example": "import email.encoders",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.encoders.html#email.encoders.encode_noop"
 },
 {
  "name": "email.encoders.encode_quopri",
  "category": "標準ライブラリ",
  "syntax": "email.encoders.encode_quopri()",
  "description": "メッセージ本文を quoted-printable でエンコーディングし、Content-Transfer-Encoding ヘッダを quoted-printable に設定する。",
  "example": "import email.encoders",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.encoders.html#email.encoders.encode_quopri"
 }
];
