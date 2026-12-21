/* Caricatura disegnata a mano (SVG), ispirata a img/foto-dario-fabbri.jpg: testa calva e allungata, fronte alta, orecchie in fuori,
   sopracciglia sottili, camicia azzurra a collo aperto sotto giacca blu. Barba corta sulla mascella, sopracciglia folte, palpebre pesanti. Non è una foto e non è una persona reale:
   la didascalia "Caricatura generata, non è Dario Fabbri" sta sempre accanto.
   Espressioni: 0 pensa, 1 sopracciglio alzato, 2 sorride, 3 ironico, 4 perplesso. m=1: bocca aperta (parla). */
var K='#1c1c1c',X=['pensa','sopracciglio','sorride','ironico','perplesso'];
function face(e,m){
 var b='stroke="'+K+'" stroke-width="4.8" stroke-linecap="round" fill="none"',s='',
  line=function(d){return '<path d="'+d+'" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';},
  mo=m?'<ellipse cx="70" cy="94" rx="7.5" ry="5.5" fill="#7a2d2d" stroke="'+K+'" stroke-width="2.2"/>':'';
 // giacca, camicia a collo aperto, microfono
 s+='<path d="M8 170 L22 128 Q70 108 118 128 L132 170 Z" fill="#1f2a44" stroke="#12192b" stroke-width="2"/>';
 s+='<path d="M60 96 L60 120 Q70 127 80 120 L80 96 Z" fill="#e6bf9c"/>';
 s+='<path d="M49 119 L70 154 L91 119 L82 112 L70 128 L58 112 Z" fill="#a9c9ea" stroke="#12192b" stroke-width="1.5" stroke-linejoin="round"/>';
 s+='<path d="M49 119 L62 170 M91 119 L78 170" stroke="#12192b" stroke-width="2" fill="none"/><rect x="80" y="140" width="4" height="8" rx="2" fill="#12192b"/>';
 s+='<g transform="translate(-7 0) scale(1.1 1)">';
 // orecchie, testa allungata e affusolata verso il mento
 s+='<ellipse cx="44" cy="64" rx="5.5" ry="11" fill="#e8c09b" stroke="'+K+'" stroke-width="2"/><ellipse cx="96" cy="64" rx="5.5" ry="11" fill="#e8c09b" stroke="'+K+'" stroke-width="2"/>';
 s+='<path d="M45 48Q45 12 70 12Q95 12 95 48L94 72Q91 104 70 113Q49 104 46 72Z" fill="#f1cfae" stroke="'+K+'" stroke-width="2.2" stroke-linejoin="round"/><path d="M54 24Q62 17 75 19" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>';
 // barba corta: ombra sulla mascella, sul mento e sui baffi
 s+='<path d="M46 72Q51 105 70 113Q89 105 94 72Q91 93 82 100Q70 107 58 100Q49 93 46 72Z" fill="#8a7565" opacity=".32"/><path d="M60 91Q70 86 80 91Q70 92 60 91Z" fill="#6f5d50" opacity=".55"/><ellipse cx="70" cy="106" rx="8" ry="3.5" fill="#8a7565" opacity=".3"/>';
 // guance incavate, occhi, naso lungo
 s+='<path d="M55 76Q54 88 58 97M85 76Q86 88 82 97" stroke="#c9a07c" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>';
 s+='<path d="M54 60Q59 57.3 64 60M76 60Q81 57.3 86 60" stroke="'+K+'" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
 var px=e==0?1.5:e==4?-1.5:0,py=e==0||e==4?-1.5:0;
 s+='<ellipse cx="59" cy="63" rx="4.8" ry="'+(e==1?3:2.4)+'" fill="#fff" stroke="'+K+'" stroke-width="1.5"/><ellipse cx="81" cy="63" rx="4.8" ry="3" fill="#fff" stroke="'+K+'" stroke-width="1.5"/><circle cx="'+(59+px)+'" cy="'+(63+py)+'" r="2.1" fill="'+K+'"/><circle cx="'+(81+px)+'" cy="'+(63+py)+'" r="2.1" fill="'+K+'"/>';
 s+='<path d="M70 64L67 83Q70 86 74 83" stroke="'+K+'" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 if(e==0)s+='<path d="M51 54L66 57" '+b+'/><path d="M74 57L89 54" '+b+'/>'+(m?mo:line('M62 95L78 95'))+'<circle cx="118" cy="34" r="3" fill="#9aa3b2"/><circle cx="126" cy="22" r="4.5" fill="#9aa3b2"/>';
 if(e==1)s+='<path d="M51 56L66 55" '+b+'/><path d="M74 50Q84 38 91 48" '+b+'/>'+(m?mo:line('M61 95Q71 98 81 90'));
 if(e==2)s+='<path d="M51 56Q58 50 66 54" '+b+'/><path d="M74 54Q82 50 89 56" '+b+'/>'+(m?mo:'<path d="M58 91Q70 103 82 91" fill="#fff" stroke="'+K+'" stroke-width="2.4" stroke-linejoin="round"/>');
 if(e==3)s+='<path d="M51 56L66 55" '+b+'/><path d="M74 52Q83 43 91 50" '+b+'/>'+(m?mo:line('M60 95Q69 97 74 95Q79 92 82 88'));
 if(e==4)s+='<path d="M51 51Q58 47 66 53" '+b+'/><path d="M74 53Q82 47 89 51" '+b+'/>'+(m?mo:line('M61 96Q66 91 70 95Q75 99 80 94'))+'<path d="M99 36q3 -8 9 -4" stroke="#9aa3b2" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="104" cy="46" r="2" fill="#9aa3b2"/>';
 s+='</g>';
 return '<svg viewBox="0 0 140 170" role="img" aria-label="Avatar: '+X[e]+'">'+s+'</svg>';
}
