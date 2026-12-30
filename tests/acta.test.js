const assert=require('assert'),A=require('../acta.js');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNkYPhfz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC';
const model={items:[{meet:{title:'Seguimiento',date:'2026-12-30',org:'MINSAL',logo:{d:png,w:10,h:10},place:'Santiago, Región Metropolitana',att:['Ana'],prevT:'',prevD:'',nextD:'',nextT:'',obs:'Línea 1\nLínea 2'},
 notes:[{kind:'nota',type:'Nota',text:'Tema <1>',resp:'',date:'',state:''},{kind:'duda',type:'Duda',text:'¿B?',resp:'Ana',date:'2027-01-05',state:''},{kind:'acuerdo',type:'Decisión',text:'V2',resp:'',date:'',state:''},{kind:'tarea',type:'Compromiso',text:'Minuta',resp:'Ana',date:'2027-01-02',state:'Pendiente'}]}],
 opts:{firmas:false,aviso:true,avisoTxt:'Aviso 72 horas',version:'2026/12/30 10:15'}};
function entries(u){const dv=new DataView(u.buffer,u.byteOffset),n=dv.getUint16(u.length-12,true);let p=dv.getUint32(u.length-6,true);const o={};
 for(let i=0;i<n;i++){const nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),crc=dv.getUint32(p+16,true),sz=dv.getUint32(p+20,true),lho=dv.getUint32(p+42,true),nm=Buffer.from(u.subarray(p+46,p+46+nl)).toString();
  const off=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true),d=u.subarray(off,off+sz);assert.strictEqual(A.crc32(d),crc,'crc '+nm);o[nm]=Buffer.from(d);p+=46+nl+el+cl}return o}
const d=entries(A.docx(model)),x=d['word/document.xml'].toString();
['[Content_Types].xml','word/document.xml','word/footer1.xml','word/media/logo1.png'].forEach(k=>assert.ok(d[k],k));
['ACTA DE REUNIÓN','Título de la reunión','Organización','Fecha reunión anterior'].forEach(t=>assert.ok(x.includes(t)||t==='Fecha reunión anterior'));
assert.ok(!x.includes('Fecha reunión anterior'),'sin fila anterior si está vacía');
['Temas tratados','Dudas','Acuerdos','Tareas','Observaciones','Aviso 72 horas'].forEach(t=>assert.ok(x.includes(t),t));
assert.ok(x.includes('Tema &lt;1&gt;'),'escapa XML');assert.ok(!x.includes('>Firma<'),'sin firmas por defecto');
const x2=A.docx(Object.assign({},model,{opts:Object.assign({},model.opts,{firmas:true})}));assert.ok(Buffer.from(x2).toString('latin1').includes('Firma'));
const e=entries(A.xlsx(model));assert.ok(e['xl/worksheets/sheet1.xml'].toString().includes('Compromiso'));
assert.ok(A.csv(model).startsWith('\uFEFFReunión;'));assert.ok(A.html(model).includes('ACTA DE REUNIÓN'));
console.log('acta.test.js OK');
