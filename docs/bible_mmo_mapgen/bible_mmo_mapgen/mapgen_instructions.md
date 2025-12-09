# Map Generation Instructions (Hytopia - Journeys With Jesus)

Claude Code should read region mapgen JSON files and generate 256×256 maps using these rules:

## Terrain
- Use layered noise for hills.
- Flatten terrain inside village cores.
- Sculpt shorelines using cosine falloff.

## Structures
- Use architecture_styleguide.md for building templates.
- Place buildings inside designated district bounds.
- Anchor structures at specified coordinates.

## Roads
- Connect all major structures with packed-dirt paths.
- Use simple A* road carving or spline-based path smoothing.

## Portals
- Use portals_template.json.
- Provide crowd buffer zone radius.

## NPC Placement
- Read NPC anchor positions from region JSON when provided.
