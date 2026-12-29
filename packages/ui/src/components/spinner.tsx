import { cn } from "cn";

/** The arcs a loading `Button` draws, for a wait that isn't on a button. */
export const Spinner = ({ className, ...props }: React.ComponentProps<"svg">) => (
  <svg
    aria-hidden
    viewBox="0 0 16 16"
    fill="none"
    className={cn("size-4 shrink-0", className)}
    {...props}
  >
    <g className="origin-center animate-[spinner-turn_1s_cubic-bezier(0.65,0,0.35,1)_infinite] [transform-box:fill-box]">
      <circle
        cx="8"
        cy="8"
        r="6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        pathLength="100"
        transform="rotate(-90 8 8)"
        className="animate-[spinner-breathe_1s_cubic-bezier(0.65,0,0.35,1)_infinite]"
      />
    </g>
  </svg>
);
