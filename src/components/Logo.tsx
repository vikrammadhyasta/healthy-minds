/** Healthy Minds heart-and-hands emblem. */
export function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Healthy Minds logo">
      <path d="M32 54C18 44 10 36 10 25a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 11-8 19-22 29Z" className="fill-tint-purple-strong" opacity="0.85" />
      <path d="M6 30c2 12 12 22 26 26-8-6-14-13-16-22l-4-8c-3-1-6 1-6 4Z" className="fill-tint-green-strong" />
      <path d="M58 30c-2 12-12 22-26 26 8-6 14-13 16-22l4-8c3-1 6 1 6 4Z" className="fill-tint-blue-strong" />
    </svg>
  );
}
