import '@fontsource/anton/400.css';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';

import type { Edition, RunState } from './types.ts';
import { getActiveEdition, getEdition } from './data/editions/index.ts';
import {
  buildChallengeUrl,
  decodeChallenge,
  parseChallengeFromHash,
} from './game/challenge.ts';
import {
  advanceAfterReveal,
  createInitialRun,
  getRemainingMs,
  lockRoundState,
  reconcileRunOnLoad,
  ROUND_MS,
  skipRoundState,
  startRoundState,
  submitGuessState,
} from './game/run.ts';
import { formatShareText, scoreSheet } from './game/scoring.ts';
import { loadRun, recordChallenge, saveRun } from './game/storage.ts';
import { radioAudio } from './audio.ts';
import { renderIntroScreen } from './ui/intro.ts';
import { formatTimerDisplay, renderRoundScreen } from './ui/round.ts';
import { renderRevealScreen } from './ui/reveal.ts';
import { renderSlipScreen } from './ui/slip.ts';
import { renderChallengeIntroScreen } from './ui/challengeIntro.ts';
import { renderCompareScreen } from './ui/compare.ts';
import { renderInvalidLinkScreen } from './ui/invalidLink.ts';

interface ActiveChallenge {
  code: string;
  editionId: string;
  answers: (string | null)[];
}

class App {
  private root: HTMLElement;
  private edition: Edition;
  private run: RunState;
  private activeChallenge: ActiveChallenge | null = null;
  private invalidReason: string | null = null;
  private resumedOnLoad = false;
  private shareUrl: string | null = null;
  private shareStatus = '';
  private tickInterval: number | null = null;
  private deadlineTimeout: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.edition = getActiveEdition();
    this.run = createInitialRun(this.edition.id);
    this.bindEvents();
    this.syncFromLocation(true);
    window.addEventListener('hashchange', () => {
      this.syncFromLocation(false);
    });
  }

  private clearTimers(): void {
    if (this.tickInterval !== null) {
      window.clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
    if (this.deadlineTimeout !== null) {
      window.clearTimeout(this.deadlineTimeout);
      this.deadlineTimeout = null;
    }
  }

  private syncFromLocation(isInitialLoad: boolean): void {
    this.clearTimers();
    this.invalidReason = null;
    this.activeChallenge = null;
    this.shareUrl = null;
    this.shareStatus = '';
    this.resumedOnLoad = false;

    const hashCode = parseChallengeFromHash(window.location.hash);

    if (hashCode !== null) {
      const decoded = decodeChallenge(hashCode, getEdition);
      if (!decoded.ok) {
        this.invalidReason = decoded.reason;
        this.render();
        return;
      }

      const targetEdition = getEdition(decoded.editionId)!;
      this.edition = targetEdition;
      this.activeChallenge = {
        code: decoded.code,
        editionId: decoded.editionId,
        answers: decoded.answers,
      };
      recordChallenge({
        code: decoded.code,
        editionId: decoded.editionId,
        answers: decoded.answers,
        openedAt: Date.now(),
      });
    } else {
      this.edition = getActiveEdition();
    }

    const saved = loadRun(this.edition.id);
    if (saved) {
      const { state, timedOutOnLoad } = reconcileRunOnLoad(this.edition, saved, Date.now());
      this.run = state;
      if (timedOutOnLoad) {
        saveRun(this.run);
      } else if (this.run.phase === 'answering' && isInitialLoad) {
        this.resumedOnLoad = true;
      }
    } else {
      this.run = createInitialRun(this.edition.id);
    }

    this.render();

    if (this.run.phase === 'answering') {
      this.startTimers();
    }
  }

  private startTimers(): void {
    this.clearTimers();
    if (this.run.phase !== 'answering' || this.run.deadline === null) return;

    const expectedRound = this.run.roundIndex;
    const remaining = Math.max(0, this.run.deadline - Date.now());

    this.tickInterval = window.setInterval(() => {
      this.onTimerTick(expectedRound);
    }, 100);

    this.deadlineTimeout = window.setTimeout(() => {
      this.onTimeout(expectedRound);
    }, remaining);
  }

  private onTimerTick(expectedRound: number): void {
    if (this.run.phase !== 'answering' || this.run.roundIndex !== expectedRound) {
      this.clearTimers();
      return;
    }
    const remaining = getRemainingMs(this.run, Date.now());
    if (remaining <= 0) {
      this.onTimeout(expectedRound);
      return;
    }

    const timerEl = this.root.querySelector<HTMLElement>('[data-testid="timer"]');
    const fillEl = this.root.querySelector<HTMLElement>('[data-timer-fill]');
    const panelEl = this.root.querySelector<HTMLElement>('[data-timer-panel]');

    const display = formatTimerDisplay(remaining);
    if (timerEl) {
      timerEl.textContent = display.text;
      timerEl.setAttribute('data-remaining-ms', String(Math.round(remaining)));
    }
    if (fillEl) {
      const ratio = Math.max(0, Math.min(1, remaining / ROUND_MS));
      fillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (panelEl) {
      panelEl.classList.toggle('is-urgent', display.urgent);
    }
  }

  private onTimeout(expectedRound: number): void {
    const { state, locked } = lockRoundState(
      this.edition,
      this.run,
      'timeout',
      null,
      Date.now(),
      expectedRound
    );
    if (!locked) return;
    this.clearTimers();
    this.run = state;
    saveRun(this.run);
    this.render();
    this.focusNextButton();
  }

  private focusInputSync(): void {
    const input = this.root.querySelector<HTMLInputElement>('[data-testid="guess-input"]');
    if (input) {
      input.focus();
    }
  }

  private focusNextButton(): void {
    const btn = this.root.querySelector<HTMLButtonElement>('[data-testid="next"]');
    if (btn) {
      btn.focus({ preventScroll: true });
    }
  }

  private handleStart(): void {
    radioAudio.unlock();
    this.resumedOnLoad = false;
    this.run = startRoundState(this.run, Date.now());
    saveRun(this.run);
    this.render();
    this.startTimers();
    // Synchronous focus inside the tap handler so mobile keyboards open reliably.
    this.focusInputSync();
  }

  private handleSubmit(rawGuess: string): void {
    const res = submitGuessState(this.edition, this.run, rawGuess, Date.now());
    if (res.kind === 'ignored') return;

    if (res.kind === 'locked') {
      this.clearTimers();
      this.run = res.state;
      saveRun(this.run);
      const justResult = this.run.rounds[this.run.roundIndex];
      this.render();
      if (res.outcome === 'correct' && justResult?.star === 1) {
        radioAudio.playStarChirp();
      }
      this.focusNextButton();
      return;
    }

    // Wrong or out-of-scope guess: keep text for editing, show feedback, keep timer running.
    this.run = res.state;
    saveRun(this.run);

    const feedbackEl = this.root.querySelector<HTMLElement>('[data-testid="feedback"]');
    const inputEl = this.root.querySelector<HTMLInputElement>('[data-testid="guess-input"]');

    if (feedbackEl) {
      feedbackEl.textContent = res.feedback;
      feedbackEl.classList.add('is-error');
    }
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      inputEl.classList.remove('is-shake');
      // Force reflow so repeat errors replay the shake animation cleanly.
      void inputEl.offsetWidth;
      inputEl.classList.add('is-shake');
      inputEl.focus();
      inputEl.select();
    }
  }

  private handleSkip(): void {
    const { state, locked } = skipRoundState(this.edition, this.run, Date.now());
    if (!locked) return;
    this.clearTimers();
    this.run = state;
    saveRun(this.run);
    this.render();
    this.focusNextButton();
  }

  private handleNext(): void {
    radioAudio.unlock();
    this.resumedOnLoad = false;
    const nextRun = advanceAfterReveal(this.edition, this.run, Date.now());
    this.run = nextRun;
    saveRun(this.run);
    this.render();

    if (this.run.phase === 'answering') {
      this.startTimers();
      this.focusInputSync();
    }
  }

  private getPersonalAnswerIds(): (string | null)[] {
    return this.edition.categories.map((_, i) => this.run.rounds[i]?.answerId ?? null);
  }

  private async handleShare(copyOnly: boolean): Promise<void> {
    const answerIds = this.getPersonalAnswerIds();
    const scored = scoreSheet(this.edition, answerIds);
    const url = buildChallengeUrl(this.edition.id, answerIds);
    const text = formatShareText(this.edition.title, scored.total, scored.stars);

    this.shareUrl = url;

    if (!copyOnly && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      this.shareStatus = 'Challenge link ready';
      this.render();
      try {
        await navigator.share({
          title: 'GTA6llion',
          text,
          url,
        });
        this.shareStatus = 'Dispatch shared';
        this.render();
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          this.shareStatus = 'Challenge link ready';
          this.render();
          return;
        }
        // Fall through to clipboard fallback on non-abort share error.
      }
    }

    const clipPayload = copyOnly ? url : `${text}\n${url}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(clipPayload);
        this.shareStatus = copyOnly ? 'Link copied' : 'Copied to clipboard';
      } else {
        this.shareStatus = 'Copy the link below';
      }
    } catch {
      this.shareStatus = 'Copy the link below';
    }

    this.render();
    const urlInput = this.root.querySelector<HTMLInputElement>('[data-testid="share-url"]');
    if (urlInput) {
      urlInput.select();
    }
  }

  private clearChallengeHash(): void {
    this.clearTimers();
    this.activeChallenge = null;
    this.invalidReason = null;
    this.shareUrl = null;
    this.shareStatus = '';
    const cleanUrl = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', cleanUrl);
    this.syncFromLocation(false);
  }

  private updateMuteButtons(): void {
    const muted = radioAudio.isMuted();
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('[data-action="toggle-mute"]');
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(muted));
      btn.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
      btn.setAttribute('title', muted ? 'Sound off' : 'Sound on');
      const labelEl = btn.querySelector('.mute-text');
      if (labelEl) labelEl.textContent = muted ? 'Muted' : 'Sound';
    }
  }

  private bindEvents(): void {
    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'toggle-mute') {
        radioAudio.toggleMute();
        // Update in place so we never disturb an active round input or timer.
        if (this.run.phase === 'answering') {
          this.updateMuteButtons();
        } else {
          this.render();
        }
        return;
      }

      if (action === 'start') {
        this.handleStart();
        return;
      }

      if (action === 'skip') {
        this.handleSkip();
        return;
      }

      if (action === 'next') {
        this.handleNext();
        return;
      }

      if (action === 'challenge') {
        void this.handleShare(false);
        return;
      }

      if (action === 'copy-link') {
        void this.handleShare(true);
        return;
      }

      if (action === 'play-dispatch' || action === 'my-slip') {
        this.clearChallengeHash();
        return;
      }
    });

    this.root.addEventListener('submit', (e) => {
      const form = (e.target as HTMLElement | null)?.closest<HTMLFormElement>('[data-form="guess"]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector<HTMLInputElement>('[data-testid="guess-input"]');
      this.handleSubmit(input?.value ?? '');
    });

    this.root.addEventListener('input', (e) => {
      const input = e.target as HTMLElement | null;
      if (input && input.matches('[data-testid="guess-input"]')) {
        input.setAttribute('aria-invalid', 'false');
      }
    });
  }

  private render(): void {
    const muted = radioAudio.isMuted();

    if (this.invalidReason) {
      this.root.innerHTML = renderInvalidLinkScreen(this.invalidReason, muted);
      return;
    }

    if (this.activeChallenge && this.run.phase === 'done') {
      this.root.innerHTML = renderCompareScreen({
        edition: this.edition,
        theirAnswerIds: this.activeChallenge.answers,
        yourAnswerIds: this.getPersonalAnswerIds(),
        muted,
        shareUrl: this.shareUrl,
        shareStatus: this.shareStatus,
      });
      return;
    }

    if (this.activeChallenge && this.run.phase === 'intro') {
      this.root.innerHTML = renderChallengeIntroScreen({
        edition: this.edition,
        theirAnswerIds: this.activeChallenge.answers,
        muted,
        resumeRoundIndex: null,
      });
      return;
    }

    if (this.run.phase === 'intro') {
      this.root.innerHTML = renderIntroScreen(this.edition, muted);
      return;
    }

    if (this.run.phase === 'answering') {
      const challengeTarget = this.activeChallenge
        ? (() => {
            const s = scoreSheet(this.edition, this.activeChallenge.answers);
            return { total: s.total, stars: s.stars };
          })()
        : null;

      this.root.innerHTML = renderRoundScreen({
        edition: this.edition,
        run: this.run,
        muted,
        resumedOnLoad: this.resumedOnLoad,
        challengeTarget,
      });
      return;
    }

    if (this.run.phase === 'reveal') {
      this.root.innerHTML = renderRevealScreen({
        edition: this.edition,
        run: this.run,
        muted,
        inChallenge: this.activeChallenge !== null,
      });
      return;
    }

    this.root.innerHTML = renderSlipScreen({
      edition: this.edition,
      run: this.run,
      muted,
      shareUrl: this.shareUrl,
      shareStatus: this.shareStatus,
    });
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  new App(appRoot);
}
