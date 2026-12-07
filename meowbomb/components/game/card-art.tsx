import { ArrowDownToLine, ArrowLeftRight, Crosshair } from "lucide-react";
import type { Card } from "../../lib/game";
import { getCardArtIndex, getCardMeta, resolveAvatarChoice } from "../../lib/card-catalog";
import { cn } from "../../lib/utils";

export function spritePosition(index: number): string {
  return `${((index % 4) * 100) / 3}% ${(Math.floor(index / 4) * 100) / 3}%`;
}

export function CardArt({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
  const index = getCardArtIndex(type);
  const badge =
    type === "alter_future"
      ? { Icon: ArrowLeftRight, bg: "bg-lavender" }
      : type === "targeted_attack"
        ? { Icon: Crosshair, bg: "bg-coral-soft" }
        : type === "draw_bottom"
          ? { Icon: ArrowDownToLine, bg: "bg-mint" }
          : null;

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className="card-art"
        aria-hidden="true"
        style={{ backgroundPosition: spritePosition(index) }}
      />
      {badge && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute right-1 bottom-1 inline-flex size-7 items-center justify-center rounded-full border-2 border-ink text-ink shadow-xs",
            badge.bg
          )}
        >
          <badge.Icon className="size-4" strokeWidth={2.2} />
        </span>
      )}
    </span>
  );
}

export function PlayerAvatar({
  avatar,
  size = "md",
  className,
}: {
  avatar?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const choice = resolveAvatarChoice(avatar);
  const sizeClass =
    size === "sm" ? "size-9" : size === "lg" ? "size-16" : "size-11";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block shrink-0 overflow-hidden rounded-xl border-2 border-ink bg-paper",
        sizeClass,
        className
      )}
    >
      <span
        className="card-art size-full rounded-none"
        style={{ backgroundPosition: spritePosition(choice.spriteIndex) }}
      />
    </span>
  );
}

export function CardFace({
  card,
  compact = false,
}: {
  card: Card;
  compact?: boolean;
}) {
  const meta = getCardMeta(card.type);
  return (
    <>
      <span className="w-full text-left font-display text-[11px] font-bold leading-tight text-ink-2">
        {meta.english}
      </span>
      <CardArt type={card.type} />
      <b className={compact ? "text-sm leading-tight" : "text-base leading-tight"}>
        {meta.thai}
      </b>
      <span
        className={cn(
          "font-normal leading-snug text-ink-2",
          compact ? "text-[11px]" : "min-h-8 text-[11px]"
        )}
      >
        {meta.description}
      </span>
    </>
  );
}
