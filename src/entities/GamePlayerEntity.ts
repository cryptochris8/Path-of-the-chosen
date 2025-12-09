/**
 * The Walk - Custom Player Entity
 * Extends DefaultPlayerEntity to handle E key interactions via player input system
 */

import {
  DefaultPlayerEntity,
  Player,
  BaseEntityControllerEvent,
} from 'hytopia';
import type { EventPayloads } from 'hytopia';
import { getNPCManager } from '../systems/NPCManager';

export default class GamePlayerEntity extends DefaultPlayerEntity {
  private _lastInteractTime: number = 0;
  private _interactCooldownMs: number = 500; // Prevent spam

  constructor(player: Player) {
    super({
      player,
      name: player.username || 'Traveler',
    });

    this._setupInputHandling();
  }

  private _setupInputHandling(): void {
    // Listen for player input ticks to handle E key
    if (this.controller) {
      this.controller.on(
        BaseEntityControllerEvent.TICK_WITH_PLAYER_INPUT,
        this._onTickWithPlayerInput
      );
    }
  }

  private _onTickWithPlayerInput = (
    payload: EventPayloads[BaseEntityControllerEvent.TICK_WITH_PLAYER_INPUT]
  ): void => {
    const { input } = payload;

    // Handle E key for NPC interaction
    if (input.e) {
      this._handleInteract();
      input.e = false; // Consume the input
    }
  };

  private _handleInteract(): void {
    if (!this.world) return;

    // Cooldown check to prevent spam
    const now = Date.now();
    if (now - this._lastInteractTime < this._interactCooldownMs) {
      return;
    }
    this._lastInteractTime = now;

    console.log(`[GamePlayerEntity] E key pressed by ${this.player.username}`);

    // Find nearest NPC and interact
    const npcManager = getNPCManager();
    const nearestNPC = npcManager.findNearestInteractableNPC(this.player, this.world);

    console.log(`[GamePlayerEntity] Nearest NPC: ${nearestNPC || 'none'}`);

    if (nearestNPC) {
      npcManager.interact(this.player, nearestNPC);
    } else {
      // Optional: Show a message that there's nothing to interact with
      console.log(`[GamePlayerEntity] No NPC in range`);
    }
  }
}
