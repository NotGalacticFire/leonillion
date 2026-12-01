import '@fontsource/anton/400.css';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';

import type { Answer, Edition, RunState } from './types.ts';
import { formatLocalDate, getActiveEdition, getEdition } from './data/editions/index.ts';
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
import { formatShareText, MAX_POINTS, scoreSheet } from './game/scoring.ts';
import {
  loadRun,
  loadStats,
  recordChallenge,
  recordCompletedEdition,
  saveRun,
} from './game/storage.ts';
import { radioAudio } from './audio.ts';
import {
  animateCountUp,
  bindCardTilt,
  formatCountdownToMidnight,
  prefersReducedMotion,
} from './ui/animate.ts';
import { renderIntroScreen } from './ui/intro.ts';
import { formatTimerDisplay, renderRoundScreen } from './ui/round.ts';
import { renderHeatRunScreen, startHeatRunAnimation } from './ui/heatRun.ts';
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

interface PendingHeatRun {
  answer: Answer;
  prevTotal: number;
  prevStars: number;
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
  private activeLocalDate: string;
  private dailyNotice = '';

  private tickInterval: number | null = null;
  private deadlineTimeout: number | null = null;

  private pendingHeatRun: PendingHeatRun | null = null;
  private cancelHeatRun: (() => void) | null = null;
  private cleanupViewEffects: (() => void)[] = [];
  private shouldAnimateRevealPts = false;
  private shouldAnimateFinalTotals = false;

  constructor(root: HTMLElement) {
    this.root = root;
    this.activeLocalDate = formatLocalDate(new Date());
    this.edition = getActiveEdition();
    this.run = createInitialRun(this.edition.id);
    this.bindEvents();
    this.syncFromLocation(true);
    this.startDailyWatchers();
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

  private clearViewEffects(): void {
    if (this.cancelHeatRun) {
      const fn = this.cancelHeatRun;
      this.cancelHeatRun = null;
      fn();
    }
    for (const fn of this.cleanupViewEffects) {
      fn();
    }
    this.cleanupViewEffects = [];
  }

  private startDailyWatchers(): void {
    const checkRollover = () => {
      const now = new Date();
      const timerEl = this.root.querySelector<HTMLElement>('[data-testid="next-dispatch-timer"]');
      if (timerEl) {
        timerEl.textContent = formatCountdownToMidnight(now);
      }

      const today = formatLocalDate(now);
      if (today !== this.activeLocalDate) {
        this.activeLocalDate = today;
        if (
          !this.activeChallenge &&
          !this.pendingHeatRun &&
          this.run.phase !== 'answering' &&
          this.run.phase !== 'reveal'
        ) {
          const fresh = getActiveEdition(now);
          this.dailyNotice = `New daily dispatch live: ${fresh.title}`;
          this.syncFromLocation(false);
        }
      }
    };

    window.setInterval(checkRollover, 1000);
    window.addEventListener('focus', checkRollover);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkRollover();
      }
    });
  }

  private syncFromLocation(isInitialLoad: boolean): void {
    this.clearTimers();
    this.clearViewEffects();
    this.pendingHeatRun = null;
    this.invalidReason = null;
    this.activeChallenge = null;
    this.shareUrl = null;
    this.shareStatus = '';
    this.resumedOnLoad = false;
    this.shouldAnimateRevealPts = false;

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
      this.activeLocalDate = formatLocalDate(new Date());
      this.edition = getActiveEdition();
    }

    const saved = loadRun(this.edition.id, this.edition);
    if (saved) {
      const { state, timedOutOnLoad } = reconcileRunOnLoad(this.edition, saved, Date.now());
      this.run = state;
      if (timedOutOnLoad) {
        saveRun(this.run);
      } else if (this.run.phase === 'answering' && isInitialLoad) {
        this.resumedOnLoad = true;
      }
      if (this.run.phase === 'done') {
        recordCompletedEdition(this.edition, this.run);
      }
    } else {
      this.run = createInitialRun(this.edition.id);
    }

    this.shouldAnimateFinalTotals = this.run.phase === 'done';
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
    this.shouldAnimateRevealPts = false;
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
    this.dailyNotice = '';
    this.resumedOnLoad = false;
    this.run = startRoundState(this.run, Date.now());
    saveRun(this.run);
    this.render();
    this.startTimers();
    // Synchronous focus inside the tap handler so mobile keyboards open reliably.
    this.focusInputSync();
  }

  private finishHeatRun(): void {
    if (!this.pendingHeatRun) return;
    this.clearViewEffects();
    this.pendingHeatRun = null;

    const justResult = this.run.rounds[this.run.roundIndex];
    this.shouldAnimateRevealPts = Boolean(justResult && justResult.points > 0);
    this.render();

    if (justResult?.outcome === 'correct' && justResult.star === 1) {
      radioAudio.playStarChirp();
    }
    this.focusNextButton();
  }

  private handleSubmit(rawGuess: string): void {
    const prevTotal = this.run.rounds.reduce((sum, r) => sum + r.points, 0);
    const prevStars = this.run.rounds.reduce((sum, r) => sum + r.star, 0);

    const res = submitGuessState(this.edition, this.run, rawGuess, Date.now());
    if (res.kind === 'ignored') return;

    if (res.kind === 'locked') {
      this.clearTimers();
      this.run = res.state;
      saveRun(this.run);
      const justResult = this.run.rounds[this.run.roundIndex];

      if (res.outcome === 'correct' && justResult?.answerId && !prefersReducedMotion()) {
        const cat = this.edition.categories[this.run.roundIndex];
        const answer = cat?.answers.find((a) => a.id === justResult.answerId);
        if (answer) {
          this.pendingHeatRun = { answer, prevTotal, prevStars };
          this.render();
          this.cancelHeatRun = startHeatRunAnimation({
            root: this.root,
            tier: answer.tier,
            prevTotal,
            onZoneCross: (idx) => radioAudio.playZoneTick(idx),
            onComplete: () => this.finishHeatRun(),
          });
          return;
        }
      }

      this.shouldAnimateRevealPts = false;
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
    this.shouldAnimateRevealPts = false;
    this.render();
    this.focusNextButton();
  }

  private handleNext(): void {
    radioAudio.unlock();
    this.resumedOnLoad = false;
    const nextRun = advanceAfterReveal(this.edition, this.run, Date.now());
    this.run = nextRun;
    saveRun(this.run);

    if (this.run.phase === 'done') {
      recordCompletedEdition(this.edition, this.run);
      this.shouldAnimateFinalTotals = true;
    }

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
    this.shouldAnimateFinalTotals = false;

    if (!copyOnly && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      this.shareStatus = 'Challenge link ready';
      this.render();
      try {
        await navigator.share({
          title: 'Leonillion',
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
    this.clearViewEffects();
    this.pendingHeatRun = null;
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

  private pulseEqualizer(): void {
    const eq = this.root.querySelector<HTMLElement>('[data-fm-eq]');
    if (!eq) return;
    eq.classList.remove('is-pulsing');
    void eq.offsetWidth;
    eq.classList.add('is-pulsing');
  }

  private bindEvents(): void {
    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;

      if (action === 'toggle-mute') {
        radioAudio.toggleMute();
        // Update in place so we never disturb active animations, input, or timer.
        if (this.run.phase === 'answering' || this.pendingHeatRun) {
          this.updateMuteButtons();
        } else {
          this.shouldAnimateFinalTotals = false;
          this.shouldAnimateRevealPts = false;
          this.render();
        }
        return;
      }

      if (action === 'skip-heat-run') {
        this.finishHeatRun();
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

    this.root.addEventListener('keydown', (e) => {
      if (this.pendingHeatRun && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.finishHeatRun();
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
        this.pulseEqualizer();
      }
    });
  }

  private runPostRenderAnimations(): void {
    this.cleanupViewEffects.push(bindCardTilt(this.root));

    if (this.shouldAnimateRevealPts) {
      this.shouldAnimateRevealPts = false;
      const ptsEl = this.root.querySelector<HTMLElement>('[data-testid="reveal-points"][data-target-pts]');
      if (ptsEl) {
        const target = Number(ptsEl.dataset.targetPts) || 0;
        if (target > 0) {
          this.cleanupViewEffects.push(
            animateCountUp(ptsEl, 0, target, 340, (v) => `+${v}`)
          );
        }
      }
    }

    if (this.shouldAnimateFinalTotals) {
      this.shouldAnimateFinalTotals = false;
      const slipTotalEl = this.root.querySelector<HTMLElement>('[data-testid="slip-total"][data-target-total]');
      if (slipTotalEl) {
        const target = Number(slipTotalEl.dataset.targetTotal) || 0;
        this.cleanupViewEffects.push(
          animateCountUp(slipTotalEl, 0, target, 620, (v) => `${v}/${MAX_POINTS}`)
        );
      }

      const theirEl = this.root.querySelector<HTMLElement>('[data-testid="their-total"][data-target-total]');
      const yourEl = this.root.querySelector<HTMLElement>('[data-testid="your-total"][data-target-total]');
      if (theirEl && yourEl) {
        const theirTarget = Number(theirEl.dataset.targetTotal) || 0;
        const yourTarget = Number(yourEl.dataset.targetTotal) || 0;
        this.cleanupViewEffects.push(
          animateCountUp(theirEl, 0, theirTarget, 680, (v) => String(v))
        );
        this.cleanupViewEffects.push(
          animateCountUp(yourEl, 0, yourTarget, 680, (v) => String(v))
        );
      }
    }
  }

  private render(): void {
    this.clearViewEffects();
    const muted = radioAudio.isMuted();
    const stats = loadStats();

    if (this.invalidReason) {
      this.root.innerHTML = renderInvalidLinkScreen(this.invalidReason, muted);
      this.runPostRenderAnimations();
      return;
    }

    if (this.pendingHeatRun) {
      this.root.innerHTML = renderHeatRunScreen({
        edition: this.edition,
        run: this.run,
        answer: this.pendingHeatRun.answer,
        prevTotal: this.pendingHeatRun.prevTotal,
        prevStars: this.pendingHeatRun.prevStars,
        muted,
      });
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
      this.runPostRenderAnimations();
      return;
    }

    if (this.activeChallenge && this.run.phase === 'intro') {
      this.root.innerHTML = renderChallengeIntroScreen({
        edition: this.edition,
        theirAnswerIds: this.activeChallenge.answers,
        muted,
        resumeRoundIndex: null,
      });
      this.runPostRenderAnimations();
      return;
    }

    if (this.run.phase === 'intro') {
      this.root.innerHTML = renderIntroScreen(this.edition, muted, stats, this.dailyNotice);
      this.runPostRenderAnimations();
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
      this.runPostRenderAnimations();
      return;
    }

    if (this.run.phase === 'reveal') {
      this.root.innerHTML = renderRevealScreen({
        edition: this.edition,
        run: this.run,
        muted,
        inChallenge: this.activeChallenge !== null,
      });
      this.runPostRenderAnimations();
      return;
    }

    this.root.innerHTML = renderSlipScreen({
      edition: this.edition,
      run: this.run,
      stats,
      muted,
      shareUrl: this.shareUrl,
      shareStatus: this.shareStatus,
    });
    this.runPostRenderAnimations();
  }
}

const appRoot = document.getElementById('app');
if (appRoot) {
  new App(appRoot);
}
