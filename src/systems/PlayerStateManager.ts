/**
 * The Walk - Player State Manager
 * Manages player stats, health, hunger, XP, and persistence
 */

import type { Player } from 'hytopia';
import type {
  PlayerGameState,
  PlayerStats,
  PlayerQuestState,
  PlayerInventory,
  IPlayerStateManager
} from '../types';
import { getInventoryManager } from './InventoryManager';

// Default values for new players
const DEFAULT_STATS: PlayerStats = {
  health: 100,
  maxHealth: 100,
  hunger: 100,
  maxHunger: 100,
  xp: 0,
  level: 1,
  coins: 0
};

const XP_PER_LEVEL = 100;
const HUNGER_DECAY_RATE = 0.5;  // Per minute
const HUNGER_DAMAGE_THRESHOLD = 10;
const HUNGER_DAMAGE_RATE = 1;   // Health per tick when starving

export class PlayerStateManager implements IPlayerStateManager {
  private states: Map<string, PlayerGameState> = new Map();
  private hungerTimers: Map<string, NodeJS.Timeout> = new Map();

  /**
   * Initialize or get a player's game state
   */
  getState(player: Player): PlayerGameState {
    const playerId = player.id;

    if (!this.states.has(playerId)) {
      this.states.set(playerId, this.createDefaultState());
    }

    return this.states.get(playerId)!;
  }

  /**
   * Create default state for new players
   */
  createDefaultState(): PlayerGameState {
    return {
      stats: { ...DEFAULT_STATS },
      inventory: getInventoryManager().createEmptyInventory(),
      questState: {
        activeQuests: [],
        completedQuests: [],
        questProgress: {}
      },
      currentRegion: 'MainHub',
      achievements: [],
      lastSaveTime: Date.now()
    };
  }

  /**
   * Save player state to persistent storage
   */
  async saveState(player: Player): Promise<void> {
    const state = this.getState(player);
    state.lastSaveTime = Date.now();

    // Sync inventory from InventoryManager
    const inventoryManager = getInventoryManager();
    state.inventory = inventoryManager.getInventory(player);

    try {
      await player.setPersistedData(state as unknown as Record<string, unknown>);
      console.log(`[PlayerState] Saved state for ${player.username}`);
    } catch (error) {
      console.error(`[PlayerState] Failed to save state for ${player.username}:`, error);
    }
  }

  /**
   * Load player state from persistent storage
   */
  async loadState(player: Player): Promise<PlayerGameState> {
    try {
      const savedData = await player.getPersistedData();

      if (savedData && Object.keys(savedData).length > 0) {
        // Validate and merge with defaults
        const state = this.mergeWithDefaults(savedData as Partial<PlayerGameState>);
        this.states.set(player.id, state);

        // Sync inventory to InventoryManager
        const inventoryManager = getInventoryManager();
        inventoryManager.setInventory(player, state.inventory);

        console.log(`[PlayerState] Loaded saved state for ${player.username}`);
        return state;
      }
    } catch (error) {
      console.error(`[PlayerState] Error loading state for ${player.username}:`, error);
    }

    // Return default state for new players
    const defaultState = this.createDefaultState();
    this.states.set(player.id, defaultState);
    console.log(`[PlayerState] Created new state for ${player.username}`);
    return defaultState;
  }

  /**
   * Merge saved data with defaults to handle schema changes
   */
  private mergeWithDefaults(savedData: Partial<PlayerGameState>): PlayerGameState {
    const defaultState = this.createDefaultState();

    return {
      stats: { ...defaultState.stats, ...savedData.stats },
      inventory: savedData.inventory || defaultState.inventory,
      questState: {
        ...defaultState.questState,
        ...savedData.questState
      },
      currentRegion: savedData.currentRegion || defaultState.currentRegion,
      achievements: savedData.achievements || defaultState.achievements,
      lastSaveTime: savedData.lastSaveTime || defaultState.lastSaveTime
    };
  }

  /**
   * Update player stats
   */
  updateStats(player: Player, stats: Partial<PlayerStats>): void {
    const state = this.getState(player);
    Object.assign(state.stats, stats);

    // Clamp values
    state.stats.health = Math.max(0, Math.min(state.stats.health, state.stats.maxHealth));
    state.stats.hunger = Math.max(0, Math.min(state.stats.hunger, state.stats.maxHunger));
  }

  /**
   * Add XP and handle level ups
   */
  addXP(player: Player, amount: number): void {
    const state = this.getState(player);
    state.stats.xp += amount;

    // Check for level up
    const newLevel = Math.floor(state.stats.xp / XP_PER_LEVEL) + 1;
    if (newLevel > state.stats.level) {
      state.stats.level = newLevel;
      console.log(`[PlayerState] ${player.username} leveled up to ${newLevel}!`);
      // Could trigger UI notification here
    }
  }

  /**
   * Modify player health
   */
  modifyHealth(player: Player, amount: number): void {
    const state = this.getState(player);
    state.stats.health = Math.max(0, Math.min(
      state.stats.health + amount,
      state.stats.maxHealth
    ));

    if (state.stats.health <= 0) {
      this.handlePlayerDeath(player);
    }
  }

  /**
   * Modify player hunger
   */
  modifyHunger(player: Player, amount: number): void {
    const state = this.getState(player);
    state.stats.hunger = Math.max(0, Math.min(
      state.stats.hunger + amount,
      state.stats.maxHunger
    ));
  }

  /**
   * Add coins to player
   */
  addCoins(player: Player, amount: number): void {
    const state = this.getState(player);
    state.stats.coins += amount;
  }

  /**
   * Remove coins from player
   */
  removeCoins(player: Player, amount: number): boolean {
    const state = this.getState(player);
    if (state.stats.coins >= amount) {
      state.stats.coins -= amount;
      return true;
    }
    return false;
  }

  /**
   * Get player's current region
   */
  getCurrentRegion(player: Player): string {
    return this.getState(player).currentRegion;
  }

  /**
   * Set player's current region
   */
  setCurrentRegion(player: Player, regionId: string): void {
    this.getState(player).currentRegion = regionId;
  }

  /**
   * Add achievement
   */
  addAchievement(player: Player, achievementId: string): boolean {
    const state = this.getState(player);
    if (!state.achievements.includes(achievementId)) {
      state.achievements.push(achievementId);
      console.log(`[PlayerState] ${player.username} earned achievement: ${achievementId}`);
      return true;
    }
    return false;
  }

  /**
   * Check if player has achievement
   */
  hasAchievement(player: Player, achievementId: string): boolean {
    return this.getState(player).achievements.includes(achievementId);
  }

  /**
   * Get quest state for player
   */
  getQuestState(player: Player): PlayerQuestState {
    return this.getState(player).questState;
  }

  /**
   * Start hunger decay timer for player
   */
  startHungerDecay(player: Player): void {
    // Clear any existing timer
    this.stopHungerDecay(player);

    const timer = setInterval(() => {
      const state = this.getState(player);

      // Decay hunger over time
      this.modifyHunger(player, -HUNGER_DECAY_RATE);

      // If hunger is critically low, damage health
      if (state.stats.hunger <= HUNGER_DAMAGE_THRESHOLD) {
        this.modifyHealth(player, -HUNGER_DAMAGE_RATE);
      }
    }, 60000); // Every minute

    this.hungerTimers.set(player.id, timer);
  }

  /**
   * Stop hunger decay timer for player
   */
  stopHungerDecay(player: Player): void {
    const timer = this.hungerTimers.get(player.id);
    if (timer) {
      clearInterval(timer);
      this.hungerTimers.delete(player.id);
    }
  }

  /**
   * Handle player death
   */
  private handlePlayerDeath(player: Player): void {
    console.log(`[PlayerState] ${player.username} has died!`);
    // Reset health and hunger
    const state = this.getState(player);
    state.stats.health = state.stats.maxHealth;
    state.stats.hunger = state.stats.maxHunger;
    // Could trigger respawn, drop items, etc.
  }

  /**
   * Clean up player state on disconnect
   */
  async cleanupPlayer(player: Player): Promise<void> {
    // Save state before cleanup
    await this.saveState(player);

    // Stop timers
    this.stopHungerDecay(player);

    // Clear from memory (but keep persisted data)
    this.states.delete(player.id);
    getInventoryManager().clearPlayerInventory(player);
  }
}

// Singleton instance
let playerStateManagerInstance: PlayerStateManager | null = null;

export function getPlayerStateManager(): PlayerStateManager {
  if (!playerStateManagerInstance) {
    playerStateManagerInstance = new PlayerStateManager();
  }
  return playerStateManagerInstance;
}
