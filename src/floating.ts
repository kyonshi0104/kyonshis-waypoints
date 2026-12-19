import { world } from "@minecraft/server";

const FLOATING_ENTITY_ID = "kyonshi_wp:waypoint_floating";

export function ensureFloatingEntity(dimensionId: string, x: number, y: number, z: number): void {
  const dimension = world.getDimension(dimensionId);
  const center = { x: x + 0.5, y, z: z + 0.5 };

  const existing = dimension.getEntities({
    type: FLOATING_ENTITY_ID,
    location: center,
    maxDistance: 0.5,
  });

  if (existing.length === 0) {
    dimension.spawnEntity(FLOATING_ENTITY_ID, center);
  }
}

export function removeFloatingEntity(dimensionId: string, x: number, y: number, z: number): void {
  const dimension = world.getDimension(dimensionId);
  const center = { x: x + 0.5, y, z: z + 0.5 };

  const entities = dimension.getEntities({
    type: FLOATING_ENTITY_ID,
    location: center,
    maxDistance: 0.8,
  });

  for (const entity of entities) {
    entity.remove();
  }
}
