/* Caricatura disegnata a mano (SVG). Espressioni: 0 pensa, 1 sopracciglio alzato, 2 sorride, 3 ironico, 4 perplesso. m=1: bocca aperta (parla).
   Non è una foto e non è una persona reale: la didascalia "Caricatura generata, non è Dario Fabbri" sta sempre accanto. */
var K='#1c1c1c',X=['pensa','sopracciglio','sorride','ironico','perplesso'];
function face(e,m){
 var b='stroke="'+K+'" stroke-width="5" stroke-linecap="round" fill="none"',s='';
 s+='<path d="M14 170 L24 124 Q70 104 116 124 L126 170 Z" fill="#1f2a44" stroke="#12192b" stroke-width="2"/><rect x="60" y="96" width="20" height="22" fill="#e6bf9c"/><path d="M52 112 L70 144 L88 112 Q70 120 52 112 Z" fill="#a9c9ea" stroke="#12192b" stroke-width="1.5"/>';
 s+='<ellipse cx="41" cy="65" rx="6" ry="11" fill="#e8c09b" stroke="'+K+'" stroke-width="2"/><ellipse cx="99" cy="65" rx="6" ry="11" fill="#e8c09b" stroke="'+K+'" stroke-width="2"/>';
 s+='<path d="M41 52Q41 20 70 20Q99 20 99 52L98 74Q92 104 70 106Q48 104 42 74Z" fill="#f1cfae" stroke="'+K+'" stroke-width="2.2" stroke-linejoin="round"/><path d="M52 30Q62 24 74 26" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/>';
 var px=e==0?1.5:e==4?-1.5:0,py=e==0||e==4?-1.5:0;
 s+='<ellipse cx="58" cy="63" rx="5" ry="'+(e==1?3:2.2)+'" fill="#fff" stroke="'+K+'" stroke-width="1.6"/><ellipse cx="82" cy="63" rx="5" ry="3.2" fill="#fff" stroke="'+K+'" stroke-width="1.6"/><circle cx="'+(58+px)+'" cy="'+(63+py)+'" r="2.2" fill="'+K+'"/><circle cx="'+(82+px)+'" cy="'+(63+py)+'" r="2.2" fill="'+K+'"/>';
 s+='<path d="M70 66L66 82Q70 85 75 82" stroke="'+K+'" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 var mo=m?'<ellipse cx="70" cy="93" rx="8" ry="6" fill="#7a2d2d" stroke="'+K+'" stroke-width="2.2"/>':'';
 if(e==0)s+='<path d="M49 53L65 57" '+b+'/><path d="M75 57L91 53" '+b+'/>'+(m?mo:'<path d="M61 92L79 92" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round"/>')+'<circle cx="118" cy="34" r="3" fill="#9aa3b2"/><circle cx="126" cy="22" r="4.5" fill="#9aa3b2"/>';
 if(e==1)s+='<path d="M49 55L65 54" '+b+'/><path d="M75 49Q86 36 94 47" '+b+'/>'+(m?mo:'<path d="M60 93Q71 97 82 88" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round" fill="none"/>');
 if(e==2)s+='<path d="M49 55Q57 48 65 53" '+b+'/><path d="M75 53Q83 48 91 55" '+b+'/>'+(m?mo:'<path d="M57 89Q70 102 83 89" fill="#fff" stroke="'+K+'" stroke-width="2.4" stroke-linejoin="round"/>');
 if(e==3)s+='<path d="M49 55L65 54" '+b+'/><path d="M75 51Q84 42 93 49" '+b+'/>'+(m?mo:'<path d="M58 92Q68 95 74 92Q80 89 84 86" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round" fill="none"/>');
 if(e==4)s+='<path d="M49 50Q57 46 65 52" '+b+'/><path d="M75 52Q83 46 91 50" '+b+'/>'+(m?mo:'<path d="M60 94Q65 89 70 93Q75 97 80 92" stroke="'+K+'" stroke-width="2.4" stroke-linecap="round" fill="none"/>')+'<path d="M96 36q3 -8 9 -4" stroke="#9aa3b2" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="101" cy="46" r="2" fill="#9aa3b2"/>';
 return '<svg viewBox="0 0 140 170" role="img" aria-label="Avatar: '+X[e]+'">'+s+'</svg>';
}
