import { Logo } from "@/components/icons";
import Legend from "@/components/Legend";

export default function Header() {
  return (
    <header
      className="flex items-center justify-between px-5"
      style={{ height: 56, borderBottom: "1px solid var(--color-hairline)" }}
    >
      <div className="flex items-center gap-3">
        <Logo width={26} height={26} />
        <div className="leading-tight">
          <div className="font-medium tracking-wide">HELIO</div>
          <div
            className="text-[10px] text-neutral-500"
            style={{ fontVariant: "small-caps", letterSpacing: "0.02em" }}
          >
            Solar Opportunity Atlas — Philippines
          </div>
        </div>
      </div>
      <Legend />
    </header>
  );
}
