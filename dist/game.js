"use strict";

// Pair related terms so the different word can plausibly fit the same clues.
const wordPairs = [
  // Jain Alphabet Book, pp. 12, 19, 25, 29, 51, 55, 65, 67 and 71.
  [["Arihant", "An enlightened being who has attained complete knowledge while still embodied."],
   ["Siddha", "A perfected soul released from all karma and rebirth."]],
  [["Acharya", "A senior ascetic who leads a Jain religious community."],
   ["Upadhyaya", "A Jain ascetic who teaches the scriptures."]],
  [["Sadhu", "A Jain monk who has renounced household life."],
   ["Sadhvi", "A Jain nun who has renounced household life."]],
  [["Samayik", "A period devoted to cultivating equanimity through study or meditation."],
   ["Pratikraman", "A ritual of reviewing one's conduct, recognizing lapses and seeking forgiveness."]],
  [["Mandir", "A temple where Jains gather for worship."],
   ["Upashray", "A place where Jain ascetics stay and laypeople gather for study, sermons or rituals."]],
  [["Navkar Mantra", "A Jain prayer that salutes five groups of spiritually exemplary beings."],
   ["Om", "A sacred syllable that the Jain Alphabet Book associates with the five groups honoured in the Navkar Mantra."]],
  [["Vandan", "A respectful bow offered in reverence, for example to a Jain ascetic."],
   ["Puja", "Devotional worship, often involving offerings before an image of a Tirthankara."]],

  // JEEV, Substances, Attributes and Modifications.
  [["Guna", "An inherent quality of a substance, such as the soul's capacity for knowledge."],
   ["Paryay", "A particular state or form that a substance takes as it changes."]],
  [["Dharmastikaya", "The nonliving medium that makes motion possible for souls and matter."],
   ["Adharmastikaya", "The nonliving medium that makes rest possible for souls and matter."]],
  [["Akash", "Space, the substance that provides room for other substances."],
   ["Kaal", "Time, the substance associated with change and succession."]],

  // Vitragvani, Kundkund's works and the introduction to Pravachansaar.
  [["Samaysaar", "A work by Acharya Kundkund on the nature of the soul and right belief."],
   ["Pravachansaar", "A work by Acharya Kundkund that examines knowledge, reality and conduct."]],
  [["Niyamsaar", "A work by Acharya Kundkund focusing on right conduct and spiritual discipline."],
   ["Panchastikay", "A work by Acharya Kundkund explaining the five kinds of substance that extend through space."]],

  // AtmaDharma, Dravya Sangraha, verses 28–53.
  [["Asrava", "The flow of karmic matter toward the soul."],
   ["Bandha", "The process by which karmic matter binds to the soul."]],
  [["Samvara", "Preventing fresh karmic matter from flowing toward the soul."],
   ["Nirjara", "Shedding karmic matter that has already bound to the soul."]],
  [["Punya", "Merit associated with wholesome states and favourable karmic results."],
   ["Pap", "Demerit associated with unwholesome states and unfavourable karmic results."]],
  [["Samyak Darshan", "Right belief, a clear conviction in the fundamental truths taught in Jainism."],
   ["Samyak Jnana", "Right knowledge, an accurate understanding of the soul and other realities."]],
  [["Samiti", "Carefulness in activities such as walking or speaking."],
   ["Gupti", "Restraint of the activity of the body, speech or mind."]]
];

const byId = (id) => document.getElementById(id);
const form = byId("setup-form");
const playerFields = byId("player-fields");
const count = byId("player-count");
const decrease = byId("decrease");
const increase = byId("increase");
const formError = byId("form-error");
const screen = byId("round-screen");

const minPlayers = 3;
const maxPlayers = 24;
const names = ["", "", "", ""];
let playerCount = names.length;
let round = null;
let previousPair = null;
const wordSource = byId("word-source");
const customInputs = ["custom-first", "custom-second"].map(byId);
const customStatus = byId("custom-status");
const storageKey = "dharmic-imposter-custom-pairs";
const customPairs = readCustomPairs();

function cleanWord(word) {
  return word.normalize("NFC").trim().replace(/\s+/gu, " ");
}

function pairKey(pair) {
  return JSON.stringify(pair.map(([word]) => word.toLowerCase()).sort());
}

function readCustomPairs() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(pair => Array.isArray(pair) && pair.length === 2
      && pair.every(word => typeof word === "string" && cleanWord(word)))
      .map(pair => pair.map(word => [cleanWord(word)]));
  } catch {
    return [];
  }
}

function saveCustomPairs(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(customPairs.map(pair => pair.map(([word]) => word))));
  } catch {
    message += " Browser storage is unavailable. This change lasts until the page closes or reloads.";
  }
  customStatus.textContent = message;
  updateCustomControls();
}

function updateCustomControls() {
  const hasPairs = customPairs.length > 0;
  for (const option of wordSource.options) {
    option.disabled = option.value !== "built-in" && !hasPairs;
  }
  if (!hasPairs) wordSource.value = "built-in";

  byId("custom-pairs").replaceChildren(...customPairs.map((pair, index) => {
    const label = pair.map(([word]) => word).join(" / ");
    const row = node("li");
    const remove = action("Remove", () => {
      customPairs.splice(index, 1);
      saveCustomPairs("Pair removed.");
      const remaining = byId("custom-pairs").querySelectorAll("button");
      (remaining[index] ?? remaining[index - 1] ?? customInputs[0]).focus();
    }, "secondary");
    remove.setAttribute("aria-label", `Remove ${label}`);
    row.append(node("span", label), remove);
    return row;
  }));
}

function addCustomPair() {
  const words = customInputs.map(input => cleanWord(input.value));
  const missing = words.indexOf("");
  if (missing !== -1) {
    customStatus.textContent = "Enter both words to add a pair.";
    customInputs[missing].focus();
    return;
  }
  if (words[0].toLowerCase() === words[1].toLowerCase()) {
    customStatus.textContent = "Enter two different words that could share a clue.";
    customInputs[1].focus();
    return;
  }
  const pair = words.map(word => [word]);
  const key = pairKey(pair);
  if ([...wordPairs, ...customPairs].some(existing => pairKey(existing) === key)) {
    customStatus.textContent = "That pair is already in the word bank.";
    customInputs[0].focus();
    return;
  }
  customPairs.push(pair);
  if (customPairs.length === 1 && wordSource.value === "built-in") wordSource.value = "custom";
  for (const input of customInputs) input.value = "";
  saveCustomPairs("Pair added.");
  customInputs[0].focus();
}

function activePairs() {
  if (wordSource.value === "custom") return customPairs;
  if (wordSource.value === "mixed") return [...wordPairs, ...customPairs];
  return wordPairs;
}

function updateFields() {
  const fields = Array.from({ length: playerCount }, (_, index) => {
    const label = node("label", `Player ${index + 1}`);
    const input = document.createElement("input");
    input.id = `player-${index + 1}`;
    label.htmlFor = input.id;
    input.type = "text";
    input.maxLength = 40;
    input.autocomplete = "off";
    input.placeholder = "Name";
    input.value = names[index] ?? "";
    input.addEventListener("input", () => {
      names[index] = input.value;
      input.removeAttribute("aria-invalid");
      formError.hidden = true;
    });
    const field = node("div");
    field.append(label, input);
    return field;
  });

  playerFields.replaceChildren(...fields);
  count.value = String(playerCount);
  decrease.disabled = playerCount === minPlayers;
  increase.disabled = playerCount === maxPlayers;
  formError.hidden = true;
}

function changeCount(delta) {
  playerCount += delta;
  updateFields();
  if (document.activeElement === document.body || document.activeElement.disabled) {
    (delta < 0 ? increase : decrease).focus();
  }
}

function randomIndex(length) {
  return Math.floor(Math.random() * length);
}

function deal(players) {
  const pool = activePairs();
  const choices = pool.length > 1 ? pool.filter(pair => pair !== previousPair) : pool;
  const pair = choices[randomIndex(choices.length)];
  previousPair = pair;
  const order = randomIndex(2);
  round = {
    players,
    shared: pair[order][0],
    different: pair[1 - order][0],
    imposter: randomIndex(players.length),
    current: 0,
    phase: "handoff"
  };
  form.hidden = true;
  screen.hidden = false;
  renderRound();
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function action(label, onClick, style = "primary") {
  const button = node("button", label, style);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

function card(label, word) {
  const element = node("div", undefined, "word-card");
  element.append(node("span", label), node("strong", word));
  return element;
}

function setPhase(phase) {
  round.phase = phase;
  renderRound();
}

function editPlayers() {
  round = null;
  screen.replaceChildren();
  screen.hidden = true;
  form.hidden = false;
  byId("setup-title").focus();
}

function renderRound({ focus = true } = {}) {
  const { players, current, phase, shared, different, imposter } = round;
  const actions = node("div", undefined, "round-actions");
  const heading = node("h2");
  heading.tabIndex = -1;
  const copy = node("p", undefined, "round-copy");
  const status = node("p", undefined, "eyebrow round-eyebrow");
  const content = [status, heading, copy];

  if (phase === "handoff" || phase === "word") {
    status.textContent = `PLAYER ${current + 1} OF ${players.length}`;
    if (phase === "handoff") {
      heading.textContent = `Pass the phone to ${players[current]}`;
      copy.textContent = "Look away while the next player takes their turn.";
      actions.append(action("Reveal my word", () => setPhase("word")));
    } else {
      heading.textContent = `${players[current]}, your word is ready`;
      copy.textContent = "Memorize it before passing the phone.";
      const word = current === imposter ? different : shared;
      content.push(card("Your secret word", word));
      actions.append(action("Hide my word & continue", () => {
        round.current += 1;
        setPhase(round.current === players.length ? "offline" : "handoff");
      }));
    }
  } else if (phase === "offline") {
    status.textContent = "ALL WORDS DEALT";
    heading.textContent = "Time to play offline";
    copy.textContent = "Take turns giving clues, discuss, and vote as a group. When everyone has voted, see who had the different word.";
    actions.append(action("We voted · Reveal the result", () => setPhase("results")));
  } else {
    status.textContent = "ROUND RESULT";
    const name = players[imposter];
    const duplicate = players.some((player, index) => index !== imposter && player === name);
    heading.textContent = duplicate ? `${name} (Player ${imposter + 1}) was the Imposter` : `${name} was the Imposter`;
    copy.textContent = "Compare the two words and start another round with the same group.";
    const words = node("div", undefined, "result-words");
    words.append(card("Group word", shared), card("Imposter word", different));
    content.push(words);
    actions.append(action("Play another round", () => deal(players)), action("Edit players", editPlayers, "secondary"));
  }
  screen.replaceChildren(...content, actions);
  if (focus) heading.focus();
}

const terms = wordPairs.flat().sort(([first], [second]) => first.localeCompare(second));
const search = byId("word-search");

byId("built-in-pairs").replaceChildren(...wordPairs.map(pair =>
  node("li", pair.map(([word]) => word).join(" / "))
));

function renderDictionary() {
  const query = search.value.trim().toLocaleLowerCase();
  const results = terms.filter(([word, meaning]) => `${word} ${meaning}`.toLocaleLowerCase().includes(query));
  byId("word-count").textContent = results.length
    ? `${results.length} ${results.length === 1 ? "term" : "terms"}`
    : "No matching terms";
  byId("word-list").replaceChildren(...results.map(([word, meaning]) => {
    const entry = node("article", undefined, "definition");
    entry.append(node("h2", word), node("p", meaning));
    return entry;
  }));
}

const gameTab = byId("game-tab");
const dictionaryTab = byId("dictionary-tab");

function concealWord() {
  if (round?.phase === "word") {
    round.phase = "handoff";
    renderRound({ focus: false });
  }
}

function showDictionary(show) {
  const game = byId("game-view");
  const dictionary = byId("dictionary-view");
  if (dictionary.hidden === !show) return;
  if (show) concealWord();
  game.hidden = show;
  dictionary.hidden = !show;
  const active = show ? dictionaryTab : gameTab;
  const inactive = show ? gameTab : dictionaryTab;
  active.setAttribute("aria-current", "page");
  inactive.removeAttribute("aria-current");
  (show ? byId("dictionary-title") : gameTab).focus();
  window.scrollTo(0, 0);
}

decrease.addEventListener("click", () => changeCount(-1));
increase.addEventListener("click", () => changeCount(1));
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const players = Array.from(playerFields.querySelectorAll("input"), input => input.value.trim());
  const missing = players.indexOf("");
  if (missing !== -1) {
    formError.textContent = `Enter a name for Player ${missing + 1}.`;
    formError.hidden = false;
    const input = byId(`player-${missing + 1}`);
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  if (customInputs.some(input => cleanWord(input.value))) {
    byId("custom-editor").open = true;
    customStatus.textContent = "Add or clear the words you entered before dealing.";
    customInputs[0].focus();
    return;
  }
  deal(players);
});
byId("add-custom").addEventListener("click", addCustomPair);
for (const input of customInputs) {
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      addCustomPair();
    }
  });
}

gameTab.addEventListener("click", () => showDictionary(false));
dictionaryTab.addEventListener("click", () => showDictionary(true));
search.addEventListener("input", renderDictionary);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) concealWord();
});
window.addEventListener("pagehide", concealWord);

updateFields();
updateCustomControls();
renderDictionary();
