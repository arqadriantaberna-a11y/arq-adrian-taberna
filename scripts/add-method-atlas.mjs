/* ARQ. ADRIÁN TABERNA — MÉTODO + ATLAS · Contenidos documentados.
   Builds new static sections from verified existing project assets.
   Does not rewrite original architecture, CALIGO, Newsletter or image files. */
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {join,basename,extname} from "node:path";
import sharp from "sharp";

const root="out";
const base="https://arqadriantaberna-a11y.github.io/arq-adrian-taberna/";
const data=JSON.parse(readFileSync("static-site/research-data.json","utf8"));
const work=JSON.parse(readFileSync("static-site/editorial-data.json","utf8"));
const css=readFileSync("static-site/research.css","utf8");
if(data.method.length!==5||data.concepts.length!==3)throw Error("Método requiere cinco etapas y Atlas tres ensayos");
const cssDir=join(root,"research");
mkdirSync(cssDir,{recursive:true});
writeFileSync(join(cssDir,"research.css"),css);
const outImgDir=join(root,"images","research-responsive");
mkdirSync(outImgDir,{recursive:true});
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;":"&quot;"}[c]));
const usedImages=new Map();
const allImagePaths=new Set([
 ...data.method.map(x=>x.image),
 ...data.concepts.map(x=>x.cover),
 ...work.projects.map(x=>x.cover)
]);
for(const original of allImagePaths){
 const input=join(root,original);
 if(!existsSync(input))throw Error("Falta imagen original: "+original);
 const m=await sharp(input).metadata();
 if(!m.width||!m.height)throw Error("Faltan dimensiones: "+original);
 const specs=[480,960].filter(w=>w<m.width);
 const name=basename(original,extname(original)).replace(/[^a-z0-9_-]/gi,"-");
 const key=original.split("/").slice(-2,-1)[0].replace(/[^a-z0-9_-]/gi,"-")+"-"+name;
 const variants=[];
 for(const width of specs){
  const filename=key+"-"+width+".webp";
  const target=join(outImgDir,filename);
  await sharp(input).rotate().resize({width,withoutEnlargement:true}).webp({quality:82,effort:4}).toFile(target);
  const actual=await sharp(target).metadata();
  if(Math.abs(actual.width/actual.height-m.width/m.height)>0.02)throw Error("Proporción de imagen alterada: "+original);
  variants.push({file:"images/research-responsive/"+filename,width});
 }
 usedImages.set(original,{variants,width:m.width,height:m.height});
}
function img(original,alt,depth,lazy=true,sizes="(max-width: 750px) calc(100vw - 38px), 50vw"){
 const info=usedImages.get(original);if(!info)throw Error("Imagen no documentada: "+original);
 let attrs='src="'+depth+esc(original)+'" alt="'+esc(alt)+'" width="'+info.width+'" height="'+info.height+'" decoding="async" loading="'+(lazy?"lazy":"eager")+'"';
 if(info.variants.length){
   attrs+=' srcset="'+info.variants.map(v=>depth+v.file+" "+v.width+"w").join(", ")+'" sizes="'+esc(sizes)+'"';
 }
 return '<img '+attrs+'>';
}
function header(depth,active=""){
 const nav=[["Arquitectura",depth+"#proyectos","arquitectura"],["Método",depth+"metodo/","metodo"],
 ["Atlas",depth+"atlas/","atlas"],["CALIGO",depth+"revista/caligo/","caligo"],["Contacto",depth+"#contacto","contacto"]];
 return '<header class="rs-header"><a class="rs-logo" href="'+depth+'">Adrián Taberna · Arquitecto</a><nav class="rs-nav" aria-label="Navegación de investigación">'+
 nav.map(([label,href,id])=>'<a href="'+href+'"'+(id===active?' aria-current="page"':"")+'>'+label+'</a>').join("")+'</nav></header>';
}
function layout(depth,title,description,slug,og,main,active=""){
 const canonical=base+slug;
 const page='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
 '<title>'+esc(title)+' — Arq. Adrián Taberna</title>'+
 '<meta name="description" content="'+esc(description)+'">'+
 '<meta name="theme-color" content="#f0ece5">'+
 '<meta property="og:type" content="article"><meta property="og:title" content="'+esc(title)+' — Arq. Adrián Taberna">'+
 '<meta property="og:description" content="'+esc(description)+'"><meta property="og:image" content="'+base+og+'">'+
 '<link rel="canonical" href="'+canonical+'">'+
 '<link rel="stylesheet" href="'+depth+'editorial/editorial.css">'+
 '<link rel="stylesheet" href="'+depth+'research/research.css">'+
 '</head><body class="rs-page"><a class="skip-link" href="#contenido">Saltar al contenido</a>'+
 header(depth,active)+'<main id="contenido" class="rs-wrap">'+main+'</main>'+
 '<footer class="rs-footer"><span>© Adrián Taberna · Arquitectura y pensamiento</span><a href="'+depth+'#contacto">Contacto profesional ↗</a></footer></body></html>';
 return page;
}
const note='<p class="rs-note">Esta lectura se apoya en proyectos y documentos ya publicados. Describe criterios y relaciones visibles; no reconstruye una cronología de trabajo ni presenta estudios conceptuales como obras construidas.</p>';
const displayProject=p=>{
 const project=work.projects.find(x=>x.id===p);if(!project)throw Error("Proyecto no localizado: "+p);return project;
};
function projectCards(slugs,depth){
 return '<div class="rs-related" aria-label="Proyectos vinculados">'+slugs.map(s=>{
  const p=displayProject(s);
  return '<a href="'+depth+'proyectos/'+p.id+'/">'+img(p.cover,p.title,depth)+
   '<small>'+esc(p.status)+' · '+esc(p.categoryLabel)+'</small><strong>'+esc(p.title)+'</strong>'+
   '<span class="rs-link">Leer proyecto <span aria-hidden="true">↗</span></span></a>';
 }).join("")+'</div>';
}
function methodPage(){
 const depth="../";
 const stages=data.method.map(stage=>'<section class="rs-stage" id="'+esc(stage.slug)+'">'+
 '<div class="rs-stage-media"><figure>'+img(stage.image,stage.imageAlt,depth)+
 '<figcaption>'+esc(stage.imageCaption)+'</figcaption></figure></div>'+
 '<div class="rs-stage-copy"><span class="rs-label">'+stage.index+' / 05 · Método</span>'+
 '<h2>'+esc(stage.title)+'</h2><p class="rs-stage-lead">'+esc(stage.key)+'</p><p>'+esc(stage.text)+'</p>'+
 '<div class="rs-stage-source"><strong>Qué documenta el caso</strong>'+esc(stage.evidence)+'</div></div></section>').join("");
 const content='<div class="rs-topline"><span>Práctica / Investigación</span><span>01 · Método</span></div>'+
 '<section class="rs-hero"><div><span class="rs-label">Arquitectura · Diseño · Documentación</span><h1>El método<br><em>como práctica.</em></h1></div>'+
 '<p>Del uso a la decisión espacial; del croquis al plano; del plano a una representación que no sustituya el proyecto.</p></section>'+
 '<section class="rs-intro"><div><span class="rs-label">Criterios de trabajo</span><h2>Proyectar también es comprobar.</h2></div>'+
 '<div><p>Una arquitectura no se justifica solamente por su apariencia. Para poder discutirla es necesario reconocer qué pregunta aborda, qué decisión ordena el conjunto, de qué manera se representa y qué queda por resolver. Esta sección propone un marco de lectura para esos problemas y lo contrasta con documentación existente, en lugar de presentar una fórmula invariable de cinco pasos.</p>'+
 '<p>Casa Patio sirve como primer caso de estudio porque su material publicado reúne planta, cortes, esquemas, croquis y visualizaciones que permiten confrontar una misma hipótesis espacial desde escalas distintas. Los materiales se muestran tal como fueron publicados: no se atribuye una secuencia cronológica a imágenes que no están fechadas.</p>'+note+'</div></section>'+
 '<nav class="rs-method-index" aria-label="Etapas de lectura">'+data.method.map(s=>'<a href="#'+s.slug+'">'+s.index+' / '+esc(s.key)+'</a>').join("")+'</nav>'+
 stages+'<div class="rs-next"><article><span class="rs-label">Caso de estudio / AT–001</span><h3>Casa Patio.</h3>'+
 '<p>Un proyecto conceptual leído a través de una decisión espacial verificable: el patio central organiza la distribución, las vistas y la relación con el exterior.</p>'+
 '<a class="rs-link" href="../proyectos/casa-patio/">Estudiar Casa Patio <span aria-hidden="true">↗</span></a></article>'+
 '<article><span class="rs-label">Investigación</span><h3>Atlas.</h3>'+
 '<p>Los conceptos que aparecen en diferentes proyectos no cumplen siempre la misma función. El Atlas reúne esas variaciones para poder compararlas.</p>'+
 '<a class="rs-link" href="../atlas/">Explorar el Atlas <span aria-hidden="true">↗</span></a></article></div>';
 const filename=join(root,"metodo","index.html");
 mkdirSync(join(root,"metodo"),{recursive:true});
 writeFileSync(filename,layout(depth,"Método de proyecto","Una lectura del método proyectual de Adrián Taberna a través de uso, hipótesis espacial, croquis, documentación y representación.","metodo/","images/casa-patio-new/casa-08.jpeg",content,"metodo"));
}
function atlasIndex(){
 const depth="../";
 const cards=data.concepts.map(c=>'<article class="rs-atlas-card"><a href="./'+c.slug+'/" class="rs-atlas-image" aria-label="Leer '+esc(c.title)+'">'+
 img(c.cover,c.imageAlt,depth,true,c.index==="01"?"100vw":"(max-width:750px) 100vw, 50vw")+'</a>'+
 '<div class="rs-atlas-meta"><span class="rs-label">'+c.index+' / Concepto</span><span class="rs-count">AT / Investigación</span></div>'+
 '<h2><a href="./'+c.slug+'/">'+esc(c.title)+'</a></h2><p>'+esc(c.subtitle)+'. '+esc(c.lead)+'</p>'+
 '<a href="./'+c.slug+'/" class="rs-link">Leer ensayo <span aria-hidden="true">↗</span></a></article>').join("");
 const content='<div class="rs-topline"><span>Atlas / Investigación arquitectónica</span><span>03 conceptos publicados</span></div>'+
 '<section class="rs-hero"><div><span class="rs-label">Archivo conceptual · AT</span><h1>Atlas de<br><em>arquitectura.</em></h1></div>'+
 '<p>Vacío, límite y luz: tres palabras que cambian de significado según el problema espacial que se intenta resolver.</p></section>'+
 '<section class="rs-intro"><div><span class="rs-label">Una investigación en marcha</span><h2>Relacionar, no repetir.</h2></div>'+
 '<div><p>El Atlas no es un diccionario de definiciones abstractas. Cada entrada examina una cuestión arquitectónica a partir de obras y documentación del propio portfolio: qué operación permite, qué cambia de escala y dónde deja de ser una idea general para convertirse en una decisión concreta.</p>'+
 '<p>Estas primeras tres entradas forman un archivo breve y revisable. Otros conceptos podrán sumarse cuando haya material y argumentos suficientes, no para completar una lista vacía.</p>'+note+'</div></section>'+
 '<section class="rs-atlas-grid" aria-label="Ensayos conceptuales">'+cards+'</section>'+
 '<div class="rs-next"><article><span class="rs-label">El problema y sus instrumentos</span><h3>Conocer el método.</h3>'+
 '<p>El Atlas puede leerse junto al proceso de proyecto: croquis, planos y representaciones permiten poner a prueba sus hipótesis.</p>'+
 '<a href="../metodo/" class="rs-link">Explorar Método <span aria-hidden="true">↗</span></a></article>'+
 '<article><span class="rs-label">Proyectos construidos como argumentos</span><h3>Volver al archivo.</h3>'+
 '<p>Cada concepto conduce a proyectos conceptuales o académicos claramente identificados, con documentación completa y sin atribuciones inventadas.</p>'+
 '<a href="../#proyectos" class="rs-link">Ver arquitectura <span aria-hidden="true">↗</span></a></article></div>';
 mkdirSync(join(root,"atlas"),{recursive:true});
 writeFileSync(join(root,"atlas","index.html"),
  layout(depth,"Atlas de arquitectura","Atlas arquitectónico de Adrián Taberna: ensayos sobre el vacío, el límite y la luz en proyectos conceptuales y académicos.","atlas/","images/casa-patio-new/casa-08.jpeg",content,"atlas"));
}
function atlasEntry(c){
 const depth="../../";
 const content='<div class="rs-topline"><span><a href="../">← Atlas arquitectónico</a></span><span>Concepto '+c.index+' / 03</span></div>'+
 '<header class="rs-concept-head"><span class="rs-label">Investigación · Arquitectura y pensamiento</span>'+
 '<h1>'+esc(c.title)+'.</h1><p>'+esc(c.lead)+'</p></header>'+
 '<figure class="rs-concept-figure">'+img(c.cover,c.imageAlt,depth,false,"100vw")+
 '<figcaption>Documentación del portfolio · '+esc(c.imageAlt)+'. Representación publicada; no fotografía de obra ejecutada.</figcaption></figure>'+
 '<section class="rs-concept-text"><div><span class="rs-label">'+c.index+' / Ensayo</span><h2 style="font:400 clamp(2rem,3.8vw,4.1rem)/1.1 Georgia,serif;letter-spacing:-.045em;margin:18px 0">'+esc(c.subtitle)+'</h2></div>'+
 '<div class="rs-rich-copy">'+c.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join("")+
 '<p class="rs-note">Nota editorial: estas relaciones son interpretaciones del material publicado. Los proyectos asociados conservan sus estados conceptual o académico, y no se presentan como obras construidas.</p></div></section>'+
 '<section class="rs-feature"><div><span class="rs-label">Cruces / Proyectos</span><h2>Un concepto.<br>Varias operaciones.</h2><p>Las relaciones que se presentan a continuación se apoyan en los libros de proyecto ya publicados. El valor de cada referencia está en las diferencias, no en volver a encontrar la misma palabra.</p></div>'+
 '<div><span class="rs-label">Seguir leyendo</span><p>Consultá los proyectos y su documentación antes de aceptar cualquier interpretación como una verdad cerrada.</p>'+
 (c.newsletter?'<a class="rs-link" href="../../newsletter/'+c.newsletter+'/">Ensayo relacionado del Newsletter ↗</a>':'')+'</div></section>'+
 projectCards(c.projects,depth)+
 '<div class="rs-next"><article><span class="rs-label">Colección completa</span><h3>Continuar el Atlas.</h3><a class="rs-link" href="../">Volver a los conceptos ↗</a></article>'+
 '<article><span class="rs-label">Documentación</span><h3>Del concepto al dibujo.</h3><a class="rs-link" href="../../metodo/">Explorar Método ↗</a></article></div>';
 const folder=join(root,"atlas",c.slug);mkdirSync(folder,{recursive:true});
 writeFileSync(join(folder,"index.html"),layout(depth,c.title+" — Atlas arquitectónico",c.subtitle+". "+c.lead,"atlas/"+c.slug+"/",c.cover,content,"atlas"));
}
methodPage();
atlasIndex();
for(const concept of data.concepts)atlasEntry(concept);

/* Conservative main-site insertion: one editorial doorway, existing modules
   and original navigation remain intact. */
let home=readFileSync(join(root,"index.html"),"utf8");
if(home.includes('id="rs-research-section"'))throw Error("La portada ya tiene sección de investigación");
const homeBlock='<section class="rs-home-section" id="rs-research-section" aria-labelledby="rs-research-heading">'+
 '<div class="rs-home-heading"><div><span class="rs-label">Método · Investigación</span><h2 id="rs-research-heading">La arquitectura<br>como pensamiento.</h2></div>'+
 '<p>La práctica no termina en un render. Los dibujos, la documentación y la investigación permiten discutir cómo se organiza un espacio y qué decisiones lo hacen posible. Explorá el método de lectura y un Atlas de conceptos relacionados con proyectos reales del portfolio.</p></div>'+
 '<div class="rs-home-links"><a href="./metodo/"><div><span>01 / Método</span><strong>Del uso al dibujo.</strong><span>Observación, hipótesis y documentación</span></div><span aria-hidden="true">↗</span></a>'+
 '<a href="./atlas/"><div><span>02 / Atlas</span><strong>Ideas que construyen.</strong><span>Vacío, límite y luz</span></div><span aria-hidden="true">↗</span></a></div></section>';
const anchor='  <section class="notebook" id="cuaderno"';
if(home.split(anchor).length!==2)throw Error("No se encontró el comienzo aprobado del Newsletter");
home=home.replace(anchor,homeBlock+'\n'+anchor);
const stylesheet='<link rel="stylesheet" href="./research/research.css">';
if(home.split("</head>").length!==2)throw Error("Head de portada inesperado");
home=home.replace("</head>",stylesheet+'\n</head>');
const desktop='<div class="nav-submenu"><a href="#perfil">Perfil</a><a href="#perfil">Experiencia</a><a href="#contacto">Contacto</a></div>';
if(home.split(desktop).length!==2)throw Error("Submenú Estudio no encontrado");
home=home.replace(desktop,'<div class="nav-submenu"><a href="#perfil">Perfil</a><a href="#perfil">Experiencia</a><a href="./metodo/">Método</a><a href="./atlas/">Atlas</a><a href="#contacto">Contacto</a></div>');
const mobile='<div class="menu-index-group"><small>Contenido</small>';
if(home.split(mobile).length!==2)throw Error("Menú móvil Contenido no encontrado");
home=home.replace(mobile,'<div class="menu-index-group"><small>Investigación</small><a href="./metodo/">• Método</a><a href="./atlas/">• Atlas</a></div>'+mobile);
for(const s of ['id="real-form-handlers"','id="ed-work-index"','id="revista"','id="cuaderno"','id="contacto"']){
 if(!home.includes(s))throw Error("Se perdió módulo de portada: "+s);
}
writeFileSync(join(root,"index.html"),home);

/* Case pilot: link to researched concept and published method WITHOUT changing
   its original 34 figures, renderings, plans, image order, or narrative. */
const caseFile=join(root,"proyectos","casa-patio","index.html");
let caseHtml=readFileSync(caseFile,"utf8");
const beforeCount=(caseHtml.match(/<figure\b/gi)||[]).length;
const caseAnchor='<details class="ed-project-image-index ed-case-image-index">';
if(caseHtml.split(caseAnchor).length!==2)throw Error("No se encontró índice original de Casa Patio");
const module='<aside class="rs-case-bridge" aria-label="Lectura complementaria del proyecto"><div><span class="rs-label">AT–001 / Lectura proyectual</span>'+
 '<h2>La idea y sus pruebas.</h2></div><div><p>Casa Patio permite confrontar una decisión espacial con plantas, cortes, esquemas y croquis que ya forman parte de su documentación. Esta lectura no afirma una cronología de diseño ni sustituye el book original.</p>'+
 '<div class="rs-actions"><a class="rs-link" href="../../metodo/">Explorar Método ↗</a><a class="rs-link" href="../../atlas/el-vacio/">Estudiar el vacío ↗</a></div></div></aside>';
caseHtml=caseHtml.replace(caseAnchor,module+caseAnchor);
caseHtml=caseHtml.replace('</head>','<link rel="stylesheet" href="../../research/research.css"></head>');
if((caseHtml.match(/<figure\b/gi)||[]).length!==beforeCount||beforeCount<30)throw Error("La intervención alteró las imágenes de Casa Patio");
writeFileSync(caseFile,caseHtml);
const expected=[
 "metodo/index.html","atlas/index.html","atlas/el-vacio/index.html","atlas/el-limite/index.html","atlas/la-luz/index.html"
];
for(const p of expected)if(!existsSync(join(root,p)))throw Error("No se generó el recurso "+p);
console.log("Investigación publicada: Método (5 instrumentos), Atlas (3 ensayos) y vínculo al piloto Casa Patio.");
console.log("Integridad: "+beforeCount+" figuras de Casa Patio intactas, portada y publicaciones conservadas.");
console.log("Imágenes adaptables del módulo: "+usedImages.size+" fuentes originales, sin sobrescrituras.");
