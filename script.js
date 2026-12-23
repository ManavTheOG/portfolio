/* ======================================================================
   script.js — the extras. The page works without this file (it just
   looks calmer). Here is everything it adds, in order:

     1.  A "js" marker so CSS knows JavaScript is running
     2.  The swap button (yin <-> yang), also the Y key and clicking the symbol
     3.  The black/white split follows your cursor
     4.  One scroll function: progress line, symbol rotation, timeline drawing
     5.  The cursor (a small spinning yin-yang)
     6.  The particle field in the hero
     7.  Things fade in as you scroll to them
     8.  "You are here" label in the top bar
     9.  Crosshair coordinates on project previews
     10. Guitar strings play a note when clicked
     11. A little clock in the footer
   12. THE FIRST FRAME: the opening sequence (a self-contained function at the end)
   ====================================================================== */

var root = document.documentElement;
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var finePointer = window.matchMedia("(pointer: fine)").matches;


/* 1. Tell CSS that JavaScript is available */
root.classList.add("js");


/* 2. SWAP YIN AND YANG
      Adds or removes class="swapped" on <html>. style.css swaps the two
      colours when that class is present. localStorage remembers your choice;
      try/catch because some browsers block it. */
var flipButton = document.querySelector(".flip");

try {
  if (localStorage.getItem("flip") === "1") {
    root.classList.add("swapped");
    flipButton.setAttribute("aria-pressed", "true");
  }
} catch (error) { /* storage blocked: no problem */ }

function swap() {
  var isSwapped = root.classList.toggle("swapped");
  flipButton.setAttribute("aria-pressed", isSwapped);
  try { localStorage.setItem("flip", isSwapped ? "1" : "0"); } catch (error) {}
}

flipButton.addEventListener("click", swap);

/* clicking the big symbol in the hero does the same thing */
var symbol = document.querySelector(".taiji-box");
if (symbol) { symbol.addEventListener("click", swap); }

/* and so does pressing the Y key (but not while typing in a form) */
document.addEventListener("keydown", function (event) {
  var typing = /input|textarea|select/i.test(event.target.tagName);
  if (event.key.toLowerCase() === "y" && !typing && !event.metaKey && !event.ctrlKey && !event.altKey && !root.classList.contains("intro-on")) {
    swap();
  }
});


/* 3. THE SPLIT FOLLOWS YOUR CURSOR
      --split is a CSS variable (a percentage). The hero and the footer use it
      to decide where black turns to white. Each frame we move it 8% of the
      way towards the cursor, which gives a soft, eased glide. */
var currentSplit = 50;
var targetSplit = 50;
var gliding = false;

function glide() {
  currentSplit += (targetSplit - currentSplit) * 0.08;
  root.style.setProperty("--split", currentSplit.toFixed(2) + "%");
  if (Math.abs(targetSplit - currentSplit) > 0.05) {
    requestAnimationFrame(glide);       /* keep going until we arrive */
  } else {
    gliding = false;
  }
}

if (!reduceMotion) {
  window.addEventListener("pointermove", function (event) {
    if (root.classList.contains("intro-on")) { return; }           /* the opening sequence owns the split */
    targetSplit = 20 + (event.clientX / window.innerWidth) * 60;   /* stay between 20% and 80% */
    if (!gliding) { gliding = true; requestAnimationFrame(glide); }
  });
}


/* 3b. ON A PHONE there is no cursor, so the black/white seam sways gently
       as you scroll, and jumps to where you tap. */
if (!finePointer && !reduceMotion) {
  window.addEventListener("scroll", function () {
    if (root.classList.contains("intro-on")) { return; }
    targetSplit = 50 + Math.sin(window.scrollY / 380) * 24;
    if (!gliding) { gliding = true; requestAnimationFrame(glide); }
  }, { passive: true });
}


/* 4. ONE SCROLL FUNCTION
      Scroll events fire very often, so we only do the work once per frame
      (requestAnimationFrame) instead of on every single event. */
var timeline = document.querySelector(".timeline");
var scrollQueued = false;

function onScrollFrame() {
  scrollQueued = false;

  /* progress line: fills as you scroll, but never quite reaches 100% */
  var maxScroll = root.scrollHeight - window.innerHeight;
  var progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  root.style.setProperty("--p", Math.min(progress, 0.985).toFixed(4));

  /* the hero symbol turns as you scroll */
  if (symbol && !reduceMotion) {
    symbol.style.setProperty("--rot", (window.scrollY * 0.18) + "deg");
  }

  /* the journey line draws itself, and chapters you have passed fill in */
  if (timeline) {
    var box = timeline.getBoundingClientRect();
    var drawn = (window.innerHeight * 0.6 - box.top) / box.height;
    timeline.style.setProperty("--draw", Math.max(0, Math.min(1, drawn)).toFixed(3));
    timeline.querySelectorAll("li").forEach(function (item) {
      item.classList.toggle("reached", item.getBoundingClientRect().top < window.innerHeight * 0.6);
    });
  }
}

function queueScroll() {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScrollFrame); }
}
window.addEventListener("scroll", queueScroll, { passive: true });
window.addEventListener("resize", queueScroll);
queueScroll();


/* 5. THE CURSOR
      The normal arrow is hidden. This half-filled circle IS the pointer: it
      eases towards the mouse, spins as you move, grows over anything
      clickable and shows a tiny word saying what a click will do.
      Only on devices with a real mouse. */
var ring = document.querySelector(".ring");
var ringTag = document.querySelector(".ring-tag");

if (ring && finePointer && !reduceMotion) {
  var ringX = -100, ringY = -100, aimX = -100, aimY = -100, spin = 0, lastX = 0, ringMoving = false;
  var labels = [
    [".film-skip", "skip"], [".index-swap, .flip, .taiji-box", "swap"], [".string", "pluck"],
    [".menu-link", "index"], [".index-close", "close"], [".index-list a", "go"],
    [".replay", "replay"], [".foot-word, .foot-id", "top"], ["summary", "toggle"], ["a, button", "open"]
  ];

  function followPointer() {
    ringX += (aimX - ringX) * 0.38;
    ringY += (aimY - ringY) * 0.38;
    /* Position and rotation use their own properties (translate / rotate), and the
       press-shrink uses "scale" in the CSS. They are separate, so scaling the ring can
       never move it. (Before, scale was applied outside a single transform and
       shrank the coordinates, which made the ring jump on every click.) */
    ring.style.translate = ringX + "px " + ringY + "px";
    ring.style.rotate = spin + "deg";
    if (ringTag) { ringTag.style.transform = "translate3d(" + (ringX + 18) + "px," + (ringY + 14) + "px,0)"; }
    if (Math.abs(aimX - ringX) > 0.1 || Math.abs(aimY - ringY) > 0.1) {
      requestAnimationFrame(followPointer);
    } else {
      ringMoving = false;
    }
  }

  window.addEventListener("pointermove", function (event) {
    aimX = event.clientX;
    aimY = event.clientY;
    spin += (event.clientX - lastX) * 0.6;
    lastX = event.clientX;
    ring.style.opacity = 1;
    document.documentElement.classList.add("has-ring");   /* only now hide the real cursor */
    if (!ringMoving) { ringMoving = true; requestAnimationFrame(followPointer); }
  });

  document.addEventListener("pointerover", function (event) {
    var clickable = event.target.closest("a, summary, button, .string, .taiji-box");
    ring.classList.toggle("big", Boolean(clickable));
    var word = "";
    if (clickable) {
      for (var i = 0; i < labels.length; i++) {
        if (event.target.closest(labels[i][0])) { word = labels[i][1]; break; }
      }
    }
    if (ringTag) {
      ringTag.textContent = word;
      ringTag.style.opacity = word ? 1 : 0;
    }
  });

  document.addEventListener("pointerdown", function () { ring.classList.add("press"); });
  document.addEventListener("pointerup", function () { ring.classList.remove("press"); });
  document.addEventListener("pointerleave", function () {
    ring.style.opacity = 0;
    if (ringTag) { ringTag.style.opacity = 0; }
  });
}


/* 5b. THE INDEX MENU
      Opens as a circle growing out of the Index button. Closes with Esc,
      the Close link, or by choosing a section. */
var menuLink = document.querySelector(".menu-link");
var indexNav = document.getElementById("index");
var pageParts = document.querySelectorAll("header, main, footer");

function setMenu(open) {
  if (!indexNav || !menuLink) { return; }
  if (open) {
    if (document.documentElement.classList.contains("intro-on")) { return; }
    var box = menuLink.getBoundingClientRect();
    indexNav.style.setProperty("--ox", (box.left + box.width / 2) + "px");
    indexNav.style.setProperty("--oy", (box.top + box.height / 2) + "px");
  }
  indexNav.classList.toggle("open", open);
  document.documentElement.classList.toggle("menu-open", open);
  menuLink.setAttribute("aria-expanded", open ? "true" : "false");
  pageParts.forEach(function (part) {
    if (open) { part.setAttribute("inert", ""); } else { part.removeAttribute("inert"); }
  });
  /* the Index button lives inside the header, which is inert while open - the
     menu has its own close link, so that is fine */
  if (open) {
    var first = indexNav.querySelector(".index-list a");
    if (first) { first.focus({ preventScroll: true }); }
  } else {
    menuLink.focus({ preventScroll: true });
  }
}

if (indexNav && menuLink) {
  if (location.hash === "#index") { history.replaceState(null, "", location.pathname); }

  menuLink.addEventListener("click", function (event) {
    event.preventDefault();
    setMenu(!indexNav.classList.contains("open"));
  });

  indexNav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      var id = link.getAttribute("href").slice(1);
      setMenu(false);
      var target = id === "top" ? document.documentElement : document.getElementById(id);
      if (target) { target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }); }
    });
  });

  var indexSwap = indexNav.querySelector(".index-swap");
  if (indexSwap) { indexSwap.addEventListener("click", function () { swap(); }); }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && indexNav.classList.contains("open")) { setMenu(false); }
  });
}


/* 6. THE PARTICLE FIELD
      About a hundred dots drift along an invisible "flow" made from sine
      waves. They steer around your cursor. Each frame we fade the old drawing
      a little (destination-out) so every dot leaves a short trail.
      The canvas is difference-blended in CSS, so it flips colour at the split.
      It only runs while the hero is on screen. */
var field = document.querySelector(".field");

if (field && !reduceMotion) {
  var pen = field.getContext("2d");
  var fieldW = 0, fieldH = 0, dots = [], mouse = { x: -999, y: -999 };
  var fieldVisible = true, fieldRunning = false, clock = 0;
  var fieldHold = root.classList.contains("intro-on");   /* wait while the opening sequence plays */

  function sizeField() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    fieldW = field.clientWidth;
    fieldH = field.clientHeight;
    field.width = fieldW * ratio;
    field.height = fieldH * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    var count = Math.round(Math.min(130, Math.max(45, fieldW * fieldH / 14000)));
    dots = [];
    for (var i = 0; i < count; i++) {
      dots.push({
        x: Math.random() * fieldW,
        y: Math.random() * fieldH,
        r: 0.8 + Math.random() * 1.8,
        speed: 0.35 + Math.random() * 0.7
      });
    }
  }

  function drawField() {
    fieldRunning = false;
    if (!fieldVisible || fieldHold) { return; }  /* hero is off screen, or the intro is playing: stop until it is time */
    clock += 0.004;

    pen.globalCompositeOperation = "destination-out";
    pen.fillStyle = "rgba(0, 0, 0, 0.13)";
    pen.fillRect(0, 0, fieldW, fieldH);
    pen.globalCompositeOperation = "source-over";
    pen.fillStyle = "#ebe7dc";
    pen.globalAlpha = 0.75;

    dots.forEach(function (dot) {
      var angle = Math.sin(dot.x * 0.004 + clock * 6) * Math.cos(dot.y * 0.005 - clock * 5) * Math.PI * 2;
      dot.x += Math.cos(angle) * dot.speed;
      dot.y += Math.sin(angle) * dot.speed;

      var dx = dot.x - mouse.x, dy = dot.y - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 150 && dist > 0.1) {            /* push away from the cursor */
        var push = (150 - dist) / 150 * 2.2;
        dot.x += dx / dist * push;
        dot.y += dy / dist * push;
      }

      if (dot.x < -10) { dot.x = fieldW + 10; }  /* wrap around the edges */
      if (dot.x > fieldW + 10) { dot.x = -10; }
      if (dot.y < -10) { dot.y = fieldH + 10; }
      if (dot.y > fieldH + 10) { dot.y = -10; }

      pen.beginPath();
      pen.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
      pen.fill();
    });
    pen.globalAlpha = 1;

    fieldRunning = true;
    requestAnimationFrame(drawField);
  }

  sizeField();
  window.addEventListener("resize", sizeField);
  field.parentElement.addEventListener("pointermove", function (event) {
    var area = field.getBoundingClientRect();
    mouse.x = event.clientX - area.left;
    mouse.y = event.clientY - area.top;
  });
  field.parentElement.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      fieldVisible = entries[0].isIntersecting;
      if (fieldVisible && !fieldRunning && !fieldHold) { fieldRunning = true; requestAnimationFrame(drawField); }
    }).observe(field);
  }
  /* the opening sequence tells us when to start (and stop) */
  document.addEventListener("intro-start", function () { fieldHold = true; });
  document.addEventListener("intro-reveal", function () {
    fieldHold = false;
    if (fieldVisible && !fieldRunning) { fieldRunning = true; requestAnimationFrame(drawField); }
  });
  if (!fieldHold) {
    fieldRunning = true;
    requestAnimationFrame(drawField);
  }
}


/* 7. FADE IN ON SCROLL
      We give these things the class "reveal" (hidden, slightly low). When
      one scrolls into view we add "in" and CSS slides it into place. Things
      in the same row get a small delay each (--i) so they arrive in order. */
var revealList = [
  ".section-label", ".section-intro", ".cliche", ".lede", ".about-body > *",
  ".duality-title", ".duality-grid", ".duality-note",
  ".explore details", ".proj", ".group-head", ".work-index", ".timeline li",
  ".beyond-title", ".strings", ".beyond-list li",
  ".now-grid > div", ".contact-title", ".contact-copy", ".contact-links li"
].join(",");

if (!reduceMotion && "IntersectionObserver" in window) {
  var revealer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });

  document.querySelectorAll(revealList).forEach(function (element) {
    var place = Array.prototype.indexOf.call(element.parentNode.children, element);
    element.style.setProperty("--i", Math.min(place, 4));
    element.classList.add("reveal");
    revealer.observe(element);
  });
}


/* 8. "YOU ARE HERE"
      Reads the names from the Index menu and shows the current one
      in the top bar. */
var here = document.querySelector(".here");
var names = {};
document.querySelectorAll(".index-list a").forEach(function (link) {
  var t = link.querySelector(".t");
  names[link.getAttribute("href").slice(1)] = t ? t.textContent : link.textContent;
});

if (here && "IntersectionObserver" in window) {
  var tracker = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting && names[entry.target.id]) {
        here.textContent = names[entry.target.id];
        document.querySelectorAll(".index-list a").forEach(function (l) {
          l.setAttribute("aria-current", l.getAttribute("href") === "#" + entry.target.id ? "true" : "false");
        });
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });     /* a thin line across the middle of the screen */

  document.querySelectorAll("main section[id]").forEach(function (section) {
    tracker.observe(section);
  });
}


/* 9. PROJECT PREVIEWS: crosshair + coordinates (like a design tool) */
document.querySelectorAll(".preview").forEach(function (box) {
  var note = box.querySelector(".preview-note");
  var original = note.textContent;

  box.addEventListener("pointermove", function (event) {
    var area = box.getBoundingClientRect();
    var x = Math.round(event.clientX - area.left);
    var y = Math.round(event.clientY - area.top);
    box.style.setProperty("--mx", x + "px");
    box.style.setProperty("--my", y + "px");
    note.textContent = "x " + x + "   y " + y;
    box.classList.add("aim");
  });
  box.addEventListener("pointerleave", function () {
    note.textContent = original;
    box.classList.remove("aim");
  });
});


/* 10. GUITAR STRINGS — a very simple "plucked string" sound.
       Start with a burst of noise, then repeatedly average neighbouring
       samples. That smooths it into a decaying, string-like tone. */
var audio;

function playNote(frequency) {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === "suspended") { audio.resume(); }

  var rate = audio.sampleRate;
  var length = Math.floor(rate * 1.8);
  var buffer = audio.createBuffer(1, length, rate);
  var data = buffer.getChannelData(0);
  var period = Math.round(rate / frequency);

  for (var i = 0; i < period; i++) { data[i] = Math.random() * 2 - 1; }
  for (var j = period; j < length; j++) {
    data[j] = (data[j - period] + data[j - period + 1]) * 0.498;
  }

  var source = audio.createBufferSource();
  var volume = audio.createGain();
  volume.gain.value = 0.35;
  source.buffer = buffer;
  source.connect(volume);
  volume.connect(audio.destination);
  source.start();
}

function pluck(string) {
  string.classList.remove("plucked");
  void string.offsetWidth;                 /* a tiny trick so the wobble can replay */
  string.classList.add("plucked");
  setTimeout(function () { string.classList.remove("plucked"); }, 950);
  playNote(parseFloat(string.dataset.freq));
}

document.querySelectorAll(".string").forEach(function (string) {
  string.setAttribute("tabindex", "0");    /* so the keyboard can reach it */
  string.setAttribute("role", "button");
  string.addEventListener("click", function () { pluck(string); });
  string.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); pluck(string); }
  });
});


/* 11. FOOTER CLOCK: the visitor's own local time. No internet needed. */
var clockText = document.querySelector(".clock");

function tickClock() {
  if (clockText) {
    clockText.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}
tickClock();
setInterval(tickClock, 15000);



/* 12. THE FIRST FRAME — the opening sequence
       Everything lives inside this one function, so nothing leaks out.

       HOW IT WORKS: there is one clock, t, in seconds. Every frame we ask
       "what should things look like at time t?" (the render function) and set
       the styles. No timers or chained animations, so skipping, replaying
       and testing are all simple.

       THE STORY (in seconds):
         0.0 - 1.2   1  The darkness   a hairline grows, tiny text, grain
         1.2 - 3.1   2  The formation  two halves converge into the symbol
         3.1 - 5.3   3  The reveal     white sweeps across, the name rises,
                                       black sweeps back to the middle seam
         5.3 - 6.7   4  The identity   the tagline, one slow turn of the symbol
         6.7 - 7.9   5  The handoff    the film opens from the middle seam outwards
                                       and the real homepage is revealed behind it

       THE TRICK: the name, tagline and symbol are copied from the real hero
       and placed on exactly the same spot. The last frame of the film is
       therefore identical to the first frame of the site. */
(function () {
  "use strict";

  var film = document.querySelector(".film");
  if (!film) { return; }

  var SEEN_KEY = "manav-intro-seen";
  var DOORS_AT = 6.75;         /* the film begins to open from the middle seam */
  var END_AT = 7.9;            /* the film is over */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var replayButton = document.querySelector(".replay");
  var skipButton = film.querySelector(".film-skip");
  var guarded = document.querySelectorAll(".topbar, main, footer");   /* made inert while the film plays */

  function find(selector) { return film.querySelector(selector); }
  var parts = {
    wash: find(".film-wash"), ink: find(".film-ink"), bg: find(".film-bg"),
    stage: find(".film-stage"), seamL: find(".film-seam.l"), seamR: find(".film-seam.r"),
    line: find(".film-line"), edge: find(".film-edge"),
    marks: film.querySelectorAll(".film-mark"),
    meta: find(".film-meta-tl"), clockText: find(".film-tc"), slate: find(".film-slate"),
    grain: find(".film-grain"), pulse: find(".film-pulse"), type: find(".film-type"),
    symbol: find(".film-symbol"), turn: find(".sym-rot"),
    yang: find(".sym-yang"), yin: find(".sym-yin"), ring: find(".sym-ring"),
    lobeTop: find(".sym-lobe-top"), lobeBottom: find(".sym-lobe-bot"),
    dotBottom: find(".sym-dot-bot"), dotTop: find(".sym-dot-top")
  };

  var scenes = [
    [0, "01 — The darkness"], [1.2, "02 — The formation"], [3.1, "03 — The reveal"],
    [5.3, "04 — The identity"], [DOORS_AT, "05 — The first frame"]
  ];

  /* ---------- tiny helpers ---------- */
  function seg(t, a, b) { var p = (t - a) / (b - a); return p < 0 ? 0 : p > 1 ? 1 : p; }   /* 0 before a, 1 after b */
  var ease = {
    outCubic: function (p) { return 1 - Math.pow(1 - p, 3); },
    outQuart: function (p) { return 1 - Math.pow(1 - p, 4); },
    outBack: function (p) { var c = 1.4; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    inOutCubic: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
    inOutQuart: function (p) { return p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2; }
  };
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* ---------- state ---------- */
  var running = false, leaving = false, wasReplay = false;
  var raf = 0, startTime = 0;
  var W = 0, H = 0, cx = 0, cy = 0, symbolStart = 0, heroX = 0, heroY = 0, heroSize = 0;
  var nameClone = null, tagClone = null, nameLines = [], tagParts = [];
  var sceneIndex = -1, lastFrameNumber = -1, doorsShown = false, nameSettled = false, tagSettled = false;
  var pulseAt = null;

  /* ---------- measuring the real hero ---------- */
  function measure() {
    W = film.clientWidth;
    H = film.clientHeight;
    cx = W / 2;
    cy = H / 2;
    symbolStart = Math.min(Math.min(W, H) * 0.52, 460);          /* diameter of the big symbol */

    var box = document.querySelector(".taiji-box");
    if (box) {
      var r = box.getBoundingClientRect();
      heroX = r.left + r.width / 2;
      heroY = r.top + r.height / 2;
      heroSize = r.width;
    }
    if (nameClone) { place(nameClone, document.querySelector(".hero .name")); }
    if (tagClone) { place(tagClone, document.querySelector(".hero .tagline"), true); }
  }

  function place(clone, source, setWidth) {
    var r = source.getBoundingClientRect();
    clone.style.left = r.left + "px";
    clone.style.top = r.top + "px";
    if (setWidth) { clone.style.width = r.width + "px"; }
  }

  /* Copy the hero's name and tagline into the film. Same classes = same look. */
  function makeClones() {
    var heroName = document.querySelector(".hero .name");
    var heroTag = document.querySelector(".hero .tagline");
    if (!heroName || !heroTag) { return; }

    nameClone = heroName.cloneNode(true);
    nameClone.removeAttribute("aria-label");
    nameClone.classList.add("film-name");
    nameLines = [];
    Array.prototype.forEach.call(nameClone.children, function (line) {
      var text = line.textContent;
      var inner = document.createElement("span");
      inner.className = "in";
      inner.textContent = text;
      line.textContent = "";
      line.classList.add("line");
      line.appendChild(inner);
      nameLines.push({ line: line, inner: inner });
    });

    tagClone = heroTag.cloneNode(false);
    tagClone.className = heroTag.className;
    var first = document.createElement("span");
    first.textContent = "A work in progress. ";
    var second = heroTag.querySelector("em").cloneNode(true);
    tagClone.appendChild(first);
    tagClone.appendChild(second);
    tagParts = [first, second];

    parts.type.appendChild(nameClone);
    parts.type.appendChild(tagClone);
    measure();
    render(currentTime());
  }

  function currentTime() { return (performance.now() - startTime) / 1000; }

  /* ---------- the one function that decides what everything looks like at time t ---------- */
  function render(t) {
    var fade;

    /* ===== Scene 1: the darkness ===== */
    parts.grain.style.opacity = (0.085 * seg(t, 0.15, 0.9) * (1 - seg(t, 6.4, 7.1))).toFixed(3);
    parts.line.style.transform = "scaleY(" + ease.inOutCubic(seg(t, 0.3, 1.1)).toFixed(4) + ")";
    parts.line.style.opacity = t >= DOORS_AT ? 0 : (1 - seg(t, 5.3, 6.0)).toFixed(3);

    fade = ease.outCubic(seg(t, 0.6, 1.25)) * (1 - seg(t, 6.3, 6.7));
    for (var m = 0; m < parts.marks.length; m++) { parts.marks[m].style.opacity = fade.toFixed(3); }

    var metaIn = ease.outCubic(seg(t, 0.7, 1.4));
    parts.meta.style.opacity = (metaIn * (1 - seg(t, 6.3, 6.7))).toFixed(3);
    parts.meta.style.transform = "translateY(" + ((1 - metaIn) * 8).toFixed(2) + "px)";

    /* a timecode that counts frames at 24 per second */
    var chromeOut = 1 - seg(t, 6.3, 6.7);
    parts.clockText.style.opacity = (seg(t, 0.2, 0.7) * chromeOut).toFixed(3);
    parts.slate.style.opacity = (seg(t, 0.8, 1.3) * chromeOut).toFixed(3);
    var frameNumber = Math.floor(t * 24);
    if (frameNumber !== lastFrameNumber) {
      lastFrameNumber = frameNumber;
      parts.clockText.textContent = "00:" + pad(Math.floor(t) % 60) + ":" + pad(frameNumber % 24);
    }
    var scene = 0;
    for (var s = 0; s < scenes.length; s++) { if (t >= scenes[s][0]) { scene = s; } }
    if (scene !== sceneIndex) { sceneIndex = scene; parts.slate.textContent = scenes[scene][1]; }

    /* ===== Scene 2: the formation. Two halves converge, then lobes and dots grow. ===== */
    var halves = ease.outQuart(seg(t, 1.25, 2.35));
    var halvesFade = seg(t, 1.25, 1.65);
    parts.yang.style.opacity = halvesFade;
    parts.yin.style.opacity = halvesFade;
    parts.yang.setAttribute("transform", "translate(" + (-(1 - halves) * 110).toFixed(2) + " " + (-(1 - halves) * 70).toFixed(2) + ") rotate(" + (-(1 - halves) * 160).toFixed(2) + ")");
    parts.yin.setAttribute("transform", "translate(" + ((1 - halves) * 110).toFixed(2) + " " + ((1 - halves) * 70).toFixed(2) + ") rotate(" + ((1 - halves) * 160).toFixed(2) + ")");

    parts.ring.style.opacity = t < 2.1 ? 0 : 1;          /* hidden until it starts drawing, so no stray dot shows */
    parts.dotTop.style.opacity = t < 2.95 ? 0 : 1;
    parts.ring.style.strokeDashoffset = ((1 - ease.inOutCubic(seg(t, 2.1, 2.75))) * 100).toFixed(2);
    parts.lobeTop.style.transform = "scale(" + ease.outCubic(seg(t, 2.3, 2.9)).toFixed(4) + ")";
    parts.lobeBottom.style.transform = "scale(" + ease.outCubic(seg(t, 2.45, 3.05)).toFixed(4) + ")";
    parts.dotBottom.style.transform = "scale(" + ease.outBack(seg(t, 2.9, 3.25)).toFixed(4) + ")";
    parts.dotTop.style.strokeDashoffset = ((1 - ease.inOutCubic(seg(t, 2.95, 3.6))) * 100).toFixed(2);   /* the unfinished dot: only an outline, forever */

    /* the whole symbol: a settling turn at the start, one slow full turn near the end */
    var angle = -50 * (1 - ease.outCubic(seg(t, 1.25, 3.3))) + 360 * ease.inOutCubic(seg(t, 5.4, 6.8));
    parts.turn.setAttribute("transform", "rotate(" + angle.toFixed(3) + ")");

    /* where the symbol sits: centre of the screen, then up to the hero's symbol spot */
    var travel = ease.inOutCubic(seg(t, 3.7, 4.9));
    var size = symbolStart + (heroSize - symbolStart) * travel;
    var x = cx + (heroX - cx) * travel;
    var y = cy + (heroY - cy) * travel;
    parts.symbol.style.transform = "translate(" + (x - 100).toFixed(2) + "px," + (y - 100).toFixed(2) + "px) scale(" + (size / 120).toFixed(5) + ")";

    /* a single ripple leaves the unfinished dot */
    if (t >= 3.45 && pulseAt === null) {
      pulseAt = { x: cx, y: cy - 30 * (symbolStart / 120) };
      parts.pulse.style.left = pulseAt.x + "px";
      parts.pulse.style.top = pulseAt.y + "px";
    }
    if (pulseAt) {
      var ripple = ease.outCubic(seg(t, 3.45, 4.6));
      var d = 40 + ripple * Math.max(W, H) * 1.5;
      parts.pulse.style.width = d.toFixed(1) + "px";
      parts.pulse.style.height = d.toFixed(1) + "px";
      parts.pulse.style.marginLeft = parts.pulse.style.marginTop = (-d / 2).toFixed(1) + "px";
      parts.pulse.style.opacity = (0.5 * (1 - ripple) * (t < 4.6 ? 1 : 0)).toFixed(3);
    }

    /* ===== Scene 3: the reveal. White sweeps across, black returns to the middle. ===== */
    var sweepOne = ease.inOutQuart(seg(t, 3.15, 3.95));
    var sweepTwo = ease.inOutQuart(seg(t, 4.55, 5.25));
    parts.wash.style.clipPath = "inset(0 " + (100 - sweepOne * 100).toFixed(3) + "% 0 0)";
    parts.ink.style.clipPath = "inset(0 " + (100 - sweepTwo * 50).toFixed(3) + "% 0 0)";
    if (t >= 3.15 && t < 3.95) { parts.edge.style.opacity = 1; parts.edge.style.left = (sweepOne * 100).toFixed(3) + "%"; }
    else if (t >= 4.55 && t < 5.25) { parts.edge.style.opacity = 1; parts.edge.style.left = (sweepTwo * 50).toFixed(3) + "%"; }
    else { parts.edge.style.opacity = 0; }

    if (!nameClone && t >= 3.0) { makeClones(); }

    if (nameClone) {
      var overall = ease.outCubic(seg(t, 4.0, 5.4));
      for (var n = 0; n < nameLines.length; n++) {
        var start = 4.0 + n * 0.2;
        var p = ease.outQuart(seg(t, start, start + 0.9));
        nameLines[n].line.style.setProperty("--m", (-12 + p * 112).toFixed(2) + "%");
        nameLines[n].inner.style.transform = p >= 1 ? "" : "translateY(" + ((1 - p) * 108).toFixed(2) + "%)";
      }
      if (t >= 5.4) {
        if (!nameSettled) {                       /* settle on the exact resting state of the hero */
          nameSettled = true;
          nameLines.forEach(function (item) { item.line.classList.add("done"); item.inner.style.transform = ""; });
          nameClone.style.transform = "";
        }
      } else {
        nameClone.style.transform = "scale(" + (1.035 - 0.035 * overall).toFixed(5) + ")";
      }

      /* ===== Scene 4: the identity. "A work in progress." then "By design." ===== */
      var partOne = ease.outCubic(seg(t, 5.3, 5.95));
      var partTwo = ease.outCubic(seg(t, 5.75, 6.4));
      if (t >= 6.4) {
        if (!tagSettled) { tagSettled = true; tagParts[0].style.clipPath = tagParts[1].style.clipPath = "none"; }
      } else {
        tagParts[0].style.clipPath = "inset(-0.2em " + ((1 - partOne) * 100).toFixed(2) + "% -0.2em 0)";
        tagParts[1].style.clipPath = "inset(-0.2em " + ((1 - partTwo) * 100).toFixed(2) + "% -0.2em 0)";
      }
    }

    /* ===== Scene 5: the handoff. A gap opens from the middle seam outwards. Inside the
       gap the film is masked away, and the real homepage (identical, plus its particles,
       labels and top bar) is what you see. Two hairlines ride the edges of the gap. ===== */
    if (t >= DOORS_AT) {
      if (!doorsShown) {
        doorsShown = true;
        parts.edge.style.opacity = 0;
        parts.seamL.style.opacity = parts.seamR.style.opacity = 1;
        document.dispatchEvent(new Event("intro-reveal"));      /* wakes the particle field */
      }
      var open = ease.inOutQuart(seg(t, DOORS_AT, 7.85));
      var left = (50 - open * 50).toFixed(3) + "%";
      var right = (50 + open * 50).toFixed(3) + "%";
      parts.stage.style.setProperty("--l", left);
      parts.stage.style.setProperty("--r", right);
      parts.seamL.style.left = left;
      parts.seamR.style.left = right;
    }
  }

  /* ---------- running it ---------- */
  function frame() {
    try {
      var t = currentTime();
      if (t >= END_AT) { render(END_AT); finish(); return; }
      render(t);
      raf = requestAnimationFrame(frame);
    } catch (error) {
      finish();          /* if anything goes wrong, never trap the visitor: show the site */
    }
  }

  function setInert(on) {
    Array.prototype.forEach.call(guarded, function (el) {
      if (on) { el.setAttribute("inert", ""); } else { el.removeAttribute("inert"); }
    });
  }

  function onKey(event) { if (event.key === "Escape") { skip(); } }
  function onResize() { measure(); }

  function start(replay) {
    if (running) { return; }
    running = true;
    leaving = false;
    wasReplay = Boolean(replay);
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (error) {}

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    root.classList.add("intro-on", "intro-run", "intro-lock");
    setInert(true);
    document.dispatchEvent(new Event("intro-start"));

    /* restart the hero's own symbol so it is at 0 degrees, like the film's */
    var heroSymbol = document.querySelector(".taiji");
    if (heroSymbol) { heroSymbol.style.animation = "none"; void heroSymbol.offsetWidth; heroSymbol.style.animation = ""; }

    nameClone = tagClone = null;
    sceneIndex = lastFrameNumber = -1;
    doorsShown = nameSettled = tagSettled = false;
    pulseAt = null;

    startTime = performance.now();
    measure();
    render(0);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.addEventListener) { document.fonts.addEventListener("loadingdone", onResize); }
    raf = requestAnimationFrame(frame);
  }

  /* Skip: give the page back at once and fade the film away. */
  function skip() {
    if (!running || leaving) { return; }
    leaving = true;
    cancelAnimationFrame(raf);
    root.classList.remove("intro-lock");
    setInert(false);
    document.dispatchEvent(new Event("intro-reveal"));
    film.style.pointerEvents = "none";
    var fadeOut = film.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-out", fill: "forwards" });
    fadeOut.onfinish = finish;
    setTimeout(finish, 800);            /* belt and braces */
  }

  /* Finish: remove everything the film changed, so no overlay or style remains. */
  function finish() {
    if (!running) { return; }
    running = false;
    leaving = false;
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("resize", onResize);
    if (document.fonts && document.fonts.removeEventListener) { document.fonts.removeEventListener("loadingdone", onResize); }

    film.getAnimations().forEach(function (a) { a.cancel(); });
    if (nameClone) { nameClone.remove(); }
    if (tagClone) { tagClone.remove(); }
    nameClone = tagClone = null;
    film.removeAttribute("style");
    Array.prototype.forEach.call(film.querySelectorAll("[style]"), function (el) { el.removeAttribute("style"); });
    [parts.yang, parts.yin].forEach(function (el) { el.removeAttribute("transform"); });
    parts.turn.removeAttribute("transform");
    parts.slate.textContent = "";

    root.classList.remove("intro-on", "intro-run", "intro-lock");
    setInert(false);
    document.dispatchEvent(new Event("intro-end"));

    if (wasReplay) {                    /* put keyboard focus somewhere sensible after a replay */
      var heading = document.querySelector(".hero .name");
      if (heading) { heading.setAttribute("tabindex", "-1"); heading.focus({ preventScroll: true }); }
    }
  }

  skipButton.addEventListener("click", skip);

  if (replayButton) {
    if (calm) { replayButton.hidden = true; }
    replayButton.addEventListener("click", function () { if (!calm) { start(true); } });
  }

  /* Go. The head script only adds this class when the intro should play. */
  if (root.classList.contains("intro-on")) {
    if (calm) { root.classList.remove("intro-on"); } else { start(false); }
  }
})();
