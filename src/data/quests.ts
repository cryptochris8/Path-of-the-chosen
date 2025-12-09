/**
 * The Walk - Quest Definitions
 * All quests available in the game
 */

import type { QuestDefinition } from '../types';

export const QUESTS: QuestDefinition[] = [
  {
    id: 'meet_jesus_nazareth',
    title: 'Meet Jesus in Nazareth',
    giverNpcId: 'mary_of_nazareth',
    regionId: 'Nazareth',
    description: 'Mary says her son is teaching in Nazareth. Go and meet Him.',
    scriptureRef: 'Luke 4:16 KJV',
    objectives: [
      {
        id: 'go_to_synagogue',
        type: 'travel',
        regionId: 'Nazareth',
        targetPosition: { x: 40, y: 64, z: 60 },
        radius: 6,
        description: 'Go to the synagogue in Nazareth.'
      },
      {
        id: 'speak_to_jesus',
        type: 'talk',
        npcId: 'jesus_of_nazareth',
        description: 'Speak with Jesus.'
      }
    ],
    rewards: {
      xp: 50,
      items: [
        { itemId: 'bread', amount: 1 }
      ]
    }
  },
  {
    id: 'cana_wedding_1',
    title: 'Invitation to a Wedding',
    giverNpcId: 'mary_of_nazareth',
    regionId: 'Nazareth',
    description: 'Mary has invited you to a wedding in Cana of Galilee.',
    scriptureRef: 'John 2:1-2 KJV',
    objectives: [
      {
        id: 'travel_to_cana',
        type: 'travel',
        regionId: 'Cana',
        description: 'Travel with Mary to Cana by using the Cana portal in the Main Hub.'
      }
    ],
    onAccept: {
      audio: {
        passageRef: 'John 2:1-2 KJV',
        file: 'john_2_1_2_cana_invitation.mp3'
      }
    },
    rewards: {
      xp: 30
    },
    nextQuestId: 'cana_wedding_2'
  },
  {
    id: 'cana_wedding_2',
    title: 'Serve at the Wedding Feast',
    giverNpcId: 'wedding_host_cana',
    regionId: 'Cana',
    description: 'Help with the feast by filling water pots and serving the guests.',
    scriptureRef: 'John 2:3-5 KJV',
    objectives: [
      {
        id: 'fill_water_pots',
        type: 'collect',
        itemId: 'water_jar',
        amount: 6,
        consumeOnComplete: false,
        description: 'Fill six water jars at the well and bring them to the steward.'
      },
      {
        id: 'serving_minigame',
        type: 'minigame',
        minigameId: 'cana_serving',
        description: 'Serve the guests quickly in the feast mini-game.'
      }
    ],
    onComplete: {
      broadcastEvent: 'miracle_wine_created',
      audio: {
        passageRef: 'John 2:6-10 KJV',
        file: 'john_2_6_10_cana_wine.mp3'
      }
    },
    rewards: {
      xp: 80,
      items: [
        { itemId: 'bread', amount: 2 }
      ]
    },
    nextQuestId: 'cana_wedding_3'
  },
  {
    id: 'cana_wedding_3',
    title: 'The Beginning of Miracles',
    giverNpcId: 'jesus_of_nazareth',
    regionId: 'Cana',
    description: 'Witness what Jesus has done at the wedding and speak with Him.',
    scriptureRef: 'John 2:11 KJV',
    objectives: [
      {
        id: 'witness_miracle',
        type: 'witness',
        eventId: 'miracle_wine_created',
        description: 'Be present in Cana as the miracle of water to wine is made known.'
      },
      {
        id: 'talk_to_jesus_after',
        type: 'talk',
        npcId: 'jesus_of_nazareth',
        description: 'Talk with Jesus about this miracle.'
      }
    ],
    onAccept: {
      audio: {
        passageRef: 'John 2:11 KJV',
        file: 'john_2_11_cana_sign.mp3'
      }
    },
    rewards: {
      xp: 120,
      items: [
        { itemId: 'wine_jar', amount: 1 }
      ],
      achievementId: 'witnessed_first_miracle'
    }
  }
];

// Create a map for fast lookup
export const QUESTS_MAP: Map<string, QuestDefinition> = new Map(
  QUESTS.map(quest => [quest.id, quest])
);
