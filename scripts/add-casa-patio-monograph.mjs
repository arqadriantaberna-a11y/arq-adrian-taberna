/* CASA PATIO / AT–001 — MONOGRAFÍA DE PROYECTO
   Append a source-grounded architectural argument to the already-generated
   project page. Do not modify the geometry or the content/order of ANY image. */
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";

const root="out";
const pagePath=join(root,"proyectos","casa-patio","index.html");
const source=JSON.parse(readFileSync("static-site/casa-patio-monograph.json","utf8"));
const stylesheet=readFileSync("static-site/casa-patio-monograph.css","utf8");
const folder=join(root,"research");
mkdirSync(folder,{recursive:true});
writeFileSync(join(folder,"casa-patio-monograph.css"),stylesheet);

let page=readFileSync(pagePath,"utf8");
if(page.includes('id="lectura-critica"'))throw Error("Casa Patio: monografía ya instalada");
if(source.project!=="casa-patio"||source.sections.length!==6||source.documents.length!==10)throw Error("Estructura de monografía incompleta");
const originalFigures=(page.match(/<figure\b/gi)||[]).length;
const originalImages=[...page.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map(x=>x[1]);
if(originalFigures!==34)throw Error("Casa Patio no tiene las 34 figuras originales: "+originalFigures);
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function count(haystack,needle){return haystack.split(needle).length-1;}
function anchor(id){return "cpmono-doc-"+id;}

const docs=new Map();
for(const d of source.documents){
 if(!/^[a-z0-9-]+$/.test(d.key)||docs.has(d.key))throw Error("Documento duplicado o no válido: "+d.key);
 const full='src="../../images/casa-patio-new/'+d.image+'"';
 if(count(page,full)!==1)throw Error("Falta archivo único en el book original: "+d.image);
 const context=page.slice(Math.max(0,page.indexOf(full)-95),page.indexOf(full)+310);
 if(!context.includes('<img')||!context.includes(esc(d.alt)))throw Error("Imagen/caption discordante: "+d.image);
 page=page.replace(full,'id="'+anchor(d.key)+'" '+full);
 docs.set(d.key,d);
}
const nav=source.sections.map(s=>'<li><a href="#cpmono-'+esc(s.id)+'"><span>'+esc(s.heading)+'</span><small>'+esc(s.number)+'</small></a></li>').join("\n");
const facts=source.facts.map(([key,value])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd></div>').join("\n");
const evidenceMarkup=keys=>{
 const items=keys.map(key=>{
  const doc=docs.get(key);if(!doc)throw Error("Referencia inexistente "+key);
  return '<a href="#'+anchor(key)+'" aria-label="Ir a '+esc(doc.caption)+' en el book original">'+
   '<small>'+esc(doc.number)+'</small><span>'+esc(doc.caption)+'<span>'+esc(doc.kind)+'</span></span>'+
   '<span class="cpmono-open" aria-hidden="true">↘</span></a>';
 }).join("\n");
 return '<aside class="cpmono-evidence" aria-label="Documentos que permiten contrastar esta lectura">'+
  '<div><span class="cpmono-section-label">Documentos para contrastar</span><span class="cpmono-section-label">Book original ↘</span></div>'+
  '<div class="cpmono-evidence-list">'+items+'</div>'+
  '<p class="cpmono-evidence-note">Los accesos conducen directamente a los planos, dibujos o imágenes ya publicados. No se agregaron ilustraciones ni se reinterpretó la geometría.</p></aside>';
};
const chapters=source.sections.map(s=>{
 if(!/^[a-z0-9-]+$/.test(s.id)||s.paragraphs.length<2)throw Error("Capítulo incompleto: "+s.id);
 return '<section class="cpmono-chapter" id="cpmono-'+esc(s.id)+'" aria-labelledby="cpmono-'+esc(s.id)+'-heading">'+
 '<div class="cpmono-chapter-head"><span class="cpmono-kicker">'+esc(s.overline)+'</span>'+
 '<span class="cpmono-chapter-num" aria-hidden="true">'+esc(s.number)+'</span>'+
 '<h3 id="cpmono-'+esc(s.id)+'-heading">'+esc(s.heading)+'</h3></div>'+
 '<div class="cpmono-chapter-copy">'+s.paragraphs.map(text=>'<p>'+esc(text)+'</p>').join("\n")+
 evidenceMarkup(s.evidence)+'</div></section>';
}).join("\n");
const block='<article class="cpmono" id="lectura-critica" aria-labelledby="cpmono-title">'+
 '<div class="cpmono-topline"><span>'+esc(source.code)+' / Lectura arquitectónica</span><span>Monografía · 06 capítulos</span></div>'+
 '<header class="cpmono-header"><div><span class="cpmono-eyebrow">'+esc(source.overline)+'</span>'+
 '<h2 id="cpmono-title">'+esc(source.title)+'.</h2></div><p>'+esc(source.dek)+'</p></header>'+
 '<section class="cpmono-thesis" aria-label="Planteo de la monografía"><div><span class="cpmono-section-label">Punto de partida</span></div><div>'+
 source.intro.map(p=>'<p>'+esc(p)+'</p>').join("\n")+'</div></section>'+
 '<dl class="cpmono-facts">'+facts+'</dl>'+
 '<nav class="cpmono-chapters-nav" aria-label="Índice de la monografía">'+
 '<div class="cpmono-chapters-title"><strong>Índice de lectura.</strong><span class="cpmono-kicker">Seis aproximaciones</span></div>'+
 '<ol>'+nav+'</ol></nav>'+
 chapters+
 '<section class="cpmono-closing" aria-labelledby="cpmono-conclusion-title">'+
 '<div><span class="cpmono-eyebrow">Conclusión crítica</span><h3 id="cpmono-conclusion-title">'+esc(source.closingHeading)+'</h3></div>'+
 '<div>'+source.closing.map(p=>'<p>'+esc(p)+'</p>').join("\n")+'</div></section>'+
 '<div class="cpmono-credits"><p>'+esc(source.disclaimer)+'</p></div>'+
 '<nav class="cpmono-related" aria-label="Seguir investigando">'+
 '<a href="../../metodo/"><span><small>Del argumento a los instrumentos</small>Método proyectual</span><span aria-hidden="true">↗</span></a>'+
 '<a href="../../atlas/el-vacio/"><span><small>Ensayo relacionado</small>El vacío · Atlas</span><span aria-hidden="true">↗</span></a>'+
 '</nav></article>';

/* The previous small crosslink is replaced by the full source-grounded study.
   The original 34 figures and all existing project content remain untouched. */
const oldBridge=/<aside class="rs-case-bridge"[\s\S]*?<\/aside>/;
if((page.match(/<aside class="rs-case-bridge"/g)||[]).length!==1||!oldBridge.test(page))throw Error("Puente de Método/Atlas no encontrado");
page=page.replace(oldBridge,block);
if(count(page,'</head>')!==1)throw Error("Head de Casa Patio inválido");
page=page.replace('</head>','<link rel="stylesheet" href="../../research/casa-patio-monograph.css">\n</head>');

const revisedFigures=(page.match(/<figure\b/gi)||[]).length;
const revisedImages=[...page.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map(x=>x[1]);
if(revisedFigures!==originalFigures||JSON.stringify(originalImages)!==JSON.stringify(revisedImages))throw Error("Se alteró la documentación arquitectónica");
if(!page.includes('href="../../atlas/el-vacio/"')||!page.includes('href="../../metodo/"'))throw Error("Conexiones intelectuales faltantes");
for(const d of docs.values()){
 if(count(page,'id="'+anchor(d.key)+'"')!==1)throw Error("Falta enlace único a documento "+d.key);
}
writeFileSync(pagePath,page);
console.log("Casa Patio monografía AT–001: 6 capítulos, "+docs.size+" referencias contrastables.");
console.log("Documentación intacta: "+revisedFigures+" figuras, "+revisedImages.length+" imágenes en su orden original.");
console.log("Conexiones existentes con Método y Atlas preservadas. Página "+Buffer.byteLength(page,"utf8")+" bytes.");
