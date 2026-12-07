/* 高度モード B7 G10：xml.dom.minidom（parseString と主要ノード操作。
 * CPython 3.12.3 実走照合）。parse は仮想 FS（impl-advanced-vfs.js）
 * 上のファイル／ファイルオブジェクトから読む形で実装する（X8）。
 * 内部では ElementTree 用の簡易 XML パーサで木を作り、minidom の
 * ノード表現へ変換する。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule, nativeClassDef } from './stdlib-registry.js';
import { parseXml } from './impl-advanced-xml-etree-elementtree.js';
import * as V from './impl-advanced-vfs.js';
const { BOOL, NONE, LIST } = PyAPI;
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function escA(s) { return esc(s).replace(/"/g, '&quot;'); }
function nodeToXml(d) {
  if (d.kind === 'comment') return '<!--' + (d.text || '') + '-->';
  if (d.kind === 'pi') return '<?' + (d.text || '') + '?>';
  if (d.kind === 'text') return esc(d.text || '');
  if (d.kind === 'document') return d.children.map((c) => nodeToXml(c.data)).join('');
  let out = '<' + d.tag;
  for (const [k, v] of d.attrib) out += ' ' + k + '="' + escA(v) + '"';
  if (!d.children.length && !d.text) return out + '/>';
  out += '>';
  if (d.text) out += esc(d.text);
  out += d.children.map((c) => nodeToXml(c.data) + (c.data.tail ? esc(c.data.tail) : '')).join('');
  return out + '</' + d.tag + '>';
}
function convert(ctx, etEl, docRef) {
  const ed = etEl.data;
  if (ed.__comment) { const d = { kind: 'comment', text: ed.text, children: [], attrib: new Map() }; const s = ctx.native('xml.dom.minidom.Node', d); d.__selfRef = s; d.doc = docRef; return s; }
  if (ed.__pi) { const d = { kind: 'pi', text: ed.text, children: [], attrib: new Map() }; const s = ctx.native('xml.dom.minidom.Node', d); d.__selfRef = s; d.doc = docRef; return s; }
  const d = { kind: 'element', tag: ed.tag, attrib: new Map(ed.attrib), text: ed.text, tail: ed.tail, children: [] };
  const s = ctx.native('xml.dom.minidom.Node', d); d.__selfRef = s; d.doc = docRef;
  d.children = ed.children.map((c) => convert(ctx, c, docRef));
  return s;
}
function nodeTypeName(kind) {
  return kind === 'element' ? 'Element' : kind === 'document' ? 'Document' : kind === 'comment' ? 'Comment' : kind === 'pi' ? 'ProcessingInstruction' : 'Text';
}
function noAttr(ctx, self, name) {
  ctx.err('AttributeError', "'" + nodeTypeName(self.data.kind) + "' object has no attribute '" + name + "'", '');
}
function elementOnly(ctx, self, name) {
  if (self.data.kind !== 'element') noAttr(ctx, self, name);
}
const NodeDef = {
  typeName: 'Node',
  attrs: {
    nodeType: (ctx, self) => PyAPI.NUM(self.data.kind === 'document' ? 9 : self.data.kind === 'element' ? 1 : self.data.kind === 'comment' ? 8 : self.data.kind === 'pi' ? 7 : 3, false),
    nodeName: (ctx, self) => self.data.kind === 'element' ? self.data.tag : self.data.kind === 'document' ? '#document' : self.data.kind === 'comment' ? '#comment' : '#text',
    tagName: (ctx, self) => self.data.tag ?? NONE,
    documentElement: (ctx, self) => self.data.kind === 'document' ? (self.data.children.find((c) => c.data.kind === 'element') ?? NONE) : NONE,
    childNodes: (ctx, self) => LIST(self.data.children.slice()),
    firstChild: (ctx, self) => self.data.children.length ? self.data.children[0] : NONE,
    /* ownerDocument：実 CPython 3.12.3 では Document 自身の ownerDocument は
     * None（文書は所有されない）。buildDoc は docData.doc に文書自身を入れる
     * ため、そのままだと文書が自分自身を返してしまう（CONV-R8-CATALOG 是正）。
     * クラス参照（Node.ownerDocument）も実物では None なので classAttrs にも置く
     * （インスタンス解決は attrs が先に効くため影響しない）。 */
    ownerDocument: (ctx, self) => self.data.kind === 'document' ? NONE : (self.data.doc ?? NONE),
  },
  classAttrs: {
    ownerDocument: () => NONE,
  },
  methods: {
    toxml: (ctx, self, args) => (self.data.kind === 'document' ? '<?xml version="1.0" ?>' + nodeToXml(self.data) : nodeToXml(self.data)),
    toprettyxml: (ctx, self, args, kwargs) => {
      const indent = (kwargs && kwargs.indent) || '\t';
      const pretty = (d, lv) => {
        if (d.kind !== 'element') return nodeToXml(d);
        const pad = indent.repeat(lv);
        let attrs = ''; for (const [k, v] of d.attrib) attrs += ' ' + k + '="' + escA(v) + '"';
        if (!d.children.length) return pad + '<' + d.tag + attrs + '>' + (d.text ? esc(d.text) : '') + '</' + d.tag + '>\n';
        let out = pad + '<' + d.tag + attrs + '>\n';
        if (d.text && d.text.trim()) out += indent.repeat(lv + 1) + esc(d.text.trim()) + '\n';
        for (const c of d.children) out += pretty(c.data, lv + 1);
        return out + pad + '</' + d.tag + '>\n';
      };
      return (self.data.kind === 'document' ? '<?xml version="1.0" ?>\n' + self.data.children.map((c) => pretty(c.data, 0)).join('') : pretty(self.data, 0));
    },
    writexml: (ctx, self, args, kwargs) => {
      // X1：書き込み先は write() を持つメモリ内ストリーム（io.StringIO 等）
      const writer = args[0];
      const addindent = (kwargs && typeof kwargs.addindent === 'string') ? kwargs.addindent : (typeof args[2] === 'string' ? args[2] : '');
      const newl = (kwargs && typeof kwargs.newl === 'string') ? kwargs.newl : (typeof args[3] === 'string' ? args[3] : '');
      let text;
      if (addindent === '' && newl === '') {
        text = self.data.kind === 'document' ? '<?xml version="1.0" ?>' + nodeToXml(self.data) : nodeToXml(self.data);
      } else {
        text = NodeDef.methods.toprettyxml(ctx, self, [], { indent: addindent, newl });
      }
      const def = writer && writer.__native ? nativeClassDef(writer.__native) : null;
      if (!def || !def.methods || !def.methods.write) ctx.err('AttributeError', "'" + ctx.typeName(writer) + "' object has no attribute 'write'", '');
      def.methods.write(ctx, writer, [text], {});
      return NONE;
    },
    unlink: (ctx, self) => { self.data.children = []; return NONE; },
    /* getAttribute／setAttribute／hasAttribute は Element のメソッド、
     * getElementsByTagName は Document／Element のメソッドであり、基底の
     * Node には実 CPython 3.12.3 に存在しない。本アプリは全ノードを単一の
     * Node 型で表すため、ノード種別でゲートし、実物の型名で
     * AttributeError を出す（統合裁定 C-11、修正バッチ47）。 */
    getAttribute: (ctx, self, args) => { elementOnly(ctx, self, 'getAttribute'); const k = ctx.str(args[0]); return self.data.attrib.has(k) ? self.data.attrib.get(k) : ''; },
    setAttribute: (ctx, self, args) => { elementOnly(ctx, self, 'setAttribute'); self.data.attrib.set(ctx.str(args[0]), ctx.str(args[1]) ?? ''); return NONE; },
    hasAttribute: (ctx, self, args) => { elementOnly(ctx, self, 'hasAttribute'); return BOOL(self.data.attrib.has(ctx.str(args[0]))); },
    getElementsByTagName: (ctx, self, args) => { if (self.data.kind !== 'element' && self.data.kind !== 'document') noAttr(ctx, self, 'getElementsByTagName'); const tag = ctx.str(args[0]); const out = []; const walk = (d) => { for (const c of d.children) { if (c.data.kind === 'element' && (tag === '*' || c.data.tag === tag)) out.push(c); walk(c.data); } }; walk(self.data); return LIST(out); },
  },
  repr: (ctx, self) => '<DOM ' + (self.data.kind === 'document' ? 'Document' : 'Element') + ' node "' + (self.data.tag || self.data.kind) + '">',
};
function buildDoc(ctx, text) {
  let rootEt;
  try { rootEt = parseXml(ctx, text); }
  catch (e) { if (e && e.__parse) ctx.err('xml.parsers.expat.ExpatError', e.__parse.msg, ''); throw e; }
  const docData = { kind: 'document', children: [], attrib: new Map(), text: null };
  const doc = ctx.native('xml.dom.minidom.Node', docData); docData.__selfRef = doc; docData.doc = doc;
  docData.children = [convert(ctx, rootEt, doc)];
  return doc;
}
function decodeXmlBytes(bytes) {
  let arr = bytes;
  if (arr.length >= 3 && arr[0] === 0xef && arr[1] === 0xbb && arr[2] === 0xbf) arr = arr.slice(3);
  const s = V.utf8Decode(arr, undefined);
  return s !== null ? s : V.utf8Decode(arr, 'surrogateescape');
}
registerStdlibModule('xml.dom.minidom', {
  functions: {
    parseString: (ctx, args) => buildDoc(ctx, ctx.str(args[0]) ?? ''),
    /* parse(file)：expatbuilder.parse の実物手順どおり、ファイル名として
     * 扱うのは str だけ。bytes・PathLike・その他はファイルオブジェクトと
     * して read(size) を繰り返し呼ぶ側に落ち、read が無ければ
     * AttributeError（CPython 3.12.3 実測）。 */
    parse: (ctx, args) => {
      const src = args[0];
      if (typeof src === 'string') {
        const st = V.vfsState(ctx);
        const r = V.resolveExisting(ctx, st, src);
        if (r.node.kind === 'dir') V.ose(ctx, V.EISDIR, src);
        return buildDoc(ctx, decodeXmlBytes(r.node.data.slice()));
      }
      const chunks = [];
      let isBytes = null;
      for (;;) {
        const chunk = ctx.callKw({ __method: true, obj: src, name: 'read' }, [V.I(16384)], {});
        if (typeof chunk === 'string') { if (isBytes === null) isBytes = false; if (chunk === '') break; chunks.push(chunk); }
        else if (V.isBytesV(chunk) || V.isBytearrayV(chunk)) { if (isBytes === null) isBytes = true; const b = V.bytesOfV(chunk); if (!b || b.length === 0) break; chunks.push(b); }
        else if (ctx.isNone(chunk)) break;
        else { ctx.err('TypeError', 'read() should return bytes or str', ''); return NONE; }
      }
      if (isBytes) { const all = []; for (const c of chunks) all.push(...c); return buildDoc(ctx, decodeXmlBytes(all)); }
      return buildDoc(ctx, chunks.join(''));
    },
  },
  classes: { Node: NodeDef },
});
