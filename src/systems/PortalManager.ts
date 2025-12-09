/**
 * The Walk - Portal Manager
 * Manages portals and region travel
 */

import {
  Entity,
  ColliderShape,
  RigidBodyType,
  SceneUI,
  EntityEvent
} from 'hytopia';
import type { Player, World, Vector3Like } from 'hytopia';
import type { PortalDefinition, RegionDefinition, IPortalManager } from '../types';
import { REGIONS_MAP, PORTAL_STYLE } from '../data/regions';
import { getPlayerStateManager } from './PlayerStateManager';
import { getQuestManager } from './QuestManager';

export class PortalManager implements IPortalManager {
  private regions: Map<string, RegionDefinition>;
  private portalEntities: Map<string, Entity> = new Map();
  private portalLabels: Map<string, SceneUI> = new Map();
  private worlds: Map<string, World> = new Map();

  constructor() {
    this.regions = new Map(REGIONS_MAP);
  }

  /**
   * Register a world for a region
   */
  registerWorld(regionId: string, world: World): void {
    this.worlds.set(regionId, world);
    console.log(`[PortalManager] Registered world for region: ${regionId}`);
  }

  /**
   * Get world for a region
   */
  getWorld(regionId: string): World | undefined {
    return this.worlds.get(regionId);
  }

  /**
   * Get a region definition
   */
  getRegion(regionId: string): RegionDefinition | undefined {
    return this.regions.get(regionId);
  }

  /**
   * Get all regions
   */
  getAllRegions(): RegionDefinition[] {
    return Array.from(this.regions.values());
  }

  /**
   * Create a portal entity in the world
   */
  createPortal(portal: PortalDefinition, world: World): Entity {
    const portalId = `portal_${portal.id}`;

    // Create portal entity with sensor collider
    const entity = new Entity({
      name: portal.label,
      blockTextureUri: 'blocks/stone_bricks',
      blockHalfExtents: {
        x: PORTAL_STYLE.portalDimensions.width / 2,
        y: PORTAL_STYLE.portalDimensions.height / 2,
        z: 0.5
      },
      tag: `portal:${portal.targetRegionId}`,
      rigidBodyOptions: {
        type: RigidBodyType.FIXED,
        colliders: [
          // Visual block
          {
            shape: ColliderShape.BLOCK,
            halfExtents: {
              x: PORTAL_STYLE.portalDimensions.width / 2,
              y: PORTAL_STYLE.portalDimensions.height / 2,
              z: 0.5
            },
            isSensor: false
          },
          // Teleport trigger zone
          {
            shape: ColliderShape.BLOCK,
            halfExtents: {
              x: PORTAL_STYLE.portalDimensions.width / 2 + 1,
              y: PORTAL_STYLE.portalDimensions.height / 2,
              z: 2
            },
            isSensor: true,
            tag: `portal_sensor:${portal.targetRegionId}`
          }
        ]
      }
    });

    entity.spawn(world, {
      x: portal.position.x,
      y: portal.position.y + PORTAL_STYLE.portalDimensions.height / 2,
      z: portal.position.z
    });

    this.portalEntities.set(portalId, entity);

    // Create portal label
    const label = new SceneUI({
      templateId: 'portal-label',
      attachedToEntity: entity,
      state: { label: portal.label },
      offset: { x: 0, y: PORTAL_STYLE.portalDimensions.height / 2 + 0.5, z: 0 }
    });
    label.load(world);
    this.portalLabels.set(portalId, label);

    console.log(`[PortalManager] Created portal: ${portal.label} -> ${portal.targetRegionId}`);

    return entity;
  }

  /**
   * Create all portals for a region
   */
  createRegionPortals(regionId: string, world: World): void {
    const region = this.getRegion(regionId);
    if (!region) {
      console.warn(`[PortalManager] Unknown region: ${regionId}`);
      return;
    }

    // Create outgoing portals
    if (region.portals) {
      for (const portal of region.portals) {
        this.createPortal(portal, world);
      }
    }

    // Create return portal
    if (region.returnPortal) {
      this.createPortal(region.returnPortal, world);
    }
  }

  /**
   * Teleport a player to a different region
   */
  teleportPlayer(player: Player, targetRegionId: string): void {
    const targetRegion = this.getRegion(targetRegionId);
    if (!targetRegion) {
      console.warn(`[PortalManager] Unknown target region: ${targetRegionId}`);
      return;
    }

    const targetWorld = this.getWorld(targetRegionId);
    if (!targetWorld) {
      console.warn(`[PortalManager] No world registered for region: ${targetRegionId}`);
      // For single-world setup, just teleport within the same world
      this.teleportWithinWorld(player, targetRegion.spawnPoint);
      return;
    }

    // Update player state
    const stateManager = getPlayerStateManager();
    const previousRegion = stateManager.getCurrentRegion(player);
    stateManager.setCurrentRegion(player, targetRegionId);

    // Notify quest system
    const questManager = getQuestManager();
    questManager.checkTravelObjective(player, targetRegionId, targetRegion.spawnPoint);

    console.log(`[PortalManager] Teleporting ${player.username} from ${previousRegion} to ${targetRegionId}`);

    // Send teleport event to player
    player.ui.sendData({
      type: 'REGION_CHANGE',
      data: {
        fromRegion: previousRegion,
        toRegion: targetRegionId,
        regionName: targetRegion.name
      }
    });

    // Teleport the player entity
    this.teleportWithinWorld(player, targetRegion.spawnPoint);
  }

  /**
   * Teleport player within the same world
   */
  private teleportWithinWorld(player: Player, position: Vector3Like): void {
    // Find all player entities for this player
    for (const [regionId, world] of this.worlds) {
      const entities = world.entityManager.getPlayerEntitiesByPlayer(player);
      for (const entity of entities) {
        entity.setPosition(position);
        console.log(`[PortalManager] Teleported player entity to ${JSON.stringify(position)}`);
        return;
      }
    }
  }

  /**
   * Handle portal collision (called from entity collision events)
   */
  handlePortalCollision(player: Player, portalTag: string): void {
    // Extract target region from tag (format: "portal_sensor:RegionId")
    const match = portalTag.match(/^portal_sensor:(.+)$/);
    if (!match) return;

    const targetRegionId = match[1];
    this.teleportPlayer(player, targetRegionId);
  }

  /**
   * Get the spawn point for a region
   */
  getRegionSpawnPoint(regionId: string): Vector3Like | undefined {
    const region = this.getRegion(regionId);
    return region?.spawnPoint;
  }

  /**
   * Check if a position is near a portal
   */
  isNearPortal(position: Vector3Like, regionId: string): PortalDefinition | null {
    const region = this.getRegion(regionId);
    if (!region) return null;

    const allPortals = [...(region.portals || [])];
    if (region.returnPortal) {
      allPortals.push(region.returnPortal);
    }

    for (const portal of allPortals) {
      const dx = position.x - portal.position.x;
      const dz = position.z - portal.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance <= PORTAL_STYLE.crowdBufferRadius) {
        return portal;
      }
    }

    return null;
  }

  /**
   * Get all portals in a region
   */
  getRegionPortals(regionId: string): PortalDefinition[] {
    const region = this.getRegion(regionId);
    if (!region) return [];

    const portals = [...(region.portals || [])];
    if (region.returnPortal) {
      portals.push(region.returnPortal);
    }

    return portals;
  }

  /**
   * Destroy portal entity
   */
  destroyPortal(portalId: string): void {
    const entity = this.portalEntities.get(portalId);
    if (entity) {
      entity.despawn();
      this.portalEntities.delete(portalId);
    }

    const label = this.portalLabels.get(portalId);
    if (label) {
      label.unload();
      this.portalLabels.delete(portalId);
    }
  }

  /**
   * Destroy all portals in a region
   */
  destroyRegionPortals(regionId: string): void {
    const region = this.getRegion(regionId);
    if (!region) return;

    const allPortals = [...(region.portals || [])];
    if (region.returnPortal) {
      allPortals.push(region.returnPortal);
    }

    for (const portal of allPortals) {
      this.destroyPortal(`portal_${portal.id}`);
    }
  }
}

// Singleton instance
let portalManagerInstance: PortalManager | null = null;

export function getPortalManager(): PortalManager {
  if (!portalManagerInstance) {
    portalManagerInstance = new PortalManager();
  }
  return portalManagerInstance;
}
