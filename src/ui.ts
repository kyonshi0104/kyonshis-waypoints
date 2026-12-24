import {
  ButtonOptions,
  CustomForm,
  ObservableBoolean,
  ObservableNumber,
  ObservableString,
  UIRawMessage,
} from "@minecraft/server-ui";
import { Player } from "@minecraft/server";
import { DIMENSION_LANG_KEYS, DIMENSIONS } from "./constants";
import { getWaypoints } from "./storage";
import {
  canAffordCosts,
  countPlayerItem,
  executeTeleport,
  getTeleportCosts,
  getTeleportDistance,
  isCreativeMode,
} from "./teleport";
import { Waypoint } from "./types";

function getDimensionLabel(dimensionId: string): UIRawMessage {
  const key = DIMENSION_LANG_KEYS[dimensionId];
  return key ? { translate: key } : { text: dimensionId };
}

export async function showWaypointRegisterForm(
  player: Player,
  saveHandler: (name: string) => void
): Promise<void> {
  const waypointName = new ObservableString("", { clientWritable: true });
  const isButtonDisabled = new ObservableBoolean(true);
  const buttonOption: ButtonOptions = { disabled: isButtonDisabled };

  waypointName.subscribe((value) => {
    isButtonDisabled.setData(value.trim().length === 0);
  });

  const form = new CustomForm(player, { translate: "kyonshi_wp.ui.register.title" })
    .textField({ translate: "kyonshi_wp.ui.register.name_label" }, waypointName)
    .spacer()
    .spacer()
    .button(
      { translate: "kyonshi_wp.ui.register.submit" },
      () => {
        saveHandler(waypointName.getData().trim());
        form.close();
      },
      buttonOption
    );

  await form.show();
}

export async function showWaypointsForm(player: Player, currentWaypoint: Waypoint): Promise<void> {
  const waypointList = getWaypoints().filter((wp) => wp.id !== currentWaypoint.id);
  const dimensionItems = DIMENSIONS.map((dimId, index) => ({
    label: getDimensionLabel(dimId),
    value: index,
  }));

  let selected: Waypoint | undefined;

  const initialIndex = Math.max(
    0,
    DIMENSIONS.indexOf(currentWaypoint.dimensionId as (typeof DIMENSIONS)[number])
  );
  const selectedDim = new ObservableNumber(initialIndex, { clientWritable: true });
  const dimVisibilities = DIMENSIONS.map((_, i) => new ObservableBoolean(i === initialIndex));

  selectedDim.subscribe((idx) => {
    dimVisibilities.forEach((vis, i) => vis.setData(i === idx));
  });

  const form = new CustomForm(player, { translate: "kyonshi_wp.ui.list.title" })
    .dropdown({ translate: "kyonshi_wp.ui.list.select_dim" }, selectedDim, dimensionItems)
    .spacer();

  DIMENSIONS.forEach((dimId, i) => {
    const list = waypointList.filter((wp) => wp.dimensionId === dimId);
    const visible = dimVisibilities[i];

    if (list.length === 0) {
      form
        .spacer({ visible })
        .label({ translate: "kyonshi_wp.ui.list.empty" }, { visible });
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
  const costs = getTeleportCosts(currentWaypoint, targetWaypoint);
  const distance = getTeleportDistance(currentWaypoint, targetWaypoint);
  const creative = isCreativeMode(player);
  const canAfford = canAffordCosts(player, costs);

  const isCrossDimension = currentWaypoint.dimensionId !== targetWaypoint.dimensionId;
  const dimLabel: UIRawMessage = {
    translate: isCrossDimension
      ? "kyonshi_wp.ui.view.dimension_cross"
      : "kyonshi_wp.ui.view.dimension",
    with: { rawtext: [getDimensionLabel(targetWaypoint.dimensionId)] },
  };

  const teleportTooltip: UIRawMessage = canAfford
    ? { translate: "kyonshi_wp.ui.view.tooltip_ok", with: [targetWaypoint.name] }
    : { translate: "kyonshi_wp.ui.view.tooltip_lack" };

  let action: "teleport" | "back" | undefined;

  const form = new CustomForm(player, targetWaypoint.name)
    .label(dimLabel)
    .label({
      translate: "kyonshi_wp.ui.view.coordinates",
      with: [String(targetWaypoint.x), String(targetWaypoint.y), String(targetWaypoint.z)],
    });

  if (distance !== undefined) {
    form.label({
      translate: "kyonshi_wp.ui.view.distance",
      with: [String(distance)],
    });
  }

  form.divider();

  if (creative) {
    form.label({ translate: "kyonshi_wp.ui.view.cost_free" });
  } else if (costs.length === 0) {
    form.label({ translate: "kyonshi_wp.ui.view.cost_free_short" });
  } else {
    form.label({ translate: "kyonshi_wp.ui.view.cost_header" });
    for (const c of costs) {
      const owned = countPlayerItem(player, c.itemId);
      const ok = owned >= c.amount;
      form.label({
        translate: ok ? "kyonshi_wp.ui.view.cost_item_ok" : "kyonshi_wp.ui.view.cost_item_lack",
        with: {
          rawtext: [
            { translate: c.itemLangKey },
            { text: String(c.amount) },
            { text: String(owned) },
          ],
        },
      });
    }
  }

  form
    .spacer()
    .multiButtonRow([
      {
        label: { translate: "kyonshi_wp.ui.view.back" },
        onClick: () => {
          action = "back";
          form.close();
        },
      },
      {
        label: { translate: "kyonshi_wp.ui.view.teleport" },
        onClick: () => {
          action = "teleport";
          form.close();
        },
        options: {
          disabled: !canAfford,
          tooltip: teleportTooltip,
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
