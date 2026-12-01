import {
  escapeHtml,
  renderFooter,
  renderMuteButton,
  renderWordmark,
} from './shared.ts';

export function renderInvalidLinkScreen(reason: string, muted: boolean): string {
  return `<div class="shell shell-invalid">
    <header class="top-bar">
      <div class="brand-cluster">
        ${renderWordmark()}
        <span class="edition-chip">SIGNAL LOST</span>
      </div>
      ${renderMuteButton(muted)}
    </header>

    <main class="main-stage">
      <section class="dispatch-slip slip-invalid slip-enter" data-testid="invalid-link" aria-label="Invalid challenge link">
        <div class="slip-edge" aria-hidden="true"></div>
        <div class="slip-meta-row">
          <span class="stamp-label">STATIC INTERFERENCE</span>
          <span class="mono-kicker">BAD FREQUENCY</span>
        </div>
        <h1 class="prompt-heading">This dispatch got scrambled</h1>
        <p class="prompt-scope">
          That challenge link is incomplete or corrupted (${escapeHtml(reason)}).
          You can still play today's Leonillion dispatch below.
        </p>
        <div class="slip-divider" aria-hidden="true"></div>
        <button type="button" class="btn btn-primary btn-start" data-testid="play-dispatch" data-action="play-dispatch">
          Play the dispatch
        </button>
      </section>
    </main>

    ${renderFooter()}
  </div>`;
}
