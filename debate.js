/* Courtroom debate minigame (original homage; no third-party assets).
   Evidence cards are the 18 case files below on this page. */
(function () {
  "use strict";
  var CARDS = {
    for: [
      ["for-01", "Gains are measurable", "Well-scoped tasks show large, measured gains in trials.", "gains"],
      ["for-02", "It raises the floor", "Less-experienced workers gain the most from assistance.", "work"],
      ["for-03", "Cheap, fast, valued", "Low cost spreads capability fast, and users value it highly.", "access"],
      ["for-04", "A tutor that works", "Structured AI tutoring can beat a large active-learning class.", "learning"],
      ["for-05", "Less clinician paperwork", "Documentation burden that drives burnout can be cut.", "health"],
      ["for-06", "Molecules to patients", "AI is beginning to design real molecules tested in patients.", "science"],
      ["for-07", "Access across languages", "Expertise and information widen across languages.", "information"],
      ["for-08", "More creative output", "Individuals produce more creative work with assistance.", "creativity"],
      ["for-09", "Open weights resist monopoly", "Open models make capability harder to monopolise.", "openness"]
    ],
    against: [
      ["against-01", "Fluent is not reliable", "Confident answers are not the same as correct answers.", "gains"],
      ["against-02", "Easy answers, weaker learning", "Offloading can undermine learning and critical thinking.", "learning"],
      ["against-03", "The entry-level squeeze", "Young workers feel the bill first in exposed occupations.", "work"],
      ["against-04", "Copyright and consent unresolved", "Creators feel unresolved training and consent questions now.", "creativity"],
      ["against-05", "The environmental bill grows", "Energy, water and land costs are real and rising.", "science"],
      ["against-06", "Capability is concentrating", "A few firms, countries and supply chains hold the keys.", "access"],
      ["against-07", "A thinner information ecosystem", "AI intermediaries can thin out sources and diversity.", "information"],
      ["against-08", "Misuse is no longer hypothetical", "Real misuse exists, even if extreme fears outrun evidence.", "openness"],
      ["against-09", "Rights and wellbeing uneven", "Protections lag deployment for many people.", "health"]
    ]
  };
  var CLAIMS = {
    "for-01": "Your honour, the gains are measured, not promised. Trials, not vibes!",
    "for-02": "Novices gain most. This raises the floor for everyone!",
    "for-03": "It is cheap, it spreads fast, and users plainly value it!",
    "for-04": "A structured tutor outperformed a large class. Learning, delivered!",
    "for-05": "Clinicians drown in paperwork. Cut it, and care improves!",
    "for-06": "Molecules designed by AI are reaching patients. Real science!",
    "for-07": "Expertise in every language, for everyone. Access wins!",
    "for-08": "More people making more creative work. That is the point!",
    "for-09": "Open weights break monopolies. Capability for all!",
    "against-01": "Fluent, confident, and wrong. Reliability is not there!",
    "against-02": "Easy answers today, weaker thinking tomorrow!",
    "against-03": "Entry-level workers pay first. Who speaks for them?",
    "against-04": "Trained on creators' work, consent unresolved. Answer that!",
    "against-05": "Energy, water, land: the environmental bill keeps growing!",
    "against-06": "A handful of firms hold the keys. That is concentration!",
    "against-07": "Intermediaries thin the information ecosystem itself!",
    "against-08": "Misuse is real and documented. No longer hypothetical!",
    "against-09": "Rights and wellbeing are protected unevenly, if at all!"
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
    els["debate-player-hp"].textContent = Math.max(state.player, 0) + " credibility";
    els["debate-opp-hp"].textContent = Math.max(state.opp, 0) + " credibility";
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
    els["debate-player-name"].textContent = side === "for" ? "You · Counsel For" : "You · Counsel Against";
    els["debate-opp-name"].textContent = oppSide === "for" ? "Counsel For" : "Counsel Against";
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
      tag.textContent = "Evidence · " + card[0].replace("-", " ").toUpperCase();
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
      say("The Evidence", "Sustained. " + card[2] + " Opposing credibility −22. Read the full case file: " + card[0].toUpperCase() + " below.");
    } else {
      state.opp -= 8;
      state.player -= 10;
      hit(els["debate-player-fig"]);
      say("The Evidence", "Partially relevant, counsel. " + card[2] + " But it does not answer the claim. You −10, opponent −8. The sharper card was “" + best[1] + "”.");
    }
    bars();
    els["debate-choices"].innerHTML = "";
    var link = document.createElement("a");
    link.className = "btn debate-read";
    link.href = "#" + card[0];
    link.textContent = "Read case file " + card[0].toUpperCase();
    els["debate-choices"].appendChild(link);
    state.round += 1;
    els["debate-next"].hidden = false;
    els["debate-next"].textContent =
      (state.round >= ROUNDS || state.player <= 0 || state.opp <= 0) ? "Hear the verdict" : "Next round";
  }
  function finish() {
    els["debate-choices"].innerHTML = "";
    els["debate-next"].hidden = true;
    var diff = state.player - state.opp;
    var title, text;
    if (state.opp <= 0 || diff > 15) {
      title = "Verdict: you win the room";
      text = "Your evidence landed. But the casebook below still grades every claim — including the other side's strongest. Winners read the limits too.";
    } else if (state.player <= 0 || diff < -15) {
      title = "Verdict: opposing counsel wins";
      text = "The other case is stronger than it looks. Scroll down: both sides get their strongest honest arguments, graded by evidence.";
    } else {
      title = "Verdict: shared ground";
      text = "A close debate — which is the honest result. Capability is jagged, effects are uneven, and the net verdict is a value choice. See the five concessions below.";
    }
    say("The Evidence", title + ". Final credibility — you " + Math.max(state.player, 0) + ", opponent " + Math.max(state.opp, 0) + ".");
    els["debate-result-title"].textContent = title;
    els["debate-result-text"].textContent = text;
    els["debate-result"].hidden = false;
    state.result = title + " (" + Math.max(state.player, 0) + "–" + Math.max(state.opp, 0) +
      ") in the AI, For and Against courtroom debate.";
  }
  document.querySelectorAll("[data-debate-side]").forEach(function (b) {
    b.addEventListener("click", function () { start(b.getAttribute("data-debate-side")); });
  });
  els["debate-next"].addEventListener("click", nextRound);
  $("debate-replay").addEventListener("click", function () {
    els["debate-stage"].hidden = true;
    els["debate-start"].hidden = false;
    say("The Evidence", "Court is in session. Choose your side, counsel.");
  });
  els["debate-share"].addEventListener("click", function () {
    var text = (state && state.result) || "AI, For and Against — courtroom debate";
    var done = function () { els["debate-share"].textContent = "Result copied"; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text + " https://ai-for-and-against.thebooleanjulian.dev/#debate").then(done, done);
    } else { done(); }
  });
})();
