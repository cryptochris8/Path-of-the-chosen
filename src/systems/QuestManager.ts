/**
 * The Walk - Quest Manager
 * Manages quest progression, objectives, and rewards
 */

import type { Player, World, Audio } from 'hytopia';
import type {
  QuestDefinition,
  QuestProgress,
  QuestObjective,
  IQuestManager
} from '../types';
import { QUESTS_MAP } from '../data/quests';
import { getPlayerStateManager } from './PlayerStateManager';
import { getInventoryManager } from './InventoryManager';

export class QuestManager implements IQuestManager {
  private quests: Map<string, QuestDefinition>;
  private world: World | null = null;

  // Event listeners for objective completion
  private eventListeners: Map<string, Set<(player: Player) => void>> = new Map();

  constructor() {
    this.quests = new Map(QUESTS_MAP);
  }

  /**
   * Set the world reference
   */
  setWorld(world: World): void {
    this.world = world;
  }

  /**
   * Get a quest definition by ID
   */
  getQuest(questId: string): QuestDefinition | undefined {
    return this.quests.get(questId);
  }

  /**
   * Get all quest definitions
   */
  getAllQuests(): QuestDefinition[] {
    return Array.from(this.quests.values());
  }

  /**
   * Start a quest for a player
   */
  startQuest(player: Player, questId: string): boolean {
    const quest = this.getQuest(questId);
    if (!quest) {
      console.warn(`[QuestManager] Unknown quest: ${questId}`);
      return false;
    }

    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);

    // Check if already active or completed
    if (questState.activeQuests.includes(questId)) {
      console.log(`[QuestManager] ${player.username} already has quest: ${quest.title}`);
      return false;
    }

    if (questState.completedQuests.includes(questId)) {
      console.log(`[QuestManager] ${player.username} already completed: ${quest.title}`);
      return false;
    }

    // Start the quest
    questState.activeQuests.push(questId);
    questState.questProgress[questId] = {
      questId,
      currentObjectiveIndex: 0,
      objectiveProgress: {},
      startedAt: Date.now()
    };

    console.log(`[QuestManager] ${player.username} started quest: ${quest.title}`);

    // Play audio if defined
    if (quest.onAccept?.audio && this.world) {
      this.playQuestAudio(quest.onAccept.audio.file);
    }

    return true;
  }

  /**
   * Complete an objective for a quest
   */
  completeObjective(player: Player, questId: string, objectiveId: string): void {
    const quest = this.getQuest(questId);
    if (!quest) return;

    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);
    const progress = questState.questProgress[questId];

    if (!progress) return;

    // Find the objective
    const objective = quest.objectives.find(o => o.id === objectiveId);
    if (!objective) return;

    // Mark as completed
    progress.objectiveProgress[objectiveId] = 1;

    console.log(`[QuestManager] ${player.username} completed objective: ${objective.description}`);

    // Check if all objectives are complete
    const allComplete = quest.objectives.every(
      obj => progress.objectiveProgress[obj.id] === 1 ||
             (obj.amount && (progress.objectiveProgress[obj.id] || 0) >= obj.amount)
    );

    if (allComplete) {
      this.completeQuest(player, questId);
    } else {
      // Move to next objective if sequential
      progress.currentObjectiveIndex++;
    }
  }

  /**
   * Update progress for collect-type objectives
   */
  updateCollectProgress(player: Player, questId: string, objectiveId: string, amount: number): void {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);
    const progress = questState.questProgress[questId];

    if (!progress) return;

    const current = progress.objectiveProgress[objectiveId] || 0;
    progress.objectiveProgress[objectiveId] = current + amount;

    // Check if objective is complete
    const quest = this.getQuest(questId);
    const objective = quest?.objectives.find(o => o.id === objectiveId);

    if (objective?.amount && progress.objectiveProgress[objectiveId] >= objective.amount) {
      this.completeObjective(player, questId, objectiveId);
    }
  }

  /**
   * Complete a quest and grant rewards
   */
  private completeQuest(player: Player, questId: string): void {
    const quest = this.getQuest(questId);
    if (!quest) return;

    const stateManager = getPlayerStateManager();
    const inventoryManager = getInventoryManager();
    const questState = stateManager.getQuestState(player);

    // Remove from active, add to completed
    questState.activeQuests = questState.activeQuests.filter(id => id !== questId);
    questState.completedQuests.push(questId);
    delete questState.questProgress[questId];

    console.log(`[QuestManager] ${player.username} completed quest: ${quest.title}`);

    // Grant rewards
    if (quest.rewards.xp) {
      stateManager.addXP(player, quest.rewards.xp);
    }

    if (quest.rewards.items) {
      for (const item of quest.rewards.items) {
        inventoryManager.addItem(player, item.itemId, item.amount);
      }
    }

    if (quest.rewards.achievementId) {
      stateManager.addAchievement(player, quest.rewards.achievementId);
    }

    // Play completion audio
    if (quest.onComplete?.audio && this.world) {
      this.playQuestAudio(quest.onComplete.audio.file);
    }

    // Broadcast event if defined
    if (quest.onComplete?.broadcastEvent) {
      this.broadcastEvent(quest.onComplete.broadcastEvent, player);
    }

    // Auto-start next quest if defined
    if (quest.nextQuestId) {
      setTimeout(() => {
        this.startQuest(player, quest.nextQuestId!);
      }, 1000);
    }
  }

  /**
   * Check if a quest is active for player
   */
  isQuestActive(player: Player, questId: string): boolean {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);
    return questState.activeQuests.includes(questId);
  }

  /**
   * Check if a quest is completed by player
   */
  isQuestCompleted(player: Player, questId: string): boolean {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);
    return questState.completedQuests.includes(questId);
  }

  /**
   * Check if a quest has not been started
   */
  isQuestNotStarted(player: Player, questId: string): boolean {
    return !this.isQuestActive(player, questId) && !this.isQuestCompleted(player, questId);
  }

  /**
   * Get all active quests for player
   */
  getActiveQuests(player: Player): QuestDefinition[] {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);

    return questState.activeQuests
      .map(id => this.getQuest(id))
      .filter((q): q is QuestDefinition => q !== undefined);
  }

  /**
   * Get current objective for a quest
   */
  getCurrentObjective(player: Player, questId: string): QuestObjective | undefined {
    const quest = this.getQuest(questId);
    if (!quest) return undefined;

    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);
    const progress = questState.questProgress[questId];

    if (!progress) return undefined;

    return quest.objectives[progress.currentObjectiveIndex];
  }

  /**
   * Check travel objective completion
   */
  checkTravelObjective(player: Player, currentRegion: string, position: { x: number; y: number; z: number }): void {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);

    for (const questId of questState.activeQuests) {
      const quest = this.getQuest(questId);
      const progress = questState.questProgress[questId];
      if (!quest || !progress) continue;

      const currentObj = quest.objectives[progress.currentObjectiveIndex];
      if (currentObj?.type !== 'travel') continue;

      // Check region match
      if (currentObj.regionId && currentObj.regionId !== currentRegion) continue;

      // Check position if specified
      if (currentObj.targetPosition && currentObj.radius) {
        const dx = position.x - currentObj.targetPosition.x;
        const dz = position.z - currentObj.targetPosition.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        if (distance <= currentObj.radius) {
          this.completeObjective(player, questId, currentObj.id);
        }
      } else if (currentObj.regionId === currentRegion) {
        // Just entering the region completes it
        this.completeObjective(player, questId, currentObj.id);
      }
    }
  }

  /**
   * Check talk objective completion
   */
  checkTalkObjective(player: Player, npcId: string): void {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);

    for (const questId of questState.activeQuests) {
      const quest = this.getQuest(questId);
      const progress = questState.questProgress[questId];
      if (!quest || !progress) continue;

      const currentObj = quest.objectives[progress.currentObjectiveIndex];
      if (currentObj?.type !== 'talk') continue;

      if (currentObj.npcId === npcId) {
        this.completeObjective(player, questId, currentObj.id);
      }
    }
  }

  /**
   * Register event listener for witness objectives
   */
  registerEventListener(eventId: string, callback: (player: Player) => void): void {
    if (!this.eventListeners.has(eventId)) {
      this.eventListeners.set(eventId, new Set());
    }
    this.eventListeners.get(eventId)!.add(callback);
  }

  /**
   * Broadcast an event (for witness objectives)
   */
  broadcastEvent(eventId: string, triggeringPlayer: Player): void {
    console.log(`[QuestManager] Broadcasting event: ${eventId}`);

    // Check all players for witness objectives
    // In a real implementation, iterate through all connected players
    const listeners = this.eventListeners.get(eventId);
    if (listeners) {
      listeners.forEach(callback => callback(triggeringPlayer));
    }
  }

  /**
   * Check witness objective for a player
   */
  checkWitnessObjective(player: Player, eventId: string): void {
    const stateManager = getPlayerStateManager();
    const questState = stateManager.getQuestState(player);

    for (const questId of questState.activeQuests) {
      const quest = this.getQuest(questId);
      const progress = questState.questProgress[questId];
      if (!quest || !progress) continue;

      const currentObj = quest.objectives[progress.currentObjectiveIndex];
      if (currentObj?.type !== 'witness') continue;

      if (currentObj.eventId === eventId) {
        this.completeObjective(player, questId, currentObj.id);
      }
    }
  }

  /**
   * Play quest-related audio
   */
  private playQuestAudio(file: string): void {
    if (!this.world) return;

    // Import Audio dynamically to avoid circular deps
    const { Audio } = require('hytopia');

    const audio = new Audio({
      uri: `audio/Scripture/${file}`,
      loop: false,
      volume: 0.7
    });

    audio.play(this.world);
  }

  /**
   * Evaluate NPC dialogue condition
   */
  evaluateCondition(condition: string, player: Player): boolean {
    // Parse condition strings like "quest_not_started('quest_id')"
    if (condition === 'always') return true;

    const questNotStartedMatch = condition.match(/quest_not_started\('(.+)'\)/);
    if (questNotStartedMatch) {
      return this.isQuestNotStarted(player, questNotStartedMatch[1]);
    }

    const questCompletedMatch = condition.match(/quest_completed\('(.+)'\)/);
    if (questCompletedMatch) {
      return this.isQuestCompleted(player, questCompletedMatch[1]);
    }

    // Handle compound conditions
    if (condition.includes(' and ')) {
      const parts = condition.split(' and ');
      return parts.every(part => this.evaluateCondition(part.trim(), player));
    }

    console.warn(`[QuestManager] Unknown condition: ${condition}`);
    return false;
  }
}

// Singleton instance
let questManagerInstance: QuestManager | null = null;

export function getQuestManager(): QuestManager {
  if (!questManagerInstance) {
    questManagerInstance = new QuestManager();
  }
  return questManagerInstance;
}
