const F={in:'800 @ Inter',inm:'600 @ Inter',pj:'800 @ "Plus Jakarta Sans"',pjm:'600 @ "Plus Jakarta Sans"',arc:'900 @ Archivo',lg:'400 @ "League Gothic"',po:'700 @ "Passion One"',ur:'900 @ Urbanist',urm:'600 @ Urbanist',pf:'800 @ "Playfair Display"',pfi:'italic 700 @ "Playfair Display"',it:'400 @ Italiana',gil:'400 @ "Gilda Display"',ye:'400 @ "Yeseva One"',ka:'400 @ "Kaushan Script"',gv:'400 @ "Great Vibes"',sac:'400 @ Sacramento',bc:'600 @ "Barlow Condensed"',bci:'italic 800 @ "Barlow Condensed"',li:'400 @ "Lilita One"',al:'400 @ "Alfa Slab One"',isi:'italic 400 @ "Instrument Serif"'};
// row: text, font, size, options. k = key row. g = gradient, gl = glow size, gc = glow colour, a = entry move
const r=(t,f,z,o={})=>({t,f,z,...o}),k=(t,f,z,g,a,o={})=>({t,f,z,g,a,k:1,gl:42,gc:g[1],...o});
const S=[
// everyday lines
{n:'Quick Pop',note:'Words pop in, spoken word yellow',rows:[r('SUNO EK BAAT',"in",120),r('KAAM KI HAI',"in",120)],a:'pop',hl:'#ffdc2e',st:12},
{n:'Soft Rise',note:'Words rise out of a soft blur',rows:[r('small steps every',"pj",104),r('single morning',"pj",104)],a:'blurup'},
{n:'Colour Box',note:'Box moves with the spoken word',rows:[r('yeh galti aap bhi',"pj",100),r('roz karte ho',"pj",100)],a:'fade',box:'#6a4dff'},
{n:'Dim to Bright',note:'Waiting words dim, spoken bright',rows:[r('You were never',"ur",126),r('behind schedule',"ur",126)],dim:.26},
{n:'Fresh Ink',note:'Spoken word turns green and grows',rows:[r('PAISA NAHI',"po",170),r('TIME BACHAO',"po",170)],a:'rise',hl:'#4dff88',grow:.04,st:12},
{n:'Warm Fill',note:'Colour stays on words already said',rows:[r('Every great brand',"in",100),r('starts with trust',"in",100)],keep:['#ffe08a','#ff7a3d']},
// small line + glowing key word
{n:'Mango',note:'Key word drops in with warm glow',rows:[r('garmi ka asli',"pjm",84),k('SWAAD',"arc",190,['#fff0a0','#ff9d1c'],'slam')]},
{n:'Mint Pulse',note:'Letters rise, glow settles',rows:[r('your skin will',"urm",88),k('THANK',"ur",250,['#d9fff0','#1fe0a0'],'letters'),r('you later',"urm",88)]},
{n:'Violet Hour',note:'Key word sharpens out of blur',rows:[r('late night wali',"pjm",84),k('feeling',"pj",230,['#f0dcff','#a24bff'],'blur')]},
{n:'Ruby',note:'Key word wipes on from the left',rows:[r('ek baar mein',"bc",104,{tr:.03}),k('DHAMAKA',"lg",330,['#ffb0a8','#ff2340'],'wipe')]},
{n:'Clear Sky',note:'Key word slides up from behind',rows:[r('the easiest way to',"inm",80),k('BREATHE',"arc",165,['#f2fbff','#3fb4ff'],'up'),r('again',"inm",80)]},
{n:'Lime Hit',note:'Fast scale hit with a flash',rows:[r('ab nahi toh',"pjm",88),k('KAB?',"po",350,['#f8ffb0','#b4f000'],'hit')]},
// serif
{n:'Old Gold',note:'Light sweeps over gold serif',rows:[r('CRAFTED WITH',"gil",66,{tr:.2}),k('Patience',"pf",215,['#fff3c4','#c98a1b'],'shine',{gl:24})],slow:1},
{n:'Rose Serif',note:'Italic word fades in from blur',rows:[r('she always',"gil",108),k('knew',"pfi",290,['#ffe9ec','#f08aa0'],'blur',{gl:26})],slow:1},
{n:'Silver Line',note:'Wide letters gently close in',rows:[r('The quiet side of',"isi",100),k('LUXURY',"it",225,['#ffffff','#9fb0c6'],'track',{gl:16,tr:.08})],slow:1},
{n:'Evening Edit',note:'Serif lines lift one by one',rows:[r('Less noise,',"ye",140,{al:-1}),k('more meaning.',"isi",170,['#ffe2c2','#ffb070'],'up',{gl:18,al:-1})],slow:1},
{n:'Emerald Serif',note:'Letters fade in one at a time',rows:[r('A HOME THAT FEELS',"gil",64,{tr:.14}),k('Yours',"ye",290,['#d9ffe9','#25b877'],'lfade',{gl:26})],slow:1},
// script with bold
{n:'Desi Script',note:'Script writes on over bold caps',rows:[r('SHAADI WALA',"arc",105),k('mausam',"ka",250,['#fff2b8','#ff9a3a'],'wipe',{up:.04,gl:28,lo:1})]},
{n:'Signature',note:'Fine script signs under the line',rows:[r('made by hand in',"urm",88),k('Jaipur',"gv",330,['#ffffff','#ffd0dc'],'wipe',{gl:22,lo:1})],slow:1},
{n:'Pink Night',note:'Neon script lights up',rows:[k('tonight',"sac",330,['#ffe3f5','#ff3fa8'],'flick',{gl:60}),r('WE DON\u2019T SLEEP',"bc",92,{tr:.14,gp:140})]},
{n:'Bold Ink',note:'Brush word tilts up into place',rows:[r('ghar jaisa',"ka",130,{c:'#ffcf9a'}),k('KHAANA',"po",300,['#fff4dc','#ff6a2b'],'tilt')]},
// impact caps
{n:'Headline',note:'Tall caps climb line by line',rows:[r('NOBODY TOLD YOU',"lg",170),k('THE TRUTH',"lg",270,['#ffe9a0','#ffc400'],'up',{gl:14})],a:'up'},
{n:'Fast Lane',note:'Slanted caps rush in sideways',rows:[r('RUKNA NAHI',"bci",150,{al:-1}),k('BHAAGO',"bci",300,['#d8f6ff','#12c8ff'],'rush',{al:-1,gl:30})],a:'rush'},
{n:'Slab Stamp',note:'Slab word lands hard, line follows',rows:[k('SOLID',"al",260,['#ffffff','#d6d9e2'],'slam',{gl:14}),r('deal, no drama',"pjm",92)]},
{n:'Sunset Fade',note:'Three-colour word rises by letter',rows:[r('golden hour',"pjm",92),k('VIBES',"ur",290,['#ffe36e','#ff5f8f','#8a5bff'],'letters',{gc:'#ff5f8f'})]},
{n:'Hot Deal',note:'Round caps bounce with outline',rows:[r('sirf aaj ke liye',"pjm",86),k('AADHA DAAM',"li",185,['#fff27a','#ffb800'],'bounce',{st:16,gl:0})]},
{n:'Redline',note:'Key word, then a clean underline',rows:[r('stop doing',"inm",92,{al:-1}),k('everything',"in",165,['#ffffff','#ffffff'],'up',{gl:0,al:-1,ul:'#ff3b4e'}),r('at once',"inm",92,{al:-1,gp:34})]},
{n:'Ice Cut',note:'Two halves slide and lock',rows:[r('THODA THANDA',"bc",100,{tr:.06}),k('SOCHO',"lg",350,['#ffffff','#7fd4ff'],'cut')]},
];
