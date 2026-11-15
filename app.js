const app = document.querySelector('#app');
const pageTitle = document.querySelector('#pageTitle');
const backButton = document.querySelector('#backButton');

const allItems = [...APP_DATA.vocabulary, ...APP_DATA.phrases];
const savedCardsKey = 'italiano-saved-flashcards-v1';
const savedCards = new Set();
let savedFlashcards = false;
let streak = 0;
const reviewKey = 'italiano-practice-mistakes-v1';
const articlePatterns = [
  ['il', 'quel', ['cane', 'libro', 'ponte', 'telefono', 'gatto', 'quaderno', 'tavolo', 'balcone', 'cassetto', 'contratto', 'delfino', 'polso', 'rubinetto']],
  ['lo', 'quello', ['zaino', 'specchio', 'squalo', 'zio', 'studente', 'gnomo', 'psicologo', 'sci', 'stadio', 'spazzolino', 'scoiattolo']],
  ['l’', 'quell’', ['amico', 'albero', 'amica', 'isola', 'ombrello', 'ape', 'orecchio', 'università', 'aquila', 'anatra', 'armadio', 'astuccio']],
  ['la', 'quella', ['casa', 'strada', 'scuola', 'matita', 'borsa', 'lavagna', 'stazione', 'coperta', 'parete', 'tartaruga', 'vasca', 'zebra', 'spugna']],
  ['i', 'quei', ['cani', 'libri', 'ponti', 'telefoni', 'gatti', 'tavoli', 'balconi', 'cassetti', 'contratti', 'delfini', 'rubinetti']],
  ['gli', 'quegli', ['amici', 'zaini', 'occhiali', 'studenti', 'alberi', 'ombrelli', 'armadi', 'astucci', 'stadi', 'scoiattoli', 'spazzolini']],
  ['le', 'quelle', ['case', 'strade', 'scuole', 'matite', 'borse', 'isole', 'coperte', 'pareti', 'tartarughe', 'vasche', 'zebre', 'spugne']]
];
const articleQuestions = articlePatterns.flatMap(([article, demonstrative, nouns]) =>
  nouns.flatMap(noun => {
    const plural = ['i', 'gli', 'le'].includes(article);
    const feminine = article === 'la' || article === 'le' ||
      ['amica', 'isola', 'ape', 'università', 'aquila', 'anatra'].includes(noun);
    const near = plural ? (feminine ? 'queste' : 'questi') : (feminine ? 'questa' : 'questo');
    return [
    makeArticleQuestion('The', noun, article, articlePatterns.map(([form]) => form)),
    makeArticleQuestion(['i', 'gli', 'le'].includes(article) ? 'Those' : 'That', noun, demonstrative,
      articlePatterns.map(([, form]) => form)),
    makeArticleQuestion(plural ? 'These' : 'This', noun, near,
      ['questo', 'questa', 'questi', 'queste'])
    ];
  })
);

articleQuestions.push(makeArticleQuestion('The', 'orecchie', 'le',
  articlePatterns.map(([form]) => form)));

function makeArticleQuestion(word, noun, form, choices) {
  const combine = option => option + (option.endsWith('’') ? '' : ' ') + noun;
  return {
    english: `${word} + ${noun}`,
    italian: combine(form),
    alternatives: word === 'This' && /^[aeiou]/i.test(noun) ? [combine('quest’')] : [],
    choices: choices.map(combine)
  };
}

const practiceModes = ['choose', 'match', 'type', 'reveal'];
const phraseItems = new Set(APP_DATA.phrases);
const sentences = uniqueOptions(APP_DATA.phrases.filter(item =>
  item.italian.trim().split(/\s+/).length >= 3 && !item.italian.endsWith('…')
));
let mistakes = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(reviewKey) || '[]');
  if (Array.isArray(saved)) mistakes = new Set(saved);
} catch {}
try {
  const saved = JSON.parse(localStorage.getItem(savedCardsKey) || '[]');
  if (Array.isArray(saved)) saved.forEach(key => savedCards.add(key));
} catch {}
let practiceItems = [];
let practiceMode = 'choose';
let currentItem;
let queue = [];
let matchItems = [];
let matchMisses = new Set();

function itemKey(item) {
  return item.id || JSON.stringify([item.italian, item.english]);
}

function updateStreak(correct) {
  streak = correct ? streak + 1 : 0;
  document.querySelector('#streak').textContent = `🔥 ${streak} in a row`;
}

function record(item, correct) {
  updateStreak(correct);
  if (correct) mistakes.delete(itemKey(item));
  else mistakes.add(itemKey(item));
  saveMistakes();
}

function saveMistakes() {
  try {
    localStorage.setItem(reviewKey, JSON.stringify([...mistakes]));
  } catch {}
}

function reviewItems() {
  return [...allItems, ...articleQuestions, ...verbQuestions('present'), ...verbQuestions('past')]
    .filter(item => mistakes.has(itemKey(item)));
}

function startPractice(mode, items) {
  practiceMode = mode;
  document.querySelector('#streak').classList.toggle('hidden', mode === 'reveal');
  app.replaceChildren();
  practiceItems = items;
  queue = [];
  currentItem = undefined;
  routes[mode]();
}

function nextItem() {
  if (!queue.length) {
    queue = shuffle(practiceItems);
    if (queue.length > 1 && queue[0] === currentItem) queue.push(queue.shift());
  }
  currentItem = queue.shift();
  return currentItem;
}
let selectedMatch = null;
let matchedIds = new Set();

const routes = {
  home: renderHome,
  choose: renderChooseItalian,
  articles: renderArticleChecker,
  match: renderMatchPairs,
  type: renderTypeItalian,
  reveal: renderRevealEnglish,
  vocab: renderVocabulary,
  phrases: renderPhrases,
  sentences: renderSentences,
  verbs: renderVerbs,
  grammar: renderGrammar,
  search: renderSearch
};

function setView(view) {
  backButton.classList.toggle('hidden', view === 'home');
  reviewRound = view === 'review';
  savedFlashcards = view === 'savedCards';
  document.querySelector('#streak').classList.toggle('hidden',
    !['choose', 'type', 'match', 'review', 'present', 'past', 'sentencePractice', 'articles'].includes(view));
  if (practiceModes.includes(view)) startPractice(view, view === 'match' ? APP_DATA.vocabulary : allItems);
  else if (savedFlashcards) {
    const items = allItems.filter(item => savedCards.has(itemKey(item)));
    if (items.length) startPractice('reveal', items);
    else {
      setTitle('Saved flashcards');
      app.innerHTML = '<section class="card"><p>Save a card from Flashcards to review it here.</p></section>';
    }
  }
  else if (view === 'articles') startPractice(view, articleQuestions);
  else if (view === 'sentencePractice') startPractice('choose', sentences);
  else if (view === 'present' || view === 'past') startPractice('type', verbQuestions(view));
  else if (view === 'review') {
    const items = reviewItems();
    if (items.length) startPractice('type', items);
    else renderReviewEmpty();
  } else routes[view]();
  window.scrollTo(0, 0);
}

backButton.addEventListener('click', () => setView('home'));

document.addEventListener('keydown', event => {
  if (event.key !== 'Enter' || event.repeat || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.defaultPrevented) return;
  const feedback = app.querySelector('#feedback');
  if (!feedback?.textContent || !feedback.matches('.good, .bad') &&
      app.querySelector('#check')?.disabled !== true) return;
  const next = app.querySelector('#next');
  if (!next) return;
  event.preventDefault();
  next.click();
});

function setTitle(title) {
  pageTitle.textContent = title;
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function uniqueOptions(items) {
  const italian = new Set();
  const english = new Set();
  return items.filter(item => {
    const it = normalise(item.italian), en = normalise(item.english);
    if (italian.has(it) || english.has(en)) return false;
    italian.add(it);
    english.add(en);
    return true;
  });
}

function accepted(item, answer) {
  return [item.italian, ...(item.alternatives || [])].some(form => normalise(form) === normalise(answer));
}

const knownSpellings = new Set([
  ...allItems.flatMap(item => [item.italian, ...(item.alternatives || [])]),
  ...APP_DATA.verbs.flatMap(verb => [verb.infinitive, ...Object.values(verb.forms), ...verb.participles])
].flatMap(form => normalise(form).split(/\s+/)));

function oneLetterTypo(typed, expected) {
  const differences = typed.split(' ').map((word, index) => [word, expected.split(' ')[index]])
    .filter(([word, target]) => word !== target);
  if (typed.split(' ').length !== expected.split(' ').length || differences.length !== 1) return false;
  const [[word, target]] = differences;
  if (target.length < 5 || knownSpellings.has(word) ||
      !/^[a-z]+$/.test(word) || !/^[a-z]+$/.test(target)) return false;

  const index = [...word].findIndex((letter, i) => letter !== target[i]);
  const start = index === -1 ? Math.min(word.length, target.length) : index;
  const typedTail = word.slice(start);
  const targetTail = target.slice(start);
  if (word.length === target.length) {
    return typedTail.slice(1) === targetTail.slice(1) ||
      typedTail[0] === targetTail[1] && typedTail[1] === targetTail[0] &&
      typedTail.slice(2) === targetTail.slice(2);
  }
  if (word.length === target.length + 1) return typedTail.slice(1) === targetTail;
  if (target.length === word.length + 1) return targetTail.slice(1) === typedTail;
  return false;
}

function advanceAfterCorrect(delay = 1400) {
  const next = app.querySelector('#next');
  window.setTimeout(() => {
    if (next && app.querySelector('#next') === next) next.click();
  }, delay);
}

const wordIcons = new Map(Object.entries({
  abito: '👔', anello: '💍', autobus: '🚌', banana: '🍌', barca: '⛵',
  bicicletta: '🚲', bicchiere: '🥛', biscotto: '🍪', bottiglia: '🍾',
  caffè: '☕', cane: '🐕', cappello: '🧢', carne: '🥩', casa: '🏠',
  cavallo: '🐎', cetriolo: '🥒', chiave: '🔑', cipolla: '🧅',
  coltello: '🔪', coniglio: '🐇', cucchiaio: '🥄', dentifricio: '🪥',
  elefante: '🐘', fiore: '🌷', forbici: '✂️', formaggio: '🧀',
  fungo: '🍄', gatto: '🐈', giraffa: '🦒', jeans: '👖', lampada: '💡',
  leone: '🦁', letto: '🛏️', libro: '📕', limone: '🍋', lupo: '🐺',
  macchina: '🚗', maglietta: '👕', maiale: '🐖', matita: '✏️',
  mela: '🍎', melone: '🍈', montagna: '⛰️', mucca: '🐄', neve: '❄️',
  occhio: '👁️', occhiali: '👓', ombrello: '☂️', orso: '🐻',
  palla: '⚽', pane: '🍞', pantaloncini: '🩳', passaporto: '🛂',
  pasta: '🍝', pecora: '🐑', penna: '🖊️', pera: '🍐', pesce: '🐟',
  pianta: '🪴', pizza: '🍕', pollo: '🍗',
  pomodoro: '🍅', quaderno: '📓', ratto: '🐀', regalo: '🎁', riso: '🍚',
  sapone: '🧼', scatola: '📦', scimmia: '🐒', sedia: '🪑', sole: '☀️',
  spazzolino: '🪥', specchio: '🪞', squalo: '🦈', taxi: '🚕',
  telefono: '☎️', tigre: '🐅', topo: '🐁', torta: '🍰', treno: '🚆',
  uccello: '🐦', uovo: '🥚', valigia: '🧳', vestito: '👗',
  vino: '🍷', volpe: '🦊', zaino: '🎒',

  pioggia: '🌧️', vento: '💨', nebbia: '🌫️', nuvola: '☁️',
  temporale: '⛈️', grandine: '🌨️', arcobaleno: '🌈',
  bianco: '⚪', nero: '⚫', rosso: '🔴', verde: '🟢', blu: '🔵',
  giallo: '🟡', arancione: '🟠', viola: '🟣',
  marrone: '🟤', colore: '🎨',

  acqua: '💧', albero: '🌳', armadio: '🚪', borsa: '👜',
  bracciale: '📿', burro: '🧈', calzino: '🧦', camera: '🛏️',
  candela: '🕯️', cappotto: '🧥', cassetta: '📦', castello: '🏰',
  chiesa: '⛪', cioccolato: '🍫', collana: '📿', computer: '💻',
  cornice: '🖼️', crema: '🧴', croce: '✝️', doccia: '🚿',
  email: '✉️', farina: '🌾', finestra: '🪟', forchetta: '🍴',
  forno: '♨️', foto: '📷', frigorifero: '🧊', giacca: '🧥',
  giornale: '📰', guanto: '🧤', insalata: '🥗', isola: '🏝️',
  latte: '🥛', lavagna: '📝', lavandino: '🚰', limonata: '🍋',
  luce: '💡', mappa: '🗺️', melanzana: '🍆', moto: '🏍️',
  musica: '🎵', orologio: '⌚', pacco: '📦', palestra: '🏋️',
  pepe: '🧂', pettine: '🪮', piatto: '🍽️', piscina: '🏊',
  ponte: '🌉', porta: '🚪', profumo: '🧴', sciarpa: '🧣',
  scopa: '🧹', shampoo: '🧴', skateboard: '🛹', spiaggia: '🏖️',
  tablet: '📱', tazza: '☕', tè: '🍵', teatro: '🎭',
  tenda: '⛺', tennis: '🎾', videogioco: '🎮',
  aeroporto: '✈️', albergo: '🏨', amico: '🤝', animale: '🐾',
  ape: '🐝', arancia: '🍊', bagaglio: '🧳',
  bagno: '🛁', balcone: '🪟', bambina: '👧', bambino: '🧒',
  banca: '🏦', 'carne di maiale': '🥓', biblioteca: '📚', biglietto: '🎟️',
  bosco: '🌳', bucato: '🧺', busta: '✉️', calamaro: '🦑',
  camicia: '👔', canzone: '🎶', carta: '📄', cece: '🫘',
  cena: '🍽️', chitarra: '🎸', città: '🏙️', colazione: '🍳',
  concerto: '🎤', corridoio: '🚪', 'costume da bagno': '🩱',
  cricket: '🏏', cucina: '🍳', cuscino: '🛏️', destra: '➡️',
  dizionario: '📖', divano: '🛋️', documento: '📄', dolce: '🍮',
  dormitorio: '🛏️', edificio: '🏢', erba: '🌱', euro: '💶',
  fabbrica: '🏭', fagiolo: '🫘', famiglia: '👪', farmacia: '💊',
  fermata: '🚏', festa: '🎉', film: '🎬', fontana: '⛲',
  fragola: '🍓', frutta: '🍇', funivia: '🚡', gamba: '🦵',
  ginnastica: '🤸', giardino: '🌻', gonna: '👗', hockey: '🏒',
  hotel: '🏨', ingrediente: '🥣', lago: '🏞️', lavastoviglie: '🍽️',
  lavatrice: '🧺', lezione: '📓', libreria: '📚', maglione: '🧶',
  mano: '✋', mercato: '🛒', metropolitana: '🚇', moschea: '🕌',
  museo: '🏛️', naso: '👃', natale: '🎄', negozio: '🏪',
  'occhiali da sole': '🕶️', ospedale: '🏥', pallacanestro: '🏀',
  pallavolo: '🏐', panda: '🐼', panino: '🥪', parcheggio: '🅿️',
  parco: '🌳', pasqua: '🐣', patata: '🥔', pezza: '🧵',
  piazza: '⛲', piede: '🦶', pigiama: '🌙', 'ping-pong': '🏓',
  plastica: '♻️', portafoglio: '👛', pranzo: '🍴', ricevuta: '🧾',
  ristorante: '🍽️', rugby: '🏉', sale: '🧂', scarpa: '👟',
  scuola: '🏫', scontrino: '🧾', scrivania: '🖥️', sinistra: '⬅️',
  soldi: '💶', spesa: '🛒', stazione: '🚉', stivale: '🥾',
  strada: '🛣️', supermercato: '🛒', tappeto: '🧶', tavolo: '🪑',
  ufficio: '🏢', università: '🎓', verdura: '🥬', vetrina: '🛍️',
  voce: '🗣️', yoga: '🧘', zucca: '🎃',
  italia: '🇮🇹', spagna: '🇪🇸', svizzera: '🇨🇭', francia: '🇫🇷',
  germania: '🇩🇪', inghilterra: '🏴\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}',
  'regno unito': '🇬🇧', 'stati uniti': '🇺🇸',
  sandwich: '🥪', tramezzino: '🥪', fagioli: '🫘',
  allegro: '😊', annoiato: '😑', arrabbiato: '😠', buffo: '😄',
  contento: '😊', curioso: '🤔', deluso: '😞', felice: '😃',
  imbarazzato: '😳', nervoso: '😬', preoccupato: '😟', rilassato: '😌',
  sorpreso: '😮', spaventato: '😨', stanco: '😫', stressato: '😣',
  sveglio: '👀', timido: '😳', tranquillo: '😌', triste: '😢',
  architetto: '📐', attore: '🎭', cameriere: '🍽️', cantante: '🎤',
  capo: '👔', cliente: '🛍️', coinquilino: '🏠', collega: '🤝',
  commesso: '🏪', cugino: '👪', cuoco: '🧑‍🍳', donna: '👩',
  dottore: '🩺', dottoressa: '🩺', fantasma: '👻', figlio: '👦',
  fratello: '👦', fratelli: '👬', genitori: '👪', giocatore: '🏃',
  guida: '🗺️', invitato: '💌', madre: '👩', mamma: '👩',
  marito: '💍', medico: '🩺', moglie: '💍', nipote: '🧒',
  nipoti: '🧒', nonno: '👴', padre: '👨', parente: '👪',
  paziente: '🤒', persona: '🧍', professore: '🧑‍🏫', professoressa: '👩‍🏫',
  ragazzo: '👦', ragazzi: '👥', sorella: '👧', sposo: '🤵',
  straniero: '🌍', turista: '📸', uomo: '👨', vicino: '🏘️', zio: '👨',
  'animale domestico': '🐾', ambasciata: '🏛️', appartamento: '🏢',
  campeggio: '🏕️', cattedrale: '⛪', centro: '🏙️', classe: '🏫',
  discoteca: '🪩', indirizzo: '📍', motorino: '🛵', paese: '🏘️',
  pizzeria: '🍕', posto: '💺', pub: '🍺', quartiere: '🏘️',
  statua: '🗿', villa: '🏡', america: '🌎', americano: '🇺🇸',
  francese: '🇫🇷', inglese: '🇬🇧', italiano: '🇮🇹', spagnolo: '🇪🇸',
  svizzero: '🇨🇭', tedesco: '🇩🇪', siciliano: '🇮🇹',
  berlino: '🇩🇪', ginevra: '🇨🇭', londra: '🇬🇧', milano: '🇮🇹',
  napoli: '🇮🇹', roma: '🇮🇹', zurigo: '🇨🇭',
  affitto: '🏠', lavanderia: '🧺', mobile: '🪑', soggiorno: '🛋️',
  stanza: '🚪', cintura: '🪢', gioiello: '💎', pantaloni: '👖',
  taglia: '📏', bocca: '👄', capello: '💇', febbre: '🌡️',
  insolazione: '🥵', malato: '🤒', testa: '👤', trucco: '💄',
  aceto: '🍶', aperitivo: '🍹', bevanda: '🥤', bibita: '🥤',
  chilo: '⚖️', cibo: '🍽️', conto: '🧾', indiano: '🇮🇳',
  menù: '📋', olio: '🫒', panettone: '🍞', ricetta: '📝',
  risotto: '🍚', spuntino: '🥨', 'sugo di pomodoro': '🍅',
  arte: '🎨', chimica: '🧪', colloquio: '💬', compito: '📝',
  curriculum: '📄', disegno: '✏️', domanda: '❓', esame: '📝',
  esercizio: '✍️', fisica: '⚛️', letteratura: '📚', matematica: '➗',
  parola: '🔤', presentazione: '📊', progetto: '📋', riunione: '👥',
  storia: '📜', capodanno: '🎆', compleanno: '🎂', escursione: '🥾',
  evento: '🎟️', 'fuochi d’artificio': '🎆', giardinaggio: '🧑‍🌾',
  matrimonio: '💒', 'montagne russe': '🎢', mostra: '🖼️', nozze: '💒',
  partita: '🏟️', ricevimento: '🥂', spettacolo: '🎭', squadra: '👥',
  aiuto: '🆘', benzina: '⛽', cassa: '🧾', 'computer portatile': '💻',
  dollaro: '💵', fame: '😋', fretta: '🏃', grido: '📣', idea: '💡',
  panico: '😱', paura: '😨', petizione: '✍️', prenotazione: '📅',
  prezzo: '🏷️', prodotto: '📦', resto: '🪙', riposo: '😴',
  rumore: '🔊', segreto: '🤫', sete: '💧', sito: '🌐', sonno: '😴',
  anno: '📅', appuntamento: '📅', autunno: '🍂', 'di notte': '🌙',
  domani: '📆', dopodomani: '📆', estate: '☀️', 'fine settimana': '📅',
  giorno: '☀️', ieri: '📆', 'in ritardo': '⏰', inverno: '❄️',
  mattina: '🌅', mese: '🗓️', mezzanotte: '🕛', mezzogiorno: '🕛',
  minuto: '⏱️', notte: '🌙', oggi: '📅', ora: '🕐', pomeriggio: '☀️',
  presto: '⏰', primavera: '🌸', settimana: '🗓️', stasera: '🌆', tardi: '⌛',
  affollato: '👥', antipatico: '😒', aperto: '🔓', bello: '🤩',
  bravo: '👏', brutto: '😬', buffi: '😄', caldo: '🥵', carino: '😊',
  cattivo: '😈', chiuso: '🔒', comodo: '😌', difficile: '🧩',
  disordinato: '🌀', divertente: '😄', economico: '💰', elegante: '✨',
  emozionante: '🤩', facile: '👌', fantastico: '🤩', forte: '💪',
  freddo: '🥶', gentile: '😊', importante: '❗', interessante: '🤔',
  lento: '🐌', matto: '🤪', noioso: '🥱', orribile: '😖',
  pazzo: '🤪', perfetto: '👌', pericoloso: '⚠️', pigro: '🦥',
  pulito: '✨', ricco: '💰', romantico: '😍', rumoroso: '🔊',
  sicuro: '🛡️', simpatico: '😊', spaventoso: '😱', strano: '🤨',
  stressante: '😣', stupendo: '🤩', urgente: '🚨', veloce: '⚡',
  sopra: '⬆️', sotto: '⬇️', artista: '🎨', aviatore: '✈️', canale: '🌊',
  caricatura: '✏️', cascata: '💦', corrosivo: '⚠️', creativo: '🎨',
  dubbioso: '🤔', furioso: '😡', gratitudine: '🙏', natura: '🌿',
  paparazzo: '📸', parata: '🎉', pastore: '🐑', pianista: '🎹',
  presidente: '🏛️', rapido: '⚡', salario: '💵', solitudine: '😔',
  terribile: '😨', visibile: '👀', volontario: '🤝',
  camicie: '👔', gonne: '👗', guanti: '🧤', scarpe: '👟', stivali: '🥾',
  taglie: '📏', vestiti: '👗', 'carta di credito': '💳', chiavi: '🔑',
  mobili: '🪑', ceci: '🫘', 'in offerta': '🏷️',
  adolescente: '🧑', adulto: '🧑', bisnonno: '👴', bisnonna: '👵',
  gemello: '👥', farfalla: '🦋', formica: '🐜', ragno: '🕷️',
  lumaca: '🐌', tartaruga: '🐢', serpente: '🐍', rana: '🐸',
  coccodrillo: '🐊', delfino: '🐬', balena: '🐋', polpo: '🐙',
  gabbiano: '🐦', pinguino: '🐧', gallina: '🐔', anatra: '🦆',
  capra: '🐐', asino: '🫏', zebra: '🦓', rinoceronte: '🦏',
  riccio: '🦔', pipistrello: '🦇', scoiattolo: '🐿️',
  portogallo: '🇵🇹', grecia: '🇬🇷', irlanda: '🇮🇪', scozia: '🏴\u{E0067}\u{E0062}\u{E0073}\u{E0063}\u{E0074}\u{E007F}',
  galles: '🏴\u{E0067}\u{E0062}\u{E0077}\u{E006C}\u{E0073}\u{E007F}', austria: '🇦🇹',
  belgio: '🇧🇪', 'paesi bassi': '🇳🇱', danimarca: '🇩🇰', svezia: '🇸🇪',
  norvegia: '🇳🇴', finlandia: '🇫🇮', polonia: '🇵🇱', ungheria: '🇭🇺',
  croazia: '🇭🇷', romania: '🇷🇴', turchia: '🇹🇷', giappone: '🇯🇵',
  cina: '🇨🇳', india: '🇮🇳', canada: '🇨🇦', messico: '🇲🇽',
  brasile: '🇧🇷', argentina: '🇦🇷', australia: '🇦🇺', 'nuova zelanda': '🇳🇿',
  egitto: '🇪🇬', marocco: '🇲🇦',
  coperta: '🛏️', lenzuolo: '🛏️', materasso: '🛏️', presa: '🔌',
  interruttore: '💡', rubinetto: '🚰', vasca: '🛁', secchio: '🪣',
  spugna: '🧽', straccio: '🧼', 'ferro da stiro': '👔', zerbino: '🚪',
  felpa: '👕', cravatta: '👔', berretto: '🧢', impermeabile: '🧥',
  ombrellino: '⛱️', bikini: '👙', ciabatte: '🩴', sandali: '🩴',
  'scarpe da ginnastica': '👟', orecchini: '💎', tuta: '👟', giubbotto: '🧥',
  braccio: '💪', polso: '⌚', dito: '☝️', unghia: '💅',
  orecchio: '👂', dente: '🦷', lingua: '👅', labbro: '👄',
  cuore: '❤️', sangue: '🩸', osso: '🦴', tosse: '😷',
  raffreddore: '🤧', cerotto: '🩹', fasciatura: '🩹', medicina: '💊',
  alunno: '🧑‍🎓', studente: '🧑‍🎓', insegnante: '🧑‍🏫', preside: '🏫',
  aula: '🏫', astuccio: '✏️', righello: '📏', cartella: '📁',
  'libro di testo': '📘', pagella: '📄', tesi: '📄', laurea: '🎓',
  laboratorio: '🧪', contratto: '📝', stipendio: '💶', scadenza: '📅',
  calcio: '⚽', basket: '🏀', nuoto: '🏊', atletica: '🏃', ciclismo: '🚴',
  scherma: '🤺', pugilato: '🥊', sci: '🎿', pattinaggio: '⛸️',
  stadio: '🏟️', 'campo da tennis': '🎾', medaglia: '🏅', trofeo: '🏆',
  carrello: '🛒', cestino: '🧺', sconto: '🏷️', rimborso: '💶',
  saldo: '🏷️', etichetta: '🏷️', contanti: '💶', binario: '🚉',
  incrocio: '🚸', semaforo: '🚦', rotatoria: '🔄', pedaggio: '🛣️',
  albicocca: '🍑', pesca: '🍑', ciliegia: '🍒', ananas: '🍍',
  avocado: '🥑', zucchina: '🥒', broccoli: '🥦', piselli: '🫛',
  'ceci tostati': '🫘', mandorla: '🌰',
  sereno: '😌', sollevato: '😮‍💨', orgoglioso: '😌', geloso: '😒',
  alba: '🌅', tramonto: '🌇', decennio: '📅', secolo: '📅', millennio: '📅',
  giornata: '☀️', creatività: '🎨', attenzione: '⚠️'
}));

const colourSwatches = new Map(Object.entries({
  azzurro: '#67b8ea', rosa: '#ee85af', grigio: '#87919b',
  beige: '#dcc89e', argento: '#b8c3ce', oro: '#d8aa36'
}));

const calendarWords = new Set('gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre lunedì martedì mercoledì giovedì venerdì sabato domenica'.split(' '));

function wordIcon(item) {
  const word = item.italian.toLowerCase();
  const headword = word.split(' / ')[0].replace(/^(?:il |lo |la |i |gli |le |l[’'])/, '');
  const swatch = colourSwatches.get(headword);
  if (swatch) return ` <span class="word-icon colour-swatch" style="background-color: ${swatch}" aria-hidden="true"></span>`;
  const icon = wordIcons.get(word) || wordIcons.get(headword) ||
    (item.category === 'Descriptions' && headword.endsWith('a')
      ? wordIcons.get(headword.slice(0, -1) + 'o')
      : undefined) || (calendarWords.has(headword) ? '📅' : '');
  return icon ? ` <span class="word-icon" aria-hidden="true">${icon}</span>` : '';
}

function renderReviewEmpty() {
  setTitle('Review mistakes');
  app.innerHTML = '<section class="card"><p>You’re all caught up. Missed answers will appear here.</p></section>';
}

const themeToggle = document.querySelector('#themeToggle');
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const light = theme === 'light';
  themeToggle.innerHTML = `<span aria-hidden="true">${light ? '☾' : '☀'}</span>`;
  themeToggle.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
  document.querySelector('meta[name="theme-color"]').content = light ? '#f3f6f0' : '#0b1712';
}
let theme = 'dark';
try {
  if (localStorage.getItem('italiano-theme') === 'light') theme = 'light';
} catch {}
applyTheme(theme);
themeToggle.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  applyTheme(theme);
  try { localStorage.setItem('italiano-theme', theme); } catch {}
});

const pronouns = {io: 'io', tu: 'tu', luiLei: 'lui / lei', noi: 'noi', voi: 'voi', loro: 'loro'};
const auxiliaries = {
  A: {io: 'ho', tu: 'hai', luiLei: 'ha', noi: 'abbiamo', voi: 'avete', loro: 'hanno'},
  E: {io: 'sono', tu: 'sei', luiLei: 'è', noi: 'siamo', voi: 'siete', loro: 'sono'}
};
const reflexive = {io: 'mi', tu: 'ti', luiLei: 'si', noi: 'ci', voi: 'vi', loro: 'si'};

function pastForms(verb, person) {
  if (!['A', 'E'].includes(verb.auxiliary)) return [];
  const prefix = (verb.infinitive.endsWith('si') ? reflexive[person] + ' ' : '') + auxiliaries[verb.auxiliary][person];
  return verb.participles.flatMap(form => {
    if (verb.auxiliary === 'A') return [prefix + ' ' + form];
    const endings = ['noi', 'voi', 'loro'].includes(person) ? ['i', 'e'] : ['o', 'a'];
    return endings.map(end => prefix + ' ' + form.slice(0, -1) + end);
  });
}

function verbQuestions(tense) {
  return APP_DATA.verbs.flatMap(verb => Object.entries(verb.forms).flatMap(([person, present]) => {
    const forms = tense === 'past' ? pastForms(verb, person) : [present];
    const irregular = tense === 'past' ? verb.irregularParticiple : verb.irregularPresent;
    if (!forms.length) return [];
    return [{
      id: `verb:${verb.infinitive}:${tense}:${person}`,
      english: `${pronouns[person][0].toUpperCase() + pronouns[person].slice(1)} • ${verb.infinitive}`,
      detail: `${verb.english} · ${irregular ? 'Irregular' : 'Regular'}`,
      category: tense === 'past' ? 'Passato prossimo' : 'Present tense',
      italian: forms[0], alternatives: forms.slice(1), verb: true
    }];
  }));
}

function nextQuestion(render) {
  if (practiceMode === 'type' && reviewRound) {
    practiceItems = practiceItems.filter(item => mistakes.has(itemKey(item)));
    queue = queue.filter(item => mistakes.has(itemKey(item)));
    if (!practiceItems.length) {
      renderReviewEmpty();
      return;
    }
  }
  render();
}
let reviewRound = false;

function normalise(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[.,!?]/g, '')
    .replace(/[’']/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function escapeHtml(text) {
  return String(text).replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;'
  }[char]));
}

function renderHome() {
  setTitle('Practice');
  const count = reviewItems().length;
  app.innerHTML = `
    <section class="featured" aria-label="Start learning">
      <button type="button" class="feature feature-quick" data-view="choose">
        <span class="feature-icon" aria-hidden="true">⚡</span>
        <strong>Quick practice</strong>
        <span>Words and phrases</span>
        <span class="feature-arrow" aria-hidden="true">→</span>
      </button>
      <button type="button" class="feature feature-sentences" data-view="sentences">
        <span class="feature-icon" aria-hidden="true">💬</span>
        <strong>Read sentences</strong>
        <span>Italian in context</span>
        <span class="feature-arrow" aria-hidden="true">→</span>
      </button>
    </section>
    <section class="home-section">
      <h2>Practise</h2>
      <div class="drill-grid">
        ${homeButton('type', '⌨', 'Type Italian')}
        ${homeButton('match', '🧩', 'Match pairs')}
        ${homeButton('articles', '🔤', 'Article Checker', 'The, this, these, that and those')}
        ${homeButton('reveal', '🗂', 'Flashcards')}
        ${homeButton('savedCards', '🔖', 'Saved flashcards', `${savedCards.size} saved`)}
        ${homeButton('present', '✏️', 'Present tense')}
        ${homeButton('past', '⏳', 'Passato prossimo')}
        ${homeButton('review', '↻', 'Review mistakes', `${count} to review`)}
      </div>
    </section>
    <section class="home-section library">
      <h2>Reference</h2>
      <div class="reference-list">
        ${homeButton('search', '🔍', 'Search') }
        ${homeButton('vocab', '📖', 'Vocabulary')}
        ${homeButton('phrases', '💭', 'Phrases')}
        ${homeButton('verbs', '📝', 'Verb tables')}
        ${homeButton('grammar', '📚', 'Grammar notes')}
      </div>
    </section>`;
  wireNavigation();
}

function homeButton(view, icon, title, detail = '') {
  return `<button class="nav-tile" type="button" data-view="${view}">
    <span class="tile-icon" aria-hidden="true">${icon}</span>
    <span><strong>${title}</strong>${detail ? `<small>${detail}</small>` : ''}</span>
  </button>`;
}

function wireNavigation() {
  app.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });
}

function renderSentences() {
  setTitle('Sentences');
  app.innerHTML = `
    <div class="sentence-toolbar">
      <label><input id="showTranslations" type="checkbox" checked> Show English</label>
      <button type="button" class="primary-button" data-view="sentencePractice">Practise sentences</button>
    </div>
    <div class="sentence-list">
      ${sentences.map(item => `<article class="sentence-card">
        <p class="sentence-category">${escapeHtml(item.category)}</p>
        <p class="sentence-text" lang="it">${escapeHtml(item.label || item.italian)}</p>
        <p class="sentence-translation">${escapeHtml(item.english)}</p>
      </article>`).join('')}
    </div>`;
  document.querySelector('#showTranslations').addEventListener('change', event => {
    document.querySelector('.sentence-list').classList.toggle('hide-translations', !event.target.checked);
  });
  wireNavigation();
}

function renderChooseItalian() {
  setTitle('Choose Italian');
  const answer = nextItem();
  const candidates = shuffle(practiceItems.filter(item => phraseItems.has(item) === phraseItems.has(answer)));
  candidates.sort((a, b) => Number(b.category === answer.category) - Number(a.category === answer.category));
  const distractors = uniqueOptions([answer, ...candidates])
    .filter(item => item !== answer && !accepted(answer, item.italian)
      && !item.english.split(/[,/;]/).some(part => answer.english.split(/[,/;]/).some(gloss => normalise(gloss) === normalise(part))));
  renderChoices(answer, shuffle([answer, ...distractors.slice(0, 3)]).map(item => item.italian),
    'Choose the Italian for:', renderChooseItalian);
}

function renderArticleChecker() {
  setTitle('Article Checker');
  const answer = nextItem();
  renderChoices(answer, shuffle(answer.choices), 'Choose the form that goes with the noun.', renderArticleChecker);
}

function renderChoices(answer, options, instruction, nextQuestion) {

  app.innerHTML = `
    <section class="card">
      <p class="muted">${instruction}</p>
      <div class="prompt">${escapeHtml(answer.english)}${wordIcon(answer)}</div>
      <div class="options">
        ${options.map(option => `<button class="option-button" data-answer="${option === answer.italian}" type="button">${escapeHtml(option)}</button>`).join('')}
      </div>
      <p id="feedback" aria-live="polite" class="feedback"></p>
      <button id="next" class="primary-button" type="button">Next</button>
    </section>
  `;

  document.querySelectorAll('.option-button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.option-button').forEach(b => b.disabled = true);
      const correct = btn.dataset.answer === 'true';
      record(answer, correct);
      btn.classList.add(correct ? 'correct' : 'wrong');
      document.querySelector('[data-answer="true"]').classList.add('correct');
      document.querySelector('#feedback').textContent = correct ? 'Correct.' : `Answer: ${answer.italian}`;
      document.querySelector('#feedback').className = `feedback ${correct ? 'good' : 'bad'}`;
      if (correct) advanceAfterCorrect();
    });
  });
  document.querySelector('#next').addEventListener('click', nextQuestion);
}

function renderMatchPairs() {
  setTitle('Match Pairs');
  selectedMatch = null;
  matchedIds = new Set();
  const items = uniqueOptions(shuffle(practiceItems)).slice(0, 6);
  matchItems = items;
  matchMisses = new Set();
  const left = shuffle(items.map((item, index) => ({...item, id: index})));
  const right = shuffle(left);

  app.innerHTML = `
    <section class="card">
      <p class="muted">Tap an English word, then its Italian match.</p>
      <div class="match-grid">
        <div class="grid">
          ${left.map(item => `<button class="match-item" data-side="left" data-id="${item.id}" type="button">${escapeHtml(item.english)}</button>`).join('')}
        </div>
        <div class="grid">
          ${right.map(item => `<button class="match-item" data-side="right" data-id="${item.id}" type="button">${escapeHtml(item.italian)}</button>`).join('')}
        </div>
      </div>
      <p id="feedback" aria-live="polite" class="feedback"></p>
      <button id="resetMatch" class="primary-button" type="button" style="margin-top:14px;">New set</button>
    </section>
  `;

  document.querySelectorAll('.match-item').forEach(btn => {
    btn.addEventListener('click', () => handleMatchClick(btn));
  });
  document.querySelector('#resetMatch').addEventListener('click', renderMatchPairs);
}

function handleMatchClick(btn) {
  if (btn.classList.contains('done')) return;
  const feedback = document.querySelector('#feedback');

  if (!selectedMatch) {
    if (btn.dataset.side !== 'left') {
      feedback.textContent = 'Start with the English side.';
      return;
    }
    selectedMatch = btn;
    btn.classList.add('selected');
    feedback.textContent = '';
    return;
  }

  if (btn.dataset.side === selectedMatch.dataset.side) {
    selectedMatch.classList.remove('selected');
    selectedMatch = btn;
    btn.classList.add('selected');
    return;
  }

  if (btn.dataset.id === selectedMatch.dataset.id) {
    btn.classList.add('done');
    selectedMatch.classList.add('done');
    selectedMatch.classList.remove('selected');
    matchedIds.add(btn.dataset.id);
    if (!matchMisses.has(btn.dataset.id)) record(matchItems[Number(btn.dataset.id)], true);
    else updateStreak(true);
    feedback.textContent = matchedIds.size === matchItems.length ? 'All matched.' : '';
    feedback.className = 'feedback good';
  } else {
    matchMisses.add(selectedMatch.dataset.id);
    record(matchItems[Number(selectedMatch.dataset.id)], false);
    feedback.textContent = 'Try another match.';
    feedback.className = 'feedback bad';
    selectedMatch.classList.remove('selected');
  }
  selectedMatch = null;
}

function renderTypeItalian() {
  setTitle(reviewRound ? 'Review mistakes' : 'Type Italian');
  const item = nextItem();
  const existingInput = app.querySelector('#typedAnswer');
  if (!existingInput) app.innerHTML = `
    <section class="card">
      <p id="typedInstruction" class="muted"></p>
      <div id="typedPrompt" class="prompt"></div>
      <p id="typedDetail" class="small muted"></p>
      <input id="typedAnswer" aria-label="Italian answer" class="answer-box" type="text" autocomplete="off" autocapitalize="none" placeholder="Type Italian here" />
      <p id="feedback" aria-live="polite" class="feedback"></p>
      <div class="grid">
        <button id="check" class="primary-button" type="button">Check</button>
        <button id="show" class="ghost-button" type="button">Show answer</button>
        <button id="next" class="ghost-button" type="button">Next</button>
        ${reviewRound ? '<button id="resetMistakes" class="ghost-button reset-mistakes" type="button">Reset mistakes</button>' : ''}
      </div>
    </section>
  `;

  const input = document.querySelector('#typedAnswer');
  app.querySelector('#typedInstruction').textContent = item.verb ? item.category : 'Type the Italian for:';
  app.querySelector('#typedPrompt').innerHTML = escapeHtml(item.english) + wordIcon(item);
  app.querySelector('#typedDetail').textContent = item.detail || '';
  app.querySelector('#typedDetail').hidden = !item.detail;
  input.value = '';
  const feedback = document.querySelector('#feedback');
  const check = document.querySelector('#check');
  const show = document.querySelector('#show');
  feedback.textContent = '';
  feedback.className = 'feedback';
  check.disabled = false;
  show.disabled = false;
  function finish(correct) {
    record(item, correct);
    check.disabled = true;
    show.disabled = true;
  }
  check.onclick = () => {
    if (check.disabled || !input.value.trim()) return;
    const exact = accepted(item, input.value);
    const correction = exact ? undefined : [item.italian, ...(item.alternatives || [])]
      .find(form => oneLetterTypo(normalise(input.value), normalise(form)));
    const correct = exact || Boolean(correction);
    finish(correct);
    if (correction) input.value = correction;
    feedback.textContent = correction ? `Correct, with a small typo. Spelling: ${correction}` :
      exact ? 'Correct.' : `Not quite. Answer: ${item.italian}`;
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
    if (correct) advanceAfterCorrect(correction ? 2600 : undefined);
  };
  input.onkeydown = event => {
    if (event.key === 'Enter' && !event.repeat && !event.isComposing && !check.disabled) {
      event.preventDefault();
      check.click();
    }
  };
  show.onclick = () => {
    finish(false);
    feedback.textContent = `Answer: ${item.italian}`;
    feedback.className = 'feedback';
  };
  document.querySelector('#next').onclick = () => nextQuestion(renderTypeItalian);
  const reset = app.querySelector('#resetMistakes');
  if (reset) reset.onclick = () => {
    if (!window.confirm('Clear all saved mistakes?')) return;
    mistakes.clear();
    saveMistakes();
    setView('review');
  };
  if (!window.matchMedia('(pointer: coarse)').matches) input.focus({preventScroll: true});
}

function renderRevealEnglish() {
  setTitle(savedFlashcards ? 'Saved flashcards' : 'Flashcards');
  const item = nextItem();
  app.innerHTML = `
    <section class="card">
      <p class="muted">What does this mean?</p>
      <div class="prompt">${escapeHtml(item.italian)}${wordIcon(item)}</div>
      <p id="answer" aria-live="polite" class="feedback"></p>
      <div class="grid">
        <button id="reveal" class="primary-button" type="button">Reveal answer</button>
        <button id="missed" class="ghost-button hidden" type="button">${savedCards.has(itemKey(item)) ? 'Remove from saved cards' : 'Save for review'}</button>
        <button id="next" class="ghost-button" type="button">Next</button>
      </div>
    </section>
  `;
  document.querySelector('#reveal').addEventListener('click', () => {
    document.querySelector('#answer').textContent = item.english;
    document.querySelector('#missed').classList.remove('hidden');
  });
  document.querySelector('#missed').addEventListener('click', event => {
    const key = itemKey(item);
    if (savedCards.has(key)) savedCards.delete(key);
    else savedCards.add(key);
    try { localStorage.setItem(savedCardsKey, JSON.stringify([...savedCards])); } catch {}
    event.currentTarget.textContent = savedCards.has(key) ? 'Remove from saved cards' : 'Save for review';
  });
  document.querySelector('#next').addEventListener('click', () => {
    if (savedFlashcards) {
      practiceItems = practiceItems.filter(card => savedCards.has(itemKey(card)));
      queue = queue.filter(card => savedCards.has(itemKey(card)));
      if (!practiceItems.length) {
        setView('savedCards');
        return;
      }
    }
    renderRevealEnglish();
  });
}

function categoryToolbar(items, active, callbackName) {
  const categories = ['All', ...new Set(items.map(item => item.category).filter(Boolean))];
  return `<div class="toolbar">${categories.map(cat => `<button class="chip ${cat === active ? 'active' : ''}" type="button" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`).join('')}</div>`;
}

function renderVocabulary(active = 'All', query = '') {
  setTitle('Vocabulary');
  const items = filterItems(APP_DATA.vocabulary, active, query);
  app.innerHTML = `
    <section class="card">
      <input id="search" aria-label="Search vocabulary" class="search-input" placeholder="Search vocabulary" value="${escapeHtml(query)}" />
      
      ${categoryToolbar(APP_DATA.vocabulary, active)}
      <button id="practiceTopic" class="ghost-button" type="button">Practise this list</button>
      <div id="results">${items.map(listRow).join('') || '<p class="muted">No matching words.</p>'}</div>
    </section>
  `;
  document.querySelector('#practiceTopic').addEventListener('click', () => {
    const selection = filterItems(APP_DATA.vocabulary, active, document.querySelector('#search').value);
    if (selection.length) startPractice(selection.length === 1 ? 'type' : 'choose', selection);
  });
  wireListControls(renderVocabulary, APP_DATA.vocabulary, active);
}

function renderPhrases(active = 'All', query = '') {
  setTitle('Phrases');
  const items = filterItems(APP_DATA.phrases, active, query);
  app.innerHTML = `
    <section class="card">
      <input id="search" aria-label="Search phrases" class="search-input" placeholder="Search phrases" value="${escapeHtml(query)}" />
      
      ${categoryToolbar(APP_DATA.phrases, active)}
      <button id="practiceTopic" class="ghost-button" type="button">Practise this list</button>
      <div id="results">${items.map(listRow).join('') || '<p class="muted">No matching phrases.</p>'}</div>
    </section>
  `;
  document.querySelector('#practiceTopic').addEventListener('click', () => {
    const selection = filterItems(APP_DATA.phrases, active, document.querySelector('#search').value);
    if (selection.length) startPractice(selection.length === 1 ? 'type' : 'choose', selection);
  });
  wireListControls(renderPhrases, APP_DATA.phrases, active);
}

function filterItems(items, active, query) {
  const q = normalise(query);
  return items.filter(item => {
    const inCategory = active === 'All' || item.category === active;
    const inSearch = !q || normalise(`${item.label || item.italian} ${item.english} ${item.note || ''} ${(item.alternatives || []).join(' ')}`).includes(q);
    return inCategory && inSearch;
  });
}

function wireListControls(renderFn, items, active) {
  document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => renderFn(btn.dataset.category, document.querySelector('#search').value));
  });
  document.querySelector('#search').addEventListener('input', event => {
    document.querySelector('#results').innerHTML = filterItems(items, active, event.target.value).map(listRow).join('') || '<p class="muted">No matches.</p>';
  });
}

function listRow(item) {
  return `<div class="list-row"><div class="italian">${escapeHtml(item.label || item.italian)}${wordIcon(item)}</div><div class="english">${escapeHtml(item.english)}</div>${item.note ? `<div class="note">${escapeHtml(item.note)}</div>` : ''}</div>`;
}

function renderVerbs(group = 'All') {
  setTitle('Verbs');
  const groups = ['All', ...new Set(APP_DATA.verbs.map(v => v.group))];
  const verbs = group === 'All' ? APP_DATA.verbs : APP_DATA.verbs.filter(v => v.group === group);
  app.innerHTML = `
    <section class="card">
      <div class="toolbar">${groups.map(g => `<button class="chip ${g === group ? 'active' : ''}" data-group="${g}" type="button">${g}</button>`).join('')}</div>
      <p class="muted small">Tap a verb to see its present and passato prossimo forms.</p>
      <div class="grid">${verbs.map(verbCard).join('')}</div>
    </section>
  `;
  document.querySelectorAll('[data-group]').forEach(btn => btn.addEventListener('click', () => renderVerbs(btn.dataset.group)));
  document.querySelectorAll('[data-verb-toggle]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelector(`#${btn.dataset.verbToggle}`).classList.toggle('hidden');
  }));
}

function verbCard(verb, index) {
  const id = `verb-${index}-${verb.infinitive.replace(/\W/g, '')}`;
  const rows = [
    ['io', verb.forms.io], ['tu', verb.forms.tu], ['lui/lei', verb.forms.luiLei],
    ['noi', verb.forms.noi], ['voi', verb.forms.voi], ['loro', verb.forms.loro]
  ].filter(([, form]) => form);
  return `
    <div class="card" style="box-shadow:none;">
      <button class="menu-button" type="button" data-verb-toggle="${id}">
        <span><strong>${escapeHtml(verb.infinitive)}</strong><span>${escapeHtml(verb.english)} · ${escapeHtml(verb.group)}</span></span><b>⌄</b>
      </button>
      <div id="${id}" class="hidden" style="margin-top:10px;">
        <p class="small muted">Present</p>
        ${rows.map(([pronoun, form]) => `<div class="verb-row"><div class="italian">${pronoun} ${escapeHtml(form)}</div></div>`).join('')}
        <p class="small muted past-label">Passato prossimo</p>
        ${Object.keys(verb.forms).map(person => {
          const forms = pastForms(verb, person);
          return forms.length ? `<div class="verb-row"><span>${pronouns[person]} · ${escapeHtml(forms.join(' / '))}</span></div>` : '';
        }).join('') || `<p>${escapeHtml(verb.participles.join(' / '))}. Auxiliary depends on the construction.</p>`}
      </div>
    </div>
  `;
}

function renderSearch() {
  setTitle('Search');
  app.innerHTML = `<section class="card">
    <input id="search" class="search-input" aria-label="Search study material" placeholder="Search in Italian or English">
    <div id="results" aria-live="polite"></div>
  </section>`;
  app.querySelector('#search').addEventListener('input', event => {
    const query = event.target.value.trim();
    const verbs = APP_DATA.verbs.map(verb => ({
      italian: verb.infinitive, english: verb.english, note: Object.values(verb.forms).join(' · ')
    }));
    const grammar = APP_DATA.grammar.map(note => ({
      italian: note.title, english: 'Grammar notes', note: note.body
    }));
    const results = query ? filterItems([...allItems, ...verbs, ...grammar], 'All', query) : [];
    app.querySelector('#results').innerHTML = query ? results.map(listRow).join('') ||
      '<p>No matches.</p>' : '';
  });
}

function grammarTable({headers, rows}) {
  return `<div class="grammar-table-wrap"><table class="grammar-table">
    <thead><tr>${headers.map(header => `<th scope="col">${escapeHtml(header)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

function renderGrammar() {
  setTitle('Grammar Notes');
  const notes = APP_DATA.grammar;
  app.innerHTML = `
    <nav class="card grammar-index" aria-label="Grammar sections">
      ${notes.map((note, index) => `<a href="#grammar-${index}">${escapeHtml(note.title)}</a>`).join('')}
    </nav>
    ${notes.map((note, index) => `<section class="card grammar-section" id="grammar-${index}">
      <h2>${escapeHtml(note.title)}</h2>
      ${(note.sections || [note.body]).map(section => typeof section === 'string'
        ? `<p class="grammar-body">${escapeHtml(section)}</p>` : grammarTable(section)).join('')}
    </section>`).join('')}`;
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

renderHome();
