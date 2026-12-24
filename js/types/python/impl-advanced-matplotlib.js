/* バッチ185（グラフ機能バッチ）Python レーン：matplotlib.pyplot の基本形。
 * 一次情報：matplotlib 公式ドキュメント（pyplot チュートリアル／
 * matplotlib.pyplot の API リファレンス）の意味論。対応範囲は
 * plot／scatter／bar／title／xlabel／ylabel／legend／show の基本形のみで、
 * それ以外の pyplot 関数・キーワード引数はレジストリ未登録として従来の
 * 未対応提示（AttributeError）に倒れる（黙って成功に見せない）。
 *
 * 設計：
 * - matplotlib は標準ライブラリではないが、モジュール解決の受け皿は
 *   stdlib レジストリの汎用ディスパッチ（tryStdlibImport／stdlibModuleCall）
 *   であり、登録は本ファイルの import 副作用でのみ起きる。高度バンドル
 *   （advanced-engine.js）が読み込まれない環境では従来どおり未対応になる。
 * - pyplot の「現在の図」の状態（系列・タイトル・軸ラベル）は実行単位の
 *   状態バッグ（ctx.run）にパスごとに保持する。show() で chart spec
 *   （共通契約：docs/audit/MUSE-FIX-185.md §1.2）をそのパスの charts へ
 *   確定し、図をクリアする。複数回の show() は複数の chart になる。
 * - 捏造禁止：系列・ラベル・タイトルに未確定（UNK）値や有限でない数が
 *   含まれる場合は chart を作らず、出力へ誠実な注記を出す。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';

const { NONE } = PyAPI;

const CHART_NOTE = 'このグラフは matplotlib.pyplot の基本機能をこのアプリ内で再現したもので、実物の matplotlib の表示とは異なります';
const INDET_NOTE = '（グラフのデータに未確定の値が含まれるため、グラフを描画できませんでした）';

function freshFig() {
  return { series: [], title: null, xlabel: null, ylabel: null, indet: false };
}
function figOf(ctx) {
  const run = ctx.run;
  if (!run.__pyplot185) run.__pyplot185 = freshFig();
  return run.__pyplot185;
}
function clearFig(ctx) { ctx.run.__pyplot185 = freshFig(); }

/* ラベル類（label／title 等）：実 matplotlib は str() 化して使う。
 * 未確定値は文字列化を捏造せず、図全体を未確定として記録する。 */
function labelText(ctx, fig, v) {
  if (v === undefined) return null;
  if (ctx.isUnk(v) || ctx.hasIndetDeep(v)) { fig.indet = true; return null; }
  return ctx.strOf(v);
}

/* 数値1点の取り出し：{ n } ／ { indet: true }（未確定・有限でない）／
 * null（数値でない＝呼び出し側で TypeError）。 */
function numPoint(ctx, v) {
  if (ctx.isUnk(v) || ctx.hasIndetDeep(v)) return { indet: true };
  const n = ctx.num(v);
  if (n === null) return null;
  const nn = typeof n === 'bigint' ? Number(n) : n;
  if (!Number.isFinite(nn)) return { indet: true };
  return { n: nn };
}

/* 並び引数（リスト／タプル／range）をエンジン値の配列で返す。 */
function seqOf(ctx, v, fname, what) {
  const arr = ctx.listOf(v);
  if (!arr) ctx.err('TypeError', 'matplotlib.pyplot.' + fname + ' の' + what + 'は数値の並び（リストなど）でなければなりません', 'リストや range を渡してください');
  return arr;
}

function checkKwargs(ctx, kwargs, allowed, fname) {
  for (const k of Object.keys(kwargs || {})) {
    if (!allowed.includes(k)) ctx.err('未対応', 'matplotlib.pyplot.' + fname + ' のキーワード引数「' + k + '」は未対応です', '対応しているのは ' + allowed.join('／') + ' だけです');
  }
}

/* x／y の組から点列を作る。未確定点があれば fig.indet を立て null を返す。 */
function xyPoints(ctx, fig, xs, ys, fname) {
  if (xs.length !== ys.length) ctx.err('ValueError', 'matplotlib.pyplot.' + fname + ' の x と y は同じ長さでなければなりません（x は ' + xs.length + ' 件、y は ' + ys.length + ' 件）', 'x と y の要素数をそろえてください');
  const points = [];
  for (let i = 0; i < xs.length; i++) {
    const px = numPoint(ctx, xs[i]);
    const py = numPoint(ctx, ys[i]);
    if (px === null) ctx.err('TypeError', 'matplotlib.pyplot.' + fname + ' の x の要素は数値でなければなりません', '');
    if (py === null) ctx.err('TypeError', 'matplotlib.pyplot.' + fname + ' の y の要素は数値でなければなりません', '');
    if (px.indet || py.indet) { fig.indet = true; return null; }
    points.push([px.n, py.n]);
  }
  return points;
}

function addSeries(ctx, kind, points, label) {
  const fig = figOf(ctx);
  if (points) fig.series.push({ kind, label, points });
  return NONE;
}

function plotImpl(ctx, args, kwargs) {
  const fig = figOf(ctx);
  checkKwargs(ctx, kwargs, ['label'], 'plot');
  const label = labelText(ctx, fig, kwargs ? kwargs.label : undefined);
  if (args.length === 0) ctx.err('TypeError', 'matplotlib.pyplot.plot には描くデータが必要です', 'plot(y) または plot(x, y) の形で渡してください');
  for (const a of args) {
    if (typeof a === 'string') ctx.err('未対応', 'matplotlib.pyplot.plot の書式文字列（"ro-" など）は未対応です', '書式文字列を除いて plot(x, y) の形で使ってください');
  }
  let xs, ys;
  if (args.length === 1) {
    ys = seqOf(ctx, args[0], 'plot', '引数');
    xs = ys.map((_, i) => ctx.V.NUM(i, false));
  } else if (args.length === 2) {
    xs = seqOf(ctx, args[0], 'plot', 'x');
    ys = seqOf(ctx, args[1], 'plot', 'y');
  } else {
    ctx.err('未対応', 'matplotlib.pyplot.plot のこの引数の組み合わせは未対応です', 'plot(y) または plot(x, y) の形で使ってください');
  }
  return addSeries(ctx, 'line', xyPoints(ctx, fig, xs, ys, 'plot'), label);
}

function scatterImpl(ctx, args, kwargs) {
  const fig = figOf(ctx);
  checkKwargs(ctx, kwargs, ['label'], 'scatter');
  const label = labelText(ctx, fig, kwargs ? kwargs.label : undefined);
  if (args.length !== 2) ctx.err('TypeError', 'matplotlib.pyplot.scatter には x と y の2つの引数が必要です', 'scatter(x, y) の形で渡してください');
  const xs = seqOf(ctx, args[0], 'scatter', 'x');
  const ys = seqOf(ctx, args[1], 'scatter', 'y');
  return addSeries(ctx, 'scatter', xyPoints(ctx, fig, xs, ys, 'scatter'), label);
}

function barImpl(ctx, args, kwargs) {
  const fig = figOf(ctx);
  checkKwargs(ctx, kwargs, ['label'], 'bar');
  const label = labelText(ctx, fig, kwargs ? kwargs.label : undefined);
  if (args.length !== 2) ctx.err('TypeError', 'matplotlib.pyplot.bar には x（カテゴリ）と height（高さ）の2つの引数が必要です', 'bar(x, height) の形で渡してください');
  const xs = seqOf(ctx, args[0], 'bar', 'x');
  const hs = seqOf(ctx, args[1], 'bar', 'height');
  if (xs.length !== hs.length) ctx.err('ValueError', 'matplotlib.pyplot.bar の x と height は同じ長さでなければなりません（x は ' + xs.length + ' 件、height は ' + hs.length + ' 件）', 'x と height の要素数をそろえてください');
  const points = [];
  for (let i = 0; i < xs.length; i++) {
    const cat = xs[i];
    let catText;
    if (ctx.isUnk(cat) || ctx.hasIndetDeep(cat)) { fig.indet = true; return NONE; }
    if (typeof cat === 'string') catText = cat;
    else {
      const cn = numPoint(ctx, cat);
      if (cn === null) ctx.err('TypeError', 'matplotlib.pyplot.bar の x の要素は文字列か数値でなければなりません', '');
      if (cn.indet) { fig.indet = true; return NONE; }
      catText = String(cn.n); // chart spec の契約：bar の x はカテゴリ文字列
    }
    const h = numPoint(ctx, hs[i]);
    if (h === null) ctx.err('TypeError', 'matplotlib.pyplot.bar の height の要素は数値でなければなりません', '');
    if (h.indet) { fig.indet = true; return NONE; }
    points.push([catText, h.n]);
  }
  return addSeries(ctx, 'bar', points, label);
}

function axisTextImpl(name) {
  return (ctx, args) => {
    const fig = figOf(ctx);
    if (args.length !== 1) ctx.err('TypeError', 'matplotlib.pyplot.' + name + ' には文字列の引数が1つ必要です', name + '("...") の形で渡してください');
    fig[name] = labelText(ctx, fig, args[0]);
    return NONE;
  };
}

function legendImpl(ctx, args) {
  const fig = figOf(ctx);
  if (args.length === 0) return NONE; // 凡例ラベルは各系列の label が担う
  if (args.length === 1) {
    const labels = ctx.listOf(args[0]);
    if (!labels) ctx.err('TypeError', 'matplotlib.pyplot.legend の引数はラベルの並び（リストなど）でなければなりません', '');
    labels.forEach((lv, i) => {
      const text = labelText(ctx, fig, lv);
      if (fig.series[i]) fig.series[i].label = text;
    });
    return NONE;
  }
  ctx.err('未対応', 'matplotlib.pyplot.legend のこの引数の組み合わせは未対応です', 'legend() または legend([ラベル, ...]) の形で使ってください');
  return NONE;
}

function showImpl(ctx) {
  const fig = figOf(ctx);
  if (fig.indet) {
    ctx.emit(INDET_NOTE + '\n');
    clearFig(ctx);
    return NONE;
  }
  if (fig.series.length) {
    const kinds = new Set(fig.series.map((s) => s.kind));
    const type = kinds.size === 1 && kinds.has('bar') ? 'bar' : kinds.size === 1 && kinds.has('scatter') ? 'scatter' : 'line';
    ctx.pushChart({
      source: 'python',
      type,
      title: fig.title,
      xlabel: fig.xlabel,
      ylabel: fig.ylabel,
      series: fig.series.map((s) => ({ label: s.label, points: s.points })),
      note: CHART_NOTE,
    });
  }
  clearFig(ctx);
  return NONE;
}

registerStdlibModule('matplotlib', {});
registerStdlibModule('matplotlib.pyplot', {
  functions: {
    plot: plotImpl,
    scatter: scatterImpl,
    bar: barImpl,
    title: axisTextImpl('title'),
    xlabel: axisTextImpl('xlabel'),
    ylabel: axisTextImpl('ylabel'),
    legend: legendImpl,
    show: showImpl,
  },
});
