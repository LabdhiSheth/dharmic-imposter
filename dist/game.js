"use strict";

// Pair related terms so the different word can plausibly fit the same clues.
const wordPairs = [
  [["Ahimsa", "Avoiding harm to living beings through thought, speech and action."],
   ["Satya", "The Jain vow of truthfulness."]],
  [["Asteya", "The vow to take only what has been freely given."],
   ["Aparigraha", "The practice of limiting possessions and loosening attachment to them."]],
  [["Anekantavada", "The Jain teaching that reality has many aspects and can be understood from multiple viewpoints."],
   ["Syadvada", "A Jain method of expressing a claim with a qualification such as ‘from a certain standpoint’."]],
  [["Paryushan", "An eight-day festival in the Shvetambara Jain tradition centered on reflection, restraint and spiritual practice."],
   ["Samvatsari", "The final day of Shvetambara Paryushan, when Jains ask for forgiveness."]],
  [["Samayik", "A period set aside to cultivate equanimity, often through meditation or reflection."],
   ["Pratikraman", "A ritual of looking back on one’s conduct, acknowledging lapses and renewing one’s resolve."]],
  [["Upvas", "A Jain fast in which a person abstains from food for a prescribed period."],
   ["Ayambil", "A Jain austerity that involves eating one plain meal with restrictions on ingredients."]],
  [["Arihant", "An enlightened being who has overcome inner passions and attained complete knowledge."],
   ["Siddha", "A soul fully liberated from karma and the cycle of rebirth."]],
  [["Mahavira", "The 24th Tirthankara of the current Jain time cycle."],
   ["Parshvanatha", "The 23rd Tirthankara of the current Jain time cycle."]],
  [["Acharya", "A Jain ascetic who leads and guides a monastic community."],
   ["Upadhyaya", "A Jain ascetic who teaches the scriptures."]],
  [["Jiva", "The conscious soul or living principle in Jain philosophy."],
   ["Ajiva", "The Jain category for nonliving substances, including matter and space."]],
  [["Samvara", "The stopping of new karmic matter from flowing into the soul."],
   ["Nirjara", "The shedding of karma already bound to the soul."]],
  [["Keval Jnana", "Complete, unobstructed knowledge, attained by an enlightened being."],
   ["Moksha", "The soul’s complete release from karma and from rebirth."]]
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
let previousPair = -1;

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
  const choices = wordPairs.filter((_, index) => index !== previousPair);
  const pair = choices[randomIndex(choices.length)];
  previousPair = wordPairs.indexOf(pair);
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
  deal(players);
});

gameTab.addEventListener("click", () => showDictionary(false));
dictionaryTab.addEventListener("click", () => showDictionary(true));
search.addEventListener("input", renderDictionary);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) concealWord();
});
window.addEventListener("pagehide", concealWord);

updateFields();
renderDictionary();
