import type { Promotion } from "../api/types";
import { messages } from "../i18n/messages";
import { useRegion } from "../region/context";
import { todayIn } from "../region/format";
import { usableRange } from "../region/schedule";

type Schedule = Pick<Promotion, "weekdays" | "starts_on" | "ends_on">;

/** "sex., sáb. e dom. · Até dom., 24/01/2027": when a promotion can actually be used. */
export function PromotionSchedule({ promotion }: { promotion: Schedule }) {
  const { region, format } = useRegion();
  const today = todayIn(region.time_zone);
  const { firstDay, lastDay } = usableRange(promotion);
  const days =
    promotion.weekdays.length === 7
      ? messages.promotions.everyDay
      : format.weekdays(promotion.weekdays);
  const parts = [days];
  if (firstDay > today) {
    parts.push(messages.promotions.startsOn(format.dayAndDate(firstDay)));
  }
  if (lastDay !== null) {
    parts.push(messages.promotions.until(format.dayAndDate(lastDay)));
  }

  return <p className="mt-2 text-sm text-muted">{parts.join(" · ")}</p>;
}
