/** Shared look for the login, register and password pages. */
export const authFormStyles = `
  .card { max-width: 26rem; margin: 0 auto; background: #fff; border: 1px solid var(--line);
    border-radius: 1.5rem; padding: 2rem; }
  h1 { font-family: var(--font-display); font-weight: 400; font-size: 2rem; margin: 0; }
  .subtitle { color: var(--muted); margin: 0.25rem 0 1.5rem; font-size: 0.9rem; }
  form { display: grid; gap: 1rem; }
  .field { display: grid; gap: 0.35rem; }
  label { font-size: 0.875rem; font-weight: 500; }
  input { font: inherit; font-weight: 400; padding: 0.65rem 0.85rem; border: 1px solid #d4d4d8;
    border-radius: 0.75rem; background: #fff; }
  input:focus { outline: none; border-color: var(--ink); box-shadow: 0 0 0 3px #e4e4e7; }
  input.invalid { border-color: #f87171; }
  .field-error { color: #dc2626; font-size: 0.75rem; font-weight: 400; }
  .alert { padding: 0.65rem 0.85rem; border-radius: 0.75rem; font-size: 0.875rem;
    background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
  .alert.ok { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }
  .footer { text-align: center; color: var(--muted); font-size: 0.875rem; margin-top: 1.5rem; }
  .footer a, .row a { color: var(--ink); font-weight: 500; }
  .row { display: flex; justify-content: flex-end; font-size: 0.8rem; margin-top: -0.5rem; }
  @media (max-width: 480px) { .card { padding: 1.5rem; } }
`;
