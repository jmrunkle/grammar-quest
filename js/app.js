// Grammar Quest — Main Application
// Loads lessons dynamically from data/lessons/index.json so new parts of speech
// can be added without modifying engine or app code.

import {
  createSoundFX,
  escapeHtml,
  renderSortDrill,
  renderTagDrill,
  shuffle,
  SpeechHelper,
} from './engine.js';

const STORAGE_KEY = 'grammar_quest_progress_v1';
const REGISTRY_URL = 'data/lessons/index.json';
const PASS_THRESHOLD = 80;
const QUICK_REVIEW_SORT_COUNT = 3;
const QUICK_REVIEW_TAG_COUNT = 2;
const QUICK_REVIEW_MAX_MISTAKES = 1;

// Inline medieval SVG icon library (zero external assets).
const ICONS = {
  shield: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 5 L53 13 L51 33 C50 44.5 42.5 53 32 59 C21.5 53 14 44.5 13 33 L11 13 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M32 10 L48 16 L46.5 32.5 C45.7 41.5 40 48.5 32 53.3 C24 48.5 18.3 41.5 17.5 32.5 L16 16 Z" fill="#2B4C7E"/>
    <path d="M32 15 L34.8 20 L33.8 36 L30.2 36 L29.2 20 Z" fill="#FAF3E0" stroke="#2C1E14" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="24" y="34.5" width="16" height="3.6" rx="1.6" fill="#E8B85B" stroke="#2C1E14" stroke-width="1.2"/>
    <rect x="30" y="38.1" width="4" height="6.2" rx="1" fill="#8C5327" stroke="#2C1E14" stroke-width="1.1"/>
    <circle cx="32" cy="46.2" r="2.5" fill="#E8B85B" stroke="#2C1E14" stroke-width="1.1"/>
  </svg>`,

  shieldEmpty: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 6 L52 13.5 L50.2 32.5 C49.3 43.8 42 52.2 32 58 C22 52.2 14.7 43.8 13.8 32.5 L12 13.5 Z" fill="#EFE2C1" stroke="#BFA371" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>
  </svg>`,

  scroll: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M16 12 H48 C52 12 54 15 54 18 C54 21 52 24 48 24 H46 V48 C46 52 43 54 39 54 H18 C14 54 11 51 11 47 C11 43 14 40 18 40 V18 C18 14 15 12 16 12 Z" fill="#FAF1DA" stroke="#2C1E14" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M18 12 C14 12 12 14.5 12 18 C12 21.5 14 24 18 24 H48" stroke="#C88A2B" stroke-width="3" stroke-linecap="round"/>
    <path d="M18 40 H44 C44 40 44 46 44 48 C44 51.5 41.5 54 38 54" stroke="#C88A2B" stroke-width="2.5" stroke-linecap="round"/>
    <line x1="25" y1="30" x2="39" y2="30" stroke="#664D38" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="25" y1="37" x2="39" y2="37" stroke="#664D38" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="25" y1="44" x2="34" y2="44" stroke="#B83B2A" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  sword: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M48 10 L54 16 L28 42 L22 36 Z" fill="#FAF3E0" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18 32 L32 46" stroke="#C88A2B" stroke-width="5" stroke-linecap="round"/>
    <path d="M23 41 L14 50" stroke="#8C5327" stroke-width="5" stroke-linecap="round"/>
    <circle cx="12" cy="52" r="4" fill="#C88A2B" stroke="#2C1E14" stroke-width="2"/>
  </svg>`,

  palette: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 10 C19 10 9 20 9 32.5 C9 44.5 18.8 54 31 54 C35.5 54 38.5 51.4 38.5 47.8 C38.5 45.8 37.5 44.2 36.2 42.8 C35 41.6 34.4 40.3 35.1 38.9 C36 37 38.6 36.6 41.5 36.6 H46 C51.2 36.6 55 32.6 55 27.6 C55 17.5 44.8 10 32 10 Z" fill="#F7E8C3" stroke="#2C1E14" stroke-width="2.6"/>
    <circle cx="22" cy="24" r="4.5" fill="#B83B2A" stroke="#2C1E14" stroke-width="1.6"/>
    <circle cx="34" cy="19" r="4.5" fill="#C88A2B" stroke="#2C1E14" stroke-width="1.6"/>
    <circle cx="44" cy="26" r="4.5" fill="#2B4C7E" stroke="#2C1E14" stroke-width="1.6"/>
    <circle cx="20" cy="36" r="4.5" fill="#2E6F40" stroke="#2C1E14" stroke-width="1.6"/>
    <circle cx="29" cy="45" r="3.4" fill="#FAF3E0" stroke="#2C1E14" stroke-width="1.8"/>
  </svg>`,

  lantern: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M25 14 C25 9 39 9 39 14" stroke="#2C1E14" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="20" y="14" width="24" height="6" rx="2.5" fill="#B83B2A" stroke="#2C1E14" stroke-width="2.4"/>
    <path d="M21 20 H43 L46 46 H18 Z" fill="#FBF0D3" stroke="#2C1E14" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M32 26 C36.5 31 38 35.5 36.2 39.5 C34.8 42.6 29.2 42.6 27.8 39.5 C26 35.5 27.5 31 32 26 Z" fill="#C88A2B" stroke="#B83B2A" stroke-width="1.8"/>
    <path d="M32 31 C34 33.8 34.4 36.4 33.3 38 C32.6 39 31.4 39 30.7 38 C29.6 36.4 30 33.8 32 31 Z" fill="#FFFDF5"/>
    <rect x="16" y="46" width="32" height="7" rx="3" fill="#2C1E14"/>
  </svg>`,

  gem: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polygon points="20,12 44,12 56,26 32,54 8,26" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="20,12 44,12 38,26 26,26" fill="#FBF0D3"/>
    <polygon points="8,26 26,26 32,54" fill="#D99B38"/>
    <polygon points="56,26 38,26 32,54" fill="#9B6619"/>
    <polygon points="26,26 38,26 32,54" fill="#E8B85B"/>
  </svg>`,

  bridge: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 42 H58 V49 H48 V41 C48 33 41 27 32 27 C23 27 16 33 16 41 V49 H6 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M6 25 H58 V32 H6 Z" fill="#FAF1DA" stroke="#2C1E14" stroke-width="2.3" stroke-linejoin="round"/>
    <rect x="10" y="15" width="9" height="10" rx="1.5" fill="#B83B2A" stroke="#2C1E14" stroke-width="2.2"/>
    <rect x="45" y="15" width="9" height="10" rx="1.5" fill="#B83B2A" stroke="#2C1E14" stroke-width="2.2"/>
    <path d="M6 53 Q15 48 24 53 T42 53 T58 53" stroke="#2B4C7E" stroke-width="3" stroke-linecap="round" fill="none"/>
  </svg>`,

  dragon: `<svg class="svg-icon" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Wing -->
    <path d="M52 54 C32 34 12 36 10 56 C20 52 28 56 32 64 C38 60 44 63 48 70 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="3" stroke-linejoin="round"/>
    <!-- Tail -->
    <path d="M36 92 C18 96 12 84 18 76 C22 70 28 74 28 79 C24 81 26 86 38 82 Z" fill="#2E6F40" stroke="#2C1E14" stroke-width="3" stroke-linejoin="round"/>
    <!-- Body -->
    <ellipse cx="58" cy="82" rx="26" ry="22" fill="#2E6F40" stroke="#2C1E14" stroke-width="3"/>
    <!-- Belly -->
    <ellipse cx="64" cy="85" rx="15" ry="15" fill="#FBF0D3" stroke="#2C1E14" stroke-width="2"/>
    <!-- Spikes -->
    <path d="M46 46 L42 36 L52 41 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2" stroke-linejoin="round"/>
    <path d="M54 34 L53 23 L62 30 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2" stroke-linejoin="round"/>
    <!-- Head -->
    <ellipse cx="72" cy="46" rx="24" ry="19" fill="#2E6F40" stroke="#2C1E14" stroke-width="3"/>
    <!-- Snout -->
    <ellipse cx="90" cy="52" rx="13" ry="10" fill="#37834C" stroke="#2C1E14" stroke-width="3"/>
    <!-- Horns -->
    <path d="M62 29 L56 15 L70 26 Z" fill="#E8B85B" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M77 28 L82 14 L86 30 Z" fill="#E8B85B" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Eye -->
    <circle cx="75" cy="42" r="5.5" fill="#FFFDF5" stroke="#2C1E14" stroke-width="2"/>
    <circle cx="76.5" cy="42" r="2.8" fill="#2C1E14"/>
    <circle cx="77.5" cy="40.6" r="1.1" fill="#FFFDF5"/>
    <!-- Nostril -->
    <circle cx="94" cy="49" r="1.8" fill="#2C1E14"/>
    <!-- Cheek blush -->
    <ellipse cx="67" cy="52" rx="4.2" ry="2.6" fill="#E29A8E" opacity="0.75"/>
    <!-- Friendly smile -->
    <path d="M79 56 Q88 62 96 55" stroke="#2C1E14" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <!-- Little tiny flame puff -->
    <path d="M104 49 Q111 45 113 49 Q110 53 104 51 Z" fill="#C88A2B" stroke="#B83B2A" stroke-width="1.3"/>
    <!-- Feet -->
    <ellipse cx="50" cy="102" rx="10" ry="6" fill="#2E6F40" stroke="#2C1E14" stroke-width="3"/>
    <ellipse cx="73" cy="102" rx="10" ry="6" fill="#2E6F40" stroke="#2C1E14" stroke-width="3"/>
  </svg>`,

  speaker: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.16"/>
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
  </svg>`,

  mute: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fill-opacity="0.14"/>
    <line x1="23" y1="9" x2="17" y2="15"/>
    <line x1="17" y1="9" x2="23" y2="15"/>
  </svg>`,

  lock: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="11" width="16" height="10" rx="2.5" fill="currentColor" fill-opacity="0.14"/>
    <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
  </svg>`,

  check: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
    <polyline points="20 6 9 17 4 12"/>
  </svg>`,

  back: `<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
    <line x1="19" y1="12" x2="5" y2="12"/>
    <polyline points="12 19 5 12 12 5"/>
  </svg>`,

  star: `<svg class="svg-icon" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4" fill="#E8B85B" stroke="#2C1E14" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,
};

// Default persisted state
function defaultState() {
  return {
    completedRealms: {},
    realmAttempts: {},
    mixedReview: { bestAccuracy: 0, completedCount: 0 },
    muted: false,
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      completedRealms:
        parsed && typeof parsed.completedRealms === 'object' && parsed.completedRealms
          ? parsed.completedRealms
          : {},
      realmAttempts:
        parsed && typeof parsed.realmAttempts === 'object' && parsed.realmAttempts
          ? parsed.realmAttempts
          : {},
      mixedReview:
        parsed && typeof parsed.mixedReview === 'object' && parsed.mixedReview
          ? {
              bestAccuracy: Number(parsed.mixedReview.bestAccuracy) || 0,
              completedCount: Number(parsed.mixedReview.completedCount) || 0,
            }
          : { bestAccuracy: 0, completedCount: 0 },
      muted: Boolean(parsed && parsed.muted),
    };
  } catch {
    return defaultState();
  }
}

function saveState(nextState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage errors (private mode, quota exceeded).
  }
}

// App runtime state
const state = loadState();
let lessonRegistry = [];
const lessonCache = new Map();
let activeCleanup = null;
let activeRuleLesson = null;
let lastFocusedBeforeModal = null;
let resetConfirmTimer = null;

// DOM references
const appRoot = document.getElementById('app-root');
const ruleModalRoot = document.getElementById('rule-modal-root');
const homeBtn = document.getElementById('home-btn');
const headerRuleBtn = document.getElementById('header-rule-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const soundBtnIcon = document.getElementById('sound-btn-icon');
const soundBtnLabel = document.getElementById('sound-btn-label');
const resetProgressBtn = document.getElementById('reset-progress-btn');

// Populate static header icons
document.getElementById('brand-icon').innerHTML = ICONS.shield;
document.getElementById('rule-btn-icon').innerHTML = ICONS.scroll;

// Audio helper
const sound = createSoundFX(state.muted, (muted) => {
  state.muted = muted;
  saveState(state);
  syncSoundButton();
});

function syncSoundButton() {
  const muted = sound.isMuted();
  soundToggleBtn.setAttribute('aria-pressed', String(muted));
  soundToggleBtn.setAttribute('aria-label', muted ? 'Unmute sound effects' : 'Mute sound effects');
  soundBtnIcon.innerHTML = muted ? ICONS.mute : ICONS.speaker;
  soundBtnLabel.textContent = muted ? 'Muted' : 'Sound On';
}

function setHeaderRuleButton(visible, lesson = null) {
  activeRuleLesson = lesson;
  if (visible && lesson) {
    headerRuleBtn.classList.remove('hidden');
  } else {
    headerRuleBtn.classList.add('hidden');
  }
}

function clearActiveView() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }
  SpeechHelper.stop();
}

function buildRuleSpeechText(lesson) {
  const examples = lesson.ruleCard.examples.join(', ');
  return `${lesson.title}, ${lesson.subtitle}. ${lesson.ruleCard.summary} The Ask Test: ${lesson.ruleCard.askTest} Examples: ${examples}.`;
}

// ==================== Unlock Logic ====================
function isRealmUnlocked(index) {
  if (index === 0) return true;
  const current = lessonRegistry[index];
  const prev = lessonRegistry[index - 1];
  return Boolean(
    (prev && state.completedRealms[prev.id]) ||
    (current && state.completedRealms[current.id])
  );
}

function getUnlockedEntries() {
  return lessonRegistry.filter((_, idx) => isRealmUnlocked(idx));
}

function isMixedReviewUnlocked() {
  return getUnlockedEntries().length >= 2;
}

// ==================== Lesson Loading ====================
async function loadLesson(entry) {
  if (lessonCache.has(entry.id)) {
    return lessonCache.get(entry.id);
  }
  const response = await fetch(entry.file);
  if (!response.ok) {
    throw new Error(`Could not load lesson ${entry.id}`);
  }
  const data = await response.json();
  lessonCache.set(entry.id, data);
  return data;
}

// ==================== Rule Card Modal ====================
function openRuleModal(lesson) {
  if (!lesson) return;
  lastFocusedBeforeModal = document.activeElement;
  SpeechHelper.stop();

  const examplesMarkup = lesson.ruleCard.examples
    .map((ex) => `<span class="example-chip">${escapeHtml(ex)}</span>`)
    .join('');

  const speakBtn = SpeechHelper.isSupported()
    ? `<button type="button" class="btn btn-parchment" id="modal-speak-btn">
         <span class="btn-icon-slot" aria-hidden="true">${ICONS.speaker}</span>
         <span id="modal-speak-label">Read Aloud</span>
       </button>`
    : '';

  ruleModalRoot.innerHTML = `
    <div class="scroll-card modal-panel" data-accent="${escapeHtml(lesson.accent || 'gold')}">
      <div class="scroll-header">
        <div class="scroll-badge-row">
          <div class="scroll-icon-box" aria-hidden="true">${ICONS[lesson.icon] || ICONS.scroll}</div>
          <div>
            <div class="scroll-kicker">${escapeHtml(lesson.realmName)} • ${escapeHtml(lesson.subtitle)}</div>
            <h2 class="scroll-title" id="rule-modal-title">${escapeHtml(lesson.title)} — Rule Card</h2>
          </div>
        </div>
      </div>

      <p class="rule-summary">${escapeHtml(lesson.ruleCard.summary)}</p>

      <div class="ask-test-box">
        <div class="ask-test-label">The Ask Test</div>
        <p class="ask-test-text">"${escapeHtml(lesson.ruleCard.askTest)}"</p>
      </div>

      <div class="examples-block">
        <p class="examples-label">Examples</p>
        <div class="example-chips">${examplesMarkup}</div>
      </div>

      <div class="scroll-actions">
        ${speakBtn}
        <button type="button" class="btn btn-primary btn-lg" id="modal-close-btn">Back to Quest</button>
      </div>
    </div>
  `;

  ruleModalRoot.classList.remove('hidden');

  const closeBtn = ruleModalRoot.querySelector('#modal-close-btn');
  const speakButton = ruleModalRoot.querySelector('#modal-speak-btn');
  const speakLabel = ruleModalRoot.querySelector('#modal-speak-label');

  closeBtn.addEventListener('click', closeRuleModal);
  closeBtn.focus();

  if (speakButton) {
    let speaking = false;
    speakButton.addEventListener('click', () => {
      if (speaking) {
        SpeechHelper.stop();
        speaking = false;
        speakLabel.textContent = 'Read Aloud';
      } else {
        SpeechHelper.speak(buildRuleSpeechText(lesson), {
          onStart: () => {
            speaking = true;
            speakLabel.textContent = 'Stop Reading';
          },
          onEnd: () => {
            speaking = false;
            if (speakLabel) speakLabel.textContent = 'Read Aloud';
          },
        });
      }
    });
  }
}

function closeRuleModal() {
  if (ruleModalRoot.classList.contains('hidden')) return;
  SpeechHelper.stop();
  ruleModalRoot.classList.add('hidden');
  ruleModalRoot.innerHTML = '';
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus({ preventScroll: true });
  }
}

// ==================== Views ====================
function renderMap() {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, null);

  const earnedCount = lessonRegistry.filter((l) => Boolean(state.completedRealms[l.id])).length;
  const unlockedEntries = getUnlockedEntries();
  const bridgeUnlocked = isMixedReviewUnlocked();

  const shelfSlots = lessonRegistry
    .map((entry) => {
      const earned = Boolean(state.completedRealms[entry.id]);
      return `
        <span class="shield-slot ${earned ? 'is-earned' : 'is-empty'}">
          <span class="shield-slot-icon" aria-hidden="true">${earned ? ICONS.shield : ICONS.shieldEmpty}</span>
          <span>${escapeHtml(entry.title.replace(/^The\s+/i, ''))}</span>
        </span>
      `;
    })
    .join('');

  const realmsMarkup = lessonRegistry
    .map((entry, idx) => {
      const unlocked = isRealmUnlocked(idx);
      const record = state.completedRealms[entry.id];
      const completed = Boolean(record);

      let statusPill;
      const attemptRecord = state.realmAttempts[entry.id];
      if (completed) {
        statusPill = `<span class="pill pill-status-done">Shield Earned • Best ${record.bestAccuracy}%</span>`;
      } else if (unlocked && attemptRecord && attemptRecord.attempts > 0) {
        statusPill = `<span class="pill pill-status-ready">Best: ${attemptRecord.bestAccuracy}% • Need ${PASS_THRESHOLD}%</span>`;
      } else if (unlocked) {
        statusPill = `<span class="pill pill-status-ready">Ready • Need ${PASS_THRESHOLD}%</span>`;
      } else {
        statusPill = `<span class="pill pill-status-locked">Locked</span>`;
      }

      const actionBtn = unlocked
        ? `<button type="button" class="btn ${completed ? 'btn-gold' : 'btn-primary'} btn-lg" data-start-realm="${escapeHtml(entry.id)}">
             ${completed ? 'Play Again' : 'Start Quest →'}
           </button>`
        : `<button type="button" class="btn btn-parchment btn-lg" disabled>
             <span class="btn-icon-slot" aria-hidden="true">${ICONS.lock}</span>
             <span>Locked</span>
           </button>`;

      const connector =
        idx < lessonRegistry.length - 1
          ? `<div class="path-connector ${completed ? 'is-active' : ''}" aria-hidden="true"></div>`
          : '';

      return `
        <article class="realm-card ${completed ? 'is-completed' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}" data-accent="${escapeHtml(entry.accent || 'royal-blue')}">
          <div class="realm-emblem" aria-hidden="true">
            ${unlocked ? ICONS[entry.icon] || ICONS.shield : ICONS.lock}
            ${completed ? `<span class="realm-check-badge">${ICONS.check}</span>` : ''}
          </div>

          <div class="realm-body">
            <div class="realm-meta">
              <span class="pill pill-lesson">Realm ${idx + 1}</span>
              ${statusPill}
            </div>
            <h3 class="realm-name">${escapeHtml(entry.realmName)}</h3>
            <p class="realm-subtitle">${escapeHtml(entry.title)} — ${escapeHtml(entry.subtitle)}</p>
          </div>

          <div class="realm-action">
            ${actionBtn}
          </div>
        </article>
        ${connector}
      `;
    })
    .join('');

  const bridgeNames = unlockedEntries.map((e) => e.realmName).join(' & ');
  const bridgeStatus = bridgeUnlocked
    ? state.mixedReview.completedCount > 0
      ? `<span class="pill pill-status-done">Crossed ${state.mixedReview.completedCount}× • Best ${state.mixedReview.bestAccuracy}%</span>`
      : `<span class="pill pill-status-ready">Open to Cross!</span>`
    : `<span class="pill pill-status-locked">Unlock 2 Realms</span>`;

  const bridgeMarkup = `
    <div class="path-connector ${bridgeUnlocked ? 'is-active' : ''}" aria-hidden="true"></div>
    <article class="realm-card bridge-card ${bridgeUnlocked ? 'is-unlocked' : 'is-locked'}" data-accent="gold">
      <div class="realm-emblem" aria-hidden="true">
        ${bridgeUnlocked ? ICONS.bridge : ICONS.lock}
      </div>

      <div class="realm-body">
        <div class="realm-meta">
          <span class="pill pill-lesson">Mixed Review</span>
          ${bridgeStatus}
        </div>
        <h3 class="realm-name">Dragon's Bridge</h3>
        <p class="realm-subtitle">
          ${
            bridgeUnlocked
              ? `Practice random sentences from ${escapeHtml(bridgeNames)}!`
              : `Earn ${PASS_THRESHOLD}% in the first realm to unlock the Dragon’s Bridge mixed review!`
          }
        </p>
      </div>

      <div class="realm-action">
        ${
          bridgeUnlocked
            ? `<button type="button" class="btn btn-gold btn-lg" id="start-bridge-btn">Cross the Bridge →</button>`
            : `<button type="button" class="btn btn-parchment btn-lg" disabled>
                 <span class="btn-icon-slot" aria-hidden="true">${ICONS.lock}</span>
                 <span>Locked</span>
               </button>`
        }
      </div>
    </article>
  `;

  appRoot.innerHTML = `
    <div class="view-stack">
      <section class="map-hero">
        <div>
          <span class="hero-eyebrow">Medieval Grammar Adventure • Parts of Speech</span>
          <h1 class="hero-title">Road to the Dragon's Keep</h1>
          <p class="hero-desc">
            Travel across each realm, master its Rule Card, and earn every Quest Shield on your way to the Dragon's Bridge!
          </p>
          <div class="shield-shelf" aria-label="Quest Shields earned">
            <span class="shield-shelf-label">Shields (${earnedCount}/${lessonRegistry.length}):</span>
            ${shelfSlots}
          </div>
        </div>
        <div class="hero-dragon" aria-hidden="true">${ICONS.dragon}</div>
      </section>

      <h2 class="map-section-title">
        <span class="btn-icon-slot" aria-hidden="true">${ICONS.sword}</span>
        Choose Your Realm
      </h2>

      <section class="quest-path" aria-label="Quest realms">
        ${realmsMarkup}
        ${bridgeMarkup}
      </section>
    </div>
  `;

  appRoot.querySelectorAll('[data-start-realm]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.startRealm;
      const entry = lessonRegistry.find((item) => item.id === id);
      if (!entry) return;
      try {
        const lesson = await loadLesson(entry);
        renderIntroScroll(lesson);
      } catch (err) {
        renderError(`We couldn't open ${entry.realmName}. Please try again.`, err);
      }
    });
  });

  const bridgeBtn = appRoot.querySelector('#start-bridge-btn');
  if (bridgeBtn) {
    bridgeBtn.addEventListener('click', () => startMixedReview());
  }
}

function renderIntroScroll(lesson) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, lesson);

  const examplesMarkup = lesson.ruleCard.examples
    .map((ex) => `<span class="example-chip">${escapeHtml(ex)}</span>`)
    .join('');

  const speakBtn = SpeechHelper.isSupported()
    ? `<button type="button" class="btn btn-parchment btn-lg" id="intro-speak-btn">
         <span class="btn-icon-slot" aria-hidden="true">${ICONS.speaker}</span>
         <span id="intro-speak-label">Read Aloud</span>
       </button>`
    : '';

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(lesson.accent || 'royal-blue')}">
      <section class="scroll-card">
        <div class="scroll-header">
          <div class="scroll-badge-row">
            <div class="scroll-icon-box" aria-hidden="true">${ICONS[lesson.icon] || ICONS.scroll}</div>
            <div>
              <div class="scroll-kicker">${escapeHtml(lesson.realmName)} • ${escapeHtml(lesson.subtitle)}</div>
              <h1 class="scroll-title">${escapeHtml(lesson.title)}: ${escapeHtml(lesson.subtitle)}</h1>
            </div>
          </div>
        </div>

        <p class="rule-summary">${escapeHtml(lesson.ruleCard.summary)}</p>

        <div class="ask-test-box">
          <div class="ask-test-label">The Ask Test</div>
          <p class="ask-test-text">"${escapeHtml(lesson.ruleCard.askTest)}"</p>
        </div>

        <div class="examples-block">
          <p class="examples-label">Examples from the Scroll</p>
          <div class="example-chips">${examplesMarkup}</div>
        </div>

        <div class="scroll-actions">
          <button type="button" class="btn btn-subtle" id="intro-back-btn">
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.back}</span>
            <span>Back to Map</span>
          </button>

          <div class="scroll-actions-right">
            ${speakBtn}
            <button type="button" class="btn btn-primary btn-lg" id="begin-quest-btn">
              Begin Quest →
            </button>
          </div>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#intro-back-btn').addEventListener('click', renderMap);
  appRoot.querySelector('#begin-quest-btn').addEventListener('click', () => startLessonQuest(lesson));

  const speakButton = appRoot.querySelector('#intro-speak-btn');
  const speakLabel = appRoot.querySelector('#intro-speak-label');
  if (speakButton) {
    let speaking = false;
    speakButton.addEventListener('click', () => {
      if (speaking) {
        SpeechHelper.stop();
        speaking = false;
        speakLabel.textContent = 'Read Aloud';
      } else {
        SpeechHelper.speak(buildRuleSpeechText(lesson), {
          onStart: () => {
            speaking = true;
            speakLabel.textContent = 'Stop Reading';
          },
          onEnd: () => {
            speaking = false;
            if (speakLabel) speakLabel.textContent = 'Read Aloud';
          },
        });
      }
    });
  }
}

function startLessonQuest(lesson) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(true, lesson);

  activeCleanup = renderSortDrill(appRoot, {
    lesson,
    sound,
    speech: SpeechHelper,
    icons: ICONS,
    onPeekRule: (targetLesson) => openRuleModal(targetLesson || lesson),
    onBackToMap: renderMap,
    onComplete: (sortResult) => {
      renderStageTransition(lesson, sortResult, () => startTagStage(lesson, sortResult));
    },
  });
}

function renderStageTransition(lesson, sortResult, onContinue) {
  clearActiveView();
  setHeaderRuleButton(true, lesson);
  sound.playFanfare();

  const sortPct = Math.round((sortResult.firstTryCorrect / sortResult.total) * 100);

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(lesson.accent || 'royal-blue')}">
      <section class="scroll-card center-card">
        <div class="victory-crest shield-pop" aria-hidden="true">${ICONS[lesson.icon] || ICONS.shield}</div>
        <div class="scroll-kicker">Stage 1 Complete!</div>
        <h1 class="scroll-title">Well Sorted, Brave Explorer!</h1>
        <p class="rule-summary">
          You got <strong>${sortResult.firstTryCorrect} of ${sortResult.total}</strong> on the first try (${sortPct}%).
          Now let's find <strong>${escapeHtml(lesson.tag.targetLabel)}</strong> words hiding inside real sentences!
        </p>

        <div class="center-actions">
          <button type="button" class="btn btn-subtle" id="transition-back-btn">
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.back}</span>
            <span>Back to Map</span>
          </button>
          <button type="button" class="btn btn-forest btn-lg" id="transition-continue-btn">
            Continue to Stage 2: Find in Sentences →
          </button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#transition-back-btn').addEventListener('click', renderMap);
  appRoot.querySelector('#transition-continue-btn').addEventListener('click', onContinue);
}

function startTagStage(lesson, sortResult) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(true, lesson);

  const items = shuffle(lesson.tag.sentences).map((s) => ({
    ...s,
    prompt: lesson.tag.prompt,
    targetLabel: lesson.tag.targetLabel,
    fallbackHint: lesson.tag.fallbackHint,
    lesson,
  }));

  activeCleanup = renderTagDrill(appRoot, {
    items,
    modeLabel: `Stage 2 of 2 • ${lesson.realmName}`,
    isMixedReview: false,
    sound,
    speech: SpeechHelper,
    icons: ICONS,
    onPeekRule: (targetLesson) => openRuleModal(targetLesson || lesson),
    onBackToMap: renderMap,
    onComplete: (tagResult) => {
      const total = sortResult.total + tagResult.total;
      const firstTryCorrect = sortResult.firstTryCorrect + tagResult.firstTryCorrect;
      const accuracy = Math.round((firstTryCorrect / total) * 100);
      recordAttempt(lesson.id, accuracy);

      if (accuracy >= PASS_THRESHOLD) {
        handleRealmPass(lesson, firstTryCorrect, total, accuracy, false);
      } else {
        renderNeedsReview({
          lesson,
          firstTryCorrect,
          total,
          accuracy,
          missedSort: sortResult.missedItems || [],
          missedTag: tagResult.missedItems || [],
          isAfterQuickReview: false,
          alreadyMastered: Boolean(state.completedRealms[lesson.id]),
        });
      }
    },
  });
}

function recordAttempt(lessonId, accuracy) {
  const prev = state.realmAttempts[lessonId] || { bestAccuracy: 0, attempts: 0 };
  state.realmAttempts[lessonId] = {
    bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
    attempts: prev.attempts + 1,
  };
  saveState(state);
}

function handleRealmPass(lesson, firstTryCorrect, total, accuracy, viaQuickReview) {
  const wasCompleted = Boolean(state.completedRealms[lesson.id]);
  const hadBridgeBefore = isMixedReviewUnlocked();
  const prevRecord = state.completedRealms[lesson.id] || { bestAccuracy: 0, completedCount: 0 };

  state.completedRealms[lesson.id] = {
    bestAccuracy: Math.max(prevRecord.bestAccuracy, accuracy),
    completedCount: prevRecord.completedCount + 1,
    completedAt: new Date().toISOString(),
  };
  saveState(state);

  const currentIdx = lessonRegistry.findIndex((e) => e.id === lesson.id);
  const nextEntry = currentIdx >= 0 && currentIdx + 1 < lessonRegistry.length ? lessonRegistry[currentIdx + 1] : null;
  const newlyUnlockedRealm = !wasCompleted && nextEntry ? nextEntry : null;
  const newlyUnlockedBridge = !hadBridgeBefore && isMixedReviewUnlocked();

  renderVictory({
    lesson,
    isMixedReview: false,
    firstTryCorrect,
    total,
    accuracy,
    newlyUnlockedRealm,
    newlyUnlockedBridge,
    viaQuickReview,
  });
}

function pickUniquePrioritized(missedList, fullPool, maxCount, keyFn) {
  const picked = [];
  const seen = new Set();

  for (const item of shuffle(missedList)) {
    if (picked.length >= maxCount) break;
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      picked.push(item);
    }
  }

  for (const item of shuffle(fullPool)) {
    if (picked.length >= maxCount) break;
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      picked.push(item);
    }
  }

  return picked;
}

function startQuickReview(lesson, missedSort = [], missedTag = []) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(true, lesson);

  const sortPool = lesson.sort.items;
  const tagPool = lesson.tag.sentences.map((s) => ({
    ...s,
    prompt: lesson.tag.prompt,
    targetLabel: lesson.tag.targetLabel,
    fallbackHint: lesson.tag.fallbackHint,
    lesson,
  }));

  const sortItems = pickUniquePrioritized(
    missedSort,
    sortPool,
    Math.min(QUICK_REVIEW_SORT_COUNT, sortPool.length),
    (item) => `${item.word}|${item.context || ''}`
  );
  const tagItems = pickUniquePrioritized(
    missedTag,
    tagPool,
    Math.min(QUICK_REVIEW_TAG_COUNT, tagPool.length),
    (item) => item.sentence
  );

  const totalQuestions = sortItems.length + tagItems.length;
  const modeLabel = `Quick Review • ${lesson.realmName}`;

  const finishReview = (sortRes, tagRes) => {
    const total = sortRes.total + tagRes.total;
    const firstTryCorrect = sortRes.firstTryCorrect + tagRes.firstTryCorrect;
    const mistakes = total - firstTryCorrect;
    const accuracy = Math.round((firstTryCorrect / total) * 100);
    recordAttempt(lesson.id, accuracy);

    if (mistakes <= QUICK_REVIEW_MAX_MISTAKES) {
      handleRealmPass(lesson, firstTryCorrect, total, accuracy, true);
    } else {
      renderNeedsReview({
        lesson,
        firstTryCorrect,
        total,
        accuracy,
        missedSort: sortRes.missedItems || [],
        missedTag: tagRes.missedItems || [],
        isAfterQuickReview: true,
        alreadyMastered: Boolean(state.completedRealms[lesson.id]),
      });
    }
  };

  if (sortItems.length === 0) {
    activeCleanup = renderTagDrill(appRoot, {
      items: tagItems,
      modeLabel,
      counterPrefix: 'Question',
      counterOffset: 0,
      totalDisplay: totalQuestions,
      mistakeLimit: QUICK_REVIEW_MAX_MISTAKES,
      mistakesSoFar: 0,
      finishLabel: 'Finish Quick Review →',
      sound,
      speech: SpeechHelper,
      icons: ICONS,
      onPeekRule: (targetLesson) => openRuleModal(targetLesson || lesson),
      onBackToMap: renderMap,
      onComplete: (tagRes) =>
        finishReview({ total: 0, firstTryCorrect: 0, mistakes: 0, missedItems: [] }, tagRes),
    });
    return;
  }

  activeCleanup = renderSortDrill(appRoot, {
    lesson,
    items: sortItems,
    modeLabel,
    counterPrefix: 'Question',
    counterOffset: 0,
    totalDisplay: totalQuestions,
    mistakeLimit: QUICK_REVIEW_MAX_MISTAKES,
    mistakesSoFar: 0,
    sound,
    speech: SpeechHelper,
    icons: ICONS,
    onPeekRule: (targetLesson) => openRuleModal(targetLesson || lesson),
    onBackToMap: renderMap,
    onComplete: (sortRes) => {
      if (tagItems.length === 0) {
        finishReview(sortRes, { total: 0, firstTryCorrect: 0, mistakes: 0, missedItems: [] });
        return;
      }
      clearActiveView();
      activeCleanup = renderTagDrill(appRoot, {
        items: tagItems,
        modeLabel,
        counterPrefix: 'Question',
        counterOffset: sortItems.length,
        totalDisplay: totalQuestions,
        mistakeLimit: QUICK_REVIEW_MAX_MISTAKES,
        mistakesSoFar: sortRes.mistakes,
        finishLabel: 'Finish Quick Review →',
        sound,
        speech: SpeechHelper,
        icons: ICONS,
        onPeekRule: (targetLesson) => openRuleModal(targetLesson || lesson),
        onBackToMap: renderMap,
        onComplete: (tagRes) => finishReview(sortRes, tagRes),
      });
    },
  });
}

function renderNeedsReview({
  lesson,
  firstTryCorrect,
  total,
  accuracy,
  missedSort,
  missedTag,
  isAfterQuickReview,
  alreadyMastered,
}) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(true, lesson);

  const heading = isAfterQuickReview
    ? "Keep Practicing — You've Got This!"
    : "Almost There! Let's Do a Quick Review";
  const kicker = isAfterQuickReview
    ? 'Quick Review Complete'
    : `${lesson.realmName} • Need ${PASS_THRESHOLD}%`;
  const goalCopy = alreadyMastered
    ? `You already hold the ${lesson.shieldName}! Want to sharpen your skills with a quick 5-question review (up to ${QUICK_REVIEW_MAX_MISTAKES} mistake allowed)?`
    : `Score ${PASS_THRESHOLD}% or higher to earn the ${lesson.shieldName} and unlock the next realm. Try a 5-question Quick Review—up to ${QUICK_REVIEW_MAX_MISTAKES} mistake is allowed!`;

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(lesson.accent || 'royal-blue')}">
      <section class="scroll-card center-card">
        <div class="victory-crest" aria-hidden="true">${ICONS.scroll}</div>
        <div class="scroll-kicker">${escapeHtml(kicker)}</div>
        <h1 class="scroll-title">${escapeHtml(heading)}</h1>

        <div class="score-pill-row">
          <div class="score-stat">
            <div class="score-stat-num">${firstTryCorrect} / ${total}</div>
            <div class="score-stat-label">First-Try Answers</div>
          </div>
          <div class="score-stat">
            <div class="score-stat-num">${accuracy}%</div>
            <div class="score-stat-label">Goal: ${PASS_THRESHOLD}%</div>
          </div>
        </div>

        <div class="goal-banner">${escapeHtml(goalCopy)}</div>

        <div class="center-actions">
          <button type="button" class="btn btn-gold btn-lg" id="quick-review-btn">
            Start Quick Review (5 Questions) →
          </button>
          <button type="button" class="btn btn-parchment btn-lg" id="review-rule-btn">
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.scroll}</span>
            <span>Peek at Rule Card</span>
          </button>
        </div>

        <div class="center-actions" style="margin-top: 12px;">
          <button type="button" class="btn btn-subtle" id="retry-full-btn">Try Full Quest Again</button>
          <button type="button" class="btn btn-subtle" id="review-map-btn">
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.back}</span>
            <span>Return to Map</span>
          </button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#quick-review-btn').addEventListener('click', () => {
    startQuickReview(lesson, missedSort, missedTag);
  });
  appRoot.querySelector('#review-rule-btn').addEventListener('click', () => {
    openRuleModal(lesson);
  });
  appRoot.querySelector('#retry-full-btn').addEventListener('click', () => {
    startLessonQuest(lesson);
  });
  appRoot.querySelector('#review-map-btn').addEventListener('click', renderMap);
}

async function startMixedReview() {
  clearActiveView();
  closeRuleModal();

  try {
    const unlockedEntries = getUnlockedEntries();
    const loadedLessons = await Promise.all(unlockedEntries.map((entry) => loadLesson(entry)));

    // Build a balanced deck of up to 6 sentences across unlocked realms (at least 2 per realm when available).
    const perLessonPools = loadedLessons.map((lesson) =>
      shuffle(lesson.tag.sentences).map((s) => ({
        ...s,
        prompt: lesson.tag.prompt,
        targetLabel: lesson.tag.targetLabel,
        fallbackHint: lesson.tag.fallbackHint,
        lesson,
      }))
    );

    const selected = [];
    const maxDeckSize = 6;
    let round = 0;
    while (selected.length < maxDeckSize) {
      let addedAny = false;
      for (const pool of perLessonPools) {
        if (round < pool.length && selected.length < maxDeckSize) {
          selected.push(pool[round]);
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round += 1;
    }

    const deck = shuffle(selected);
    setHeaderRuleButton(true, deck[0]?.lesson || loadedLessons[0]);

    activeCleanup = renderTagDrill(appRoot, {
      items: deck,
      modeLabel: "Dragon's Bridge • Mixed Review",
      isMixedReview: true,
      sound,
      speech: SpeechHelper,
      icons: ICONS,
      onItemChange: (item) => {
        if (item && item.lesson) {
          setHeaderRuleButton(true, item.lesson);
        }
      },
      onPeekRule: (targetLesson) => {
        if (targetLesson) setHeaderRuleButton(true, targetLesson);
        openRuleModal(targetLesson || loadedLessons[0]);
      },
      onBackToMap: renderMap,
      onComplete: (tagResult) => {
        const accuracy = Math.round((tagResult.firstTryCorrect / tagResult.total) * 100);
        state.mixedReview = {
          bestAccuracy: Math.max(state.mixedReview.bestAccuracy, accuracy),
          completedCount: state.mixedReview.completedCount + 1,
        };
        saveState(state);

        renderVictory({
          lesson: null,
          isMixedReview: true,
          firstTryCorrect: tagResult.firstTryCorrect,
          total: tagResult.total,
          accuracy,
          newlyUnlockedRealm: null,
          newlyUnlockedBridge: false,
        });
      },
    });
  } catch (err) {
    renderError("We couldn't load the Dragon's Bridge review right now.", err);
  }
}

function renderVictory({
  lesson,
  isMixedReview,
  firstTryCorrect,
  total,
  accuracy,
  newlyUnlockedRealm,
  newlyUnlockedBridge,
  viaQuickReview = false,
}) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, null);
  sound.playFanfare();

  const stars = accuracy >= 85 ? 3 : accuracy >= 60 ? 2 : 1;
  const starsMarkup = [1, 2, 3]
    .map((n) => `<span class="star-slot ${n <= stars ? '' : 'is-dim'}" aria-hidden="true">${ICONS.star}</span>`)
    .join('');

  const unlockLines = [];
  if (newlyUnlockedRealm) {
    unlockLines.push(`New Realm Unlocked: ${newlyUnlockedRealm.realmName}!`);
  }
  if (newlyUnlockedBridge) {
    unlockLines.push("Dragon's Bridge (Mixed Review) is now open!");
  }

  const unlockBanner =
    unlockLines.length > 0
      ? `<div class="unlock-banner">${unlockLines.map(escapeHtml).join('<br>')}</div>`
      : '';

  const title = isMixedReview ? "Dragon's Bridge Crossed!" : `${lesson.shieldName} Earned!`;
  const subtitle = isMixedReview
    ? 'Amazing job spotting different parts of speech across the realms!'
    : viaQuickReview
      ? `Awesome Quick Review! You conquered ${lesson.realmName} and brought home your Quest Shield!`
      : `You conquered ${lesson.realmName} and brought home your Quest Shield!`;

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(isMixedReview ? 'gold' : lesson.accent || 'gold')}">
      <section class="scroll-card center-card">
        <div class="victory-crest shield-pop" aria-hidden="true">${isMixedReview ? ICONS.gem : ICONS.shield}</div>
        <div class="scroll-kicker">${isMixedReview ? 'Mixed Review Complete' : `${escapeHtml(lesson.realmName)} Complete`}</div>
        <h1 class="scroll-title">${escapeHtml(title)}</h1>
        <p class="rule-summary">${escapeHtml(subtitle)}</p>

        <div class="victory-stars" role="img" aria-label="${stars} out of 3 gold stars">
          ${starsMarkup}
        </div>

        <div class="score-pill-row">
          <div class="score-stat">
            <div class="score-stat-num">${firstTryCorrect} / ${total}</div>
            <div class="score-stat-label">First-Try Answers</div>
          </div>
          <div class="score-stat">
            <div class="score-stat-num">${accuracy}%</div>
            <div class="score-stat-label">First-Try Accuracy</div>
          </div>
        </div>

        ${unlockBanner}

        <div class="center-actions">
          <button type="button" class="btn btn-primary btn-lg" id="victory-map-btn">Return to Map</button>
          <button type="button" class="btn btn-gold btn-lg" id="victory-replay-btn">
            ${isMixedReview ? 'Cross Again' : 'Play Again'}
          </button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#victory-map-btn').addEventListener('click', renderMap);
  appRoot.querySelector('#victory-replay-btn').addEventListener('click', () => {
    if (isMixedReview) {
      startMixedReview();
    } else {
      renderIntroScroll(lesson);
    }
  });
}

function renderError(message, err) {
  clearActiveView();
  setHeaderRuleButton(false, null);
  console.error(message, err);

  appRoot.innerHTML = `
    <div class="view-stack">
      <section class="card center-card">
        <h1 class="scroll-title">Oops! A Dragon Dropped the Scroll</h1>
        <p class="rule-summary">${escapeHtml(message)}</p>
        <div class="center-actions">
          <button type="button" class="btn btn-primary btn-lg" id="error-map-btn">Return to Map</button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#error-map-btn').addEventListener('click', () => {
    if (lessonRegistry.length > 0) {
      renderMap();
    } else {
      init();
    }
  });
}

// ==================== Global Event Listeners ====================
homeBtn.addEventListener('click', () => {
  if (lessonRegistry.length > 0) {
    renderMap();
  }
});

headerRuleBtn.addEventListener('click', () => {
  if (activeRuleLesson) {
    openRuleModal(activeRuleLesson);
  }
});

soundToggleBtn.addEventListener('click', () => {
  sound.toggleMute();
});

ruleModalRoot.addEventListener('click', (event) => {
  if (event.target === ruleModalRoot) {
    closeRuleModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !ruleModalRoot.classList.contains('hidden')) {
    closeRuleModal();
  }
});

resetProgressBtn.addEventListener('click', () => {
  if (resetProgressBtn.classList.contains('is-confirm')) {
    window.clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
    resetProgressBtn.classList.remove('is-confirm');
    resetProgressBtn.textContent = 'Reset Progress';
    const fresh = defaultState();
    fresh.muted = state.muted;
    state.completedRealms = fresh.completedRealms;
    state.realmAttempts = fresh.realmAttempts;
    state.mixedReview = fresh.mixedReview;
    saveState(state);
    renderMap();
  } else {
    resetProgressBtn.classList.add('is-confirm');
    resetProgressBtn.textContent = 'Tap again to reset';
    resetConfirmTimer = window.setTimeout(() => {
      resetProgressBtn.classList.remove('is-confirm');
      resetProgressBtn.textContent = 'Reset Progress';
    }, 4000);
  }
});

// ==================== Boot ====================
async function init() {
  syncSoundButton();
  try {
    const response = await fetch(REGISTRY_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading ${REGISTRY_URL}`);
    }
    const registry = await response.json();
    lessonRegistry = Array.isArray(registry.lessons) ? registry.lessons : [];
    renderMap();
  } catch (err) {
    renderError(
      'Make sure Grammar Quest is served from a web server (like GitHub Pages or localhost) so it can load the lesson scrolls.',
      err
    );
  }
}

init();
