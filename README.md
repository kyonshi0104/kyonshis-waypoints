# Kyonshi's Waypoints

English | [日本語](README.ja.md)

An add-on for Minecraft Bedrock Edition that adds craftable warp devices (waypoints).  
It introduces a vanilla-style teleportation system designed for post-End progression.

## Requirements

- Minecraft Bedrock Edition `1.21.120` or later
- No Experimental Features toggles required
- Supports English and Japanese

## Added Content

### Items

- **Teleport Core**
  - An intermediate crafting material used to craft the Warp Device.
  - **Recipe (Crafting Table, Shapeless)**: Eye of Ender + Stone + Netherrack + End Stone
  - Unlocked in the recipe book upon obtaining End Stone.

### Blocks

- **Warp Device**
  - A 2-block-tall placeable teleportation device. It cannot be moved by pistons or destroyed by explosions.
  - **Recipe (Crafting Table, Shaped)**:
    ```text
    [Crying Obsidian] [End Stone]     [Crying Obsidian]
    [End Stone]       [Teleport Core] [End Stone]
    [Crying Obsidian] [End Stone]     [Crying Obsidian]
    ```
  - Unlocked in the recipe book upon obtaining a Teleport Core.

## Usage

1. Place a **Warp Device** where there is 2 blocks of vertical space.
2. Interact (right-click) with an unregistered Warp Device and enter a name to register it. Once registered, a floating core appears inside the device.
3. Interact with a registered Warp Device to open the waypoint list grouped by dimension.
4. Select a destination and confirm teleportation on the detail screen.
5. Breaking either the upper or lower half drops the device and automatically removes its registration.

## Teleport Costs

No items are consumed in Creative mode.

### Same Dimension

| Distance | Required Items |
| :--- | :--- |
| Under 500 blocks | Free |
| 500 – 1,999 blocks | Ender Pearl ×1 |
| 2,000 – 3,999 blocks | Ender Pearl ×2 |
| 4,000 – 5,999 blocks | Ender Pearl ×3 |
| 6,000 – 7,999 blocks | Ender Pearl ×4 |
| 8,000+ blocks | Ender Pearl ×5 (max) |

### Cross-Dimension

Both of the following are consumed:

- Eye of Ender ×1
- One block corresponding to the destination dimension:
  - **Overworld**: Dirt
  - **Nether**: Netherrack
  - **The End**: End Stone

## Installation

1. Download the `.mcaddon` file from [Releases](https://github.com/kyonshi0104/kyonshis-waypoints/releases).
2. Open the downloaded file to import it into Minecraft.
3. Enable both the Behavior Pack and Resource Pack in your world settings.

## License

[MIT License](LICENSE)
