import type { Txt } from './levels';

export type Who = 'avo' | 'amilcar' | 'fernanda' | 'jean' | 'celeste' | 'jaquim' | 'chico' | 'gary' | 'mimosa' | 'rei';
export type Feeling = 'idle' | 'happy' | 'wow' | 'worry' | 'sad' | 'angry' | 'sleepy';
export interface Line { who: Who; feel: Feeling; pt: string; en: string }
const L = (who: Who, feel: Feeling, pt: string, en: string): Line => ({ who, feel, pt, en });

export const NAMES: Record<Who, Txt> = {
  avo: { pt: 'Avó Lurdes', en: 'Avó Lurdes' }, amilcar: { pt: 'Sr. Amílcar, guarda-freio', en: 'Mr Amílcar, tram driver' },
  fernanda: { pt: 'Tia Fernanda', en: 'Aunt Fernanda' }, jean: { pt: 'Primo Jean-Carlos', en: 'Cousin Jean-Carlos' },
  celeste: { pt: 'Dona Celeste', en: 'Dona Celeste' }, jaquim: { pt: 'Ti Jaquim', en: 'Old Jaquim' },
  chico: { pt: 'Compadre Chico', en: 'Compadre Chico' }, gary: { pt: 'Gary', en: 'Gary' },
  mimosa: { pt: 'Mimosa', en: 'Mimosa' }, rei: { pt: 'D. Sebastião', en: 'King Sebastian' },
};

export interface Region { name: Txt; sub: Txt; host: Who; gift: Txt; intro: Line[]; outro: Line[] }
export const REGIONS: Region[] = [
  {
    name: { pt: 'Lisboa', en: 'Lisbon' }, sub: { pt: 'Colinas, elétricos e joelhos', en: 'Hills, trams and knees' }, host: 'amilcar', gift: { pt: 'Natas ainda quentes', en: 'Custard tarts, still warm' },
    intro: [
      L('avo', 'happy', 'Ai, filho, ainda bem que ligaste! Domingo há almoço cá em casa. Coisa simples.', "Oh, darling, I'm so glad you called! There's lunch at mine on Sunday. Nothing fancy."),
      L('avo', 'idle', 'Somos só nós. E os primos. E os do Norte. E os da França. Umas quarenta pessoas.', "Just us. And the cousins. And the northern lot. And the French lot. Forty people or so."),
      L('avo', 'worry', 'Só me faltam umas coisinhas. Ias num instante buscá-las? É só dar a volta ao país.', "I'm only missing a few little things. Could you pop out for them? It's just once around the country."),
      L('amilcar', 'idle', 'Boa tarde. Elétrico para o Norte: sobe, agarra-te e não faças perguntas ao guarda-freio.', "Afternoon. Tram heading north: get on, hold tight and don't distract the driver."),
      L('amilcar', 'happy', 'Trabalho nisto há quarenta anos. Já cheguei a horas duas vezes.', "Forty years I've been doing this. I've been on time twice."),
    ],
    outro: [
      L('amilcar', 'happy', 'Seis dúzias de natas. Eram sete, mas a subida é longa.', 'Six dozen custard tarts. It was seven, but the hill is long.'),
      L('avo', 'happy', 'Ai que lindas! Já comeste? Estás tão magrinho. Come uma. Come duas.', "Oh, look at them! Have you eaten? You're so thin. Have one. Have two."),
      L('avo', 'idle', 'Agora vai ao Porto dizer à Tia Fernanda que é domingo. E leva um casaco.', "Now go to Porto and tell Aunt Fernanda it's this Sunday. And take a coat."),
    ],
  },
  {
    name: { pt: 'Porto e Douro', en: 'Porto and Douro' }, sub: { pt: 'Granito, azulejo e carinho aos gritos', en: 'Granite, tiles and affection at full volume' }, host: 'fernanda', gift: { pt: 'Molho de francesinha', en: 'Secret francesinha sauce' },
    intro: [
      L('fernanda', 'wow', 'Ó meu rico filho! Olha-me este! Estás bom, carago?', "Oh, my precious boy or girl or whatever you are! Look at you! How are you, carago?"),
      L('fernanda', 'happy', 'Não estou a gritar! É mesmo assim que eu falo!', "I'm not shouting! This is just how I talk!"),
      L('fernanda', 'worry', 'Caíram-me os azulejos todos da fachada. Ajudas a tia, e a tia dá-te o molho.', "All the tiles fell off my house. You help your aunt, your aunt gives you the sauce."),
      L('avo', 'worry', 'Pergunta-lhe o que é que leva o molho. Ando há trinta anos a tentar saber.', "Ask her what's in the sauce. I've been trying to find out for thirty years."),
    ],
    outro: [
      L('fernanda', 'happy', 'Ficou um espetáculo! Toma o molho. A receita vai comigo para a cova.', "It looks gorgeous! Here's the sauce. The recipe goes to the grave with me."),
      L('avo', 'angry', 'Leva cerveja, tomate e vinho do Porto. E outra coisa. Há outra coisa!', "It's beer, tomato and port. And something else. There's something else!"),
      L('avo', 'idle', 'Segue para o Minho. O teu primo da França já chegou. Ouve-se daqui.', "On to Minho. Your cousin from France has arrived. I can hear him from here."),
    ],
  },
  {
    name: { pt: 'Minho', en: 'Minho' }, sub: { pt: 'Ouro, bombos e matrículas francesas', en: 'Gold, drums and French number plates' }, host: 'jean', gift: { pt: 'Quatro quilos de chouriço', en: 'Four kilos of chouriço' },
    intro: [
      L('jean', 'happy', 'Bonjour, primo! Je suis arrivado! Fiz Paris–Barcelos sem parar!', 'Bonjour, cousin! Je suis arrivado! Paris to Barcelos without stopping!'),
      L('jean', 'worry', 'Olha, estacionei em segunda fila. C\'est só cinco minutos.', "Listen, I double-parked. C'est only five minutes."),
      L('jean', 'idle', 'Isso foi há três semanas.', 'That was three weeks ago.'),
      L('avo', 'idle', 'Tira-me esses carros do caminho, que a procissão não passa.', "Get those cars out of the way, love, the procession can't get through."),
    ],
    outro: [
      L('jean', 'wow', 'O chouriço é da minha mãe. Na França custa vinte euros. Aqui custa ouvi-la.', "The chouriço is my mum's. In France it costs twenty euros. Here it costs a two-hour chat."),
      L('avo', 'happy', 'Que jeitoso, esse rapaz. E tu, quando é que casas?', "What a fine lad. And you, when are you getting married?"),
      L('avo', 'idle', 'Vá, não respondas. Vai à Nazaré buscar o bacalhau.', "Never mind, don't answer. Go to Nazaré and fetch the cod."),
    ],
  },
  {
    name: { pt: 'Nazaré', en: 'Nazaré' }, sub: { pt: 'Ondas de trinta metros, saias de sete', en: 'Thirty-metre waves, seven skirts' }, host: 'celeste', gift: { pt: 'Um bacalhau do tamanho de uma porta', en: 'A cod the size of a door' },
    intro: [
      L('celeste', 'idle', 'Quarto? Rooms? Zimmer? Ah, és o neto da Lurdes. Então não pagas. Quase.', "Quarto? Rooms? Zimmer? Oh, you're Lurdes's grandchild. Then it's free. Nearly."),
      L('celeste', 'worry', 'Tenho o bacalhau preso nas redes e o meu homem preso no café.', "The cod is stuck in the nets and my husband is stuck in the café."),
      L('celeste', 'happy', 'Leva o bacalhau até à areia. E se vires uma onda grande, baixa-te.', "Bring the cod down to the sand. And if you see a big wave, duck."),
      L('avo', 'idle', 'Do alto e bem seco! E regateia, que ela conta com isso.', "Thick and properly dried! And haggle, she's expecting it."),
    ],
    outro: [
      L('celeste', 'happy', 'Aqui está. Põe de molho hoje, que domingo é já amanhã. Mais ou menos.', "Here you are. Soak it tonight, Sunday's tomorrow. More or less."),
      L('avo', 'wow', 'Isto não cabe na banheira! Está ótimo.', "It doesn't fit in the bath! It's perfect."),
      L('avo', 'idle', 'Falta o queijo. Sobe à serra e leva o casaco que eu te disse.', "We still need cheese. Up the mountain you go, and take the coat I told you about."),
    ],
  },
  {
    name: { pt: 'Serra e Trás-os-Montes', en: 'The Mountains' }, sub: { pt: 'Frio, fumeiro e gente mascarada', en: 'Cold, smoked meat and masked men' }, host: 'jaquim', gift: { pt: 'Um queijo que anda sozinho', en: 'A cheese that walks on its own' },
    intro: [
      L('jaquim', 'idle', 'Bô dia. És o primeiro que passa cá este mês. O outro perdeu-se.', "Morning. You're the first one through this month. The other one got lost."),
      L('jaquim', 'worry', 'Andam uns caretos à solta. Saltam para tudo o que é lado. Não os encares.', "There are caretos on the loose. They jump all over the place. Don't make eye contact."),
      L('jaquim', 'happy', 'Tens frio? Castanha. Tens fome? Castanha. Estás triste? Vinho. E castanha.', "Cold? Chestnut. Hungry? Chestnut. Sad? Wine. And a chestnut."),
      L('avo', 'worry', 'Tens o casaco vestido? Mostra. Não estou a ver casaco nenhum.', "Are you wearing the coat? Show me. I don't see a coat."),
    ],
    outro: [
      L('jaquim', 'happy', 'Leva o queijo. Abre-o ao ar livre e longe de crianças.', "Take the cheese. Open it outdoors and away from children."),
      L('avo', 'happy', 'Já o sinto daqui! Que maravilha.', "I can smell it from here! Wonderful."),
      L('avo', 'idle', 'Agora, Alentejo. Precisas de uma licença para trazer o pão. Não perguntes.', "Now, Alentejo. You need a permit to bring the bread. Don't ask."),
    ],
  },
  {
    name: { pt: 'Alentejo', en: 'Alentejo' }, sub: { pt: 'Planície, pão e papelada', en: 'Plains, bread and paperwork' }, host: 'chico', gift: { pt: 'Pão, com licença', en: 'Bread, fully licensed' },
    intro: [
      L('chico', 'sleepy', '...', '...'),
      L('chico', 'sleepy', 'Diz.', 'Yes?'),
      L('chico', 'idle', 'O pão está pronto. O que falta é o papel que diz que o pão está pronto.', "The bread is ready. What's missing is the form that says the bread is ready."),
      L('chico', 'worry', 'E se deixas os papéis quietos, multiplicam-se. Já vi uma sala desaparecer.', "And if you leave the forms alone, they multiply. I've seen a whole room disappear."),
      L('avo', 'angry', 'Diz-lhes que és meu neto! Eu conheço a chefe da chefe!', "Tell them you're my grandchild! I know the boss's boss!"),
    ],
    outro: [
      L('chico', 'happy', 'Está carimbado. Demorou o que tinha de demorar. Foi rápido, foram só quatro dias.', "It's stamped. It took as long as it took. Quick, really: only four days."),
      L('avo', 'happy', 'Pão alentejano! Dura uma semana. Cá em casa dura dez minutos.', "Alentejo bread! It keeps for a week. In this house it keeps for ten minutes."),
      L('avo', 'idle', 'Vai ao Algarve pelas laranjas. Sai cedo. Sai ontem.', "Go to the Algarve for the oranges. Leave early. Leave yesterday."),
    ],
  },
  {
    name: { pt: 'Algarve', en: 'The Algarve' }, sub: { pt: 'Falésias, filas e factor cinquenta', en: 'Cliffs, queues and factor fifty' }, host: 'gary', gift: { pt: 'Laranjas (e o Gary)', en: 'Oranges (and Gary)' },
    intro: [
      L('gary', 'happy', 'Bom DIA! Eu falo português! Uma cerveja, obrigado, a conta!', 'Bom DIA! I speak Portuguese! Uma cerveja, obrigado, a conta!'),
      L('gary', 'idle', "That's all of it, that is. Dez anos cá.", "That's all of it, that is. Ten years I've lived here."),
      L('gary', 'worry', 'A estrada está parada desde julho. I have made friends with the car in front.', "The road's been at a standstill since July. I have made friends with the car in front."),
      L('avo', 'worry', 'Quem é esse senhor tão encarnado? Põe-lhe creme! Dá-lhe água!', "Who's that very red man? Put some cream on him! Give him water!"),
    ],
    outro: [
      L('gary', 'wow', 'Almoço? Domingo? With your nan? I shall bring the oranges. And a cardigan.', "Lunch? Sunday? With your nan? I shall bring the oranges. And a cardigan."),
      L('avo', 'happy', 'Vem também o encarnado! Onde comem quarenta, comem quarenta e um.', "The red one's coming too! Where forty eat, forty-one eat."),
      L('avo', 'idle', 'Só faltam as ilhas. Não te esqueças das ilhas. Toda a gente se esquece das ilhas.', "Only the islands left. Don't forget the islands. Everybody forgets the islands."),
    ],
  },
  {
    name: { pt: 'Açores e Madeira', en: 'Azores and Madeira' }, sub: { pt: 'No quadradinho do canto, como sempre', en: 'In the little box in the corner, as always' }, host: 'mimosa', gift: { pt: 'Chá, ananás e um rei', en: 'Tea, pineapple and a king' },
    intro: [
      L('mimosa', 'idle', 'Muuu.', 'Moo.'),
      L('avo', 'happy', 'É a Mimosa. Diz que há nevoeiro e que o chá está ao lume. No vulcão.', "That's Mimosa. She says it's foggy and the tea is on the stove. The volcano."),
      L('mimosa', 'worry', 'Muuu?', 'Moo?'),
      L('avo', 'idle', 'E pergunta se vens de casaco.', "She's also asking if you brought a coat."),
      L('rei', 'idle', '(uma voz no nevoeiro) Está aí alguém? É por aqui, Alcácer-Quibir?', '(a voice in the fog) Is anyone there? Is this the way to Alcácer Quibir?'),
    ],
    outro: [
      L('rei', 'wow', 'Finalmente, saí do nevoeiro! Quatrocentos e tal anos. Perdi alguma coisa?', "At last, I'm out of the fog! Four hundred and something years. Did I miss anything?"),
      L('avo', 'angry', 'Isto são horas de chegar? Vai lavar as mãos. Majestade.', "What time do you call this? Go and wash your hands. Your Majesty."),
      L('mimosa', 'happy', 'Muuu!', 'Moo!'),
      L('avo', 'happy', 'Está toda a gente. Para a mesa, para a mesa, que arrefece!', "Everybody's here. To the table, to the table, it's getting cold!"),
    ],
  },
];

/** What Avó says while you play. The `id` is also the name of the recorded line; the recording is always Portuguese. */
export type BarkKind = 'start' | 'good' | 'great' | 'combo' | 'low' | 'win' | 'lose' | 'idle' | 'goal' | 'poke' | 'party' | 'gull' | 'car' | 'paper' | 'cod' | 'late';
export interface Bark { id: string; kind: BarkKind; feel: Feeling; pt: string; en: string; say?: string }
const B = (id: string, kind: BarkKind, feel: Feeling, pt: string, en: string, say?: string): Bark => ({ id, kind, feel, pt, en, say });
export const BARKS: Bark[] = [
  B('start1', 'start', 'happy', 'Vá, filho, com calma!', 'Go on, darling, nice and easy!'),
  B('start2', 'start', 'idle', 'Já lavaste as mãos?', 'Have you washed your hands?'),
  B('start3', 'start', 'idle', 'Leva um casaco!', 'Take a coat!'),
  B('good1', 'good', 'happy', 'Boa!', 'Nice one!'),
  B('good2', 'good', 'happy', 'Que jeitinho!', 'What a clever touch!'),
  B('good3', 'good', 'happy', 'Assim é que é!', "That's the way!"),
  B('good4', 'good', 'happy', 'Muito bem!', 'Very good!'),
  B('great1', 'great', 'wow', 'Ai, Jesus!', 'Oh, good heavens!'),
  B('great2', 'great', 'wow', 'Espetáculo!', 'Spectacular!'),
  B('great3', 'great', 'wow', 'Valha-me Deus!', 'Heaven help me!'),
  B('great4', 'great', 'wow', 'Sai ao avô!', 'Takes after Grandpa!'),
  B('combo1', 'combo', 'wow', 'Cuidado com a loiça!', 'Mind the china!'),
  B('combo2', 'combo', 'wow', 'Ai, a minha rica sala!', 'Oh, my lovely front room!'),
  B('combo3', 'combo', 'wow', 'Isto parece o São João!', "It's like Saint John's night in here!"),
  B('low1', 'low', 'worry', 'Despacha-te, que a sopa arrefece!', 'Hurry up, the soup is getting cold!'),
  B('low2', 'low', 'worry', 'Ai, filho, pensa bem!', 'Oh, darling, think it through!'),
  B('low3', 'low', 'worry', 'Olha que eu vou buscar a colher de pau!', "Don't make me fetch the wooden spoon!"),
  B('win1', 'win', 'happy', 'É o meu neto!', "That's my grandchild!", 'É o meu neto!'),
  B('win2', 'win', 'happy', 'Agora come qualquer coisa!', 'Now eat something!'),
  B('win3', 'win', 'happy', 'Já contei à vizinha!', "I've already told the neighbour!"),
  B('lose1', 'lose', 'sad', 'Deixa lá, filho. Come uma sopinha.', 'Never mind, darling. Have some soup.'),
  B('lose2', 'lose', 'sad', 'Foi por pouco. Eu nem estava a ver.', "So close. I wasn't even looking."),
  B('lose3', 'lose', 'sad', 'Isso é fome.', "That's just hunger."),
  B('idle1', 'idle', 'sleepy', 'Adormeceste?', 'Did you fall asleep?'),
  B('idle2', 'idle', 'idle', 'Queres um cafezinho?', 'Would you like a little coffee?'),
  B('idle3', 'idle', 'idle', 'No meu tempo jogava-se à malha.', 'In my day we threw horseshoes.'),
  B('goal1', 'goal', 'happy', 'Já está um!', "That's one done!"),
  B('goal2', 'goal', 'happy', 'Menos uma coisa!', 'One less thing!'),
  B('poke1', 'poke', 'wow', 'Ai! Está quieto!', 'Oi! Stop that!'),
  B('poke2', 'poke', 'happy', 'Olha que eu tenho cócegas!', "Careful, I'm ticklish!"),
  B('poke3', 'poke', 'angry', 'Queres levar com o chinelo?', 'Do you want the slipper?'),
  B('party', 'party', 'wow', 'Tuga Mash!', 'Tuga Mash!', 'Tuga Máche!'),
  B('gull1', 'gull', 'angry', 'Xô, gaivota!', 'Shoo, seagull!'),
  B('car1', 'car', 'angry', 'Tire daí o carro!', 'Move that car!'),
  B('paper1', 'paper', 'angry', 'Mais papéis? Mas eu já entreguei isso!', 'More forms? But I already handed that in!'),
  B('cod1', 'cod', 'happy', 'Que rico bacalhau!', 'What a beautiful cod!'),
  B('late1', 'late', 'worry', 'Já viste as horas? Vai dormir!', 'Have you seen the time? Go to bed!'),
];
/** One line for each host, said when they first appear in a scene. */
export const HELLOS: Partial<Record<Who, string>> = {
  amilcar: 'Bilhetes, por favor!', fernanda: 'Ó meu rico filho!', jean: 'Bonjour, primo!', celeste: 'Olha o peixe fresquinho!', jaquim: 'Bom dia nos dê Deus.', chico: 'Com calma.', gary: 'Obrigado!', rei: 'Voltei!',
};
