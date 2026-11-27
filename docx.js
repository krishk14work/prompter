/* Word (.docx) reader with no library: a tiny ZIP walker + the browser's own inflate.
   Returns paragraphs with their heading level so a file can be split into one script per heading. */
'use strict';
const Docx = (() => {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open Word files. Update Chrome / Safari, or save the file as .txt.');
    const ds = new DecompressionStream('deflate-raw');
    const out = await new Response(new Blob([bytes]).stream().pipeThrough(ds)).arrayBuffer();
    return new Uint8Array(out);
  }

  /** Read one file out of a ZIP archive. Returns a string, or null when it is not there. */
  async function zipText(buf, wanted) {
    const dv = new DataView(buf), n = buf.byteLength, td = new TextDecoder('utf-8');
    let eocd = -1;
    for (let i = n - 22; i >= Math.max(0, n - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Not a Word file (no ZIP directory found).');
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    for (let k = 0; k < count; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = td.decode(new Uint8Array(buf, p + 46, nlen));
      if (name === wanted) {
        const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
        const data = new Uint8Array(buf, start, csize);
        if (method === 0) return td.decode(data);
        if (method === 8) return td.decode(await inflateRaw(data));
        throw new Error('Unsupported compression in Word file.');
      }
      p += 46 + nlen + elen + clen;
    }
    return null;
  }

  function attr(el, name) { return el.getAttributeNS(W, name) ?? el.getAttribute('w:' + name); }
  function kids(el, local) { const out = []; for (const c of el.children) if (c.localName === local) out.push(c); return out; }

  /** styleId -> heading level (0 = Title, 1..9 = Heading n), from styles.xml names and outline levels */
  function headingStyles(stylesXml) {
    const map = new Map();
    if (!stylesXml) return map;
    const doc = new DOMParser().parseFromString(stylesXml, 'application/xml');
    for (const st of doc.getElementsByTagNameNS(W, 'style')) {
      const id = attr(st, 'styleId'); if (!id) continue;
      const nm = st.getElementsByTagNameNS(W, 'name')[0];
      const name = nm ? (attr(nm, 'val') || '') : '';
      let m = /^heading\s*(\d)$/i.exec(name);
      if (m) { map.set(id, +m[1]); continue; }
      if (/^title$/i.test(name)) { map.set(id, 0); continue; }
      const ol = st.getElementsByTagNameNS(W, 'outlineLvl')[0];
      if (ol) map.set(id, (+attr(ol, 'val') || 0) + 1);
    }
    return map;
  }

  function paraText(p) {
    let s = '';
    const walk = (el) => {
      for (const c of el.children) {
        const n = c.localName;
        if (n === 't') s += c.textContent;
        else if (n === 'tab' || n === 'ptab') s += ' ';
        else if (n === 'br' || n === 'cr') { if (attr(c, 'type') !== 'page' && attr(c, 'type') !== 'column') s += '\n'; }
        else if (n === 'noBreakHyphen') s += '-';
        else if (n === 'softHyphen' || n === 'sym') { /* nothing to read aloud */ }
        else if (n === 'delText' || n === 'instrText' || n === 'del' || n === 'pPr' || n === 'rPr') { /* deleted text, field codes, formatting */ }
        else walk(c);
      }
    };
    walk(p);
    return s.replace(/ /g, ' ');
  }

  /** -> [{text, level}] level: -1 body, 0 title, 1..9 headings */
  async function parse(arrayBuffer) {
    const docXml = await zipText(arrayBuffer, 'word/document.xml');
    if (!docXml) throw new Error('This .docx has no document body.');
    const levels = headingStyles(await zipText(arrayBuffer, 'word/styles.xml'));
    const doc = new DOMParser().parseFromString(docXml, 'application/xml');
    const body = doc.getElementsByTagNameNS(W, 'body')[0];
    const out = [];
    const visit = (el) => {
      for (const c of el.children) {
        if (c.localName === 'p') {
          let level = -1;
          const ppr = kids(c, 'pPr')[0];
          if (ppr) {
            const ps = kids(ppr, 'pStyle')[0];
            const id = ps ? attr(ps, 'val') : null;
            if (id && levels.has(id)) level = levels.get(id);
            else if (id && /^(heading|berschrift|titre|t[ií]tulo)\s*(\d)$/i.test(id)) level = +id.match(/(\d)$/)[1];
            else if (id && /^title$/i.test(id)) level = 0;
            const ol = kids(ppr, 'outlineLvl')[0];
            if (level < 0 && ol) { const v = +attr(ol, 'val'); if (v >= 0 && v < 9) level = v + 1; }
          }
          out.push({ text: paraText(c).trim(), level });
        } else if (c.localName === 'tbl' || c.localName === 'tr' || c.localName === 'tc' || c.localName === 'sdt' || c.localName === 'sdtContent' || c.localName === 'customXml') {
          visit(c);
        }
      }
    };
    visit(body);
    return out;
  }

  /** paragraphs -> plain prompter text (# for headings) */
  function toText(paras) {
    const lines = [];
    for (const p of paras) {
      if (p.level >= 0 && p.text) lines.push('# ' + p.text.replace(/\s+/g, ' '));
      else lines.push(p.text);
    }
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /** split into sections at the top-most heading level used more than once */
  function split(paras, fallbackTitle) {
    const counts = {};
    for (const p of paras) if (p.level >= 1 && p.text) counts[p.level] = (counts[p.level] || 0) + 1;
    const lv = Object.keys(counts).map(Number).sort((a, b) => a - b).find(l => counts[l] >= 2);
    if (lv == null) return null;
    const sections = [];
    let cur = { title: '', paras: [] };
    for (const p of paras) {
      if (p.level === lv && p.text) {
        if (cur.title || cur.paras.some(x => x.text)) sections.push(cur);
        cur = { title: p.text.replace(/\s+/g, ' ').trim(), paras: [] };
      } else if (p.level === 0 && !cur.title && !cur.paras.some(x => x.text)) {
        cur.title = p.text.replace(/\s+/g, ' ').trim();
      } else cur.paras.push(p);
    }
    if (cur.title || cur.paras.some(x => x.text)) sections.push(cur);
    return { level: lv, sections: sections.map(s => ({ title: s.title || fallbackTitle, text: toText(s.paras) })).filter(s => s.text || s.title) };
  }

  return { parse, toText, split };
})();
