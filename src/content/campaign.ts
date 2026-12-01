import { registerCampaign, registerPack } from "../engine/registry.ts";
import { tx } from "./build.ts";

export function registerNightOfTheZealot(): void {
  registerPack("revised-core");
  registerCampaign({
    id: "night-of-the-zealot",
    name: tx("Night of the Zealot", "狂热之夜"),
    scenarios: ["the-gathering", "the-midnight-masks", "the-devourer-below"],
    intro: tx(
      "Three nights in Arkham, from a locked study to the woods south of town. This pack follows the 2021 Revised Core Set.",
      "阿卡姆的三个夜晚，从锁死的书房直到城南的密林。内容依照2021年修订版核心。",
    ),
  });
}
