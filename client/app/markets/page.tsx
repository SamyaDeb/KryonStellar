import { ACTIVE_MARKETS } from "@/config";
import { TopNav } from "@/components/common/TopNav";
import { MarketsTable } from "@/features/trade/components/MarketsTable";

export const metadata = {
  title: "Markets — Kryon",
  description: "Active perpetual markets available for trading on Kryon.",
};

export default function MarketsPage() {
  const markets = Object.values(ACTIVE_MARKETS);

  return (
    <main
      className="app-page min-h-screen text-foreground"
      style={{ fontFamily: "var(--font-poppins), 'Poppins', system-ui, sans-serif" }}
    >
      <TopNav />
      <section className="mx-auto flex w-full max-w-[1180px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-semibold tracking-[.01em] sm:text-[24px]">Markets</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">Active perpetual markets available for trading.</p>
          </div>
          <div className="rounded-[6px] border border-border bg-card px-3 py-2 text-[12px] text-muted-foreground">
            {markets.length} active
          </div>
        </div>

        <MarketsTable markets={markets} />
      </section>
    </main>
  );
}
