import type { Txt } from './levels';
export type Lang = 'pt' | 'en';
/** Every word of the interface. `{x}` is filled in by `t`. */
const T = {
  play: { pt: 'Jogar', en: 'Play' }, go_on: { pt: 'Continuar', en: 'Continue' }, map: { pt: 'Mapa', en: 'Map' }, back: { pt: 'Voltar', en: 'Back' }, close: { pt: 'Fechar', en: 'Close' },
  tagline: { pt: 'Uma volta a Portugal, três de cada vez', en: 'Around Portugal, three at a time' },
  daily: { pt: 'Prato do dia', en: 'Dish of the day' }, daily_sub: { pt: 'Um nível novo por dia, igual para toda a gente', en: 'A new level every day, the same for everybody' },
  tavern: { pt: 'Tasca da Avó', en: "Avó's Tavern" }, tavern_sub: { pt: 'Serve pedidos até acabarem as jogadas', en: 'Serve orders until the moves run out' },
  album: { pt: 'Caderneta', en: 'Sticker album' }, lunch: { pt: 'A mesa', en: 'The table' }, settings: { pt: 'Definições', en: 'Settings' },
  level: { pt: 'Nível {n}', en: 'Level {n}' }, moves: { pt: 'Jogadas', en: 'Moves' }, goal: { pt: 'Falta', en: 'To do' }, order: { pt: 'Pedido {n}', en: 'Order {n}' }, score: { pt: 'Pontos', en: 'Score' }, best: { pt: 'Recorde', en: 'Best' },
  start: { pt: 'Vamos a isso', en: "Let's go" }, again: { pt: 'Outra vez', en: 'Try again' }, next: { pt: 'Próximo', en: 'Next' }, resume: { pt: 'Continuar', en: 'Resume' }, quit: { pt: 'Sair do nível', en: 'Leave level' }, restart: { pt: 'Recomeçar', en: 'Restart' }, paused: { pt: 'Pausa para café', en: 'Coffee break' }, skip: { pt: 'Saltar', en: 'Skip' },
  hard1: { pt: 'Difícil', en: 'Hard' }, hard2: { pt: 'Muito difícil', en: 'Very hard' },
  won: { pt: 'Está feito!', en: 'All done!' }, won3: { pt: 'Que categoria!', en: 'Pure class!' }, lost: { pt: 'Ficou a meio', en: 'Not quite' }, lost_sub: { pt: 'Acabaram-se as jogadas. Faltava só isto:', en: 'Out of moves. This was all that was left:' }, lost_far: { pt: 'Acabaram-se as jogadas. Ainda faltava:', en: 'Out of moves. Still to do:' },
  five: { pt: 'Só mais cinco minutinhos', en: 'Just five more minutes' }, five_sub: { pt: '+5 jogadas', en: '+5 moves' }, left: { pt: '{n|sobrou|sobraram} {n}', en: '{n} to spare' }, star_hint: { pt: '★★ com {a} de sobra, ★★★ com {b}', en: '★★ with {a} to spare, ★★★ with {b}' },
  spoon: { pt: 'Colher de pau', en: 'Wooden spoon' }, spoon_d: { pt: 'Escolhe uma casa. A Avó trata do assunto.', en: 'Pick a square. Avó will deal with it.' },
  slipper: { pt: 'Chinelo voador', en: 'Flying slipper' }, slipper_d: { pt: 'Escolhe uma casa. Limpa a linha e a coluna.', en: 'Pick a square. Clears its row and column.' },
  shuffle: { pt: 'Desenrascanço', en: 'Improvise' }, shuffle_d: { pt: 'Baralha tudo.', en: 'Shuffles everything.' }, five_d: { pt: 'Cinco jogadas, quando elas acabam.', en: 'Five moves, when you run out.' },
  none_left: { pt: 'Já não há. Ganha mais com 3 estrelas.', en: 'None left. Earn more with 3 stars.' }, got: { pt: 'A Avó deu-te: {x}', en: 'Avó gave you: {x}' },
  no_moves: { pt: 'Não há jogadas. Baralha!', en: 'No moves. Shuffle!' }, tap_skip: { pt: 'Toca para acelerar', en: 'Tap to speed up' },
  sound: { pt: 'Efeitos', en: 'Sound effects' }, music: { pt: 'Música', en: 'Music' }, voice: { pt: 'Vozes', en: 'Voices' }, language: { pt: 'Língua', en: 'Language' }, quality: { pt: 'Gráficos', en: 'Graphics' }, q_auto: { pt: 'Automático', en: 'Automatic' }, q_low: { pt: 'Baixo', en: 'Low' }, q_medium: { pt: 'Médio', en: 'Medium' }, q_high: { pt: 'Alto', en: 'High' },
  calm: { pt: 'Menos movimento', en: 'Less motion' }, calm_d: { pt: 'Sem abanões nem clarões', en: 'No shaking or flashes' }, buzz: { pt: 'Vibração', en: 'Vibration' }, hints: { pt: 'Mostrar dicas', en: 'Show hints' }, on: { pt: 'Sim', en: 'On' }, off: { pt: 'Não', en: 'Off' },
  erase: { pt: 'Apagar progresso', en: 'Erase progress' }, erase_sure: { pt: 'Apagar mesmo? Toca outra vez.', en: 'Really erase? Tap again.' }, erased: { pt: 'Apagado. Começamos do zero.', en: 'Erased. A fresh start.' },
  stars: { pt: '{n} {n|estrela|estrelas}', en: '{n} {n|star|stars}' }, locked: { pt: 'Ainda não chegámos aí', en: "We're not there yet" }, to_region: { pt: 'Seguinte: {x}', en: 'Next: {x}' },
  streak: { pt: '{n} dias seguidos', en: '{n} days in a row' }, streak1: { pt: 'Primeiro dia', en: 'First day' }, daily_done: { pt: 'Já comeste hoje. Amanhã há mais.', en: "You've eaten today. More tomorrow." }, share: { pt: 'Partilhar', en: 'Share' }, copied: { pt: 'Copiado. Cola onde quiseres.', en: 'Copied. Paste it anywhere.' }, daily_share: { pt: 'Tuga Mash, prato do dia {d}: {s}', en: 'Tuga Mash, dish of the day {d}: {s}' },
  orders_done: { pt: '{n} {n|pedido servido|pedidos servidos}', en: '{n} {n|order|orders} served' }, new_best: { pt: 'Novo recorde!', en: 'New best!' }, tavern_end: { pt: 'A tasca fechou', en: 'Closing time' }, order_up: { pt: 'Sai pedido! +{n}', en: 'Order up! +{n}' }, delivery: { pt: 'Chegou o fornecedor!', en: 'Delivery!' },
  new_sticker: { pt: 'Cromo novo!', en: 'New sticker!' }, album_n: { pt: '{n} de {m} cromos', en: '{n} of {m} stickers' }, sticker_none: { pt: 'Falta este', en: 'Missing' },
  region_done: { pt: '{x}: feito', en: '{x}: done' }, gift: { pt: 'Para o almoço:', en: 'For lunch:' }, lunch_wait: { pt: 'Ainda falta gente. {n} de 8 à mesa.', en: "We're still waiting for people. {n} of 8 at the table." }, lunch_done: { pt: 'Está toda a gente. Bom apetite!', en: 'Everybody is here. Bom apetite!' },
  the_end: { pt: 'Fim', en: 'The end' }, end_1: { pt: 'Eram para ser quarenta. Vieram sessenta e três.', en: 'We were expecting forty. Sixty-three came.' }, end_2: { pt: 'Sobrou comida para uma semana. A Avó acha que foi pouco.', en: 'There were leftovers for a week. Avó thinks it was not enough.' }, end_3: { pt: 'Para a semana há mais. Leva um casaco.', en: 'Same again next week. Bring a coat.' },
  prev_region: { pt: 'Região anterior', en: 'Previous region' }, next_region: { pt: 'Região seguinte', en: 'Next region' }, after_lisbon: { pt: 'Primeiro, Lisboa', en: 'Lisbon first' }, after_lisbon_d: { pt: 'Abre quando acabares os dez níveis de Lisboa.', en: 'Opens when you finish the ten Lisbon levels.' },
  tap_again: { pt: 'Toca outra vez para usar, ou junta-o ao vizinho.', en: 'Tap again to use it, or combine it with its neighbour.' }, cant_hit: { pt: 'Aí não faz nada. Escolhe outra casa.', en: 'That would do nothing. Pick another square.' },
  status: { pt: '{n} {n|jogada|jogadas}. Falta: {x}.', en: '{n} {n|move|moves} left. To do: {x}.' }, status_done: { pt: 'Nível feito.', en: 'Level complete.' },
  n_tramH: { pt: 'elétrico, limpa a linha', en: 'tram, clears the row' }, n_tramV: { pt: 'elétrico, limpa a coluna', en: 'tram, clears the column' }, n_drum: { pt: 'bombo', en: 'bass drum' }, n_gull: { pt: 'gaivota', en: 'seagull' }, n_rooster: { pt: 'galo', en: 'rooster' }, n_crate: { pt: 'caixote', en: 'crate' }, n_paper: { pt: 'papel', en: 'form' }, n_car: { pt: 'carro', en: 'car' }, n_roaster: { pt: 'assador', en: 'roaster' }, n_careto: { pt: 'careto', en: 'careto' }, n_cod: { pt: 'bacalhau', en: 'cod' }, n_strong: { pt: 'reforçado', en: 'reinforced' }, n_tile1: { pt: 'azulejo por arranjar', en: 'tile to mend' }, n_tile2: { pt: 'azulejo por arranjar, duas vezes', en: 'tile to mend, twice' }, n_netted: { pt: 'na rede', en: 'in a net' }, n_fogged: { pt: 'com nevoeiro', en: 'in fog' },
  select_piece: { pt: 'Casa {x}, {y}: {p}', en: 'Square {x}, {y}: {p}' }, turn_on_sound: { pt: 'Melhor com som', en: 'Better with sound' }, loading: { pt: 'A pôr a mesa…', en: 'Setting the table…' }, no_webgl: { pt: 'Este jogo precisa de WebGL 2. Experimenta outro navegador ou liga a aceleração gráfica.', en: 'This game needs WebGL 2. Try another browser, or turn on graphics acceleration.' }, lost_gl: { pt: 'Os gráficos foram-se abaixo. A recuperar…', en: 'The graphics went down. Recovering…' },
  p_nata: { pt: 'nata', en: 'custard tart' }, p_sardine: { pt: 'sardinha', en: 'sardine' }, p_heart: { pt: 'coração de Viana', en: 'Viana heart' }, p_basil: { pt: 'manjerico', en: 'basil pot' }, p_grapes: { pt: 'uvas', en: 'grapes' }, p_coffee: { pt: 'bica', en: 'coffee' },
  k_tile: { pt: 'Azulejos por restaurar', en: 'Tiles to restore' }, k_crate: { pt: 'Caixotes', en: 'Crates' }, k_paper: { pt: 'Papelada', en: 'Paperwork' }, k_car: { pt: 'Carros mal parados', en: 'Badly parked cars' }, k_careto: { pt: 'Caretos', en: 'Caretos' }, k_chestnut: { pt: 'Castanhas', en: 'Chestnuts' }, k_cod: { pt: 'Bacalhaus', en: 'Cod' }, k_net: { pt: 'Redes', en: 'Nets' }, k_fog: { pt: 'Nevoeiro', en: 'Fog' },
  teach_match: { pt: 'Troca duas peças vizinhas para juntar três iguais. Arrasta, ou toca numa e depois na outra.', en: 'Swap two neighbours to line up three of a kind. Drag, or tap one and then the other.' },
  teach_tram: { pt: 'Quatro em linha fazem um elétrico.', en: 'Four in a row make a tram.' },
  teach_gull: { pt: 'Um quadrado de quatro chama a gaivota.', en: 'A square of four calls the seagull.' },
  teach_drum: { pt: 'Cinco em L ou em T fazem um bombo.', en: 'Five in an L or a T make a bass drum.' },
  teach_crate: { pt: 'Junta três ao lado dos caixotes para os partir.', en: 'Match next to crates to break them.' },
  teach_rooster: { pt: 'Cinco em linha: o Galo!', en: 'Five in a row: the Rooster!' },
  use_tram: { pt: 'Agora toca nele. Limpa a linha toda.', en: 'Now tap it. It clears the whole line.' },
  use_gull: { pt: 'Agora toca nela. Rouba o que mais falta faz.', en: 'Now tap it. It steals whatever you need most.' },
  use_drum: { pt: 'Agora toca nele. Rebenta tudo à volta.', en: 'Now tap it. It blows up everything around it.' },
  use_rooster: { pt: 'Troca-o com uma vizinha e leva todas dessa cor. E experimenta juntar dois especiais!', en: 'Swap him with a neighbour and he takes every one of that colour. Then try putting two specials together!' },
  teach_spoon: { pt: 'A Avó emprestou-te a colher de pau. Toca nela e escolhe uma casa. Não gasta jogadas.', en: 'Avó has lent you the wooden spoon. Tap it, then pick a square. It costs no moves.' },
  teach_slipper: { pt: 'Chegou o chinelo voador! Limpa uma linha e uma coluna de uma vez.', en: 'The flying slipper has arrived! It clears a row and a column in one go.' },
  teach_shuffle: { pt: 'Sem ideias? O desenrascanço baralha tudo.', en: 'Out of ideas? A bit of improvising shuffles everything.' },
  teach_tile: { pt: 'Junta três em cima do cimento para trazer os azulejos de volta.', en: 'Match on top of the cement to bring the tiles back.' },
  teach_car: { pt: 'Buzina! Junta peças ao lado do carro até o dono aparecer. São oito vezes.', en: 'Honk! Match next to the car until the owner turns up. It takes eight.' },
  teach_cod: { pt: 'Limpa o que está por baixo do bacalhau até ele chegar ao fundo.', en: 'Clear what is under the cod until it reaches the bottom.' },
  teach_net: { pt: 'Uma peça na rede não se mexe, mas conta para juntar três. Assim solta-se.', en: "A piece in a net can't move, but it still counts in a match. That frees it." },
  teach_chestnut: { pt: 'Cada trio ao lado do assador faz saltar uma castanha.', en: 'Every match beside the roaster makes a chestnut jump out.' },
  teach_careto: { pt: 'Os caretos saltam a cada jogada. Junta peças ao lado três vezes e vão chatear outro.', en: 'Caretos hop after every move. Three matches beside one and it goes to bother somebody else.' },
  teach_paper: { pt: 'Se não rasgares um papel nesta jogada, aparece outro. Bem-vindo à repartição.', en: "If you don't tear up a form this move, another one appears. Welcome to the office." },
  teach_fog: { pt: 'Debaixo do nevoeiro nada se mexe. Junta três ao lado para o levantar.', en: 'Nothing moves under the fog. Match beside it to lift it.' },
} satisfies Record<string, Txt>;
export type Key = keyof typeof T;
export const TEXT: Record<Key, Txt> = T;
let lang: Lang = 'pt';
export const setLang = (l: Lang) => { lang = l; document.documentElement.lang = l === 'pt' ? 'pt-PT' : 'en'; };
export const getLang = () => lang;
export const tx = (x: Txt) => x[lang];
export const t = (k: Key, v: Record<string, string | number> = {}) => T[k][lang].replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, n: string, one?: string, many?: string) => (one === undefined ? String(v[n] ?? '') : Number(v[n]) === 1 ? one : many!)); // {n} is the number, {n|move|moves} the word that goes with it

/** Words for big moments, by how big. */
export const PRAISE: Txt[] = [
  { pt: 'Boa!', en: 'Nice!' }, { pt: 'Fixe!', en: 'Sweet!' }, { pt: 'Muita bom!', en: 'So good!' }, { pt: 'Espetáculo!', en: 'Spectacular!' }, { pt: 'Que categoria!', en: 'Pure class!' }, { pt: 'É do outro mundo!', en: 'Out of this world!' },
];
