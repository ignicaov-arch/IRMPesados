interface IconProps {
  size?: number;
  className?: string;
}

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true as const,
  focusable: false as const,
};

export function TractorIcon({ size = 20, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="M5 15h8l2-5H7z" vectorEffect="non-scaling-stroke" />
      <circle cx="7" cy="17" r="3" vectorEffect="non-scaling-stroke" />
      <circle cx="17" cy="18" r="2" vectorEffect="non-scaling-stroke" />
      <path d="M15 10h3l2 4v4h-1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function PlusIcon({ size = 20, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="M12 5v14M5 12h14" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SearchIcon({ size = 18, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <circle cx="11" cy="11" r="7" vectorEffect="non-scaling-stroke" />
      <path d="m20 20-3.5-3.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function SunMoonIcon({ size = 20, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <circle cx="12" cy="12" r="4" vectorEffect="non-scaling-stroke" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CameraUploadIcon({ size = 20, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="M4 8h3l2-2h6l2 2h3v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" vectorEffect="non-scaling-stroke" />
      <circle cx="12" cy="13" r="3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ChevronRightIcon({ size = 16, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="m9 6 6 6-6 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ChevronLeftIcon({ size = 16, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="m15 6-6 6 6 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function GripDotsIcon({ size = 16, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <circle cx="9" cy="6" r="1" vectorEffect="non-scaling-stroke" />
      <circle cx="15" cy="6" r="1" vectorEffect="non-scaling-stroke" />
      <circle cx="9" cy="12" r="1" vectorEffect="non-scaling-stroke" />
      <circle cx="15" cy="12" r="1" vectorEffect="non-scaling-stroke" />
      <circle cx="9" cy="18" r="1" vectorEffect="non-scaling-stroke" />
      <circle cx="15" cy="18" r="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CloseIcon({ size = 20, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="M6 6l12 12M18 6 6 18" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function TrashIcon({ size = 18, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function CheckCircleIcon({ size = 18, className = 'shrink-0' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...strokeProps} className={className}>
      <circle cx="12" cy="12" r="9" vectorEffect="non-scaling-stroke" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
