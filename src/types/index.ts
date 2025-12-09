/**
 * The Walk - Core Type Definitions
 * A Christ-centered MMO experience based on biblical narratives
 */

import type { Entity, Player, World, Vector3Like } from 'hytopia';

// ============================================================================
// ITEM SYSTEM TYPES
// ============================================================================

export type ItemCategory = 'food' | 'food_raw' | 'material' | 'tool' | 'container' | 'currency';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  edible: boolean;
  value: number;
  hungerRestore: number;
  description: string;
}

export interface InventoryItem {
  itemId: string;
  amount: number;
}

export interface PlayerInventory {
  main: InventoryItem[];      // 32 slots (8x4)
  hotbar: InventoryItem[];    // 8 slots
  maxMainSlots: number;
  maxHotbarSlots: number;
}

// ============================================================================
// PLAYER STATE TYPES
// ============================================================================

export interface PlayerStats {
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  xp: number;
  level: number;
  coins: number;
}

export interface PlayerQuestState {
  activeQuests: string[];
  completedQuests: string[];
  questProgress: Record<string, QuestProgress>;
}

export interface QuestProgress {
  questId: string;
  currentObjectiveIndex: number;
  objectiveProgress: Record<string, number>;  // objectiveId -> progress count
  startedAt: number;
}

export interface PlayerGameState {
  stats: PlayerStats;
  inventory: PlayerInventory;
  questState: PlayerQuestState;
  currentRegion: string;
  achievements: string[];
  lastSaveTime: number;
}

// ============================================================================
// NPC SYSTEM TYPES
// ============================================================================

export interface DialogueTopic {
  id: string;
  condition: string;
  text: string;
  scriptureRef: string;
  offersQuestId?: string;
}

export interface NPCDefinition {
  id: string;
  name: string;
  role: string;
  regionId: string;
  spawnPosition: Vector3Like;
  dialogueTopics: DialogueTopic[];
  questGiver: boolean;
  shopId?: string;  // Links to a shop definition if this NPC is a merchant
}

export interface NPCInstance {
  definition: NPCDefinition;
  entity: Entity;
  world: World;
}

// ============================================================================
// QUEST SYSTEM TYPES
// ============================================================================

export type ObjectiveType = 'travel' | 'talk' | 'collect' | 'minigame' | 'witness';

export interface QuestObjective {
  id: string;
  type: ObjectiveType;
  description: string;
  // Type-specific fields
  regionId?: string;
  targetPosition?: Vector3Like;
  radius?: number;
  npcId?: string;
  itemId?: string;
  amount?: number;
  consumeOnComplete?: boolean;
  minigameId?: string;
  eventId?: string;
}

export interface QuestReward {
  xp: number;
  items?: InventoryItem[];
  achievementId?: string;
}

export interface QuestAudioTrigger {
  passageRef: string;
  file: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  giverNpcId: string;
  regionId: string;
  description: string;
  scriptureRef: string;
  objectives: QuestObjective[];
  rewards: QuestReward;
  nextQuestId?: string;
  onAccept?: {
    audio?: QuestAudioTrigger;
  };
  onComplete?: {
    broadcastEvent?: string;
    audio?: QuestAudioTrigger;
  };
}

// ============================================================================
// SHOP SYSTEM TYPES
// ============================================================================

export interface ShopItem {
  itemId: string;
  priceCoins: number;
  maxPerDay: number;  // Daily purchase limit per player
}

export interface ShopDefinition {
  id: string;
  npcId: string;
  regionId: string;
  displayName: string;
  inventory: ShopItem[];
}

// ============================================================================
// CRAFTING SYSTEM TYPES
// ============================================================================

export interface RecipeIngredient {
  itemId: string;
  amount: number;
}

export interface RecipeDefinition {
  id: string;
  name: string;
  ingredients: RecipeIngredient[];
  toolsRequired: string[];
  output: {
    itemId: string;
    amount: number;
  };
  craftTimeSeconds: number;
}

// ============================================================================
// REGION/PORTAL SYSTEM TYPES
// ============================================================================

export interface PortalDefinition {
  id: string;
  targetRegionId: string;
  position: Vector3Like;
  label: string;
}

export interface PointOfInterest {
  id: string;
  name: string;
  position: Vector3Like;
  type: string;
}

export interface RegionDefinition {
  id: string;
  name: string;
  type: string;
  maxPlayers: number;
  size: {
    width: number;
    length: number;
  };
  biomeHint: string;
  blockPalette: Record<string, string>;
  spawnPoint: Vector3Like;
  portals?: PortalDefinition[];
  pointsOfInterest?: PointOfInterest[];
  returnPortal?: PortalDefinition;
}

// ============================================================================
// MINIGAME SYSTEM TYPES
// ============================================================================

export interface MinigameDefinition {
  id: string;
  name: string;
  description: string;
  timeLimitSeconds: number;
  regionId: string;
  winCondition: {
    type: string;
    [key: string]: any;
  };
  rewards: {
    xpBase: number;
    xpPerSecondRemaining?: number;
    items?: InventoryItem[];
    achievementId?: string;
  };
}

// ============================================================================
// AUDIO SYSTEM TYPES
// ============================================================================

export interface AudioClipDefinition {
  id: string;
  passageRef: string;
  book: string;
  chapter: number;
  verses: string;
  file: string;
  usage: string;
}

// ============================================================================
// UI EVENT TYPES
// ============================================================================

export type UIEventType =
  | 'UPDATE_STATS'
  | 'UPDATE_INVENTORY'
  | 'UPDATE_QUESTS'
  | 'SHOW_DIALOGUE'
  | 'HIDE_DIALOGUE'
  | 'SHOW_NOTIFICATION'
  | 'OPEN_PANEL'
  | 'CLOSE_PANEL'
  | 'CRAFT_RESULT';

export interface UIEvent {
  type: UIEventType;
  data: any;
}

// ============================================================================
// GAME EVENTS
// ============================================================================

export interface GameEvents {
  'quest:started': { playerId: string; questId: string };
  'quest:completed': { playerId: string; questId: string };
  'quest:objective:completed': { playerId: string; questId: string; objectiveId: string };
  'item:collected': { playerId: string; itemId: string; amount: number };
  'item:used': { playerId: string; itemId: string };
  'npc:dialogue': { playerId: string; npcId: string; topicId: string };
  'portal:used': { playerId: string; fromRegion: string; toRegion: string };
  'minigame:started': { playerId: string; minigameId: string };
  'minigame:completed': { playerId: string; minigameId: string; success: boolean };
  'miracle:witnessed': { playerId: string; eventId: string };
}

// ============================================================================
// MANAGER INTERFACES
// ============================================================================

export interface IItemManager {
  getItem(itemId: string): ItemDefinition | undefined;
  getAllItems(): ItemDefinition[];
}

export interface IInventoryManager {
  getInventory(player: Player): PlayerInventory;
  addItem(player: Player, itemId: string, amount: number): boolean;
  removeItem(player: Player, itemId: string, amount: number): boolean;
  hasItem(player: Player, itemId: string, amount: number): boolean;
  getItemCount(player: Player, itemId: string): number;
}

export interface IPlayerStateManager {
  getState(player: Player): PlayerGameState;
  saveState(player: Player): Promise<void>;
  loadState(player: Player): Promise<PlayerGameState>;
  updateStats(player: Player, stats: Partial<PlayerStats>): void;
  addXP(player: Player, amount: number): void;
  modifyHealth(player: Player, amount: number): void;
  modifyHunger(player: Player, amount: number): void;
}

export interface IQuestManager {
  getQuest(questId: string): QuestDefinition | undefined;
  startQuest(player: Player, questId: string): boolean;
  completeObjective(player: Player, questId: string, objectiveId: string): void;
  isQuestActive(player: Player, questId: string): boolean;
  isQuestCompleted(player: Player, questId: string): boolean;
  getActiveQuests(player: Player): QuestDefinition[];
}

export interface INPCManager {
  spawnNPC(npcId: string, world: World): NPCInstance | undefined;
  despawnNPC(npcId: string): void;
  getNPC(npcId: string): NPCInstance | undefined;
  getAvailableDialogue(npcId: string, player: Player): DialogueTopic[];
  interact(player: Player, npcId: string): void;
}

export interface IPortalManager {
  createPortal(portal: PortalDefinition, world: World): Entity;
  teleportPlayer(player: Player, targetRegionId: string): void;
  getRegion(regionId: string): RegionDefinition | undefined;
}

export interface ICraftingManager {
  getRecipe(recipeId: string): RecipeDefinition | undefined;
  getAvailableRecipes(player: Player): RecipeDefinition[];
  canCraft(player: Player, recipeId: string): boolean;
  craft(player: Player, recipeId: string): boolean;
}

