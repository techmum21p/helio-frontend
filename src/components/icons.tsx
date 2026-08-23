export {
  Search,
  ChevronLeft,
  ChevronDown,
  X,
  Check,
  Plus,
  Minus,
  MessageCircle,
  Send,
  Download,
} from "lucide-react";

interface LogoProps {
  width?: number;
  height?: number;
  className?: string;
}

const RAY_COUNT = 8;
const RAY_INNER = 9;
const RAY_OUTER = 13;

export function Logo({ width = 26, height = 26, className }: LogoProps) {
  const rays = Array.from({ length: RAY_COUNT }, (_, i) => {
    const angle = (i / RAY_COUNT) * 2 * Math.PI;
    const x1 = 16 + RAY_INNER * Math.cos(angle);
    const y1 = 16 + RAY_INNER * Math.sin(angle);
    const x2 = 16 + RAY_OUTER * Math.cos(angle);
    const y2 = 16 + RAY_OUTER * Math.sin(angle);
    return { x1, y1, x2, y2 };
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="6.5" stroke="#b68235" strokeWidth="1.6" />
      {rays.map((r, i) => (
        <line
          key={i}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke="#b68235"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
