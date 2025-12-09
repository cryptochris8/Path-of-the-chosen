/**
 * The Walk - NPC Definitions
 * All NPCs in the game world
 */

import type { NPCDefinition } from '../types';

export const NPCS: NPCDefinition[] = [
  // ============================================================================
  // NAZARETH NPCs
  // ============================================================================
  {
    id: 'jesus_of_nazareth',
    name: 'Jesus of Nazareth',
    role: 'teacher',
    regionId: 'Nazareth',
    spawnPosition: { x: 110, y: 5, z: 110 },
    dialogueTopics: [
      {
        id: 'greeting_nazareth',
        condition: "quest_not_started('meet_jesus_nazareth')",
        text: 'Peace be unto you. Walk in the light, and ye shall not stumble.',
        scriptureRef: 'John 8:12 KJV'
      },
      {
        id: 'after_meeting',
        condition: "quest_in_progress('meet_jesus_nazareth')",
        text: 'The Spirit of the Lord is upon Me; hear these words and keep them in thine heart.',
        scriptureRef: 'Luke 4:18 KJV'
      },
      {
        id: 'after_cana_miracle',
        condition: "quest_completed('cana_wedding_3')",
        text: 'This beginning of miracles did I in Cana of Galilee, and manifested forth My glory.',
        scriptureRef: 'John 2:11 KJV'
      }
    ],
    questGiver: true
  },
  {
    id: 'mary_of_nazareth',
    name: 'Mary',
    role: 'mother_of_jesus',
    regionId: 'Nazareth',
    spawnPosition: { x: 95, y: 5, z: 130 },
    dialogueTopics: [
      {
        id: 'invite_to_meet_jesus',
        condition: "quest_not_started('meet_jesus_nazareth')",
        text: 'My son is in the synagogue this day. Go, hear Him speak.',
        scriptureRef: 'Luke 4:16 KJV',
        offersQuestId: 'meet_jesus_nazareth'
      },
      {
        id: 'invite_to_cana',
        condition: "quest_completed('meet_jesus_nazareth') and quest_not_started('cana_wedding_1')",
        text: 'There is a marriage in Cana of Galilee. Come, and help with the feast.',
        scriptureRef: 'John 2:1-2 KJV',
        offersQuestId: 'cana_wedding_1'
      },
      {
        id: 'mary_after_cana',
        condition: "quest_completed('cana_wedding_3')",
        text: 'Whatsoever He saith unto you, do it. Thou hast seen that His word faileth not.',
        scriptureRef: 'John 2:5 KJV'
      }
    ],
    questGiver: true
  },
  {
    id: 'villager_nazareth_farmer',
    name: 'Nazareth Farmer',
    role: 'farmer',
    regionId: 'Nazareth',
    spawnPosition: { x: 180, y: 5, z: 110 },
    dialogueTopics: [
      {
        id: 'farmer_morning',
        condition: "time_of_day == 'morning'",
        text: 'The field is plenteous this morning. God grant that the rain and sun be in due season.',
        scriptureRef: 'Matthew 9:37 KJV'
      },
      {
        id: 'farmer_evening',
        condition: "time_of_day == 'evening'",
        text: 'The labour is hard, but the Lord giveth rest unto the weary.',
        scriptureRef: ''
      },
      {
        id: 'farmer_after_cana',
        condition: "quest_completed('cana_wedding_3')",
        text: 'They speak in the village of a wonder in Cana. Thine eyes have seen His power, have they not?',
        scriptureRef: 'John 2:11 KJV'
      },
      {
        id: 'farmer_default',
        condition: 'always',
        text: 'The field is plenteous, yet the labourers are few.',
        scriptureRef: 'Matthew 9:37 KJV'
      }
    ],
    questGiver: false
  },
  {
    id: 'nazareth_carpenter',
    name: 'Nazareth Carpenter',
    role: 'carpenter',
    regionId: 'Nazareth',
    spawnPosition: { x: 130, y: 5, z: 100 },
    dialogueTopics: [
      {
        id: 'carpenter_greeting',
        condition: 'always',
        text: 'Wood and stone, line upon line. A house is built with care, as a life is built by every choice.',
        scriptureRef: ''
      },
      {
        id: 'carpenter_yoke',
        condition: "quest_completed('meet_jesus_nazareth')",
        text: 'He saith, My yoke is easy, and My burden is light. That is a saying worth pondering.',
        scriptureRef: 'Matthew 11:30 KJV'
      }
    ],
    questGiver: false
  },

  // ============================================================================
  // CANA NPCs
  // ============================================================================
  {
    id: 'wedding_host_cana',
    name: 'Governor of the Feast',
    role: 'wedding_host',
    regionId: 'Cana',
    spawnPosition: { x: 120, y: 5, z: 120 },
    dialogueTopics: [
      {
        id: 'needs_help',
        condition: "quest_not_started('cana_wedding_2') and quest_completed('cana_wedding_1')",
        text: 'Friend, we have need of hands to draw water and serve the guests.',
        scriptureRef: 'John 2:3 KJV',
        offersQuestId: 'cana_wedding_2'
      },
      {
        id: 'host_after_miracle',
        condition: "quest_completed('cana_wedding_2') and quest_not_completed('cana_wedding_3')",
        text: 'Every man at the beginning doth set forth good wine... but thou hast kept the good wine until now.',
        scriptureRef: 'John 2:10 KJV'
      },
      {
        id: 'host_grateful',
        condition: "quest_completed('cana_wedding_3')",
        text: 'Thou hast served well. This day shall be remembered for what was wrought here.',
        scriptureRef: ''
      }
    ],
    questGiver: true
  },
  {
    id: 'cana_servant',
    name: 'Servant of the Feast',
    role: 'servant',
    regionId: 'Cana',
    spawnPosition: { x: 115, y: 5, z: 125 },
    dialogueTopics: [
      {
        id: 'servant_before_miracle',
        condition: "quest_in_progress('cana_wedding_2')",
        text: 'We have filled the waterpots to the brim, just as He commanded.',
        scriptureRef: 'John 2:7 KJV'
      },
      {
        id: 'servant_obedience',
        condition: "quest_in_progress('cana_wedding_2')",
        text: 'His mother said unto us, Whatsoever He saith unto you, do it.',
        scriptureRef: 'John 2:5 KJV'
      },
      {
        id: 'servant_after_miracle',
        condition: "quest_completed('cana_wedding_2')",
        text: 'We bare it unto the governor, and lo, the water was become wine. I have never seen the like.',
        scriptureRef: 'John 2:9 KJV'
      }
    ],
    questGiver: false
  },
  {
    id: 'cana_food_merchant',
    name: 'Cana Merchant',
    role: 'food_merchant',
    regionId: 'Cana',
    spawnPosition: { x: 130, y: 5, z: 115 },
    dialogueTopics: [
      {
        id: 'merchant_greeting',
        condition: 'always',
        text: 'Peace to thee. Wilt thou buy bread, olives, or water for thy journey?',
        scriptureRef: ''
      },
      {
        id: 'merchant_honest_scales',
        condition: 'random_rare',
        text: 'A false balance is abomination to the LORD: but a just weight is His delight.',
        scriptureRef: 'Proverbs 11:1 KJV'
      }
    ],
    questGiver: false,
    shopId: 'cana_food_merchant_shop'
  },

  // ============================================================================
  // SEA OF GALILEE NPCs
  // ============================================================================
  {
    id: 'galilee_fisherman_1',
    name: 'Fisherman by the Shore',
    role: 'fisherman',
    regionId: 'SeaOfGalilee',
    spawnPosition: { x: 140, y: 5, z: 210 },
    dialogueTopics: [
      {
        id: 'fisherman_before_call',
        condition: "quest_not_started('sea_call_disciples')",
        text: 'All the night we toil, and sometimes we take nothing. Yet He can fill the nets with but a word.',
        scriptureRef: 'Luke 5:5-6 KJV'
      },
      {
        id: 'fisherman_after_call',
        condition: "quest_completed('sea_call_disciples')",
        text: 'He said, Follow Me, and I shall be a fisher of men. My life hath not been the same since.',
        scriptureRef: 'Matthew 4:19 KJV'
      }
    ],
    questGiver: false
  },
  {
    id: 'galilee_fisherman_2',
    name: 'Boat Builder',
    role: 'boat_builder',
    regionId: 'SeaOfGalilee',
    spawnPosition: { x: 150, y: 5, z: 205 },
    dialogueTopics: [
      {
        id: 'boatbuilder_greeting',
        condition: 'always',
        text: 'A sound vessel keepeth a man safe in the storm. Even so, a sound heart keepeth him in trouble.',
        scriptureRef: ''
      },
      {
        id: 'boatbuilder_storms',
        condition: 'random_rare',
        text: 'These waters have seen great tempests. Yet with Him in the ship, we need not fear.',
        scriptureRef: 'Mark 4:39-40 KJV'
      }
    ],
    questGiver: false
  },
  {
    id: 'galilee_child_shore',
    name: 'Child by the Shore',
    role: 'child',
    regionId: 'SeaOfGalilee',
    spawnPosition: { x: 132, y: 5, z: 190 },
    dialogueTopics: [
      {
        id: 'child_greeting',
        condition: 'always',
        text: 'I like to sit and listen when He teacheth by the sea. Will you sit and listen too?',
        scriptureRef: ''
      },
      {
        id: 'child_about_kingdom',
        condition: "quest_completed('meet_jesus_nazareth')",
        text: 'He said the kingdom of heaven is like a net cast into the sea. I try to imagine it.',
        scriptureRef: 'Matthew 13:47 KJV'
      }
    ],
    questGiver: false
  },
  {
    id: 'galilee_fishing_vendor',
    name: 'Fishing Vendor',
    role: 'vendor',
    regionId: 'SeaOfGalilee',
    spawnPosition: { x: 146, y: 5, z: 208 },
    dialogueTopics: [
      {
        id: 'fishing_vendor_greeting',
        condition: 'always',
        text: 'Need a rod or a net? The sea rewardeth the diligent fisher.',
        scriptureRef: ''
      }
    ],
    questGiver: false,
    shopId: 'galilee_fishing_vendor_shop'
  },

  // ============================================================================
  // BETHLEHEM NPCs
  // ============================================================================
  {
    id: 'bethlehem_innkeeper',
    name: 'Innkeeper of Bethlehem',
    role: 'innkeeper',
    regionId: 'Bethlehem',
    spawnPosition: { x: 120, y: 5, z: 112 },
    dialogueTopics: [
      {
        id: 'innkeeper_busy',
        condition: 'always',
        text: 'Many come to Bethlehem in these days. Ofttimes there is no room within these walls.',
        scriptureRef: 'Luke 2:7 KJV'
      },
      {
        id: 'innkeeper_hint_manger',
        condition: "quest_not_started('bethlehem_manger_visit')",
        text: 'There was a night when a child was laid in a manger nearby. Some say angels were seen in the fields.',
        scriptureRef: 'Luke 2:8-12 KJV'
      }
    ],
    questGiver: false,
    shopId: 'bethlehem_inn_food'
  },
  {
    id: 'bethlehem_shepherd',
    name: 'Shepherd of Bethlehem',
    role: 'shepherd',
    regionId: 'Bethlehem',
    spawnPosition: { x: 180, y: 5, z: 100 },
    dialogueTopics: [
      {
        id: 'shepherd_greeting',
        condition: 'always',
        text: 'We keep watch over our flock by night and by day. The hillside is quiet, yet full of stories.',
        scriptureRef: 'Luke 2:8 KJV'
      },
      {
        id: 'shepherd_angels_memory',
        condition: 'random_rare',
        text: 'There was a night when the sky was filled with light, and a voice said, Fear not.',
        scriptureRef: 'Luke 2:10-11 KJV'
      }
    ],
    questGiver: false
  },

  // ============================================================================
  // MAIN HUB NPCs
  // ============================================================================
  {
    id: 'hub_elder_greeter',
    name: 'Elder at the Gate',
    role: 'greeter',
    regionId: 'MainHub',
    spawnPosition: { x: 128, y: 5, z: 132 },
    dialogueTopics: [
      {
        id: 'elder_welcome',
        condition: 'always',
        text: 'Welcome, traveller. These paths will lead thee through Nazareth, Cana, Galilee, and Bethlehem.',
        scriptureRef: ''
      },
      {
        id: 'elder_instruction',
        condition: 'always',
        text: 'Step through a gate to enter a town. Mark well thy steps, for the journey may change thee.',
        scriptureRef: ''
      },
      {
        id: 'elder_blessing',
        condition: 'random_rare',
        text: 'The LORD bless thee and keep thee; the LORD make His face shine upon thee.',
        scriptureRef: 'Numbers 6:24-25 KJV'
      }
    ],
    questGiver: false
  }
];

// Create a map for fast lookup
export const NPCS_MAP: Map<string, NPCDefinition> = new Map(
  NPCS.map(npc => [npc.id, npc])
);
