"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/* ============================================================
   EDITABLE CONTENT — search for "EDIT ME" throughout this file
   ============================================================ */

// EDIT ME: your names
const YOUR_NAME = "Joshua";
const HER_NAME = "Hayley";

// EDIT ME: the year you two started dating (your anniversary is always Aug 1).
// Everything below this recalculates itself every year automatically:
//  - Aug 1 through the night of Aug 1: "today's the day" banner
//  - Aug 2 onward: the header bumps to the next year and the countdown
//    resets toward next year's Aug 1 — forever, no more edits needed here.
const START_YEAR = 2025;

// EDIT ME: once a year wraps (soon after each Aug 2), add a short memory
// snapshot of that year here BEFORE you overwrite the content above (STORY,
// MEMORIES, LETTER_TEXT, etc.) for the new year. This is what powers the
// "Year N" buttons in the navbar so old anniversary content isn't lost —
// your partner can click back and revisit it any time.
// Example:
// {
//   year: 1,
//   label: "Year One",
//   dateRange: "Aug 2025 – Aug 2026",
//   summary: "A recap of everything that happened in year one...",
//   photos: ["/photos/archive/year-1-1.jpg", "/photos/archive/year-1-2.jpg"],
// },
const ARCHIVE = [];

/* ---------- Figures out which relationship year we're in, live ---------- */
function getAnniversaryInfo(now) {
  const y = now.getFullYear();
  const thisYearAnniversary = new Date(y, 7, 1, 0, 0, 0); // Aug 1, this year
  const dayAfter = new Date(y, 7, 2, 0, 0, 0); // Aug 2, this year

  if (now < thisYearAnniversary) {
    return { yearNumber: y - START_YEAR, phase: "countdown", target: thisYearAnniversary };
  }
  if (now < dayAfter) {
    return { yearNumber: y - START_YEAR, phase: "today", target: null };
  }
  return {
    yearNumber: y - START_YEAR + 1,
    phase: "countdown",
    target: new Date(y + 1, 7, 1, 0, 0, 0),
  };
}

function useAnniversaryInfo() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    function update() {
      setInfo(getAnniversaryInfo(new Date()));
    }
    update();
    // date-driven, so no need to check more than once a minute
    const timer = setInterval(update, 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  return info;
}

/* ============================================================
   PRIVACY GATE — keeps everything below the countdown hidden
   from visitors until the first anniversary actually arrives.
   You can still preview/edit the full site early using a secret
   link + passcode, both of which you set below.
   ============================================================ */

// EDIT ME: change this to your own secret passcode.
const GATE_PASSWORD = "wickedgyal";

// EDIT ME: the name used in your secret link, e.g. ?joshua unlocks
// the passcode prompt. Share a link like yoursite.vercel.app/?joshua
// with yourself (bookmark it) — no one else will know it's there.
const SECRET_PARAM = "joshua";

const UNLOCK_STORAGE_KEY = "anniv_unlocked";

function useUnlock() {
  // `permanent` = the real anniversary has passed, so it's unlocked for good.
  // `unlocked` without `permanent` = you're just previewing early via the
  // secret link + passcode — that kind of unlock can be exited/reset.
  const [state, setState] = useState({ unlocked: false, promptOpen: false, ready: false, permanent: false });

  useEffect(() => {
    const now = new Date();
    const firstAnniversary = new Date(START_YEAR + 1, 7, 1, 0, 0, 0);

    if (now >= firstAnniversary) {
      setState({ unlocked: true, promptOpen: false, ready: true, permanent: true });
      return;
    }

    const params = new URLSearchParams(window.location.search);

    // visiting ?joshua=exit clears any early-access unlock and drops you
    // straight back to the locked view you set up earlier.
    if (params.get(SECRET_PARAM) === "exit") {
      try {
        window.localStorage.removeItem(UNLOCK_STORAGE_KEY);
      } catch (e) {}
      const url = new URL(window.location.href);
      url.searchParams.delete(SECRET_PARAM);
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
      setState({ unlocked: false, promptOpen: false, ready: true, permanent: false });
      return;
    }

    let unlocked = false;
    try {
      unlocked = window.localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
    } catch (e) {
      /* localStorage unavailable — fall through, just won't be remembered */
    }

    let promptOpen = false;
    if (!unlocked && params.has(SECRET_PARAM)) {
      promptOpen = true;
      // scrub the param from the URL/history so it doesn't linger if shared
      const url = new URL(window.location.href);
      url.searchParams.delete(SECRET_PARAM);
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }

    setState({ unlocked, promptOpen, ready: true, permanent: false });
  }, []);

  function tryUnlock(password) {
    if (password === GATE_PASSWORD) {
      setState((s) => ({ ...s, unlocked: true, promptOpen: false }));
      try {
        window.localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
      } catch (e) {}
      return true;
    }
    return false;
  }

  function closePrompt() {
    setState((s) => ({ ...s, promptOpen: false }));
  }

  // manually exit preview mode and go back to the locked view (no-op once permanent)
  function exitPreview() {
    setState((s) => {
      if (s.permanent) return s;
      try {
        window.localStorage.removeItem(UNLOCK_STORAGE_KEY);
      } catch (e) {}
      return { ...s, unlocked: false, promptOpen: false };
    });
  }

  return { ...state, tryUnlock, closePrompt, exitPreview };
}

/* ---------- Passcode prompt, only ever shown via the secret link ---------- */
function PasswordGate({ open, onSubmit, onClose }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [open]);

  if (!open) return null;

  function handleSubmit(e) {
    e.preventDefault();
    const ok = onSubmit(value);
    if (!ok) {
      setError(true);
      setValue("");
      setTimeout(() => setError(false), 500);
    }
  }

  const modal = (
    <div className="gate-modal" onClick={onClose}>
      <form
        className={`gate-card ${error ? "shake" : ""}`}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <button type="button" className="lightbox-close gate-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
        <div className="gate-icon">♥</div>
        <div className="gate-title">Early Access</div>
        <input
          className="gate-input"
          type="password"
          autoFocus
          placeholder="Enter passcode"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" className="letter-btn gate-submit">
          Unlock
        </button>
        {error && <div className="gate-error">Not quite — try again.</div>}
      </form>
    </div>
  );

  return mounted ? createPortal(modal, document.body) : null;
}

// EDIT ME: the "Our Story" timeline. Add photos to /public/photos using
// these exact filenames and they'll appear automatically.
const STORY = [
  {
    date: "The 4th of July",
    title: "The Day We Met",
    text: "I almost didn't go to that party. Something kept pulling at me to show up anyway, and I like to think it was God nudging me in the right direction. There you were, tucked off to the side doing homework in the middle of a party, somehow still the prettiest girl in the room. I was gone for you instantly. You weren't quite sold on me yet, though. Funny how far we've come since that night.",
    photo: "/photos/story-1.jpg",
  },
  {
    date: "That July",
    title: "Where We Fell A Little Harder",
    text: "After that night, we couldn't stay away from each other. Every day after work became ours: mini dates, long talks about nothing and everything, spontaneous trips to Disney just because we could. Somewhere in the middle of all those ordinary days, I fell for you completely. It didn't take long for you to catch up.",
    photo: "/photos/story-2.jpg",
  },
  {
    date: '"I Love You"',
    title: "The First Time We Said It",
    text: "We were just at home, nothing special planned, when it slipped out and felt exactly right. It still feels that right every single time I say it.",
    photo: "/photos/story-3.jpg",
  },
  {
    date: "Today",
    title: "365 Days Later",
    text: "A year in, and we're still going strong, stronger actually, with every day that passes. Our families have met and somehow folded into one big family along the way. I don't know what the future holds, but there's no one else I'd rather walk into that unknown with than you.",
    photo: "/photos/story-4.jpg",
  },
];

// EDIT ME: the heart-shaped memory photos. Each one gets its own "turn around"
// entrance animation (anim: 1-6, see the "turn" keyframes in globals.css).
// Add more photos to /public/photos and add matching entries here.
const MEMORIES = [
  { src: "/photos/memory-1.jpg", alt: "Us in the car", anim: 1 },
  { src: "/photos/memory-2.jpg", alt: "Us at home", anim: 2 },
  { src: "/photos/memory-3.jpg", alt: "A memory together", anim: 3 },
  { src: "/photos/memory-4.jpg", alt: "A memory together", anim: 4 },
  { src: "/photos/memory-5.jpg", alt: "A memory together", anim: 5 },
  { src: "/photos/memory-6.jpg", alt: "A memory together", anim: 6 },
  { src: "/photos/memory-7.jpg", alt: "Our Pokemon cards", anim: 1 },
  { src: "/photos/memory-8.jpg", alt: "A memory together", anim: 2 },
];

// EDIT ME: your love letter. Use \n\n for new paragraphs.
const LETTER_TEXT = `My schoopsiepoo,

One year ago, I wouldn't have known you were the one for me and how much you would change my life. Every day since has been a little brighter, a little softer, a little more like home because you're in it.

Thank you for your laughs, your patience, the way you make an ordinary Monday feel like something worth remembering. Thank you for choosing me, again and again, on the easy days and the hard ones.

Here's to this first year, and to every single one that's still ahead of us.

I love you more than words on a screen could ever say.`;

// EDIT ME: reasons for the flip cards (any number of entries)
const REASONS = [
  "The way you laugh at your own jokes before you even finish telling them.",
  "How you always know exactly what to say when I'm having a hard day.",
  "Your unstoppable competitiveness, even over the dumbest games.",
  "The way you steal all the blankets and somehow still look adorable.",
  "How excited you get over the smallest things.",
  "You make every ordinary day feel like an adventure.",
  "Your hugs fix basically everything.",
  "The way you support every random idea I get, even the bad ones.",
  "How safe and at home I feel whenever I'm with you.",
  "Simply put — you're my favorite person.",
];

// EDIT ME: quiz questions. "correct" is the 0-based index of the right option.
const QUESTIONS = [
  {
    q: "What was the first meal we shared?",
    options: ["Taco Bell", "Millers Ale House", "McDonalds", "Shah's Halal Shack"],
    correct: 2,
  },
  {
    q: "What's my favorite anime?",
    options: ["Bleach", "Attack on Titan", "One Piece", "Naruto"],
    correct: 3,
  },
  {
    q: "What is our favorite hobby?",
    options: ["Mini Golf", "Collecting Pokemon", "Playing Tennis", "Watching Movies"],
    correct: 1,
  },
  {
    q: "How long have we been together?",
    options: ["365", "0", "10", "100"],
    correct: 0,
  },
];

/* ---------- Floating hearts background ---------- */
function HeartsCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let w, h, frameId;

    // EDIT ME: the mix of pink/red shades used for the floating hearts
    const HEART_COLORS = ["#ff6f91", "#ff2d6f", "#c40233", "#ff9ebb", "#e5383b"];

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const hearts = Array.from({ length: 55 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 10 + Math.random() * 20,
      speed: 0.2 + Math.random() * 0.55,
      drift: Math.random() * 0.8 - 0.4,
      opacity: 0.18 + Math.random() * 0.32,
      color: HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)],
      wobble: Math.random() * Math.PI * 2,
    }));

    function drawHeart(x, y, size, opacity, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.beginPath();
      const s = size / 16;
      ctx.moveTo(0, 4 * s);
      ctx.bezierCurveTo(0, -2 * s, -8 * s, -2 * s, -8 * s, 4 * s);
      ctx.bezierCurveTo(-8 * s, 9 * s, 0, 12 * s, 0, 16 * s);
      ctx.bezierCurveTo(0, 12 * s, 8 * s, 9 * s, 8 * s, 4 * s);
      ctx.bezierCurveTo(8 * s, -2 * s, 0, -2 * s, 0, 4 * s);
      ctx.fill();
      ctx.restore();
    }

    function animate() {
      ctx.clearRect(0, 0, w, h);
      hearts.forEach((pt) => {
        pt.y -= pt.speed;
        pt.wobble += 0.02;
        const x = pt.x + Math.sin(pt.wobble) * 12;
        if (pt.y < -30) {
          pt.y = h + 30;
          pt.x = Math.random() * w;
        }
        drawHeart(x, pt.y, pt.size, pt.opacity, pt.color);
      });
      frameId = requestAnimationFrame(animate);
    }
    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return <canvas id="hearts-canvas" ref={canvasRef} />;
}

/* ---------- Heart clip-path definition (used by all heart-shaped photos) ---------- */
function HeartClipDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <clipPath id="heart-clip" clipPathUnits="objectBoundingBox">
          <path d="M0.5,0.85 C0.5,0.85 0.08,0.55 0.08,0.30 C0.08,0.15 0.20,0.05 0.35,0.05 C0.42,0.05 0.48,0.08 0.5,0.15 C0.52,0.08 0.58,0.05 0.65,0.05 C0.80,0.05 0.92,0.15 0.92,0.30 C0.92,0.55 0.5,0.85 0.5,0.85 Z" />
        </clipPath>
      </defs>
    </svg>
  );
}

/* ---------- A single heart-shaped photo: hidden by default, opens/closes on click ---------- */
function HeartPhoto({ src, alt, anim, onEnlarge }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setVisible(true);
        });
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      className={`memory-card ${open ? "open" : ""}`}
      ref={ref}
      onClick={() => setOpen((o) => !o)}
    >
      <div className={`memory-entrance turn-${anim} ${visible ? "in" : ""}`}>
        <div className="memory-flip-inner">
          <div className="memory-face memory-face-front">
            <span className="memory-face-icon">♥</span>
          </div>
          <div className="memory-face memory-face-back">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} />
          </div>
        </div>
      </div>
      {open && (
        <button
          className="memory-enlarge-btn"
          onClick={(e) => {
            e.stopPropagation();
            onEnlarge(src);
          }}
          aria-label="Enlarge photo"
        >
          ⛶
        </button>
      )}
    </div>
  );
}

/* ---------- Scroll reveal wrapper ---------- */
function Reveal({ as: Tag = "div", className = "", children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setVisible(true);
        });
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`reveal ${visible ? "in" : ""} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/* ---------- Countdown ---------- */
function Countdown({ target }) {
  const [time, setTime] = useState(null);

  useEffect(() => {
    if (!target) return;
    function tick() {
      const diff = target - new Date();
      if (diff <= 0) return;
      setTime({
        d: Math.floor(diff / (1000 * 60 * 60 * 24)),
        h: Math.floor((diff / (1000 * 60 * 60)) % 24),
        m: Math.floor((diff / (1000 * 60)) % 60),
        s: Math.floor((diff / 1000) % 60),
      });
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [target]);

  return (
    <div className="countdown">
      <div className="box">
        <div className="num">{time ? time.d : "--"}</div>
        <div className="label">Days</div>
      </div>
      <div className="box">
        <div className="num">{time ? String(time.h).padStart(2, "0") : "--"}</div>
        <div className="label">Hours</div>
      </div>
      <div className="box">
        <div className="num">{time ? String(time.m).padStart(2, "0") : "--"}</div>
        <div className="label">Mins</div>
      </div>
      <div className="box">
        <div className="num">{time ? String(time.s).padStart(2, "0") : "--"}</div>
        <div className="label">Secs</div>
      </div>
    </div>
  );
}

function AnniversaryBanner({ yearNumber }) {
  return (
    <div className="anniversary-banner">
      ✨ Today is the day — Happy {yearNumber} Year{yearNumber === 1 ? "" : "s"} Anniversary! ✨
    </div>
  );
}

/* ---------- Our story: interactive 3D tilt cards ---------- */
function StoryCard({ item, index }) {
  const cardRef = useRef(null);
  const glareRef = useRef(null);
  const [broken, setBroken] = useState(false);

  function handleMove(e) {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * 8;
    const rotateX = (0.5 - py) * 8;
    card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.015,1.015,1.015)`;
    if (glareRef.current) {
      glareRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${
        py * 100
      }%, rgba(255,255,255,0.45), transparent 60%)`;
    }
  }

  function handleLeave() {
    const card = cardRef.current;
    if (!card) return;
    card.style.transform = "rotateX(0deg) rotateY(0deg) scale3d(1,1,1)";
    if (glareRef.current) glareRef.current.style.background = "transparent";
  }

  return (
    <Reveal as="div" className="story-card-wrap">
      <div className="story-card" ref={cardRef} onMouseMove={handleMove} onMouseLeave={handleLeave}>
        <div className="story-card-photo-wrap">
          {broken ? (
            <div className="story-card-photo no-photo">
              <span>Add {item.photo.replace("/", "")} to /public/photos</span>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className="story-card-photo"
              src={item.photo}
              alt={item.title}
              onError={() => setBroken(true)}
            />
          )}
          <div className="story-card-badge">{index + 1}</div>
        </div>
        <div className="story-card-body">
          <div className="story-card-date">{item.date}</div>
          <div className="story-card-title">{item.title}</div>
          <div className="story-card-text">{item.text}</div>
        </div>
        <div className="story-card-glare" ref={glareRef} />
      </div>
    </Reveal>
  );
}

function Timeline() {
  return (
    <div className="story-list">
      {STORY.map((item, i) => (
        <StoryCard key={i} item={item} index={i} />
      ))}
    </div>
  );
}

/* ---------- Gallery: heart-shaped photos, each with its own turn-in animation ---------- */
function MemoryGallery() {
  const [lightbox, setLightbox] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // lock background scroll while the lightbox is open
  useEffect(() => {
    if (lightbox) {
      const prevBodyOverflow = document.body.style.overflow;
      const prevBodyTouch = document.body.style.touchAction;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.body.style.touchAction = "none";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.body.style.touchAction = prevBodyTouch;
        document.documentElement.style.overflow = prevHtmlOverflow;
      };
    }
  }, [lightbox]);

  const lightboxEl = (
    <div className={`lightbox ${lightbox ? "open" : ""}`} onClick={() => setLightbox(null)}>
      <button className="lightbox-close" onClick={() => setLightbox(null)}>
        &times;
      </button>
      {lightbox && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lightbox} alt="Memory" onClick={(e) => e.stopPropagation()} />
      )}
    </div>
  );

  return (
    <>
      <div className="memory-grid">
        {MEMORIES.map((m, i) => (
          <HeartPhoto key={i} src={m.src} alt={m.alt} anim={m.anim} onEnlarge={setLightbox} />
        ))}
      </div>

      {/* Rendered via a portal straight onto <body> so it can never get caught
          behind the 3D-transformed heart cards (a known browser stacking quirk
          with perspective/transform-style: preserve-3d ancestors). */}
      {mounted && createPortal(lightboxEl, document.body)}
    </>
  );
}

/* ---------- Love letter with typewriter reveal ---------- */
function LoveLetter() {
  const [displayed, setDisplayed] = useState("");
  const [opened, setOpened] = useState(false);
  const [finished, setFinished] = useState(false);

  function open() {
    if (opened) return;
    setOpened(true);
    let i = 0;
    function type() {
      if (i <= LETTER_TEXT.length) {
        setDisplayed(LETTER_TEXT.slice(0, i));
        i += 2;
        setTimeout(type, 12);
      } else {
        setFinished(true);
      }
    }
    type();
  }

  return (
    <Reveal as="div" className="letter-card">
      <div className="letter-text">{displayed}</div>
      {!finished && (
        <button className="letter-btn" onClick={open}>
          {opened ? "Opening..." : "Open Letter ♥"}
        </button>
      )}
      <div className="letter-signature">
        Always Yours,
        <br />
        GooglyBear
      </div>
    </Reveal>
  );
}

/* ---------- Flip cards: reasons I love you ---------- */
function FlipCards() {
  const [flipped, setFlipped] = useState({});

  return (
    <div className="cards-grid">
      {REASONS.map((reason, i) => (
        <div
          className={`flip-card ${flipped[i] ? "flipped" : ""}`}
          key={i}
          onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
        >
          <div className="flip-inner">
            <div className="flip-front">♥</div>
            <div className="flip-back">{reason}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Quiz ---------- */
function Quiz() {
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState(null);
  const [finished, setFinished] = useState(false);

  const item = QUESTIONS[current];

  function choose(i) {
    if (selected !== null) return;
    setSelected(i);
    if (i === item.correct) setScore((s) => s + 1);
  }

  function next() {
    if (current + 1 < QUESTIONS.length) {
      setCurrent((c) => c + 1);
      setSelected(null);
    } else {
      setFinished(true);
    }
  }

  function retry() {
    setCurrent(0);
    setScore(0);
    setSelected(null);
    setFinished(false);
  }

  return (
    <Reveal as="div" className="quiz-card">
      {finished ? (
        <div className="quiz-result">
          <h3>
            {score} / {QUESTIONS.length}
          </h3>
          <p>
            {score === QUESTIONS.length
              ? "Perfect score — obviously, it's us."
              : "Doesn't matter what the score says — I'd choose you every single time."}
          </p>
          <button className="letter-btn" onClick={retry} style={{ marginTop: "1.5rem" }}>
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="quiz-progress">
            Question {current + 1} of {QUESTIONS.length}
          </div>
          <div className="quiz-question">{item.q}</div>
          <div className="quiz-options">
            {item.options.map((opt, i) => {
              let cls = "quiz-option";
              if (selected !== null) {
                if (i === item.correct) cls += " correct";
                else if (i === selected) cls += " wrong";
              }
              return (
                <button
                  key={i}
                  className={cls}
                  disabled={selected !== null}
                  onClick={() => choose(i)}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {selected !== null && (
            <button className="quiz-next" style={{ display: "inline-block" }} onClick={next}>
              {current === QUESTIONS.length - 1 ? "See Result" : "Next Question"} →
            </button>
          )}
        </>
      )}
    </Reveal>
  );
}

/* ---------- Finale confetti hearts ---------- */
function Finale() {
  function burst(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    for (let i = 0; i < 24; i++) {
      const heart = document.createElement("div");
      heart.textContent = "♥";
      heart.style.position = "fixed";
      heart.style.left = rect.left + rect.width / 2 + "px";
      heart.style.top = rect.top + "px";
      heart.style.fontSize = 14 + Math.random() * 18 + "px";
      heart.style.color = `hsl(${330 + Math.random() * 30}, 65%, ${55 + Math.random() * 20}%)`;
      heart.style.pointerEvents = "none";
      heart.style.zIndex = 99;
      heart.style.transition = "transform 1.4s ease-out, opacity 1.4s ease-out";
      document.body.appendChild(heart);
      const angle = Math.random() * Math.PI * 2;
      const dist = 100 + Math.random() * 180;
      requestAnimationFrame(() => {
        heart.style.transform = `translate(${Math.cos(angle) * dist}px, ${
          Math.sin(angle) * dist - 80
        }px) rotate(${Math.random() * 360}deg)`;
        heart.style.opacity = "0";
      });
      setTimeout(() => heart.remove(), 1500);
    }
  }

  return (
    <section className="finale">
      <h2>Here&apos;s To Us</h2>
      <p>
        Year one, done. Thank you for being my favorite person, my best friend, and my home. I
        can&apos;t wait for a lifetime more of these.
      </p>
      <button className="heart-btn" onClick={burst}>
        ♥
      </button>
      <div className="finale-note">made with love, for you</div>
    </section>
  );
}

/* ---------- Navbar: surfaces past years as an archive of memories ---------- */
function Navbar({ yearNumber, showExitButton, onExitPreview }) {
  const [archiveOpen, setArchiveOpen] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (archiveOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [archiveOpen]);

  // a year only shows up once it's actually finished (Aug 2 of the following year)
  const completedYears = ARCHIVE.filter((a) => a.year < yearNumber);

  const modalEl = archiveOpen && (
    <div className="archive-modal" onClick={() => setArchiveOpen(null)}>
      <div className="archive-card" onClick={(e) => e.stopPropagation()}>
        <button className="lightbox-close archive-close" onClick={() => setArchiveOpen(null)}>
          &times;
        </button>
        <div className="archive-eyebrow">{archiveOpen.dateRange}</div>
        <h3 className="archive-title">{archiveOpen.label}</h3>
        <p className="archive-summary">{archiveOpen.summary}</p>
        {archiveOpen.photos && archiveOpen.photos.length > 0 && (
          <div className="archive-photos">
            {archiveOpen.photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt={`${archiveOpen.label} memory ${i + 1}`} />
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      <nav className="site-nav">
        <div className="site-nav-title">
          {YOUR_NAME} &amp; {HER_NAME}
        </div>
        {(completedYears.length > 0 || showExitButton) && (
          <div className="site-nav-years">
            {completedYears.map((a) => (
              <button
                key={a.year}
                className="site-nav-year-btn"
                onClick={() => setArchiveOpen(a)}
              >
                Year {a.year}
              </button>
            ))}
            {showExitButton && (
              <button
                className="site-nav-exit-btn"
                onClick={onExitPreview}
                title="Leave early-access preview and go back to the locked view"
              >
                Exit Preview ↩
              </button>
            )}
          </div>
        )}
      </nav>
      {mounted && modalEl && createPortal(modalEl, document.body)}
    </>
  );
}

/* ---------- Page ---------- */
export default function Home() {
  const anniversary = useAnniversaryInfo();
  const yearNumber = anniversary?.yearNumber ?? 1;
  const { unlocked, promptOpen, permanent, tryUnlock, closePrompt, exitPreview } = useUnlock();

  return (
    <>
      <HeartClipDefs />
      <HeartsCanvas />
      {unlocked && (
        <Navbar
          yearNumber={yearNumber}
          showExitButton={!permanent}
          onExitPreview={exitPreview}
        />
      )}

      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">A little something for you</div>
          <h1>
            Happy {yearNumber} Year{yearNumber === 1 ? "" : "s"}, My Love
          </h1>
          <div className="names">
            {YOUR_NAME} &nbsp;&amp;&nbsp; {HER_NAME}
          </div>
          {anniversary?.phase === "today" ? (
            <AnniversaryBanner yearNumber={yearNumber} />
          ) : (
            <Countdown target={anniversary?.target} />
          )}
        </div>
        {unlocked && <div className="scroll-cue">scroll down ♥</div>}
      </section>

      {unlocked ? (
        <>
          <section id="story">
            <Reveal as="h2" className="section-title">
              Our Story
            </Reveal>
            <Reveal as="p" className="section-sub">
              every little moment that led to us
            </Reveal>
            <Timeline />
          </section>

          <section id="gallery">
            <Reveal as="h2" className="section-title">
              A Year in Pictures
            </Reveal>
            <Reveal as="p" className="section-sub">
              tap a heart to open it, then tap the expand icon to see it full size
            </Reveal>
            <MemoryGallery />
          </section>

          <section id="letter">
            <Reveal as="h2" className="section-title">
              A Letter For You
            </Reveal>
            <Reveal as="p" className="section-sub">
              click the button to open it
            </Reveal>
            <LoveLetter />
          </section>

          <section id="reasons">
            <Reveal as="h2" className="section-title">
              Reasons I Love You
            </Reveal>
            <Reveal as="p" className="section-sub">
              flip each card ♥
            </Reveal>
            <FlipCards />
          </section>

          <section id="quiz">
            <Reveal as="h2" className="section-title">
              How Well Do You Know Us?
            </Reveal>
            <Reveal as="p" className="section-sub">
              a very scientific quiz
            </Reveal>
            <Quiz />
          </section>

          <Finale />
        </>
      ) : (
        <section className="locked-note">
          <Reveal as="p" className="locked-hint">
            more to come soon ♥
          </Reveal>
        </section>
      )}

      <PasswordGate open={promptOpen} onSubmit={tryUnlock} onClose={closePrompt} />
    </>
  );
}
