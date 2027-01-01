/* Courtroom debate minigame v2 (original homage; no third-party assets).
   Evidence cards are the 18 case files below on this page.
   Flow per round: claim -> proof card -> rebuttal -> their reply -> judge rules. */
(function () {
  "use strict";

  /* ELI5 card titles and punch lines, as on the live page. */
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

  /* MATCH[claimId] = [claim, bestCardId, need, rebuttal, counter, ruling].
     The rebuttal concedes what is true in the claim, then answers it with the
     best card. The counter is the opponent's reply; the ruling weighs both. */
  var MATCH = {
    "against-01": [
      "It sounds sure of itself — and still gets it wrong!",
      "for-01",
      "proof AI still helps when people check its work",
      "True, AI can sound sure and be wrong, so never trust it blindly. But when people use it for clear tasks and check the answer, tests show they finish much faster. A fast helper plus a human check beats no helper.",
      "A check only helps if people really do it. Busy people may copy a neat, wrong answer and spread the mistake faster too.",
      "Both are right: AI is not a truth machine, but checked help can still save real time. Checking is the rule that makes the gain safe."
    ],
    "against-02": [
      "Easy answers today. Weaker brains tomorrow!",
      "for-04",
      "proof AI can teach, not just give answers",
      "True, copying answers teaches little. But a well-made AI tutor asks questions and gives hints step by step, and in a test it taught better than a big class. The tool matters: tutor, not answer machine.",
      "That was a special tutor made by teachers, not the chatbot students open at midnight to finish homework fast.",
      "Both stand: easy answers can weaken learning, yet guided tutoring can strengthen it. How the tool is built changes the result."
    ],
    "against-03": [
      "Young workers lose first jobs first. Who helps them?",
      "for-02",
      "proof beginners can gain skills and ground",
      "True, first jobs are at risk, and that is scary for young workers. But AI also helps beginners most, lifting new workers closer to experts. The answer is AI skills and real first chances, not banning the helper.",
      "Helping beginners already in a job does not create a first job for the person who never gets hired.",
      "Both name something real: beginners gain most inside work, while getting through the door still needs employers and policy to act."
    ],
    "against-04": [
      "It learned from artists who never said yes. Answer that!",
      "for-08",
      "proof AI helps many more people create",
      "True, many artists never said yes, and that is not fair. But AI also lets many more people make songs, stories and art who could not before. More creators is good; taking work without asking still needs fixing, with permission and pay.",
      "More art made from unasked-for work does not repay the artists whose style and years of practice were used.",
      "Both are true at once: creation has widened, and consent has not caught up. New voices do not erase old debts."
    ],
    "against-05": [
      "Power, water, land — AI keeps using more and more!",
      "for-06",
      "proof AI can do big good worth weighing against its cost",
      "True, AI uses lots of power, water and land, and we must count that cost. But AI is also helping design real new medicines now tested on patients. Do not use it for everything; save its power for jobs that truly help, like cures.",
      "A possible cure does not give a free pass to every chatbot, advert and silly picture using the same power.",
      "Both count: the footprint is real, and so is the medical promise. Worth it for high-value uses is not the same as worth it for all uses."
    ],
    "against-06": [
      "A few giant firms hold all the keys!",
      "for-09",
      "proof power can be shared, not locked up",
      "True, a few big firms control the best AI today. But free, open models let schools, small firms and countries run and change AI themselves. That spreads the keys instead of leaving them with giants.",
      "Open models still need costly chips and computers, and the biggest firms can copy the open ideas and stay ahead.",
      "Both are right: power is concentrated now, and open models are a real counterweight — not a complete cure."
    ],
    "against-07": [
      "AI summaries can starve the websites that made the info!",
      "for-07",
      "proof AI can bring knowledge to more people",
      "True, if AI takes the clicks, the websites that made the info may starve. But AI can also explain expert topics in many languages to people who were locked out before. We need links and pay for sources, plus help in your language.",
      "Help in your language still rests on someone else's work. If sources close, the answers get thinner for everyone.",
      "Both matter: wider access is a genuine good, and the sources feeding it must survive. Credit, links and payment decide if both can win."
    ],
    "against-08": [
      "Scams and fake news with AI are already real!",
      "for-03",
      "proof everyday good use is widespread, not only bad use",
      "True, scams and fake news with AI are already real, and they hurt people. But AI is also cheap, spreads fast, and many ordinary people find it useful every day. Fight the scams without pretending the useful part is fake.",
      "Cheap and popular also means cheap and popular for scammers. Wide use can spread harm just as fast as help.",
      "Both scale together: broad usefulness does not cancel broad misuse. The same low cost powers both, so the guards must scale too."
    ],
    "against-09": [
      "Laws protect some people, but many are left out!",
      "for-05",
      "proof waiting also has a human cost",
      "True, laws lag behind and some people are left unprotected. But waiting has a cost too: AI can cut doctors' form-filling so they spend more time with patients. Use it carefully where it helps now, and write the rules faster.",
      "Doctors' notes can contain mistakes, and patients may not know AI wrote them. Fast help without clear rules can still harm.",
      "Both sides protect people in different ways: one from slow rules, one from slow care. Careful use plus faster rules beats choosing only one."
    ],
    "for-01": [
      "Tests prove it: AI helps people get work done faster!",
      "against-01",
      "proof fast answers can still be wrong",
      "True, people finish clear tasks faster with AI. But AI can sound confident and still be wrong, so speed alone is not proof of a good answer. Faster plus checked is good; faster plus blind trust is a trap.",
      "Checking takes time, yet tests still show gains in real work. A tool need not be perfect to be useful.",
      "Both stand: the speed gain is measured, and so is the error risk. The win goes to whoever remembers both."
    ],
    "for-02": [
      "Beginners improve most. AI lifts everyone up!",
      "against-03",
      "proof beginners may lose the first rung of the ladder",
      "True, beginners who have a job gain most from AI. But young workers may lose entry jobs first, so some beginners never get in to gain at all. Lifting workers inside is not the same as opening the door.",
      "Entry jobs change with every new tool, and AI skills can become the new first rung if employers hire for them.",
      "Both are real: AI raises the floor for those inside and can pull up the ladder for those outside. Hiring choices decide which story wins."
    ],
    "for-03": [
      "It is cheap, everyone can get it, and people love it!",
      "against-06",
      "proof cheap access does not mean equal power",
      "True, AI is cheap and spreads fast, so many people can use it. But a few big firms and countries still control the best AI, the chips and the rules. Using the app is not the same as owning the power.",
      "Cheap access still helps a student or small shop today, even if they do not own the giant computer behind it.",
      "Both count: access has widened a lot, and control has not widened as much. Cheap to use is not the same as free to steer."
    ],
    "for-04": [
      "An AI tutor beat a big class. Kids learned more!",
      "against-02",
      "proof easy answers can stop learning",
      "True, a well-made AI tutor can teach better than a big class. But if AI just does the homework, students may learn less. The same tool can be a coach or a copying machine, depending how it is set up.",
      "That is an argument for better tutor design and school rules, not proof that AI teaching itself fails.",
      "Both are supported: guided tutoring helps, answer-giving hurts. Design and rules, not the label AI, decide the lesson."
    ],
    "for-05": [
      "Doctors drown in forms. AI cuts the forms, patients win!",
      "against-09",
      "proof rules and protection lag behind, even in health",
      "True, cutting doctors' paperwork gives them more time for patients. But AI spreads faster than laws that protect people, including patients whose notes AI helps write. Time saved must not come with weaker privacy or no one to blame for errors.",
      "Hospitals can test, audit and supervise these tools now. Waiting for perfect laws keeps doctors buried in forms.",
      "Both protect patients: one from rushed, tired care, one from unguarded systems. Supervised use with clear blame is the middle path."
    ],
    "for-06": [
      "AI-designed drugs are reaching real patients!",
      "against-05",
      "proof new medicines come with a real power and water cost",
      "True, AI is helping design real new drugs now being tested. But AI data centres use lots of power, water and land to do it. A cure is worth a lot, yet we should still ask what it cost the planet and cut the waste.",
      "Compared with years of lab work and failed drugs, AI may save time and resources overall, not only spend them.",
      "Both belong in the ledger: medical promise on one side, footprint on the other. High value can justify a cost; it does not erase it."
    ],
    "for-07": [
      "Expert help in every language, for everyone!",
      "against-07",
      "proof summaries can starve the sources they use",
      "True, AI explaining expert topics in many languages opens doors. But AI summaries can take clicks from the websites that made the info, so those sources may starve. Access today must not kill the source of tomorrow's answers.",
      "Summaries can also send new readers to sources, and translate work to audiences it never reached.",
      "Both flows exist: AI can widen the audience and divert the clicks. Links, credit and pay decide which flow is bigger."
    ],
    "for-08": [
      "More people can now make art, music and stories!",
      "against-04",
      "proof artists often never agreed to train AI",
      "True, with AI help people make more songs, stories and art. But AI learned from artists' work, often without asking them. More creation built on unasked-for work is not fully fair, however joyful the new art is.",
      "Every artist learns from earlier art, and new creators finally get tools once locked behind money and training.",
      "Both are true: the circle of creators grew, and consent from earlier creators lagged. Inspiration is old; mass copying at machine scale is the new part."
    ],
    "for-09": [
      "Free open models stop big firms owning AI!",
      "against-08",
      "proof open models can also be misused",
      "True, free open models stop a few big firms owning it all. But people already use AI for scams and fake news, and open models can be copied by bad actors with no off switch. Sharing power also shares risk.",
      "Closed models are misused too, and openness lets defenders inspect, fix and build safety tools in public.",
      "Both sides defend freedom in different ways: open models against monopoly, limits against misuse. Neither risk cancels the other."
    ]
  };

  var DIFFS = {
    easy: { rounds: 5, wrong: 6, hint: true },
    normal: { rounds: 5, wrong: 10, hint: false },
    hard: { rounds: 7, wrong: 14, hint: false }
  };
  var selectedDiff = "normal";
  var state = null;
  var soundOn = false;
  var audioCtx = null;

  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  ["debate-start", "debate-stage", "debate-dialogue", "debate-speaker", "debate-choices",
   "debate-round", "debate-streak", "debate-sound", "debate-player-bar", "debate-opp-bar",
   "debate-player-hp", "debate-opp-hp", "debate-player-name", "debate-opp-name",
   "debate-objection", "debate-result", "debate-result-title", "debate-result-text",
   "debate-next", "debate-player-fig", "debate-opp-fig", "debate-judge",
   "debate-share", "debate-replay", "debate-camera", "debate-backdrop",
   "debate-particles", "debate-flash", "debate-cutin", "debate-cutin-face", "debate-cutin-word", "debate-judge-face"].forEach(function (id) { els[id] = $(id); });
  if (!els["debate-start"]) return;

  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function cardById(side, id) {
    var found = null;
    CARDS[side].forEach(function (c) { if (c[0] === id) found = c; });
    return found;
  }

  /* Sound: WebAudio beeps, off until the player turns it on. */
  function beep(freq, dur) {
    if (!soundOn) return;
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.resume) audioCtx.resume();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (dur || 0.12));
    } catch (e) { /* sound is decoration; never break the game */ }
  }

  /* Typewriter dialogue; click the box to see the full line at once. */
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

  var POSES = ["is-pointing", "is-thinking", "is-hit", "is-win", "is-lose"];
  function pose(fig, name) {
    if (!fig) return;
    POSES.forEach(function (p) { fig.classList.remove(p); });
    fig.dataset.expression = name ? name.replace("is-", "") : "thinking";
    if (name) {
      void fig.offsetWidth; /* restart the animation */
      fig.classList.add(name);
    }
  }
  function object_(word) {
    var o = els["debate-objection"];
    o.textContent = word;
    o.classList.remove("is-on");
    void o.offsetWidth;
    o.classList.add("is-on");
  }

  var ASSETS = window.DEBATE_ASSETS || {};
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paintAssets() {
    if (els["debate-backdrop"] && ASSETS.court) els["debate-backdrop"].style.backgroundImage = "url(" + ASSETS.court + ")";
    [["debate-player-fig", ASSETS.cyan], ["debate-opp-fig", ASSETS.magenta], ["debate-judge-face", ASSETS.judge]].forEach(function (pair) {
      if (els[pair[0]] && pair[1]) els[pair[0]].style.backgroundImage = "url(" + pair[1] + ")";
    });
  }
  function judgeFace(name) {
    var f = els["debate-judge-face"]; if (!f) return;
    f.dataset.expression = name || "neutral";
  }
  function burst(n) {
    var wrap = els["debate-particles"]; if (!wrap || reduced) return;
    wrap.innerHTML = "";
    for (var i = 0; i < (n || 18); i++) {
      var s = document.createElement("span");
      s.style.left = (8 + Math.random() * 84) + "%";
      s.style.top = (18 + Math.random() * 55) + "%";
      s.style.animationDelay = (Math.random() * 0.18) + "s";
      s.className = i % 3 === 0 ? "is-gold" : (i % 2 ? "is-magenta" : "is-cyan");
      wrap.appendChild(s);
    }
    setTimeout(function () { wrap.innerHTML = ""; }, 1100);
  }
  function cutin(who, word) {
    var c = els["debate-cutin"], face = els["debate-cutin-face"];
    if (!c || !face) return;
    face.style.backgroundImage = "url(" + (who === "judge" ? ASSETS.judge : who === "opp" ? ASSETS.magenta : ASSETS.cyan) + ")";
    face.dataset.expression = who === "judge" ? "ruling" : "pointing";
    face.dataset.who = who;
    els["debate-cutin-word"].textContent = word;
    c.classList.remove("is-on"); void c.offsetWidth; c.classList.add("is-on");
    if (els["debate-flash"]) { els["debate-flash"].classList.remove("is-on"); void els["debate-flash"].offsetWidth; els["debate-flash"].classList.add("is-on"); }
  }
  function scene(name) {
    var stage = els["debate-stage"], cam = els["debate-camera"];
    if (stage) stage.dataset.scene = name;
    if (cam) { cam.className = "debate__camera is-" + name; }
    var court = document.querySelector(".debate__court");
    if (court) court.dataset.scene = name;
  }
  function shake() {
    var court = document.querySelector(".debate__court"); if (!court || reduced) return;
    court.classList.remove("is-shaking"); void court.offsetWidth; court.classList.add("is-shaking");
  }
  paintAssets(); judgeFace("neutral");
  function bars() {
    els["debate-player-bar"].style.transform = "scaleX(" + Math.max(state.player, 0) / 100 + ")";
    els["debate-opp-bar"].style.transform = "scaleX(" + Math.max(state.opp, 0) / 100 + ")";
    els["debate-player-hp"].textContent = Math.max(state.player, 0) + " points";
    els["debate-opp-hp"].textContent = Math.max(state.opp, 0) + " points";
    if (els["debate-streak"]) {
      els["debate-streak"].textContent = state.streak > 0 ? "Streak ×" + state.streak : "";
    }
  }

  function start(side) {
    var oppSide = side === "for" ? "against" : "for";
    var diff = DIFFS[selectedDiff] || DIFFS.normal;
    state = {
      side: side, oppSide: oppSide, diff: diff, diffName: selectedDiff,
      round: 0, player: 100, opp: 100, streak: 0,
      deck: shuffle(CARDS[oppSide].map(function (c) { return c[0]; })).slice(0, diff.rounds),
      phase: "claim", claimId: null, match: null, picked: null, best: null, isBest: false,
      result: null
    };
    els["debate-player-name"].textContent = side === "for" ? "You · For AI" : "You · Against AI";
    els["debate-opp-name"].textContent = oppSide === "for" ? "For AI" : "Against AI";
    els["debate-start"].hidden = true;
    els["debate-result"].hidden = true;
    els["debate-stage"].hidden = false;
    if (els["debate-judge"]) els["debate-judge"].classList.remove("is-ruling");
    scene("intro"); cutin("player", "LET\u2019S GO!"); burst(14);
    bars();
    nextRound();
  }

  function nextRound() {
    if (state.round >= state.diff.rounds || state.player <= 0 || state.opp <= 0) return finish();
    state.phase = "claim";
    state.picked = null;
    state.claimId = state.deck[state.round];
    state.match = MATCH[state.claimId];
    state.best = cardById(state.side, state.match[1]);
    els["debate-round"].textContent = "Round " + (state.round + 1) + " / " + state.diff.rounds;
    els["debate-next"].hidden = true;
    if (els["debate-judge"]) els["debate-judge"].classList.remove("is-ruling");
    scene("claim"); judgeFace("thinking");
    pose(els["debate-opp-fig"], "is-pointing");
    pose(els["debate-player-fig"], "is-thinking");
    say(els["debate-opp-name"].textContent, state.match[0]);

    var others = shuffle(CARDS[state.side].filter(function (c) {
      return c[0] !== state.best[0];
    })).slice(0, 2);
    var choices = shuffle([state.best].concat(others));
    var wrap = els["debate-choices"];
    wrap.innerHTML = "";
    if (state.diff.hint) {
      var hint = document.createElement("p");
      hint.className = "debate__note debate__hint";
      hint.textContent = "Hint: you need " + state.match[2] + ".";
      wrap.appendChild(hint);
    }
    choices.forEach(function (card) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "debate-card";
      b.setAttribute("data-card-id", card[0]);
      if (b.dataset) b.dataset.cardId = card[0];
      var tag = document.createElement("span");
      tag.className = "debate-card__tag";
      tag.textContent = "Proof · " + card[0].replace("-", " ").toUpperCase();
      var title = document.createElement("strong");
      title.textContent = card[1];
      var punch = document.createElement("span");
      punch.className = "debate-card__punch";
      punch.textContent = card[2];
      b.append(tag, title, punch);
      b.addEventListener("click", function () { play(card); });
      wrap.appendChild(b);
    });
    bars();
  }

  function play(card) {
    if (!state || state.phase !== "claim") return;
    state.phase = "rebuttal";
    state.picked = card;
    state.isBest = card[0] === state.best[0];
    scene(state.isBest ? "rebuttal" : "rebuttal-weak"); cutin("player", state.isBest ? "OBJECTION!" : "HOLD ON\u2026"); if (state.isBest) { burst(24); shake(); }
    beep(state.isBest ? 880 : 330, 0.14);
    pose(els["debate-player-fig"], "is-pointing");
    pose(els["debate-opp-fig"], "is-thinking");
    if (state.isBest) {
      say("You", state.match[3]);
    } else {
      say("You", "Um… “" + card[1] + "”. " + card[2] + " So… that answers it, right?");
    }
    els["debate-choices"].innerHTML = "";
    els["debate-next"].hidden = false;
    els["debate-next"].textContent = "Their reply";
  }

  function theirReply() {
    state.phase = "counter"; scene("counter"); judgeFace("thinking");
    pose(els["debate-opp-fig"], "is-pointing");
    pose(els["debate-player-fig"], "is-thinking");
    beep(520, 0.1);
    if (state.isBest) {
      say(els["debate-opp-name"].textContent, state.match[4]);
    } else {
      say(els["debate-opp-name"].textContent,
        "That card, “" + state.picked[1] + "”, is about something else. " +
        "What this claim needed was " + state.match[2] + " — the best proof was “" +
        state.best[1] + "”.");
    }
    els["debate-next"].textContent = "Judge rules";
  }

  function judgeRules() {
    state.phase = "ruling"; scene("ruling"); judgeFace("ruling"); cutin("judge", "ORDER!"); burst(20); shake();
    if (els["debate-judge"]) {
      els["debate-judge"].classList.remove("is-ruling");
      void els["debate-judge"].offsetWidth;
      els["debate-judge"].classList.add("is-ruling");
    }
    var scoreLine;
    if (state.isBest) {
      var bonus = Math.min(12, state.streak * 4);
      var dmg = 18 + bonus;
      state.opp -= dmg;
      state.streak += 1;
      pose(els["debate-opp-fig"], "is-hit");
      pose(els["debate-player-fig"], "is-pointing");
      beep(660, 0.12);
      scoreLine = " Other side −" + dmg + " points" +
        (bonus ? " (18 + " + bonus + " streak bonus)" : "") + ".";
    } else {
      state.player -= state.diff.wrong;
      state.opp -= 4;
      state.streak = 0;
      pose(els["debate-player-fig"], "is-hit");
      pose(els["debate-opp-fig"], "is-pointing");
      beep(220, 0.16);
      scoreLine = " You −" + state.diff.wrong + " points, other side −4.";
    }
    say("The Judge", state.match[5] + scoreLine);
    bars();
    var wrap = els["debate-choices"];
    wrap.innerHTML = "";
    var link = document.createElement("a");
    link.className = "btn debate-read";
    link.href = "#" + state.best[0];
    link.textContent = "Read the full story (" + state.best[0].toUpperCase() + ")";
    wrap.appendChild(link);
    state.round += 1;
    els["debate-next"].hidden = false;
    els["debate-next"].textContent =
      (state.round >= state.diff.rounds || state.player <= 0 || state.opp <= 0)
        ? "See who won" : "Next round";
  }

  function finish() {
    state.phase = "done"; scene("verdict"); judgeFace("verdict"); burst(36);
    els["debate-choices"].innerHTML = "";
    els["debate-next"].hidden = true;
    var diff = state.player - state.opp;
    var title, text;
    if (state.opp <= 0 || diff > 15) {
      title = "You win!";
      text = "Your proof hit home. But read below too — the other side has strong points, and every claim has limits.";
      pose(els["debate-player-fig"], "is-win");
      pose(els["debate-opp-fig"], "is-lose");
      beep(784, 0.18);
    } else if (state.player <= 0 || diff < -15) {
      title = "The other side wins";
      text = "Their case is stronger than it looks. Scroll down to see both sides, with proof for each.";
      pose(els["debate-player-fig"], "is-lose");
      pose(els["debate-opp-fig"], "is-win");
      beep(196, 0.18);
    } else {
      title = "It is a draw — both sides have a point";
      text = "Too close to call — and that is the honest answer. AI helps in some ways, hurts in others. See where both sides agree, below.";
      pose(els["debate-player-fig"], "is-thinking");
      pose(els["debate-opp-fig"], "is-thinking");
      beep(440, 0.14);
    }
    say("The Judge", title + " Final points — you " + Math.max(state.player, 0) +
      ", other side " + Math.max(state.opp, 0) + ".");
    els["debate-result-title"].textContent = title;
    els["debate-result-text"].textContent = text;
    els["debate-result"].hidden = false;
    state.result = title + " (" + Math.max(state.player, 0) + "–" + Math.max(state.opp, 0) +
      ") in the AI courtroom game.";
    bars();
  }

  document.querySelectorAll("[data-debate-diff]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.getAttribute("data-debate-diff");
      if (!DIFFS[name]) return;
      selectedDiff = name;
      document.querySelectorAll("[data-debate-diff]").forEach(function (other) {
        var on = other === b;
        other.setAttribute("aria-pressed", on ? "true" : "false");
        other.classList.toggle("btn--primary", on);
      });
      beep(600, 0.07);
    });
  });
  document.querySelectorAll("[data-debate-side]").forEach(function (b) {
    b.addEventListener("click", function () { start(b.getAttribute("data-debate-side")); });
  });
  els["debate-next"].addEventListener("click", function () {
    if (!state) return;
    if (state.phase === "rebuttal") theirReply();
    else if (state.phase === "counter") judgeRules();
    else if (state.phase === "ruling") nextRound();
  });
  if (els["debate-sound"]) {
    els["debate-sound"].textContent = "Sound: off";
    els["debate-sound"].setAttribute("aria-pressed", "false");
    els["debate-sound"].addEventListener("click", function () {
      soundOn = !soundOn;
      els["debate-sound"].textContent = soundOn ? "Sound: on" : "Sound: off";
      els["debate-sound"].setAttribute("aria-pressed", soundOn ? "true" : "false");
      if (soundOn) beep(880, 0.1);
    });
  }
  if (els["debate-replay"]) {
    els["debate-replay"].addEventListener("click", function () {
      els["debate-stage"].hidden = true;
      els["debate-result"].hidden = true;
      els["debate-start"].hidden = false;
      pose(els["debate-player-fig"], null);
      pose(els["debate-opp-fig"], null);
      if (els["debate-judge"]) els["debate-judge"].classList.remove("is-ruling");
      scene("intro"); judgeFace("neutral"); say("The Judge", "Pick a side to start again.");
    });
  }
  if (els["debate-share"]) {
    els["debate-share"].addEventListener("click", function () {
      var text = ((state && state.result) || "AI courtroom game") +
        " https://ai-for-and-against.thebooleanjulian.dev/#debate";
      var done = function () { els["debate-share"].textContent = "Copied!"; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else { done(); }
    });
  }
})();
