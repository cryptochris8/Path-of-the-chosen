/**
 * The Walk - Audio Manifest
 * Scripture audio clips mapping
 */

import type { AudioClipDefinition } from '../types';

export const AUDIO_CLIPS: AudioClipDefinition[] = [
  {
    id: 'cana_invitation',
    passageRef: 'John 2:1-2 KJV',
    book: 'John',
    chapter: 2,
    verses: '1-2',
    file: 'john_2_1_2_cana_invitation.mp3',
    usage: 'Played when the Cana wedding quest is accepted (Mary invites the player).'
  },
  {
    id: 'cana_water_to_wine_action',
    passageRef: 'John 2:6-10 KJV',
    book: 'John',
    chapter: 2,
    verses: '6-10',
    file: 'john_2_6_10_cana_wine.mp3',
    usage: 'Played after the player fills the water jars and the miracle event is broadcast.'
  },
  {
    id: 'cana_sign_summary',
    passageRef: 'John 2:11 KJV',
    book: 'John',
    chapter: 2,
    verses: '11',
    file: 'john_2_11_cana_sign.mp3',
    usage: 'Played when the player completes the Cana wedding quest chain.'
  },
  {
    id: 'nazareth_synagogue_reading',
    passageRef: 'Luke 4:16-21 KJV',
    book: 'Luke',
    chapter: 4,
    verses: '16-21',
    file: 'luke_4_16_21_nazareth_synagogue.mp3',
    usage: 'Optional: played the first time the player meets Jesus in the Nazareth synagogue.'
  },
  {
    id: 'sea_of_galilee_call_disciples',
    passageRef: 'Matthew 4:18-20 KJV',
    book: 'Matthew',
    chapter: 4,
    verses: '18-20',
    file: 'matthew_4_18_20_call_fishers_of_men.mp3',
    usage: 'Future hook: when a future quest at the Sea of Galilee introduces the calling of the fishermen.'
  }
];

// Create a map for fast lookup by id
export const AUDIO_CLIPS_MAP: Map<string, AudioClipDefinition> = new Map(
  AUDIO_CLIPS.map(clip => [clip.id, clip])
);

// Create a map for fast lookup by file name
export const AUDIO_CLIPS_BY_FILE: Map<string, AudioClipDefinition> = new Map(
  AUDIO_CLIPS.map(clip => [clip.file, clip])
);
