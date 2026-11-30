import Link from "next/link";
import { Logo } from "@/components/icons";
import Legend from "@/components/Legend";
import HeaderAuth from "@/components/HeaderAuth";
import HiddenAdminGateway from "@/components/HiddenAdminGateway";

export default function Header() {
  return (
    <header
      className="flex items-center justify-between px-5"
      style={{ height: 56, borderBottom: "1px solid var(--color-hairline)" }}
    >
      <div className="flex items-center gap-3">
        <HiddenAdminGateway>
          <Logo width={26} height={26} />
        </HiddenAdminGateway>
        <div className="flex items-baseline gap-2">
          <div className="text-xl font-medium tracking-wide">HELIO</div>
          <div
            className="text-[15px] text-neutral-500"
            style={{ fontVariant: "small-caps", letterSpacing: "0.02em" }}
          >
            Solar Opportunity Atlas — Philippines
          </div>
        </div>
      </div>
      <div className="flex items-center gap-5">
        <Link
          href="/about"
          className="text-[13px] text-neutral-600 underline-offset-4 hover:underline"
        >
          About Helio
        </Link>
        <HeaderAuth />
        <Legend />
      </div>
    </header>
  );
}
