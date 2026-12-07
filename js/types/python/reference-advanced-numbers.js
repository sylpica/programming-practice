/* 高度モード B7 G1：numbers モジュールのリファレンス差分（10件）。
 * 形式は高度モード契約（advanced-interface.md 第4章）の正規形。 */
export const referenceAdvanced = [
 {
  "name": "numbers.Number",
  "category": "標準ライブラリ",
  "syntax": "class numbers.Number",
  "description": "数値タワーの最上位の抽象基底クラス。直接インスタンス化できる。",
  "example": "import numbers\nx = numbers.Number()\nprint(isinstance(x, numbers.Number))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Number"
 },
 {
  "name": "numbers.Complex",
  "category": "標準ライブラリ",
  "syntax": "class numbers.Complex",
  "description": "複素数の抽象基底クラス。抽象メソッドを持つため直接インスタンス化は TypeError。",
  "example": "from fractions import Fraction\nimport numbers\nprint(isinstance(Fraction(1, 2), numbers.Complex))",
  "caution": "本エンジンは CPython の数値塔どおりに組み込み型を登録している：int／float／complex／bool は Complex のインスタンスとして判定される（Decimal は Number まで、Fraction は Rational まで）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Complex"
 },
 {
  "name": "numbers.Complex.conjugate",
  "category": "標準ライブラリ",
  "syntax": "Complex.conjugate()",
  "description": "共役複素数を返す抽象メソッド。",
  "example": "import numbers\nprint(numbers.Complex.conjugate)",
  "caution": "抽象基底の属性・メソッドで、具体型 complex 側で実装されるため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Complex.conjugate"
 },
 {
  "name": "numbers.Complex.imag",
  "category": "標準ライブラリ",
  "syntax": "Complex.imag",
  "description": "虚部を表す抽象 property。",
  "example": "import numbers\nprint(numbers.Complex.imag)",
  "caution": "抽象基底の属性・メソッドで、具体型 complex 側で実装されるため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Complex.imag"
 },
 {
  "name": "numbers.Complex.real",
  "category": "標準ライブラリ",
  "syntax": "Complex.real",
  "description": "実部を表す抽象 property。",
  "example": "import numbers\nprint(numbers.Complex.real)",
  "caution": "抽象基底の属性・メソッドで、具体型 complex 側で実装されるため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Complex.real"
 },
 {
  "name": "numbers.Integral",
  "category": "標準ライブラリ",
  "syntax": "class numbers.Integral",
  "description": "整数の抽象基底クラス。抽象メソッドを持つため直接インスタンス化は TypeError。",
  "example": "import numbers\ntry:\n    numbers.Integral()\nexcept TypeError:\n    print('abstract')",
  "caution": "本エンジンは CPython の数値塔どおりに組み込み型を登録している：int／bool は Integral のインスタンスとして判定される。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Integral"
 },
 {
  "name": "numbers.Rational",
  "category": "標準ライブラリ",
  "syntax": "class numbers.Rational",
  "description": "有理数の抽象基底クラス。Fraction の親クラス。抽象メソッドを持つため直接インスタンス化は TypeError。",
  "example": "from fractions import Fraction\nimport numbers\nprint(isinstance(Fraction(1, 2), numbers.Rational))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Rational"
 },
 {
  "name": "numbers.Rational.denominator",
  "category": "標準ライブラリ",
  "syntax": "Rational.denominator",
  "description": "分母を表す抽象 property。",
  "example": "from fractions import Fraction\nprint(Fraction(3, 4).denominator)",
  "caution": "具象クラス（Fraction 等）経由の値は再現済みです。抽象クラス上の property 自体は値を持ちません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Rational.denominator"
 },
 {
  "name": "numbers.Rational.numerator",
  "category": "標準ライブラリ",
  "syntax": "Rational.numerator",
  "description": "分子を表す抽象 property。",
  "example": "from fractions import Fraction\nprint(Fraction(3, 4).numerator)",
  "caution": "具象クラス（Fraction 等）経由の値は再現済みです。抽象クラス上の property 自体は値を持ちません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Rational.numerator"
 },
 {
  "name": "numbers.Real",
  "category": "標準ライブラリ",
  "syntax": "class numbers.Real",
  "description": "実数の抽象基底クラス。抽象メソッドを持つため直接インスタンス化は TypeError。",
  "example": "from fractions import Fraction\nimport numbers\nprint(isinstance(Fraction(1, 2), numbers.Real))",
  "caution": "本エンジンは CPython の数値塔どおりに組み込み型を登録している：int／float／bool は Real のインスタンスとして判定される（complex は Real ではない）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/numbers.html#numbers.Real"
 }
];
