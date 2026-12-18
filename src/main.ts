import { system } from "@minecraft/server";
import { showWaypointRegisterForm } from "./ui";
import { saveWaypoint, makeWaypointId } from "./storage";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent("kyonshi_wp:waypoint_behavior", {
    onPlayerInteract(ev) {
      const { player, block } = ev;
      if (!player) return;

      if (!block.hasTag("have_waypoint")) {
        showWaypointRegisterForm(player, (name) => {
          // Save the waypoint with the provided name
        });
      } else {
        player.sendMessage("This block already has a waypoint registered.");
      }
    },
  });
});