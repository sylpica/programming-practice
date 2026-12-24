/* 高度モード B7 G10：email.contentmanager のリファレンス差分（8件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.contentmanager.ContentManager",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.ContentManager",
  "description": "コンテンツの取得・設定ハンドラの登録表を保持し、型に応じたハンドラへ処理を委譲するコンテンツマネージャのクラス。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.ContentManager"
 },
 {
  "name": "email.contentmanager.ContentManager.add_get_handler",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.ContentManager.add_get_handler()",
  "description": "コンテンツ取得用ハンドラを、キー（MIMEタイプなど）に対応付けて登録する。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.ContentManager.add_get_handler"
 },
 {
  "name": "email.contentmanager.ContentManager.add_set_handler",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.ContentManager.add_set_handler()",
  "description": "コンテンツ設定用ハンドラを、型キーに対応付けて登録する。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.ContentManager.add_set_handler"
 },
 {
  "name": "email.contentmanager.ContentManager.get_content",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.ContentManager.get_content()",
  "description": "登録された取得ハンドラを使い、メッセージからコンテンツを取り出す。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.ContentManager.get_content"
 },
 {
  "name": "email.contentmanager.ContentManager.set_content",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.ContentManager.set_content()",
  "description": "登録された設定ハンドラを使い、オブジェクトをメッセージのコンテンツとして設定する。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.ContentManager.set_content"
 },
 {
  "name": "email.contentmanager.get_content",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.get_content()",
  "description": "コンテンツマネージャに登録された取得ハンドラを介して、メッセージからコンテンツを取り出すモジュールレベルの関数（raw_data_manager の get_content に対応する入口）。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.get_content"
 },
 {
  "name": "email.contentmanager.raw_data_manager",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.raw_data_manager",
  "description": "生データ用のコンテンツマネージャ（ContentManager のインスタンス）。EmailMessage の get_content／set_content の既定の処理を担う。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.raw_data_manager"
 },
 {
  "name": "email.contentmanager.set_content",
  "category": "標準ライブラリ",
  "syntax": "email.contentmanager.set_content()",
  "description": "コンテンツマネージャに登録された設定ハンドラを介して、オブジェクトをメッセージのコンテンツとして設定するモジュールレベルの関数（raw_data_manager の set_content に対応する入口）。",
  "example": "import email.contentmanager",
  "caution": "コンテンツマネージャのハンドラ登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.contentmanager.html#email.contentmanager.set_content"
 }
];
