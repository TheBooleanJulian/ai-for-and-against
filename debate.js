/* Courtroom debate minigame (original homage; no third-party assets).
   Evidence cards are the 18 case files below on this page. */
(function () {
  "use strict";
  var CARDS = {
    for: [
      ["for-01", "It really helps at work", "In tests, people finished clear tasks much faster with AI help.", "gains"],
      ["for-02", "Beginners gain most", "New and less skilled workers improve the most with AI help.", "work"],
      ["for-03", "Cheap and easy to get", "AI is low cost, spreads fast, and many people find it useful.", "access"],
      ["for-04", "A good AI tutor", "A well-made AI tutor can teach better than a big class.", "learning"],
      ["for-05", "Less doctor paperwork", "AI can cut doctors' form-filling, so they have more time for patients.", "health"],
      ["for-06", "New medicines", "AI is helping design real new drugs now being tested on patients.", "science"],
      ["for-07", "Help in your language", "AI can explain expert topics in many languages.", "information"],
      ["for-08", "More art and ideas", "With AI help, people make more songs, stories and art.", "creativity"],
      ["for-09", "Free models stop big firms", "Free, open AI models stop a few big firms owning it all.", "openness"]
    ],
    against: [
      ["against-01", "Sounds sure, can be wrong", "AI can sound confident and still give a wrong answer.", "gains"],
      ["against-02", "Easy answers, less learning", "If AI does your homework, you may learn less.", "learning"],
      ["against-03", "First jobs at risk", "Young workers may lose entry jobs first.", "work"],
      ["against-04", "Artists did not agree", "AI learned from artists' work, often without asking them.", "creativity"],
      ["against-05", "It uses power and water", "AI data centres use lots of power, water and land.", "science"],
      ["against-06", "A few firms own it", "A few big firms and countries control the best AI.", "access"],
      ["against-07", "Websites may starve", "AI summaries can take clicks from the websites that made the info.", "information"],
      ["against-08", "Bad use is real", "People already use AI for scams and fake news.", "openness"],
      ["against-09", "Rules lag behind", "AI spreads faster than laws that protect people.", "health"]
    ]
  };
  var CLAIMS = {
    "for-01": "Tests prove it: AI helps people get work done faster!",
    "for-02": "Beginners improve most. AI lifts everyone up!",
    "for-03": "It is cheap, everyone can get it, and people love it!",
    "for-04": "An AI tutor beat a big class. Kids learned more!",
    "for-05": "Doctors drown in forms. AI cuts the forms, patients win!",
    "for-06": "AI-designed drugs are reaching real patients!",
    "for-07": "Expert help in every language, for everyone!",
    "for-08": "More people can now make art, music and stories!",
    "for-09": "Free open models stop big firms owning AI!",
    "against-01": "It sounds sure of itself — and still gets it wrong!",
    "against-02": "Easy answers today. Weaker brains tomorrow!",
    "against-03": "Young workers lose first jobs first. Who helps them?",
    "against-04": "It learned from artists who never said yes. Answer that!",
    "against-05": "Power, water, land — AI keeps using more and more!",
    "against-06": "A few giant firms hold all the keys!",
    "against-07": "AI summaries can starve the websites that made the info!",
    "against-08": "Scams and fake news with AI are already real!",
    "against-09": "Laws protect some people, but many are left out!"
  };
  var ROUNDS = 5;
  var state = null;
  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  ["debate-start", "debate-stage", "debate-dialogue", "debate-speaker", "debate-choices",
   "debate-round", "debate-player-bar", "debate-opp-bar", "debate-player-hp", "debate-opp-hp",
   "debate-player-name", "debate-opp-name", "debate-objection", "debate-result",
   "debate-result-title", "debate-result-text", "debate-next", "debate-player-fig",
   "debate-opp-fig", "debate-share"].forEach(function (id) { els[id] = $(id); });
  if (!els["debate-start"]) return;

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function say(speaker, text) {
    els["debate-speaker"].textContent = speaker;
    var box = els["debate-dialogue"];
    box.textContent = "";
    var i = 0;
    clearInterval(say.timer);
    say.timer = setInterval(function () {
      i += 2;
      box.textContent = text.slice(0, i);
      if (i >= text.length) clearInterval(say.timer);
    }, 14);
    box.onclick = function () { clearInterval(say.timer); box.textContent = text; };
  }
  function bars() {
    els["debate-player-bar"].style.transform = "scaleX(" + Math.max(state.player, 0) / 100 + ")";
    els["debate-opp-bar"].style.transform = "scaleX(" + Math.max(state.opp, 0) / 100 + ")";
    els["debate-player-hp"].textContent = Math.max(state.player, 0) + " points";
    els["debate-opp-hp"].textContent = Math.max(state.opp, 0) + " points";
  }
  function object_(word) {
    var o = els["debate-objection"];
    o.textContent = word;
    o.classList.remove("is-on");
    void o.offsetWidth;
    o.classList.add("is-on");
  }
  function hit(fig) {
    fig.classList.remove("is-hit");
    void fig.offsetWidth;
    fig.classList.add("is-hit");
  }
  function start(side) {
    var oppSide = side === "for" ? "against" : "for";
    state = {
      side: side, oppSide: oppSide, round: 0, player: 100, opp: 100,
      deck: shuffle(CARDS[oppSide]).slice(0, ROUNDS), busy: false
    };
    els["debate-player-name"].textContent = side === "for" ? "You · For AI" : "You · Against AI";
    els["debate-opp-name"].textContent = oppSide === "for" ? "For AI" : "Against AI";
    els["debate-start"].hidden = true;
    els["debate-result"].hidden = true;
    els["debate-stage"].hidden = false;
    bars();
    nextRound();
  }
  function nextRound() {
    if (state.round >= ROUNDS || state.player <= 0 || state.opp <= 0) return finish();
    state.busy = false;
    var claim = state.deck[state.round];
    els["debate-round"].textContent = "Round " + (state.round + 1) + " / " + ROUNDS;
    els["debate-next"].hidden = true;
    say(els["debate-opp-name"].textContent, CLAIMS[claim[0]]);
    var best = CARDS[state.side].filter(function (c) { return c[3] === claim[3]; })[0];
    var others = shuffle(CARDS[state.side].filter(function (c) { return c[3] !== claim[3]; })).slice(0, 2);
    var choices = shuffle([best].concat(others));
    var wrap = els["debate-choices"];
    wrap.innerHTML = "";
    choices.forEach(function (card) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "debate-card";
      b.innerHTML = "";
      var tag = document.createElement("span"); tag.className = "debate-card__tag";
      tag.textContent = "Proof · " + card[0].replace("-", " ").toUpperCase();
      var title = document.createElement("strong"); title.textContent = card[1];
      var punch = document.createElement("span"); punch.className = "debate-card__punch";
      punch.textContent = card[2];
      b.append(tag, title, punch);
      b.addEventListener("click", function () { play(card, claim, best); });
      wrap.appendChild(b);
    });
  }
  function play(card, claim, best) {
    if (state.busy) return;
    state.busy = true;
    var isBest = card[0] === best[0];
    object_(isBest ? "OBJECTION!" : "HOLD ON…");
    els["debate-player-fig"].classList.add("is-pointing");
    setTimeout(function () { els["debate-player-fig"].classList.remove("is-pointing"); }, 900);
    if (isBest) {
      state.opp -= 22;
      hit(els["debate-opp-fig"]);
      say("The Judge", "Good match! " + card[2] + " Other side −22 points. Full story: " + card[0].toUpperCase() + " below.");
    } else {
      state.opp -= 8;
      state.player -= 10;
      hit(els["debate-player-fig"]);
      say("The Judge", "Not quite. " + card[2] + " But that does not answer them. You −10, other side −8. Best card was “" + best[1] + "”.");
    }
    bars();
    els["debate-choices"].innerHTML = "";
    var link = document.createElement("a");
    link.className = "btn debate-read";
    link.href = "#" + card[0];
    link.textContent = "Read the full story (" + card[0].toUpperCase() + ")";
    els["debate-choices"].appendChild(link);
    state.round += 1;
    els["debate-next"].hidden = false;
    els["debate-next"].textContent =
      (state.round >= ROUNDS || state.player <= 0 || state.opp <= 0) ? "See who won" : "Next round";
  }
  function finish() {
    els["debate-choices"].innerHTML = "";
    els["debate-next"].hidden = true;
    var diff = state.player - state.opp;
    var title, text;
    if (state.opp <= 0 || diff > 15) {
      title = "You win!";
      text = "Your proof hit home. But read below too — the other side has strong points, and every claim has limits.";
    } else if (state.player <= 0 || diff < -15) {
      title = "The other side wins";
      text = "Their case is stronger than it looks. Scroll down to see both sides, with proof for each.";
    } else {
      title = "It is a draw — both sides have a point";
      text = "Too close to call — and that is the honest answer. AI helps in some ways, hurts in others. See where both sides agree, below.";
    }
    say("The Judge", title + " Final points — you " + Math.max(state.player, 0) + ", other side " + Math.max(state.opp, 0) + ".");
    els["debate-result-title"].textContent = title;
    els["debate-result-text"].textContent = text;
    els["debate-result"].hidden = false;
    state.result = title + " (" + Math.max(state.player, 0) + "–" + Math.max(state.opp, 0) +
      ") in the AI courtroom game.";
  }
  document.querySelectorAll("[data-debate-side]").forEach(function (b) {
    b.addEventListener("click", function () { start(b.getAttribute("data-debate-side")); });
  });
  els["debate-next"].addEventListener("click", nextRound);
  $("debate-replay").addEventListener("click", function () {
    els["debate-stage"].hidden = true;
    els["debate-start"].hidden = false;
    say("The Judge", "Pick a side to start again.");
  });
  els["debate-share"].addEventListener("click", function () {
    var text = (state && state.result) || "AI courtroom game";
    var done = function () { els["debate-share"].textContent = "Copied!"; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + " https://ai-for-and-against.thebooleanjulian.dev/#debate").then(done, done);
    } else { done(); }
  });
})();
