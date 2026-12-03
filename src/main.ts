import '@fontsource/anton/400.css';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/600.css';
import './styles.css';

import type {
  Answer,
  AppMode,
  CategoryEra,
  Edition,
  InfiniteFilter,
  InfiniteSet,
  RunState,
} from './types.ts';
import {
  askReferee,
  confirmCheckout,
  dealInfiniteSet,
  getAccount,
  onAccountChange,
  redeemLoginToken,
  refreshAccount,
  requestEmailLink,
  scheduleStatsSync,
  setStatsBridge,
  signOut,
  reportRound,
  startCheckout,
  trackEvent,
} from './account/client.ts';
import { formatLocalDate, getActiveEdition, getEdition } from './data/editions/index.ts';
import {
  buildChallengeUrl,
  decodeChallenge,
  peekChallengeEditionId,
  parseChallengeFromHash,
} from './game/challenge.ts';
import {
  advanceAfterReveal,
  missFeedback,
  createInitialRun,
  getRemainingMs,
  lockRoundState,
  reconcileRunOnLoad,
  ROUND_MS,
  skipRoundState,
  startRoundState,
  submitGuessState,
} from './game/run.ts';
import { formatShareText, MAX_POINTS, scoreSheet, shareRow, starGlyphs } from './game/scoring.ts';
import {
  clearLegacyInfinitePass,
  clearInfiniteSession,
  loadInfiniteBestStats,
  loadInfiniteFilter,
  loadInfiniteSession,
  loadRun,
  loadStats,
  recordChallenge,
  recordCompletedEdition,
  recordInfiniteSet,
  saveInfiniteBestStats,
  saveInfiniteFilter,
  saveInfiniteSession,
  saveRun,
  saveStats,
  setStatsChangedListener,
} from './game/storage.ts';
import { radioAudio } from './audio.ts';
import { fetchExtras, loadCachedExtras, rememberExtraAnswer } from './game/extras.ts';
import { loadRarityStore, rarestShareLine, rarityLine, saveRarityStore } from './game/rarity.ts';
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
import { renderInfinitePaywallScreen } from './ui/paywall.ts';
import { closedAccountModal, renderAccountModal } from './ui/account.ts';
import { renderInfiniteScreen } from './ui/infinite.ts';

interface ActiveChallenge {
  code: string;
  editionId: string;
  answers: (string | null)[];
}

interface PendingHeatRun {
  roundPillText: string;
  categoryEra: CategoryEra;
  answer: Answer;
  prevTotal: number;
  prevStars: number;
  earnedStar: boolean;
}

interface AuthReturn {
  loginToken: string | null;
  checkoutSessionId: string | null;
  checkoutSuccess: boolean;
  checkoutCancelled: boolean;
  signinError: string | null;
  next: string;
}

/**
 * Reads (and strips from the address bar) the parameters our server, Stripe and
 * sign-in emails send players back with:
 *   ?signedin=1&next=infinite           after Google sign-in
 *   ?signin_error=...                   Google sign-in failed
 *   ?checkout=success&session_id=cs_... after paying on Stripe
 *   ?checkout=cancel                    backed out of Stripe
 *   #login=TOKEN&next=infinite          email sign-in link
 */
function consumeAuthReturn(): AuthReturn {
  const url = new URL(window.location.href);
  const q = url.searchParams;
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const loginToken = hash.get('login');
  const result: AuthReturn = {
    loginToken,
    checkoutSessionId: q.get('session_id'),
    checkoutSuccess: q.get('checkout') === 'success',
    checkoutCancelled: q.get('checkout') === 'cancel',
    signinError: q.get('signin_error'),
    next: (loginToken ? hash.get('next') : q.get('next')) ?? '',
  };
  const touched =
    loginToken !== null ||
    ['signedin', 'signin_error', 'checkout', 'session_id', 'next'].some((k) => q.has(k));
  if (touched) {
    for (const k of ['signedin', 'signin_error', 'checkout', 'session_id', 'next']) q.delete(k);
    const search = q.toString();
    const keepHash = loginToken === null ? url.hash : '';
    window.history.replaceState(null, '', url.pathname + (search ? `?${search}` : '') + keepHash);
  }
  return result;
}

class App {
  private root: HTMLElement;
  private activeMode: AppMode = 'all';
  private edition: Edition;
  private run: RunState;
  private infSet: InfiniteSet | null = null;
  private infRecorded = false;
  private infLoading = false;
  private infError = '';
  private infFilter: InfiniteFilter = loadInfiniteFilter();
  private refereeToken = 0;
  private extrasRetried = new Set<string>();
  private rarity = loadRarityStore();

  private activeChallenge: ActiveChallenge | null = null;
  private invalidReason: string | null = null;
  private resumedOnLoad = false;
  private shareUrl: string | null = null;
  private shareStatus = '';
  private activeLocalDate: string;
  private dailyNotice = '';
  private unlockNotice = '';

  private accountModal = closedAccountModal();
  private paywallBusy = false;
  private paywallError = '';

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
    this.edition = getActiveEdition(new Date(), 'all');
    this.run = createInitialRun(this.edition.id);
    clearLegacyInfinitePass();
    loadCachedExtras();
    setStatsBridge({
      read: () => ({ daily: loadStats(), infinite: loadInfiniteBestStats() }),
      write: (stats) => {
        saveStats(stats.daily);
        saveInfiniteBestStats(stats.infinite);
      },
    });
    setStatsChangedListener(scheduleStatsSync);
    onAccountChange(() => this.onAccountChanged());

    const authReturn = consumeAuthReturn();
    if (authReturn.next === 'infinite' || authReturn.checkoutSuccess || authReturn.checkoutCancelled) {
      this.activeMode = 'infinite';
    }
    if (authReturn.checkoutCancelled) {
      this.paywallError = 'Checkout cancelled. You were not charged.';
    }

    this.bindEvents();
    this.syncFromLocation(true);
    void this.bootstrapAccount(authReturn);
    void this.refreshExtras();
    this.startDailyWatchers();
    window.addEventListener('hashchange', () => {
      // An email sign-in link opened in the same tab only changes the hash.
      if (window.location.hash.includes('login=')) {
        const ret = consumeAuthReturn();
        if (ret.next === 'infinite') this.activeMode = 'infinite';
        this.accountModal = closedAccountModal();
        this.syncFromLocation(false);
        void this.bootstrapAccount(ret);
        return;
      }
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
          this.activeMode !== 'infinite' &&
          !this.activeChallenge &&
          !this.pendingHeatRun &&
          this.run.phase !== 'answering' &&
          this.run.phase !== 'reveal'
        ) {
          const fresh = getActiveEdition(now, this.activeMode);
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

    // Check #c= friend challenge hash
    const hashCode = parseChallengeFromHash(window.location.hash);
    if (hashCode !== null) {
      const decoded = decodeChallenge(hashCode, getEdition);
      if (!decoded.ok && decoded.reason.startsWith('Invalid answer') && !this.extrasRetried.has(hashCode)) {
        // The link may use an answer the referee accepted after this device last synced.
        this.extrasRetried.add(hashCode);
        const challengeEdition = getEdition(peekChallengeEditionId(hashCode) ?? '');
        if (challengeEdition) {
          void fetchExtras(challengeEdition.categories.map((c) => c.id)).then(() =>
            this.syncFromLocation(isInitialLoad)
          );
          return;
        }
      }
      if (!decoded.ok) {
        this.invalidReason = decoded.reason;
        this.render();
        return;
      }

      const targetEdition = getEdition(decoded.editionId)!;
      this.edition = targetEdition;
      this.activeMode = decoded.editionId.startsWith('vi-daily-') ? 'gta6' : 'all';
      this.activeChallenge = {
        code: decoded.code,
        editionId: decoded.editionId,
        answers: decoded.answers,
      };
      if (isInitialLoad) trackEvent('challenge-open');
      recordChallenge({
        code: decoded.code,
        editionId: decoded.editionId,
        answers: decoded.answers,
        openedAt: Date.now(),
      });
    } else if (this.activeMode === 'infinite') {
      this.enterInfinite(isInitialLoad);
      return;
    } else {
      this.activeLocalDate = formatLocalDate(new Date());
      this.edition = getActiveEdition(new Date(), this.activeMode);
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

  private isInfinitePlay(): boolean {
    return this.activeMode === 'infinite' && !this.activeChallenge;
  }

  private setToEdition(set: InfiniteSet): Edition {
    return {
      id: `inf-${set.id}`,
      title: `Infinite Set #${set.number}`,
      number: set.number,
      activeFrom: null,
      frozenAt: '',
      categories: set.categories,
    };
  }

  /** Load or resume this device's Infinite set (sets of 5 played through the daily round flow). */
  private enterInfinite(isInitialLoad: boolean): void {
    this.clearTimers();
    this.infError = '';
    const session = loadInfiniteSession();
    if (session) {
      this.infSet = session.set;
      this.edition = this.setToEdition(session.set);
      const { state, timedOutOnLoad } = reconcileRunOnLoad(this.edition, session.run, Date.now());
      this.run = state;
      this.infRecorded = session.recorded;
      if (timedOutOnLoad) {
        this.persistRun();
      } else if (this.run.phase === 'answering' && isInitialLoad) {
        this.resumedOnLoad = true;
      }
      this.recordInfiniteSetIfDone();
    } else {
      this.infSet = null;
      this.infRecorded = false;
      this.run = createInitialRun('inf-none');
    }
    this.shouldAnimateFinalTotals = false;
    this.render();
    if (this.run.phase === 'answering' && getAccount().infiniteUnlocked) {
      this.startTimers();
    }
  }

  /** Save the run where it belongs: the daily cookie/storage, or this device's Infinite session. */
  private persistRun(): void {
    if (this.isInfinitePlay()) {
      if (this.infSet) {
        saveInfiniteSession({ v: 2, set: this.infSet, run: this.run, recorded: this.infRecorded });
      }
      return;
    }
    saveRun(this.run);
  }

  private recordInfiniteSetIfDone(): void {
    if (!this.infSet || this.run.phase !== 'done' || this.infRecorded) return;
    const total = this.run.rounds.reduce((sum, r) => sum + r.points, 0);
    const stars = this.run.rounds.reduce((sum, r) => sum + r.star, 0);
    recordInfiniteSet(total, stars);
    this.infRecorded = true;
    this.persistRun();
  }

  private async handleDealSet(): Promise<void> {
    if (this.infLoading) return;
    this.infLoading = true;
    this.infError = '';
    this.shareStatus = '';
    this.unlockNotice = '';
    this.shouldAnimateFinalTotals = false;
    this.render();

    const res = await dealInfiniteSet(this.infFilter);
    this.infLoading = false;
    if (!this.isInfinitePlay()) return;
    if (!res.ok) {
      this.infError = res.error;
      if (res.status === 403) void refreshAccount();
      this.render();
      return;
    }
    this.infSet = res.set;
    this.edition = this.setToEdition(res.set);
    this.run = createInitialRun(this.edition.id);
    this.infRecorded = false;
    this.persistRun();
    this.render();
    this.root.querySelector<HTMLButtonElement>('[data-testid="start"]')?.focus({ preventScroll: true });
  }

  private switchMode(mode: AppMode): void {
    if (mode === this.activeMode && !this.activeChallenge) return;
    this.clearTimers();
    this.clearViewEffects();
    this.pendingHeatRun = null;
    this.activeChallenge = null;
    this.invalidReason = null;
    this.shareUrl = null;
    this.shareStatus = '';
    this.dailyNotice = '';
    this.unlockNotice = '';
    this.paywallError = '';
    this.activeMode = mode;

    if (window.location.hash) {
      const cleanUrl = window.location.pathname + window.location.search;
      window.history.replaceState(null, '', cleanUrl);
    }

    if (mode === 'infinite') {
      if (getAccount().infiniteUnlocked) {
        this.enterInfinite(false);
      } else {
        this.render();
      }
      return;
    }

    this.syncFromLocation(false);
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

  private updateTimerDom(remaining: number): void {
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
    this.updateTimerDom(remaining);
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
    this.persistRun();
    this.reportLockedRound();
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
    this.unlockNotice = '';
    this.resumedOnLoad = false;

    if (this.run.roundIndex === 0 && this.run.rounds.length === 0) {
      trackEvent(this.isInfinitePlay() ? 'infinite-start' : this.activeMode === 'gta6' ? 'vi-start' : 'daily-start');
    }
    this.run = startRoundState(this.run, Date.now());
    this.persistRun();
    this.render();
    this.startTimers();
    this.focusInputSync();
  }

  private finishHeatRun(): void {
    if (!this.pendingHeatRun) return;
    const earnedStar = this.pendingHeatRun.earnedStar;
    this.clearViewEffects();
    this.pendingHeatRun = null;

    this.shouldAnimateRevealPts = true;
    this.render();

    if (earnedStar) {
      radioAudio.playStarChirp();
    }
    this.focusNextButton();
  }

  private showPendingFeedback(text: string): void {
    const feedbackEl = this.root.querySelector<HTMLElement>('[data-testid="feedback"]');
    if (feedbackEl) {
      feedbackEl.textContent = text;
      feedbackEl.classList.remove('is-error');
      feedbackEl.classList.add('is-pending');
    }
  }

  private showRetryFeedback(feedback: string): void {
    const feedbackEl = this.root.querySelector<HTMLElement>('[data-testid="feedback"]');
    const inputEl = this.root.querySelector<HTMLInputElement>('[data-testid="guess-input"]');

    if (feedbackEl) {
      feedbackEl.textContent = feedback;
      feedbackEl.classList.remove('is-pending');
      feedbackEl.classList.add('is-error');
    }
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      inputEl.classList.remove('is-shake');
      void inputEl.offsetWidth;
      inputEl.classList.add('is-shake');
      inputEl.focus();
      inputEl.select();
    }
  }

  private handleSubmit(rawGuess: string): void {
    const prevTotal = this.run.rounds.reduce((sum, r) => sum + r.points, 0);
    const prevStars = this.run.rounds.reduce((sum, r) => sum + r.star, 0);

    const res = submitGuessState(this.edition, this.run, rawGuess, Date.now());
    if (res.kind === 'ignored') return;

    if (res.kind === 'locked') {
      this.clearTimers();
      this.run = res.state;
      this.persistRun();
      this.afterRoundLocked(res.outcome, prevTotal, prevStars);
      return;
    }

    this.run = res.state;
    this.persistRun();
    if (res.miss && getAccount().referee) {
      void this.consultReferee(rawGuess.trim(), prevTotal, prevStars);
      return;
    }
    this.showRetryFeedback(res.feedback);
  }

  /** Heat Run / reveal after a round locks (typed answer, referee verdict, or timeout). */
  /** Count the round that just locked and fill in its "Found by X% of players" line. */
  private reportLockedRound(): void {
    const editionId = this.edition.id;
    const roundIndex = this.run.roundIndex;
    const category = this.edition.categories[roundIndex];
    const result = this.run.rounds[roundIndex];
    if (!category || !result) return;
    void reportRound(category.id, result.outcome === 'correct' ? result.answerId : null).then((r) => {
      if (!r) return;
      const list = this.rarity.get(editionId) ?? [];
      list[roundIndex] = r;
      this.rarity.set(editionId, list);
      saveRarityStore(this.rarity);
      if (this.edition.id !== editionId || this.run.roundIndex !== roundIndex) return;
      const el = this.root.querySelector<HTMLElement>('[data-testid="reveal-rarity"]');
      const line = rarityLine(r);
      if (el && line) {
        el.textContent = line;
        el.hidden = false;
      }
    });
  }

  private afterRoundLocked(outcome: 'correct' | 'timeout', prevTotal: number, prevStars: number): void {
    this.reportLockedRound();
    const justResult = this.run.rounds[this.run.roundIndex];

    if (outcome === 'correct' && justResult?.answerId && !prefersReducedMotion()) {
      const cat = this.edition.categories[this.run.roundIndex];
      const answer = cat?.answers.find((a) => a.id === justResult.answerId);
      if (answer) {
        this.pendingHeatRun = {
          roundPillText: `${this.run.roundIndex + 1}/${this.edition.categories.length}`,
          categoryEra: cat.era,
          answer,
          prevTotal,
          prevStars,
          earnedStar: justResult.star === 1,
        };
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
    if (outcome === 'correct' && justResult?.star === 1) {
      radioAudio.playStarChirp();
    }
    this.focusNextButton();
  }

  /**
   * The guess wasn't in the answer list: ask the AI referee whether it's a valid answer
   * the list spells differently (or, in Infinite, a valid answer the list is missing).
   * The clock keeps running; a newer guess or the round ending makes this result moot.
   */
  private async consultReferee(guess: string, prevTotal: number, prevStars: number): Promise<void> {
    const token = ++this.refereeToken;
    const roundIndex = this.run.roundIndex;
    const editionId = this.edition.id;
    const category = this.edition.categories[roundIndex];
    const submittedAt = Date.now();
    this.showPendingFeedback('Checking with the referee…');

    const verdict = await askReferee(category.id, guess, this.isInfinitePlay() ? 'infinite' : 'daily');
    const stillHere =
      token === this.refereeToken &&
      this.edition.id === editionId &&
      this.run.phase === 'answering' &&
      this.run.roundIndex === roundIndex;
    if (!stillHere) return;

    let answerId: string | null = null;
    if (verdict.verdict === 'existing') {
      answerId = verdict.answerId;
    } else if (verdict.verdict === 'new') {
      const added = verdict.answer;
      if (this.isInfinitePlay() && this.infSet) {
        const categories = this.edition.categories.map((c, i) =>
          i === roundIndex && !c.answers.some((a) => a.id === added.id) ? { ...c, answers: [...c.answers, added] } : c
        );
        this.edition = { ...this.edition, categories };
        this.infSet = { ...this.infSet, categories };
      }
      // Bundled categories (daily, and Infinite's hand-written ones) learn it everywhere.
      rememberExtraAnswer(category.id, added);
      answerId = added.id;
    }

    if (answerId) {
      const { state, locked } = lockRoundState(this.edition, this.run, 'correct', answerId, submittedAt, roundIndex);
      if (locked) {
        this.clearTimers();
        this.run = state;
        this.persistRun();
        this.afterRoundLocked('correct', prevTotal, prevStars);
        return;
      }
    }

    const message =
      verdict.verdict === 'wrong' && verdict.message ? `✕ ${verdict.message}` : missFeedback(guess);
    this.showRetryFeedback(message);
  }

  private handleSkip(): void {
    const { state, locked } = skipRoundState(this.edition, this.run, Date.now());
    if (!locked) return;
    this.clearTimers();
    this.run = state;
    this.persistRun();
    this.reportLockedRound();
    this.shouldAnimateRevealPts = false;
    this.render();
    this.focusNextButton();
  }

  private handleNext(): void {
    radioAudio.unlock();
    this.resumedOnLoad = false;

    const nextRun = advanceAfterReveal(this.edition, this.run, Date.now());
    this.run = nextRun;
    this.persistRun();

    if (this.run.phase === 'done') {
      if (this.isInfinitePlay()) {
        this.recordInfiniteSetIfDone();
        trackEvent('infinite-set');
      } else {
        recordCompletedEdition(this.edition, this.run);
        trackEvent(this.edition.id.startsWith('vi-daily-') ? 'vi-finish' : 'daily-finish');
      }
      this.shouldAnimateFinalTotals = true;
    }

    this.render();

    if (this.run.phase === 'answering') {
      this.startTimers();
      this.focusInputSync();
    }
  }

  private async handleInfiniteShare(): Promise<void> {
    if (!this.infSet) return;
    trackEvent('share');
    const total = this.run.rounds.reduce((sum, r) => sum + r.points, 0);
    const stars = this.run.rounds.reduce((sum, r) => sum + r.star, 0);
    const pool = this.infSet.filter === 'gta6' ? 'GTA VI' : 'All GTA';
    const tiers = scoreSheet(
      this.edition,
      this.edition.categories.map((_, i) => this.run.rounds[i]?.answerId ?? null)
    ).rows.map((r) => r.tier);
    const rarest = rarestShareLine(this.rarity.get(this.edition.id) ?? []);
    const text = `Leonillion Infinite · Set #${this.infSet.number} (${pool}) · ${starGlyphs(stars)} · ${total}/${MAX_POINTS}\n${shareRow(tiers)}${rarest ? `\n${rarest}` : ''}\nBeat it at leonillion.com`;
    this.shouldAnimateFinalTotals = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        this.shareStatus = 'Score copied to clipboard';
      } else {
        this.shareStatus = text;
      }
    } catch {
      this.shareStatus = text;
    }
    this.render();
  }

  /** Pull referee-accepted answers for the current sheet, then refresh the screen if any arrived. */
  private async refreshExtras(): Promise<void> {
    const changed = await fetchExtras(this.edition.categories.map((c) => c.id));
    if (changed && this.run.phase !== 'answering' && !this.pendingHeatRun) {
      this.shouldAnimateFinalTotals = false;
      this.shouldAnimateRevealPts = false;
      this.render();
    }
  }

  private async bootstrapAccount(ret: AuthReturn): Promise<void> {
    if (ret.loginToken) {
      const res = await redeemLoginToken(ret.loginToken);
      if (!res.ok) {
        await refreshAccount();
        this.accountModal = { ...closedAccountModal(), open: true, next: ret.next, error: res.error };
        this.render();
      }
    } else {
      await refreshAccount();
    }

    if (ret.signinError) {
      this.accountModal = { ...closedAccountModal(), open: true, next: ret.next, error: ret.signinError };
      this.render();
    }

    if (ret.checkoutSuccess) {
      if (ret.checkoutSessionId && getAccount().user && !getAccount().infiniteUnlocked) {
        await confirmCheckout(ret.checkoutSessionId);
      }
      if (getAccount().infiniteUnlocked) {
        this.unlockNotice = 'Infinite Mode unlocked. Thanks for supporting Leonillion!';
      } else {
        this.paywallError =
          'Payment received. Your unlock is still processing, so refresh in a minute. If it doesn\'t appear, sign in with the email you paid with.';
      }
      this.onAccountChanged();
    }
  }

  /** Re-render when sign-in state, purchases or synced stats change, without interrupting a live round. */
  private onAccountChanged(): void {
    const account = getAccount();
    if (this.isInfinitePlay()) {
      if (!account.infiniteUnlocked && this.run.phase === 'answering') {
        this.clearTimers();
      } else if (account.infiniteUnlocked && this.infSet === null && loadInfiniteSession()) {
        // Unlock just confirmed (e.g. after checkout or sign-in): resume this device's set.
        this.enterInfinite(false);
        return;
      } else if (account.infiniteUnlocked && this.run.phase === 'answering' && this.tickInterval === null) {
        this.startTimers();
      }
    }
    const midRound =
      this.pendingHeatRun !== null ||
      (this.run.phase === 'answering' && (!this.isInfinitePlay() || account.infiniteUnlocked));
    if (midRound && !this.accountModal.open) return;
    if (this.accountModal.open && account.user && this.accountModal.next === 'infinite') {
      // Signed in from the paywall: close the panel and go straight back to buying.
      this.accountModal = closedAccountModal();
    }
    this.shouldAnimateFinalTotals = false;
    this.shouldAnimateRevealPts = false;
    this.render();
  }

  private openAccountModal(next: string): void {
    this.accountModal = { ...closedAccountModal(), open: true, next };
    this.render();
    const focusTarget = this.root.querySelector<HTMLElement>(
      '[data-testid="google-signin"], [data-testid="login-email"], [data-testid="sign-out"]'
    );
    focusTarget?.focus({ preventScroll: true });
  }

  private closeAccountModal(): void {
    this.accountModal = closedAccountModal();
    this.render();
  }

  private async handleEmailLogin(rawEmail: string): Promise<void> {
    const email = rawEmail.trim();
    if (!email) {
      this.accountModal = { ...this.accountModal, error: 'Enter your email address.' };
      this.render();
      return;
    }
    this.accountModal = { ...this.accountModal, busy: true, error: '' };
    this.render();
    const res = await requestEmailLink(email, this.accountModal.next);
    this.accountModal = res.ok
      ? { ...this.accountModal, busy: false, emailSentTo: email, devLink: res.devLink ?? '' }
      : { ...this.accountModal, busy: false, error: res.error };
    this.render();
  }

  private async handleSignOut(): Promise<void> {
    this.clearTimers();
    this.accountModal = closedAccountModal();
    await signOut();
  }

  private async handleBuyInfinite(): Promise<void> {
    if (this.paywallBusy) return;
    this.paywallBusy = true;
    this.paywallError = '';
    this.render();
    const res = await startCheckout();
    if (res.ok && res.url) {
      window.location.assign(res.url);
      return;
    }
    this.paywallBusy = false;
    if (!res.ok) this.paywallError = res.error;
    this.render();
  }

  private getPersonalAnswerIds(): (string | null)[] {
    return this.edition.categories.map((_, i) => this.run.rounds[i]?.answerId ?? null);
  }

  private async handleShare(copyOnly: boolean): Promise<void> {
    trackEvent('share');
    const answerIds = this.getPersonalAnswerIds();
    const scored = scoreSheet(this.edition, answerIds);
    const url = buildChallengeUrl(this.edition.id, answerIds);
    const rarest = rarestShareLine(this.rarity.get(this.edition.id) ?? []);
    const text =
      formatShareText(this.edition.title, scored.total, scored.stars, scored.rows.map((r) => r.tier)) +
      (rarest ? `\n${rarest}` : '');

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
        const isAnswering = this.run.phase === 'answering';
        if (isAnswering || this.pendingHeatRun) {
          this.updateMuteButtons();
        } else {
          this.shouldAnimateFinalTotals = false;
          this.shouldAnimateRevealPts = false;
          this.render();
        }
        return;
      }

      if (action === 'select-mode') {
        const mode = target.dataset.mode as AppMode | undefined;
        if (mode === 'all' || mode === 'gta6' || mode === 'infinite') {
          this.switchMode(mode);
        }
        return;
      }

      if (action === 'set-inf-filter') {
        const filter = target.dataset.filter as InfiniteFilter | undefined;
        if (filter === 'gta6' || filter === 'all') {
          this.infFilter = filter;
          saveInfiniteFilter(filter);
          if (this.infSet && this.run.phase === 'intro') {
            // Not started yet: drop it so the next deal uses the new pool.
            clearInfiniteSession();
            this.infSet = null;
            this.run = createInitialRun('inf-none');
          }
          this.infError = '';
          this.shareStatus = '';
          this.unlockNotice = '';
          this.render();
        }
        return;
      }

      if (action === 'buy-infinite') {
        void this.handleBuyInfinite();
        return;
      }

      if (action === 'open-account') {
        this.openAccountModal(target.dataset.next ?? '');
        return;
      }

      if (action === 'close-account') {
        // The backdrop carries this action too; only close on clicks on the backdrop itself.
        if (target.dataset.testid === 'account-backdrop' && e.target !== target) return;
        this.closeAccountModal();
        return;
      }

      if (action === 'account-email-reset') {
        this.accountModal = { ...this.accountModal, emailSentTo: '', devLink: '', error: '' };
        this.render();
        return;
      }

      if (action === 'sign-out') {
        void this.handleSignOut();
        return;
      }

      if (action === 'retry-account') {
        void refreshAccount();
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

      if (action === 'infinite-deal') {
        void this.handleDealSet();
        return;
      }

      if (action === 'infinite-share') {
        void this.handleInfiniteShare();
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

    document.addEventListener('keydown', (e) => {
      if (this.accountModal.open && e.key === 'Escape') {
        e.preventDefault();
        this.closeAccountModal();
      }
    });

    this.root.addEventListener('keydown', (e) => {
      if (this.pendingHeatRun && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.finishHeatRun();
      }
    });

    this.root.addEventListener('submit', (e) => {
      const guessForm = (e.target as HTMLElement | null)?.closest<HTMLFormElement>('[data-form="guess"]');
      if (guessForm) {
        e.preventDefault();
        const input = guessForm.querySelector<HTMLInputElement>('[data-testid="guess-input"]');
        this.handleSubmit(input?.value ?? '');
        return;
      }

      const emailForm = (e.target as HTMLElement | null)?.closest<HTMLFormElement>('[data-form="email-login"]');
      if (emailForm) {
        e.preventDefault();
        const input = emailForm.querySelector<HTMLInputElement>('[data-testid="login-email"]');
        void this.handleEmailLogin(input?.value ?? '');
      }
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

      const infTotalEl = this.root.querySelector<HTMLElement>('[data-testid="infinite-total"][data-target-total]');
      if (infTotalEl) {
        const target = Number(infTotalEl.dataset.targetTotal) || 0;
        this.cleanupViewEffects.push(
          animateCountUp(infTotalEl, 0, target, 620, (v) => `${v}/${MAX_POINTS}`)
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
    this.renderScreen();
    if (this.accountModal.open) {
      this.root.insertAdjacentHTML('beforeend', renderAccountModal(getAccount(), this.accountModal));
    }
  }

  private renderScreen(): void {
    this.clearViewEffects();
    const muted = radioAudio.isMuted();
    const stats = loadStats();
    const account = getAccount();

    if (this.invalidReason) {
      this.root.innerHTML = renderInvalidLinkScreen(this.invalidReason, muted);
      this.runPostRenderAnimations();
      return;
    }

    if (this.pendingHeatRun) {
      this.root.innerHTML = renderHeatRunScreen({
        roundPillText: this.pendingHeatRun.roundPillText,
        categoryEra: this.pendingHeatRun.categoryEra,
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

    if (this.activeMode === 'infinite' && !this.activeChallenge) {
      if (!account.infiniteUnlocked) {
        this.root.innerHTML = renderInfinitePaywallScreen({
          muted,
          account,
          busy: this.paywallBusy,
          error: this.paywallError,
        });
        this.runPostRenderAnimations();
        return;
      }

      const playing = this.infSet !== null && (this.run.phase === 'answering' || this.run.phase === 'reveal');
      if (!playing) {
        this.root.innerHTML = renderInfiniteScreen({
          filter: this.infFilter,
          best: loadInfiniteBestStats(),
          set: this.infSet,
          edition: this.infSet ? this.edition : null,
          run: this.infSet ? this.run : null,
          muted,
          loading: this.infLoading,
          error: this.infError,
          notice: this.unlockNotice,
          shareStatus: this.shareStatus,
        });
        this.runPostRenderAnimations();
        return;
      }
      // Mid-set rounds and reveals use the same screens as the daily dispatch below.
    }

    if (this.run.phase === 'intro') {
      this.root.innerHTML = renderIntroScreen(
        this.edition,
        this.activeMode,
        account.infiniteUnlocked,
        muted,
        stats,
        this.dailyNotice
      );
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
        rarity: rarityLine(this.rarity.get(this.edition.id)?.[this.run.roundIndex]),
      });
      this.runPostRenderAnimations();
      return;
    }

    this.root.innerHTML = renderSlipScreen({
      edition: this.edition,
      activeMode: this.activeMode,
      infiniteUnlocked: account.infiniteUnlocked,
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
