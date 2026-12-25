import { useId } from "react";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  fill?: string;
  /** "cutout" punches the eyes out, so whatever is behind shows through. */
  eyes?: "filled" | "cutout";
};

const EYE_X_POSITIONS = ["5.66309", "14.3184"] as const;

const Eye = ({ x, fill }: { x: string; fill: string }) => (
  <rect
    x={x}
    y="5.33147"
    width="4.11483"
    height="7.87493"
    rx="2.05741"
    fill={fill}
  />
);

export const Logo = ({
  className,
  fill = "currentColor",
  eyes = "filled",
}: LogoProps) => {
  const maskId = useId();
  const isCutout = eyes === "cutout";

  return (
    <svg
      width="26"
      height="27"
      viewBox="0 0 26 27"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-5.5", className)}
    >
      {isCutout && (
        <mask id={maskId}>
          <rect width="26" height="27" fill="white" />
          {EYE_X_POSITIONS.map((x) => (
            <Eye key={x} x={x} fill="black" />
          ))}
        </mask>
      )}
      <g mask={isCutout ? `url(#${maskId})` : undefined}>
        <path
          d="M25.9857 4.575C25.9791 2.19523 24.0302 0.107139 21.6504 0.0739947C16.0954 0.00107715 10.5338 -0.0320672 4.97218 0.0408504C1.75718 0.0806236 0.0469323 1.93671 0.013788 5.15834C-0.0127275 7.96235 0.00715924 10.773 0.00715924 13.577C0.0137881 13.577 0.0137882 13.577 0.020417 13.577C0.020417 16.5998 0.000530324 19.6292 0.0270458 22.6519C0.0469324 24.4351 1.24013 26.0393 2.94375 26.616C3.97785 26.9607 4.92578 26.9077 5.69473 25.9398C6.65591 24.7268 6.98073 24.7466 8.06123 25.8603C9.41352 27.259 10.7061 27.2192 11.9391 25.7277C12.6086 24.9124 13.2384 24.8593 13.9742 25.6614C15.4789 27.3054 16.5793 27.312 18.0841 25.7012C18.8265 24.9057 19.3767 24.9919 20.1788 25.7343C20.7621 26.2713 21.6968 26.7486 22.4525 26.7088C24.2953 26.6094 25.9923 24.5809 25.9989 22.7248C25.9989 16.6727 26.0056 10.6205 25.9857 4.575Z"
          fill={fill}
        />
        <rect
          width="12.7701"
          height="7.87493"
          transform="translate(5.66309 5.33147)"
          fill={fill}
        />
      </g>
      {!isCutout &&
        EYE_X_POSITIONS.map((x) => <Eye key={x} x={x} fill="#FAF5F5" />)}
    </svg>
  );
};
