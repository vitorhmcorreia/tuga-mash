import type { GoalKind, GoalSpec, LevelSpec } from '../sim/types';
import TUNED from './moves.json';

/** Two languages side by side, so nobody can translate one and forget the other. */
export type Txt = { pt: string; en: string };
export interface Level { id: string; region: number; n: number; title: Txt; quip: Txt; spec: LevelSpec; hard: 0 | 1 | 2; stars: [number, number]; teach?: string }

const COLOR_SETS: Record<number, number[]> = { 4: [0, 1, 2, 3], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
/** Rows of five letters are the left half of a nine-wide row (the fifth is the middle); other rows are used as they are. */
export function rows(s: string): string[] {
  return s.trim().split(/\s+/).map((r) => (r.length === 5 ? r + [...r.slice(0, 4)].reverse().join('') : r));
}
/** `c0:20` colour 0, twenty of them; `tile` all there are; `chestnut:12` a number of them. */
export function goals(s: string): GoalSpec[] {
  return s.split(' ').map((g) => { const [k, n] = g.split(':'); return /^c\d$/.test(k!) ? { kind: 'color' as const, color: Number(k![1]), n: Number(n) } : { kind: k as GoalKind, n: n ? Number(n) : undefined }; });
}
interface Opt { t?: string; o?: string; cod?: [number, number]; hard?: 0 | 1 | 2; teach?: string; set?: number[]; open?: [x: number, y: number, ...rows: string[]] }
type Row = [ptTitle: string, enTitle: string, pt: string, en: string, colors: number, goals: string, map: string, opt?: Opt];

/** Lays a small pattern of fixed pieces over a map, so that a lesson always has the move it talks about. A dot leaves the map as it is. */
export function stamp(map: string[], open?: [number, number, ...string[]]): string[] {
  if (!open) return map; const [x0, y0, ...pat] = open;
  return map.map((row, y) => [...row].map((c, x) => { const q = pat[y - y0]?.[x - x0]; return q && q !== '.' ? q : c; }).join(''));
}
const F8 = '..... '.repeat(8);
const LISBOA: Row[] = [
  ['Pequeno-almoço', 'Breakfast', 'Três natas em linha e está o dia feito.', 'Three custard tarts in a row and the day is sorted.', 4, 'c0:21', '##...## #.....# ....... ....... ....... #.....# ##...##', { teach: 'match', open: [2, 2, '.N.', 'N.N'] }],
  ['Já vou a caminho', 'On my way', 'Quando um português diz que vai a caminho, ainda está no duche.', "When a Portuguese person says they're on their way, they're still in the shower.", 4, 'c1:24 c2:24', '#.... ..... ..... ..... ..... ..... #..#.', { teach: 'tram', open: [2, 2, '..S..', 'SS.SU', '..U..'] }],
  ['A gaivota do costume', 'The usual seagull', 'Um quadrado chama a gaivota. Pela primeira vez, ela rouba para nós.', 'A square calls the seagull. For once, she steals for us.', 4, 'c0:30 c3:30', '#.... '.repeat(1) + '..... '.repeat(6) + '#....', { teach: 'gull', open: [2, 2, '.MM.', 'UM.M', '..U.'] }],
  ['Caixotes na calçada', 'Crates on the cobbles', 'Mudanças no terceiro andar sem elevador. Dobra os joelhos.', 'Moving day, third floor, no lift. Bend your knees.', 5, 'crate', '..... ..... ..... ..... ..1.. .1.1. ..1.1 .1.1.', { teach: 'crate' }],
  ['Ensaio da banda', 'Band practice', 'O vizinho do bombo ensaia às oito da manhã. Ao domingo.', 'The neighbour practises the bass drum at eight in the morning. On Sundays.', 5, 'crate c2:20', '##... #.... ..... ..... ..... .1111 #1111 ##111', { teach: 'drum', open: [2, 0, '..H.', 'HH.U', '.UH.', '..H.'] }],
  ['O galo que canta', 'The singing rooster', 'Cinco em linha e canta o galo. De Barcelos até Cacilhas.', 'Five in a row and the rooster crows. You can hear him in Cacilhas.', 5, 'c0:40 c1:40', '#.#.# #.... ..... ..... ..... ..... ..... #.... ##...', { teach: 'rooster', open: [2, 3, '..N..', 'NN.NN', '..U..'] }],
  ['Subida à Graça', 'Up to Graça', 'Lisboa tem sete colinas. São todas a subir.', 'Lisbon has seven hills. All of them go up.', 5, 'crate c3:25', '##... ##... #.... #.... ..... .1... 11... 111.. 1111.', {}],
  ['Bica curta', 'Short coffee', 'Uma bica, em chávena escaldada, com cheirinho, sem princípio e com adoçante.', 'An espresso, hot cup, a drop of brandy, skip the first drip, sweetener on the side.', 5, 'c5:36', '.......## .......## ......... .......#. .......#. ......... .......## #.....### ##...####', { set: [0, 1, 2, 3, 5] }],
  ['Roupa estendida', 'Laundry day', 'Se pingar na cabeça de alguém, é bênção.', 'If it drips on somebody, call it a blessing.', 5, 'crate', '..... 2...2 .1.1. ..... ..... 1.2.1 ..1.. ..... .....', {}],
  ['Greve no elétrico', 'Tram strike', 'Hoje há greve. Amanhã também. Vamos a pé.', "There's a strike today. Tomorrow too. We're walking.", 5, 'crate c4:30', '..... ..... T...# ....# ..1## .12## .121. 11111 .....', { hard: 1 }],
];
const PORTO: Row[] = [
  ['Azulejos em falta', 'Missing tiles', 'Limpa a parede, mor. Junta três por cima e fica como nova.', 'Clean that wall, love. Match on top of it and it comes up like new.', 5, 'tile', F8, { t: '00000 00000 00111 01111 01111 00111 00000 00000', teach: 'tile' }],
  ['São Bento', 'São Bento station', 'Vinte mil azulejos, e o turista encostado à parede.', 'Twenty thousand tiles, and a tourist leaning on them.', 5, 'tile', F8 + '.....', { t: '00000 11100 11100 11100 00000 00111 00111 00111 00000' }],
  ['Ponte de ferro', 'The iron bridge', 'De um lado o Porto. Do outro, o vinho do Porto. Prioridades.', 'Porto on one side. Port wine on the other. Priorities.', 5, 'tile c4:25', '..... ..... #.... ##... #.... ..... ..... .....', { t: '11111 11111 00000 00011 00000 11111 11111 00000' }],
  ['Francesinha completa', 'The full francesinha', 'Leva pão, carne, mais carne, queijo e um cardiologista.', 'Bread, meat, more meat, cheese and a cardiologist.', 5, 'tile crate', '..... ..... ..... .111. .1.1. .111. ..... .....', { t: '00000 01111 01111 01111 01111 01111 01111 00000' }],
  ['Rabelos no Douro', 'Boats on the Douro', 'O barco vai cheio de pipas. O barqueiro vai igual.', 'The boat is full of barrels. So is the boatman.', 6, 'c4:32 c0:26', '....# ....# ..... ..... ..... ....# ....# ....# #...#', {}],
  ['Humidade na Ribeira', 'Damp in Ribeira', 'Humidade? Isto é a parede a respirar.', "Damp? That's just the wall breathing.", 5, 'tile', '#.... ..... ..... ..... ..... ..... ..... #....', { t: '01111 12221 12121 11211 11211 12121 12221 01111' }],
  ['Tripas à moda', 'Tripe, the Porto way', 'Quem não gosta não provou. Quem provou não fala nisso.', "If you don't like it, you haven't tried it. If you tried it, you don't talk about it.", 5, 'crate tile', '..... .2.2. ..... .1.1. 1...1 .1.1. ..... .2.2. .....', { t: '00000 01010 00000 01010 10001 01010 00000 01010 00000' }],
  ['Escadas do Codeçal', 'The Codeçal steps', 'Duzentos e tal degraus. E depois dizem que não há ginásios.', 'Two hundred and something steps. And they say there are no gyms.', 5, 'tile c2:25', '....##### .....#### ......### .......## ........# ......... ......... .........', { t: '111100000 111110000 111111000 011111100 001111110 000111111 000011111 000000000' }],
  ['São João', "Saint John's night", 'Martelinho na cabeça de toda a gente. Até do presidente da junta.', 'Squeaky hammer on every head tonight. Even the mayor.', 6, 'c3:35 crate', '..... .1.1. ..2.. .1.1. ..... ..... .1.1. 1.2.1 .....', {}],
  ['Vindima', 'Grape harvest', 'Pisar uvas é a única dança em que ninguém repara nos teus pés.', 'Treading grapes is the only dance where nobody looks at your feet.', 5, 'tile c4:40', '..... ..... 1.2.1 ..... 2...2 ..... 1.2.1 ..... .....', { t: '11111 12221 12221 12221 12221 12221 12221 12221 11111', hard: 1 }],
];
const MINHO: Row[] = [
  ['É só cinco minutinhos', "I'll only be five minutes", 'Está com os quatro piscas. Legalmente, está invisível.', 'The hazard lights are on. Legally, the car is invisible.', 5, 'car', '......... ......... ......... ...CC.... ...CC.... ......... ......... .........', { teach: 'car' }],
  ['Chegaram os primos', 'The cousins are here', 'Dezassete horas de carro, sem parar. O bacalhau vinha ao colo.', 'Seventeen hours in the car, non-stop. The cod sat on my lap.', 5, 'car c0:20', '......... .CC...CC. .CC...CC. ......... ......... ......... ......... .........', {}],
  ['Ouro de Viana', 'Viana gold', 'A noiva leva quatro quilos de ouro. A mãe leva cinco, por causa das coisas.', 'The bride wears four kilos of gold. Her mother wears five, just to be clear.', 5, 'c2:45', '#...# ..... ..... ..... ..... #.... ##... ###.. ####.', {}],
  ['Feira de Barcelos', 'Barcelos market', 'Mil galos de barro e nenhum põe um ovo.', "A thousand clay roosters and not one lays an egg.", 5, 'crate c2:30', '..... 2.2.2 ..... 2.2.2 ..O.. 2.2.2 ..... 3.3.3 .....', {}],
  ['Couve ao portão', 'Cabbage at the gate', 'Aqui não se toca à campainha. Deixa-se uma couve.', "We don't ring the bell here. We leave a cabbage.", 5, 'c3:30 tile', '..... ..... .1.1. ..... ..... ..... .1.1. ..... .....', { t: '00000 01110 01110 01110 00000 01110 01110 01110 00000' }],
  ['Estacionamento da romaria', 'Festival parking', 'Mete aí de lado que ele sai. Se ele quiser sair, buzina.', "Squeeze in there. If he wants to leave, he'll honk.", 5, 'car', '......... CC.....CC CC.....CC ......... ...CC.... ...CC.... ......... ......... .........', {}],
  ['Vinho verde', 'Green wine', 'É verde de novo, não é verde de cor. Já expliquei isto a nove franceses.', "Green means young, not green. I've explained this to nine Frenchmen.", 6, 'c4:30 c3:30', '#..## #..## #.... ..... ..... ..... ..... ..... .....', {}],
  ['Casamento minhoto', 'A Minho wedding', 'Quinhentos convidados. É uma coisa íntima.', "Five hundred guests. We're keeping it small.", 5, 'tile car', '......... ......... ..CC..... ..CC..... ......... .....CC.. .....CC.. ......... .........', { t: '111111111 111111111 110011111 110011111 111111111 111110011 111110011 111111111 111111111' }],
  ['Gigantones e bombos', 'Giants and drums', 'Se o chão treme, ou é sismo ou é festa. Aqui é sempre festa.', "If the ground shakes it's an earthquake or a party. Here it's always a party.", 5, 'crate', '2...2 .2.2. ..B.. .2.2. 2...2 ..... .111. 11111 .....', {}],
  ['Regresso em agosto', 'Back in August', 'A França fica vazia. A aldeia fica sem lugares.', 'France is empty. The village is out of parking.', 5, 'car tile', 'CC.....CC CC.....CC ......... ...CC.... ...CC.... ......... CC.....CC CC.....CC .........', { t: '001111100 001111100 111111111 111001111 111001111 111111111 001111100 001111100 111111111', hard: 1 }],
];
const NAZARE: Row[] = [
  ['O bacalhau quer sair', 'The cod wants out', 'Leva o bacalhau até lá abaixo. Ele não nada, está seco.', "Take the cod to the bottom. It can't swim, it's dried.", 5, 'cod', '..b.. ..... ..... ..... ..... ..... ..... .....', { teach: 'cod' }],
  ['Redes na areia', 'Nets on the sand', 'Quem está na rede não mexe, mas pode acertar.', "What's in the net can't move, but it can still match.", 5, 'net', F8, { o: '..... ..... .n.n. ..... .n.n. ..... .n.n. .....', teach: 'net' }],
  ['Sete saias', 'Seven skirts', 'Uma por cada dia, por cada onda e por cada vizinha a contar.', 'One for each day, each wave, and each neighbour who is counting.', 5, 'tile', '###.. ###.. ##... ##... #.... #.... ..... ..... .....', { t: '00011 00011 00111 00111 01111 01111 22222 22222 11111' }],
  ['Mil e uma maneiras', 'A thousand and one ways', 'Há mil e uma maneiras de fazer bacalhau. Cozido sem sal não é nenhuma delas.', "There are a thousand and one ways to cook cod. Plain isn't one of them.", 5, 'cod:4 c1:25', '.b... ..... ..... .1.1. ..... ..1.. ..... .....', { cod: [2, 2] }],
  ['Sardinha no pão', 'Sardine on bread', 'O prato é o pão. O guardanapo também.', 'The bread is the plate. It is also the napkin.', 5, 'c1:40 net', '..... ..... ..... ..... ..... ..... ..... ..... .....', { o: '..... ..... ..... n.n.n ..... n.n.n ..... n.n.n .....' }],
  ['Farol', 'The lighthouse', 'Vem gente de todo o mundo para ver ondas. O meu marido via-as do barco.', 'People cross the world to see these waves. My husband saw them from the boat.', 5, 'cod:3 tile', '###.# ###.. ##b.. ##... ##... #.... #.... ..... .....', { t: '00000 00011 00000 00111 00111 01111 01111 11111 00000', cod: [1, 2] }],
  ['Arte xávega', 'Hauling the nets', 'Puxam vinte, comem quarenta. São contas de pescador.', "Twenty pull, forty eat. That's fishermen's maths.", 5, 'net crate', '..... ..... .1.1. ..... ..... ..... .2.2. ..1.. .....', { o: '..... n...n ..... ..... nn.nn ..... ..... n...n nn.nn' }],
  ['Tenho quarto!', 'Rooms! Rooms!', '«Zimmer, rooms, chambres!» Falo seis línguas. Cinco são com as mãos.', '"Zimmer, rooms, chambres!" I speak six languages. Five of them are hand gestures.', 6, 'c2:26 c5:26', '#.... ..#.. ..... ..#.. ..... ..#.. ..... ..#.. .....', {}],
  ['Mar revolto', 'Rough sea', 'Bandeira vermelha. Só entra o bacalhau.', 'Red flag. Only the cod goes in.', 5, 'cod:3 net', '.b... ..... ..... ..... ..... ..... ..... ..... .....', { o: '..... ..... ..n.. .n.n. n...n .n.n. ..n.. ..... .....', cod: [1, 2] }],
  ['A onda gigante', 'The giant wave', 'Trinta metros de onda e uma senhora a vender tremoços à frente.', 'A thirty-metre wave, and in front of it a lady selling lupin beans.', 5, 'tile cod:3', '.b.....## ......### .....#### ......### .......## ........# ......... ......... .........', { t: '000000000 011100000 011100000 011110000 011111000 012221100 012222110 012222210 000000000', o: '......... ......... ......... ......... .n..n.... ......... ..n...n.. ......... .........', cod: [2, 2], hard: 1 }],
];
const SERRA: Row[] = [
  ['Quentes e boas', 'Hot chestnuts', 'Junta três ao lado do assador e saltam castanhas. Sopra antes.', 'Match next to the roaster and chestnuts jump out. Blow on them first.', 5, 'chestnut:12', '......... ......... ......... ...RR.... ...RR.... ......... ......... .........', { teach: 'chestnut' }],
  ['Vêm aí os caretos', 'Here come the caretos', 'São rapazes mascarados que saltam e chocalham as pessoas. É cultura.', "Masked lads who leap about and rattle people. It's heritage.", 5, 'careto', '..... .k.k. ..... ..... ..k.. ..... .k... .....', { teach: 'careto' }],
  ['Queijo da Serra', 'Mountain cheese', 'Cheira a pés, sabe a céu. Não troques a ordem.', "Smells like feet, tastes like heaven. Don't mix them up.", 5, 'c0:40 crate', '..... ..... 2.1.2 ..... 2.1.2 ..... 2.1.2 ..... .....', {}],
  ['Neve na Torre', 'Snow at the top', 'Neva dez minutos e vem o país inteiro com sacos de plástico para escorregar.', 'It snows ten minutes and the whole country turns up with plastic bags to slide on.', 5, 'tile', '####. ###.. ##... #.... ..... ..... ..... ..... .....', { t: '00001 00011 00122 01222 12221 11111 11211 00000 00000' }],
  ['Magusto', 'Chestnut party', 'Castanhas, jeropiga e cinza na cara. É assim o São Martinho.', "Chestnuts, sweet wine and soot on your face. That's Saint Martin's.", 5, 'chestnut:24', '......... .RR...... .RR...... ......... ......... ......RR. ......RR. ......... .........', {}],
  ['O rebanho', 'The flock', 'Tenho duzentas ovelhas. Contei-as uma vez e dormi três dias.', 'I have two hundred sheep. I counted them once and slept for three days.', 5, 'careto c5:20', '..... ..... .k.k. ..... ..... .k.k. ..... ..... .....', { set: [0, 1, 2, 3, 5] }],
  ['Fumeiro', 'The smokehouse', 'Aqui o inverno pendura-se no teto e vai-se comendo às fatias.', 'Here winter hangs from the ceiling and we eat it in slices.', 5, 'crate net', '1.1.1 1.1.1 ..... ..... ..... 2.2.2 ..... ..... .....', { o: '..... ..... ..... n.n.n ..... ..... ..... nn.nn .....' }],
  ['Curvas da estrada', 'The bends', 'São duzentas curvas. O teu primo enjoou na segunda.', 'Two hundred bends. Your cousin was sick on the second.', 5, 'tile car', '......### ......... .CC...... .CC...... ###...... ......... ......... ......... ......###', { t: '111111000 111111111 100111111 100111111 000111111 111111111 111111111 111111111 111111000' }],
  ['Chocalhos', 'Cowbells', 'Se ouvires chocalhos à noite, ou é vaca ou é careto. Corre nos dois casos.', "Bells at night are either a cow or a careto. Run either way.", 5, 'careto chestnut:15', '......... .k.....k. ......... ...RR.... ...RR.... ......... .k.....k. ......... .........', {}],
  ['Noite de inverno', 'Winter night', 'A lareira acesa, o cão a ressonar e tu a perder ao dominó.', 'Fire lit, dog snoring, and you losing at dominoes.', 5, 'careto tile chestnut:12', '......... ..k...k.. ......... ......... .k.....k. ......... ...RR.... ...RR.... .........', { t: '111111111 100000001 101111101 101222101 101222101 101111101 100000001 100000001 111111111', hard: 2 }],
];
const ALENTEJO: Row[] = [
  ['Tire uma senha', 'Take a ticket', 'Os papéis crescem se não lhes mexeres. Como em qualquer repartição.', 'Paperwork grows if you leave it alone. As in any government office.', 5, 'paper', '..... ..... ..... ..... ..... ..... ..p.. .ppp.', { teach: 'paper' }],
  ['Pão no forno', 'Bread in the oven', 'Não abras a porta do forno. A tua avó sabe sempre.', "Don't open the oven door. Your grandmother always knows.", 5, 'c0:38 c4:38', '##... #.... ..... ..... ..#.. .###. .###. .###. .###.', {}],
  ['Falta um papel', 'One document missing', 'Falta sempre um. É o que não te disseram.', "There's always one missing. It's the one they didn't mention.", 5, 'paper tile', '..... ..... ..... ..... ..... .p.p. ..... pp.pp .....', { t: '00000 01111 01111 01111 00000 00000 00000 00000 00000' }],
  ['Sombra do sobreiro', 'Under the cork oak', 'De nove em nove anos tira-se a cortiça. No resto do tempo, sombra.', 'Every nine years we strip the cork. The rest of the time, shade.', 5, 'c3:45 crate', '##... #.... ..... ..... #.... ##1.. ###1. ###1. ##211', {}],
  ['Cegonhas no poste', 'Storks on the pole', 'Mudaram-se para cá, não pagam renda e ainda fazem barulho.', 'They moved in, pay no rent, and make noise.', 5, 'cod:3 paper', '..b.. ..... ..... ..... ..... ..... ..... p...p .....', { cod: [2, 1] }],
  ['Açorda', 'Bread soup', 'Pão de ontem, alho de hoje e fome de anteontem.', "Yesterday's bread, today's garlic, and hunger from the day before.", 5, 'c5:35 tile', '..... ..... ..#.. ..#.. ..... ..#.. ..#.. ..... .....', { set: [0, 1, 2, 3, 5], t: '00000 11011 11011 11011 11111 11011 11011 11011 00000' }],
  ['Volte amanhã', 'Come back tomorrow', 'O colega que trata disso foi almoçar. Em 2009.', 'The colleague who handles that went to lunch. In 2009.', 5, 'paper crate', '..... ..... ..... .1.1. ..... pp.pp ..... 2.1.2 .....', {}],
  ['Cante', 'The choir', 'Vinte homens e nenhum instrumento. O maestro é o garrafão.', 'Twenty men and no instruments. The conductor is the wine jug.', 5, 'c1:35 c2:35', '..... ..... ##.## ..... ..... ..... ##.## ..... .....', {}],
  ['Carimbo e selo branco', 'Stamped and embossed', 'Original, duplicado, triplicado e uma cópia para a gaveta.', 'Original, duplicate, triplicate, and a copy for the drawer.', 5, 'paper net', '..... ..... ..... ..... ..p.. .ppp. ..p.. ..... .....', { o: '..... n...n ..... nn.nn ..... ..... ..... n...n nn.nn' }],
  ['Quarenta e quatro à sombra', 'Forty-four in the shade', 'Está um calor que até a sombra procura sombra.', "It's so hot the shade is looking for shade.", 5, 'paper tile', '..... ..... ..... ..... p...p ..... .p.p. ..... ..p..', { t: '11111 12221 12121 12221 01110 11111 10101 11111 11011', hard: 2 }],
];
const ALGARVE: Row[] = [
  ['A EN125 em agosto', 'The N125 in August', 'O telemóvel dizer dez minutos. Eu estar aqui desde terça.', 'My phone says ten minutes. I have been here since Tuesday.', 5, 'car', '......... CC.CC.CC. CC.CC.CC. ......... ......... ......... ......... ......... .........', {}],
  ['Chapéu de sol', 'Beach umbrella', 'Às sete da manhã já lá estavam cem toalhas. Sem ninguém.', 'At seven in the morning there were a hundred towels. And nobody.', 5, 'c0:25 tile', '##... #.... ..... ..... ###.. ###.. ###.. ##... .....', { t: '00000 00111 01111 01111 00000 00000 00000 00011 00111' }],
  ['Laranjas a granel', 'Oranges by the sack', 'Dois euros o saco! Eu comprar nove. Eu viver sozinho.', 'Two euros a bag. I bought nine. I live alone.', 5, 'crate c0:30', '2.1.2 ..... 2.2.2 ..... 1.2.1 ..... 3.3.3 ..... .....', {}],
  ['Bola de Berlim', 'Beach doughnuts', '«Olha a bolinha!» Com creme, sem creme e com areia.', '"Doughnuts!" With custard, without custard, and with sand.', 5, 'c0:62', '##... #.... ..... ..... ..#.. ..... ..... #.... ##...', {}],
  ['Grutas de Benagil', 'Sea caves', 'Passeio de barco, quarenta minutos. Trinta foi à procura do capitão.', 'My boat trip was forty minutes. Thirty were looking for the captain.', 5, 'tile crate', '..... .1.1. ..#.. .###. .###. ..#.. .1.1. ..2.. .....', { t: '00000 01110 01010 00000 00000 01010 01110 00000 00000' }],
  ['Cataplana', 'The cataplana', 'Fecha-se, espera-se e finge-se que se sabe o que se está a fazer.', 'You close it, you wait, and you pretend you know what you are doing.', 5, 'c1:35 net cod:2', '..b.. ..... ..... ..... ..... ..... ..... ..... .....', { o: '..... ..... .nnn. .n.n. .n.n. .nnn. ..... ..... .....', cod: [1, 1] }],
  ['Escaldão', 'Sunburn', 'Eu não estar encarnado. Isto ser minha cor de férias.', 'I am not red. This is my holiday colour.', 5, 'c2:50 crate', '#...# ..... ..... .1.1. ..2.. #1.1. ##... ###.. ####.', {}],
  ['Alojamento local', 'Holiday rental', 'Cama, frigorífico e chuveiro. Tudo na mesma divisão. Tudo ao mesmo tempo.', 'Bed, fridge and shower. All in one room. All at once.', 5, 'paper car', '......... ......... .CC...CC. .CC...CC. ......... ......... ......... ..p.p.p.. .........', {}],
  ['Rotunda', 'The roundabout', 'Eu já dar onze voltas. Agora as pessoas dizer adeus.', 'I have been round it eleven times. The locals wave now.', 5, 'car tile', '......... .CC...... .CC...... ....#.... ...###... ....#.... ......CC. ......CC. .........', { t: '000000000 000111100 000111110 011101110 011000110 011101110 011111000 001111000 000000000' }],
  ['Fim de agosto', 'The end of August', 'Metade do país a voltar para cima. A outra metade a dizer que já não volta.', 'Half the country driving back north. The other half swearing never again.', 5, 'car crate tile', 'CC.....CC CC.....CC ...2.2... ......... 1.2...2.1 ......... ...CC.... ...CC.... .........', { t: '001111100 001111100 011111110 011222110 011222110 011222110 011001110 011001110 000000000', hard: 2 }],
];
const ILHAS: Row[] = [
  ['Quatro estações num dia', 'Four seasons in a day', 'Muuu. (O nevoeiro sai se juntares três ao lado.)', 'Moo. (The fog lifts if you match beside it.)', 5, 'fog', F8, { o: '..... .f.f. .ffff .fff. fffff .fff. f...f .....', teach: 'fog' }],
  ['Hortênsias', 'Hydrangeas', 'Muuu. (São azuis. Já comi. Não recomendo.)', "Moo. (They're blue. I've eaten them. I don't recommend it.)", 5, 'c1:35 c4:35', '#...# ..... ..... #...# ##.## #...# ..... ..... #...#', {}],
  ['Cozido das Furnas', 'Volcano stew', 'Seis horas enterrado. É o almoço, não é o meu tio.', "Six hours in the ground. That's lunch, not my uncle.", 5, 'fog crate', '..... ..... ..... .2.2. ..3.. .2.2. ..... ..... .....', { o: '..... .f.f. ..... ..... f...f ..... ..... .fff. .....' }],
  ['Bananas da Madeira', 'Madeira bananas', 'Pequenas, tortas e melhores do que as outras. Como nós.', 'Small, crooked and better than the rest. Like us.', 5, 'c0:50', '....##### .....#### ......### .#.....## .##.....# #.##..... ##....... ###...... ####.....', {}],
  ['Levada', 'The water channel', 'Um passeio relaxante com um precipício de cada lado.', 'A relaxing walk with a cliff on both sides.', 5, 'tile fog', '..... ..... ..... ##.## ##.## ..... ..... ..... .....', { t: '00000 01210 01110 00100 00100 01110 01210 00000 00000', o: '..... .fff. ..... ..... ..... ..... .fff. ..... .....' }],
  ['Carrinhos do Monte', 'The basket sleds', 'Dois homens, uma cesta e uma descida. A seguradora pediu para não lhe contarmos.', 'Two men, a wicker basket and a hill. The insurance company asked us not to tell them.', 5, 'cod:5', '.b.b.#### ......### ......### .......## .......## ........# ........# ......... .........', { cod: [3, 2], o: '......... ......... ..f.f.... ......... .f.f.f... ......... ......... ......... .........' }],
  ['Romeiros e caretos', 'Pilgrims and caretos', 'O careto veio de avião. Pagou bagagem pelos chocalhos.', 'The careto flew here. He paid extra for the bells.', 5, 'careto fog', '..... .k.k. ..... ..k.. ..... .k.k. ..... ..... .....', { o: '..... ..... ..... f...f ..... ..... .f.f. ffff. .....' }],
  ['Boletim meteorológico', 'The weather report', 'As ilhas ficam sempre num quadradinho no canto. Reparámos.', "On TV the islands are always in a little box in the corner. We've noticed.", 5, 'tile car', '....#.... ....#.... .CC.#.CC. .CC.#.CC. ....#.... ......... ......... ......... .........', { t: '111101111 122101221 100101001 100101001 122101221 111111111 000000000 000000000 000000000' }],
  ['Requerimento ao Rei', 'A petition to the King', 'O D. Sebastião volta quando entregar o modelo 3 do IRS. Falta-lhe um papel.', "King Sebastian returns as soon as he files his taxes. He's one form short.", 5, 'paper fog', '..... ..... ..... ..... ..... .p.p. ..p.. .p.p. .....', { o: '..... .fff. .fff. ..f.. ..... ..... ..... ..... f...f' }],
  ['O almoço de domingo', 'Sunday lunch', 'Lava as mãos e chama toda a gente. O arroz não espera.', 'Wash your hands and call everybody. The rice will not wait.', 5, 'tile car cod:3 paper', '....b.... ......... .CC...CC. .CC...CC. ......... ......... ......... p...p...p .........', { t: '001111100 011111110 100222001 100222001 011111110 011111110 001111100 000000000 000000000', o: '......... ......... ......... ......... ......... .f.n.n.f. ......... ......... .........', cod: [2, 1], hard: 2 }],
];

export const REGION_LEVELS = [LISBOA, PORTO, MINHO, NAZARE, SERRA, ALENTEJO, ALGARVE, ILHAS];
const tuned = TUNED as unknown as Record<string, [number, number, number]>;
export const LEVELS: Level[] = REGION_LEVELS.flatMap((list, region) => list.map(([pt, en, qpt, qen, colors, g, map, o = {}], n) => {
  const id = `${region + 1}-${n + 1}`, t = tuned[id] ?? [25, 4, 8];
  return {
    id, region, n, title: { pt, en }, quip: { pt: qpt, en: qen }, hard: o.hard ?? 0, stars: [t[1], t[2]] as [number, number], teach: o.teach,
    spec: { id, map: stamp(rows(map), o.open), tiles: o.t ? rows(o.t) : undefined, over: o.o ? rows(o.o) : undefined, colors: o.set ?? COLOR_SETS[colors]!, moves: t[0], goals: goals(g), codQueue: o.cod?.[0], codOnBoard: o.cod?.[1] },
  };
}));
export const levelIndex = (id: string) => LEVELS.findIndex((l) => l.id === id);
