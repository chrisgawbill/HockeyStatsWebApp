import type { InjuryIconKind } from '@/domain/injuryIcon';

/** Stroke drawings on a 24px grid, in the style of the app's other icons. */
const ICON_SHAPES: Record<InjuryIconKind, JSX.Element> = {
  // Thermometer.
  illness: (
    <>
      <path d="M14 14.8V4.5a2 2 0 0 0-4 0v10.3a4 4 0 1 0 4 0Z" />
      <path d="M12 9v7" />
    </>
  ),
  // A head in profile.
  head: (
    <path d="M7 21v-3.5A7.5 7.5 0 1 1 18.6 10l1.9 3.5H18V16a2 2 0 0 1-2 2h-2v3" />
  ),
  // An eye.
  face: (
    <>
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  // An open hand.
  arm: (
    <path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-.5V4a1.5 1.5 0 0 1 3 0v7m0-.5V6a1.5 1.5 0 0 1 3 0v8a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.9-2.6L3.4 15a1.5 1.5 0 0 1 2.4-1.8L8 15.5" />
  ),
  // A shirt: the torso.
  upperBody: (
    <path d="M9 3 4 5.5 2.5 10l3 1.2L7 10v11h10V10l1.5 1.2 3-1.2L20 5.5 15 3a3 3 0 0 1-6 0Z" />
  ),
  // A leg and foot.
  lowerBody: <path d="M9 2h5v10l1 4.5h3.5A2.5 2.5 0 0 1 21 19v2H8.5L9 15V2Z" />,
  // A house: personal or family reasons.
  personal: (
    <>
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5Z" />
      <path d="M9.5 21v-6h5v6" />
    </>
  ),
  // A crescent moon: rest.
  rest: <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />,
  // A bandage: anything else.
  general: (
    <>
      <rect
        x="2.5"
        y="8"
        width="19"
        height="8"
        rx="4"
        transform="rotate(-45 12 12)"
      />
      <path d="M10.5 10.5h.01M13.5 13.5h.01M13.5 10.5h.01M10.5 13.5h.01" />
    </>
  ),
};

/** A small, decorative icon for an injury's kind; screen readers skip it. */
export default function InjuryIcon({
  kind,
  className,
}: {
  kind: InjuryIconKind;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={kind}
    >
      {ICON_SHAPES[kind]}
    </svg>
  );
}
