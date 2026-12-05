export function BrandMark({ className = 'h-7 w-7' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#2563EB" />
      <rect x="7" y="8" width="5" height="16" rx="2" fill="white" />
      <rect x="14" y="8" width="5" height="11" rx="2" fill="white" fillOpacity="0.85" />
      <rect x="21" y="8" width="4" height="7" rx="2" fill="white" fillOpacity="0.65" />
    </svg>
  );
}
