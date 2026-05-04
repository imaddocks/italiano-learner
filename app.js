const app = document.querySelector('#app');
const pageTitle = document.querySelector('#pageTitle');
const backButton = document.querySelector('#backButton');

const practiceItems = [...APP_DATA.vocabulary, ...APP_DATA.phrases];
let currentView = 'home';
let selectedMatch = null;
let matchedIds = new Set();

const routes = {
  home: renderHome,
  choose: renderChooseItalian,
  match: renderMatchPairs,
  type: renderTypeItalian,
  reveal: renderRevealEnglish,
  vocab: renderVocabulary,
  phrases: renderPhrases,
  verbs: renderVerbs,
  grammar: renderGrammar
};

function setView(view) {
  currentView = view;
  backButton.classList.toggle('hidden', view === 'home');
  routes[view]();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

backButton.addEventListener('click', () => setView('home'));

function setTitle(title) {
  pageTitle.textContent = title;
}

function sample(arr, count = 1) {
  const copy = [...arr].sort(() => Math.random() - 0.5);
  return count === 1 ? copy[0] : copy.slice(0, count);
}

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
  app.innerHTML = `
    <section class="card">
      <h2>What do you want to practise?</h2>
      <p class="muted">A simple dark-mode Italian practice app for quick night-time revision.</p>
    </section>

    <section class="grid home-grid" style="margin-top: 14px;">
      ${menuButton('choose', 'Choose Italian', 'See the English, pick the Italian')}
      ${menuButton('match', 'Match Pairs', 'Match English words to Italian')}
      ${menuButton('type', 'Type Italian', 'Type the Italian from the English')}
      ${menuButton('reveal', 'Reveal English', 'See Italian, reveal the English')}
      ${menuButton('vocab', 'Vocabulary List', 'Browse words by category')}
      ${menuButton('phrases', 'Phrases', 'Browse useful everyday phrases')}
      ${menuButton('verbs', 'Verb Conjugations', 'Practise verb tables')}
      ${menuButton('grammar', 'Grammar Notes', 'Rules and quick reminders')}
    </section>
  `;
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });
}

function menuButton(view, title, text) {
  return `<button class="menu-button" type="button" data-view="${view}"><span><strong>${title}</strong><span>${text}</span></span><b>›</b></button>`;
}

function renderChooseItalian() {
  setTitle('Choose Italian');
  const answer = sample(practiceItems);
  const distractors = sample(practiceItems.filter(item => item.italian !== answer.italian), 3);
  const options = sample([answer, ...distractors], 4);

  app.innerHTML = `
    <section class="card">
      <p class="muted">Choose the Italian for:</p>
      <div class="prompt">${escapeHtml(answer.english)}</div>
      <div class="options">
        ${options.map(item => `<button class="option-button" data-answer="${item.italian === answer.italian}" type="button">${escapeHtml(item.italian)}</button>`).join('')}
      </div>
      <p id="feedback" class="feedback"></p>
      <button id="next" class="primary-button" type="button">Next</button>
    </section>
  `;

  document.querySelectorAll('.option-button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.option-button').forEach(b => b.disabled = true);
      const correct = btn.dataset.answer === 'true';
      btn.classList.add(correct ? 'correct' : 'wrong');
      document.querySelector('[data-answer="true"]').classList.add('correct');
      document.querySelector('#feedback').textContent = correct ? 'Correct.' : `Answer: ${answer.italian}`;
      document.querySelector('#feedback').className = `feedback ${correct ? 'good' : 'bad'}`;
    });
  });
  document.querySelector('#next').addEventListener('click', renderChooseItalian);
}

function renderMatchPairs() {
  setTitle('Match Pairs');
  selectedMatch = null;
  matchedIds = new Set();
  const items = sample(practiceItems, 6).map((item, index) => ({ ...item, id: `m${index}` }));
  const left = sample(items, items.length);
  const right = sample(items, items.length);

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
      <p id="feedback" class="feedback"></p>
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
    feedback.textContent = matchedIds.size === 6 ? 'All matched.' : 'Match.';
    feedback.className = 'feedback good';
  } else {
    feedback.textContent = 'Not that one. Try again.';
    feedback.className = 'feedback bad';
    selectedMatch.classList.remove('selected');
  }
  selectedMatch = null;
}

function renderTypeItalian() {
  setTitle('Type Italian');
  const item = sample(practiceItems);
  app.innerHTML = `
    <section class="card">
      <p class="muted">Type the Italian for:</p>
      <div class="prompt">${escapeHtml(item.english)}</div>
      <input id="typedAnswer" class="answer-box" type="text" autocomplete="off" autocapitalize="none" placeholder="Type Italian here" />
      <p id="feedback" class="feedback"></p>
      <div class="grid">
        <button id="check" class="primary-button" type="button">Check</button>
        <button id="show" class="ghost-button" type="button">Show answer</button>
        <button id="next" class="ghost-button" type="button">Next</button>
      </div>
    </section>
  `;

  const input = document.querySelector('#typedAnswer');
  const feedback = document.querySelector('#feedback');
  document.querySelector('#check').addEventListener('click', () => {
    const correct = normalise(input.value) === normalise(item.italian);
    feedback.textContent = correct ? 'Correct.' : `Not quite. Answer: ${item.italian}`;
    feedback.className = `feedback ${correct ? 'good' : 'bad'}`;
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') document.querySelector('#check').click();
  });
  document.querySelector('#show').addEventListener('click', () => {
    feedback.textContent = `Answer: ${item.italian}`;
    feedback.className = 'feedback';
  });
  document.querySelector('#next').addEventListener('click', renderTypeItalian);
  input.focus();
}

function renderRevealEnglish() {
  setTitle('Reveal English');
  const item = sample(practiceItems);
  app.innerHTML = `
    <section class="card">
      <p class="muted">What does this mean?</p>
      <div class="prompt">${escapeHtml(item.italian)}</div>
      <p id="answer" class="feedback"></p>
      <div class="grid">
        <button id="reveal" class="primary-button" type="button">Reveal answer</button>
        <button id="next" class="ghost-button" type="button">Next</button>
      </div>
    </section>
  `;
  document.querySelector('#reveal').addEventListener('click', () => {
    document.querySelector('#answer').textContent = item.english;
  });
  document.querySelector('#next').addEventListener('click', renderRevealEnglish);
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
      <input id="search" class="search-input" placeholder="Search vocabulary" value="${escapeHtml(query)}" />
      <div style="height: 12px;"></div>
      ${categoryToolbar(APP_DATA.vocabulary, active)}
      <div>${items.map(listRow).join('') || '<p class="muted">No matching words.</p>'}</div>
    </section>
  `;
  wireListControls(renderVocabulary, active);
}

function renderPhrases(active = 'All', query = '') {
  setTitle('Phrases');
  const items = filterItems(APP_DATA.phrases, active, query);
  app.innerHTML = `
    <section class="card">
      <input id="search" class="search-input" placeholder="Search phrases" value="${escapeHtml(query)}" />
      <div style="height: 12px;"></div>
      ${categoryToolbar(APP_DATA.phrases, active)}
      <div>${items.map(listRow).join('') || '<p class="muted">No matching phrases.</p>'}</div>
    </section>
  `;
  wireListControls(renderPhrases, active);
}

function filterItems(items, active, query) {
  const q = normalise(query);
  return items.filter(item => {
    const inCategory = active === 'All' || item.category === active;
    const inSearch = !q || normalise(`${item.italian} ${item.english} ${item.note || ''}`).includes(q);
    return inCategory && inSearch;
  });
}

function wireListControls(renderFn, active) {
  document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => renderFn(btn.dataset.category, document.querySelector('#search').value));
  });
  document.querySelector('#search').addEventListener('input', event => renderFn(active, event.target.value));
}

function listRow(item) {
  return `<div class="list-row"><div class="italian">${escapeHtml(item.italian)}</div><div class="english">${escapeHtml(item.english)}</div>${item.note ? `<div class="note">${escapeHtml(item.note)}</div>` : ''}</div>`;
}

function renderVerbs(group = 'All') {
  setTitle('Verbs');
  const groups = ['All', ...new Set(APP_DATA.verbs.map(v => v.group))];
  const verbs = group === 'All' ? APP_DATA.verbs : APP_DATA.verbs.filter(v => v.group === group);
  app.innerHTML = `
    <section class="card">
      <div class="toolbar">${groups.map(g => `<button class="chip ${g === group ? 'active' : ''}" data-group="${g}" type="button">${g}</button>`).join('')}</div>
      <p class="muted small">Tap a verb to show or hide the full present tense.</p>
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
  ];
  return `
    <div class="card" style="box-shadow:none;">
      <button class="menu-button" type="button" data-verb-toggle="${id}">
        <span><strong>${escapeHtml(verb.infinitive)}</strong><span>${escapeHtml(verb.english)} · ${escapeHtml(verb.group)}</span></span><b>⌄</b>
      </button>
      <div id="${id}" class="hidden" style="margin-top:10px;">
        ${rows.map(([pronoun, form]) => `<div class="verb-row"><div class="italian">${pronoun} ${escapeHtml(form)}</div></div>`).join('')}
      </div>
    </div>
  `;
}

function renderGrammar() {
  setTitle('Grammar Notes');
  app.innerHTML = `
    <section class="card">
      ${APP_DATA.grammar.map(note => `<div class="grammar-row"><div class="italian">${escapeHtml(note.title)}</div><div class="english">${escapeHtml(note.body)}</div></div>`).join('')}
    </section>
  `;
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

renderHome();
