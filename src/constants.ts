export const WAYPOINT_BLOCK_ID = "kyonshi_wp:waypoint";
export const FLOATING_ENTITY_ID = "kyonshi_wp:waypoint_floating";
export const PART_STATE_KEY = "kyonshi_wp:part";
export const STORAGE_KEY = "kyonshi_wp:waypoints";

export const DIMENSIONS = [
  "minecraft:overworld",
  "minecraft:nether",
  "minecraft:the_end",
] as const;

export const DIMENSION_LANG_KEYS: Record<string, string> = {
  "minecraft:overworld": "kyonshi_wp.dim.overworld",
  "minecraft:nether": "kyonshi_wp.dim.nether",
  "minecraft:the_end": "kyonshi_wp.dim.the_end",
};
