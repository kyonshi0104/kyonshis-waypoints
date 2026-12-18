import {
  CustomForm,
  ObservableString,
  ObservableBoolean,
  ObservableNumber,
  ButtonOptions,
  DataDrivenScreenClosedReason,
  DropdownItemData,
} from "@minecraft/server-ui";

import { Player, Block } from "@minecraft/server";
import { getWaypoints } from "./storage";
import {
  countPlayerItem,
  executeTeleport,
  getTeleportCost,
  getTeleportDistance,
  isCreativeMode,
} from "./teleport";
import { Waypoint } from "./types";

const DIMENSION_NAMES: Record<string, string> = {
  "minecraft:overworld": "Overworld",
  "minecraft:nether": "Nether",
  "minecraft:the_end": "The End",
};

export function formatDimensionName(dimensionId: string): string {
  return DIMENSION_NAMES[dimensionId] ?? dimensionId;
}

export async function showWaypointRegisterForm(player: Player,block: Block, saveHandler: (name: string) => void): Promise<void> {
  const waypointName = new ObservableString("", { clientWritable: true });
  const isButtonDisabled = new ObservableBoolean(true);
  const buttonOption: ButtonOptions = { disabled: isButtonDisabled }

  waypointName.subscribe((value) => {
    isButtonDisabled.setData(value.trim().length === 0);
  });

  const form = new CustomForm(player, "Waypoint Registration")

    .textField("Enter waypoint name", waypointName)
    .spacer().spacer()
    .button("Register Waypoint", () => {
      saveHandler(waypointName.getData());
      form.close();
    },
    buttonOption
  );

  const res = await form.show();
  if (res === DataDrivenScreenClosedReason.ClientClosed) {
    player.sendMessage("Waypoint registration canceled.");
  }
}

export async function showWaypointsForm(player: Player, currentWaypoint: Waypoint): Promise<void> {
  const waypointList = getWaypoints().filter((wp) => wp.id !== currentWaypoint.id);
  const dimensions = [{label:"Overworld",value:0},{label:"Nether",value:1},{label:"The End",value:2}]

  let selected: Waypoint | undefined;

  const DIMENSIONS = ["minecraft:overworld", "minecraft:nether", "minecraft:the_end"] as const;

  const initialIndex = Math.max(0, DIMENSIONS.indexOf(currentWaypoint.dimensionId as (typeof DIMENSIONS)[number]));
  const selectedDim = new ObservableNumber(initialIndex, { clientWritable: true });
  const dimVisibilities = DIMENSIONS.map((_, i) => new ObservableBoolean(i === initialIndex));

  selectedDim.subscribe((idx) => {
    dimVisibilities.forEach((vis, i) => vis.setData(i === idx));
  });

  const form = new CustomForm(player, "Teleport").dropdown("Select dimension",selectedDim,dimensions).spacer();

  DIMENSIONS.forEach((dimId, i) => {
    const list = waypointList.filter((wp) => wp.dimensionId === dimId);
    const visible = dimVisibilities[i];

    if (list.length === 0) {
      form.spacer({ visible }).label("No other waypoints in this dimension.", { visible });
    } else if (list.length > 6) {
      for (let j = 0; j < list.length; j += 2) {
        const row = list.slice(j, j + 2).map((wp) => ({
          label: wp.name,
          onClick: () => {
            selected = wp;
            form.close();
          },
          options: {
            tooltip: `${wp.name} (${wp.x}, ${wp.y}, ${wp.z})`,
          },
        }));

        form.multiButtonRow(row, { visible });
      }
    } else {
      list.forEach((wp) => {
        form.button(
          wp.name,
          () => {
            selected = wp;
            form.close();
          },
          { tooltip: `${wp.x}, ${wp.y}, ${wp.z}`, visible }
        );
      });
    }

    if (list.length < 2) {
      form.spacer({ visible }).spacer({ visible });
    }

  });

  await form.show();

  if (selected) {
    await showWaypointViewForm(player, currentWaypoint, selected);
  }
}

export async function showWaypointViewForm(
  player: Player,
  currentWaypoint: Waypoint,
  targetWaypoint: Waypoint
): Promise<void> {
  const cost = getTeleportCost(currentWaypoint, targetWaypoint);
  const distance = getTeleportDistance(currentWaypoint, targetWaypoint);
  const creative = isCreativeMode(player);
  const owned = creative ? cost.amount : countPlayerItem(player, cost.itemId);
  const canAfford = creative || owned >= cost.amount;

  const isCrossDimension = currentWaypoint.dimensionId !== targetWaypoint.dimensionId;
  const dimText = formatDimensionName(targetWaypoint.dimensionId);
  const costLabel = creative
    ? "Cost: §aFree (Creative)"
    : `Cost: ${canAfford ? "§a" : "§c"}${cost.itemName} x${cost.amount} §r(Owned: ${owned})`;

  let action: "teleport" | "back" | undefined;

  const form = new CustomForm(player, targetWaypoint.name)
    .label(`Dimension: ${dimText}${isCrossDimension ? " §d(Cross-Dimension)" : ""}`)
    .label(`Coordinates: ${targetWaypoint.x}, ${targetWaypoint.y}, ${targetWaypoint.z}`);

  if (distance !== undefined) {
    form.label(`Distance: ${distance} blocks`);
  }

  form
    .divider()
    .label(costLabel)
    .spacer()
    .multiButtonRow([
      {
        label: "Back",
        onClick: () => {
          action = "back";
          form.close();
        },
      },
      {
        label: "Teleport",
        onClick: () => {
          action = "teleport";
          form.close();
        },
        options: {
          disabled: !canAfford,
          tooltip: canAfford
            ? `Teleport to ${targetWaypoint.name}`
            : `Requires ${cost.itemName} x${cost.amount}`,
        },
      },
    ]);

  await form.show();

  if (action === "teleport") {
    executeTeleport(player, currentWaypoint, targetWaypoint);
  } else if (action === "back") {
    await showWaypointsForm(player, currentWaypoint);
  }
}