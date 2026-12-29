// Grammar Quest — Main Application
// Loads lessons dynamically from data/lessons/index.json so new parts of speech
// can be added without modifying engine or app code.

import {
  createSoundFX,
  escapeHtml,
  renderSentenceDissectionDrill,
  renderSortDrill,
  renderTagDrill,
  shuffle,
  SpeechHelper,
} from './engine.js';

const STORAGE_KEY = 'grammar_quest_progress_v1';
const REGISTRY_URL = 'data/lessons/index.json';
const CHECKPOINTS_URL = 'data/lessons/checkpoints.json';
const KEEP_CHALLENGES_URL = 'data/lessons/keep-challenges.json';
const PASS_THRESHOLD = 80;
const MAX_MISTAKE_LOG = 20;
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

  crown: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 46 L14 20 L25 32 L32 14 L39 32 L50 20 L54 46 Z" fill="#E8B85B" stroke="#2C1E14" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="10" y="45" width="44" height="8" rx="3" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.6"/>
    <circle cx="14" cy="18" r="3.6" fill="#B83B2A" stroke="#2C1E14" stroke-width="1.8"/>
    <circle cx="32" cy="12" r="4" fill="#2B4C7E" stroke="#2C1E14" stroke-width="1.8"/>
    <circle cx="50" cy="18" r="3.6" fill="#2E6F40" stroke="#2C1E14" stroke-width="1.8"/>
    <circle cx="24" cy="49" r="2.2" fill="#FFFDF5"/>
    <circle cx="32" cy="49" r="2.2" fill="#FFFDF5"/>
    <circle cx="40" cy="49" r="2.2" fill="#FFFDF5"/>
  </svg>`,

  mirror: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="32" cy="25" rx="15" ry="18" fill="#1F6E78" stroke="#2C1E14" stroke-width="2.6"/>
    <ellipse cx="32" cy="25" rx="10.5" ry="13.5" fill="#D5EEF2" stroke="#E8B85B" stroke-width="2"/>
    <path d="M26 17 L32 13 M25 24 L35 18" stroke="#FFFDF5" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M28 43 L27 56 H37 L36 43 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="32" cy="49" r="2.2" fill="#FFFDF5"/>
  </svg>`,

  feather: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M49 11 C34 11 20 22 18 40 L26 46 C42 44 53 30 53 15 C53 12 51.5 11 49 11 Z" fill="#8C5999" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12 53 L47 16" stroke="#FAF3E0" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M28 24 L29 34 M36 18 L37 28" stroke="#E4C8EC" stroke-width="2" stroke-linecap="round"/>
    <circle cx="13" cy="52" r="2.4" fill="#2C1E14"/>
  </svg>`,

  compass: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="32" cy="32" r="22" fill="#FBF0D3" stroke="#A6631B" stroke-width="4.5"/>
    <circle cx="32" cy="32" r="22" stroke="#2C1E14" stroke-width="2.4"/>
    <polygon points="32,14 38,32 32,30 26,32" fill="#B83B2A" stroke="#2C1E14" stroke-width="1.6" stroke-linejoin="round"/>
    <polygon points="32,50 38,32 32,34 26,32" fill="#2B4C7E" stroke="#2C1E14" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="3.4" fill="#E8B85B" stroke="#2C1E14" stroke-width="1.6"/>
  </svg>`,

  knot: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="10" y="22" width="26" height="20" rx="10" fill="none" stroke="#3C4B8C" stroke-width="7"/>
    <rect x="10" y="22" width="26" height="20" rx="10" fill="none" stroke="#2C1E14" stroke-width="1.8"/>
    <rect x="28" y="22" width="26" height="20" rx="10" fill="none" stroke="#C88A2B" stroke-width="7"/>
    <rect x="28" y="22" width="26" height="20" rx="10" fill="none" stroke="#2C1E14" stroke-width="1.8"/>
  </svg>`,

  horn: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 36 C12 31 18 28 24 28 L44 17 V47 L24 38 C18 38 12 39 12 36 Z" fill="#E8B85B" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="44" cy="32" rx="5.5" ry="15" fill="#9E2F3E" stroke="#2C1E14" stroke-width="2.4"/>
    <path d="M22 37 L26 48" stroke="#9E2F3E" stroke-width="4" stroke-linecap="round"/>
    <path d="M52 21 L57 17 M54 32 H59 M52 43 L57 47" stroke="#C88A2B" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  flame: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M33 8 C37 19 49 26 49 39 C49 49 41.5 56 32 56 C22.5 56 15 49 15 39 C15 31 20 25 23 21 C23 26 26 29 29 28 C28 21 30 14 33 8 Z" fill="#D97706" stroke="#2C1E14" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M33 24 C36 30 41 34 41 41 C41 46.5 37 50 32 50 C27 50 23 46.5 23 41 C23 36 27 32 30 29 C30.5 31.5 32 32.5 33 24 Z" fill="#FBF0D3" stroke="#B83B2A" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`,

  gate: `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10 54 V20 H18 V12 H26 V20 H38 V12 H46 V20 H54 V54 H40 V38 C40 32 36.5 28 32 28 C27.5 28 24 32 24 38 V54 Z" fill="#EFE2C1" stroke="#2C1E14" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 54 V38 C24 32 27.5 28 32 28 C36.5 28 40 32 40 38 V54 Z" fill="#2B4C7E" stroke="#2C1E14" stroke-width="2.2"/>
    <line x1="28" y1="31" x2="28" y2="54" stroke="#C88A2B" stroke-width="2"/>
    <line x1="36" y1="31" x2="36" y2="54" stroke="#C88A2B" stroke-width="2"/>
    <line x1="24" y1="42" x2="40" y2="42" stroke="#C88A2B" stroke-width="2"/>
  </svg>`,
};

const ACCENT_PALETTE = {
  'royal-blue': { fill: '#2B4C7E', rim: '#1F3860' },
  'forest-green': { fill: '#2E6F40', rim: '#21522F' },
  ember: { fill: '#B83B2A', rim: '#8E2B1E' },
  teal: { fill: '#1F6E78', rim: '#154E56' },
  plum: { fill: '#6B3E75', rim: '#4D2B54' },
  ochre: { fill: '#A6631B', rim: '#7A4710' },
  indigo: { fill: '#3C4B8C', rim: '#2A3566' },
  crimson: { fill: '#9E2F3E', rim: '#75202C' },
  gold: { fill: '#C88A2B', rim: '#9B6619' },
};

function getSvgInner(svgMarkup) {
  const match = String(svgMarkup || '').match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  return match ? match[1] : '';
}

/**
 * Renders a medieval shield containing the realm's matching emblem icon.
 * @param {{ icon?: string, accent?: string }} entry
 * @param {{ earned?: boolean }} [opts]
 */
function renderRealmShield(entry, { earned = true } = {}) {
  const emblemKey = !entry?.icon || entry.icon === 'shield' ? 'sword' : entry.icon;
  const emblemInner = getSvgInner(ICONS[emblemKey] || ICONS.sword);
  const colors = ACCENT_PALETTE[entry?.accent] || ACCENT_PALETTE['royal-blue'];

  if (!earned) {
    return `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M32 5 L53 13 L51 33 C50 44.5 42.5 53 32 59 C21.5 53 14 44.5 13 33 L11 13 Z" fill="#EFE2C1" stroke="#BFA371" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>
      <g opacity="0.34">
        <svg x="14" y="12" width="36" height="36" viewBox="0 0 64 64">${emblemInner}</svg>
      </g>
    </svg>`;
  }

  return `<svg class="svg-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M32 4 L54 12 L52 33 C51 45 43 54 32 60 C21 54 13 45 12 33 L10 12 Z" fill="#C88A2B" stroke="#2C1E14" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M32 9 L49 15.5 L47.5 32.5 C46.7 42.2 40.5 49.5 32 54.4 C23.5 49.5 17.3 42.2 16.5 32.5 L15 15.5 Z" fill="${colors.fill}" stroke="${colors.rim}" stroke-width="1"/>
    <circle cx="32" cy="30" r="16.5" fill="#FFFDF5" fill-opacity="0.94" stroke="#E8B85B" stroke-width="1.4"/>
    <svg x="17" y="15" width="30" height="30" viewBox="0 0 64 64">${emblemInner}</svg>
  </svg>`;
}

const PROFILE_AVATARS = ['dragon', 'shield', 'sword', 'lantern', 'gem', 'crown'];
const PRESET_NAMES = ['Brave Knight', 'Dragon Rider', 'Star Explorer', 'Wise Owl'];

function createProfile({
  id,
  name = 'Explorer',
  avatar = 'dragon',
  completedRealms = {},
  realmAttempts = {},
  completedCheckpoints = {},
  checkpointAttempts = {},
  mistakeLog = [],
  dailyDrill,
  mixedReview,
  keepChallenge,
} = {}) {
  const safeMistakes = Array.isArray(mistakeLog)
    ? mistakeLog
        .filter((m) => m && typeof m.pos === 'string' && m.pos.trim())
        .map((m) => ({
          pos: String(m.pos),
          mode: String(m.mode || 'sort'),
          itemKey: String(m.itemKey || ''),
        }))
        .slice(-MAX_MISTAKE_LOG)
    : [];

  return {
    id: id || `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || 'Explorer').trim().slice(0, 20) || 'Explorer',
    avatar: PROFILE_AVATARS.includes(avatar) ? avatar : 'dragon',
    createdAt: new Date().toISOString(),
    completedRealms: completedRealms && typeof completedRealms === 'object' ? completedRealms : {},
    realmAttempts: realmAttempts && typeof realmAttempts === 'object' ? realmAttempts : {},
    completedCheckpoints:
      completedCheckpoints && typeof completedCheckpoints === 'object' ? completedCheckpoints : {},
    checkpointAttempts:
      checkpointAttempts && typeof checkpointAttempts === 'object' ? checkpointAttempts : {},
    mistakeLog: safeMistakes,
    dailyDrill:
      dailyDrill && typeof dailyDrill === 'object'
        ? {
            lastCompletedDate:
              typeof dailyDrill.lastCompletedDate === 'string' ? dailyDrill.lastCompletedDate : null,
            streak: Number(dailyDrill.streak) || 0,
            totalCompleted: Number(dailyDrill.totalCompleted) || 0,
            bestAccuracy: Number(dailyDrill.bestAccuracy) || 0,
          }
        : { lastCompletedDate: null, streak: 0, totalCompleted: 0, bestAccuracy: 0 },
    mixedReview:
      mixedReview && typeof mixedReview === 'object'
        ? {
            bestAccuracy: Number(mixedReview.bestAccuracy) || 0,
            completedCount: Number(mixedReview.completedCount) || 0,
          }
        : { bestAccuracy: 0, completedCount: 0 },
    keepChallenge:
      keepChallenge && typeof keepChallenge === 'object'
        ? {
            bestAccuracy: Number(keepChallenge.bestAccuracy) || 0,
            completedCount: Number(keepChallenge.completedCount) || 0,
          }
        : { bestAccuracy: 0, completedCount: 0 },
  };
}

// Default persisted state (v2 multi-profile schema)
function defaultState() {
  const starter = createProfile({ id: 'p_default', name: 'Explorer', avatar: 'dragon' });
  return {
    version: 2,
    activeProfileId: starter.id,
    muted: false,
    profiles: [starter],
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultState();

    // v2 multi-profile format
    if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
      const profiles = parsed.profiles.map((p) => createProfile(p));
      const activeExists = profiles.some((p) => p.id === parsed.activeProfileId);
      return {
        version: 2,
        activeProfileId: activeExists ? parsed.activeProfileId : profiles[0].id,
        muted: Boolean(parsed.muted),
        profiles,
      };
    }

    // Seamless migration from v1 single-user format
    const migrated = createProfile({
      id: 'p_default',
      name: 'Explorer',
      avatar: 'dragon',
      completedRealms: parsed.completedRealms,
      realmAttempts: parsed.realmAttempts,
      mixedReview: parsed.mixedReview,
      keepChallenge: parsed.keepChallenge,
    });
    const next = {
      version: 2,
      activeProfileId: migrated.id,
      muted: Boolean(parsed.muted),
      profiles: [migrated],
    };
    saveState(next);
    return next;
  } catch {
    return defaultState();
  }
}

function getActiveProfile() {
  let profile = state.profiles.find((p) => p.id === state.activeProfileId);
  if (!profile) {
    profile = state.profiles[0];
    state.activeProfileId = profile.id;
  }
  return profile;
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
let checkpointRegistry = [];
const lessonCache = new Map();
let activeCleanup = null;
let activeRuleLesson = null;
let lastFocusedBeforeModal = null;
let lastFocusedBeforeProfileModal = null;
let lastFocusedBeforeTroubleModal = null;
let resetConfirmTimer = null;

// DOM references
const appRoot = document.getElementById('app-root');
const ruleModalRoot = document.getElementById('rule-modal-root');
const profileModalRoot = document.getElementById('profile-modal-root');
const troubleModalRoot = document.getElementById('trouble-modal-root');
const homeBtn = document.getElementById('home-btn');
const profileBtn = document.getElementById('profile-btn');
const profileBtnIcon = document.getElementById('profile-btn-icon');
const profileBtnLabel = document.getElementById('profile-btn-label');
const headerRuleBtn = document.getElementById('header-rule-btn');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const soundBtnIcon = document.getElementById('sound-btn-icon');
const soundBtnLabel = document.getElementById('sound-btn-label');
const resetProgressBtn = document.getElementById('reset-progress-btn');

// Populate static header icons
document.getElementById('brand-icon').innerHTML = ICONS.shield;
document.getElementById('rule-btn-icon').innerHTML = ICONS.scroll;

function syncProfileButton() {
  const profile = getActiveProfile();
  profileBtnIcon.innerHTML = ICONS[profile.avatar] || ICONS.dragon;
  profileBtnLabel.textContent = profile.name;
  profileBtn.setAttribute('aria-label', `Active explorer: ${profile.name}. Tap to switch or add a profile.`);
}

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

function getLocalDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function pickWeighted(items, weightFn) {
  const weights = items.map((item) => Math.max(0.1, Number(weightFn(item)) || 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function recordMistake({ pos, mode = 'sort', itemKey = '' } = {}) {
  if (!pos) return;
  const known = lessonRegistry.length === 0 || lessonRegistry.some((e) => e.id === pos);
  if (!known) return;
  const profile = getActiveProfile();
  profile.mistakeLog.push({
    pos: String(pos),
    mode: String(mode || 'sort'),
    itemKey: String(itemKey || ''),
  });
  if (profile.mistakeLog.length > MAX_MISTAKE_LOG) {
    profile.mistakeLog = profile.mistakeLog.slice(-MAX_MISTAKE_LOG);
  }
  saveState(state);
}

function redeemMistake(pos) {
  if (!pos) return false;
  const profile = getActiveProfile();
  const idx = profile.mistakeLog.findIndex((m) => m.pos === pos);
  if (idx === -1) return false;
  profile.mistakeLog.splice(idx, 1);
  saveState(state);
  return true;
}

function getTroubleCounts(profile, allowedPosIds = null) {
  const allowed = allowedPosIds ? new Set(allowedPosIds) : null;
  const counts = new Map();
  for (const entry of profile.mistakeLog || []) {
    if (allowed && !allowed.has(entry.pos)) continue;
    counts.set(entry.pos, (counts.get(entry.pos) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([pos, count]) => ({ pos, count }))
    .sort((a, b) => b.count - a.count);
}

function closeTroubleModal() {
  if (troubleModalRoot.classList.contains('hidden')) return;
  troubleModalRoot.classList.add('hidden');
  troubleModalRoot.innerHTML = '';
  if (lastFocusedBeforeTroubleModal && typeof lastFocusedBeforeTroubleModal.focus === 'function') {
    lastFocusedBeforeTroubleModal.focus({ preventScroll: true });
  }
}

async function openTroubleModal() {
  closeRuleModal();
  closeProfileModal();
  lastFocusedBeforeTroubleModal = document.activeElement;

  const profile = getActiveProfile();
  const totalLogged = profile.mistakeLog.length;
  const countMap = new Map();
  for (const m of profile.mistakeLog) {
    countMap.set(m.pos, (countMap.get(m.pos) || 0) + 1);
  }
  const maxCount = Math.max(1, ...countMap.values());

  const rows = lessonRegistry
    .filter((entry, idx) => isRealmUnlocked(idx) || countMap.has(entry.id))
    .map((entry) => {
      const count = countMap.get(entry.id) || 0;
      const pct = count > 0 ? Math.max(12, Math.round((count / maxCount) * 100)) : 0;
      return `
        <div class="trouble-row" data-accent="${escapeHtml(entry.accent || 'royal-blue')}">
          <div class="trouble-row-emblem" aria-hidden="true">${renderRealmShield(entry, { earned: Boolean(profile.completedRealms[entry.id]) })}</div>
          <div class="trouble-row-main">
            <div class="trouble-row-top">
              <span class="trouble-row-name">${escapeHtml(entry.title.replace(/^The\s+/i, ''))}</span>
              <span class="trouble-count-pill ${count > 0 ? 'has-misses' : 'is-clear'}">${count > 0 ? `${count} recent ${count === 1 ? 'miss' : 'misses'}` : 'Clear ✓'}</span>
            </div>
            <div class="trouble-bar-track" aria-hidden="true">
              <div class="trouble-bar-fill" style="width: ${pct}%;"></div>
            </div>
          </div>
          <button type="button" class="btn btn-parchment trouble-rule-btn" data-trouble-rule="${escapeHtml(entry.id)}">
            Rule
          </button>
        </div>
      `;
    })
    .join('');

  troubleModalRoot.innerHTML = `
    <div class="scroll-card modal-panel" data-accent="gold">
      <div class="scroll-header">
        <div class="scroll-badge-row">
          <div class="scroll-icon-box" aria-hidden="true">${ICONS.scroll}</div>
          <div>
            <div class="scroll-kicker">${escapeHtml(profile.name)} • Rolling Memory (${totalLogged} / ${MAX_MISTAKE_LOG})</div>
            <h2 class="scroll-title" id="trouble-modal-title">Trouble Spots</h2>
          </div>
        </div>
      </div>

      <p class="neutral-tip" style="text-align: left; margin-bottom: 14px;">
        Grammar Quest remembers your last <strong>${MAX_MISTAKE_LOG}</strong> tricky misses. Getting a part of speech right on the first try in the <strong>Daily Drill</strong> clears its oldest miss!
      </p>

      <div class="trouble-list" role="list">
        ${rows}
      </div>

      <div class="scroll-actions" style="margin-top: 20px;">
        <span></span>
        <button type="button" class="btn btn-primary btn-lg" id="trouble-close-btn">Done</button>
      </div>
    </div>
  `;

  troubleModalRoot.classList.remove('hidden');
  troubleModalRoot.querySelector('#trouble-close-btn').addEventListener('click', closeTroubleModal);
  troubleModalRoot.querySelectorAll('[data-trouble-rule]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const entry = lessonRegistry.find((item) => item.id === btn.dataset.troubleRule);
      if (!entry) return;
      try {
        const lesson = await loadLesson(entry);
        closeTroubleModal();
        openRuleModal(lesson);
      } catch (err) {
        console.error('Could not open rule card', err);
      }
    });
  });
  troubleModalRoot.querySelector('#trouble-close-btn').focus();
}

// ==================== Unlock Logic ====================
function getCheckpointAfter(realmId) {
  return checkpointRegistry.find((cp) => cp.afterRealmId === realmId) || null;
}

function getCheckpointBefore(realmId) {
  return checkpointRegistry.find((cp) => cp.gatesRealmId === realmId) || null;
}

function isCheckpointUnlocked(cp) {
  if (!cp) return false;
  const profile = getActiveProfile();
  return Boolean(
    profile.completedRealms[cp.afterRealmId] ||
    profile.completedCheckpoints[cp.id]
  );
}

function isRealmUnlocked(index) {
  if (index === 0) return true;
  const profile = getActiveProfile();
  const current = lessonRegistry[index];
  const prev = lessonRegistry[index - 1];
  if (current && profile.completedRealms[current.id]) return true;
  const gatingCp = current ? getCheckpointBefore(current.id) : null;
  if (gatingCp) {
    return Boolean(profile.completedCheckpoints[gatingCp.id]);
  }
  return Boolean(prev && profile.completedRealms[prev.id]);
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
          <div class="scroll-icon-box" aria-hidden="true">${renderRealmShield(lesson, { earned: true })}</div>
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

// ==================== Profile Switcher Modal ====================
function openProfileModal(mode = 'list') {
  closeRuleModal();
  lastFocusedBeforeProfileModal = document.activeElement;
  let pendingDeleteId = null;
  let pendingDeleteTimer = null;

  function renderProfileModalContent(viewMode) {
    const active = getActiveProfile();
    const totalRealms = lessonRegistry.length;

    if (viewMode === 'create' || viewMode === 'edit') {
      const isEdit = viewMode === 'edit';
      let selectedAvatar = isEdit ? active.avatar : 'crown';
      const initialName = isEdit ? active.name : '';

      const avatarButtons = PROFILE_AVATARS.map(
        (iconKey) => `
          <button
            type="button"
            class="avatar-option ${iconKey === selectedAvatar ? 'is-selected' : ''}"
            data-avatar="${iconKey}"
            aria-label="Choose ${iconKey} avatar"
            aria-pressed="${iconKey === selectedAvatar}"
          >
            ${ICONS[iconKey]}
          </button>`
      ).join('');

      const presetButtons = PRESET_NAMES.map(
        (preset) => `<button type="button" class="preset-chip" data-preset-name="${escapeHtml(preset)}">${escapeHtml(preset)}</button>`
      ).join('');

      profileModalRoot.innerHTML = `
        <div class="scroll-card modal-panel" data-accent="gold">
          <div class="scroll-header">
            <div class="scroll-badge-row">
              <div class="scroll-icon-box" aria-hidden="true">${ICONS[selectedAvatar]}</div>
              <div>
                <div class="scroll-kicker">Explorer Hall</div>
                <h2 class="scroll-title" id="profile-modal-title">${isEdit ? 'Edit Explorer' : 'New Explorer'}</h2>
              </div>
            </div>
          </div>

          <div class="profile-form">
            <label class="examples-label" for="profile-name-input">Explorer Name</label>
            <input
              id="profile-name-input"
              class="profile-input"
              type="text"
              maxlength="20"
              placeholder="Pick a name below or type one"
              value="${escapeHtml(initialName)}"
              autocomplete="off"
            >

            <div class="examples-label" style="margin-top: 12px;">Quick Names (No typing needed!)</div>
            <div class="preset-chips">${presetButtons}</div>

            <div class="examples-label" style="margin-top: 16px;">Choose an Emblem</div>
            <div class="avatar-picker" role="group" aria-label="Choose explorer emblem">${avatarButtons}</div>
          </div>

          <div class="scroll-actions" style="margin-top: 20px;">
            <button type="button" class="btn btn-subtle" id="profile-form-cancel-btn">Cancel</button>
            <button type="button" class="btn btn-primary btn-lg" id="profile-form-save-btn">
              ${isEdit ? 'Save Explorer' : 'Add Explorer →'}
            </button>
          </div>
        </div>
      `;

      const nameInput = profileModalRoot.querySelector('#profile-name-input');
      const avatarBtns = Array.from(profileModalRoot.querySelectorAll('.avatar-option'));
      const headerIcon = profileModalRoot.querySelector('.scroll-icon-box');

      avatarBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedAvatar = btn.dataset.avatar;
          avatarBtns.forEach((b) => {
            const selected = b.dataset.avatar === selectedAvatar;
            b.classList.toggle('is-selected', selected);
            b.setAttribute('aria-pressed', String(selected));
          });
          headerIcon.innerHTML = ICONS[selectedAvatar] || ICONS.dragon;
        });
      });

      profileModalRoot.querySelectorAll('.preset-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          nameInput.value = chip.dataset.presetName;
        });
      });

      profileModalRoot.querySelector('#profile-form-cancel-btn').addEventListener('click', () => {
        renderProfileModalContent('list');
      });

      profileModalRoot.querySelector('#profile-form-save-btn').addEventListener('click', () => {
        const cleaned = nameInput.value.trim().slice(0, 20) || 'Explorer';
        if (isEdit) {
          active.name = cleaned;
          active.avatar = selectedAvatar;
        } else {
          const created = createProfile({ name: cleaned, avatar: selectedAvatar });
          state.profiles.push(created);
          state.activeProfileId = created.id;
        }
        saveState(state);
        syncProfileButton();
        closeProfileModal();
        renderMap();
      });

      return;
    }

    const rows = state.profiles
      .map((profile) => {
        const isCurrent = profile.id === active.id;
        const shields = lessonRegistry.filter((l) => Boolean(profile.completedRealms[l.id])).length;
        const isConfirmingDelete = pendingDeleteId === profile.id;
        const deleteBtn =
          state.profiles.length > 1
            ? `<button
                 type="button"
                 class="btn btn-subtle profile-del-btn ${isConfirmingDelete ? 'is-confirm' : ''}"
                 data-delete-profile="${escapeHtml(profile.id)}"
               >
                 ${isConfirmingDelete ? 'Tap again' : 'Remove'}
               </button>`
            : '';

        return `
          <div class="profile-row ${isCurrent ? 'is-active' : ''}">
            <div class="profile-row-avatar" aria-hidden="true">${ICONS[profile.avatar] || ICONS.dragon}</div>
            <div class="profile-row-info">
              <div class="profile-row-name">
                ${escapeHtml(profile.name)}
                ${isCurrent ? '<span class="pill pill-status-done">Playing</span>' : ''}
              </div>
              <div class="profile-row-stats">${shields}/${totalRealms} Shields</div>
            </div>
            <div class="profile-row-actions">
              ${
                isCurrent
                  ? `<button type="button" class="btn btn-parchment" id="profile-edit-current-btn">Edit</button>`
                  : `<button type="button" class="btn btn-primary" data-switch-profile="${escapeHtml(profile.id)}">Switch</button>`
              }
              ${deleteBtn}
            </div>
          </div>
        `;
      })
      .join('');

    profileModalRoot.innerHTML = `
      <div class="scroll-card modal-panel" data-accent="gold">
        <div class="scroll-header">
          <div class="scroll-badge-row">
            <div class="scroll-icon-box" aria-hidden="true">${ICONS.crown}</div>
            <div>
              <div class="scroll-kicker">Explorer Hall</div>
              <h2 class="scroll-title" id="profile-modal-title">Choose Your Explorer</h2>
            </div>
          </div>
        </div>

        <div class="profile-list" role="list">
          ${rows}
        </div>

        <div class="scroll-actions" style="margin-top: 20px;">
          <button type="button" class="btn btn-gold" id="profile-add-new-btn">+ Add Explorer</button>
          <button type="button" class="btn btn-primary btn-lg" id="profile-close-btn">Done</button>
        </div>
      </div>
    `;

    profileModalRoot.querySelector('#profile-close-btn').addEventListener('click', closeProfileModal);
    profileModalRoot.querySelector('#profile-add-new-btn').addEventListener('click', () => {
      renderProfileModalContent('create');
    });

    const editBtn = profileModalRoot.querySelector('#profile-edit-current-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => renderProfileModalContent('edit'));
    }

    profileModalRoot.querySelectorAll('[data-switch-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeProfileId = btn.dataset.switchProfile;
        saveState(state);
        syncProfileButton();
        closeProfileModal();
        renderMap();
      });
    });

    profileModalRoot.querySelectorAll('[data-delete-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.deleteProfile;
        if (pendingDeleteId === targetId) {
          window.clearTimeout(pendingDeleteTimer);
          pendingDeleteId = null;
          state.profiles = state.profiles.filter((p) => p.id !== targetId);
          if (state.activeProfileId === targetId) {
            state.activeProfileId = state.profiles[0].id;
          }
          saveState(state);
          syncProfileButton();
          renderMap();
          renderProfileModalContent('list');
        } else {
          pendingDeleteId = targetId;
          if (pendingDeleteTimer) window.clearTimeout(pendingDeleteTimer);
          renderProfileModalContent('list');
          pendingDeleteTimer = window.setTimeout(() => {
            pendingDeleteId = null;
            if (!profileModalRoot.classList.contains('hidden')) {
              renderProfileModalContent('list');
            }
          }, 4000);
        }
      });
    });
  }

  profileModalRoot.classList.remove('hidden');
  renderProfileModalContent(mode);
  const focusEl = profileModalRoot.querySelector('#profile-close-btn, #profile-name-input');
  if (focusEl) focusEl.focus();
}

function closeProfileModal() {
  if (profileModalRoot.classList.contains('hidden')) return;
  profileModalRoot.classList.add('hidden');
  profileModalRoot.innerHTML = '';
  if (lastFocusedBeforeProfileModal && typeof lastFocusedBeforeProfileModal.focus === 'function') {
    lastFocusedBeforeProfileModal.focus({ preventScroll: true });
  }
}

// ==================== Views ====================
function renderMap() {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, null);

  const profile = getActiveProfile();
  const earnedCount = lessonRegistry.filter((l) => Boolean(profile.completedRealms[l.id])).length;
  const unlockedEntries = getUnlockedEntries();
  const bridgeUnlocked = isMixedReviewUnlocked();

  const shelfSlots = lessonRegistry
    .map((entry) => {
      const earned = Boolean(profile.completedRealms[entry.id]);
      return `
        <span class="shield-slot ${earned ? 'is-earned' : 'is-empty'}" data-accent="${escapeHtml(entry.accent || 'royal-blue')}">
          <span class="shield-slot-icon" aria-hidden="true">${renderRealmShield(entry, { earned })}</span>
          <span>${escapeHtml(entry.title.replace(/^The\s+/i, ''))}</span>
        </span>
      `;
    })
    .join('');

  const realmsMarkup = lessonRegistry
    .map((entry, idx) => {
      const unlocked = isRealmUnlocked(idx);
      const record = profile.completedRealms[entry.id];
      const completed = Boolean(record);

      let statusPill;
      const attemptRecord = profile.realmAttempts[entry.id];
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

      const cpAfter = getCheckpointAfter(entry.id);
      const cpUnlocked = cpAfter ? isCheckpointUnlocked(cpAfter) : false;
      const cpRecord = cpAfter ? profile.completedCheckpoints[cpAfter.id] : null;
      const cpAttempt = cpAfter ? profile.checkpointAttempts[cpAfter.id] : null;
      const cpCleared = Boolean(cpRecord);

      let cpMarkup = '';
      if (cpAfter) {
        let cpStatusPill;
        if (cpCleared) {
          cpStatusPill = `<span class="pill pill-status-done">Gate Cleared • Best ${cpRecord.bestAccuracy}%</span>`;
        } else if (cpUnlocked && cpAttempt && cpAttempt.attempts > 0) {
          cpStatusPill = `<span class="pill pill-status-ready">Best: ${cpAttempt.bestAccuracy}% • Need ${PASS_THRESHOLD}%</span>`;
        } else if (cpUnlocked) {
          cpStatusPill = `<span class="pill pill-status-ready">Mandatory Gate • Need ${PASS_THRESHOLD}%</span>`;
        } else {
          cpStatusPill = `<span class="pill pill-status-locked">Locked</span>`;
        }

        const cpBtn = cpUnlocked
          ? `<button type="button" class="btn ${cpCleared ? 'btn-gold' : 'btn-primary'} btn-lg" data-start-checkpoint="${escapeHtml(cpAfter.id)}">
               ${cpCleared ? 'Replay Gate' : 'Challenge Gate →'}
             </button>`
          : `<button type="button" class="btn btn-parchment btn-lg" disabled>
               <span class="btn-icon-slot" aria-hidden="true">${ICONS.lock}</span>
               <span>Locked</span>
             </button>`;

        cpMarkup = `
          <div class="path-connector ${cpUnlocked ? 'is-active' : ''}" aria-hidden="true"></div>
          <article class="realm-card checkpoint-card ${cpCleared ? 'is-completed' : ''} ${cpUnlocked ? 'is-unlocked' : 'is-locked'}" data-accent="${escapeHtml(cpAfter.accent || 'gold')}">
            <div class="realm-emblem" aria-hidden="true">
              ${cpUnlocked ? ICONS.gate : ICONS.lock}
              ${cpCleared ? `<span class="realm-check-badge">${ICONS.check}</span>` : ''}
            </div>
            <div class="realm-body">
              <div class="realm-meta">
                <span class="pill pill-lesson">${escapeHtml(cpAfter.kicker || 'Checkpoint')}</span>
                ${cpStatusPill}
              </div>
              <h3 class="realm-name">${escapeHtml(cpAfter.title)}</h3>
              <p class="realm-subtitle">${escapeHtml(cpAfter.subtitle)}</p>
            </div>
            <div class="realm-action">
              ${cpBtn}
            </div>
          </article>
        `;
      }

      const connector =
        idx < lessonRegistry.length - 1
          ? `<div class="path-connector ${(cpAfter ? cpCleared : completed) ? 'is-active' : ''}" aria-hidden="true"></div>`
          : '';

      return `
        <article class="realm-card ${completed ? 'is-completed' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}" data-accent="${escapeHtml(entry.accent || 'royal-blue')}">
          <div class="realm-emblem" aria-hidden="true">
            ${unlocked ? renderRealmShield(entry, { earned: true }) : ICONS.lock}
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
        ${cpMarkup}
        ${connector}
      `;
    })
    .join('');

  const bridgeNames = unlockedEntries.map((e) => e.realmName).join(' & ');
  const bridgeStatus = bridgeUnlocked
    ? profile.mixedReview.completedCount > 0
      ? `<span class="pill pill-status-done">Crossed ${profile.mixedReview.completedCount}× • Best ${profile.mixedReview.bestAccuracy}%</span>`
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

  const keepUnlocked = earnedCount === lessonRegistry.length && lessonRegistry.length > 0;
  const keepStatus = keepUnlocked
    ? profile.keepChallenge.completedCount > 0
      ? `<span class="pill pill-status-done">Conquered ${profile.keepChallenge.completedCount}× • Best ${profile.keepChallenge.bestAccuracy}%</span>`
      : `<span class="pill pill-status-ready">Gates Are Open!</span>`
    : `<span class="pill pill-status-locked">${earnedCount}/${lessonRegistry.length} Shields</span>`;

  const keepMarkup = `
    <div class="path-connector ${keepUnlocked ? 'is-active' : ''}" aria-hidden="true"></div>
    <article class="realm-card keep-card ${keepUnlocked ? 'is-unlocked' : 'is-locked'}" data-accent="crimson">
      <div class="realm-emblem" aria-hidden="true">
        ${keepUnlocked ? ICONS.crown : ICONS.lock}
      </div>

      <div class="realm-body">
        <div class="realm-meta">
          <span class="pill pill-lesson">Grand Finale</span>
          ${keepStatus}
        </div>
        <h3 class="realm-name">Dragon's Keep</h3>
        <p class="realm-subtitle">
          ${
            keepUnlocked
              ? 'Mixed 4-choice Sort, Tag sentences, and full-sentence dissection!'
              : `Earn all ${lessonRegistry.length} Quest Shields to enter the Dragon's Keep! (${earnedCount}/${lessonRegistry.length})`
          }
        </p>
      </div>

      <div class="realm-action">
        ${
          keepUnlocked
            ? `<button type="button" class="btn btn-gold btn-lg" id="start-keep-btn">Enter Dragon's Keep →</button>`
            : `<button type="button" class="btn btn-parchment btn-lg" disabled>
                 <span class="btn-icon-slot" aria-hidden="true">${ICONS.lock}</span>
                 <span>Locked</span>
               </button>`
        }
      </div>
    </article>
  `;

  const completedEntries = lessonRegistry.filter((entry) => Boolean(profile.completedRealms[entry.id]));
  const completedIds = completedEntries.map((entry) => entry.id);
  const dailyUnlocked = completedEntries.length >= 1;
  const todayKey = getLocalDateKey(0);
  const doneToday = dailyUnlocked && profile.dailyDrill.lastCompletedDate === todayKey;
  const troubleSummary = getTroubleCounts(profile, completedIds).slice(0, 3);
  const focusPills =
    troubleSummary.length > 0
      ? troubleSummary
          .map(({ pos, count }) => {
            const entry = lessonRegistry.find((e) => e.id === pos);
            const label = entry ? entry.title.replace(/^The\s+/i, '') : pos;
            return `<span class="pill pill-focus" data-accent="${escapeHtml(entry?.accent || 'ember')}">${escapeHtml(label)} (${count})</span>`;
          })
          .join('')
      : '<span class="pill pill-status-ready">Balanced Review</span>';

  const streakPill =
    profile.dailyDrill.streak > 0
      ? `<span class="pill streak-pill">${profile.dailyDrill.streak}-Day Streak</span>`
      : '';

  const dailyMarkup = dailyUnlocked
    ? `
      <article class="realm-card daily-card is-unlocked" data-accent="gold">
        <div class="realm-emblem" aria-hidden="true">${ICONS.flame}</div>
        <div class="realm-body">
          <div class="realm-meta">
            <span class="pill pill-lesson">Daily Drill</span>
            <span class="pill ${doneToday ? 'pill-status-done' : 'pill-status-ready'}">${doneToday ? "Today's Drill Complete ✓" : 'Ready for Today!'}</span>
            ${streakPill}
          </div>
          <h3 class="realm-name">Daily Trouble-Area Drill</h3>
          <p class="realm-subtitle">4 Sort + 4 Tag + 1 Mini Dissection • Clears your oldest misses on first-try wins!</p>
          <div class="daily-focus-row">
            <span class="daily-focus-label">Focus:</span>
            ${focusPills}
          </div>
        </div>
        <div class="realm-action daily-actions">
          <button type="button" class="btn ${doneToday ? 'btn-gold' : 'btn-forest'} btn-lg" id="start-daily-btn">
            ${doneToday ? 'Practice Again →' : 'Start Daily Drill →'}
          </button>
          <button type="button" class="btn btn-parchment" id="open-trouble-btn">
            Trouble Spots (${profile.mistakeLog.length})
          </button>
        </div>
      </article>
    `
    : `
      <article class="realm-card daily-card is-locked" data-accent="gold">
        <div class="realm-emblem" aria-hidden="true">${ICONS.lock}</div>
        <div class="realm-body">
          <div class="realm-meta">
            <span class="pill pill-lesson">Daily Drill</span>
            <span class="pill pill-status-locked">Locked</span>
          </div>
          <h3 class="realm-name">Daily Trouble-Area Drill</h3>
          <p class="realm-subtitle">Earn your first Quest Shield to unlock the Daily Drill and Trouble Spots tracker!</p>
        </div>
        <div class="realm-action">
          <button type="button" class="btn btn-parchment btn-lg" disabled>
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.lock}</span>
            <span>Locked</span>
          </button>
        </div>
      </article>
    `;

  appRoot.innerHTML = `
    <div class="view-stack">
      <section class="map-hero">
        <div>
          <span class="hero-eyebrow">Welcome back, ${escapeHtml(profile.name)} • Parts of Speech</span>
          <h1 class="hero-title">Road to the Dragon's Keep</h1>
          <p class="hero-desc">
            Travel across each realm, master its Rule Card, and earn every Quest Shield on your way to the Dragon's Bridge and Keep!
          </p>
          <div class="shield-shelf" aria-label="${escapeHtml(profile.name)}'s Quest Shields earned">
            <span class="shield-shelf-label">${escapeHtml(profile.name)}'s Shields (${earnedCount}/${lessonRegistry.length}):</span>
            ${shelfSlots}
          </div>
        </div>
        <div class="hero-dragon" aria-hidden="true">${ICONS.dragon}</div>
      </section>

      ${dailyMarkup}

      <h2 class="map-section-title">
        <span class="btn-icon-slot" aria-hidden="true">${ICONS.sword}</span>
        Choose Your Realm
      </h2>

      <section class="quest-path" aria-label="Quest realms">
        ${realmsMarkup}
        ${bridgeMarkup}
        ${keepMarkup}
      </section>
    </div>
  `;

  const dailyBtn = appRoot.querySelector('#start-daily-btn');
  if (dailyBtn) {
    dailyBtn.addEventListener('click', () => startDailyDrill());
  }

  const troubleBtn = appRoot.querySelector('#open-trouble-btn');
  if (troubleBtn) {
    troubleBtn.addEventListener('click', () => openTroubleModal());
  }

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

  appRoot.querySelectorAll('[data-start-checkpoint]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cp = checkpointRegistry.find((item) => item.id === btn.dataset.startCheckpoint);
      if (cp) startCheckpoint(cp);
    });
  });

  const bridgeBtn = appRoot.querySelector('#start-bridge-btn');
  if (bridgeBtn) {
    bridgeBtn.addEventListener('click', () => startMixedReview());
  }

  const keepBtn = appRoot.querySelector('#start-keep-btn');
  if (keepBtn) {
    keepBtn.addEventListener('click', () => startDragonsKeep());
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
            <div class="scroll-icon-box" aria-hidden="true">${renderRealmShield(lesson, { earned: true })}</div>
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
    onMistake: recordMistake,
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
  const totalTagTargets = lesson.tag.sentences.reduce((sum, s) => sum + s.targets.length, 0);

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(lesson.accent || 'royal-blue')}">
      <section class="scroll-card center-card">
        <div class="victory-crest shield-pop" aria-hidden="true">${renderRealmShield(lesson, { earned: true })}</div>
        <div class="scroll-kicker">Stage 1 Complete!</div>
        <h1 class="scroll-title">Well Sorted, Brave Explorer!</h1>
        <p class="rule-summary">
          You got <strong>${sortResult.firstTryCorrect} of ${sortResult.total}</strong> on the first try (${sortPct}%).
          Now let's find all <strong>${totalTagTargets} ${escapeHtml(lesson.tag.targetLabel)}</strong> words hiding inside sentences!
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
    onMistake: recordMistake,
    onBackToMap: renderMap,
    onComplete: (tagResult) => {
      const total = sortResult.total + tagResult.totalTargets;
      const firstTryCorrect = sortResult.firstTryCorrect + tagResult.firstTryTargets;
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
          alreadyMastered: Boolean(getActiveProfile().completedRealms[lesson.id]),
        });
      }
    },
  });
}

function recordAttempt(lessonId, accuracy) {
  const profile = getActiveProfile();
  const prev = profile.realmAttempts[lessonId] || { bestAccuracy: 0, attempts: 0 };
  profile.realmAttempts[lessonId] = {
    bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
    attempts: prev.attempts + 1,
  };
  saveState(state);
}

function handleRealmPass(lesson, firstTryCorrect, total, accuracy, viaQuickReview) {
  const profile = getActiveProfile();
  const wasCompleted = Boolean(profile.completedRealms[lesson.id]);
  const hadBridgeBefore = isMixedReviewUnlocked();
  const prevRecord = profile.completedRealms[lesson.id] || { bestAccuracy: 0, completedCount: 0 };

  profile.completedRealms[lesson.id] = {
    bestAccuracy: Math.max(prevRecord.bestAccuracy, accuracy),
    completedCount: prevRecord.completedCount + 1,
    completedAt: new Date().toISOString(),
  };
  saveState(state);

  const currentIdx = lessonRegistry.findIndex((e) => e.id === lesson.id);
  const cpAfter = getCheckpointAfter(lesson.id);
  const nextEntry = currentIdx >= 0 && currentIdx + 1 < lessonRegistry.length ? lessonRegistry[currentIdx + 1] : null;
  const newlyUnlockedCheckpoint = !wasCompleted && cpAfter ? cpAfter : null;
  const newlyUnlockedRealm = !wasCompleted && !cpAfter && nextEntry ? nextEntry : null;
  const newlyUnlockedBridge = !hadBridgeBefore && isMixedReviewUnlocked();

  renderVictory({
    lesson,
    isMixedReview: false,
    firstTryCorrect,
    total,
    accuracy,
    newlyUnlockedRealm,
    newlyUnlockedCheckpoint,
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
        alreadyMastered: Boolean(getActiveProfile().completedRealms[lesson.id]),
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
      onMistake: recordMistake,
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
    onMistake: recordMistake,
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
        onMistake: recordMistake,
        onBackToMap: renderMap,
        onComplete: (tagRes) => finishReview(sortRes, tagRes),
      });
    },
  });
}

function buildVictoryConfetti() {
  const colors = ['#C88A2B', '#E8B85B', '#2E6F40', '#37834C', '#2B4C7E', '#B83B2A', '#FFFDF5'];
  const shapes = ['is-ribbon', 'is-star', 'is-dot'];
  const pieces = [];
  for (let i = 0; i < 24; i += 1) {
    const x = 4 + ((i * 37) % 93);
    const delay = ((i * 7) % 12) * 0.05;
    const dur = 1.6 + ((i * 5) % 10) * 0.1;
    const drift = ((i * 19) % 91) - 45;
    const rot = (i % 2 === 0 ? 1 : -1) * (180 + ((i * 43) % 260));
    const color = colors[i % colors.length];
    const shape = shapes[i % shapes.length];
    pieces.push(
      `<span class="confetti-piece ${shape}" style="--x:${x}%; --delay:${delay.toFixed(2)}s; --dur:${dur.toFixed(2)}s; --drift:${drift}px; --rot:${rot}deg; --color:${color};"></span>`
    );
  }
  return pieces.join('');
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
      <section class="scroll-card center-card retry-card">
        <div class="retry-status-badge">Not Passed Yet — Almost There!</div>
        <div class="victory-crest" aria-hidden="true">${ICONS.scroll}</div>
        <div class="scroll-kicker">${escapeHtml(kicker)}</div>
        <h1 class="scroll-title">${escapeHtml(heading)}</h1>

        <div class="score-pill-row">
          <div class="score-stat">
            <div class="score-stat-num">${firstTryCorrect} / ${total}</div>
            <div class="score-stat-label">First-Try Answers</div>
          </div>
          <div class="score-stat is-retry">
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
      onMistake: recordMistake,
      onBackToMap: renderMap,
      onComplete: (tagResult) => {
        const profile = getActiveProfile();
        const accuracy = Math.round((tagResult.firstTryCorrect / tagResult.total) * 100);
        profile.mixedReview = {
          bestAccuracy: Math.max(profile.mixedReview.bestAccuracy, accuracy),
          completedCount: profile.mixedReview.completedCount + 1,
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
  isDailyDrill = false,
  isCheckpoint = false,
  checkpoint = null,
  isKeepFinale = false,
  firstTryCorrect,
  total,
  accuracy,
  redeemedCount = 0,
  dailyStreak = 0,
  newlyUnlockedRealm,
  newlyUnlockedCheckpoint = null,
  newlyUnlockedBridge,
  viaQuickReview = false,
}) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, null);
  sound.playVictoryFanfare();

  const stars = accuracy >= 85 ? 3 : accuracy >= 60 ? 2 : 1;
  const starsMarkup = [1, 2, 3]
    .map(
      (n) =>
        `<span class="star-slot ${n <= stars ? 'is-earned' : 'is-dim'}" style="--star-delay: ${((n - 1) * 0.18).toFixed(2)}s;" aria-hidden="true">${ICONS.star}</span>`
    )
    .join('');

  const passBadgeText = isCheckpoint
    ? 'YOU PASSED! GATE UNLOCKED!'
    : isDailyDrill
      ? 'DAILY DRILL COMPLETE!'
      : isKeepFinale
        ? 'VICTORY! GRAND CHAMPION!'
        : isMixedReview
          ? 'BRIDGE CROSSED!'
          : 'YOU PASSED!';

  const passBadgeIcon = isKeepFinale || isMixedReview ? ICONS.star : ICONS.check;

  const accuracyLabel = isCheckpoint
    ? `Passed! (Needed ${PASS_THRESHOLD}%)`
    : !isDailyDrill && !isKeepFinale && !isMixedReview
      ? viaQuickReview
        ? 'Passed Quick Review!'
        : `Passed! (Needed ${PASS_THRESHOLD}%)`
      : 'First-Try Accuracy';

  const unlockLines = [];
  if (newlyUnlockedCheckpoint) {
    unlockLines.push(`New Gate Open: ${newlyUnlockedCheckpoint.title}!`);
  }
  if (newlyUnlockedRealm) {
    unlockLines.push(`New Realm Unlocked: ${newlyUnlockedRealm.realmName}!`);
  }
  if (newlyUnlockedBridge) {
    unlockLines.push("Dragon's Bridge (Mixed Review) is now open!");
  }
  if (isDailyDrill && redeemedCount > 0) {
    unlockLines.push(`Cleared ${redeemedCount} trouble ${redeemedCount === 1 ? 'spot' : 'spots'} from your log!`);
  }
  if (isDailyDrill && dailyStreak > 0) {
    unlockLines.push(`Daily Drill Streak: ${dailyStreak} ${dailyStreak === 1 ? 'day' : 'days'}!`);
  }

  const unlockBanner =
    unlockLines.length > 0
      ? `<div class="unlock-banner is-celebrate">${unlockLines.map(escapeHtml).join('<br>')}</div>`
      : '';

  const title = isCheckpoint
    ? `${checkpoint.title} Cleared!`
    : isDailyDrill
      ? 'Daily Drill Complete!'
      : isKeepFinale
        ? "Dragon's Keep Crown Earned!"
        : isMixedReview
          ? "Dragon's Bridge Crossed!"
          : `${lesson.shieldName} Earned!`;
  const subtitle = isCheckpoint
    ? 'Strong mastery across every part of speech—the road ahead is open!'
    : isDailyDrill
      ? 'Great daily practice keeping your parts of speech sharp!'
      : isKeepFinale
        ? 'Incredible! You sorted, tagged, and dissected whole sentences across every single part of speech!'
        : isMixedReview
          ? 'Amazing job spotting different parts of speech across the realms!'
          : viaQuickReview
            ? `Awesome Quick Review! You conquered ${lesson.realmName} and brought home your Quest Shield!`
            : `You conquered ${lesson.realmName} and brought home your Quest Shield!`;

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(isCheckpoint ? checkpoint.accent || 'gold' : isDailyDrill || isKeepFinale || isMixedReview ? 'gold' : lesson.accent || 'gold')}">
      <section class="scroll-card center-card victory-card">
        <div class="victory-confetti" aria-hidden="true">${buildVictoryConfetti()}</div>
        <div class="victory-pass-badge">
          <span class="btn-icon-slot" aria-hidden="true">${passBadgeIcon}</span>
          <span>${escapeHtml(passBadgeText)}</span>
        </div>

        <div class="victory-stage">
          <div class="victory-crest-wrap">
            <div class="victory-sunburst" aria-hidden="true"></div>
            <div class="victory-crest shield-pop" aria-hidden="true">${isCheckpoint ? ICONS.gate : isDailyDrill ? ICONS.flame : isKeepFinale ? ICONS.crown : isMixedReview ? ICONS.gem : renderRealmShield(lesson, { earned: true })}</div>
          </div>
          <div class="victory-dragon" aria-hidden="true">
            ${ICONS.dragon}
            <span class="victory-sparkle sparkle-a">✦</span>
            <span class="victory-sparkle sparkle-b">★</span>
          </div>
        </div>

        <div class="scroll-kicker">${isCheckpoint ? `${escapeHtml(checkpoint.kicker || 'Checkpoint')} Passed` : isDailyDrill ? 'Daily Practice Complete' : isKeepFinale ? 'Grand Mastery Complete' : isMixedReview ? 'Mixed Review Complete' : `${escapeHtml(lesson.realmName)} Complete`}</div>
        <h1 class="scroll-title">${escapeHtml(title)}</h1>
        <p class="rule-summary">${escapeHtml(subtitle)}</p>

        <div class="victory-stars" role="img" aria-label="${stars} out of 3 gold stars">
          ${starsMarkup}
        </div>

        <div class="score-pill-row">
          <div class="score-stat is-pass">
            <div class="score-stat-num">${firstTryCorrect} / ${total}</div>
            <div class="score-stat-label">${isCheckpoint || isDailyDrill || isKeepFinale ? 'First-Try Targets' : 'First-Try Answers'}</div>
          </div>
          <div class="score-stat is-pass">
            <div class="score-stat-num">${accuracy}%</div>
            <div class="score-stat-label">${escapeHtml(accuracyLabel)}</div>
          </div>
        </div>

        ${unlockBanner}

        <div class="center-actions">
          <button type="button" class="btn btn-forest btn-lg" id="victory-map-btn">Return to Map</button>
          <button type="button" class="btn btn-gold btn-lg" id="victory-replay-btn">
            ${isCheckpoint ? 'Replay Gate' : isDailyDrill ? 'Drill Again' : isKeepFinale ? 'Play Keep Again' : isMixedReview ? 'Cross Again' : 'Play Again'}
          </button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#victory-map-btn').addEventListener('click', renderMap);
  appRoot.querySelector('#victory-replay-btn').addEventListener('click', () => {
    if (isCheckpoint) {
      startCheckpoint(checkpoint);
    } else if (isDailyDrill) {
      startDailyDrill();
    } else if (isKeepFinale) {
      startDragonsKeep();
    } else if (isMixedReview) {
      startMixedReview();
    } else {
      renderIntroScroll(lesson);
    }
  });
}

async function startCheckpoint(cp) {
  clearActiveView();
  closeRuleModal();

  try {
    const entriesToLoad = lessonRegistry.filter((e) => cp.covers.includes(e.id));
    const loadedLessons = await Promise.all(entriesToLoad.map((e) => loadLesson(e)));
    const lessonsById = {};
    for (const lesson of loadedLessons) {
      lessonsById[lesson.id] = lesson;
    }

    const posOrder = new Map(lessonRegistry.map((entry, idx) => [entry.id, idx]));
    const items = (cp.sentences || []).map((s) => ({
      ...s,
      passes: (s.passes || [])
        .filter((p) => Array.isArray(p.targets) && p.targets.length > 0)
        .slice()
        .sort((a, b) => (posOrder.get(a.posId) ?? 99) - (posOrder.get(b.posId) ?? 99)),
    }));

    setHeaderRuleButton(true, lessonsById[items[0]?.passes?.[0]?.posId] || loadedLessons[0]);

    activeCleanup = renderSentenceDissectionDrill(appRoot, {
      items,
      modeLabel: `${cp.kicker || 'Checkpoint'} • ${cp.title}`,
      counterPrefix: 'Sentence',
      counterOffset: 0,
      totalDisplay: items.length,
      lessonsById,
      finishLabel: 'Check Gate Score →',
      sound,
      speech: SpeechHelper,
      icons: ICONS,
      onPassChange: (passLesson) => setHeaderRuleButton(true, passLesson),
      onPeekRule: (passLesson) => openRuleModal(passLesson || loadedLessons[0]),
      onMistake: recordMistake,
      onBackToMap: renderMap,
      onComplete: (res) => {
        const profile = getActiveProfile();
        const total = res.totalTargets;
        const firstTry = res.firstTryTargets;
        const accuracy = total > 0 ? Math.round((firstTry / total) * 100) : 100;

        const prevAttempt = profile.checkpointAttempts[cp.id] || { bestAccuracy: 0, attempts: 0 };
        profile.checkpointAttempts[cp.id] = {
          bestAccuracy: Math.max(prevAttempt.bestAccuracy, accuracy),
          attempts: prevAttempt.attempts + 1,
        };

        if (accuracy >= PASS_THRESHOLD) {
          const wasCleared = Boolean(profile.completedCheckpoints[cp.id]);
          const prevPassed = profile.completedCheckpoints[cp.id] || { bestAccuracy: 0, completedCount: 0 };
          profile.completedCheckpoints[cp.id] = {
            bestAccuracy: Math.max(prevPassed.bestAccuracy, accuracy),
            completedCount: prevPassed.completedCount + 1,
            completedAt: new Date().toISOString(),
          };
          saveState(state);

          const unlockedRealm = !wasCleared
            ? lessonRegistry.find((e) => e.id === cp.gatesRealmId) || null
            : null;
          renderVictory({
            lesson: null,
            isMixedReview: false,
            isCheckpoint: true,
            checkpoint: cp,
            firstTryCorrect: firstTry,
            total,
            accuracy,
            newlyUnlockedRealm: unlockedRealm,
          });
        } else {
          saveState(state);
          renderCheckpointRetry(cp, res, accuracy, lessonsById);
        }
      },
    });
  } catch (err) {
    renderError(`We couldn't load ${cp.title} right now.`, err);
  }
}

function renderCheckpointRetry(cp, res, accuracy, lessonsById) {
  clearActiveView();
  closeRuleModal();
  setHeaderRuleButton(false, null);

  const missedEntries = Object.entries(res.missedPosCounts || {})
    .sort((a, b) => b[1] - a[1]);
  const rulePeekButtons = missedEntries
    .map(([posId, count]) => {
      const lesson = lessonsById[posId];
      if (!lesson) return '';
      return `<button type="button" class="btn btn-parchment" data-cp-rule="${escapeHtml(posId)}">
                <span class="btn-icon-slot" aria-hidden="true">${ICONS.scroll}</span>
                <span>${escapeHtml(lesson.title.replace(/^The\s+/i, ''))} (${count})</span>
              </button>`;
    })
    .join('');

  const rulePeekSection = rulePeekButtons
    ? `<div class="examples-block" style="margin-top: 10px;">
         <p class="examples-label">Review Missed Rule Cards</p>
         <div class="rule-peek-row">${rulePeekButtons}</div>
       </div>`
    : '';

  appRoot.innerHTML = `
    <div class="view-stack" data-accent="${escapeHtml(cp.accent || 'royal-blue')}">
      <section class="scroll-card center-card retry-card">
        <div class="retry-status-badge">Gate Still Closed — Try Again!</div>
        <div class="victory-crest" aria-hidden="true">${ICONS.gate}</div>
        <div class="scroll-kicker">${escapeHtml(cp.kicker || 'Checkpoint')} • Mandatory Gate</div>
        <h1 class="scroll-title">Gate Remains Closed — Try Again!</h1>

        <div class="score-pill-row">
          <div class="score-stat">
            <div class="score-stat-num">${res.firstTryTargets} / ${res.totalTargets}</div>
            <div class="score-stat-label">First-Try Targets</div>
          </div>
          <div class="score-stat is-retry">
            <div class="score-stat-num">${accuracy}%</div>
            <div class="score-stat-label">Need: ${PASS_THRESHOLD}%</div>
          </div>
        </div>

        <div class="goal-banner">
          Checkpoint gates require <strong>${PASS_THRESHOLD}% on the full set</strong> to unlock the next realms. Study the Rule Cards below and retry the full gate when you're ready!
        </div>

        ${rulePeekSection}

        <div class="center-actions">
          <button type="button" class="btn btn-primary btn-lg" id="cp-retry-btn">Retry Full Checkpoint →</button>
          <button type="button" class="btn btn-subtle" id="cp-map-btn">
            <span class="btn-icon-slot" aria-hidden="true">${ICONS.back}</span>
            <span>Return to Map</span>
          </button>
        </div>
      </section>
    </div>
  `;

  appRoot.querySelector('#cp-retry-btn').addEventListener('click', () => startCheckpoint(cp));
  appRoot.querySelector('#cp-map-btn').addEventListener('click', renderMap);
  appRoot.querySelectorAll('[data-cp-rule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lesson = lessonsById[btn.dataset.cpRule];
      if (lesson) openRuleModal(lesson);
    });
  });
}

async function startDailyDrill() {
  clearActiveView();
  closeRuleModal();

  try {
    const profile = getActiveProfile();
    const completedEntries = lessonRegistry.filter((entry) => Boolean(profile.completedRealms[entry.id]));
    if (completedEntries.length === 0) {
      renderMap();
      return;
    }

    const [loadedLessons, keepRes] = await Promise.all([
      Promise.all(completedEntries.map((entry) => loadLesson(entry))),
      fetch(KEEP_CHALLENGES_URL),
    ]);
    const keepData = keepRes.ok ? await keepRes.json() : { sentences: [] };

    const lessonsById = {};
    const posBuckets = loadedLessons.map((lesson) => {
      lessonsById[lesson.id] = lesson;
      const ownBucket = lesson.sort.buckets.find((b) => b.id === lesson.id);
      return {
        id: lesson.id,
        label: ownBucket ? ownBucket.label : lesson.title.replace(/^The\s+/i, ''),
      };
    });
    const completedIds = loadedLessons.map((l) => l.id);
    const troubleList = getTroubleCounts(profile, completedIds);
    const troubleMap = new Map(troubleList.map(({ pos, count }) => [pos, count]));
    const missedKeys = new Set((profile.mistakeLog || []).map((m) => m.itemKey).filter(Boolean));
    const posOrder = new Map(lessonRegistry.map((entry, idx) => [entry.id, idx]));

    const weightForPos = (posId) => 1 + (troubleMap.get(posId) || 0) * 3;

    // 1. Build 4 Sort items weighted toward trouble areas
    const sortPools = new Map();
    for (const lesson of loadedLessons) {
      const ownItems =
        loadedLessons.length === 1
          ? lesson.sort.items
          : lesson.sort.items.filter((item) => item.answer === lesson.id);
      const source = ownItems.length > 0 ? ownItems : lesson.sort.items;
      const prioritized = [
        ...shuffle(source.filter((i) => missedKeys.has(i.word))),
        ...shuffle(source.filter((i) => !missedKeys.has(i.word))),
      ];
      sortPools.set(lesson.id, prioritized);
    }

    const sortItems = [];
    const usedSortKeys = new Set();
    const bucketCount = Math.min(4, loadedLessons.length);
    for (let i = 0; i < 4; i += 1) {
      const availableLessons = loadedLessons.filter((l) =>
        (sortPools.get(l.id) || []).some((it) => !usedSortKeys.has(`${l.id}|${it.word}`))
      );
      if (availableLessons.length === 0) break;
      const chosenLesson = pickWeighted(availableLessons, (l) => weightForPos(l.id));
      const candidate = (sortPools.get(chosenLesson.id) || []).find(
        (it) => !usedSortKeys.has(`${chosenLesson.id}|${it.word}`)
      );
      if (!candidate) continue;
      usedSortKeys.add(`${chosenLesson.id}|${candidate.word}`);

      if (loadedLessons.length === 1) {
        sortItems.push({ ...candidate, lesson: chosenLesson, buckets: chosenLesson.sort.buckets, prompt: chosenLesson.sort.prompt });
      } else {
        const correctBucket = posBuckets.find((b) => b.id === chosenLesson.id);
        const distractors = shuffle(posBuckets.filter((b) => b.id !== chosenLesson.id)).slice(0, bucketCount - 1);
        sortItems.push({
          ...candidate,
          lesson: chosenLesson,
          prompt: 'Which part of speech is this word?',
          buckets: shuffle([correctBucket, ...distractors]),
        });
      }
    }

    // 2. Build 4 Tag sentences weighted toward trouble areas
    const tagPools = new Map();
    for (const lesson of loadedLessons) {
      const sents = [
        ...shuffle(lesson.tag.sentences.filter((s) => missedKeys.has(s.sentence))),
        ...shuffle(lesson.tag.sentences.filter((s) => !missedKeys.has(s.sentence))),
      ];
      tagPools.set(lesson.id, sents);
    }

    const tagItems = [];
    const usedTagKeys = new Set();
    for (let i = 0; i < 4; i += 1) {
      const availableLessons = loadedLessons.filter((l) =>
        (tagPools.get(l.id) || []).some((s) => !usedTagKeys.has(`${l.id}|${s.sentence}`))
      );
      if (availableLessons.length === 0) break;
      const chosenLesson = pickWeighted(availableLessons, (l) => weightForPos(l.id));
      const chosenSent = (tagPools.get(chosenLesson.id) || []).find(
        (s) => !usedTagKeys.has(`${chosenLesson.id}|${s.sentence}`)
      );
      if (!chosenSent) continue;
      usedTagKeys.add(`${chosenLesson.id}|${chosenSent.sentence}`);
      tagItems.push({
        ...chosenSent,
        prompt: chosenLesson.tag.prompt,
        targetLabel: chosenLesson.tag.targetLabel,
        fallbackHint: chosenLesson.tag.fallbackHint,
        lesson: chosenLesson,
      });
    }

    // 3. Build 1 Mini Sentence Dissection focused on completed/trouble POS (canonical order)
    const completedSet = new Set(completedIds);
    const focusIds = troubleList.map((t) => t.pos);
    const miniPosPool = [...new Set([...focusIds, ...shuffle(completedIds)])].slice(0, 4);
    const miniPosSet = new Set(miniPosPool);

    const allDissectPool = [
      ...(keepData.sentences || []),
      ...checkpointRegistry.flatMap((cp) => cp.sentences || []),
    ];
    const dissectCandidates = allDissectPool.map((s) => ({
      ...s,
      passes: (s.passes || [])
        .filter((p) => completedSet.has(p.posId) && miniPosSet.has(p.posId) && p.targets?.length > 0)
        .slice()
        .sort((a, b) => (posOrder.get(a.posId) ?? 99) - (posOrder.get(b.posId) ?? 99)),
    })).filter((s) => s.passes.length > 0);

    const topFocus = focusIds[0];
    const preferredDissect = topFocus
      ? dissectCandidates.filter((s) => s.passes.some((p) => p.posId === topFocus))
      : [];
    const dissectSource = preferredDissect.length > 0 ? preferredDissect : dissectCandidates;
    const miniDissectItems = dissectSource.length > 0 ? [shuffle(dissectSource)[0]] : [];

    const totalChallenges = sortItems.length + tagItems.length + miniDissectItems.length;
    let redeemedCount = 0;

    const handleRedeem = ({ pos, firstTry }) => {
      if (firstTry && redeemMistake(pos)) {
        redeemedCount += 1;
      }
    };

    const finishDaily = (sortRes, tagRes, dissectRes) => {
      const totalSteps = sortRes.total + tagRes.total + (dissectRes ? dissectRes.totalPasses : 0);
      const firstTrySteps =
        sortRes.firstTryCorrect + tagRes.firstTryCorrect + (dissectRes ? dissectRes.firstTryPasses : 0);
      const accuracy = totalSteps > 0 ? Math.round((firstTrySteps / totalSteps) * 100) : 100;

      const today = getLocalDateKey(0);
      const yesterday = getLocalDateKey(-1);
      const prevDaily = profile.dailyDrill;
      let nextStreak = prevDaily.streak || 0;
      if (prevDaily.lastCompletedDate === today) {
        nextStreak = Math.max(1, nextStreak);
      } else if (prevDaily.lastCompletedDate === yesterday) {
        nextStreak += 1;
      } else {
        nextStreak = 1;
      }

      profile.dailyDrill = {
        lastCompletedDate: today,
        streak: nextStreak,
        totalCompleted: (prevDaily.totalCompleted || 0) + 1,
        bestAccuracy: Math.max(prevDaily.bestAccuracy || 0, accuracy),
      };
      saveState(state);

      renderVictory({
        lesson: null,
        isMixedReview: false,
        isDailyDrill: true,
        firstTryCorrect: firstTrySteps,
        total: totalSteps,
        accuracy,
        redeemedCount,
        dailyStreak: nextStreak,
      });
    };

    const runMiniDissect = (sortRes, tagRes) => {
      if (miniDissectItems.length === 0) {
        finishDaily(sortRes, tagRes, null);
        return;
      }
      clearActiveView();
      activeCleanup = renderSentenceDissectionDrill(appRoot, {
        items: miniDissectItems,
        modeLabel: 'Daily Drill • Mini Dissection',
        counterPrefix: 'Challenge',
        counterOffset: sortItems.length + tagItems.length,
        totalDisplay: totalChallenges,
        lessonsById,
        finishLabel: 'Finish Daily Drill →',
        sound,
        speech: SpeechHelper,
        icons: ICONS,
        onPassChange: (passLesson) => setHeaderRuleButton(true, passLesson),
        onPeekRule: (passLesson) => openRuleModal(passLesson || loadedLessons[0]),
        onMistake: recordMistake,
        onPassResult: handleRedeem,
        onBackToMap: renderMap,
        onComplete: (dissectRes) => finishDaily(sortRes, tagRes, dissectRes),
      });
    };

    const runDailyTag = (sortRes) => {
      clearActiveView();
      setHeaderRuleButton(true, tagItems[0]?.lesson || loadedLessons[0]);
      activeCleanup = renderTagDrill(appRoot, {
        items: tagItems,
        modeLabel: 'Daily Drill • Sentence Tag',
        isMixedReview: true,
        counterPrefix: 'Challenge',
        counterOffset: sortItems.length,
        totalDisplay: totalChallenges,
        finishLabel: miniDissectItems.length > 0 ? 'Continue to Mini Dissection →' : 'Finish Daily Drill →',
        sound,
        speech: SpeechHelper,
        icons: ICONS,
        onItemChange: (item) => {
          if (item && item.lesson) setHeaderRuleButton(true, item.lesson);
        },
        onPeekRule: (targetLesson) => openRuleModal(targetLesson || loadedLessons[0]),
        onMistake: recordMistake,
        onItemResult: handleRedeem,
        onBackToMap: renderMap,
        onComplete: (tagRes) => runMiniDissect(sortRes, tagRes),
      });
    };

    setHeaderRuleButton(true, sortItems[0]?.lesson || loadedLessons[0]);
    activeCleanup = renderSortDrill(appRoot, {
      lesson: sortItems[0]?.lesson || loadedLessons[0],
      items: sortItems,
      modeLabel: 'Daily Drill • Word Sort',
      counterPrefix: 'Challenge',
      counterOffset: 0,
      totalDisplay: totalChallenges,
      sound,
      speech: SpeechHelper,
      icons: ICONS,
      onPeekRule: (targetLesson) => openRuleModal(targetLesson || loadedLessons[0]),
      onMistake: recordMistake,
      onItemResult: handleRedeem,
      onBackToMap: renderMap,
      onComplete: (sortRes) => runDailyTag(sortRes),
    });
  } catch (err) {
    renderError("We couldn't start today's Daily Drill right now.", err);
  }
}

async function startDragonsKeep() {
  clearActiveView();
  closeRuleModal();

  try {
    const [loadedLessons, keepRes] = await Promise.all([
      Promise.all(lessonRegistry.map((entry) => loadLesson(entry))),
      fetch(KEEP_CHALLENGES_URL),
    ]);
    if (!keepRes.ok) {
      throw new Error(`HTTP ${keepRes.status} loading ${KEEP_CHALLENGES_URL}`);
    }
    const keepData = await keepRes.json();

    const lessonsById = {};
    const allPosBuckets = loadedLessons.map((lesson) => {
      lessonsById[lesson.id] = lesson;
      const ownBucket = lesson.sort.buckets.find((b) => b.id === lesson.id);
      return {
        id: lesson.id,
        label: ownBucket ? ownBucket.label : lesson.title.replace(/^The\s+/i, ''),
      };
    });

    // 1. Pick 2 mixed 4-choice Sort words from across the 8 realms.
    const sortCandidates = loadedLessons.flatMap((lesson) =>
      lesson.sort.items
        .filter((item) => item.answer === lesson.id)
        .map((item) => {
          const correctBucket = allPosBuckets.find((b) => b.id === lesson.id);
          const distractors = shuffle(allPosBuckets.filter((b) => b.id !== lesson.id)).slice(0, 3);
          return {
            ...item,
            lesson,
            prompt: 'Which part of speech is this word?',
            buckets: shuffle([correctBucket, ...distractors]),
          };
        })
    );
    const sortItems = shuffle(sortCandidates).slice(0, 2);

    // 2. Pick 2 mixed Tag sentences from different realms.
    const tagItems = shuffle(loadedLessons)
      .slice(0, 2)
      .map((lesson) => {
        const sentence = shuffle(lesson.tag.sentences)[0];
        return {
          ...sentence,
          prompt: lesson.tag.prompt,
          targetLabel: lesson.tag.targetLabel,
          fallbackHint: lesson.tag.fallbackHint,
          lesson,
        };
      });

    // 3. Pick 2 Full-Sentence Dissection challenges ordered by realm introduction order.
    const posOrder = new Map(lessonRegistry.map((entry, idx) => [entry.id, idx]));
    const dissectionItems = shuffle(keepData.sentences || [])
      .slice(0, 2)
      .map((sentence) => ({
        ...sentence,
        passes: (sentence.passes || [])
          .filter((pass) => Array.isArray(pass.targets) && pass.targets.length > 0)
          .slice()
          .sort(
            (a, b) =>
              (posOrder.get(a.posId) ?? Number.MAX_SAFE_INTEGER) -
              (posOrder.get(b.posId) ?? Number.MAX_SAFE_INTEGER)
          ),
      }));

    const totalChallenges = sortItems.length + tagItems.length + dissectionItems.length;

    const finishKeep = (sortRes, tagRes, dissectRes) => {
      const totalSteps = sortRes.total + tagRes.total + dissectRes.totalPasses;
      const firstTrySteps = sortRes.firstTryCorrect + tagRes.firstTryCorrect + dissectRes.firstTryPasses;
      const accuracy = Math.round((firstTrySteps / totalSteps) * 100);
      const profile = getActiveProfile();
      profile.keepChallenge = {
        bestAccuracy: Math.max(profile.keepChallenge.bestAccuracy, accuracy),
        completedCount: profile.keepChallenge.completedCount + 1,
      };
      saveState(state);

      renderVictory({
        lesson: null,
        isMixedReview: false,
        isKeepFinale: true,
        firstTryCorrect: firstTrySteps,
        total: totalSteps,
        accuracy,
        newlyUnlockedRealm: null,
        newlyUnlockedBridge: false,
      });
    };

    const runDissection = (sortRes, tagRes) => {
      clearActiveView();
      activeCleanup = renderSentenceDissectionDrill(appRoot, {
        items: dissectionItems,
        modeLabel: "Dragon's Keep • Sentence Dissection",
        counterPrefix: 'Challenge',
        counterOffset: sortItems.length + tagItems.length,
        totalDisplay: totalChallenges,
        lessonsById,
        finishLabel: "Claim Dragon's Keep Crown →",
        sound,
        speech: SpeechHelper,
        icons: ICONS,
        onPassChange: (passLesson) => setHeaderRuleButton(true, passLesson),
        onPeekRule: (passLesson) => openRuleModal(passLesson || loadedLessons[0]),
        onMistake: recordMistake,
        onBackToMap: renderMap,
        onComplete: (dissectRes) => finishKeep(sortRes, tagRes, dissectRes),
      });
    };

    const runTag = (sortRes) => {
      clearActiveView();
      setHeaderRuleButton(true, tagItems[0]?.lesson || loadedLessons[0]);
      activeCleanup = renderTagDrill(appRoot, {
        items: tagItems,
        modeLabel: "Dragon's Keep • Mixed Sentence Tag",
        isMixedReview: true,
        counterPrefix: 'Challenge',
        counterOffset: sortItems.length,
        totalDisplay: totalChallenges,
        finishLabel: 'Continue to Dissection →',
        sound,
        speech: SpeechHelper,
        icons: ICONS,
        onItemChange: (item) => {
          if (item && item.lesson) setHeaderRuleButton(true, item.lesson);
        },
        onPeekRule: (targetLesson) => openRuleModal(targetLesson || loadedLessons[0]),
        onMistake: recordMistake,
        onBackToMap: renderMap,
        onComplete: (tagRes) => runDissection(sortRes, tagRes),
      });
    };

    setHeaderRuleButton(true, sortItems[0]?.lesson || loadedLessons[0]);
    activeCleanup = renderSortDrill(appRoot, {
      lesson: sortItems[0]?.lesson || loadedLessons[0],
      items: sortItems,
      modeLabel: "Dragon's Keep • 4-Choice Sort",
      counterPrefix: 'Challenge',
      counterOffset: 0,
      totalDisplay: totalChallenges,
      sound,
      speech: SpeechHelper,
      icons: ICONS,
      onPeekRule: (targetLesson) => openRuleModal(targetLesson || loadedLessons[0]),
      onMistake: recordMistake,
      onBackToMap: renderMap,
      onComplete: (sortRes) => runTag(sortRes),
    });
  } catch (err) {
    renderError("We couldn't open the Dragon's Keep challenge right now.", err);
  }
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

profileBtn.addEventListener('click', () => {
  openProfileModal('list');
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

profileModalRoot.addEventListener('click', (event) => {
  if (event.target === profileModalRoot) {
    closeProfileModal();
  }
});

troubleModalRoot.addEventListener('click', (event) => {
  if (event.target === troubleModalRoot) {
    closeTroubleModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!ruleModalRoot.classList.contains('hidden')) {
      closeRuleModal();
    } else if (!profileModalRoot.classList.contains('hidden')) {
      closeProfileModal();
    } else if (!troubleModalRoot.classList.contains('hidden')) {
      closeTroubleModal();
    }
  }
});

resetProgressBtn.addEventListener('click', () => {
  const profile = getActiveProfile();
  if (resetProgressBtn.classList.contains('is-confirm')) {
    window.clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
    resetProgressBtn.classList.remove('is-confirm');
    resetProgressBtn.textContent = 'Reset Progress';
    profile.completedRealms = {};
    profile.realmAttempts = {};
    profile.completedCheckpoints = {};
    profile.checkpointAttempts = {};
    profile.mistakeLog = [];
    profile.dailyDrill = { lastCompletedDate: null, streak: 0, totalCompleted: 0, bestAccuracy: 0 };
    profile.mixedReview = { bestAccuracy: 0, completedCount: 0 };
    profile.keepChallenge = { bestAccuracy: 0, completedCount: 0 };
    saveState(state);
    renderMap();
  } else {
    resetProgressBtn.classList.add('is-confirm');
    resetProgressBtn.textContent = `Reset ${profile.name}'s progress?`;
    resetConfirmTimer = window.setTimeout(() => {
      resetProgressBtn.classList.remove('is-confirm');
      resetProgressBtn.textContent = 'Reset Progress';
    }, 4000);
  }
});

// ==================== Boot ====================
async function init() {
  syncSoundButton();
  syncProfileButton();
  try {
    const [response, cpResponse] = await Promise.all([
      fetch(REGISTRY_URL),
      fetch(CHECKPOINTS_URL),
    ]);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} loading ${REGISTRY_URL}`);
    }
    const registry = await response.json();
    lessonRegistry = Array.isArray(registry.lessons) ? registry.lessons : [];
    if (cpResponse.ok) {
      const cpData = await cpResponse.json();
      checkpointRegistry = Array.isArray(cpData.checkpoints) ? cpData.checkpoints : [];
    }
    renderMap();
  } catch (err) {
    renderError(
      'Make sure Grammar Quest is served from a web server (like GitHub Pages or localhost) so it can load the lesson scrolls.',
      err
    );
  }
}

init();
