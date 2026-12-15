import { Component } from '@angular/core';

const legalStyles = `
  article { max-width: 42rem; }
  h1 { font-family: var(--font-display); font-weight: 400; font-size: 2.2rem; margin: 0 0 0.5rem; }
  .note { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 0.75rem;
    padding: 0.75rem 1rem; font-size: 0.875rem; }
  p { color: var(--muted); line-height: 1.6; }
`;

/** Placeholder: replace with the real policy before launch. */
@Component({
  selector: 'app-privacy-page',
  template: `
    <article>
      <h1>Privacy Policy</h1>
      <p class="note">Placeholder text. The real Privacy Policy will be added before launch.</p>
      <p>This page will explain what personal data Fashioning collects, why, how long it is kept and how to ask for it to be deleted.</p>
    </article>
  `,
  styles: legalStyles,
})
export class PrivacyPage {}

/** Placeholder: replace with the real terms before launch. */
@Component({
  selector: 'app-terms-page',
  template: `
    <article>
      <h1>Terms of Service</h1>
      <p class="note">Placeholder text. The real Terms of Service will be added before launch.</p>
      <p>This page will describe the rules for using Fashioning, accounts, and the responsibilities of both sides.</p>
    </article>
  `,
  styles: legalStyles,
})
export class TermsPage {}
