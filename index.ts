/**
 * The Walk - Journeys With Jesus
 * A Bible-based MMORPG built with HYTOPIA SDK
 *
 * Experience the life and times of Jesus Christ in an immersive
 * voxel world. Travel through biblical locations, meet historical
 * figures, complete quests, and witness miraculous events.
 */

import {
  startServer,
  Audio,
  DefaultPlayerEntity,
  PlayerEntity,
  PlayerEvent,
  PlayerUIEvent,
  PlayerCameraMode,
  World,
  Player,
  Entity,
  EntityEvent,
  ColliderShape,
  RigidBodyType,
  SceneUI,
} from 'hytopia';

// Import custom player entity
import GamePlayerEntity from './src/entities/GamePlayerEntity';

// Import map files
import mainhubMap from './assets/maps/mainhub.json' with { type: 'json' };
import nazarethMap from './assets/maps/nazareth.json' with { type: 'json' };
import canaMap from './assets/maps/cana.json' with { type: 'json' };
import seaofgalileeMap from './assets/maps/seaofgalilee.json' with { type: 'json' };
import bethlehemMap from './assets/maps/bethlehem.json' with { type: 'json' };

// Import game systems
import { getItemManager } from './src/systems/ItemManager';
import { getInventoryManager } from './src/systems/InventoryManager';
import { getPlayerStateManager } from './src/systems/PlayerStateManager';
import { getQuestManager } from './src/systems/QuestManager';
import { getNPCManager } from './src/systems/NPCManager';
import { getPortalManager } from './src/systems/PortalManager';
import { getCraftingManager } from './src/systems/CraftingManager';
import { getShopManager } from './src/systems/ShopManager';

// Import data
import { NPCS } from './src/data/npcs';
import { QUESTS } from './src/data/quests';
import { REGIONS, PORTAL_STYLE } from './src/data/regions';

// Map lookup by region ID
const REGION_MAPS: Record<string, any> = {
  'MainHub': mainhubMap,
  'Nazareth': nazarethMap,
  'Cana': canaMap,
  'SeaOfGalilee': seaofgalileeMap,
  'Bethlehem': bethlehemMap
};

// Player entity tracking per world
const playerEntities = new Map<string, GamePlayerEntity>();

// Portal entities for collision detection
const portalEntities = new Map<string, { entity: Entity; targetRegion: string }>();

/**
 * Initialize all game systems
 */
function initializeGameSystems(world: World): void {
  const itemManager = getItemManager();
  const inventoryManager = getInventoryManager();
  const playerStateManager = getPlayerStateManager();
  const questManager = getQuestManager();
  const npcManager = getNPCManager();
  const portalManager = getPortalManager();
  const craftingManager = getCraftingManager();

  portalManager.registerWorld('MainHub', world);

  console.log('[The Walk] Game systems initialized');
  console.log(`[The Walk] Loaded ${itemManager.getAllItems().length} items`);
  console.log(`[The Walk] Loaded ${NPCS.length} NPCs`);
  console.log(`[The Walk] Loaded ${QUESTS.length} quests`);
  console.log(`[The Walk] Loaded ${REGIONS.length} regions`);
}

/**
 * Create a portal entity with collision detection
 */
function createPortalEntity(
  world: World,
  portalId: string,
  position: { x: number; y: number; z: number },
  targetRegion: string,
  label: string
): Entity {
  const portal = new Entity({
    name: `Portal to ${label}`,
    blockTextureUri: 'blocks/blue-concrete.png',
    blockHalfExtents: {
      x: PORTAL_STYLE.portalDimensions.width / 2,
      y: PORTAL_STYLE.portalDimensions.height / 2,
      z: 0.5
    },
    rigidBodyOptions: {
      type: RigidBodyType.FIXED,
      colliders: [
        {
          shape: ColliderShape.BLOCK,
          halfExtents: {
            x: PORTAL_STYLE.portalDimensions.width / 2 + 0.5,
            y: PORTAL_STYLE.portalDimensions.height / 2,
            z: 1.5
          },
          isSensor: true
        }
      ]
    }
  });

  portal.spawn(world, {
    x: position.x,
    y: position.y + PORTAL_STYLE.portalDimensions.height / 2,
    z: position.z
  });

  // Create floating label
  const labelUI = new SceneUI({
    templateId: 'portal-label',
    attachedToEntity: portal,
    state: { label: label },
    offset: { x: 0, y: PORTAL_STYLE.portalDimensions.height / 2 + 1, z: 0 }
  });
  labelUI.load(world);

  // Track portal for collision detection
  portalEntities.set(portalId, { entity: portal, targetRegion });

  // Handle collision events for teleportation
  portal.on(EntityEvent.ENTITY_COLLISION, ({ otherEntity, started }) => {
    if (!started) return;

    // Check if it's a player entity using instanceof
    if (!(otherEntity instanceof PlayerEntity)) return;

    const player = otherEntity.player;
    console.log(`[Portal] Player ${player.username} entered portal to ${targetRegion}`);
    teleportPlayerToRegion(player, world, targetRegion);
  });

  console.log(`[Portal] Created portal: ${label} -> ${targetRegion} at (${position.x}, ${position.y}, ${position.z})`);
  return portal;
}

/**
 * Create all portals for a region
 */
function createRegionPortals(world: World, regionId: string): void {
  const region = REGIONS.find(r => r.id === regionId);
  if (!region) return;

  // Create outgoing portals
  if (region.portals) {
    region.portals.forEach(portal => {
      createPortalEntity(
        world,
        portal.id,
        portal.position,
        portal.targetRegionId,
        portal.label
      );
    });
  }

  // Create return portal
  if (region.returnPortal) {
    createPortalEntity(
      world,
      region.returnPortal.id,
      region.returnPortal.position,
      region.returnPortal.targetRegionId,
      region.returnPortal.label
    );
  }
}

/**
 * Spawn NPCs for the current region
 */
function spawnRegionNPCs(world: World, regionId: string): void {
  const npcManager = getNPCManager();
  const regionNPCs = NPCS.filter(npc => npc.regionId === regionId);

  regionNPCs.forEach(npc => {
    npcManager.spawnNPC(npc.id, world);
  });

  console.log(`[The Walk] Spawned ${regionNPCs.length} NPCs for region: ${regionId}`);
}

/**
 * Teleport player to a different region
 */
function teleportPlayerToRegion(player: Player, currentWorld: World, targetRegionId: string): void {
  const playerStateManager = getPlayerStateManager();
  const questManager = getQuestManager();
  const region = REGIONS.find(r => r.id === targetRegionId);

  if (!region) {
    console.warn(`[Teleport] Unknown region: ${targetRegionId}`);
    return;
  }

  // Get the map for the target region
  const targetMap = REGION_MAPS[targetRegionId];
  if (!targetMap) {
    console.warn(`[Teleport] No map found for region: ${targetRegionId}`);
    return;
  }

  // Update player's current region
  playerStateManager.setCurrentRegion(player, targetRegionId);

  // Check quest travel objectives
  questManager.checkTravelObjective(player, targetRegionId, region.spawnPoint);

  // Reload the world with the new map
  currentWorld.loadMap(targetMap);

  // Recreate portals and NPCs for new region
  // Clear existing portal entities first
  portalEntities.forEach(({ entity }) => entity.despawn());
  portalEntities.clear();

  createRegionPortals(currentWorld, targetRegionId);

  // Despawn old NPCs and spawn new ones
  const npcManager = getNPCManager();
  npcManager.getAllSpawnedNPCs().forEach(npc => {
    npcManager.despawnNPC(npc.definition.id);
  });
  spawnRegionNPCs(currentWorld, targetRegionId);

  // Teleport all player entities to the spawn point
  setTimeout(() => {
    currentWorld.entityManager.getPlayerEntitiesByPlayer(player).forEach(entity => {
      entity.setPosition(region.spawnPoint);
    });

    // Notify UI
    player.ui.sendData({
      type: 'REGION_CHANGE',
      regionId: targetRegionId,
      regionName: region.name
    });

    player.ui.sendData({
      type: 'NOTIFICATION',
      message: `Arrived in ${region.name}`,
      notificationType: 'info'
    });

    console.log(`[Teleport] Player ${player.username} teleported to ${region.name}`);
  }, 500);
}

/**
 * Send player state to UI
 */
function syncPlayerUI(player: Player): void {
  const playerStateManager = getPlayerStateManager();
  const inventoryManager = getInventoryManager();
  const questManager = getQuestManager();
  const state = playerStateManager.getState(player);

  if (!state) return;

  player.ui.sendData({
    type: 'STATS_UPDATE',
    stats: state.stats
  });

  const inventory = inventoryManager.getInventory(player);
  player.ui.sendData({
    type: 'INVENTORY_UPDATE',
    inventory: inventory
  });

  const activeQuests = questManager.getActiveQuests(player);
  player.ui.sendData({
    type: 'QUESTS_UPDATE',
    quests: activeQuests
  });
}

/**
 * Handle UI events from player
 */
function setupUIHandlers(world: World, player: Player): void {
  const inventoryManager = getInventoryManager();
  const questManager = getQuestManager();
  const npcManager = getNPCManager();
  const craftingManager = getCraftingManager();
  const playerStateManager = getPlayerStateManager();
  const itemManager = getItemManager();
  const shopManager = getShopManager();

  player.ui.on(PlayerUIEvent.DATA, (data: { type: string; payload?: any }) => {
    const { type, payload } = data;

    switch (type) {
      case 'INTERACT': {
        // This handles mobile touch interactions only
        // Desktop keyboard (E key) is handled by GamePlayerEntity
        const nearestNPC = npcManager.findNearestInteractableNPC(player, world);
        if (nearestNPC) {
          npcManager.interact(player, nearestNPC);
          syncPlayerUI(player);
        }
        break;
      }

      case 'USE_ITEM': {
        const { itemId } = payload || {};
        if (itemId) {
          const hungerRestored = inventoryManager.useItem(player, itemId);
          if (hungerRestored > 0) {
            playerStateManager.modifyHunger(player, hungerRestored);
            const item = itemManager.getItem(itemId);
            player.ui.sendData({
              type: 'NOTIFICATION',
              message: `Consumed ${item?.name || itemId}`,
              notificationType: 'success'
            });
          }
          syncPlayerUI(player);
        }
        break;
      }

      case 'REQUEST_INVENTORY': {
        const inventory = inventoryManager.getInventory(player);
        player.ui.sendData({
          type: 'INVENTORY_UPDATE',
          inventory: inventory
        });
        break;
      }

      case 'REQUEST_QUESTS': {
        const activeQuests = questManager.getActiveQuests(player);
        player.ui.sendData({
          type: 'QUESTS_UPDATE',
          quests: activeQuests
        });
        break;
      }

      case 'REQUEST_RECIPES': {
        const recipes = craftingManager.getAllRecipes().map(recipe =>
          craftingManager.getRecipeForUI(recipe.id, player)
        );
        player.ui.sendData({
          type: 'RECIPES_UPDATE',
          recipes: recipes
        });
        break;
      }

      case 'CRAFT': {
        const { recipeId } = payload || {};
        if (recipeId) {
          const success = craftingManager.craft(player, recipeId);
          if (success) {
            syncPlayerUI(player);
          }
        }
        break;
      }

      case 'SHOP_BUY': {
        const { shopId, itemId, amount } = payload || {};
        if (shopId && itemId) {
          const success = shopManager.purchase(player, shopId, itemId, amount || 1);
          if (success) {
            // Re-open shop with updated data
            const npcManager = getNPCManager();
            const shop = shopManager.getShop(shopId);
            if (shop) {
              shopManager.openShop(player, shop.npcId);
            }
            syncPlayerUI(player);
          }
        }
        break;
      }

      case 'LOCK_POINTER': {
        // Lock pointer for camera control (when closing UI panels)
        player.ui.lockPointer(true);
        break;
      }

      case 'UNLOCK_POINTER': {
        // Unlock pointer so player can click UI elements
        player.ui.lockPointer(false);
        break;
      }
    }
  });
}

/**
 * Register chat commands
 */
function registerCommands(world: World): void {
  const itemManager = getItemManager();
  const inventoryManager = getInventoryManager();
  const playerStateManager = getPlayerStateManager();
  const questManager = getQuestManager();

  world.chatManager.registerCommand('/give', (player, args: string[]) => {
    const itemId = args[0];
    const amount = parseInt(args[1]) || 1;

    if (!itemId) {
      world.chatManager.sendPlayerMessage(player, 'Usage: /give <itemId> [amount]', 'FF0000');
      return;
    }

    const item = itemManager.getItem(itemId);
    if (!item) {
      world.chatManager.sendPlayerMessage(player, `Unknown item: ${itemId}`, 'FF0000');
      return;
    }

    const success = inventoryManager.addItem(player, itemId, amount);
    if (success) {
      world.chatManager.sendPlayerMessage(player, `Gave ${amount}x ${item.name}`, '00FF00');
      syncPlayerUI(player);
    } else {
      world.chatManager.sendPlayerMessage(player, 'Inventory full!', 'FF0000');
    }
  });

  world.chatManager.registerCommand('/quest', (player, args: string[]) => {
    const questId = args.join(' ').trim();
    if (!questId) {
      world.chatManager.sendPlayerMessage(player, 'Usage: /quest <questId>', 'FF0000');
      return;
    }

    const success = questManager.startQuest(player, questId);
    world.chatManager.sendPlayerMessage(
      player,
      success ? `Started quest: ${questId}` : `Failed to start quest: ${questId}`,
      success ? '00FF00' : 'FF0000'
    );
    if (success) syncPlayerUI(player);
  });

  world.chatManager.registerCommand('/heal', (player) => {
    playerStateManager.modifyHealth(player, 100);
    playerStateManager.modifyHunger(player, 100);
    world.chatManager.sendPlayerMessage(player, 'Fully healed!', '00FF00');
    syncPlayerUI(player);
  });

  world.chatManager.registerCommand('/xp', (player, args: string[]) => {
    const amount = parseInt(args[0]) || 100;
    playerStateManager.addXP(player, amount);
    world.chatManager.sendPlayerMessage(player, `Added ${amount} XP`, '00FF00');
    syncPlayerUI(player);
  });

  world.chatManager.registerCommand('/save', (player) => {
    playerStateManager.saveState(player);
    world.chatManager.sendPlayerMessage(player, 'Progress saved!', '00FF00');
  });

  world.chatManager.registerCommand('/tp', (player, args: string[]) => {
    const regionId = args[0];
    if (!regionId) {
      world.chatManager.sendPlayerMessage(player, 'Usage: /tp <regionId>', 'FF0000');
      world.chatManager.sendPlayerMessage(player, 'Regions: MainHub, Nazareth, Cana, SeaOfGalilee, Bethlehem', 'AAAAAA');
      return;
    }

    const region = REGIONS.find(r => r.id.toLowerCase() === regionId.toLowerCase());
    if (!region) {
      world.chatManager.sendPlayerMessage(player, `Unknown region: ${regionId}`, 'FF0000');
      return;
    }

    teleportPlayerToRegion(player, world, region.id);
    world.chatManager.sendPlayerMessage(player, `Teleporting to ${region.name}...`, '00FF00');
  });

  world.chatManager.registerCommand('/rocket', player => {
    world.entityManager.getPlayerEntitiesByPlayer(player).forEach(entity => {
      entity.applyImpulse({ x: 0, y: 20, z: 0 });
    });
  });

  world.chatManager.registerCommand('/items', (player) => {
    const items = itemManager.getAllItems();
    world.chatManager.sendPlayerMessage(player, '--- Available Items ---', 'FFFF00');
    items.forEach(item => {
      world.chatManager.sendPlayerMessage(player, `  ${item.id}: ${item.name}`, 'FFFFFF');
    });
  });

  world.chatManager.registerCommand('/quests', (player) => {
    world.chatManager.sendPlayerMessage(player, '--- Available Quests ---', 'FFFF00');
    QUESTS.forEach(quest => {
      world.chatManager.sendPlayerMessage(player, `  ${quest.id}: ${quest.title}`, 'FFFFFF');
    });
  });

  world.chatManager.registerCommand('/regions', (player) => {
    world.chatManager.sendPlayerMessage(player, '--- Available Regions ---', 'FFFF00');
    REGIONS.forEach(region => {
      world.chatManager.sendPlayerMessage(player, `  ${region.id}: ${region.name}`, 'FFFFFF');
    });
  });
}

/**
 * Main server entry point
 */
startServer(world => {
  // Initialize all game systems
  initializeGameSystems(world);

  // Load the MainHub map
  world.loadMap(mainhubMap);

  // Create portals for MainHub
  createRegionPortals(world, 'MainHub');

  // Register commands
  registerCommands(world);

  /**
   * Handle player joining the game
   */
  world.on(PlayerEvent.JOINED_WORLD, async ({ player }) => {
    const playerStateManager = getPlayerStateManager();
    const questManager = getQuestManager();

    // Load or create player state
    await playerStateManager.loadState(player);
    const state = playerStateManager.getState(player);

    // Create player entity with custom input handling for E key
    const playerEntity = new GamePlayerEntity(player);

    // Get spawn position from current region
    const currentRegion = state?.currentRegion || 'MainHub';
    const region = REGIONS.find(r => r.id === currentRegion);
    const spawnPos = region?.spawnPoint || { x: 128, y: 10, z: 128 };

    // If player is not in MainHub, load their region
    if (currentRegion !== 'MainHub') {
      const targetMap = REGION_MAPS[currentRegion];
      if (targetMap) {
        world.loadMap(targetMap);
        portalEntities.forEach(({ entity }) => entity.despawn());
        portalEntities.clear();
        createRegionPortals(world, currentRegion);
        spawnRegionNPCs(world, currentRegion);
      }
    }

    playerEntity.spawn(world, spawnPos);
    playerEntities.set(player.id, playerEntity);

    // Setup camera - attach to player entity and set to third person mode
    player.camera.setAttachedToEntity(playerEntity);
    player.camera.setMode(PlayerCameraMode.THIRD_PERSON);
    player.camera.setOffset({ x: 0, y: 2, z: 0 });
    player.camera.setZoom(1.2);

    // Load UI
    player.ui.load('ui/index.html');

    // Setup UI event handlers
    setupUIHandlers(world, player);

    // Sync initial state after UI loads
    setTimeout(() => {
      syncPlayerUI(player);

      player.ui.sendData({
        type: 'NOTIFICATION',
        message: 'Welcome to The Walk - Journeys With Jesus!',
        notificationType: 'info'
      });

      // Start first quest if none active
      const activeQuests = questManager.getActiveQuests(player);
      if (activeQuests.length === 0) {
        questManager.startQuest(player, 'meet_jesus_nazareth');
        syncPlayerUI(player);
      }
    }, 1000);

    // Welcome messages
    world.chatManager.sendPlayerMessage(player, 'Welcome to The Walk - Journeys With Jesus!', '00FF00');
    world.chatManager.sendPlayerMessage(player, 'Press I for Inventory, J for Quests, C for Crafting', 'FFFF00');
    world.chatManager.sendPlayerMessage(player, 'Press E near NPCs to interact', 'FFFF00');
    world.chatManager.sendPlayerMessage(player, 'Walk into portals to travel between regions', 'FFFF00');
    world.chatManager.sendPlayerMessage(player, 'Type /tp <region> to teleport (debug)', 'AAAAAA');
  });

  /**
   * Handle player leaving the game
   */
  world.on(PlayerEvent.LEFT_WORLD, async ({ player }) => {
    const playerStateManager = getPlayerStateManager();

    await playerStateManager.saveState(player);
    playerEntities.delete(player.id);
    world.entityManager.getPlayerEntitiesByPlayer(player).forEach(entity => entity.despawn());

    console.log(`[The Walk] Player ${player.username} left, state saved`);
  });

  // Ambient music
  new Audio({
    uri: 'audio/music/hytopia-main-theme.mp3',
    loop: true,
    volume: 0.1,
  }).play(world);

  console.log('[The Walk] Server started successfully!');
  console.log('[The Walk] Journeys With Jesus - Bible MMORPG');
  console.log('[The Walk] Loaded 5 regions: MainHub, Nazareth, Cana, SeaOfGalilee, Bethlehem');
});
