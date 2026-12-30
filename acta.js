/* Pautea · actas: Word (.docx), Excel (.xlsx), CSV y HTML para PDF. Sin internet y sin librerías.
   Modelo: {items:[{meet:{title,date,org,logo:{d,w,h}|null,place,att:[],prevT,prevD,nextD,nextT,obs},
   notes:[{kind:'nota|duda|acuerdo|tarea',type,text,resp,date,state}]}],opts:{firmas,aviso,avisoTxt,version}} */
(function (root) {
  'use strict';
  var enc = new TextEncoder();
  var GREEN = '2F5D62', SAND = 'F3EAD8', LINE = 'D9D0BD', W = 9638;

  /* ---------- zip (sin compresión) ---------- */
  var CT = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF, i; for (i = 0; i < u.length; i++) c = CT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var parts = [], cen = [], off = 0, i, f, nm, crc, h, dv, total;
    for (i = 0; i < files.length; i++) {
      f = files[i]; nm = enc.encode(f.n); crc = crc32(f.d);
      h = new Uint8Array(30 + nm.length); dv = new DataView(h.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true); dv.setUint16(12, 0x5A21, true); dv.setUint32(14, crc, true); dv.setUint32(18, f.d.length, true); dv.setUint32(22, f.d.length, true);
      dv.setUint16(26, nm.length, true); dv.setUint16(28, 0, true); h.set(nm, 30);
      parts.push(h, f.d);
      var c = new Uint8Array(46 + nm.length), cv = new DataView(c.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true); cv.setUint16(14, 0x5A21, true); cv.setUint32(16, crc, true); cv.setUint32(20, f.d.length, true); cv.setUint32(24, f.d.length, true);
      cv.setUint16(28, nm.length, true); cv.setUint32(42, off, true); c.set(nm, 46); cen.push(c);
      off += h.length + f.d.length;
    }
    var cl = 0; cen.forEach(function (c) { cl += c.length; });
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, cl, true); ev.setUint32(16, off, true);
    total = off + cl + 22; var out = new Uint8Array(total), p = 0;
    parts.concat(cen, [end]).forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  /* ---------- utilidades ---------- */
  function x(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var fd = function (s) { return s ? String(s).replace(/-/g, '/') : ''; };
  var B = function (u) { return enc.encode(u); };
  function b64(d) { var s = atob(String(d).split(',')[1] || ''), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function groups(notes) {
    var g = { nota: [], duda: [], acuerdo: [], tarea: [] };
    notes.forEach(function (n) { (g[n.kind] || g.nota).push(n); });
    return g;
  }
  var SEC = { temas: 'Temas tratados', dudas: 'Dudas', acuerdos: 'Acuerdos', tareas: 'Tareas' };

  /* ---------- Word ---------- */
  var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  function run(t, o) {
    o = o || {};
    var rp = (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.color ? '<w:color w:val="' + o.color + '"/>' : '') + (o.sz ? '<w:sz w:val="' + o.sz + '"/><w:szCs w:val="' + o.sz + '"/>' : '');
    return String(t == null ? '' : t).split('\n').map(function (l, i) {
      return '<w:r><w:rPr>' + rp + '</w:rPr>' + (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(l) + '</w:t></w:r>';
    }).join('');
  }
  function para(runs, o) {
    o = o || {};
    var pp = (o.keep ? '<w:keepNext/>' : '') + (o.pb ? '<w:pageBreakBefore/>' : '') +
      (o.bdr ? '<w:pBdr><w:' + o.bdr + ' w:val="single" w:sz="' + (o.bsz || 18) + '" w:space="2" w:color="' + (o.bcol || GREEN) + '"/></w:pBdr>' : '') +
      (o.shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>' : '') +
      (o.tab ? '<w:tabs><w:tab w:val="right" w:pos="' + W + '"/></w:tabs>' : '') +
      '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after || 0) + '"/>' + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '');
    return '<w:p><w:pPr>' + pp + '</w:pPr>' + runs + '</w:p>';
  }
  function cell(content, w, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + (o.span ? '<w:gridSpan w:val="' + o.span + '"/>' : '') +
      (o.shd ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shd + '"/>' : '') + '<w:vAlign w:val="center"/></w:tcPr>' +
      (content.indexOf('<w:p>') === 0 ? content : para(content, { before: 40, after: 40 })) + '</w:tc>';
  }
  function table(widths, rows, noBorder) {
    var bd = noBorder ? '' : '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="' + LINE + '"/>'; }).join('') + '</w:tblBorders>';
    return '<w:tbl><w:tblPr><w:tblW w:w="' + W + '" w:type="dxa"/>' + bd + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      widths.map(function (w) { return '<w:gridCol w:w="' + w + '"/>'; }).join('') + '</w:tblGrid>' + rows.join('') + '</w:tbl>';
  }
  function dataTable(cols, rows) { /* cols:[[titulo,ancho]] */
    var ws = cols.map(function (c) { return c[1]; }), sum = ws.reduce(function (a, b) { return a + b; }, 0);
    ws[ws.length - (cols.length > 1 ? 1 : 1)] += W - sum; /* ajusta al ancho de página (la última columna absorbe) */
    var head = '<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>' + cols.map(function (c, i) { return cell(para(run(c[0], { b: 1, color: 'FFFFFF' }), { before: 40, after: 40 }), ws[i], { shd: GREEN }); }).join('') + '</w:tr>';
    var body = rows.map(function (r) { return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + r.map(function (t, i) { return cell(run(t), ws[i]); }).join('') + '</w:tr>'; });
    return table(ws, [head].concat(body)) + para('', { after: 0 });
  }
  function h(t) { return para(run(t, { b: 1, color: GREEN, sz: 22 }), { before: 220, after: 80, keep: 1 }); }
  function logoRun(l, id) {
    var cy = 216000, cx = Math.round(cy * l.w / l.h); /* 0,6 cm de alto */
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + id + '" name="Logo ' + id + '"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + id + '" name="logo' + id + '.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdImg' + id + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function meetXml(it, idx, o, imgs) {
    var m = it.meet, g = groups(it.notes), out = '';
    out += para(run('ACTA DE REUNIÓN', { b: 1, color: GREEN, sz: 28 }) + (m.place ? '<w:r><w:tab/></w:r>' + run('Lugar: ', { b: 1 }) + run(m.place) : ''), { bdr: 'bottom', tab: 1, after: 160, pb: idx > 0 });
    var L = 2150, C2 = 2750, C3 = 2100;
    var rows = [];
    rows.push('<w:tr>' + cell(run('Título de la reunión', { b: 1 }), L, { shd: SAND }) + cell(run(m.title || 'Reunión sin título'), W - L, { span: 3 }) + '</w:tr>');
    var orgRuns = run(m.org || '') + (m.logo ? run('  ') + logoRun(m.logo, imgs.id(m.logo)) : '');
    rows.push('<w:tr>' + cell(run('Organización', { b: 1 }), L, { shd: SAND }) + cell(orgRuns, C2) + cell(run('Fecha', { b: 1 }), C3, { shd: SAND }) + cell(run(fd(m.date)), W - L - C2 - C3) + '</w:tr>');
    if ((m.prevT || '').trim() || m.prevD) rows.push('<w:tr>' + cell(run('Reunión anterior', { b: 1 }), L, { shd: SAND }) + cell(run(m.prevT || ''), C2) + cell(run('Fecha reunión anterior', { b: 1 }), C3, { shd: SAND }) + cell(run(fd(m.prevD)), W - L - C2 - C3) + '</w:tr>');
    out += table([L, C2, C3, W - L - C2 - C3], rows) + para('', { after: 0 });
    if (m.att && m.att.length) { out += h('Participantes') + dataTable([['N°', 700], ['Nombre', 3000]], m.att.map(function (a, i) { return [String(i + 1), a]; })); }
    var tipoDistinto = g.nota.some(function (n) { return n.type !== 'Nota'; });
    if (g.nota.length) out += h(SEC.temas) + dataTable(tipoDistinto ? [['N°', 700], ['Tema', 6000], ['Tipo', 1500]] : [['N°', 700], ['Tema', 6000]], g.nota.map(function (n, i) { return tipoDistinto ? [String(i + 1), n.text, n.type] : [String(i + 1), n.text]; }));
    if (g.duda.length) out += h(SEC.dudas) + dataTable([['Duda', 5200], ['Responder', 2300], ['Fecha', 1500]], g.duda.map(function (n) { return [n.text, n.resp, fd(n.date)]; }));
    if (g.acuerdo.length) out += h(SEC.acuerdos) + dataTable([['Acuerdo', 4500], ['Tipo', 1500], ['Responsable', 2000], ['Fecha', 1500]], g.acuerdo.map(function (n) { return [n.text, n.type, n.resp, fd(n.date)]; }));
    if (g.tarea.length) out += h(SEC.tareas) + dataTable([['Tarea', 4500], ['Tipo', 1500], ['Responsable', 2000], ['Fecha', 1500]], g.tarea.map(function (n) { return [n.text, n.type, n.resp, fd(n.date)]; }));
    if ((m.obs || '').trim()) out += para(run('Observaciones', { b: 1, color: GREEN, sz: 22 }), { before: 220, after: 80, keep: 1 }) + para(run(m.obs.trim()), { bdr: 'bottom', bsz: 4, bcol: LINE, after: 60 });
    if (m.nextD || m.nextT) out += h('Próxima reunión') + para(run([fd(m.nextD), m.nextT, m.place].filter(Boolean).join(' · ')), {});
    if (o.firmas) {
      var sg = function () { return '<w:tc><w:tcPr><w:tcW w:w="' + (W / 2) + '" w:type="dxa"/></w:tcPr>' + para(run('Firma', { color: '777777', sz: 18 }), { before: 900, bdr: 'top', bsz: 6, bcol: '222222', jc: 'center' }) + '</w:tc>'; };
      out += para('', { before: 200 }) + table([W / 2, W / 2], ['<w:tr>' + sg() + sg() + '</w:tr>'], true);
    }
    if (o.aviso && (o.avisoTxt || '').trim()) out += para(run(o.avisoTxt.trim(), { i: 1, sz: 18 }), { before: 300, shd: SAND });
    return out;
  }
  function docx(model) {
    var ids = {}, list = [], imgs = { id: function (l) { var k = l.d; if (!ids[k]) { list.push(l); ids[k] = list.length; } return ids[k]; } };
    var body = model.items.map(function (it, i) { return meetXml(it, i, model.opts, imgs); }).join('');
    var sect = '<w:sectPr><w:footerReference w:type="default" r:id="rIdFtr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
    var fld = function (n) { return '<w:fldSimple w:instr="' + n + '"><w:r><w:rPr><w:color w:val="777777"/><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r></w:fldSimple>'; };
    var ftr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '>' + para(run('Versión: ' + model.opts.version + ' · Generado con Pautea · Página ', { color: '777777', sz: 16 }) + fld('PAGE') + run(' de ', { color: '777777', sz: 16 }) + fld('NUMPAGES'), { before: 60 }) + '</w:ftr>';
    var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + body + sect + '</w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="es-CL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' +
      list.map(function (l, i) { return '<Relationship Id="rIdImg' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/logo' + (i + 1) + '.png"/>'; }).join('') + '</Relationships>';
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>';
    var root_ = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
    var files = [{ n: '[Content_Types].xml', d: B(ct) }, { n: '_rels/.rels', d: B(root_) }, { n: 'word/document.xml', d: B(doc) }, { n: 'word/styles.xml', d: B(styles) }, { n: 'word/footer1.xml', d: B(ftr) }, { n: 'word/_rels/document.xml.rels', d: B(rels) }];
    list.forEach(function (l, i) { files.push({ n: 'word/media/logo' + (i + 1) + '.png', d: b64(l.d) }); });
    return zip(files);
  }

  /* ---------- Excel / CSV ---------- */
  function tabla(model) {
    var ap = [['Reunión', 'Fecha reunión', 'Organización', 'Lugar', 'Tipo', 'Apunte', 'Responsable', 'Fecha comprometida', 'Estado']], re = [['Título', 'Fecha', 'Organización', 'Lugar', 'Asistentes', 'Reunión anterior', 'Fecha reunión anterior', 'Próxima reunión', 'Observaciones']];
    model.items.forEach(function (it) {
      var m = it.meet;
      re.push([m.title || 'Reunión sin título', fd(m.date), m.org || '', m.place || '', (m.att || []).join('; '), m.prevT || '', fd(m.prevD), [fd(m.nextD), m.nextT].filter(Boolean).join(' '), m.obs || '']);
      it.notes.forEach(function (n) { ap.push([m.title || 'Reunión sin título', fd(m.date), m.org || '', m.place || '', n.type, n.text, n.resp || '', fd(n.date), n.state || '']); });
    });
    return { ap: ap, re: re };
  }
  function colL(i) { return String.fromCharCode(65 + i); }
  function sheet(rows, widths) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
      rows.map(function (r, ri) { return '<row r="' + (ri + 1) + '">' + r.map(function (v, ci) { return '<c r="' + colL(ci) + (ri + 1) + '" t="inlineStr"' + (ri === 0 ? ' s="1"' : ' s="2"') + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>';
  }
  function xlsx(model) {
    var t = tabla(model), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var styles = H + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2F5D62"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>';
    var wb = H + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Apuntes" sheetId="1" r:id="rId1"/><sheet name="Reuniones" sheetId="2" r:id="rId2"/></sheets></workbook>';
    var wr = H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var ct = H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
    var rr = H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    return zip([{ n: '[Content_Types].xml', d: B(ct) }, { n: '_rels/.rels', d: B(rr) }, { n: 'xl/workbook.xml', d: B(wb) }, { n: 'xl/_rels/workbook.xml.rels', d: B(wr) }, { n: 'xl/styles.xml', d: B(styles) },
      { n: 'xl/worksheets/sheet1.xml', d: B(sheet(t.ap, [26, 13, 18, 24, 14, 60, 18, 16, 12])) }, { n: 'xl/worksheets/sheet2.xml', d: B(sheet(t.re, [26, 13, 18, 24, 40, 24, 16, 18, 50])) }]);
  }
  function csv(model) { /* separador ; (Excel en español de Chile) y BOM para las tildes */
    var q = function (v) { v = String(v == null ? '' : v); return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\uFEFF' + tabla(model).ap.map(function (r) { return r.map(q).join(';'); }).join('\r\n') + '\r\n';
  }

  /* ---------- HTML para PDF (imprimir > Guardar como PDF) ---------- */
  function html(model) {
    var o = model.opts, e = x;
    var tb = function (cols, rows) { return '<table><tr>' + cols.map(function (c) { return '<th>' + e(c) + '</th>'; }).join('') + '</tr>' + rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + e(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var pages = model.items.map(function (it, idx) {
      var m = it.meet, g = groups(it.notes), s = '<section' + (idx ? ' class="pb"' : '') + '><div class="t"><span class="tt">ACTA DE REUNIÓN</span>' + (m.place ? '<span><b>Lugar:</b> ' + e(m.place) + '</span>' : '') + '</div>';
      s += '<table class="k"><tr><td class="l">Título de la reunión</td><td colspan="3">' + e(m.title || 'Reunión sin título') + '</td></tr><tr><td class="l">Organización</td><td>' + e(m.org || '') + (m.logo ? ' <img src="' + e(m.logo.d) + '" style="height:.6cm;vertical-align:middle">' : '') + '</td><td class="l">Fecha</td><td>' + e(fd(m.date)) + '</td></tr>';
      if ((m.prevT || '').trim() || m.prevD) s += '<tr><td class="l">Reunión anterior</td><td>' + e(m.prevT || '') + '</td><td class="l">Fecha reunión anterior</td><td>' + e(fd(m.prevD)) + '</td></tr>';
      s += '</table>';
      if (m.att && m.att.length) s += '<h2>Participantes</h2>' + tb(['N°', 'Nombre'], m.att.map(function (a, i) { return [i + 1, a]; }));
      var td = g.nota.some(function (n) { return n.type !== 'Nota'; });
      if (g.nota.length) s += '<h2>' + SEC.temas + '</h2>' + (td ? tb(['N°', 'Tema', 'Tipo'], g.nota.map(function (n, i) { return [i + 1, n.text, n.type]; })) : tb(['N°', 'Tema'], g.nota.map(function (n, i) { return [i + 1, n.text]; })));
      if (g.duda.length) s += '<h2>' + SEC.dudas + '</h2>' + tb(['Duda', 'Responder', 'Fecha'], g.duda.map(function (n) { return [n.text, n.resp, fd(n.date)]; }));
      if (g.acuerdo.length) s += '<h2>' + SEC.acuerdos + '</h2>' + tb(['Acuerdo', 'Tipo', 'Responsable', 'Fecha'], g.acuerdo.map(function (n) { return [n.text, n.type, n.resp, fd(n.date)]; }));
      if (g.tarea.length) s += '<h2>' + SEC.tareas + '</h2>' + tb(['Tarea', 'Tipo', 'Responsable', 'Fecha'], g.tarea.map(function (n) { return [n.text, n.type, n.resp, fd(n.date)]; }));
      if ((m.obs || '').trim()) s += '<h2>Observaciones</h2><div class="ob">' + e(m.obs.trim()).replace(/\n/g, '<br>') + '</div>';
      if (m.nextD || m.nextT) s += '<h2>Próxima reunión</h2><div>' + e([fd(m.nextD), m.nextT, m.place].filter(Boolean).join(' · ')) + '</div>';
      if (o.firmas) s += '<div class="fi"><div>Firma</div><div>Firma</div></div>';
      if (o.aviso && (o.avisoTxt || '').trim()) s += '<div class="av">' + e(o.avisoTxt.trim()) + '</div>';
      return s + '</section>';
    }).join('');
    var css = '@page{size:A4;margin:2cm}*{font-family:Arial,Helvetica,sans-serif;font-size:10pt;color:#222;box-sizing:border-box}body{margin:0}.pb{page-break-before:always}.t{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2pt solid #2f5d62;padding-bottom:4pt;margin-bottom:8pt}.tt{font-size:14pt;font-weight:bold;color:#2f5d62}h2{font-size:11pt;color:#2f5d62;margin:12pt 0 4pt;break-after:avoid}table{width:100%;border-collapse:collapse;margin-bottom:2pt}th{background:#2f5d62;color:#fff;text-align:left;padding:3pt 5pt}td{border:.5pt solid #d9d0bd;padding:3pt 5pt;vertical-align:top}tr{break-inside:avoid}.k td.l{background:#f3ead8;font-weight:bold;width:20%}.ob{border-bottom:.5pt solid #d9d0bd;padding-bottom:3pt}.av{font-style:italic;font-size:9pt;background:#f3ead8;padding:4pt 6pt;margin-top:14pt}.fi{display:flex;gap:40pt;margin-top:36pt}.fi div{flex:1;border-top:.5pt solid #222;text-align:center;color:#777;font-size:9pt;padding-top:2pt}.ft{position:fixed;bottom:0;left:0;right:0;font-size:8pt;color:#777}';
    return '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Acta de reunión</title><style>' + css + '</style></head><body>' + pages + '<div class="ft">Versión: ' + e(o.version) + ' · Generado con Pautea</div></body></html>';
  }

  var API = { docx: docx, xlsx: xlsx, csv: csv, html: html, zip: zip, crc32: crc32, tabla: tabla };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PActa = API;
})(typeof window !== 'undefined' ? window : globalThis);
