import { useEffect, useState } from "react";
import { t } from "../lib/messages";

export type WireStatus = "unset" | "unverified" | "verified" | "failed" | "offline";

type Props = {
  status: WireStatus;
  lastQueryLabel?: string;
  lastQueryAt?: number;
  target: string;
};

function formatRelative(at: number | undefined): string {
  if (!at) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (seconds < 60) return t("seconds_ago", { n: seconds });
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return t("minutes_ago", { n: minutes });
  const hours = Math.floor(minutes / 60);
  return t("hours_ago", { n: hours });
}

export function LiveWire({ status, lastQueryLabel, lastQueryAt, target }: Props) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const dot =
    status === "verified"
      ? "bg-emerald-600"
      : status === "failed" || status === "offline"
        ? "bg-flag"
        : "bg-mute";

  return (
    <div className="hairline-b bg-card/60 backdrop-blur">
      <div className="mx-auto max-w-7xl px-6 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-mute">
        <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
        <span className="uppercase tracking-wider text-ink">{t("wire_connection")}</span>
        <span className="text-mute">·</span>
        <span>{t("wire_target")} <span className="text-ink">{target}</span></span>
        <span className="text-mute">·</span>
        <span>
          {t("wire_last")}{" "}
          <span className="text-ink">
            {lastQueryLabel ? `${lastQueryLabel} (${formatRelative(lastQueryAt)})` : "—"}
          </span>
        </span>
        <span role="status" className="ml-auto text-ink">
          {t(`wire_${status}`)}
        </span>
      </div>
    </div>
  );
}
