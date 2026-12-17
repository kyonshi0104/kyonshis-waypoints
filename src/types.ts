export interface Waypoint {
  id: string;
  name: string;
  dimensionId: string; // "minecraft:overworld" | "minecraft:nether" | "minecraft:the_end"
  x: number;
  y: number;
  z: number;
}