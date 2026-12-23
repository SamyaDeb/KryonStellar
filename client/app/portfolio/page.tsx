"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TopNav } from "@/components/common/TopNav";
import { useWalletStore } from "@/stores/wallet";
import { useMarketStore } from "@/stores/market";
import { getAccountHealth, getPositions } from "@/lib/stellar/contracts";
import { amountToHuman } from "@/lib/format";
import { calcUnrealizedPnl } from "@/lib/math";
import { DepositWithdrawDialog } from "@/features/trade/components/DepositWithdrawDialog";
import { PositionsTable } from "@/features/trade/components/PositionsTable";
import { OpenOrdersTable } from "@/features/trade/components/OpenOrdersTable";
import { OrderHistoryTable } from "@/features/trade/components/OrderHistoryTable";
import { TradeHistoryTable } from "@/features/trade/components/TradeHistoryTable";
import { useCollateral } from "@/features/collateral/useCollateral";
import { AssetLogo } from "@/components/common/AssetLogos";
import { apiFetch } from "@/lib/api";

const TABS = [
  "Balances", "Positions", "Open Orders", "Trade History", "Order History",
] as const;
type Tab = (typeof TABS)[number];

const usd = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const shortDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export default function PortfolioPage() {
  const { address, connected } = useWalletStore();
  const [tab, setTab] = useState<Tab>("Positions");
  const markPrices = useMarketStore((s) => s.markPrices);

  const { data: health } = useQuery({
    queryKey: ["health", address],
    queryFn: () => getAccountHealth(address!),
    enabled: !!address && connected,
    refetchInterval: 10_000,
  });
  const { data: positions = [] } = useQuery({
    queryKey: ["positions", address],
    queryFn: () => getPositions(address!),
    enabled: !!address && connected,
    refetchInterval: 10_000,
  });

  // Historical analytics (realized pnl, volume, deposits, win rate) from indexer.
  const { data: portfolio } = useQuery({
    queryKey: ["portfolio-analytics", address],
    queryFn: async () => {
      const res = await apiFetch(`/api/portfolio/${address}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<{
        analytics: {
          realizedPnl: number; volume: number; tradeCount: number; winRate: number;
          totalDeposited: number; totalWithdrawn: number; totalFundingPaid: number;
          totalFeesPaid: number; liquidationCount: number;
        } | null;
        equityCurve: Array<{ equity: number; unrealizedPnl: number; realizedPnlCum: number; at: string }>;
        pnlHistory: Array<{ kind: string; amount: number; size: number; price: number; marketId: number; at: string }>;
        balanceHistory: Array<{ kind: string; asset: string; amount: number; balanceAfter: number | null; at: string }>;
        fundingHistory: Array<{ marketId: number; amount: number; at: string }>;
      }>;
    },
    enabled: !!address && connected,
    refetchInterval: 15_000,
  });

  const equity = health ? amountToHuman(health.equity) : 0;
  const unrealizedPnl = positions.reduce((acc, p) => {
    const mp = markPrices[p.marketId];
    return mp ? acc + amountToHuman(calcUnrealizedPnl(p.isLong, p.size, p.entryPrice, mp)) : acc;
  }, 0);
  const a = portfolio?.analytics;
  const realizedPnl = a?.realizedPnl ?? 0;
  const pnl = realizedPnl + unrealizedPnl;
  const volume = a?.volume ?? 0;
  const equityCurve = portfolio?.equityCurve ?? [];
  const pnlEvents = [...(portfolio?.pnlHistory ?? [])].reverse();
  const pnlCurve = pnlEvents.reduce<Array<{ value: number; label: string }>>((acc, ev) => {
    const prev = acc.at(-1)?.value ?? 0;
    acc.push({ value: prev + ev.amount, label: shortDate(ev.at) });
    return acc;
  }, []);

  const performanceStats: [string, string, string?][] = [
    ["PNL (Realized + Unrealized)", usd(pnl), pnl >= 0 ? "text-[#1fae5b]" : "text-[#e34c4c]"],
    ["Realized PNL", usd(realizedPnl), realizedPnl >= 0 ? "text-[#1fae5b]" : "text-[#e34c4c]"],
    ["Unrealized PNL", usd(unrealizedPnl), unrealizedPnl >= 0 ? "text-[#1fae5b]" : "text-[#e34c4c]"],
    ["Volume", usd(volume)],
    ["Total Equity", usd(equity)],
    ["Fees Paid", usd(a?.totalFeesPaid ?? 0)],
    ["Net Funding", usd(a?.totalFundingPaid ?? 0)],
  ];
  const chartSeries = equityCurve.length > 1
    ? equityCurve.map((p) => ({ value: p.equity, label: shortDate(p.at) }))
    : pnlCurve;
  const chartTitle = equityCurve.length > 1 ? "Account Value" : "PNL";

  const actionPill = "px-4 py-[9px] rounded-[8px] text-[13px] border border-border bg-card text-muted-foreground hover:text-foreground hover:border-ring/60 transition-colors whitespace-nowrap";

  return (
    <div className="app-page min-h-screen text-foreground" style={{ fontFamily: "var(--font-poppins), 'Poppins', system-ui, sans-serif" }}>
      <TopNav />
      <main className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 sm:py-6">
        {/* Header */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[26px] font-bold tracking-tight sm:text-[34px]">Portfolio</h1>
          <div className="flex flex-wrap items-center gap-2">
            <DepositWithdrawDialog triggerLabel="Withdraw" defaultTab="withdraw" triggerClassName={actionPill} />
            <DepositWithdrawDialog
              triggerLabel="Deposit"
              defaultTab="deposit"
              triggerClassName="glow-primary px-4 py-[9px] rounded-[8px] text-[13px] font-semibold border border-transparent whitespace-nowrap"
            />
          </div>
        </div>

        <section className="grid grid-cols-1 gap-3 xl:grid-cols-12">
          <div className="xl:col-span-3 flex flex-col gap-3">
            <Card>
              <Label>Total Equity</Label>
              <div className="mt-2 text-[30px] font-semibold tabular">{usd(equity)}</div>
              <CollateralBreakdown address={address} />
            </Card>
            <Card>
              <div className="flex items-center justify-between">
                <Label>Fees (Taker / Maker)</Label>
                <span className="text-[12.5px] text-muted-foreground">Perps</span>
              </div>
              <div className="mt-2 text-[28px] font-semibold tabular">0.0350% / 0.0050%</div>
              <div className="mt-3 text-[13px] text-muted-foreground">Volume: {usd(volume)}</div>
            </Card>
          </div>

          <div className="xl:col-span-4">
            <Card className="h-full">
              <div className="mb-1 flex items-center justify-between border-b border-border pb-3">
                <span className="text-[13px] font-medium text-foreground">Perps Portfolio</span>
                <span className="text-[12.5px] text-muted-foreground">Live</span>
              </div>
              {performanceStats.map(([label, value, cls]) => (
                <Row key={label} label={label} value={value} valueClass={cls} />
              ))}
            </Card>
          </div>

          <div className="xl:col-span-5">
            <Card className="h-full">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {["Account Value", "PNL", "Perps PNL"].map((t) => (
                    <span
                      key={t}
                      className={`px-3 py-1.5 text-[13px] ${t === chartTitle ? "text-ring" : "text-muted-foreground"}`}
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <span className="text-[12.5px] text-muted-foreground">30D</span>
              </div>
              <MiniLineChart
                data={chartSeries}
                color={chartTitle === "PNL" && chartSeries.at(-1)?.value && chartSeries.at(-1)!.value < 0 ? "#ff4d5f" : "var(--ring)"}
                valuePrefix="$"
                emptyText="No portfolio history yet"
                compact
              />
            </Card>
          </div>
        </section>

        {/* Bottom: tabs + table */}
        <div className="mt-3 app-card rounded-xl border overflow-hidden">
          <div className="flex items-center justify-between border-b border-border">
            <div className="flex overflow-x-auto" style={{ scrollbarWidth: "none" }}>
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`whitespace-nowrap px-4 py-[14px] text-[13px] font-medium relative transition-colors ${
                    tab === t
                      ? "active-tab"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-[200px]">
            {tab === "Positions" && <PositionsTable marketFilter="all" sideFilter="both" />}
            {tab === "Open Orders" && <OpenOrdersTable marketFilter="all" sideFilter="both" />}
            {tab === "Order History" && <OrderHistoryTable marketFilter="all" sideFilter="both" />}
            {tab === "Trade History" && <TradeHistoryTable marketFilter="all" />}
            {tab === "Balances" && <BalancesTab connected={connected} address={address} />}
          </div>
        </div>
      </main>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`app-card rounded-xl border p-5 ${className}`}>{children}</div>;
}
function Label({ children }: { children: React.ReactNode }) {
  return <span className="text-[13px] text-muted-foreground">{children}</span>;
}

function Row({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between py-[7px] text-[13px]">
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular font-medium ${valueClass ?? "text-foreground"}`}>{value}</span>
    </div>
  );
}

function MiniLineChart({
  data,
  color,
  valuePrefix = "",
  emptyText,
  compact = false,
}: {
  data: Array<{ value: number; label: string }>;
  color: string;
  valuePrefix?: string;
  emptyText: string;
  compact?: boolean;
}) {
  if (data.length < 2) {
    return <ChartEmpty text={emptyText} />;
  }

  const width = 640;
  const height = compact ? 170 : 190;
  const padX = 12;
  const padY = 18;
  const values = data.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const points = data.map((p, i) => {
    const x = padX + (i / Math.max(data.length - 1, 1)) * (width - padX * 2);
    const y = padY + ((max - p.value) / range) * (height - padY * 2);
    return { x, y, ...p };
  });
  const line = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${padX},${height - padY} ${line} ${width - padX},${height - padY}`;
  const latest = data[data.length - 1];
  const first = data[0];
  const delta = latest.value - first.value;

  return (
    <div className="pt-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[22px] font-semibold text-foreground">
            {valuePrefix}{latest.value.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
          <div className={`mt-1 font-mono text-[12px] ${delta >= 0 ? "text-[#1fae5b]" : "text-[#ff4d5f]"}`}>
            {delta >= 0 ? "+" : ""}{valuePrefix}{delta.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="text-right text-[11px] text-subtle">
          <div>{first.label}</div>
          <div>{latest.label}</div>
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className={`${compact ? "h-[170px]" : "h-[190px]"} w-full overflow-visible`}>
        {[0, 1, 2, 3].map((i) => {
          const y = padY + (i / 3) * (height - padY * 2);
          return <line key={i} x1={padX} x2={width - padX} y1={y} y2={y} stroke="rgba(255,255,255,.06)" />;
        })}
        <polygon points={area} fill={color} opacity="0.08" />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.slice(-1).map((p) => (
          <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r="4" fill={color} stroke="var(--card)" strokeWidth="2" />
        ))}
      </svg>
    </div>
  );
}

function ChartEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-[240px] items-center justify-center rounded-[8px] border border-dashed border-border text-[12px] text-subtle">
      {text}
    </div>
  );
}

/**
 * What the equity number is actually made of. With one collateral asset this is
 * a formality; with several it is the difference between a trader understanding
 * their margin and guessing at it.
 */
function CollateralBreakdown({ address }: { address: string | null }) {
  const { data: positions } = useCollateral(address);
  const held = (positions ?? []).filter((p) => p.raw !== 0n);
  if (held.length === 0) return null;

  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {held.map((p) => (
        <div key={p.code} className="flex items-center justify-between text-[13px]">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <AssetLogo symbol={p.code} size={13} />
            {p.code}
            {p.haircutBps > 0 && (
              <span className="text-[11px] text-subtle">
                −{(p.haircutBps / 100).toFixed(1)}%
              </span>
            )}
          </span>
          <span className={`tabular ${p.raw < 0n ? "text-[#f87171]" : "text-foreground"}`}>
            {usd(p.marginValue)}
          </span>
        </div>
      ))}
    </div>
  );
}

function BalancesTab({ connected, address }: { connected: boolean; address: string | null }) {
  const { data: positions, isLoading } = useCollateral(address);

  if (!connected) return <Empty text="Connect a wallet to view balances" />;
  if (isLoading || !positions) return <Empty text="Loading balances…" />;

  return (
    <table className="w-full text-[12px] tabular">
      <thead>
        <tr className="text-[10px] text-subtle font-semibold uppercase tracking-wider">
          <th className="pl-4 pr-2 py-[9px] text-left">Coin</th>
          <th className="px-3 py-[9px] text-right">Wallet</th>
          <th className="px-3 py-[9px] text-right">Vault Balance</th>
          <th className="px-3 py-[9px] text-right">Price</th>
          <th className="px-3 py-[9px] text-right">Haircut</th>
          <th className="pr-4 pl-2 py-[9px] text-right">Margin Value</th>
        </tr>
      </thead>
      <tbody>
        {positions.map((p) => (
          <tr key={p.code} className="border-t border-border">
            <td className="pl-4 pr-2 py-[12px] text-left">
              <span className="inline-flex items-center gap-2">
                <AssetLogo symbol={p.code} size={16} />
                <span className="font-semibold text-foreground">{p.code}</span>
                {p.settlement && (
                  <span className="rounded-full border border-input px-1.5 py-[1px] text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Settlement
                  </span>
                )}
              </span>
            </td>
            <td className="px-3 py-[12px] text-right text-muted-foreground">{p.walletBalance.toFixed(2)}</td>
            {/* A negative vault balance is a settlement debit the vault has
                already paid out. Flagging it explains an equity number that
                would otherwise look wrong. */}
            <td className={`px-3 py-[12px] text-right ${p.raw < 0n ? "text-[#f87171]" : "text-foreground"}`}>
              {p.balance.toFixed(2)}
            </td>
            <td className="px-3 py-[12px] text-right text-muted-foreground">${p.price.toFixed(4)}</td>
            <td className="px-3 py-[12px] text-right text-muted-foreground">
              {p.haircutBps === 0 ? "—" : `${(p.haircutBps / 100).toFixed(2)}%`}
            </td>
            <td className="pr-4 pl-2 py-[12px] text-right text-foreground">{usd(p.marginValue)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-[12px] text-subtle">
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M7 7l10 10M17 7L7 17" />
      </svg>
      <span className="underline decoration-dotted underline-offset-4">{text}</span>
    </div>
  );
}
