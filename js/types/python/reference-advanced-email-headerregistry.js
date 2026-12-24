/* 高度モード B7 G10：email.headerregistry のリファレンス差分（41件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.headerregistry.Address",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address",
  "description": "メールアドレスを表すクラス。表示名・ユーザ名・ドメインを保持し、アドレス全体を構成する。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address"
 },
 {
  "name": "email.headerregistry.Address.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address.__str__()",
  "description": "アドレスの文字列表現を返す（表示名を含む形式）。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address.__str__"
 },
 {
  "name": "email.headerregistry.Address.addr_spec",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address.addr_spec",
  "description": "アドレスの addr_spec 部分（username@domain）を表すプロパティ。RFC 5322 の規則でクォートされるが、転送エンコーディングは施されない。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Address('Alice', 'alice', 'example.com').addr_spec)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address.addr_spec"
 },
 {
  "name": "email.headerregistry.Address.display_name",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address.display_name",
  "description": "アドレスの表示名を表すプロパティ。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Address('Alice', 'alice', 'example.com').display_name)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address.display_name"
 },
 {
  "name": "email.headerregistry.Address.domain",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address.domain",
  "description": "アドレスのドメイン部分を表すプロパティ。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Address('Alice', 'alice', 'example.com').domain)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address.domain"
 },
 {
  "name": "email.headerregistry.Address.username",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Address.username",
  "description": "アドレスのユーザ名（ローカルパート）を表すプロパティ。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Address('Alice', 'alice', 'example.com').username)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Address.username"
 },
 {
  "name": "email.headerregistry.AddressHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.AddressHeader",
  "description": "アドレスヘッダ（To や Cc など）を表すヘッダクラス。addresses や groups へのアクセスを提供する。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.AddressHeader"
 },
 {
  "name": "email.headerregistry.AddressHeader.addresses",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.AddressHeader.addresses",
  "description": "ヘッダに含まれるすべての Address オブジェクト（グループ内のものを含む）をタプルで返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.AddressHeader.addresses"
 },
 {
  "name": "email.headerregistry.AddressHeader.groups",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.AddressHeader.groups",
  "description": "ヘッダに含まれるすべての Group オブジェクトをタプルで返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.AddressHeader.groups"
 },
 {
  "name": "email.headerregistry.BaseHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.BaseHeader",
  "description": "メッセージヘッダの基底クラス。一般的な振る舞いを実装し、サブクラス向けの道具を提供する。サブクラスは parse クラスメソッドを定義しなければならない。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.BaseHeader"
 },
 {
  "name": "email.headerregistry.BaseHeader.defects",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.BaseHeader.defects",
  "description": "このヘッダの解析で見つかった欠陥（defect）のタプルを返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.BaseHeader.defects"
 },
 {
  "name": "email.headerregistry.BaseHeader.fold",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.BaseHeader.fold()",
  "description": "ポリシーに従ってヘッダを折り畳む。解析済み表現が、ポリシーで修正された RFC 5322 の規則に従って折り畳まれる。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.BaseHeader.fold"
 },
 {
  "name": "email.headerregistry.BaseHeader.max_count",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.BaseHeader.max_count",
  "description": "そのヘッダが1つのメッセージ内に現れることのできる最大数を表すクラス属性。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.BaseHeader.max_count"
 },
 {
  "name": "email.headerregistry.BaseHeader.name",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.BaseHeader.name",
  "description": "ヘッダ名を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.BaseHeader.name"
 },
 {
  "name": "email.headerregistry.ContentDispositionHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentDispositionHeader",
  "description": "Content-Disposition ヘッダを表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentDispositionHeader"
 },
 {
  "name": "email.headerregistry.ContentDispositionHeader.content_disposition",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentDispositionHeader.content_disposition",
  "description": "Content-Disposition の値（inline や attachment など）を返すプロパティ。無ければ None。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentDispositionHeader.content_disposition"
 },
 {
  "name": "email.headerregistry.ContentTransferEncodingHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTransferEncodingHeader",
  "description": "Content-Transfer-Encoding ヘッダを表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTransferEncodingHeader"
 },
 {
  "name": "email.headerregistry.ContentTransferEncodingHeader.cte",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTransferEncodingHeader.cte",
  "description": "Content-Transfer-Encoding の値（base64 や quoted-printable など）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTransferEncodingHeader.cte"
 },
 {
  "name": "email.headerregistry.ContentTypeHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTypeHeader",
  "description": "Content-Type ヘッダを表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTypeHeader"
 },
 {
  "name": "email.headerregistry.ContentTypeHeader.content_type",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTypeHeader.content_type",
  "description": "Content-Type の値（maintype/subtype の形式）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTypeHeader.content_type"
 },
 {
  "name": "email.headerregistry.ContentTypeHeader.maintype",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTypeHeader.maintype",
  "description": "Content-Type のメインタイプ（text や multipart など）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTypeHeader.maintype"
 },
 {
  "name": "email.headerregistry.ContentTypeHeader.subtype",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ContentTypeHeader.subtype",
  "description": "Content-Type のサブタイプ（plain や mixed など）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ContentTypeHeader.subtype"
 },
 {
  "name": "email.headerregistry.DateHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.DateHeader",
  "description": "値が単一のタイムスタンプからなるヘッダ（Date など）を表すヘッダクラス。datetime 属性を追加で提供する。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.DateHeader"
 },
 {
  "name": "email.headerregistry.DateHeader.datetime",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.DateHeader.datetime",
  "description": "ヘッダの日付を datetime オブジェクトで返すプロパティ。タイムゾーン情報を持つ aware な datetime になる場合がある。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.DateHeader.datetime"
 },
 {
  "name": "email.headerregistry.Group",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Group",
  "description": "アドレスのグループ（表示名とアドレスの集まり）を表すクラス。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Group"
 },
 {
  "name": "email.headerregistry.Group.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Group.__str__()",
  "description": "グループの文字列表現を返す。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Group.__str__"
 },
 {
  "name": "email.headerregistry.Group.addresses",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Group.addresses",
  "description": "グループに含まれる Address オブジェクトのタプルを返すプロパティ。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Group('Team', ()).addresses)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Group.addresses"
 },
 {
  "name": "email.headerregistry.Group.display_name",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.Group.display_name",
  "description": "グループの表示名を返すプロパティ。",
  "example": "import email.headerregistry\nprint(email.headerregistry.Group('Team', ()).display_name)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.Group.display_name"
 },
 {
  "name": "email.headerregistry.HeaderRegistry",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.HeaderRegistry",
  "description": "ヘッダファクトリ兼ヘッダ登録表のクラス。ヘッダ名ごとに、解析と表現を担う専用クラスを対応付ける。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.HeaderRegistry"
 },
 {
  "name": "email.headerregistry.HeaderRegistry.__call__",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.HeaderRegistry.__call__()",
  "description": "ヘッダ名と値からヘッダインスタンスを作る。値の解析と表現を担う専用クラスを生成して使う。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.HeaderRegistry.__call__"
 },
 {
  "name": "email.headerregistry.HeaderRegistry.__getitem__",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.HeaderRegistry.__getitem__()",
  "description": "ヘッダ名に対応するヘッダクラスを返す。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.HeaderRegistry.__getitem__"
 },
 {
  "name": "email.headerregistry.HeaderRegistry.map_to_type",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.HeaderRegistry.map_to_type()",
  "description": "指定した名前のヘッダを扱う専用クラスとして、クラスを登録する。",
  "example": "import email.headerregistry",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.HeaderRegistry.map_to_type"
 },
 {
  "name": "email.headerregistry.MIMEVersionHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.MIMEVersionHeader",
  "description": "MIME-Version ヘッダを表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.MIMEVersionHeader"
 },
 {
  "name": "email.headerregistry.MIMEVersionHeader.major",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.MIMEVersionHeader.major",
  "description": "MIME バージョンのメジャー番号を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.MIMEVersionHeader.major"
 },
 {
  "name": "email.headerregistry.MIMEVersionHeader.minor",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.MIMEVersionHeader.minor",
  "description": "MIME バージョンのマイナー番号を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.MIMEVersionHeader.minor"
 },
 {
  "name": "email.headerregistry.MIMEVersionHeader.version",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.MIMEVersionHeader.version",
  "description": "MIME バージョン全体（例：1.0）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.MIMEVersionHeader.version"
 },
 {
  "name": "email.headerregistry.ParameterizedMIMEHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ParameterizedMIMEHeader",
  "description": "パラメータを持つ MIME ヘッダの基底クラス。params へのアクセスを提供する。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ParameterizedMIMEHeader"
 },
 {
  "name": "email.headerregistry.ParameterizedMIMEHeader.params",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.ParameterizedMIMEHeader.params",
  "description": "ヘッダのパラメータを (名前, 値) のペアの列で返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.ParameterizedMIMEHeader.params"
 },
 {
  "name": "email.headerregistry.SingleAddressHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.SingleAddressHeader",
  "description": "アドレスを1つだけ持つヘッダ（Resent-From など）を表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.SingleAddressHeader"
 },
 {
  "name": "email.headerregistry.SingleAddressHeader.address",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.SingleAddressHeader.address",
  "description": "ヘッダのアドレス（Address オブジェクト）を返すプロパティ。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.SingleAddressHeader.address"
 },
 {
  "name": "email.headerregistry.UnstructuredHeader",
  "category": "標準ライブラリ",
  "syntax": "email.headerregistry.UnstructuredHeader",
  "description": "構造を持たないヘッダ（Subject など）を表すヘッダクラス。",
  "example": "import email.headerregistry",
  "caution": "ヘッダレジストリ／ポリシーのモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.headerregistry.html#email.headerregistry.UnstructuredHeader"
 }
];
