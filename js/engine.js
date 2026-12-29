// Reusable Grammar Quest drill engine, audio chimes, and Web Speech helper.
// Works with any lesson JSON registered in data/lessons/index.json.

/**
 * Non-mutating Fisher-Yates shuffle.
 * @template T
 * @param {T[]} array
 * @returns {T[]}
 */
export function shuffle(array) {
  const copy = array.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Escape text safely for HTML insertion.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Creates a gentle Web Audio sound-effects helper.
 * @param {boolean} initialMuted
 * @param {(muted: boolean) => void} [onMuteChange]
 */
export function createSoundFX(initialMuted = false, onMuteChange = () => {}) {
  let muted = Boolean(initialMuted);
  let ctx = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, startOffset, duration, type = 'sine', peakGain = 0.1) {
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCorrect() {
    if (muted) return;
    try {
      playTone(523.25, 0, 0.18, 'triangle', 0.11); // C5
      playTone(659.25, 0.09, 0.24, 'sine', 0.11); // E5
    } catch {
      // Ignore audio failures in restricted browsers.
    }
  }

  function playWrong() {
    if (muted) return;
    try {
      playTone(164.81, 0, 0.16, 'sine', 0.08); // E3
      playTone(146.83, 0.1, 0.22, 'sine', 0.07); // D3
    } catch {
      // Ignore audio failures in restricted browsers.
    }
  }

  function playFanfare() {
    if (muted) return;
    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      notes.forEach((freq, i) => {
        playTone(freq, i * 0.09, i === notes.length - 1 ? 0.42 : 0.2, 'triangle', 0.11);
      });
    } catch {
      // Ignore audio failures in restricted browsers.
    }
  }

  function playVictoryFanfare() {
    if (muted) return;
    try {
      // Quick bright upward arpeggio
      playTone(523.25, 0.0, 0.16, 'triangle', 0.11); // C5
      playTone(659.25, 0.08, 0.16, 'triangle', 0.11); // E5
      playTone(783.99, 0.16, 0.16, 'triangle', 0.11); // G5
      playTone(1046.5, 0.24, 0.16, 'triangle', 0.12); // C6

      // Brief triumph pickup
      playTone(783.99, 0.42, 0.14, 'triangle', 0.11); // G5

      // Sustained warm C-major victory chord + sparkling overtone
      playTone(523.25, 0.56, 0.65, 'triangle', 0.09); // C5
      playTone(659.25, 0.56, 0.65, 'sine', 0.08); // E5
      playTone(783.99, 0.56, 0.65, 'triangle', 0.08); // G5
      playTone(1046.5, 0.56, 0.72, 'triangle', 0.12); // C6
      playTone(1318.51, 0.64, 0.55, 'sine', 0.06); // E6 sparkle
    } catch {
      // Ignore audio failures in restricted browsers.
    }
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    onMuteChange(muted);
  }

  function toggleMute() {
    setMuted(!muted);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return { playCorrect, playWrong, playFanfare, playVictoryFanfare, isMuted, setMuted, toggleMute };
}

/**
 * Optional Web Speech API read-aloud helper.
 */
export const SpeechHelper = {
  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    );
  },

  stop() {
    try {
      if (this.isSupported()) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech cancellation errors.
    }
  },

  speak(text, { onStart = () => {}, onEnd = () => {} } = {}) {
    if (!this.isSupported() || !text) {
      onEnd();
      return;
    }
    try {
      this.stop();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.92;
      utterance.pitch = 1.02;
      utterance.onstart = () => onStart();
      utterance.onend = () => onEnd();
      utterance.onerror = () => onEnd();
      window.speechSynthesis.speak(utterance);
    } catch {
      onEnd();
    }
  },
};

function retriggerClass(el, className) {
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

/**
 * Escapes context sentence text and highlights `[word]` in a gold mark element.
 * @param {string} contextStr
 * @returns {string}
 */
function formatContextHtml(contextStr) {
  return escapeHtml(contextStr).replace(
    /\[([^\]]+)\]/g,
    '<mark class="sort-context-word">$1</mark>'
  );
}

/**
 * Removes `[` and `]` brackets from a context sentence for natural read-aloud speech.
 * @param {string} contextStr
 * @returns {string}
 */
function stripContextBrackets(contextStr) {
  return String(contextStr).replace(/\[([^\]]+)\]/g, '$1');
}

/**
 * Renders Stage 1 — Tap-only Sort drill.
 * Wrong taps never auto-advance; they show the item's hint and Rule Card peek button.
 */
export function renderSortDrill(
  container,
  {
    lesson,
    items: customItems,
    modeLabel,
    counterPrefix = 'Word',
    counterOffset = 0,
    totalDisplay,
    mistakeLimit = null,
    mistakesSoFar = 0,
    onPeekRule,
    onMistake,
    onItemResult,
    onComplete,
    onBackToMap,
    sound,
    speech,
    icons,
  }
) {
  const items = Array.isArray(customItems) ? customItems.slice() : shuffle(lesson.sort.items);
  const buckets = lesson.sort.buckets;
  const total = items.length;
  const overallTotal = typeof totalDisplay === 'number' ? totalDisplay : total;
  const stageTitle = modeLabel || `Stage 1 of 2 • ${lesson.realmName}`;
  let currentIndex = 0;
  let firstTryCorrect = 0;
  let mistakes = 0;
  const missedItems = [];
  let hadMistake = false;
  let advancing = false;
  let advanceTimer = null;
  let disposed = false;

  function renderCurrent() {
    if (disposed) return;
    speech.stop();
    hadMistake = false;
    advancing = false;

    const item = items[currentIndex];
    const itemBuckets = Array.isArray(item.buckets) ? item.buckets : buckets;
    const itemLesson = item.lesson || lesson;
    const itemPrompt = item.prompt || lesson.sort.prompt;
    const displayIndex = counterOffset + currentIndex;
    const progressPct = Math.round((displayIndex / overallTotal) * 100);
    const currentMistakes = mistakesSoFar + mistakes;
    const budgetClass =
      mistakeLimit !== null && currentMistakes > mistakeLimit
        ? 'is-over'
        : mistakeLimit !== null && currentMistakes === mistakeLimit
          ? 'is-warn'
          : '';
    const budgetMarkup =
      typeof mistakeLimit === 'number'
        ? `<span class="mistake-budget-badge ${budgetClass}" id="mistake-budget-badge">Mistakes: ${currentMistakes} of ${mistakeLimit} allowed</span>`
        : '';
    const hasContext = Boolean(item.context);
    const contextMarkup = hasContext
      ? `<p class="sort-context" id="sort-context-display">In this sentence: &ldquo;${formatContextHtml(item.context)}&rdquo;</p>`
      : '';
    const speakLabel = hasContext ? 'Read Aloud' : 'Read Word';
    const speakBtn = speech.isSupported()
      ? `<button type="button" class="btn btn-parchment" id="sort-speak-btn" aria-label="${hasContext ? 'Read word and sentence aloud' : 'Read word aloud'}">
           <span class="btn-icon-slot" aria-hidden="true">${icons.speaker}</span>
           <span>${speakLabel}</span>
         </button>`
      : '';

    const bucketMarkup = itemBuckets
      .map(
        (bucket) => `
        <button
          type="button"
          class="bucket-btn"
          data-bucket-id="${escapeHtml(bucket.id)}"
        >
          ${escapeHtml(bucket.label)}
        </button>`
      )
      .join('');

    container.innerHTML = `
      <div class="view-stack" data-accent="${escapeHtml(itemLesson.accent || 'royal-blue')}">
        <section class="card">
          <div class="drill-topbar">
            <span class="drill-stage-label">
              <span class="btn-icon-slot" aria-hidden="true">${icons[itemLesson.icon] || icons.shield}</span>
              ${escapeHtml(stageTitle)}
            </span>
            <div class="drill-topbar-right">
              ${budgetMarkup}
              <span class="drill-counter">${escapeHtml(counterPrefix)} ${displayIndex + 1} of ${overallTotal}</span>
            </div>
          </div>

          <div class="progress-track" role="progressbar" aria-valuenow="${displayIndex}" aria-valuemin="0" aria-valuemax="${overallTotal}" aria-label="Sort drill progress">
            <div class="progress-fill" style="width: ${progressPct}%;"></div>
          </div>

          <h2 class="drill-prompt">${escapeHtml(itemPrompt)}</h2>

          <div class="sort-word-stage">
            <div class="sort-word-text" id="sort-word-display">${escapeHtml(item.word)}</div>
            ${contextMarkup}
            ${speakBtn}
          </div>

          <div class="sort-buckets" data-bucket-count="${itemBuckets.length}" role="group" aria-label="Choose the right group">
            ${bucketMarkup}
          </div>

          <div class="feedback-slot" id="sort-feedback" aria-live="polite">
            <p class="neutral-tip">Tap the button where this word belongs.</p>
          </div>
        </section>

        <div class="drill-footer-nav">
          <button type="button" class="btn btn-subtle" id="drill-back-map-btn">
            <span class="btn-icon-slot" aria-hidden="true">${icons.back}</span>
            <span>Back to Map</span>
          </button>
        </div>
      </div>
    `;

    const feedbackEl = container.querySelector('#sort-feedback');
    const bucketButtons = Array.from(container.querySelectorAll('.bucket-btn'));
    const speakButton = container.querySelector('#sort-speak-btn');
    const backBtn = container.querySelector('#drill-back-map-btn');

    if (backBtn) {
      backBtn.addEventListener('click', onBackToMap);
    }

    if (speakButton) {
      speakButton.addEventListener('click', () => {
        const spokenText = hasContext
          ? `${item.word}. In this sentence: ${stripContextBrackets(item.context)}`
          : item.word;
        speech.speak(spokenText);
      });
    }

    bucketButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (advancing || disposed) return;
        const chosenId = btn.dataset.bucketId;

        if (chosenId === item.answer) {
          advancing = true;
          const isFirstTry = !hadMistake;
          if (isFirstTry) firstTryCorrect += 1;
          const itemPos = item.answer === 'not-noun' ? itemLesson.id : item.answer;
          if (typeof onItemResult === 'function') {
            onItemResult({ pos: itemPos, firstTry: isFirstTry, itemKey: item.word });
          }

          bucketButtons.forEach((b) => {
            b.disabled = true;
          });
          btn.classList.remove('is-wrong', 'gentle-shake');
          btn.classList.add('is-correct');
          retriggerClass(btn, 'correct-glow');
          sound.playCorrect();

          const matchedBucket = itemBuckets.find((b) => b.id === item.answer);
          const matchedLabel = matchedBucket ? matchedBucket.label : item.answer;
          feedbackEl.innerHTML = `
            <div class="success-box">
              Nice work! <strong>"${escapeHtml(item.word)}"</strong> belongs in <strong>${escapeHtml(matchedLabel)}</strong>.
            </div>
          `;

          advanceTimer = window.setTimeout(() => {
            if (disposed) return;
            currentIndex += 1;
            if (currentIndex >= total) {
              onComplete({ total, firstTryCorrect, mistakes, missedItems });
            } else {
              renderCurrent();
            }
          }, 850);
        } else {
          if (!hadMistake) {
            hadMistake = true;
            mistakes += 1;
            missedItems.push(item);
            const itemPos = item.answer === 'not-noun' ? itemLesson.id : item.answer;
            if (typeof onMistake === 'function') {
              onMistake({ pos: itemPos, mode: 'sort', itemKey: item.word });
            }
            const budgetEl = container.querySelector('#mistake-budget-badge');
            if (budgetEl && typeof mistakeLimit === 'number') {
              const totalM = mistakesSoFar + mistakes;
              budgetEl.textContent = `Mistakes: ${totalM} of ${mistakeLimit} allowed`;
              budgetEl.classList.remove('is-warn', 'is-over');
              if (totalM > mistakeLimit) budgetEl.classList.add('is-over');
              else if (totalM === mistakeLimit) budgetEl.classList.add('is-warn');
            }
          }
          sound.playWrong();
          btn.classList.add('is-wrong');
          retriggerClass(btn, 'gentle-shake');

          const hintText = item.hint || itemLesson.ruleCard.askTest;
          feedbackEl.innerHTML = `
            <div class="hint-box">
              <p class="hint-box-text"><strong>Try again!</strong> ${escapeHtml(hintText)}</p>
              <button type="button" class="btn btn-parchment" id="sort-peek-rule-btn">
                <span class="btn-icon-slot" aria-hidden="true">${icons.scroll}</span>
                <span>Rule Card</span>
              </button>
            </div>
          `;
          const peekBtn = feedbackEl.querySelector('#sort-peek-rule-btn');
          if (peekBtn) {
            peekBtn.addEventListener('click', () => onPeekRule(itemLesson));
          }
        }
      });
    });
  }

  renderCurrent();

  return function cleanup() {
    disposed = true;
    if (advanceTimer !== null) {
      window.clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    speech.stop();
  };
}

/**
 * Renders Stage 2 — Sentence Tag drill (also used by Dragon's Bridge Mixed Review).
 */
export function renderTagDrill(
  container,
  {
    items,
    modeLabel,
    isMixedReview = false,
    counterPrefix = 'Sentence',
    counterOffset = 0,
    totalDisplay,
    mistakeLimit = null,
    mistakesSoFar = 0,
    finishLabel = 'Finish Quest →',
    onPeekRule,
    onItemChange,
    onMistake,
    onItemResult,
    onComplete,
    onBackToMap,
    sound,
    speech,
    icons,
  }
) {
  const total = items.length;
  const overallTotal = typeof totalDisplay === 'number' ? totalDisplay : total;
  let currentIndex = 0;
  let firstTryCorrect = 0;
  let totalTargets = 0;
  let firstTryTargets = 0;
  let mistakes = 0;
  const missedItems = [];
  let hadMistake = false;
  let sentenceWrongTaps = 0;
  let disposed = false;

  function renderCurrent() {
    if (disposed) return;
    speech.stop();
    hadMistake = false;
    sentenceWrongTaps = 0;

    const item = items[currentIndex];
    if (typeof onItemChange === 'function') {
      onItemChange(item);
    }
    const targetSet = new Set(item.targets);
    const foundSet = new Set();
    const targetCount = item.targets.length;
    const displayIndex = counterOffset + currentIndex;
    const progressPct = Math.round((displayIndex / overallTotal) * 100);
    const currentMistakes = mistakesSoFar + mistakes;
    const budgetClass =
      mistakeLimit !== null && currentMistakes > mistakeLimit
        ? 'is-over'
        : mistakeLimit !== null && currentMistakes === mistakeLimit
          ? 'is-warn'
          : '';
    const budgetMarkup =
      typeof mistakeLimit === 'number'
        ? `<span class="mistake-budget-badge ${budgetClass}" id="mistake-budget-badge">Mistakes: ${currentMistakes} of ${mistakeLimit} allowed</span>`
        : '';
    const accent = item.lesson?.accent || (isMixedReview ? 'gold' : 'royal-blue');
    const iconName = isMixedReview ? 'bridge' : (item.lesson?.icon || 'shield');

    const speakBtn = speech.isSupported()
      ? `<button type="button" class="btn btn-parchment" id="tag-speak-btn" aria-label="Read sentence aloud">
           <span class="btn-icon-slot" aria-hidden="true">${icons.speaker}</span>
           <span>Read Sentence</span>
         </button>`
      : '';

    const mixedBadge = isMixedReview && item.lesson
      ? `<span class="pill pill-lesson">${escapeHtml(item.lesson.realmName)} • ${escapeHtml(item.targetLabel)}</span>`
      : '';

    const chipsMarkup = item.words
      .map(
        (word, idx) => `
        <button type="button" class="word-chip" data-word-index="${idx}">
          ${escapeHtml(word)}
        </button>`
      )
      .join('');

    const isLast = currentIndex === total - 1;

    container.innerHTML = `
      <div class="view-stack" data-accent="${escapeHtml(accent)}">
        <section class="card">
          <div class="drill-topbar">
            <span class="drill-stage-label">
              <span class="btn-icon-slot" aria-hidden="true">${icons[iconName] || icons.shield}</span>
              ${escapeHtml(modeLabel)}
            </span>
            <div class="drill-topbar-right">
              ${budgetMarkup}
              <span class="drill-counter">${escapeHtml(counterPrefix)} ${displayIndex + 1} of ${overallTotal}</span>
            </div>
          </div>

          <div class="progress-track" role="progressbar" aria-valuenow="${displayIndex}" aria-valuemin="0" aria-valuemax="${overallTotal}" aria-label="Sentence drill progress">
            <div class="progress-fill" style="width: ${progressPct}%;"></div>
          </div>

          <h2 class="drill-prompt">${escapeHtml(item.prompt)}</h2>

          <div class="tag-header-bar">
            ${mixedBadge}
            <span class="tag-found-badge" id="tag-found-badge">Found: 0 of ${targetCount}</span>
            ${speakBtn}
          </div>

          <div class="sentence-box" role="group" aria-label="Sentence words">
            ${chipsMarkup}
          </div>

          <div class="feedback-slot" id="tag-feedback" aria-live="polite">
            <p class="neutral-tip">Tap the glowing word chips to find every <strong>${escapeHtml(item.targetLabel)}</strong>.</p>
          </div>

          <div class="tag-next-row hidden" id="tag-next-row">
            <button type="button" class="btn btn-gold btn-lg" id="tag-next-btn">
              ${isLast ? escapeHtml(finishLabel) : 'Next →'}
            </button>
          </div>
        </section>

        <div class="drill-footer-nav">
          <button type="button" class="btn btn-subtle" id="drill-back-map-btn">
            <span class="btn-icon-slot" aria-hidden="true">${icons.back}</span>
            <span>Back to Map</span>
          </button>
        </div>
      </div>
    `;

    const foundBadge = container.querySelector('#tag-found-badge');
    const feedbackEl = container.querySelector('#tag-feedback');
    const nextRow = container.querySelector('#tag-next-row');
    const nextBtn = container.querySelector('#tag-next-btn');
    const speakButton = container.querySelector('#tag-speak-btn');
    const backBtn = container.querySelector('#drill-back-map-btn');
    const wordChips = Array.from(container.querySelectorAll('.word-chip'));

    if (backBtn) {
      backBtn.addEventListener('click', onBackToMap);
    }

    if (speakButton) {
      speakButton.addEventListener('click', () => {
        speech.speak(`${item.prompt} ${item.sentence}`);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (disposed) return;
        currentIndex += 1;
        if (currentIndex >= total) {
          onComplete({ total, firstTryCorrect, totalTargets, firstTryTargets, mistakes, missedItems });
        } else {
          renderCurrent();
        }
      });
    }

    wordChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (disposed || chip.disabled) return;
        const wordIdx = Number(chip.dataset.wordIndex);

        if (targetSet.has(wordIdx)) {
          foundSet.add(wordIdx);
          chip.disabled = true;
          chip.classList.remove('is-wrong', 'gentle-shake');
          chip.classList.add('is-found');
          retriggerClass(chip, 'correct-glow');
          foundBadge.textContent = `Found: ${foundSet.size} of ${targetCount}`;

          if (foundSet.size === targetCount) {
            const isFirstTry = !hadMistake;
            if (isFirstTry) firstTryCorrect += 1;
            totalTargets += targetCount;
            firstTryTargets += Math.max(0, targetCount - sentenceWrongTaps);
            if (typeof onItemResult === 'function') {
              onItemResult({ pos: item.lesson?.id, firstTry: isFirstTry, itemKey: item.sentence });
            }
            sound.playFanfare();
            wordChips.forEach((otherChip) => {
              if (!otherChip.classList.contains('is-found')) {
                otherChip.disabled = true;
                otherChip.classList.add('is-muted-done');
              }
            });
            feedbackEl.innerHTML = `
              <div class="success-box">
                Hooray! You found every <strong>${escapeHtml(item.targetLabel)}</strong>!
              </div>
            `;
            nextRow.classList.remove('hidden');
            nextBtn.focus({ preventScroll: true });
          } else {
            sound.playCorrect();
            const remaining = targetCount - foundSet.size;
            feedbackEl.innerHTML = `
              <div class="success-box">
                Yes! <strong>${remaining}</strong> more ${escapeHtml(item.targetLabel.toLowerCase())}${remaining === 1 ? '' : 's'} to find!
              </div>
            `;
          }
        } else {
          sentenceWrongTaps += 1;
          if (!hadMistake) {
            hadMistake = true;
            mistakes += 1;
            missedItems.push(item);
            if (typeof onMistake === 'function') {
              onMistake({ pos: item.lesson?.id, mode: 'tag', itemKey: item.sentence });
            }
            const budgetEl = container.querySelector('#mistake-budget-badge');
            if (budgetEl && typeof mistakeLimit === 'number') {
              const totalM = mistakesSoFar + mistakes;
              budgetEl.textContent = `Mistakes: ${totalM} of ${mistakeLimit} allowed`;
              budgetEl.classList.remove('is-warn', 'is-over');
              if (totalM > mistakeLimit) budgetEl.classList.add('is-over');
              else if (totalM === mistakeLimit) budgetEl.classList.add('is-warn');
            }
          }
          sound.playWrong();
          chip.classList.add('is-wrong');
          retriggerClass(chip, 'gentle-shake');

          const hintText =
            (item.hints && item.hints[String(wordIdx)]) ||
            item.fallbackHint ||
            item.lesson?.ruleCard?.askTest ||
            'Look closely and try another word!';

          feedbackEl.innerHTML = `
            <div class="hint-box">
              <p class="hint-box-text"><strong>Not quite!</strong> ${escapeHtml(hintText)}</p>
              <button type="button" class="btn btn-parchment" id="tag-peek-rule-btn">
                <span class="btn-icon-slot" aria-hidden="true">${icons.scroll}</span>
                <span>Rule Card</span>
              </button>
            </div>
          `;
          const peekBtn = feedbackEl.querySelector('#tag-peek-rule-btn');
          if (peekBtn) {
            peekBtn.addEventListener('click', () => onPeekRule(item.lesson));
          }
        }
      });
    });
  }

  renderCurrent();

  return function cleanup() {
    disposed = true;
    speech.stop();
  };
}

/**
 * Renders Full-Sentence Dissection drill (Dragon's Keep finale).
 * Iterates repeatedly through one sentence until every part of speech in it is labeled.
 */
export function renderSentenceDissectionDrill(
  container,
  {
    items,
    modeLabel = "Dragon's Keep • Sentence Dissection",
    counterPrefix = 'Challenge',
    counterOffset = 0,
    totalDisplay,
    lessonsById = {},
    finishLabel = "Claim Dragon's Keep Crown →",
    onPassChange,
    onPeekRule,
    onMistake,
    onPassResult,
    onComplete,
    onBackToMap,
    sound,
    speech,
    icons,
  }
) {
  const total = items.length;
  const overallTotal = typeof totalDisplay === 'number' ? totalDisplay : total;
  let itemIndex = 0;
  let totalPasses = 0;
  let firstTryPasses = 0;
  let totalTargets = 0;
  let firstTryTargets = 0;
  const missedPosCounts = {};
  let advanceTimer = null;
  let disposed = false;

  function renderSentence() {
    if (disposed) return;
    speech.stop();

    const item = items[itemIndex];
    const passes = item.passes;
    const totalSentenceTargets = passes.reduce((sum, p) => sum + p.targets.length, 0);
    const labeledWords = new Map(); // wordIdx -> { label, accent }
    let passIndex = 0;
    let passFound = new Set();
    let passHadMistake = false;
    let passWrongTaps = 0;
    let passLocked = false;

    const displayIndex = counterOffset + itemIndex;
    const progressPct = Math.round((displayIndex / overallTotal) * 100);
    const isLastSentence = itemIndex === total - 1;

    function updatePassUI() {
      const currentPass = passes[passIndex];
      const passLesson = lessonsById[currentPass.posId] || null;
      const accent = passLesson?.accent || 'gold';
      if (typeof onPassChange === 'function' && passLesson) {
        onPassChange(passLesson);
      }

      const speakBtn = speech.isSupported()
        ? `<button type="button" class="btn btn-parchment" id="dissect-speak-btn" aria-label="Read sentence aloud">
             <span class="btn-icon-slot" aria-hidden="true">${icons.speaker}</span>
             <span>Read Sentence</span>
           </button>`
        : '';

      const chipsMarkup = item.words
        .map((word, idx) => {
          const labeled = labeledWords.get(idx);
          if (labeled) {
            return `
              <button
                type="button"
                class="word-chip is-dissected"
                data-word-index="${idx}"
                data-pos-accent="${escapeHtml(labeled.accent)}"
                disabled
              >
                <span class="chip-word-text">${escapeHtml(word)}</span>
                <span class="chip-pos-tag">${escapeHtml(labeled.label)}</span>
              </button>`;
          }
          return `
            <button type="button" class="word-chip" data-word-index="${idx}">
              <span class="chip-word-text">${escapeHtml(word)}</span>
            </button>`;
        })
        .join('');

      container.innerHTML = `
        <div class="view-stack" data-accent="${escapeHtml(accent)}">
          <section class="card">
            <div class="drill-topbar">
              <span class="drill-stage-label">
                <span class="btn-icon-slot" aria-hidden="true">${icons.crown || icons.shield}</span>
                ${escapeHtml(modeLabel)}
              </span>
              <div class="drill-topbar-right">
                <span class="drill-counter">${escapeHtml(counterPrefix)} ${displayIndex + 1} of ${overallTotal}</span>
              </div>
            </div>

            <div class="progress-track" role="progressbar" aria-valuenow="${displayIndex}" aria-valuemin="0" aria-valuemax="${overallTotal}" aria-label="Dissection progress">
              <div class="progress-fill" style="width: ${progressPct}%;"></div>
            </div>

            <div class="dissect-round-bar">
              <span class="pill pill-lesson">Round ${passIndex + 1} of ${passes.length}</span>
              <span class="tag-found-badge" id="dissect-found-badge">Found: ${passFound.size} of ${currentPass.targets.length}</span>
              <span class="pill pill-status-done">Labeled: ${labeledWords.size} / ${totalSentenceTargets}</span>
            </div>

            <h2 class="drill-prompt">${escapeHtml(currentPass.prompt)}</h2>

            <div class="tag-header-bar">
              ${speakBtn}
            </div>

            <div class="sentence-box" role="group" aria-label="Sentence words to label">
              ${chipsMarkup}
            </div>

            <div class="feedback-slot" id="dissect-feedback" aria-live="polite">
              <p class="neutral-tip">${
                totalSentenceTargets === item.words.length
                  ? `Label every word in this sentence! Right now, find every <strong>${escapeHtml(currentPass.label.toUpperCase())}</strong>.`
                  : `Find each part of speech in order! Right now, tap every <strong>${escapeHtml(currentPass.label.toUpperCase())}</strong>.`
              }</p>
            </div>

            <div class="tag-next-row hidden" id="dissect-next-row">
              <button type="button" class="btn btn-gold btn-lg" id="dissect-next-btn">
                ${isLastSentence ? escapeHtml(finishLabel) : 'Next Challenge →'}
              </button>
            </div>
          </section>

          <div class="drill-footer-nav">
            <button type="button" class="btn btn-subtle" id="drill-back-map-btn">
              <span class="btn-icon-slot" aria-hidden="true">${icons.back}</span>
              <span>Back to Map</span>
            </button>
          </div>
        </div>
      `;

      const feedbackEl = container.querySelector('#dissect-feedback');
      const foundBadge = container.querySelector('#dissect-found-badge');
      const nextRow = container.querySelector('#dissect-next-row');
      const nextBtn = container.querySelector('#dissect-next-btn');
      const speakButton = container.querySelector('#dissect-speak-btn');
      const backBtn = container.querySelector('#drill-back-map-btn');
      const targetSet = new Set(currentPass.targets);

      if (backBtn) backBtn.addEventListener('click', onBackToMap);
      if (speakButton) {
        speakButton.addEventListener('click', () => {
          speech.speak(`${currentPass.prompt} ${item.sentence}`);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          if (disposed) return;
          itemIndex += 1;
          if (itemIndex >= total) {
            onComplete({ totalPasses, firstTryPasses, totalTargets, firstTryTargets, missedPosCounts });
          } else {
            renderSentence();
          }
        });
      }

      container.querySelectorAll('.word-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          if (disposed || passLocked || chip.disabled) return;
          const idx = Number(chip.dataset.wordIndex);

          if (targetSet.has(idx)) {
            passFound.add(idx);
            labeledWords.set(idx, { label: currentPass.label, accent });
            chip.disabled = true;
            chip.classList.remove('is-wrong', 'gentle-shake');
            chip.classList.add('is-dissected');
            chip.dataset.posAccent = accent;
            chip.innerHTML = `<span class="chip-word-text">${escapeHtml(item.words[idx])}</span><span class="chip-pos-tag">${escapeHtml(currentPass.label)}</span>`;
            retriggerClass(chip, 'correct-glow');
            foundBadge.textContent = `Found: ${passFound.size} of ${currentPass.targets.length}`;

            const labeledPill = container.querySelector('.pill-status-done');
            if (labeledPill) {
              labeledPill.textContent = `Labeled: ${labeledWords.size} / ${totalSentenceTargets}`;
            }

            if (passFound.size === currentPass.targets.length) {
              passLocked = true;
              totalPasses += 1;
              const passFirstTry = !passHadMistake;
              if (passFirstTry) firstTryPasses += 1;
              totalTargets += currentPass.targets.length;
              firstTryTargets += Math.max(0, currentPass.targets.length - passWrongTaps);
              if (typeof onPassResult === 'function') {
                onPassResult({ pos: currentPass.posId, firstTry: passFirstTry });
              }

              if (passIndex === passes.length - 1) {
                sound.playFanfare();
                container.querySelectorAll('.word-chip').forEach((otherChip) => {
                  if (!otherChip.classList.contains('is-dissected')) {
                    otherChip.disabled = true;
                    otherChip.classList.add('is-muted-done');
                  }
                });
                const doneText =
                  labeledWords.size === item.words.length
                    ? 'Hooray! Every word in this sentence is identified!'
                    : 'Great job! Every target word in this sentence is identified!';
                feedbackEl.innerHTML = `
                  <div class="success-box">
                    ${doneText}
                  </div>
                `;
                nextRow.classList.remove('hidden');
                nextBtn.focus({ preventScroll: true });
              } else {
                sound.playCorrect();
                const nextPass = passes[passIndex + 1];
                feedbackEl.innerHTML = `
                  <div class="success-box">
                    Great! Now find every <strong>${escapeHtml(nextPass.label.toUpperCase())}</strong>!
                  </div>
                `;
                advanceTimer = window.setTimeout(() => {
                  if (disposed) return;
                  passIndex += 1;
                  passFound = new Set();
                  passHadMistake = false;
                  passWrongTaps = 0;
                  passLocked = false;
                  updatePassUI();
                }, 700);
              }
            } else {
              sound.playCorrect();
              const remaining = currentPass.targets.length - passFound.size;
              feedbackEl.innerHTML = `
                <div class="success-box">
                  Yes! <strong>${remaining}</strong> more ${escapeHtml(currentPass.label.toLowerCase())}${remaining === 1 ? '' : 's'} left in this round!
                </div>
              `;
            }
          } else {
            passWrongTaps += 1;
            if (!passHadMistake) {
              passHadMistake = true;
              missedPosCounts[currentPass.posId] = (missedPosCounts[currentPass.posId] || 0) + 1;
              if (typeof onMistake === 'function') {
                onMistake({
                  pos: currentPass.posId,
                  mode: 'dissect',
                  itemKey: `${item.sentence}|${currentPass.posId}`,
                });
              }
            }
            sound.playWrong();
            chip.classList.add('is-wrong');
            retriggerClass(chip, 'gentle-shake');
            const hintText =
              (item.wordHints && item.wordHints[String(idx)]) ||
              passLesson?.ruleCard?.askTest ||
              `Ask: Is that word acting as a ${currentPass.label.toLowerCase()}?`;
            feedbackEl.innerHTML = `
              <div class="hint-box">
                <p class="hint-box-text"><strong>Not quite!</strong> ${escapeHtml(hintText)}</p>
                <button type="button" class="btn btn-parchment" id="dissect-peek-rule-btn">
                  <span class="btn-icon-slot" aria-hidden="true">${icons.scroll}</span>
                  <span>Rule Card</span>
                </button>
              </div>
            `;
            const peekBtn = feedbackEl.querySelector('#dissect-peek-rule-btn');
            if (peekBtn && passLesson) {
              peekBtn.addEventListener('click', () => onPeekRule(passLesson));
            }
          }
        });
      });
    }

    updatePassUI();
  }

  renderSentence();

  return function cleanup() {
    disposed = true;
    if (advanceTimer !== null) {
      window.clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    speech.stop();
  };
}
