/**
 * The Walk - NPC Manager
 * Manages NPC spawning, dialogue, and interactions
 */

import {
  Entity,
  SimpleEntityController,
  ColliderShape,
  RigidBodyType,
  SceneUI
} from 'hytopia';
import type { Player, World, Vector3Like } from 'hytopia';
import type { NPCDefinition, NPCInstance, DialogueTopic, INPCManager } from '../types';
import { NPCS_MAP } from '../data/npcs';
import { getQuestManager } from './QuestManager';
import { getShopManager } from './ShopManager';

// NPC model URIs - using default player model for now
const NPC_MODEL_URI = 'models/players/player.gltf';

// NPC interaction range
const INTERACTION_RANGE = 3;

export class NPCManager implements INPCManager {
  private npcs: Map<string, NPCDefinition>;
  private instances: Map<string, NPCInstance> = new Map();
  private npcNameUIs: Map<string, SceneUI> = new Map();

  constructor() {
    this.npcs = new Map(NPCS_MAP);
  }

  /**
   * Spawn an NPC in the world
   */
  spawnNPC(npcId: string, world: World): NPCInstance | undefined {
    const definition = this.npcs.get(npcId);
    if (!definition) {
      console.warn(`[NPCManager] Unknown NPC: ${npcId}`);
      return undefined;
    }

    // Don't spawn duplicates
    if (this.instances.has(npcId)) {
      console.warn(`[NPCManager] NPC already spawned: ${npcId}`);
      return this.instances.get(npcId);
    }

    // Create the NPC entity
    const entity = new Entity({
      name: definition.name,
      modelUri: NPC_MODEL_URI,
      modelScale: 0.9,
      modelLoopedAnimations: ['idle'],
      tag: `npc:${npcId}`,
      rigidBodyOptions: {
        type: RigidBodyType.KINEMATIC_POSITION,
        
        colliders: [
          {
            shape: ColliderShape.CYLINDER,
            halfHeight: 0.9,
            radius: 0.4,
            isSensor: false
          },
          // Interaction sensor
          {
            shape: ColliderShape.CYLINDER,
            halfHeight: 1,
            radius: INTERACTION_RANGE,
            isSensor: true,
            tag: `npc_sensor:${npcId}`
          }
        ]
      }
    });

    // Spawn the entity
    entity.spawn(world, definition.spawnPosition);

    // Create name label UI
    const nameUI = new SceneUI({
      templateId: 'npc-name-label',
      attachedToEntity: entity,
      state: { name: definition.name, role: definition.role },
      offset: { x: 0, y: 2.2, z: 0 }
    });
    nameUI.load(world);
    this.npcNameUIs.set(npcId, nameUI);

    const instance: NPCInstance = {
      definition,
      entity,
      world
    };

    this.instances.set(npcId, instance);
    console.log(`[NPCManager] Spawned NPC: ${definition.name} at ${JSON.stringify(definition.spawnPosition)}`);

    return instance;
  }

  /**
   * Despawn an NPC from the world
   */
  despawnNPC(npcId: string): void {
    const instance = this.instances.get(npcId);
    if (!instance) return;

    // Remove name UI
    const nameUI = this.npcNameUIs.get(npcId);
    if (nameUI) {
      nameUI.unload();
      this.npcNameUIs.delete(npcId);
    }

    // Despawn entity
    instance.entity.despawn();
    this.instances.delete(npcId);

    console.log(`[NPCManager] Despawned NPC: ${npcId}`);
  }

  /**
   * Get an NPC instance
   */
  getNPC(npcId: string): NPCInstance | undefined {
    return this.instances.get(npcId);
  }

  /**
   * Get NPC definition
   */
  getNPCDefinition(npcId: string): NPCDefinition | undefined {
    return this.npcs.get(npcId);
  }

  /**
   * Get all NPCs for a region
   */
  getNPCsForRegion(regionId: string): NPCDefinition[] {
    return Array.from(this.npcs.values()).filter(npc => npc.regionId === regionId);
  }

  /**
   * Spawn all NPCs for a region
   */
  spawnRegionNPCs(regionId: string, world: World): void {
    const regionNPCs = this.getNPCsForRegion(regionId);
    for (const npc of regionNPCs) {
      this.spawnNPC(npc.id, world);
    }
    console.log(`[NPCManager] Spawned ${regionNPCs.length} NPCs for region: ${regionId}`);
  }

  /**
   * Despawn all NPCs for a region
   */
  despawnRegionNPCs(regionId: string): void {
    const regionNPCs = this.getNPCsForRegion(regionId);
    for (const npc of regionNPCs) {
      this.despawnNPC(npc.id);
    }
  }

  /**
   * Get available dialogue topics for an NPC based on player state
   */
  getAvailableDialogue(npcId: string, player: Player): DialogueTopic[] {
    const definition = this.npcs.get(npcId);
    if (!definition) return [];

    const questManager = getQuestManager();
    const available: DialogueTopic[] = [];

    for (const topic of definition.dialogueTopics) {
      if (questManager.evaluateCondition(topic.condition, player)) {
        available.push(topic);
      }
    }

    return available;
  }

  /**
   * Handle player interaction with NPC
   */
  interact(player: Player, npcId: string): void {
    const instance = this.instances.get(npcId);
    if (!instance) {
      console.warn(`[NPCManager] Cannot interact - NPC not spawned: ${npcId}`);
      return;
    }

    // Check if this NPC has a shop - if so, open it
    const definition = instance.definition;
    if (definition.shopId) {
      const shopManager = getShopManager();
      shopManager.openShop(player, npcId);
    }

    const dialogue = this.getAvailableDialogue(npcId, player);
    if (dialogue.length === 0) {
      // Default greeting if no dialogue available
      this.sendDialogueToPlayer(player, instance.definition.name, 'Peace be unto you, traveler.');
      return;
    }

    // Get the first available dialogue
    const topic = dialogue[0];
    this.sendDialogueToPlayer(player, instance.definition.name, topic.text, topic.scriptureRef);

    // Check for quest offers
    if (topic.offersQuestId) {
      const questManager = getQuestManager();
      questManager.startQuest(player, topic.offersQuestId);
    }

    // Check for talk objectives
    const questManager = getQuestManager();
    questManager.checkTalkObjective(player, npcId);
  }

  /**
   * Send dialogue to a specific player
   */
  private sendDialogueToPlayer(player: Player, npcName: string, text: string, scriptureRef?: string): void {
    // Unlock pointer so player can click dialogue buttons
    player.ui.lockPointer(false);

    // Send dialogue data to player UI
    player.ui.sendData({
      type: 'SHOW_DIALOGUE',
      data: {
        npcName,
        text,
        scriptureRef
      }
    });

    console.log(`[NPCManager] ${npcName} to ${player.username}: "${text}"`);
  }

  /**
   * Make NPC face a position (useful for facing players)
   */
  facePosition(npcId: string, targetPosition: Vector3Like): void {
    const instance = this.instances.get(npcId);
    if (!instance) return;

    const controller = instance.entity.controller as SimpleEntityController;
    if (controller && typeof controller.face === 'function') {
      controller.face(targetPosition, 5);
    }
  }

  /**
   * Check if player is in range to interact with NPC
   */
  isPlayerInRange(player: Player, npcId: string): boolean {
    const instance = this.instances.get(npcId);
    if (!instance) return false;

    // Get player entity position
    const playerEntities = instance.world.entityManager.getPlayerEntitiesByPlayer(player);
    if (playerEntities.length === 0) return false;

    const playerPos = playerEntities[0].position;
    const npcPos = instance.entity.position;

    const dx = playerPos.x - npcPos.x;
    const dy = playerPos.y - npcPos.y;
    const dz = playerPos.z - npcPos.z;
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    return distance <= INTERACTION_RANGE;
  }

  /**
   * Find nearest NPC to player within interaction range
   */
  findNearestInteractableNPC(player: Player, world: World): string | null {
    const playerEntities = world.entityManager.getPlayerEntitiesByPlayer(player);
    if (playerEntities.length === 0) return null;

    const playerPos = playerEntities[0].position;
    let nearestNPC: string | null = null;
    let nearestDistance = INTERACTION_RANGE;

    for (const [npcId, instance] of this.instances) {
      if (instance.world !== world) continue;

      const npcPos = instance.entity.position;
      const dx = playerPos.x - npcPos.x;
      const dy = playerPos.y - npcPos.y;
      const dz = playerPos.z - npcPos.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestNPC = npcId;
      }
    }

    return nearestNPC;
  }

  /**
   * Get all spawned NPC instances
   */
  getAllSpawnedNPCs(): NPCInstance[] {
    return Array.from(this.instances.values());
  }
}

// Singleton instance
let npcManagerInstance: NPCManager | null = null;

export function getNPCManager(): NPCManager {
  if (!npcManagerInstance) {
    npcManagerInstance = new NPCManager();
  }
  return npcManagerInstance;
}
