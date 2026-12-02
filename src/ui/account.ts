import type { AccountState } from '../account/client.ts';
import { googleSignInUrl } from '../account/client.ts';
import { escapeHtml } from './shared.ts';

export interface AccountModalState {
  open: boolean;
  next: string;
  busy: boolean;
  error: string;
  emailSentTo: string;
  devLink: string;
}

export function closedAccountModal(): AccountModalState {
  return { open: false, next: '', busy: false, error: '', emailSentTo: '', devLink: '' };
}

const GOOGLE_ICON = `<svg class="google-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
</svg>`;

function renderSignedOut(account: AccountState, m: AccountModalState): string {
  const { google, email } = account.providers;
  if (!google && !email) {
    return `<p class="account-copy">Sign-in isn't available right now. Your stats are still saved on this device.</p>`;
  }

  const googleHtml = google
    ? `<a class="btn btn-google" data-testid="google-signin" href="${escapeHtml(googleSignInUrl(m.next))}">
        ${GOOGLE_ICON}<span>Continue with Google</span>
      </a>`
    : '';

  let emailHtml = '';
  if (email) {
    emailHtml = m.emailSentTo
      ? `<div class="account-sent" data-testid="email-sent" role="status">
          <strong>Check your inbox</strong>
          <span>We sent a sign-in link to ${escapeHtml(m.emailSentTo)}. It expires in 15 minutes.</span>
          ${m.devLink ? `<a class="dev-link" data-testid="dev-login-link" href="${escapeHtml(m.devLink)}">[dev] Open sign-in link</a>` : ''}
          <button type="button" class="btn-text-link" data-action="account-email-reset">Use a different email</button>
        </div>`
      : `<form class="account-email-form" data-form="email-login" novalidate>
          <label class="account-label" for="login-email">Email me a sign-in link</label>
          <div class="restore-row">
            <input
              id="login-email"
              type="email"
              class="guess-input"
              data-testid="login-email"
              name="email"
              placeholder="you@example.com"
              autocomplete="email"
              inputmode="email"
              spellcheck="false"
              required
            />
            <button type="submit" class="btn btn-secondary" data-testid="send-login-link"${m.busy ? ' disabled' : ''}>
              ${m.busy ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>`;
  }

  return `<p class="account-copy">
      ${m.next === 'infinite' ? 'Sign in so your Infinite unlock is saved to your account.' : 'Save your streaks, best scores and Infinite unlock across all your devices.'}
    </p>
    ${googleHtml}
    ${google && email ? '<div class="account-or"><span>or</span></div>' : ''}
    ${emailHtml}`;
}

function renderSignedIn(account: AccountState): string {
  const user = account.user!;
  return `<div class="account-profile">
      <span class="account-label">Signed in as</span>
      <strong class="account-profile-email" data-testid="account-modal-email">${escapeHtml(user.email)}</strong>
    </div>
    <ul class="account-facts">
      <li><span>Infinite Mode</span><strong data-testid="account-infinite-status">${account.infiniteUnlocked ? 'Unlocked ✓' : 'Not unlocked'}</strong></li>
      <li><span>Stats</span><strong>Synced across devices</strong></li>
    </ul>
    <button type="button" class="btn btn-secondary" data-testid="sign-out" data-action="sign-out">Sign out</button>`;
}

export function renderAccountModal(account: AccountState, m: AccountModalState): string {
  if (!m.open) return '';
  return `<div class="account-backdrop" data-action="close-account" data-testid="account-backdrop">
    <section class="account-modal dispatch-slip slip-enter" role="dialog" aria-modal="true" aria-labelledby="account-title" data-testid="account-modal">
      <div class="slip-vi-band">
        <span class="slip-vi-title" id="account-title">${account.user ? 'YOUR ACCOUNT' : 'SIGN IN'}</span>
        <button type="button" class="account-close" data-action="close-account" data-testid="close-account" aria-label="Close">✕</button>
      </div>
      <div class="account-body">
        ${account.user ? renderSignedIn(account) : renderSignedOut(account, m)}
        ${m.error ? `<p class="feedback-line is-error" data-testid="account-error" role="alert">${escapeHtml(m.error)}</p>` : ''}
      </div>
    </section>
  </div>`;
}
