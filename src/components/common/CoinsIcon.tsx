/** Stacks of coins, the sign of bonuses, a bit larger than the text around it. The same as in the app. */
export default function CoinsIcon() {
  return (
    <svg
      width="1.2em"
      height="1.2em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ verticalAlign: "-0.25em", flexShrink: 0 }}
      role="img"
      aria-label="бонусів"
    >
      <ellipse cx="15" cy="6.4" rx="7.4" ry="4.2" />
      <path d="M7.6 6.4v3.7c0 2.3 3.3 4.2 7.4 4.2s7.4-1.9 7.4-4.2V6.4M7.6 10.1v3.7c0 2.3 3.3 4.2 7.4 4.2s7.4-1.9 7.4-4.2v-3.7" />
      <path d="M7.7 11.4c-3.4.2-6.1 1.8-6.1 3.7 0 2 3 3.7 6.7 3.7.9 0 1.7-.1 2.5-.2M1.6 15.1v3.4c0 2.1 3 3.8 6.8 3.8 3.3 0 6-1.3 6.6-3.1" />
      <path fill="currentColor" stroke="none" d="M15 3.9l.85 1.5 2.15.1-1.6 1.05.6 1.65-2-.95-2 .95.6-1.65-1.6-1.05 2.15-.1z" />
    </svg>
  );
}
