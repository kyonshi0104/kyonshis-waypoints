import {
  CustomForm,
  ObservableString,
  DataDrivenScreenClosedReason,
} from "@minecraft/server-ui";

import { Player } from "@minecraft/server";

export async function showWaypointRegisterForm(player: Player, saveHandler: (name: string) => void): Promise<void> {
  const waypointName = new ObservableString("", { clientWritable: true });

  const form = new CustomForm(player, "Waypoint Registration")
    .textField("Enter waypoint name", waypointName)
    .spacer().spacer()
    .button("Register Waypoint", () => {
      saveHandler(waypointName.getData());
      form.close();
    });

  const res = await form.show();
  if (res === DataDrivenScreenClosedReason.ClientClosed) {
    player.sendMessage("Waypoint registration canceled.");
  }
}