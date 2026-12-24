/* Chicnuit : calendrier avec prix, recherche, visite 3D, contact. Aucune librairie. */
(function(){
"use strict";
var D=document,C=JSON.parse(D.getElementById("cfg").textContent),T=C.t,L=C.lang,R=C.racine;
var $=function(s,e){return(e||D).querySelector(s)},$$=function(s,e){return[].slice.call((e||D).querySelectorAll(s))};
var calme=matchMedia("(prefers-reduced-motion:reduce)").matches;
var loc={fr:"fr-FR",en:"en-GB",de:"de-DE"}[L];
var euro=function(n,c){return new Intl.NumberFormat(loc,{style:"currency",currency:"EUR",minimumFractionDigits:c?0:2,maximumFractionDigits:c?0:2}).format(n)};
var J=864e5,jour=function(s){var p=s.split("-");return Date.UTC(+p[0],p[1]-1,+p[2])},iso=function(t){return new Date(t).toISOString().slice(0,10)};
var court=function(t){return new Intl.DateTimeFormat(loc,{day:"numeric",month:"short",timeZone:"UTC"}).format(t)};
var n=function(x){return x+" "+(x>1?T.nuits:T.nuit)};
var auj=function(){var d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())};

/* ------------------------------------------------ tarifs et disponibilités */
var tarifs=null,attente=null;
function charger(){return attente||(attente=fetch(R+"tarifs.json").then(function(r){return r.json()}).then(function(j){j.t0=jour(j.debut);tarifs=j;return j}).catch(function(e){attente=null;throw e}))}
function nuit(s,t){var l=tarifs.l[s],i=Math.round((t-tarifs.t0)/J);if(i<0||i>=l.p.length||t<auj())return null;return{libre:l.o[i]==="1"&&l.p[i]>0,prix:l.p[i]*l.k,min:+l.m[i]||1}}
/* renvoie {ok, total} ou {raison} */
function sejour(s,a,b,v){var l=tarifs.l[s],nb=Math.round((b-a)/J),somme=0,x;if(v>l.max)return{raison:T.trop};
  for(var i=0;i<nb;i++){x=nuit(s,a+i*J);if(!x||!x.libre)return{raison:T.pas_libre};if(!i&&nb<x.min)return{raison:T.min_nuits.replace("{n}",x.min)};somme+=x.prix}
  somme+=Math.max(0,v-l.inclus)*l.sup*nb*l.k;return{ok:1,nuits:nb,total:Math.round(somme*100)/100}}
function lien(s,a,b,v){var l=C.apts[s],nb=Math.round((b-a)/J);return"https://www.beds24.com/booking2.php?propid="+l.p+"&checkin="+iso(a)+"&checkout="+iso(b)+"&numadult="+v+"&numnight="+nb+"&lang="+L+"&referer=Site&br1-"+l.r+"=Book"}

/* ------------------------------------------------ calendrier */
function Calendrier(el,o){ // o.slugs, o.change(a,b), o.titre
  var a=o.a||null,b=o.b||null,mois=null,moi={};
  var premier=function(t){var d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)},plus=function(t,k){var d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+k,1)};
  var libre=function(t){return o.slugs.some(function(s){var x=nuit(s,t);return x&&x.libre})};
  var prix=function(t){var m=null;o.slugs.forEach(function(s){var x=nuit(s,t);if(x&&x.libre&&(m===null||x.prix<m))m=x.prix});return m};
  /* jour de départ possible : toutes les nuits depuis l'arrivée sont libres dans UN même logement */
  var depart=function(t){if(!a||t<=a)return false;return o.slugs.some(function(s){for(var k=a;k<t;k+=J){var x=nuit(s,k);if(!x||!x.libre)return false}return(t-a)/J>=nuit(s,a).min})};
  function dessiner(){
    if(!mois)mois=premier(a||auj());var h=premier(auj()),fin=tarifs.t0+(tarifs.l[o.slugs[0]].p.length-1)*J,choixDep=a&&!b;
    var s='<div class="nav"><button type="button" data-n="-1" aria-label="'+T.prec+'"'+(mois<=h?" disabled":"")+'>‹</button><p aria-live="polite">'+(choixDep?T.a_dep:(a&&b?court(a)+" – "+court(b):T.a_choix))+'</p><button type="button" data-n="1" aria-label="'+T.suiv+'"'+(plus(mois,1)>fin?" disabled":"")+'>›</button></div><div class="mois2">';
    for(var m=0;m<(o.un?1:2);m++){var d0=plus(mois,m),nb=Math.round((plus(d0,1)-d0)/J),dec=(new Date(d0).getUTCDay()+6)%7;
      s+='<div class="mo"><h4>'+new Intl.DateTimeFormat(loc,{month:"long",year:"numeric",timeZone:"UTC"}).format(d0)+'</h4><div class="gr">';
      for(var w=0;w<7;w++)s+="<span>"+new Intl.DateTimeFormat(loc,{weekday:"short",timeZone:"UTC"}).format(Date.UTC(2024,0,1+w)).slice(0,2)+"</span>";
      for(var i=0;i<dec;i++)s+="<i></i>";
      for(i=0;i<nb;i++){var t=d0+i*J,p=prix(t),li=libre(t),de=choixDep&&depart(t),ok=choixDep?(de||(t<=a&&li)||(t>a&&li)):li,c="j";
        if(a===t)c+=" d"+(b?" r":"");if(b===t)c+=" f";if(a&&b&&t>a&&t<b)c+=" e";
        s+='<button type="button" class="'+c+'" data-t="'+t+'"'+(ok?"":" disabled")+' aria-label="'+new Intl.DateTimeFormat(loc,{day:"numeric",month:"long",timeZone:"UTC"}).format(t)+(li&&p?", "+euro(p,1):"")+'">'+(i+1)+(li&&p&&ok?"<small>"+Math.round(p)+"</small>":"")+"</button>"}
      s+="</div></div>"}
    el.innerHTML=s+"</div>";}
  el.addEventListener("click",function(e){var x=e.target.closest("button");if(!x)return;e.stopPropagation();
    if(x.dataset.n){mois=plus(mois,+x.dataset.n);dessiner();var g=$('[data-n="'+x.dataset.n+'"]',el);if(g&&!g.disabled)g.focus();return}
    var t=+x.dataset.t;if(!t)return;
    if(!a||b||t<=a||!depart(t)){a=t;b=null}else b=t;
    dessiner();var f=$('[data-t="'+t+'"]',el);if(f)f.focus({preventScroll:true});o.change(a,b)});
  moi.dessiner=dessiner;moi.vider=function(){a=b=null;dessiner();o.change(a,b)};moi.poser=function(x,y){a=x;b=y;mois=x?premier(x):null;dessiner();o.change(a,b)};
  return moi}

function compteur(el,max,f){var v=2,o=$("output",el),b=$$("button",el);v=Math.min(v,max);function m(){o.textContent=v;b[0].disabled=v<=1;b[1].disabled=v>=max}
  b[0].onclick=function(){v=Math.max(1,v-1);m();f(v)};b[1].onclick=function(){v=Math.min(max,v+1);m();f(v)};m();return{get v(){return v},set:function(x){v=Math.min(max,Math.max(1,x));m();f(v)}}}

var souvenir={lire:function(){try{var j=JSON.parse(sessionStorage.getItem("cn")||"null");return j&&j.a>=auj()?j:null}catch(e){return null}},ecrire:function(a,b,v){try{sessionStorage.setItem("cn",JSON.stringify({a:a,b:b,v:v}))}catch(e){}}};

/* ------------------------------------------------ prix « dès » sur les cartes */
var cartes=$$("[data-carte]");
function prixDes(){cartes.forEach(function(c){var s=c.dataset.carte,m=null;for(var t=auj(),k=0;k<330;k++,t+=J){var x=nuit(s,t);if(x&&x.libre&&(m===null||x.prix<m))m=x.prix}
  c.classList.remove("non");var p=$(".px",c),b=$(".b",c);if(m===null){p.textContent=T.pas_libre;c.classList.add("non")}else p.innerHTML=T.des+" "+euro(m,1)+"<small>/ "+T.nuit+"</small>";b.textContent=T.decouvrir;b.href=c.dataset.href})}

/* ------------------------------------------------ recherche de l'accueil */
var ch=$("#recherche");
if(ch){var bulle=$(".bulle",ch),voile=$(".voile"),bA=$("[data-q=a]",ch),bD=$("[data-q=d]",ch),A=null,B=null,slugs=Object.keys(C.apts),cal=null,vv=compteur($(".pas",ch),4,function(){if(A&&B)chercher(false)}),etat=$(".etat");
  var ouvre=function(o){if(o&&!cal){charger().then(function(){cal=Calendrier(bulle,{slugs:slugs,change:chg});var s=souvenir.lire();cal.dessiner();placer();montre(true)});return}if(o)placer();montre(o)};
  var montre=function(o){bulle.classList.toggle("ouvert",o);voile.classList.toggle("ouvert",o);bA.setAttribute("aria-expanded",o)};
  var placer=function(){var r=ch.getBoundingClientRect();bulle.classList.toggle("enhaut",innerWidth>820&&innerHeight-r.bottom<430&&r.top>430)};
  var chg=function(a,b){A=a;B=b;$("b",bA).textContent=a?court(a):T.choisir;$("b",bD).textContent=b?court(b):T.choisir;bA.classList.toggle("actif",!a);bD.classList.toggle("actif",!!a&&!b);if(a&&b)setTimeout(function(){montre(false);chercher(true)},260)};
  bA.onclick=bD.onclick=function(e){e.stopPropagation();ouvre(!bulle.classList.contains("ouvert"))};
  voile.onclick=function(){montre(false)};D.addEventListener("click",function(e){if(!ch.contains(e.target))montre(false)});
  D.addEventListener("keydown",function(e){if(e.key==="Escape"&&bulle.classList.contains("ouvert")){montre(false);bA.focus()}});
  ch.addEventListener("submit",function(e){e.preventDefault();if(A&&B)chercher(true);else ouvre(true)});
  var chercher=function(va){charger().then(function(){souvenir.ecrire(A,B,vv.v);var ok=0;
    cartes.map(function(c){var s=c.dataset.carte,r=sejour(s,A,B,vv.v),p=$(".px",c),b=$(".b",c);c.classList.toggle("non",!r.ok);
      if(r.ok){ok++;p.innerHTML=euro(r.total)+"<small>"+n(r.nuits)+", "+vv.v+" "+(vv.v>1?T.pers:T.pers.replace(/s$/,""))+"</small>";if(C.apts[s].d){b.textContent=T.demander;b.href=c.dataset.href+"#contact"}else{b.textContent=T.reserver;b.href=lien(s,A,B,vv.v)}}
      else{p.textContent=r.raison;b.textContent=T.autres_dates;b.href=c.dataset.href+"#dates"}return{c:c,o:r.ok?0:1}}).sort(function(x,y){return x.o-y.o}).forEach(function(x){x.c.parentNode.appendChild(x.c)});
    etat.textContent=ok?(ok>1?T.r_ok.replace("{n}",ok):T.r_1)+" · "+court(A)+" – "+court(B):T.r_0;etat.classList.toggle("zero",!ok);
    if(va)$("#logements").scrollIntoView({behavior:calme?"auto":"smooth"})})};
}
if(cartes.length){var pd=function(){charger().then(function(){if(!(ch&&A&&B))prixDes()}).catch(function(){})};"requestIdleCallback"in window?requestIdleCallback(pd,{timeout:1500}):setTimeout(pd,300)}

/* ------------------------------------------------ réservation, page logement */
var re=$("#resa");
if(re){var sl=re.dataset.slug,zone=$(".cal",re),rec=$(".reca",re),a1=null,b1=null,bas=$(".bas"),
  voy=compteur($(".pas",re),C.apts[sl].m,function(){maj()}),
  maj=function(){if(!(a1&&b1)){rec.hidden=true;return}var r=sejour(sl,a1,b1,voy.v);souvenir.ecrire(a1,b1,voy.v);rec.hidden=false;
    var dem=C.apts[sl].d;rec.innerHTML='<div class="l"><span>'+court(a1)+" – "+court(b1)+", "+n(Math.round((b1-a1)/J))+'</span><span class="px">'+(r.ok?euro(r.total):"")+"</span></div>"+(r.ok?(dem?'<a class="b" href="#contact">'+T.demander+'</a><p class="petit">'+T.a_dem+"</p>":'<a class="b" href="'+lien(sl,a1,b1,voy.v).replace(/&/g,"&amp;")+'">'+T.reserver+'</a><p class="petit">'+T.a_pay+" "+T.a_cau_c+"</p>"):'<p class="ret er">'+r.raison+"</p>");
    var k=$("[name=dates]");if(k)k.value=court(a1)+" – "+court(b1)+", "+voy.v+" "+T.pers;if(bas&&r.ok)$(".px",bas).innerHTML=euro(r.total)+"<small>"+n(r.nuits)+"</small>"};
  charger().then(function(){var c=Calendrier(zone,{slugs:[sl],un:1,change:function(a,b){a1=a;b1=b;maj()}}),s=souvenir.lire();zone.style.minHeight="";if(s&&s.b){voy.set(s.v);c.poser(s.a,s.b)}else c.dessiner();
    var m=null;for(var t=auj(),k=0;k<330;k++,t+=J){var x=nuit(sl,t);if(x&&x.libre&&(m===null||x.prix<m))m=x.prix}if(bas&&m!==null&&!(s&&s.b))$(".px",bas).innerHTML=T.des+" "+euro(m,1)+"<small>/ "+T.nuit+"</small>"});
  if(bas&&"IntersectionObserver"in window)new IntersectionObserver(function(e){bas.classList.toggle("cache",e[0].isIntersecting)}).observe(re);
}

/* ------------------------------------------------ couverture : l'Alsace d'abord, puis le film des logements, en boucle.
   Animations réduites ou économie de données : rien ne part seul, le bouton lance le film. */
var film0=$(".film video"),vu0=true,pf=$(".pausef");
if(film0){var ICO=function(p){return p?'<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>':'<svg viewBox="0 0 16 16"><path d="M4 2l10 6-10 6z"/></svg>'},att=0,sobre=calme||!!(navigator.connection&&navigator.connection.saveData),
  bouton=function(p){pf.innerHTML=ICO(p);pf.setAttribute("aria-label",p?T.pause:T.lire);pf.classList.add("ok")},
  lance=function(){clearTimeout(att);if(!film0.src)film0.src=R+"img/"+(innerWidth<=700?"film-m.mp4":"film.mp4");var p=film0.play();p&&p.catch(function(){film0.classList.remove("ok");film0.dataset.stop="1";bouton(false)})};
  film0.addEventListener("playing",function(){film0.classList.add("ok");bouton(true)});
  film0.addEventListener("ended",function(){film0.classList.remove("ok");if(sobre){film0.dataset.stop="1";bouton(false)}else att=setTimeout(function(){if(vu0&&!film0.dataset.stop&&!D.body.classList.contains("visite"))lance()},9000)});
  pf.onclick=function(){if(film0.dataset.stop||(film0.paused&&!film0.classList.contains("ok"))){delete film0.dataset.stop;lance()}else{film0.pause();clearTimeout(att);film0.dataset.stop="1";bouton(false)}};
  if(sobre){film0.dataset.stop="1";bouton(false)}else{var go=function(){att=setTimeout(function(){if(!film0.dataset.stop)lance()},6500)};if(D.readyState==="complete")go();else addEventListener("load",go)}
  if("IntersectionObserver"in window)new IntersectionObserver(function(e){vu0=e[0].isIntersecting;if(!film0.src||film0.dataset.stop||film0.ended)return;vu0?film0.play().catch(function(){}):film0.pause()}).observe(film0)}

/* ------------------------------------------------ cartes qui suivent la souris */
if(matchMedia("(hover:hover)").matches&&!calme)cartes.forEach(function(c){c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect();c.style.setProperty("--ry",((e.clientX-r.left)/r.width-.5)*7+"deg");c.style.setProperty("--rx",(.5-(e.clientY-r.top)/r.height)*5+"deg")});c.addEventListener("pointerleave",function(){c.style.setProperty("--ry","0deg");c.style.setProperty("--rx","0deg")})});

/* ------------------------------------------------ visite 3D : chaque photo est posée sur les murs d'une boîte, la caméra marche dedans */
var VS="attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
var FS="precision highp float;varying vec2 u;uniform sampler2D t;uniform vec4 r;uniform vec2 v;uniform vec4 k;uniform vec3 c;"+
"float z(vec2 q){vec4 a=vec4((v.x-q.x)/(v.x-r.x),(q.x-v.x)/(r.z-v.x),(v.y-q.y)/(v.y-r.y),(q.y-v.y)/(r.w-v.y));a=pow(max(a,0.),vec4(10.));return 1./pow(a.x+a.y+a.z+a.w+1.,.1);}"+
"void main(){vec2 p=k.xy+u*k.zw,q=p;for(int i=0;i<9;i++){float d=z(q);q=v+(p-v)*max(d-c.z,.02)/d+c.xy*(1./d-1.);}gl_FragColor=texture2D(t,q);}";
var borne=function(x,a,b){return x<a?a:x>b?b:x};
/* dessine(px,py,z) : regard gauche-droite (-1..1), haut-bas (-1..1), avancée (0..1). Sans WebGL, la photo zoome et glisse. */
function Moteur(cv,img){
  var gl=null,S=null,U={},k0=[.5,.5,1,1];
  try{gl=cv.getContext("webgl",{alpha:false,antialias:false,powerPreference:"low-power"})}catch(e){}
  if(gl){var sh=function(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},P=gl.createProgram();
    gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);
    if(!gl.getProgramParameter(P,gl.LINK_STATUS))gl=null;else{gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var pl=gl.getAttribLocation(P,"p");gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
      ["r","v","k","c"].forEach(function(x){U[x]=gl.getUniformLocation(P,x)});gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(x){gl.texParameteri(gl.TEXTURE_2D,x[0],x[1])});
      cv.addEventListener("webglcontextlost",function(e){e.preventDefault();gl=null;cv.style.display="none"})}}
  function cadre(){var W=cv.parentNode.clientWidth,H0=cv.parentNode.clientHeight,d=Math.min(devicePixelRatio||1,1.8);if(!S||!W)return;
    /* une photo en hauteur sur un écran large : on rétrécit la vue au lieu de n'en montrer qu'une bande */
    /* écran en hauteur : image moins haute pour voir au moins 58 % de la largeur de la pièce */
    var ri=S.w/S.h,H=img?Math.min(H0,W/(ri*.5)):H0,haut=(H0-H)*.4,larg=ri<1?Math.min(W,H*ri/.72):W,kw=1,kh=1,ra=larg/H;[cv,img].forEach(function(o){if(o){o.style.width=larg+"px";o.style.left=(W-larg)/2+"px";o.style.height=H+"px";o.style.top=haut+"px"}});
    if(ra>ri)kh=ri/ra;else kw=ra/ri;k0=[kw*.94,kh*.94];if(gl){cv.width=larg*d;cv.height=H*d;gl.viewport(0,0,cv.width,cv.height)}}
  var axe=function(c,k,p){c=borne(c,k/2,1-k/2);return p<0?c+(k/2-c)*-p:c+(1-k/2-c)*p};
  return{gl:function(){return!!gl},cadre:cadre,
    charge:function(p,fini){var i=new Image();i.decoding="async";i.onerror=function(){fini(false)};
      i.onload=function(){S={w:i.naturalWidth,h:i.naturalHeight,r:p.r,v:p.v,f:p.f};/* mur le plus proche : on n'avance jamais plus loin que la moitié, sinon l'image se tord */
      var m=1/Math.max(p.v[0]/(p.v[0]-p.r[0]),(1-p.v[0])/(p.r[2]-p.v[0]),p.v[1]/(p.v[1]-p.r[1]),(1-p.v[1])/(p.r[3]-p.v[1]));S.a=Math.min(.36*p.f,.42*m);S.c=Math.min(1,.04/(1/m-1)/.045)*p.f;S.z=.1+.3*(1-S.a/.36);if(gl){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,i);gl.uniform4f(U.r,p.r[0],p.r[1],p.r[2],p.r[3]);gl.uniform2f(U.v,p.v[0],p.v[1])}else if(img){img.src=i.src;img.style.transformOrigin=p.v[0]*100+"% "+p.v[1]*100+"%"}cadre();fini(true)};i.src=p.i+"-1440.webp"},
    dessine:function(px,py,z){if(!S)return;
      if(!gl){if(img)img.style.transform="scale("+(1.14+z*.6)+") translate("+(-px*5.5)+"%,"+(-py*4)+"%)";return}
      var e=1-S.z*z,kw=k0[0]*e,kh=k0[1]*e,kx=axe(S.v[0],kw,px*.94),ky=axe(S.v[1],kh,py*.94);gl.uniform4f(U.k,kx-kw/2,ky-kh/2,kw,kh);
      gl.uniform3f(U.c,px*.045*S.c,py*.028*S.c,(.25+.75*z)*S.a);gl.drawArrays(gl.TRIANGLES,0,3)}}}

/* aperçu vivant dans la page : la pièce bouge doucement, un toucher ouvre la visite */
var vues=C.v||[],indice=function(s){for(var i=0;i<vues.length;i++)if(vues[i].s===s)return i;return 0};
$$(".scene").forEach(function(el){if(calme||!vues.length)return;var cv=$("canvas",el),m=Moteur(cv,null),vu=false,t0=0,pret=false,p=vues[indice(el.dataset.visite)].p.filter(function(x){return $("img",el).getAttribute("src").indexOf(x.i)===0})[0];if(!m.gl()||!p)return;
  function tour(t){if(!vu||D.body.classList.contains("visite"))return;if(!t0)t0=t;var s=(t-t0)/1000;m.dessine(Math.sin(s*.5)*.8,Math.sin(s*.33)*.3,.35-.35*Math.cos(s*.4));cv.classList.add("ok");requestAnimationFrame(tour)}
  new IntersectionObserver(function(e){var o=e[0].isIntersecting;if(o===vu)return;vu=o;if(!o)return;if(pret)requestAnimationFrame(tour);else m.charge(p,function(ok){if(ok){pret=true;requestAnimationFrame(tour)}})},{rootMargin:"60px"}).observe(el);
  addEventListener("resize",function(){if(pret)m.cadre()});D.addEventListener("finvisite",function(){if(pret&&vu)requestAnimationFrame(tour)})});

/* la visite en plein écran */
var Visite=null;
function creerVisite(){
  var d=D.createElement("dialog");d.className="vis";d.setAttribute("aria-label",T.d3_play);
  var ic={av:"M12 20V5M5 11l7-7 7 7",re:"M12 4v15M5 13l7 7 7-7",g:"M15 5l-7 7 7 7",d:"M9 5l7 7-7 7",x:"M6 6l12 12M18 6L6 18",pause:"M9 6v12M15 6v12",play:"M8 5.500v13l11-6.500z"},I=function(k){return'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic[k]+'"/></svg>'},
  B=function(k,l,c){return'<button type="button" class="'+(c||"")+'" data-k="'+k+'" aria-label="'+l+'" title="'+l+'">'+I(k)+"</button>"};
  d.innerHTML='<div class="vz"><img alt=""><canvas aria-hidden="true"></canvas><i class="noir"></i></div><div class="vh"><div class="vl">'+vues.map(function(v,i){return'<button type="button" data-l="'+i+'">'+v.n+"</button>"}).join("")+"</div>"+B("x",T.fermer,"vx")+'</div><p class="vaide">'+T.d3_aide+'</p><div class="vp">'+B("av",T.d3_av)+B("re",T.d3_re)+'</div><div class="vb"><div class="vt" aria-live="polite"><b></b><span></span></div><div class="vn">'+B("g",T.d3_prec)+B("pause",T.d3_stop,"vj")+B("d",T.d3_suiv)+'</div><div class="vm"></div><a class="b"></a></div>';
  D.body.appendChild(d);
  var z=$(".vz",d),img=$("img",d),noir=$(".noir",d),m=Moteur($("canvas",d),img),aide=$(".vaide",d),bj=$(".vj",d);if(m.gl())img.style.display="none";
  var L=0,N=0,auto=true,x=0,y=0,a=0,tx=0,ty=0,ta=0,t0=0,duree=5600,prete=false,passe=false,ouvert=false,av=0,boucle=0,jeton=0;
  var pieces=function(){return vues[L].p};
  function jouer(o){auto=o;t0=0;bj.innerHTML=I(o?"pause":"play");bj.setAttribute("aria-label",o?T.d3_stop:T.d3_play);bj.title=o?T.d3_stop:T.d3_play;if(o)aide.classList.add("fini");demande()}
  function demande(){if(!boucle&&ouvert)boucle=requestAnimationFrame(image)}
  function image(t){boucle=0;if(!ouvert)return;
    if(prete){if(auto){if(!t0)t0=t;var s=borne((t-t0)/duree,0,1),e=s*s*(3-2*s),dir=pieces()[N].d;tx=(-.75+1.5*e)*dir;ty=Math.sin(e*3.1416)*-.15;ta=.92*e;if(s>=1&&!passe){passe=true;suite(1)}}
      if(av)ta=borne(ta+av*.012,0,1);
      var g=auto?.22:.13;x+=(tx-x)*g;y+=(ty-y)*g;a+=(ta-a)*g;m.dessine(x,y,a)}
    if(auto||av||Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(ta-a)>.0015)demande()}
  function precharge(p){if(p)(new Image()).src=p.i+"-1440.webp"}
  function piece(l,n){var nouveau=l!==L||!$(".vm",d).children.length,j=++jeton;L=l;N=n;var p=pieces()[N];
    if(nouveau){$(".vm",d).innerHTML=pieces().map(function(q,i){return'<button type="button" data-n="'+i+'" aria-label="'+q.n+'"><img src="'+q.i+'-420.webp" alt="" width="84" height="56"></button>'}).join("");$$(".vl button",d).forEach(function(b,i){b.setAttribute("aria-pressed",i===L);if(i===L)b.scrollIntoView({inline:"center",block:"nearest"})});var b=$(".vb .b",d);b.textContent=T.decouvrir;b.href=vues[L].u;b.hidden=!!(re&&re.dataset.slug===vues[L].s)}
    $$(".vm button",d).forEach(function(b,i){b.setAttribute("aria-current",i===N);if(i===N&&b.scrollIntoView)b.scrollIntoView({inline:"center",block:"nearest"})});
    $(".vt b",d).textContent=p.n;$(".vt span",d).textContent=(N+1)+"/"+pieces().length+" · "+vues[L].n;
    noir.classList.add("on");setTimeout(function(){if(j!==jeton)return;prete=false;m.charge(p,function(ok){if(j!==jeton)return;passe=false;if(!ok){suite(1);return}x=tx=auto?-.75*p.d:0;y=ty=0;a=ta=auto?0:.12;t0=0;prete=true;m.dessine(x,y,a);noir.classList.remove("on");demande();precharge(pieces()[N+1])})},prete?300:0)}
  function suite(k){var n=N+k,l=L;if(n>=pieces().length){l=(L+1)%vues.length;n=0}else if(n<0){l=(L+vues.length-1)%vues.length;n=vues[l].p.length-1}piece(l,n)}
  function main(){if(auto)jouer(false);aide.classList.add("fini")}
  d.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
    if(b.dataset.l)piece(+b.dataset.l,0);else if(b.dataset.n)piece(L,+b.dataset.n);
    else switch(b.dataset.k){case"x":d.close();break;case"g":suite(-1);break;case"d":suite(1);break;case"pause":jouer(!auto);break;case"av":case"re":if(e.detail===0){main();ta=borne(ta+(b.dataset.k==="av"?.25:-.25),0,1);demande()}}});
  $$(".vp button",d).forEach(function(b){var s=b.dataset.k==="av"?1:-1;b.addEventListener("pointerdown",function(e){e.preventDefault();main();ta=borne(ta+s*.1,0,1);av=s;demande()});["pointerup","pointerleave","pointercancel"].forEach(function(n){b.addEventListener(n,function(){av=0})})});
  var doigts={},ecart=0;
  z.addEventListener("pointerdown",function(e){doigts[e.pointerId]=[e.clientX,e.clientY];z.setPointerCapture(e.pointerId);z.classList.add("tenu");ecart=0});
  z.addEventListener("pointermove",function(e){var o=doigts[e.pointerId];if(!o)return;var ids=Object.keys(doigts);
    if(ids.length>1){doigts[e.pointerId]=[e.clientX,e.clientY];var p=doigts[ids[0]],q=doigts[ids[1]],k=Math.hypot(p[0]-q[0],p[1]-q[1]);if(ecart){main();ta=borne(ta+(k-ecart)/260,0,1);demande()}ecart=k;return}
    var dx=e.clientX-o[0],dy=e.clientY-o[1];if(auto&&Math.abs(dx)+Math.abs(dy)<5)return;main();tx=borne(tx-dx/z.clientWidth*2.6,-1,1);ty=borne(ty-dy/z.clientHeight*2.2,-1,1);doigts[e.pointerId]=[e.clientX,e.clientY];demande()});
  ["pointerup","pointercancel"].forEach(function(n){z.addEventListener(n,function(e){delete doigts[e.pointerId];ecart=0;if(!Object.keys(doigts).length)z.classList.remove("tenu")})});
  z.addEventListener("wheel",function(e){e.preventDefault();main();ta=borne(ta-e.deltaY*.0016,0,1);demande()},{passive:false});
  z.addEventListener("dblclick",function(){main();ta=ta>.6?.1:1;demande()});
  d.addEventListener("keydown",function(e){var k=e.key;if(k==="ArrowRight")suite(1);else if(k==="ArrowLeft")suite(-1);else if(k==="ArrowUp"||k==="ArrowDown"){main();ta=borne(ta+(k==="ArrowUp"?.12:-.12),0,1);demande()}else return;e.preventDefault()});
  d.addEventListener("close",function(){ouvert=false;D.body.classList.remove("visite");D.dispatchEvent(new Event("finvisite"));if(film&&film.src&&!film.dataset.stop&&!film.ended)film.play().catch(function(){})});
  addEventListener("resize",function(){if(ouvert&&prete){m.cadre();m.dessine(x,y,a)}});
  return{ouvrir:function(s){D.body.classList.add("visite");if(film)film.pause();d.showModal();ouvert=true;prete=false;noir.classList.add("on");aide.classList.add("fini");jouer(true);$(".vm",d).innerHTML="";piece(s?indice(s):0,0)},etat:function(){return{l:L,n:N,x:x,a:a,auto:auto,gl:m.gl(),prete:prete}},boite:d}}
var film=$(".film video");
if(vues.length&&"HTMLDialogElement"in window)D.addEventListener("click",function(e){var b=e.target.closest("[data-visite]");if(!b)return;e.preventDefault();e.stopPropagation();Visite=Visite||creerVisite();window.cnVisite=Visite;Visite.ouvrir(b.dataset.visite)});

/* ------------------------------------------------ petites choses */
var pi=$(".piste");if(pi)$$(".fl").forEach(function(b){b.onclick=function(){pi.scrollBy({left:(b.classList.contains("d")?1:-1)*($("img",pi).clientWidth+18),behavior:calme?"auto":"smooth"})}});
var gm=$(".gm button");if(gm)gm.onclick=function(){var z=gm.closest(".gm"),f=D.createElement("iframe");f.src=z.dataset.src;f.title=gm.textContent;z.innerHTML="";z.classList.add("on");z.appendChild(f)};
var re3=$(".relief svg");if(re3&&"IntersectionObserver"in window)new IntersectionObserver(function(e,o){if(e[0].isIntersecting){re3.classList.add("vu");o.disconnect()}},{threshold:.35}).observe(re3);
$$("form[data-contact]").forEach(function(f){var t0=Date.now(),ret=$(".ret",f),b=$("button",f),lib=b.textContent;
  f.addEventListener("submit",function(e){e.preventDefault();var d={};new FormData(f).forEach(function(v,k){d[k]=v});if(d.website)return;var dit=function(m,c){ret.textContent=m;ret.className="ret t "+c};
    if(!d.nom||!/^\S+@\S+\.\S+$/.test(d.email||"")||!d.message){dit(T.k_vide,"er");return}b.disabled=true;b.textContent=T.k_envoi;
    fetch("https://nestreply.com/api/contact",{method:"POST",headers:{"Content-Type":"text/plain"},body:JSON.stringify({nom:d.nom,email:d.email,message:(d.dates?"Dates souhaitées : "+d.dates+"\n\n":"")+d.message,entreprise:"Chicnuit — "+f.dataset.contact,offre:f.dataset.contact,site:location.href,origine:"chicnuit",t0:t0,website2:""})})
    .then(function(r){return r.json()}).then(function(j){if(!j.ok)throw 0;dit(T.k_ok,"ok");f.reset()}).catch(function(){dit(T.k_ko,"er")}).then(function(){b.disabled=false;b.textContent=lib})})});
})();
