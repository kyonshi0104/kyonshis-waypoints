import { Player } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

export async function openWaypointMenu(player: Player): Promise<void> {
  const form = new ActionFormData()
    .title("Waypoints")
    .button("登録")
    .button("移動");

  const res = await form.show(player);
  if (res.canceled) return;
}