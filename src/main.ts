import { world, system } from "@minecraft/server";
import { openWaypointMenu } from "./ui";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("kyonshi_wp:waypoint_behavior", {
    onPlayerInteract(ev) {
      const { player, block } = ev;
      if (!player) return;
      
      openWaypointMenu(player).catch((err) => {console.error(err)});

    },
  });
});