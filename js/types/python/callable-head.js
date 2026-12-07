/* バッチ79 是正（PYENGINE-TYPE F4-TYPE-01、統括裁定）：
 * Callable 添字の先頭形検証の共有ロジック。
 * バッチ78（RG-1145）で是正した collections.abc 側（engine.js）の検証を
 * typing 側（impl-advanced-typing.js）からも呼べるよう共有化したもの。
 * 二重実装による乖離を防ぐため、先頭形の分類・Concatenate 末尾検証・
 * ParamSpec／Ellipsis 単独形への正規化判定はここだけに置く。
 * 受理範囲の差は実 CPython 3.12.3 どおり呼び出し側の方針で表す：
 * typing.Callable は単独引数簡約形（Callable[int, str] 等）も受理するが、
 * collections.abc.Callable は受理しない（allowSingleArg）。 */
export const isCallableListValue = (v) => !!v && typeof v === 'object' && Array.isArray(v.__list);
export const isCallableTupleValue = (v) => !!v && typeof v === 'object' && Array.isArray(v.__tuple);
export const isCallableEllipsisValue = (v) => !!v && typeof v === 'object' && v.__ellipsis === true;
export const isParamSpecValue = (v) => !!v && typeof v === 'object' && v.__native === 'typing.ParamSpec';
export const isConcatenateValue = (v) => !!(
  v && (v.__native === 'typing._GenericAlias' || v.__native === 'typing._UnionGenericAlias') && v.data
  && (v.data.kind === 'concatenate'
    || (v.data.kind === 'special' && v.data.origin && v.data.origin.__native === 'typing._SpecialForm'
      && v.data.origin.data && v.data.origin.data.form === 'Concatenate'))
);
export function concatenateLastIsValid(v) {
  const cargs = (v && v.data && v.data.args) || [];
  const last = cargs[cargs.length - 1];
  return !!(last && (isParamSpecValue(last) || isCallableEllipsisValue(last)));
}
/* params は添字引数の列（[先頭, 戻り値] を期待）。
 * 戻り値：
 *  - { error: 'arity' }       要素数が2でない
 *  - { error: 'concatenate' } Concatenate の末尾が ParamSpec／Ellipsis でない
 *  - { error: 'head' }        先頭形が受理できない（abc 側の単独形など）
 *  - { headKind: 'list', elements, ret }       リスト／タプル先頭形（elements へ正規化）
 *  - { headKind: 'tuplevalue', head, elements, ret }
 *      タプル先頭形の唯一要素がタプル値そのものの場合（例：((int, str),)）。
 *      実物では __args__ の先頭要素がそのタプル値になり、リスト形とは
 *      等価にならないため、リスト化せずタプル値のまま保持する。
 *  - { headKind: 'paramspec'|'ellipsis'|'concatenate', head, ret }
 *      ParamSpec／Ellipsis／Concatenate 形。リスト／タプルに包まれた
 *      単独の ParamSpec／Ellipsis（例：[P]、(P,)）もここへ正規化する
 *      （F4-TYPE-03：実物は Callable[~P, int] 等へ正規化する）。包まれた
 *      単独の Concatenate も同様に正規化する（F5-TYPE-N1、バッチ80）。 */
export function analyzeCallableSubscript(params, allowSingleArg) {
  if (!Array.isArray(params) || params.length !== 2) return { error: 'arity' };
  const head = params[0];
  const ret = params[1];
  if (isConcatenateValue(head)) {
    if (!concatenateLastIsValid(head)) return { error: 'concatenate' };
    return { headKind: 'concatenate', head, ret };
  }
  if (isCallableEllipsisValue(head)) return { headKind: 'ellipsis', head, ret };
  if (isParamSpecValue(head)) return { headKind: 'paramspec', head, ret };
  if (isCallableListValue(head) || isCallableTupleValue(head)) {
    const elements = isCallableListValue(head) ? head.__list.slice() : head.__tuple.slice();
    if (elements.length === 1 && isParamSpecValue(elements[0])) return { headKind: 'paramspec', head: elements[0], ret, elements };
    if (elements.length === 1 && isCallableEllipsisValue(elements[0])) return { headKind: 'ellipsis', head: elements[0], ret, elements };
    /* バッチ80 是正（PYENGINE-TYPE F5-TYPE-N1）：リスト／タプルに包まれた
     * 単独の Concatenate（例：[Concatenate[int, P]]、(Concatenate[int, P],)）
     * も実 CPython 3.12.3 では包みを外して裸形へ正規化される（repr・
     * get_args・== が裸形と一致）。従来は包みが残り repr の二重括弧・
     * get_args のリスト包み・== の虚偽 False になっていた。末尾検証は
     * 裸形と同じくここで行う。複数要素リストの先頭要素としての
     * Concatenate（[Concatenate[int, P], str]）は実物もリスト形の
     * 要素として受理するため、剥がすのは単独要素の場合だけに限る */
    if (elements.length === 1 && isConcatenateValue(elements[0])) {
      if (!concatenateLastIsValid(elements[0])) return { error: 'concatenate' };
      return { headKind: 'concatenate', head: elements[0], ret, elements };
    }
    if (elements.length === 1 && isCallableTupleValue(elements[0])) return { headKind: 'tuplevalue', head: elements[0], ret, elements };
    /* バッチ81 是正（TYPE-ND-2）：タプル包みの唯一要素がリスト値そのもの
     * の形（例：([int, str],)）は、実 CPython 3.12.3 ではそのリストが
     * 引数リストになる（get_args は一重のリストを返す）。リスト先頭形
     * （[[int, str]]）とは区別するため headKind を分ける */
    if (isCallableTupleValue(head) && elements.length === 1 && isCallableListValue(elements[0])) return { headKind: 'tuplelist', head: elements[0], elements: elements[0].__list.slice(), ret };
    /* バッチ82 是正（ND-B）：素のリスト先頭の唯一要素がリスト値そのもの
     * の形（例：[[int, str]]）も実 CPython 3.12.3 では内側のリストが
     * 引数リストになる（get_args／__args__ は一重、repr は内側リストで
     * 出す、== はタプル包みリスト形と一致し通常リスト形とは不一致、
     * リストを含むため interning されず反復でも is False）。タプル包み
     * 形と表現（__args__・get_args・==）が同一のため headKind は
     * 'tuplelist' に統一する。剥がすのは1段だけ（[[[int]]] では
     * 内側にリストが1段残る） */
    if (isCallableListValue(head) && elements.length === 1 && isCallableListValue(elements[0])) return { headKind: 'tuplelist', head: elements[0], elements: elements[0].__list.slice(), ret };
    return { headKind: 'list', elements, ret };
  }
  if (allowSingleArg) return { headKind: 'list', elements: [head], ret };
  return { error: 'head' };
}
