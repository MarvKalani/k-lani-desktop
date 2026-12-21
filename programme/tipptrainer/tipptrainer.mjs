// Typing trainer for K-LANI Desktop: the ten-finger system in German, English,
// French and Spanish, finger by finger, on the matching keyboard. One module.

// Keyboards per row and physical position as [normal, with Shift, with AltGr, with both].
// A space is a missing key or a sign nobody needs here. On a Mac, Option is the third level.
export const LAYOUTS = {
  de: { name: 'QWERTZ', dead: '^´`', rows: [['^1234567890ß´', '°!"§$%&/()=?`', '       {[]}\\ '], ['qwertzuiopü+', 'QWERTZUIOPÜ*', '@          ~'], ['asdfghjklöä#', "ASDFGHJKLÖÄ'"], ['<yxcvbnm,.-', '>YXCVBNM;:_', '|          ']] },
  en: { name: 'QWERTY', dead: '', rows: [['`1234567890-=', '~!@#$%^&*()_+'], ['qwertyuiop[]', 'QWERTYUIOP{}'], ["asdfghjkl;'\\", 'ASDFGHJKL:"|'], [' zxcvbnm,./', ' ZXCVBNM<>?']] },
  fr: { name: 'AZERTY', dead: '^¨~`', rows: [['²&é"\'(-è_çà)=', ' 1234567890°+', '  ~#{[|`\\^@]}'], ['azertyuiop^$', 'AZERTYUIOP¨£'], ['qsdfghjklmù*', 'QSDFGHJKLM%µ'], ['<wxcvbn,;:!', '>WXCVBN?./§']] },
  es: { name: 'QWERTY · ES', dead: '`^´¨~', rows: [['º1234567890\'¡', 'ª!"·$%&/()=?¿', '\\|@#~        '], ['qwertyuiop`+', 'QWERTYUIOP^*', '          []'], ['asdfghjklñ´ç', 'ASDFGHJKLÑ¨Ç', '          {}'], ['<zxcvbnm,.-', '>ZXCVBNM;:_']] },
};
export const MAC = {
  de: { mac: true, name: 'QWERTZ · Mac', dead: '^´`~', rows: [['^1234567890ß´', '°!"§$%&/()=?`', '     []|{}   ', '       \\     '], LAYOUTS.de.rows[1].slice(0, 2), ['asdfghjklöä#', "ASDFGHJKLÖÄ'", '        @   '], ['<yxcvbnm,.-', '>YXCVBNM;:_', '      ~    ']] },
  en: { ...LAYOUTS.en, mac: true, name: 'QWERTY · Mac' },
  fr: { mac: true, name: 'AZERTY · Mac', dead: '^¨~', rows: [['@&é"\'(§è!çà)-', '#1234567890°_', '     {     } ', '     [     ] '], ['azertyuiop^$', 'AZERTYUIOP¨*'], ['qsdfghjklmù`', 'QSDFGHJKLM%£', '            ', '        |   '], ['<wxcvbn,;:=', '>WXCVBN?./+', '      ~    ', '         \\ ']] },
  es: { mac: true, name: 'QWERTY · ES · Mac', dead: '`^´¨~', rows: [['º1234567890\'¡', 'ª!"·$%&/()=?¿', '\\|@#         '], LAYOUTS.es.rows[1], ['asdfghjklñ´ç', 'ASDFGHJKLÑ¨Ç', '         ~{}'], ['<zxcvbnm,.-', '>ZXCVBNM;:_']] },
};
// Fingers 0 to 7 from the left little finger to the right one, 8 is the thumb.
// The fingers rest on these columns of the third row.
const HOME = [0, 1, 2, 3, 6, 7, 8, 9];
const FINGERS = ['0012334456777', '012334456777', '012334456777', '00123344567'];
export const fingerOf = ({ row, col }) => (row === 4 ? 8 : row === 5 ? 7 : Number(FINGERS[row][col]));
const MARKS = { '\u0301': '´', '\u0300': '`', '\u0302': '^', '\u0308': '¨' };

// The key presses for one character: [{ row, col, shift, alt }], dead keys included.
export function strokes(layout, char) {
  if (char === ' ') return [{ row: 4, col: 0, shift: false }];
  if (char === '\n') return [{ row: 5, col: 0, shift: false }];
  const find = (c) => {
    for (const level of [0, 1, 2, 3])
      for (let row = 0; row < 4; row++) {
        const col = (layout.rows[row][level] || '').indexOf(c);
        if (col >= 0) return { row, col, shift: level % 2 === 1, alt: level > 1 };
      }
    return null;
  };
  const direct = find(char);
  if (direct) return layout.dead.includes(char) ? [direct, { row: 4, col: 0, shift: false }] : [direct];
  const [base, mark] = char.normalize('NFD');
  const dead = layout.dead.includes(MARKS[mark] || '\0') && find(MARKS[mark]), key = find(base);
  return dead && key ? [dead, key] : null;
}
// The press that counts: not the space that only releases a dead key.
export const mainStroke = (layout, char) => { const way = strokes(layout, char); return way && (way.findLast((s) => s.row < 4) || way[0]); };
const WORDS = {
  de: 'das die der ist sie wir hat als alle fall lass saal last glas gras sage frage lage leise reise seil fahrt halle fest hilfe rede lesen leder feld geld heft gerade dreh kalt hart start stadt rat tat rund hund grund jahr ruhe uhr kurz tisch licht leicht recht acht nacht schule schuhe suche sache woche wolke weg wagen wasser wissen wetter wort zeit zeile zug zahl platz satz katze arbeit haus garten abend morgen mittag sommer winter fenster kaffee kuchen brot butter milch apfel blume baum berg fluss brücke straße größe süß grün schön müde über für tür hören können möchte früh spät käse mädchen fünf zwölf vogel vater mutter bruder freund familie leben lieben geben nehmen machen kommen gehen sehen schreiben tippen finger tastatur übung computer quelle qualität text xylofon taxi hexe boxen typ baby system immer nimmer oben unten links rechts jung alt neu viel mehr da aal falls fass skala kalk öl ja salsa dass den denn elf ende essen see nase sand land kennen senden jeden dank fels neffe kanne seele lösen öde drei kreis rasen reden finden sind kind leider feier kleid eis eier ferien reif reis jeder silber öfen hand hinter seite karte tinte kette rast reihe dritte faden höhe söhne gut tag auge gurke ding sagen junge stufe figur dach musik mond mensch macht schon ohne boden sofa dose block brief sieben böse wind wolle wald zehn zucker herz vier voll verein vom park post pause papier lampe suppe äste kälte küche rücken gäste bücher wände gruß fuß heiß weiß fleißig hobby party pony yoga quer quark bequem quadrat mixer axt extra luxus'.split(' '),
  en: "the and you for are all ask fall glad glass flash dash half shall flag salad hall last fast had has his her she here there see feel lake like side life file field shield yield fire free tree true rule read ride hear heart earth early year your under sure turn truth three their they this that these those rest rust dust water write wrote word world work week with window flower power tower low slow yellow follow people paper apple happy quick quiet quite queen quote give love live leave over very never river movie clean clock black back pack check cycle circle color class begin bring brown blue book boat number name nine night moon noon room morning sun summer winter next box fix six text extra exact zero size lazy crazy dozen puzzle jazz just join major enjoy school friend family mother father brother garden kitchen bread butter coffee house street bridge mountain keyboard finger practice computer simple always often maybe please thank good great small large long short young old new as sad lad dad add salsa alas flask falls lads is if idea deal desk slide skill safe sail ideal leaf sea said less fill kids seal jail ladies ten net tent sent into line land sand kind find listen little dinner need taste rain road floor door store stone letter order train green high light hand things sing song cook cup cut such music much come some home swim town snow play yes pen open stay best bus above seven voice visit have zoo prize fox mix wax squid equal quiz request it's don't we're isn't that's".split(' '),
  fr: "les des est une que qui dans sur pas plus par tout nous vous mais avec dit fait sel sol salle mille famille fille fils ils elle dame jamais gamme halle lame malle salade slalom glisse facile soleil fleur lune terre mer eau rue jour nuit matin midi soir pain lait beurre pomme café thé été hiver école élève père mère frère ami amie livre lire écrire écouter parler manger boire dormir jouer courir marcher voir savoir pouvoir vouloir venir partir arriver maison jardin porte fenêtre chaise table lampe verre ville village pont fleuve montagne forêt arbre oiseau chat chien cheval vache poisson rouge bleu vert jaune noir blanc petit grand jeune vieux nouveau beau belle bon bonne vite bien peu trop très déjà après là où leçon garçon français façon ça être même tête fête rêve forte quand quoi quatre cinq neuf dix deux trois sept huit zéro kilo wagon taxi texte exercice doigt clavier frappe gagner travail semaine année il if mes fil film fide dise lie mie skis idem ma sa la ana anis lin fin main mine demi aime aile laine ligne saline final idéal animal marine rire rat art tir trente tard mardi route four tour ours sourd mouton loin éclat décor carte marché écran place pluie vive vélo vent avril visage garage grange haut hier près voilà bas bus balle bois boxe six zone reçu déçu douze onze yeux style pays stylo kiwi web l'ami l'eau d'or c'est j'ai île tôt dîner hôtel gâteau âne août sûr".split(' '),
  es: 'los las una que por con para como más pero sus este esta todo nada algo sal sala falda hada dada gala alga salsa fila hija hijo lado dado jalea leche lugar luz sol luna mar cielo tierra agua fuego aire calle casa puerta ventana mesa silla cama libro leer escribir hablar comer beber dormir jugar correr andar ver saber poder querer venir salir llegar ciudad pueblo puente monte bosque árbol flor pájaro gato perro caballo vaca pez rojo azul verde negro blanco pequeño grande joven viejo nuevo bueno malo rápido lento siempre nunca quizá también después aquí allí mañana tarde noche año niño niña señor señora español enseñar sueño montaña otoño primavera verano invierno lunes martes jueves uno dos tres cuatro cinco seis siete ocho nueve diez cero padre madre hermano amigo familia trabajo semana tiempo hora minuto pan queso café manzana naranja zumo azúcar taxi texto examen éxito kilo wifi teclado dedo práctica lección música día país corazón canción la da alas faja kaki en él ese esa sed sede seda lana nena leña seña desde ensalada señal cañas dia lino codo ojo oso soñar si lindo rio rosa ruido duro rueda nuestro tren tinta techo coche doce taco tomate mapa pato plato campo pierna goma globo bien barco hilo hoja vino vida vela viaje huevo yo ya yate yema quien parque esquina mayo saxofón zapato zona lápiz kiwi web sándwich té miércoles sábado así jamón avión balón baúl número'.split(' '),
};
const SENTENCES = {
  de: ['Am frühen Morgen ist die Straße noch leer, und nur die Vögel sind zu hören.', 'Wer jeden Tag zehn Minuten übt, schreibt nach einigen Wochen fast blind.', 'Der Bäcker öffnet um sechs Uhr; um sieben Uhr sind die Brötchen schon knapp.', 'Setz dich gerade hin, lass die Schultern locker und schau auf den Bildschirm.', 'Zwölf Boote fuhren quer über den See, während es leise zu regnen begann.', 'Kannst du mir bitte zeigen, wo ich das alte Fahrrad abstellen darf?', 'Im Garten wachsen Äpfel, Möhren, Kürbisse und eine sehr große Sonnenblume.', 'Genauigkeit kommt zuerst, das Tempo folgt später ganz von allein.', 'Nach jedem Anschlag kehrt der Finger an seinen Platz zurück.', 'Der Zug nach Köln hält heute ausnahmsweise an Gleis vier.', 'Meine Schwester backt am Sonntag einen Kuchen mit Nüssen.', 'Im Regal stehen Bücher, Gläser und eine kleine blaue Lampe.', 'Hast du den Schlüssel gesehen? Er lag eben noch auf dem Tisch.', 'Ein guter Rhythmus ist wichtiger als ein schneller Anfang.'],
  en: ['Early in the morning the street is empty, and only the birds can be heard.', 'If you practise for ten minutes every day, your fingers soon find the keys.', 'The baker opens at six; by seven the fresh rolls are almost gone.', 'Sit up straight, relax your shoulders and keep your eyes on the screen.', 'Twelve small boats crossed the lake while a quiet rain began to fall.', 'Could you please show me where I may park this old bicycle?', 'Apples, carrots, pumpkins and one very tall sunflower grow in the garden.', 'Accuracy comes first, and speed will follow all by itself.', 'After every stroke the finger returns to its own place.', 'The train to London leaves from platform four today.', 'My sister bakes a cake with nuts every other Sunday.', 'Books, glasses and a small blue lamp stand on the shelf.', 'Have you seen my keys? They were on the table a minute ago.', 'A steady rhythm matters more than a quick start.'],
  fr: ['Tôt le matin, la rue est vide et on entend seulement les oiseaux.', 'Avec dix minutes par jour, vos doigts trouvent vite les bonnes touches.', 'Le boulanger ouvre à six heures ; à sept heures, il reste peu de pain.', 'Tenez-vous droit, détendez les épaules et gardez les yeux sur le texte.', 'Douze petits bateaux traversaient le lac quand la pluie a commencé.', 'Pouvez-vous me montrer où je peux laisser ce vieux vélo ?', 'Dans le jardin poussent des pommes, des carottes et un très grand tournesol.', 'La précision vient en premier, la vitesse arrive ensuite toute seule.', 'Après chaque frappe, le doigt revient à sa place.', 'Le train pour Lyon part du quai quatre ce matin.', 'Ma cousine prépare un gâteau aux noix chaque dimanche.', 'Des livres, des verres et une petite lampe bleue sont sur la table.', 'As-tu vu mes clés ? Elles étaient ici il y a une minute.', 'Un bon rythme compte plus que la vitesse du départ.'],
  es: ['Por la mañana temprano la calle está vacía y solo se oyen los pájaros.', 'Con diez minutos al día, tus dedos encuentran pronto las teclas.', 'El panadero abre a las seis; a las siete ya queda poco pan.', 'Siéntate recto, relaja los hombros y mantén la vista en la pantalla.', 'Doce barcos pequeños cruzaban el lago cuando empezó a llover.', 'Por favor, dime dónde puedo dejar esta bicicleta tan vieja.', 'En el jardín crecen manzanas, zanahorias, calabazas y un girasol muy alto.', 'Primero viene la precisión; la velocidad llega después por sí sola.', 'Después de cada pulsación, el dedo vuelve a su sitio.', 'El tren a Sevilla sale hoy del andén cuatro.', 'Mi hermana hace una tarta de nueces cada domingo.', 'En el estante hay libros, vasos y una pequeña lámpara azul.', '¿Has visto mis llaves? Estaban en la mesa hace un minuto.', 'Un buen ritmo importa más que empezar deprisa.'],
};


// Signs for programming, the same steps on every keyboard, and code that uses only them.
const CODE_STEPS = ['();', '{}[]', '=<>', '+-*/', '"\'_', '&|!\\', '#@$%', '`~^:?'];
const COMBOS = '() (); ); (( )) (a); (a, b) {} [] {[ ]} }); [0] [i] ({ }) {} => == === <= >= < > <a> ++ -- += -= *= // /* */ </ /> -1 + * / "" \'\' (" ") ") [\' \'] _a a_b __ && || != !== !( \\n \\\\ \\t &a |b # #a @a @ $a $ % %d ${ $( #{ `` `$ }` ~/ ~a ^a a^b ?: ?. ?? :: ^['.split(' ');
const SNIPPETS = `start();
run(a, b);
print(name);
save(file, 10);
list.add(item);
wait(500); go();
next(); stop();
return (a);
if (ok) { run(); }
list[0];
int[] data;
items[i].show();
void main() { }
class User { }
[[1, 2], [3, 4]];
try { open(); }
let x = 10;
if (a == b) { stop(); }
if (n <= 100) { n = 0; }
const f = (a) => { };
while (n > 0) { next(); }
List<String> names;
data[i] = data[j];
i++;
x = a + b;
y = a * b / 2;
n -= 1;
for (i = 0; i < 10; i++) { }
// read all lines
/* only a test */
sum += price * 2;
<p>text</p>
print("hello");
name = 'Anna';
my_list = [];
let url = "index.html";
first = user['name'];
<a href="start.html">
max_size = 100;
def __init__(self)
if (a && b) { run(); }
if (!ok || !done) { }
return a != b;
flags = flags | 1;
print("line\\n");
path = "c:\\\\temp";
cat log.txt | sort
if (a !== null) { }
#include <stdio.h>
@media print { }
echo $name;
even = n % 2 == 0;
color: #ff8800;
$total = $price * 2;
width: 100%;
# a comment
$user->name;
user@example.com
ok ? 1 : 0;
x = a ^ b;
mask = ~flags;
cd ~/projects
let t = \`\${a}: \${b}\`;
const n = a ?? 0;
/^[a-z]+$/
case 1: break;
std::cout << x;`.split('\n');
const PROGRAMS = [
  ['function sum(list) {', 'let total = 0;', 'for (const n of list) total += n;', 'return total;', '}'],
  ['def greet(name):', 'if not name:', 'return "Hello!"', 'return f"Hello, {name}!"'],
  ['#include <stdio.h>', 'int main(void) {', 'printf("%d\\n", 42);', 'return 0;', '}'],
  ['SELECT name, price FROM items', 'WHERE price >= 10 AND name != \'test\'', 'ORDER BY price DESC;'],
  ['<ul class="menu">', '<li><a href="#top">Start</a></li>', '</ul>'],
  ['.card {', 'margin: 0 auto;', 'width: calc(100% - 20px);', 'color: #336699;', '}'],
  ['for f in *.txt; do', 'echo "$f" >> list.log', 'done'],
  ['const users = await load(`/api/users?page=${page}`);', 'const names = users.map((u) => u.name);', 'if (!names.length || names[0] === "") return;'],
];

// The way through the keyboard. First each pair of fingers finds its place, then
// every lesson adds about two keys, the most frequent letters of the language first.
// #home, #shift, #signs and #texts are lessons of their own kind, digits work like keys.
const PLAN = {
  de: 'fj dk sl aö #home en ri th ug cm ob wz #shift vp ,. äü ßy qx 4756 382910 #signs #texts',
  en: 'fj dk sl a; #home ei tn ro hg uc mw #shift yp ,. bv xz q\' 4756 382910 #signs #texts',
  fr: 'fj dk sl qm #home ei an rt uo éc pv #shift gh ,. èà bx çz yw ù\' êâîôû 4756 382910 #signs #texts',
  es: 'fj dk sl añ #home en oi ru tc pm #shift bg ,. vh yq xzw áé íóú 4756 382910 #signs #texts',
};
const SIGNS = { de: '!?:;-"()', en: '!?:;-"()', fr: '!?:;-"()', es: '¡!¿?:;-"' };
const VOWELS = 'aeiouyäöüáéíóúèàùêâîôû';
const isLetter = (c) => /\p{L}/u.test(c);
const isDigit = (c) => /\d/.test(c);
const pick = (list, random) => list[Math.floor(random() * list.length)];
const homeKeys = (layout) => HOME.map((col) => layout.rows[2][0][col]);
// The key where the finger for this character rests.
export function homeKey(layout, char) {
  const finger = fingerOf(mainStroke(layout, char));
  return homeKeys(layout)[finger] || ' ';
}
// Statistics count a capital letter as its key.
export const keyOf = (char) => (isLetter(char) && char !== 'ß' ? char.toLowerCase() : char);

export function lessons(lang) {
  const known = [], list = [];
  let capitals = false;
  for (const entry of [...PLAN[lang].split(' '), ...CODE_STEPS.map((s) => '$' + s), '#code']) {
    const special = entry[0] === '#' && entry.slice(1), code = entry[0] === '$' && entry.slice(1);
    const keys = special === 'signs' ? [...SIGNS[lang]] : special ? [] : [...(code || entry)];
    if (special === 'shift') capitals = true;
    known.push(...keys.filter((c) => !known.includes(c)));
    const kind = code ? 'combos' : special || (isDigit(entry) ? 'numbers' : 'keys');
    const lesson = { id: special || (code ? 'c:' + code : 'k:' + entry), kind, keys, known: [...known], capitals };
    const enough = fittingWords(lang, lesson).length >= 5;
    // Each part ends at this share of the lesson time.
    lesson.parts = kind === 'texts' ? { text: 1 } : kind === 'code' ? { lines: 1 } : kind === 'combos' ? { way: 0.25, combos: 0.5, lines: 1 } : keys.includes('.') ? { way: 0.35, words: 1 } : kind === 'home' ? { way: 0.4, words: 1 }
      : kind === 'keys' && !enough ? { way: 0.5, groups: 1 } : kind === 'keys' || kind === 'numbers' ? { way: 0.25, groups: 0.45, words: 1 } : { way: 0.3, words: 1 };
    if (lesson.parts.words && !usableWords(lang, lesson).length) lesson.parts = { way: 0.4, groups: 1 };
    list.push(lesson);
  }
  return list;
}
const usableWords = (lang, { known }) => WORDS[lang].filter((w) => [...w].every((c) => known.includes(c)));
const fittingWords = (lang, lesson) => usableWords(lang, lesson).filter((w) => [...w].some((c) => lesson.keys.includes(c)));
export const partAt = (lesson, progress) => Object.keys(lesson.parts).find((p) => progress < lesson.parts[p]) || Object.keys(lesson.parts).at(-1);

// Some capitals, such as É on a French keyboard, have no key. Those words stay small.
const capital = (layout, word) => {
  const big = word[0].toUpperCase();
  return big.length === 1 && strokes(layout, big) ? big + word.slice(1) : word;
};

// Dictates a lesson line by line. rate(key) is the current share of mistakes, from 0
// to 1: what goes wrong comes back more often, already in the next line.
export function dictation(lang, lesson, { random = Math.random, rate = () => 0, layout = LAYOUTS[lang] } = {}) {
  const words = usableWords(lang, lesson), recent = [];
  const heavy = (c) => 1 + 12 * rate(keyOf(c));
  const choose = (list, weigh) => {
    const weights = list.map(weigh);
    let left = random() * weights.reduce((a, b) => a + b, 0);
    return list[Math.max(0, weights.findIndex((w) => (left -= w) <= 0))];
  };
  const remember = (word) => { recent.push(word); if (recent.length > Math.min(12, words.length / 2)) recent.shift(); return word; };
  const fitting = fittingWords(lang, lesson);
  const word = () => remember(choose(fitting.length && random() < 0.7 ? fitting : words, (w) => Math.max(...[...w].map(heavy)) / (recent.includes(w) ? 20 : 1)));
  // From the resting place to the new key and back.
  const way = (keys) => {
    const k = choose(keys, heavy);
    let h = homeKey(layout, k);
    if (h === k) h = pick(lesson.keys.filter((c) => c !== k && homeKey(layout, c) === c), random) || pick(homeKeys(layout), random);
    return pick([h + k + h, k + h + k, h + h + k, k + k + h, h + k, k + h, k + k + k], random);
  };
  const letters = lesson.known.filter(isLetter), vowels = letters.filter((c) => VOWELS.includes(c)), others = letters.filter((c) => !vowels.includes(c));
  const group = () => {
    const size = 2 + Math.floor(random() * 3);
    if (lesson.kind === 'numbers') return Array.from({ length: size }, () => choose(random() < 0.75 ? lesson.keys : lesson.known.filter(isDigit), heavy)).join('');
    let vowel = random() < 0.5;
    const out = Array.from({ length: size }, () => { vowel = !vowel; return choose(vowel && vowels.length ? vowels : others.length ? others : letters, heavy); });
    if (!out.some((c) => lesson.keys.includes(c))) {
      const key = choose(lesson.keys, heavy), same = out.findIndex((c) => vowels.includes(c) === vowels.includes(key));
      out[Math.max(0, same)] = key;
    }
    return out.join('');
  };
  const home = homeKeys(layout).join('');
  const roll = () => {
    const left = home.slice(0, 4), right = home.slice(4), back = (s) => [...s].reverse().join('');
    return pick([left, right, back(left), back(right), home[0] + home[7], home[1] + home[6], home[2] + home[5], home[3] + home[4], home[3] + home[4] + home[3]], random);
  };
  const both = () => {
    const key = pick(letters.filter((c) => capital(layout, c) !== c), random);
    return pick([key.toUpperCase() + key, key + key.toUpperCase(), key.toUpperCase() + pick(letters, random) + pick(letters, random)], random);
  };
  const signed = () => {
    const w = word(), sign = choose(lesson.keys, heavy), gap = lang === 'fr' ? ' ' : '';
    if (sign === '(' || sign === ')') return '(' + w + ')';
    if (sign === '"') return '"' + w + '"';
    if (sign === '-') return w + '-' + word();
    if ('¡!'.includes(sign) && lang === 'es') return '¡' + capital(layout, w) + '!';
    if ('¿?'.includes(sign) && lang === 'es') return '¿' + capital(layout, w) + '?';
    return w + gap + sign;
  };
  let stop = false;
  const dressed = () => {
    let w = word();
    if (stop) { w = capital(layout, w); stop = false; } else if (lesson.capitals && random() < (lesson.kind === 'shift' ? 0.75 : 0.3)) w = capital(layout, w);
    if (lesson.known.includes('.')) { const r = random(), share = lesson.keys.includes('.') ? 0.3 : 0.08; if (r < share) w += ','; else if (r < 2 * share) { w += '.'; stop = true; } }
    return w;
  };
  const make = (part, share) => {
    if (part === 'way') {
      if (lesson.kind === 'home') return roll();
      if (lesson.kind === 'shift') return both();
      // One finger after the other, then all together.
      const turn = Math.floor(share * (lesson.keys.length + 1));
      return way(lesson.kind === 'signs' || turn >= lesson.keys.length ? lesson.keys : [lesson.keys[turn]]);
    }
    if (part === 'combos') return fresh(combos);
    if (part === 'groups') return group();
    if (lesson.kind === 'signs') return random() < 0.75 ? signed() : dressed();
    if (lesson.kind === 'numbers') return random() < 0.5 ? group() : dressed();
    // Few words: letter groups keep the fingers from learning them by heart.
    return words.length < 12 && random() < 0.4 ? (lesson.kind === 'home' ? roll() : group()) : dressed();
  };
  const typable = (list) => list.filter((s) => [...s].every((c) => c === ' ' || lesson.known.includes(keyOf(c))) && [...s].some((c) => lesson.keys.includes(c)));
  const combos = lesson.kind === 'combos' ? typable(COMBOS) : [], snippets = lesson.kind === 'combos' ? typable(SNIPPETS) : [];
  const fresh = (list) => { const s = choose(list, (x) => Math.max(...[...x].map(heavy)) / (recent.includes(x) ? 20 : 1)); recent.push(s); if (recent.length > Math.min(8, list.length / 2)) recent.shift(); return s; };
  let deck = [];
  return (progress = 0) => {
    if (lesson.kind === 'texts') {
      if (!deck.length) deck = SENTENCES[lang].map((s) => [random(), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s);
      return deck.pop() + '\n';
    }
    if (lesson.kind === 'code') {
      if (!deck.length) deck = PROGRAMS.map((p) => [random(), p]).sort((a, b) => a[0] - b[0]).flatMap(([, p]) => p).reverse();
      return deck.pop() + '\n';
    }
    const part = partAt(lesson, progress), ends = Object.values(lesson.parts), at = Object.keys(lesson.parts).indexOf(part), from = at ? ends[at - 1] : 0;
    const share = Math.min(0.999, (progress - from) / (ends[at] - from)), out = [];
    if (part === 'lines') return fresh(snippets) + '\n';
    while (out.join(' ').length < 22) { const next = make(part, share); if (next !== out.at(-1)) out.push(next); }
    return out.join(' ') + ' ';
  };
}

// Speed counts only typing time: longer pauses are cut to three seconds.
const BREAK = 3000;
export function score({ chars, errors, ms }) {
  const minutes = Math.max(ms, 1000) / 60000;
  return { cpm: Math.round(chars / minutes), wpm: Math.round(chars / 5 / minutes), accuracy: chars + errors ? Math.round((1000 * chars) / (chars + errors)) / 10 : 100 };
}
export const PASS = 94;
// Share of mistakes per finger from { key: [typed, wrong] }.
export function fingerRates(layout, marks) {
  const sums = Array.from({ length: 9 }, () => [0, 0]);
  for (const [char, [seen, wrong]] of Object.entries(marks)) {
    const stroke = mainStroke(layout, char);
    if (stroke) { const sum = sums[fingerOf(stroke)]; sum[0] += seen; sum[1] += wrong; }
  }
  return sums.map(([seen, wrong]) => (seen ? wrong / seen : null));
}
// Files from the PC: plain line breaks and typographic signs become typable.
export const cleanText = (text) => text.normalize('NFC').replace(/\s+/g, ' ').replace(/[„“”«»]/g, '"').replace(/[‚‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').trim();

const TEXTS = {
  de: { system: 'Tastatur von', groupCode: 'Für Entwickler', combos: 'Zeichenfolgen', lines: 'Codezeilen', code: 'Kleine Programme', alt: 'AltGr', andAlt: 'der rechte Daumen hält AltGr', andOption: 'der andere Daumen hält die Wahltaste (⌥)', tipCode: 'Diese Zeichen tippen die kleinen Finger und die oberste Reihe. Strecke den Finger, die Hand bleibt möglichst auf der Grundstellung. Die Zeile endet mit der Eingabetaste (¶).', tipAlt: 'Der rechte Daumen hält AltGr. Liegt das Zeichen auf der rechten Seite, rückt die ganze Hand kurz mit nach oben und kommt sofort zurück; der Zeigefinger findet {0} an der kleinen Erhebung. Die Zeile endet mit der Eingabetaste (¶).', tipOption: 'Die Wahltaste (⌥) hält der Daumen der Hand, die gerade nicht tippt. So bleibt die tippende Hand nahe an der Grundstellung. Die Zeile endet mit der Eingabetaste (¶).', tipProgram: 'Kurze Programme in verschiedenen Sprachen, Zeile für Zeile. Einrückungen übernimmt sonst dein Editor, deshalb fehlen sie hier.', practise: 'Sprache und Tastatur', time: 'Dauer', minutes: '{0} Minuten', show: 'Tastatur zeigen', lesson: 'Lektion', home: 'Grundstellung', shift: 'Großschreibung', signs: 'Satzzeichen', texts: 'Ganze Sätze', weak: 'Meine schwierigen Tasten', own: 'Eigener Text', ownOpen: 'Eigenen Text öffnen', stats: 'Meine Statistik',
    groupFingers: 'Finger finden', groupLetters: 'Buchstaben', groupMore: 'Zahlen und Zeichen', groupFree: 'Frei schreiben',
    way: 'Weg zur Taste', groups: 'Buchstabengruppen', words: 'Wörter', text: 'Text',
    rests: '{1} ruht auf {0}', reach: '{1}, von {2} aus und wieder zurück', andShift: 'die andere Hand hält die Umschalttaste',
    tipStart: 'Lege die Zeigefinger auf {0} und {1}; dort spürst du kleine Erhebungen. Die übrigen Finger liegen daneben, die Daumen über der Leertaste. Schau auf den Bildschirm, nicht auf deine Hände.', tipHome: 'Alle acht Finger liegen auf ihrem Platz. Hierher kehren sie nach jedem Anschlag zurück.', tipKeys: 'Nur ein Finger bewegt sich, die anderen bleiben liegen. Tippe ruhig und gleichmäßig, das Tempo kommt von selbst.', tipShift: 'Eine Hand tippt den Buchstaben, der kleine Finger der anderen Hand hält die Umschalttaste.', tipTexts: 'Jetzt ganze Sätze. Am Zeilenende (¶) drückst du die Eingabetaste mit dem rechten kleinen Finger.', tipWeak: 'Diese Tasten gingen zuletzt am häufigsten daneben.', tipOwn: 'Dein eigener Text, einmal von Anfang bis Ende.',
    go: 'Leertaste drücken und losschreiben', resume: 'Pause. Weiter mit der Leertaste', click: 'Hier klicken, dann weiter mit der Leertaste', pause: 'Pause', restart: 'Neu beginnen', left: 'übrig',
    speed: 'Anschläge/min', wpm: 'Wörter/min', accuracy: 'genau', errors: 'Fehler', again: 'Noch einmal', next: 'Nächste Lektion', passed: 'Geschafft!', almost: 'Das übst du am besten noch einmal', aim: 'Ziel sind mindestens {0} % genau. Schreibe lieber langsam und richtig als schnell und falsch.', hard: 'Schwierig waren', fine: 'Keine Taste hat Probleme gemacht.', best: 'Bestwert {0}', before: 'Davor: {0}', rates: 'Fehler je Finger', key: 'Taste', finger: 'Finger', typed: 'getippt', share: 'Fehlerquote', last: 'Letzte Lektionen', empty: 'Noch keine Lektion abgeschlossen.', none: 'Noch keine schwierigen Tasten.',
    space: 'Leertaste', enter: 'Eingabetaste', notSaved: 'Fortschritt konnte nicht gespeichert werden.', skipped: 'Der Text enthält keine tippbaren Zeichen.', keyboard: 'Tastatur', layout: 'Das Bild zeigt {0} und muss zu deiner Tastatur passen.', fingers: ['Linker kleiner Finger', 'Linker Ringfinger', 'Linker Mittelfinger', 'Linker Zeigefinger', 'Rechter Zeigefinger', 'Rechter Mittelfinger', 'Rechter Ringfinger', 'Rechter kleiner Finger', 'Daumen'], languages: ['Deutsch', 'Englisch', 'Französisch', 'Spanisch'] },
  en: { system: 'Keyboard from', groupCode: 'For developers', combos: 'Sign sequences', lines: 'Lines of code', code: 'Small programs', alt: 'AltGr', andAlt: 'the right thumb holds AltGr', andOption: 'the other thumb holds Option (⌥)', tipCode: 'These signs belong to the little fingers and the top row. Stretch the finger and keep the hand on the home position if you can. Each line ends with Enter (¶).', tipAlt: 'The right thumb holds AltGr. If the sign is on the right side, the whole hand moves up briefly and returns at once; your index finger finds {0} by its small bump. Each line ends with Enter (¶).', tipOption: 'The thumb of the hand that is not typing holds Option (⌥). That keeps the typing hand close to the home position. Each line ends with Enter (¶).', tipProgram: 'Short programs in several languages, line by line. Your editor usually adds the indentation, so it is left out here.', practise: 'Language and keyboard', time: 'Duration', minutes: '{0} minutes', show: 'Show keyboard', lesson: 'Lesson', home: 'Home position', shift: 'Capital letters', signs: 'Punctuation', texts: 'Full sentences', weak: 'My difficult keys', own: 'Own text', ownOpen: 'Open own text', stats: 'My statistics',
    groupFingers: 'Finding the fingers', groupLetters: 'Letters', groupMore: 'Numbers and signs', groupFree: 'Free typing',
    way: 'Way to the key', groups: 'Letter groups', words: 'Words', text: 'Text',
    rests: '{1} rests on {0}', reach: '{1}, from {2} and back again', andShift: 'the other hand holds Shift',
    tipStart: 'Place your index fingers on {0} and {1}, where you can feel small bumps. The other fingers rest beside them, the thumbs above the space bar. Look at the screen, not at your hands.', tipHome: 'All eight fingers rest in their place. They return here after every stroke.', tipKeys: 'Only one finger moves, the others stay where they are. Type calmly and evenly; speed comes by itself.', tipShift: 'One hand types the letter while the little finger of the other hand holds Shift.', tipTexts: 'Now full sentences. At the end of a line (¶), press Enter with your right little finger.', tipWeak: 'These keys went wrong most often lately.', tipOwn: 'Your own text, once from start to finish.',
    go: 'Press the space bar to start', resume: 'Paused. Press the space bar to continue', click: 'Click here, then press the space bar to continue', pause: 'Pause', restart: 'Restart', left: 'left',
    speed: 'characters/min', wpm: 'words/min', accuracy: 'accurate', errors: 'mistakes', again: 'Try again', next: 'Next lesson', passed: 'Well done!', almost: 'Best to practise this once more', aim: 'Aim for at least {0} % accuracy. Slow and correct beats fast and wrong.', hard: 'Difficult keys', fine: 'No key caused any trouble.', best: 'Best {0}', before: 'Before: {0}', rates: 'Mistakes per finger', key: 'Key', finger: 'Finger', typed: 'typed', share: 'Error rate', last: 'Recent lessons', empty: 'No lesson finished yet.', none: 'No difficult keys yet.',
    space: 'Space', enter: 'Enter', notSaved: 'Your progress could not be saved.', skipped: 'The text has no characters you can type.', keyboard: 'Keyboard', layout: 'The picture shows {0} and has to match your keyboard.', fingers: ['Left little finger', 'Left ring finger', 'Left middle finger', 'Left index finger', 'Right index finger', 'Right middle finger', 'Right ring finger', 'Right little finger', 'Thumb'], languages: ['German', 'English', 'French', 'Spanish'] },
  fr: { system: 'Clavier de', groupCode: 'Pour développeurs', combos: 'Suites de signes', lines: 'Lignes de code', code: 'Petits programmes', alt: 'AltGr', andAlt: 'le pouce droit tient AltGr', andOption: 'l’autre pouce tient la touche Option (⌥)', tipCode: 'Ces signes reviennent aux auriculaires et à la rangée du haut. Étirez le doigt, la main reste si possible en position de base. Chaque ligne se termine par Entrée (¶).', tipAlt: 'Le pouce droit tient AltGr. Si le signe est à droite, toute la main monte brièvement puis revient aussitôt ; l’index retrouve {0} grâce au petit relief. Chaque ligne se termine par Entrée (¶).', tipOption: 'Le pouce de la main qui ne tape pas tient la touche Option (⌥). La main qui tape reste ainsi près de la position de base. Chaque ligne se termine par Entrée (¶).', tipProgram: 'De courts programmes en plusieurs langages, ligne par ligne. L’éditeur ajoute d’habitude l’indentation, elle est donc omise ici.', practise: 'Langue et clavier', time: 'Durée', minutes: '{0} minutes', show: 'Afficher le clavier', lesson: 'Leçon', home: 'Position de base', shift: 'Majuscules', signs: 'Ponctuation', texts: 'Phrases entières', weak: 'Mes touches difficiles', own: 'Texte personnel', ownOpen: 'Ouvrir un texte', stats: 'Mes statistiques',
    groupFingers: 'Placer les doigts', groupLetters: 'Lettres', groupMore: 'Chiffres et signes', groupFree: 'Écriture libre',
    way: 'Chemin vers la touche', groups: 'Groupes de lettres', words: 'Mots', text: 'Texte',
    rests: '{1} posé sur {0}', reach: '{1}, depuis {2} puis retour', andShift: 'l’autre main tient la touche Maj',
    tipStart: 'Posez les index sur {0} et {1} ; vous y sentez de petits reliefs. Les autres doigts se placent à côté, les pouces au-dessus de la barre d’espace. Regardez l’écran, pas vos mains.', tipHome: 'Les huit doigts sont à leur place. Ils y reviennent après chaque frappe.', tipKeys: 'Un seul doigt bouge, les autres restent en place. Tapez calmement et régulièrement, la vitesse viendra d’elle-même.', tipShift: 'Une main tape la lettre, l’auriculaire de l’autre main tient la touche Maj.', tipTexts: 'Place aux phrases entières. En fin de ligne (¶), appuyez sur Entrée avec l’auriculaire droit.', tipWeak: 'Ces touches ont causé le plus d’erreurs récemment.', tipOwn: 'Votre propre texte, une fois du début à la fin.',
    go: 'Appuyez sur la barre d’espace pour commencer', resume: 'Pause. Barre d’espace pour continuer', click: 'Cliquez ici, puis barre d’espace pour continuer', pause: 'Pause', restart: 'Recommencer', left: 'restant',
    speed: 'caractères/min', wpm: 'mots/min', accuracy: 'de précision', errors: 'erreurs', again: 'Encore une fois', next: 'Leçon suivante', passed: 'Bravo !', almost: 'Mieux vaut refaire cette leçon', aim: 'Visez au moins {0} % de précision. Mieux vaut lent et juste que rapide et faux.', hard: 'Touches difficiles', fine: 'Aucune touche n’a posé de problème.', best: 'Record {0}', before: 'Avant : {0}', rates: 'Erreurs par doigt', key: 'Touche', finger: 'Doigt', typed: 'frappes', share: 'Taux d’erreur', last: 'Dernières leçons', empty: 'Aucune leçon terminée.', none: 'Aucune touche difficile pour l’instant.',
    space: 'Espace', enter: 'Entrée', notSaved: 'La progression n’a pas pu être enregistrée.', skipped: 'Le texte ne contient aucun caractère à taper.', keyboard: 'Clavier', layout: 'L’image montre {0} et doit correspondre à votre clavier.', fingers: ['Auriculaire gauche', 'Annulaire gauche', 'Majeur gauche', 'Index gauche', 'Index droit', 'Majeur droit', 'Annulaire droit', 'Auriculaire droit', 'Pouce'], languages: ['Allemand', 'Anglais', 'Français', 'Espagnol'] },
  es: { system: 'Teclado de', groupCode: 'Para programadores', combos: 'Series de signos', lines: 'Líneas de código', code: 'Pequeños programas', alt: 'AltGr', andAlt: 'el pulgar derecho mantiene AltGr', andOption: 'el otro pulgar mantiene Opción (⌥)', tipCode: 'Estos signos son para los meñiques y la fila superior. Estira el dedo y deja la mano en la posición base si puedes. Cada línea termina con Intro (¶).', tipAlt: 'El pulgar derecho mantiene AltGr. Si el signo está a la derecha, toda la mano se desplaza un momento y vuelve enseguida; el índice encuentra {0} por su pequeño relieve. Cada línea termina con Intro (¶).', tipOption: 'El pulgar de la mano que no escribe mantiene Opción (⌥). Así la mano que escribe queda cerca de la posición base. Cada línea termina con Intro (¶).', tipProgram: 'Programas cortos en varios lenguajes, línea a línea. La sangría suele ponerla el editor, por eso aquí no aparece.', practise: 'Idioma y teclado', time: 'Duración', minutes: '{0} minutos', show: 'Mostrar teclado', lesson: 'Lección', home: 'Posición base', shift: 'Mayúsculas', signs: 'Puntuación', texts: 'Frases completas', weak: 'Mis teclas difíciles', own: 'Texto propio', ownOpen: 'Abrir texto propio', stats: 'Mis estadísticas',
    groupFingers: 'Colocar los dedos', groupLetters: 'Letras', groupMore: 'Números y signos', groupFree: 'Escritura libre',
    way: 'Camino a la tecla', groups: 'Grupos de letras', words: 'Palabras', text: 'Texto',
    rests: '{1} descansa en {0}', reach: '{1}, desde {2} y de vuelta', andShift: 'la otra mano mantiene Mayús',
    tipStart: 'Coloca los índices en {0} y {1}; ahí notarás unos pequeños relieves. Los demás dedos descansan al lado y los pulgares sobre la barra espaciadora. Mira la pantalla, no las manos.', tipHome: 'Los ocho dedos están en su sitio. Aquí vuelven después de cada pulsación.', tipKeys: 'Solo se mueve un dedo, los demás se quedan en su sitio. Escribe con calma y ritmo; la velocidad llega sola.', tipShift: 'Una mano escribe la letra y el meñique de la otra mantiene Mayús.', tipTexts: 'Ahora frases completas. Al final de la línea (¶) pulsa Intro con el meñique derecho.', tipWeak: 'Estas teclas son las que más han fallado últimamente.', tipOwn: 'Tu propio texto, una vez de principio a fin.',
    go: 'Pulsa la barra espaciadora para empezar', resume: 'Pausa. Barra espaciadora para seguir', click: 'Haz clic aquí y pulsa la barra espaciadora', pause: 'Pausa', restart: 'Empezar de nuevo', left: 'restante',
    speed: 'caracteres/min', wpm: 'palabras/min', accuracy: 'de precisión', errors: 'errores', again: 'Otra vez', next: 'Lección siguiente', passed: '¡Muy bien!', almost: 'Conviene repetir esta lección', aim: 'Intenta llegar al {0} % de precisión. Mejor lento y bien que rápido y mal.', hard: 'Teclas difíciles', fine: 'Ninguna tecla ha dado problemas.', best: 'Récord {0}', before: 'Antes: {0}', rates: 'Errores por dedo', key: 'Tecla', finger: 'Dedo', typed: 'pulsada', share: 'Tasa de error', last: 'Últimas lecciones', empty: 'Aún no has terminado ninguna lección.', none: 'Aún no hay teclas difíciles.',
    space: 'Espacio', enter: 'Intro', notSaved: 'No se ha podido guardar el progreso.', skipped: 'El texto no contiene caracteres que se puedan escribir.', keyboard: 'Teclado', layout: 'La imagen muestra {0} y debe coincidir con tu teclado.', fingers: ['Meñique izquierdo', 'Anular izquierdo', 'Corazón izquierdo', 'Índice izquierdo', 'Índice derecho', 'Corazón derecho', 'Anular derecho', 'Meñique derecho', 'Pulgar'], languages: ['Alemán', 'Inglés', 'Francés', 'Español'] },
};
export { TEXTS };
const CODES = Object.keys(LAYOUTS);

// Every finger has one colour, the same on every keyboard: --f at rest, --g in use.
const COLOURS = ['#f7c9c3/#c43a2b', '#fad8a8/#a35c00', '#e3e79c/#667300', '#b9e4bf/#1d7f3f', '#bfd4f8/#2a5cc8', '#dacdf8/#6d43c4', '#f5c5df/#b52a7c', '#aee1e4/#0b7680', '#dfe3ea/#4a5362'];
const STYLE = `
.t{position:fixed;inset:0;display:grid;grid-template-columns:222px minmax(0,1fr);font:13px system-ui,sans-serif;color:#1f2633;background:#f6f7f9;color-scheme:light}
.t *{box-sizing:border-box}
${COLOURS.map((c, i) => `.t .f${i}{--f:${c.split('/')[0]};--g:${c.split('/')[1]}}`).join('')}
.t nav{overflow:auto;padding:12px 10px;border-right:1px solid #d9dde4;background:#fff}
.t nav label{display:grid;gap:4px;margin-bottom:10px;color:#5d6573}
.t nav label.check{display:flex;align-items:center;gap:7px;padding:0 2px}.t nav label.check input{margin:0}
.t nav h3{margin:14px 8px 4px;font-size:11px;font-weight:600;color:#5d6573}
.t select,.t button{font:inherit;color:inherit;border:1px solid #cfd4dd;border-radius:7px;background:#fff;padding:7px 10px;cursor:pointer}
.t button:hover:not(:disabled){background:#eef2fb}.t button:disabled{opacity:.5;cursor:default}
.t :is(button,select,input):focus-visible{outline:2px solid #2f5bd0;outline-offset:1px}
.t nav button{display:flex;width:100%;gap:8px;align-items:center;border-color:transparent;text-align:left;padding:6px 8px}
.t nav button[aria-current=true]{background:#e4ebfb;font-weight:600}
.t nav button i{font-style:normal;width:18px;text-align:right;color:#5d6573;font-weight:400;font-variant-numeric:tabular-nums}
.t nav button span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.t nav small{color:#1d7f3f;font-weight:400;font-variant-numeric:tabular-nums}.t nav small.open{color:#5d6573}
.t main{display:flex;flex-direction:column;min-width:0;overflow:auto;padding:14px 20px;gap:11px}
.t .stats{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:baseline}
.t .stats b{font-size:19px;font-variant-numeric:tabular-nums;margin-right:5px}.t .stats .end{margin-left:auto;display:flex;gap:6px}
.t .parts{display:flex;gap:6px;flex:none}
.t .parts span{flex:var(--w) 1 0;min-width:0;font-size:11px;color:#5d6573;white-space:nowrap}
.t .parts span:before{content:"";display:block;height:4px;border-radius:2px;margin-bottom:4px;background:linear-gradient(90deg,#2f5bd0 var(--p),#dfe3ea var(--p))}
.t .parts .on{color:#1f2633;font-weight:600}
.t .stage{position:relative;flex:none;border:1px solid #d9dde4;border-radius:10px;background:#fff;cursor:text;overflow:hidden}
.t .stage:focus-within{border-color:#2f5bd0;box-shadow:0 0 0 2px #2f5bd033}
.t .band{position:relative;height:74px;font:28px/74px ui-monospace,"Cascadia Mono","DejaVu Sans Mono",monospace;-webkit-mask:linear-gradient(90deg,#0000,#000 12%,#000 88%,#0000);mask:linear-gradient(90deg,#0000,#000 12%,#000 88%,#0000)}
.t .track{position:absolute;left:36%;top:0;white-space:pre;transition:transform .12s linear}
.t .track .ok{color:#9aa1ad}.t .track .slip{color:#9aa1ad;text-decoration:underline #d04a3c 2px;text-underline-offset:6px}
.t .track .now{background:#1f2633;color:#fff;border-radius:4px;padding:5px 0}.t .wrong .track .now{background:#c43a2b}
.t .paused .track{opacity:.25}
.t .veil{position:absolute;inset:0;display:grid;place-items:center;font-size:15px;font-weight:600}
.t .intro{padding:13px 18px;display:grid;gap:9px}
.t .intro h2{margin:0;font-size:18px}.t .intro p{margin:0;line-height:1.4;max-width:100ch;color:#3c4554}
.t .intro ul{margin:0;padding:0;list-style:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:6px 18px}
.t .intro li{display:flex;gap:9px;align-items:center}
.t .intro strong{font-size:14px}
.t kbd{display:inline-grid;place-items:center;min-width:27px;height:27px;padding:0 6px;border-radius:5px;background:var(--f,#e9ecf1);border:1px solid #0000001f;font:600 14px system-ui,sans-serif;flex:none}
.t textarea{position:absolute;inset:0 auto auto 0;width:1px;height:1px;opacity:0;border:0;padding:0;resize:none}
.t .hint{min-height:19px;text-align:center;font-weight:600;color:#3c4554}.t .hint.bad{color:#b3261e}
.t .keys{flex:none;position:relative;display:grid;gap:5px;max-width:700px;width:100%;margin:0 auto}
.t .keys div{display:flex;gap:5px}
.t .key{flex:1 1 0;min-width:0;height:36px;display:grid;place-items:center;border-radius:6px;border:1px solid #0000001f;background:var(--f);font-size:14px;position:relative}
.t .key.wide{flex-grow:var(--w);color:#4a5362;font-size:11px;overflow:hidden;background:#e9ecf1}
.t .key.off{background:#eef0f4;color:#8a92a0}
.t .key.new{font-weight:700;box-shadow:inset 0 0 0 2px var(--g)}
.t .key.home{border-bottom:3px solid var(--g)}
.t .key.bump:after{content:"";position:absolute;bottom:4px;width:10px;height:2px;background:currentColor;border-radius:1px}
.t .key sup{position:absolute;top:2px;right:4px;font-size:11px;line-height:1;font-weight:700}
.t .key.hit{background:var(--g,#4a5362);color:#fff;border-color:var(--g,#4a5362)}
.t .keys svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.t .hands{flex:none;display:block;width:100%;max-width:470px;margin:0 auto}
.t .hands text{font:600 11px system-ui,sans-serif;text-anchor:middle;fill:#1f2633}
.t .hands path{fill:var(--f);stroke:#0000001f}.t .hands .hit path{fill:var(--g)}.t .hands .hit text.k{fill:#fff}
.t .result{margin:0 auto;width:100%;max-width:640px;display:grid;gap:14px;justify-items:center;text-align:center;padding-top:8px}
.t .result h2{margin:0;font-size:22px}.t .result h3{margin:6px 0 0;font-size:13px}.t .result p{margin:0;max-width:56ch;line-height:1.5}
.t .result .stats{justify-content:center}.t .result .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.t .result kbd{margin:0 3px}
.t table{width:100%;border-collapse:collapse;text-align:left;font-variant-numeric:tabular-nums}.t th{font-weight:600;color:#5d6573}.t :is(th,td){padding:5px 8px;border-bottom:1px solid #e3e6ec}.t :is(th,td).n{text-align:right}
.t button.main{background:#2f5bd0;border-color:#2f5bd0;color:#fff}.t button.main:hover:not(:disabled){background:#274db3}
.t [hidden]{display:none!important}
@media(prefers-reduced-motion:reduce){.t .track{transition:none}}
@media(max-width:700px){.t{grid-template:auto minmax(0,1fr)/1fr}.t nav{display:flex;align-items:center;gap:4px;border:0;border-bottom:1px solid #d9dde4;padding:6px}.t nav label>span,.t nav h3{display:none}.t nav label{margin:0}.t nav label.check{display:none}.t nav button{width:auto;flex:none;max-width:170px}.t main{padding:10px}}
@media(max-height:600px){.t .key{height:29px}.t .band{height:56px;line-height:56px;font-size:24px}.t main{gap:8px;padding-top:10px}.t .practice .hands{max-width:310px}}
@media(max-height:440px){.t .practice .hands{display:none}}`;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}
function svg(tag, attributes = {}, ...children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}
// Two hands seen from above: a label on each fingertip, a note above it.
const TIPS = [[14, 52], [50, 28], [86, 18], [122, 30], [298, 30], [334, 18], [370, 28], [406, 52]];
function drawHands({ tips = [], notes = [], hit = [], title = '' }) {
  const shape = (i, x, y, bottom, side) => svg('g', { class: 'f' + i + (hit.includes(i) || hit.includes(side) ? ' hit' : '') }, svg('path', { d: `M${x} ${bottom}V${y + 15}a15 15 0 0 1 30 0V${bottom}z` }),
    Object.assign(svg('text', { x: x + 15, y: y + 20, class: 'k' }), { textContent: tips[i] ?? '' }), Object.assign(svg('text', { x: x + 15, y: y - 5 }), { textContent: notes[i] ?? '' }));
  const picture = svg('svg', { viewBox: '0 0 450 100', class: 'hands', role: 'img', 'aria-label': title }, ...TIPS.map(([x, y], i) => shape(i, x, y, 100)));
  for (const [x, turn] of [[164, 18], [256, -18]]) { const thumb = shape(8, x, 62, 100, turn > 0 ? 'left' : 'right'); thumb.firstChild.setAttribute('transform', `rotate(${turn} ${x + 15} 100)`); if (turn < 0) thumb.lastChild.textContent = ''; picture.append(thumb); }
  return picture;
}
const FILE = 'fortschritt.json', VERSION = 2, MINUTES = [2, 3, 5, 10];

export async function start(screen, parts, host) {
  let ui = TEXTS[host.language] ? host.language : 'en';
  const t = (key, ...values) => TEXTS[ui][key].replace(/\{(\d)\}/g, (_, i) => values[i]);
  const percent = (n) => n.toLocaleString(ui, { maximumFractionDigits: 1 }) + ' %';
  const saved = { version: VERSION, language: null, mac: /mac/i.test(navigator.userAgentData?.platform || navigator.platform || ''), minutes: 3, keyboard: true, best: {}, keys: {}, history: [] };
  try {
    if ((await host.files.list()).includes(FILE)) {
      const data = JSON.parse(new TextDecoder().decode(await host.files.read(FILE)));
      const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
      if (LAYOUTS[data.language]) saved.language = data.language;
      // Older files knew other lessons: only the language carries over.
      if (data.version === VERSION) {
        if (MINUTES.includes(data.minutes)) saved.minutes = data.minutes;
        saved.keyboard = data.keyboard !== false;
        if (typeof data.mac === 'boolean') saved.mac = data.mac;
        for (const [id, b] of Object.entries(plain(data.best) ? data.best : {})) if (Number.isFinite(b?.cpm) && Number.isFinite(b?.accuracy)) saved.best[id] = b;
        for (const code of CODES) if (plain(data.keys?.[code])) saved.keys[code] = Object.fromEntries(Object.entries(data.keys[code]).filter(([, m]) => Array.isArray(m) && m.length === 2 && m.every((n) => n >= 0)));
        if (Array.isArray(data.history)) saved.history = data.history.filter((h) => LAYOUTS[h?.lang] && typeof h.id === 'string' && [h.at, h.cpm, h.accuracy, h.errors].every(Number.isFinite));
      }
    }
  } catch { /* a damaged file only costs the progress */ }
  let lang = saved.language || ui, list = lessons(lang), current = null, run = null;
  // ready: introduction, typing, paused, done: result, stats: overview
  let state = 'ready', result = null, next = null;

  const select = el('select'), system = el('select'), duration = el('select'), showKeys = el('input', { type: 'checkbox', checked: saved.keyboard });
  const navLabels = [el('span'), el('span'), el('span'), el('span')], menu = el('div');
  const nav = el('nav', {}, el('label', {}, navLabels[0], select), el('label', {}, navLabels[3], system), el('label', {}, navLabels[1], duration), el('label', { className: 'check' }, showKeys, navLabels[2]), menu);
  const pause = el('button', { type: 'button', onclick: () => hold() }), restart = el('button', { type: 'button', onclick: () => begin(current) });
  const numbers = Array.from({ length: 4 }, () => el('span', {}, el('b'), ''));
  const stats = el('div', { className: 'stats' }, ...numbers, el('span', { className: 'end' }, pause, restart)), partsBar = el('div', { className: 'parts' });
  const input = el('textarea', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off' });
  input.setAttribute('autocorrect', 'off');
  const track = el('div', { className: 'track' }), veil = el('div', { className: 'veil' }), band = el('div', { className: 'band' }, track, veil), intro = el('div', { className: 'intro' });
  const stage = el('div', { className: 'stage' }, input, intro, band), hint = el('div', { className: 'hint' });
  hint.setAttribute('role', 'status');
  const keys = el('div', { className: 'keys' }), handsBox = el('div');
  keys.setAttribute('role', 'img');
  const main = el('main'), practice = [stats, partsBar, stage, hint, keys, handsBox];
  const root = el('div', { className: 't' }, nav, main);
  root.translate = false;
  screen.replaceChildren(el('style', { textContent: STYLE }), root);

  const layout = () => (saved.mac ? MAC : LAYOUTS)[lang];
  const label = (char) => (char === ' ' ? t('space') : char === '\n' ? t('enter') : isLetter(char) && char !== 'ß' ? char.toUpperCase() : char);
  const title = (id) => (/^[kc]:/.test(id) ? [...id.slice(2)].map(label).join(' ') : TEXTS[ui][id] || id);
  const heading = (lesson) => { const i = list.findIndex((l) => l.id === lesson.id); return (i < 0 ? '' : t('lesson') + ' ' + (i + 1) + ' · ') + title(lesson.id); };
  const marks = () => (saved.keys[lang] ||= {});
  // A few strokes say little: two imagined correct ones soften the start.
  const shareOf = (m) => (m ? m[1] / (m[0] + 2) : 0);
  const weakest = () => Object.entries(marks()).filter(([c, m]) => m[1] > 1 && shareOf(m) > 0.04 && c.trim() && strokes(layout(), c)).sort((a, b) => shareOf(b[1]) - shareOf(a[1])).slice(0, 5).map(([c]) => c);
  // Mistakes of this run count more than the ones from earlier days.
  const rate = (key) => Math.min(1, Math.max(shareOf(marks()[key]), 1.5 * shareOf(run?.marks[key])));
  const passed = (id) => saved.best[lang + ':' + id]?.accuracy >= PASS;

  async function save() {
    saved.language = lang;
    try { await host.files.write(FILE, new TextEncoder().encode(JSON.stringify(saved, null, 1)), { replace: true }); } catch { say(t('notSaved'), true); }
  }
  function say(message, bad = false) { hint.textContent = message; if (bad) hint.hidden = false; hint.classList.toggle('bad', bad); }

  function drawMenu() {
    [t('practise'), t('time'), t('show'), t('system')].forEach((s, i) => { navLabels[i].textContent = s; });
    select.replaceChildren(...CODES.map((code, i) => el('option', { value: code, textContent: TEXTS[ui].languages[i] + ' · ' + LAYOUTS[code].name.split(' ')[0] })));
    select.value = lang;
    system.replaceChildren(el('option', { value: 'pc', textContent: 'Windows / Linux' }), el('option', { value: 'mac', textContent: 'Mac' }));
    system.value = saved.mac ? 'mac' : 'pc';
    duration.replaceChildren(...MINUTES.map((n) => el('option', { value: n, textContent: t('minutes', n) })));
    duration.value = saved.minutes;
    const button = (id, number, onclick) => {
      const best = saved.best[lang + ':' + id], node = el('button', { type: 'button', onclick }, el('i', { textContent: number }), el('span', { textContent: title(id) }));
      if (best) { node.append(el('small', { textContent: passed(id) ? '✓' : percent(best.accuracy), className: passed(id) ? '' : 'open' })); node.title = t('best', best.cpm + ' ' + t('speed') + ' · ' + percent(best.accuracy)); }
      node.setAttribute('aria-current', String(state === 'stats' ? id === 'stats' : current?.id === id));
      return node;
    };
    const groups = { groupFingers: [], groupLetters: [], groupMore: [], groupFree: [], groupCode: [] }, home = homeKeys(layout());
    list.forEach((lesson, i) => {
      const group = lesson.kind === 'combos' || lesson.kind === 'code' ? 'groupCode' : lesson.kind === 'texts' ? 'groupFree' : lesson.kind === 'numbers' || lesson.kind === 'signs' ? 'groupMore' : lesson.kind === 'home' || (lesson.kind === 'keys' && lesson.keys.every((c) => home.includes(c))) ? 'groupFingers' : 'groupLetters';
      groups[group].push(button(lesson.id, i + 1, () => begin(lesson)));
    });
    const weak = button('weak', '', () => begin(weakLesson()));
    weak.disabled = !weakest().length;
    if (weak.disabled) weak.title = t('none');
    groups.groupFree.push(weak, el('button', { type: 'button', onclick: openOwn }, el('i'), el('span', { textContent: t('ownOpen') })), button('stats', '', showStats));
    menu.replaceChildren(...Object.entries(groups).flatMap(([name, items]) => [el('h3', { textContent: t(name) }), ...items]));
    menu.style.display = 'contents';
    reveal();
  }
  // Keeps the chosen entry in sight, and the settings above it on the first lesson.
  function reveal() {
    if (current === list[0] && state !== 'stats') nav.scrollTop = 0;
    else menu.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' });
  }
  // Only keys that were practised before, never unknown ones.
  function weakLesson() {
    const keys = weakest(), known = [...new Set([...keys, ...Object.keys(marks()).filter((c) => isLetter(c) && strokes(layout(), c))])];
    const lesson = { id: 'weak', kind: 'keys', keys, known, capitals: false, parts: { way: 0.3, groups: 1 } };
    if (usableWords(lang, lesson).length >= 5) lesson.parts = { way: 0.25, groups: 0.45, words: 1 };
    return lesson;
  }
  async function openOwn() {
    try { const file = await host.files.pick(); if (file) open(file); } catch (e) { say(String(e.message || e), true); }
  }
  function open(file) {
    const typable = [...cleanText(new TextDecoder().decode(file.bytes))].filter((c) => strokes(layout(), c)).join('').replace(/ +/g, ' ').trim().slice(0, 3000);
    if (!typable) return say(t('skipped'), true);
    begin({ id: 'own', kind: 'own', keys: [], known: [], text: typable, parts: { text: 1 } });
  }

  const cells = new Map(), homes = () => HOME.map((col) => '2:' + col);
  let lines = null;
  function drawKeys() {
    cells.clear();
    const all = !['keys', 'home', 'shift'].includes(current.kind);
    const places = (chars) => new Set(chars.flatMap((c) => (strokes(layout(), c) || []).map((s) => s.row + ':' + s.col)));
    // Signs on the upper levels of a key get a small label.
    const upper = new Map();
    for (const c of current.kind === 'combos' || current.kind === 'code' ? current.known : current.keys) {
      const s = !isLetter(c) && c.trim() && mainStroke(layout(), c);
      if (s && (s.shift || s.alt)) upper.set(s.row + ':' + s.col, (upper.get(s.row + ':' + s.col) || '') + c);
    }
    const learned = places(current.known), fresh = places(current.keys), rest = homes();
    const wide = (text, w, name, finger) => {
      const cell = el('span', { className: 'key wide' + (finger == null ? '' : ' f' + finger), textContent: text });
      cell.style.setProperty('--w', w);
      if (name) cells.set(name, cell);
      return cell;
    };
    const row = (r) => [...layout().rows[r][0]].map((char, col) => {
      if (char === ' ') return '';
      const at = r + ':' + col, cell = el('span', { className: 'key f' + FINGERS[r][col], textContent: label(char) });
      if (upper.has(at)) cell.append(el('sup', { textContent: upper.get(at) }));
      if (rest.includes(at)) cell.classList.add('home');
      if (r === 2 && (col === 3 || col === 6)) cell.classList.add('bump');
      if (fresh.has(at)) cell.classList.add('new');
      else if (!all && !learned.has(at)) cell.classList.add('off');
      cells.set(at, cell);
      return cell;
    });
    lines = svg('svg');
    keys.replaceChildren(el('div', {}, ...row(0), wide('⌫', 1.8)), el('div', {}, wide('⇥', 1.5), ...row(1), wide('', 1.2)),
      el('div', {}, wide('⇪', 1.8), ...row(2), wide('↵', 1, '5:0', 7)), el('div', {}, wide('⇧', layout().rows[3][0][0] === ' ' ? 2.3 : 1.3, 'left', 0), ...row(3), wide('⇧', 2.5, 'right', 7)),
      el('div', {}, wide('', 2.1), wide(saved.mac ? '⌥' : 'Alt', 1.3, 'altleft', 8), wide(t('space'), 7, '4:0', 8), wide(saved.mac ? '⌥' : 'AltGr', 1.3, 'altright', 8), wide('', 2.1)), lines);
    keys.setAttribute('aria-label', t('keyboard') + ' · ' + layout().name);
    keys.hidden = handsBox.hidden = !saved.keyboard;
  }
  // The line between the hands and the way from the resting place to the key.
  function drawLines(chars) {
    if (!lines || keys.hidden) return;
    const box = (name) => { const c = cells.get(name); return c && { l: c.offsetLeft, r: c.offsetLeft + c.offsetWidth, t: c.offsetTop, b: c.offsetTop + c.offsetHeight }; };
    let d = '';
    for (let r = 0; r < 4; r++) {
      const right = box(r + ':' + FINGERS[r].indexOf('4'));
      if (right) d += `${d ? 'L' : 'M'}${right.l - 2.5} ${right.t - 2.5}V${right.b + 2.5}`;
    }
    const shapes = [svg('path', { d, fill: 'none', stroke: '#1f2633', 'stroke-width': 1.5, 'stroke-opacity': 0.55 })];
    const middle = (b) => [(b.l + b.r) / 2, (b.t + b.b) / 2];
    for (const stroke of chars.flatMap((c) => strokes(layout(), c) || [])) {
      const finger = fingerOf(stroke), from = box(homes()[finger]), to = box(stroke.row + ':' + stroke.col);
      if (!from || !to || stroke.row > 3 || homes().includes(stroke.row + ':' + stroke.col)) continue;
      const [x1, y1] = middle(from), [x2, y2] = middle(to), long = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / long, uy = (y2 - y1) / long, colour = COLOURS[finger].split('/')[1];
      // It ends at the edge of the key, so the letter stays readable.
      const [ex, ey] = [x2 - ux * 13, y2 - uy * 13], [sx, sy] = [x1 + ux * 11, y1 + uy * 11];
      shapes.push(svg('path', { d: `M${sx} ${sy}L${ex - ux * 5} ${ey - uy * 5}`, stroke: colour, 'stroke-width': 3, 'stroke-linecap': 'round' }),
        svg('path', { d: `M${ex} ${ey}L${ex - ux * 8 - uy * 5} ${ey - uy * 8 + ux * 5}L${ex - ux * 8 + uy * 5} ${ey - uy * 8 - ux * 5}z`, fill: colour }));
    }
    lines.replaceChildren(...shapes);
  }
  const tips = () => homeKeys(layout()).map(label);
  // Shift and the Mac's Option belong to the other hand, AltGr only exists on the right.
  const altSide = (finger) => (saved.mac && finger >= 4 ? 'left' : 'right');
  const held = (stroke) => (stroke.shift ? ', ' + t('andShift') : '') + (stroke.alt ? ', ' + t(saved.mac ? 'andOption' : 'andAlt') : '');
  // Marks the key to press next and names the finger.
  function mark() {
    for (const cell of cells.values()) cell.classList.remove('hit');
    const char = state === 'typing' ? run.chars[run.at] : null, way = char && strokes(layout(), char), hit = [];
    const names = (way || []).map((stroke) => {
      const finger = fingerOf(stroke);
      cells.get(stroke.row + ':' + stroke.col)?.classList.add('hit');
      hit.push(finger);
      if (stroke.shift) { cells.get(finger < 4 ? 'right' : 'left')?.classList.add('hit'); hit.push(finger < 4 ? 7 : 0); }
      if (stroke.alt) { cells.get('alt' + altSide(finger))?.classList.add('hit'); hit.push(altSide(finger)); }
      return TEXTS[ui].fingers[finger] + held(stroke);
    });
    drawLines(char ? [char] : current.keys);
    handsBox.replaceChildren(drawHands({ tips: tips(), hit: char ? hit : current.keys.map((c) => fingerOf(mainStroke(layout(), c))), title: names.join(', ') }));
    return char ? (char === ' ' || char === '\n' ? '' : (isLetter(char) ? char : label(char)) + ' · ') + names.join(' → ') : '';
  }
  function drawIntro() {
    const tip = current.id === 'weak' ? t('tipWeak') : current.kind === 'own' ? t('tipOwn') : current.kind === 'texts' ? t('tipTexts') : current.kind === 'home' ? t('tipHome') : current.kind === 'shift' ? t('tipShift') : current.kind === 'code' ? t('tipProgram')
      : current.kind === 'combos' ? (!current.keys.some((c) => mainStroke(layout(), c).alt) ? t('tipCode') : saved.mac ? t('tipOption') : t('tipAlt', tips()[4]))
      : current === list[0] ? t('tipStart', ...[3, 4].map((i) => tips()[i])) : t('tipKeys');
    const rows = current.keys.length > 5 ? [] : current.keys.map((char) => {
      const stroke = mainStroke(layout(), char), finger = fingerOf(stroke), rest = homeKey(layout(), char), dead = strokes(layout(), char).length > 1;
      const text = rest === char ? t('rests', label(char), TEXTS[ui].fingers[finger]) : t('reach', label(char), TEXTS[ui].fingers[finger], label(rest)) + held(stroke);
      const order = dead ? strokes(layout(), char).map((s) => (s.row === 4 ? t('space') : label(layout().rows[s.row][0][s.col]))).join(' → ') + ' · ' : '';
      return el('li', { className: 'f' + finger }, el('kbd', { textContent: label(char) }), el('span', { textContent: order + text }));
    });
    intro.replaceChildren(el('h2', { textContent: heading(current) }), ...(rows.length ? [el('ul', {}, ...rows)] : []), el('p', { textContent: tip }),
      ...(current === list[0] ? [el('p', { textContent: t('layout', layout().name) })] : []), el('strong', { textContent: t('go') }));
  }
  const progress = () => (run.fixed ? run.at / run.chars.length : run.ms / (saved.minutes * 60000));
  function drawStats() {
    const s = score({ chars: run.at, errors: run.errors, ms: run.ms }), left = Math.max(0, Math.ceil((saved.minutes * 60000 - run.ms) / 1000));
    [[run.at > 5 ? s.cpm : 0, t('speed')], [percent(s.accuracy), t('accuracy')], [run.errors, t('errors')],
      [run.fixed ? run.chars.length - run.at : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'), t('left')]].forEach(([value, name], i) => { numbers[i].firstChild.textContent = value; numbers[i].lastChild.textContent = name; });
    pause.textContent = t('pause');
    pause.disabled = state !== 'typing';
    restart.textContent = t('restart');
    restart.disabled = state === 'ready';
    const p = progress(), on = partAt(current, p);
    let from = 0;
    partsBar.replaceChildren(...Object.entries(current.parts).map(([part, end]) => {
      const node = el('span', { textContent: t(part), className: part === on ? 'on' : '' });
      node.style.setProperty('--w', end - from);
      node.style.setProperty('--p', 100 * Math.min(1, Math.max(0, (p - from) / (end - from))) + '%');
      from = end;
      return node;
    }));
  }
  // The text runs past a fixed spot, so the eyes can rest there.
  function feed() {
    while (!run.fixed && run.chars.length < run.at + 34) {
      const line = [...next(Math.min(1, progress()))];
      run.chars.push(...line);
      track.append(...line.map((c) => el('span', { textContent: c === '\n' ? '¶' : c })));
    }
  }
  const scroll = () => { track.style.transform = `translateX(-${run.at}ch)`; };

  function render() {
    if (state === 'stats') return showStats();
    if (state === 'done') return showResult();
    intro.hidden = state !== 'ready';
    band.hidden = state === 'ready';
    hint.hidden = state === 'ready';
    band.classList.toggle('paused', state === 'paused');
    veil.hidden = state !== 'paused';
    veil.textContent = t(document.activeElement === input ? 'resume' : 'click');
    if (state === 'ready') drawIntro();
    input.setAttribute('aria-label', heading(current));
    drawKeys(); drawStats();
    say(mark());
  }
  function begin(lesson) {
    current = lesson.id === 'weak' ? weakLesson() : lesson;
    if (!current.keys.length && current.id === 'weak') return;
    state = 'ready';
    run = { chars: [], at: 0, errors: 0, ms: 0, last: 0, marks: {}, slipped: false, fixed: current.kind === 'own' };
    track.replaceChildren();
    stage.classList.remove('wrong');
    if (run.fixed) { run.chars = [...current.text]; track.append(...run.chars.map((c) => el('span', { textContent: c }))); } else { next = dictation(lang, current, { rate, layout: layout() }); feed(); }
    track.children[0].classList.add('now');
    scroll();
    main.className = 'practice';
    main.replaceChildren(...practice);
    main.scrollTop = 0;
    input.value = '';
    drawMenu();
    render();
    input.focus();
  }
  function go() { state = 'typing'; run.last = performance.now(); render(); }
  function hold() { if (state !== 'typing') return; tick(); state = 'paused'; run.last = 0; input.focus(); render(); }
  function tick() {
    const now = performance.now();
    if (run.last) run.ms += Math.min(now - run.last, BREAK);
    run.last = now;
  }
  function type(char) {
    if (state === 'ready' || state === 'paused') { if (char === ' ') go(); return; }
    if (state !== 'typing') return;
    tick();
    const wanted = run.chars[run.at], cell = track.children[run.at], count = (run.marks[keyOf(wanted)] ||= [0, 0]);
    if (char !== wanted) {
      run.errors++;
      if (!run.slipped) count[1]++;
      run.slipped = true;
      stage.classList.add('wrong');
      drawStats();
      hint.classList.add('bad');
      return;
    }
    count[0]++;
    stage.classList.remove('wrong');
    cell.className = run.slipped ? 'slip' : 'ok';
    run.slipped = false;
    run.at++;
    // Time is up at the end of a word, never in the middle.
    if (run.fixed ? run.at === run.chars.length : run.ms >= saved.minutes * 60000 && (wanted === '\n' || (!['texts', 'code'].includes(current.kind) && (run.chars[run.at] === ' ' || wanted === ' ')))) return finish();
    feed();
    track.children[run.at].classList.add('now');
    scroll();
    drawStats();
    say(mark());
  }
  async function finish() {
    state = 'done';
    const s = score({ chars: run.at, errors: run.errors, ms: run.ms }), id = lang + ':' + current.id;
    const all = marks();
    for (const [key, [seen, wrong]] of Object.entries(run.marks)) {
      const sum = all[key] || [0, 0];
      // Old strokes fade, so the statistics show today's skill.
      const fade = sum[0] > 150 ? 0.5 : 1;
      all[key] = [Math.round(sum[0] * fade) + seen, Math.round(sum[1] * fade) + wrong];
    }
    const before = saved.history.findLast((h) => h.lang === lang && h.id === current.id);
    result = { ...s, errors: run.errors, marks: run.marks, before: current.kind === 'own' ? null : before };
    saved.history = [...saved.history, { at: Date.now(), lang, id: current.id, cpm: s.cpm, accuracy: s.accuracy, errors: run.errors }].slice(-100);
    if (current.kind !== 'own' && current.id !== 'weak') {
      const best = saved.best[id], ok = s.accuracy >= PASS;
      if (!best || (ok && (best.accuracy < PASS || s.cpm > best.cpm)) || (!ok && best.accuracy < PASS && s.accuracy > best.accuracy)) saved.best[id] = { cpm: s.cpm, accuracy: s.accuracy };
    }
    drawMenu();
    render();
    await save();
  }
  const ratesPicture = (from) => drawHands({ tips: tips(), notes: fingerRates(layout(), from).map((r) => (r == null ? '' : percent(Math.round(r * 100)))), title: t('rates') });
  const panel = (...children) => { main.className = ''; main.replaceChildren(el('div', { className: 'result' }, ...children, hint)); main.scrollTop = 0; say(''); };
  const summary = (r) => r.cpm + ' ' + t('speed') + ' · ' + percent(r.accuracy);
  function showResult() {
    const ok = result.accuracy >= PASS, hard = Object.entries(result.marks).filter(([c, m]) => c.trim() && m[1]).sort((a, b) => shareOf(b[1]) - shareOf(a[1])).slice(0, 6);
    const index = list.findIndex((l) => l.id === current.id), following = index >= 0 ? list[index + 1] : null;
    const again = el('button', { type: 'button', textContent: t('again'), onclick: () => begin(current) });
    const onward = following && el('button', { type: 'button', textContent: t('next') + ' · ' + title(following.id), onclick: () => begin(following) });
    const primary = ok && onward ? onward : again, big = (value, name) => el('span', {}, el('b', { textContent: value }), name);
    primary.className = 'main';
    panel(el('h2', { textContent: heading(current) + ' · ' + (ok ? t('passed') : t('almost')) }),
      el('div', { className: 'stats' }, big(result.cpm, t('speed')), big(result.wpm, t('wpm')), big(percent(result.accuracy), t('accuracy')), big(result.errors, t('errors'))),
      result.before ? el('p', { textContent: t('before', summary(result.before)) }) : '', ok ? '' : el('p', { textContent: t('aim', PASS) }),
      hard.length ? el('p', {}, t('hard') + ': ', ...hard.map(([c]) => el('kbd', { className: 'f' + fingerOf(mainStroke(layout(), c)), textContent: label(c) }))) : el('p', { textContent: t('fine') }),
      el('h3', { textContent: t('rates') }), ratesPicture(result.marks), el('div', { className: 'row' }, again, onward || ''));
    // The last key press must not trigger the button right away.
    setTimeout(() => { if (state === 'done') primary.focus(); }, 600);
  }
  function showStats() {
    state = 'stats';
    drawMenu();
    const table = (heads, rows) => el('table', {}, el('thead', {}, el('tr', {}, ...heads.map((h, i) => el('th', { textContent: h, className: i > 1 ? 'n' : '' })))), el('tbody', {}, ...rows.map((cells) => el('tr', {}, ...cells.map((c, i) => el('td', { className: i > 1 ? 'n' : '' }, c))))));
    const hard = Object.entries(marks()).filter(([c, m]) => m[1] && strokes(layout(), c)).sort((a, b) => shareOf(b[1]) - shareOf(a[1])).slice(0, 10), past = saved.history.filter((h) => h.lang === lang).slice(-12).reverse();
    if (!past.length) return panel(el('h2', { textContent: t('stats') }), el('p', { textContent: t('empty') }));
    const weak = el('button', { type: 'button', className: 'main', textContent: t('weak'), disabled: !weakest().length, onclick: () => begin(weakLesson()) });
    panel(el('h2', { textContent: t('stats') }), el('h3', { textContent: t('rates') }), ratesPicture(marks()),
      hard.length ? table([t('key'), t('finger'), t('typed'), t('errors'), t('share')], hard.map(([c, m]) => { const f = fingerOf(mainStroke(layout(), c)); return [el('kbd', { className: 'f' + f, textContent: label(c) }), TEXTS[ui].fingers[f], m[0], m[1], percent((100 * m[1]) / Math.max(1, m[0]))]; })) : '',
      el('div', { className: 'row' }, weak), el('h3', { textContent: t('last') }),
      table(['', t('lesson'), t('speed'), t('accuracy'), t('errors')], past.map((h) => [new Date(h.at).toLocaleString(ui, { dateStyle: 'short', timeStyle: 'short' }), title(h.id), h.cpm, percent(h.accuracy), h.errors])));
  }

  // Reading the field, not the keys, makes dead keys (^ + e) and every layout work.
  const take = () => {
    const value = input.value.normalize('NFC');
    input.value = '';
    for (const char of value) type(char);
  };
  input.addEventListener('input', (e) => { if (!e.isComposing) take(); });
  input.addEventListener('compositionend', take);
  input.addEventListener('paste', (e) => e.preventDefault());
  input.addEventListener('drop', (e) => e.preventDefault());
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); hold(); } });
  input.addEventListener('blur', () => { if (state === 'typing') { run.last = 0; state = 'paused'; } if (state === 'paused') render(); });
  input.addEventListener('focus', () => { if (state === 'paused') render(); });
  // Typing works without a click first: the window hands its keys to the field.
  const idle = () => ['ready', 'typing', 'paused'].includes(state) && (!document.activeElement || document.activeElement === document.body);
  window.addEventListener('focus', () => { if (idle()) input.focus(); });
  document.addEventListener('keydown', (e) => { if (idle() && e.key.length === 1 && !e.ctrlKey && !e.metaKey) input.focus(); });
  // A click on a button must not pause the lesson first.
  root.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
  stage.addEventListener('mousedown', (e) => { e.preventDefault(); input.focus(); });
  new ResizeObserver(() => { if (['ready', 'typing', 'paused'].includes(state)) drawLines(state === 'typing' ? [run.chars[run.at]] : current.keys); }).observe(keys);
  // The lessons for developers are an offer, nobody is led into them.
  new ResizeObserver(reveal).observe(nav);
  const upcoming = () => list.find((l) => !passed(l.id) && l.kind !== 'combos' && l.kind !== 'code') || list.find((l) => l.kind === 'texts');
  select.onchange = () => { lang = select.value; list = lessons(lang); begin(upcoming()); save(); };
  system.onchange = () => { saved.mac = system.value === 'mac'; if (state === 'stats' || state === 'done') render(); else begin(current); save(); };
  duration.onchange = () => { saved.minutes = Number(duration.value); if (state !== 'stats' && state !== 'done') begin(current); save(); };
  showKeys.onchange = () => { saved.keyboard = showKeys.checked; if (state !== 'stats' && state !== 'done') render(); save(); };
  host.onLanguage?.((code) => {
    ui = TEXTS[code] ? code : 'en';
    document.documentElement.lang = ui;
    drawMenu();
    render();
  });
  // Continue with the first lesson that is not passed yet.
  begin(upcoming());
  return { open };
}
