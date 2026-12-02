// manual.ts — how a cause list is made by hand today (our "before" picture).
//
// Same rules as the prototype's baseline:
//  • Cases are taken in filing order (oldest first). Urgency is ignored.
//  • Courtrooms are filled in turn: case 1 → room 1, case 2 → room 2, case 3 → room 3, …
//  • Every case is LISTED as a fixed 20-minute slot, but really takes as long as it takes,
//    so the room's next case starts after max(20 minutes, real duration).
//  • Advocates are assigned in rotation (1, 2, 3, 4, 5, 1, …): no skill match, no clash check.
//  • A case whose 20-minute slot would end after 4:30 PM is pushed to another day.

import { ADVOCATES, COURTS, DAY_END, DAY_START, LUNCH_END, LUNCH_START, caseType } from "./reference";
import { plannedMinutes } from "./duration";
import type { DurationModel } from "./duration";
import type { CaseRecord, CourtId, Hearing } from "./types";

export const MANUAL_SLOT = 20;

export interface ManualResult {
  /** Cases that got a slot today, in the same shape as DocketIQ's hearings. */
  scheduled: Hearing[];
  /** Ids of cases pushed to another day. */
  overflow: string[];
}

export function manualList(cases: CaseRecord[], court: CourtId, durations: DurationModel | null = null): ManualResult {
  const roomCount = COURTS[court].rooms.length;
  const advs = ADVOCATES[court];
  const roomFree = Array<number>(roomCount).fill(DAY_START);
  const scheduled: Hearing[] = [];
  const overflow: string[] = [];

  cases
    .slice()
    .sort((a, b) => a.filed - b.filed)
    .forEach((c, i) => {
      const room = i % roomCount;
      let s = roomFree[room];
      // The clerk only checks the 20-minute slot against lunch, not the real duration.
      if (s < LUNCH_END && s + MANUAL_SLOT > LUNCH_START) s = LUNCH_END;
      const real = plannedMinutes(c, durations); // how long it really takes
      if (s + MANUAL_SLOT > DAY_END) {
        overflow.push(c.id);
        return;
      }
      const adv = advs[i % advs.length];
      roomFree[room] = s + Math.max(MANUAL_SLOT, real);
      scheduled.push({
        caseId: c.id,
        room,
        start: s,
        end: s + real,
        advocate: adv.name,
        skillMatch: adv.skills.includes(caseType(c.type).skill),
      });
    });

  return { scheduled, overflow };
}
