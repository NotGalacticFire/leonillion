/**
 * FROZEN LAUNCH EDITION: First Dispatch (`first-dispatch-v1`)
 * Frozen on: 2026-12-01
 *
 * IMPORTANT: Never edit answer IDs or rarity tiers after launch — existing
 * friend challenge links depend on this exact ID-to-tier mapping.
 * To revise or publish a new puzzle, create a new versioned edition file
 * with a new `id` and register it in `src/data/editions/index.ts`.
 */

import type { Edition } from '../../types.ts';

export const FIRST_DISPATCH_V1: Edition = {
  id: 'first-dispatch-v1',
  title: 'First Dispatch',
  number: 1,
  activeFrom: null,
  frozenAt: '2026-12-01',
  categories: [
    {
      id: 'protagonists',
      era: 'series',
      label: 'Leading Roles',
      prompt: 'Name a GTA protagonist from GTA III onward.',
      scope:
        "Leads from GTA III (2001) through GTA VI, episodes and handhelds included. Online's silent character doesn't count.",
      sources: [
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto',
        'https://www.rockstargames.com/VI',
        'https://gta.fandom.com/api.php?action=parse&page=Protagonists&format=json',
      ],
      missRevealId: 'victor-vance',
      answers: [
        {
          id: 'carl-johnson',
          name: 'Carl Johnson',
          aliases: ['cj', 'carl'],
          tier: 'familiar',
          reveal:
            "CJ flew home to Los Santos in 1992 for his mother's funeral and got pulled straight back into Grove Street.",
        },
        {
          id: 'tommy-vercetti',
          name: 'Tommy Vercetti',
          aliases: ['tommy', 'vercetti'],
          tier: 'familiar',
          reveal:
            'Ray Liotta voiced Tommy, fresh from 15 years in prison when he lands in 1986 Vice City.',
        },
        {
          id: 'niko-bellic',
          name: 'Niko Bellic',
          aliases: ['niko', 'bellic'],
          tier: 'familiar',
          reveal:
            'Niko spent seven months on the cargo ship Platypus before it smuggled him into Liberty City.',
        },
        {
          id: 'franklin-clinton',
          name: 'Franklin Clinton',
          aliases: ['franklin'],
          tier: 'familiar',
          reveal:
            'Franklin was repossessing cars for Simeon Yetarian when he first crossed paths with Michael.',
        },
        {
          id: 'michael-de-santa',
          name: 'Michael De Santa',
          aliases: ['michael', 'mikey', 'michael townley', 'townley', 'de santa'],
          tier: 'familiar',
          reveal:
            'Born Michael Townley, he faked his death after a botched 2004 robbery in Ludendorff, North Yankton.',
        },
        {
          id: 'trevor-philips',
          name: 'Trevor Philips',
          aliases: ['trevor', 'trevor phillips', 'philips'],
          tier: 'familiar',
          reveal:
            'Trevor washed out of military pilot training and runs Trevor Philips Enterprises out of Sandy Shores.',
        },
        {
          id: 'claude',
          name: 'Claude',
          aliases: ['claude gta 3', 'claude gta iii'],
          tier: 'fan-pick',
          reveal:
            'Claude never speaks in GTA III; it opens with his girlfriend Catalina shooting him mid-robbery.',
        },
        {
          id: 'jason-duval',
          name: 'Jason Duval',
          aliases: ['jason', 'duval'],
          tier: 'fan-pick',
          reveal:
            "Rockstar's pre-launch profile: Jason grew up around grifters and crooks, then tried the Army to shake it off.",
        },
        {
          id: 'lucia-caminos',
          name: 'Lucia Caminos',
          aliases: ['lucia', 'caminos'],
          tier: 'fan-pick',
          reveal:
            "Rockstar's pre-launch profile: Lucia's father taught her to fight as soon as she could walk.",
        },
        {
          id: 'johnny-klebitz',
          name: 'Johnny Klebitz',
          aliases: ['johnny', 'klebitz'],
          tier: 'deep-cut',
          reveal:
            "Johnny was vice president of The Lost MC's Alderney chapter in The Lost and Damned (2009).",
        },
        {
          id: 'luis-lopez',
          name: 'Luis Fernando Lopez',
          aliases: ['luis', 'luis lopez', 'lopez'],
          tier: 'deep-cut',
          reveal:
            'Luis was bodyguard and business partner to nightclub king "Gay" Tony Prince in The Ballad of Gay Tony.',
        },
        {
          id: 'toni-cipriani',
          name: 'Toni Cipriani',
          aliases: ['toni', 'cipriani', 'tony cipriani'],
          tier: 'deep-cut',
          reveal:
            'Toni handed Claude jobs in GTA III, then got his own game: Liberty City Stories (2005).',
        },
        {
          id: 'victor-vance',
          name: 'Victor Vance',
          aliases: ['vic', 'vic vance', 'victor', 'vance'],
          tier: 'deep-cut',
          reveal:
            'Vic dies in a botched drug deal at the start of Vice City; Vice City Stories rewinds to 1984 to tell his story.',
        },
        {
          id: 'huang-lee',
          name: 'Huang Lee',
          aliases: ['huang'],
          tier: 'deep-cut',
          reveal:
            "Huang came to Liberty City to deliver his family's Yu Jian sword and was robbed and left for dead on arrival.",
        },
        {
          id: 'mike-advance',
          name: 'Mike',
          aliases: ['mike gta advance'],
          tier: 'legendary',
          reveal:
            'Mike led GTA Advance (2004) on Game Boy Advance, set in Liberty City in 2000 — one year before GTA III.',
        },
      ],
      outOfScope: [
        {
          match: ['claude speed'],
          message: "Claude Speed led GTA 2. This sheet starts at GTA III (plain 'Claude' works).",
        },
        {
          match: ['travis', 'troy', 'ulrika', 'kivlov', 'mikki', 'katie', 'bubba', 'divine'],
          message: "That's a 1997 original. This sheet starts at GTA III.",
        },
        {
          match: ['gta online protagonist', 'online protagonist', 'online character'],
          message: "Online's silent character doesn't count.",
        },
        {
          match: ['lamar', 'ryder', 'big smoke', 'roman', 'lester', 'chop', 'sweet'],
          message: 'Great character, not a lead.',
        },
      ],
    },
    {
      id: 'sa-radio',
      era: 'series',
      label: 'San Andreas Airwaves',
      prompt: 'Name a radio station from GTA: San Andreas.',
      scope:
        "Any of the 11 broadcast stations in the original 2004 game. The custom User Track Player doesn't count.",
      sources: [
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_San_Andreas_soundtrack',
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_San_Andreas',
        'https://gta.fandom.com/api.php?action=parse&page=Radio_Stations_in_GTA_San_Andreas&format=json',
      ],
      missRevealId: 'wctr',
      answers: [
        {
          id: 'radio-los-santos',
          name: 'Radio Los Santos',
          aliases: ['rls', 'radio ls', 'los santos radio'],
          tier: 'familiar',
          reveal:
            'Julio G hosted Radio Los Santos, the home of West Coast hip-hop and gangsta rap.',
        },
        {
          id: 'k-dst',
          name: 'K-DST',
          aliases: ['the dust', 'k dust'],
          tier: 'familiar',
          reveal:
            'K-DST, "The Dust," was hosted by Tommy "The Nightmare" Smith, voiced by Axl Rose.',
        },
        {
          id: 'k-rose',
          name: 'K-Rose',
          aliases: [],
          tier: 'familiar',
          reveal:
            'K-Rose broadcast classic country out of Bone County, hosted by Mary-Beth Maybell.',
        },
        {
          id: 'radio-x',
          name: 'Radio X',
          aliases: [],
          tier: 'fan-pick',
          reveal: 'Radio X, hosted by Sage, mixed alternative rock, metal, and grunge.',
        },
        {
          id: 'bounce-fm',
          name: 'Bounce FM',
          aliases: ['bounce'],
          tier: 'fan-pick',
          reveal:
            "Bounce FM's host, The Funktipus, was voiced by funk legend George Clinton.",
        },
        {
          id: 'playback-fm',
          name: 'Playback FM',
          aliases: ['playback'],
          tier: 'fan-pick',
          reveal:
            'Playback FM broadcast classic East Coast hip-hop from San Fierro, hosted by Forth Right MC.',
        },
        {
          id: 'csr-1039',
          name: 'CSR 103.9',
          aliases: ['csr', 'contemporary soul radio'],
          tier: 'deep-cut',
          reveal:
            'Contemporary Soul Radio spun new jack swing out of San Fierro, hosted by Phillip "PM" Michaels.',
        },
        {
          id: 'sf-ur',
          name: 'SF-UR',
          aliases: ['san fierro underground radio'],
          tier: 'deep-cut',
          reveal: 'San Fierro Underground Radio played house music with host Hans Oberlander.',
        },
        {
          id: 'k-jah-west',
          name: 'K-JAH West',
          aliases: ['kjah', 'k jah'],
          tier: 'deep-cut',
          reveal:
            'K-JAH West brought reggae, dub, and dancehall, hosted by Marshall Peters and Johnny Lawton.',
        },
        {
          id: 'wctr',
          name: 'WCTR',
          aliases: ['west coast talk radio'],
          tier: 'deep-cut',
          reveal:
            "On WCTR's Entertaining America, host Billy Dexter dies on air and Lazlow takes over the show.",
        },
        {
          id: 'master-sounds',
          name: 'Master Sounds 98.3',
          aliases: ['master sounds'],
          tier: 'legendary',
          reveal:
            'Johnny "The Love Giant" Parkinson spun rare groove and classic funk on Master Sounds 98.3.',
        },
      ],
      outOfScope: [
        {
          match: ['user track player', 'user tracks', 'mixtape'],
          message: "Custom tracks don't count. Name one of the 11 broadcast stations.",
        },
        {
          match: [
            'flash fm',
            'v rock',
            'fever 105',
            'wave 103',
            'emotion 98.3',
            'wildstyle',
            'radio espantoso',
            'vcpr',
            'k chat',
            'non stop pop',
            'los santos rock radio',
            'west coast classics',
            'channel x',
            'radio mirror park',
            'flylo fm',
            'lips 106',
            'chatterbox',
            'head radio',
            'rise fm',
            'msx fm',
            'liberty rock radio',
            'vladivostok fm',
            'the journey',
            'electro choc',
          ],
          message: "Right series, wrong station list. That one's not in San Andreas.",
        },
      ],
    },
    {
      id: 'gtav-heists',
      era: 'series',
      label: 'Story Mode Scores',
      prompt: "Name a heist from GTA V's story mode.",
      scope:
        "The six main heists Michael, Franklin, and Trevor pull. GTA Online heists don't count.",
      sources: [
        'https://www.ign.com/wikis/gta-5/Heists',
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto_V',
        'https://gta.fandom.com/api.php?action=parse&page=Heists_in_GTA_V&format=json',
      ],
      missRevealId: 'blitz-play',
      answers: [
        {
          id: 'the-big-score',
          name: 'The Big Score',
          aliases: ['union depository', 'union depository heist'],
          tier: 'familiar',
          reveal:
            "The finale: cracking the Union Depository's gold vault, played Subtle or Obvious.",
        },
        {
          id: 'jewel-store-job',
          name: 'The Jewel Store Job',
          aliases: [
            'jewel store',
            'jewelry store',
            'jewellery store',
            'jewel store heist',
            'jewelry store heist',
            'vangelico',
            'vangelico heist',
          ],
          tier: 'familiar',
          reveal:
            'Vangelico in Rockford Hills, done Smart (BZ gas in the air vents) or Loud.',
        },
        {
          id: 'paleto-score',
          name: 'The Paleto Score',
          aliases: ['paleto', 'paleto bay', 'paleto bay heist', 'paleto bank'],
          tier: 'fan-pick',
          reveal:
            'Armored up with a minigun, the crew robbed the Blaine County Savings Bank in Paleto Bay.',
        },
        {
          id: 'bureau-raid',
          name: 'The Bureau Raid',
          aliases: ['fib heist', 'fib raid', 'fib building heist', 'bureau heist'],
          tier: 'fan-pick',
          reveal:
            'The crew hit FIB Headquarters — Covert via fire crew or by Roof entry — to wipe incriminating files.',
        },
        {
          id: 'merryweather-heist',
          name: 'The Merryweather Heist',
          aliases: ['merryweather', 'port of los santos heist', 'port heist'],
          tier: 'deep-cut',
          reveal:
            "Trevor's pick: stealing a Merryweather weapon device at the Port of Los Santos, via Freighter or Offshore.",
        },
        {
          id: 'blitz-play',
          name: 'Blitz Play',
          aliases: ['blitz', 'armored truck heist', 'armoured truck heist'],
          tier: 'legendary',
          reveal:
            "A garbage truck, a tow truck, and an armored IAA Securicar van — all pulled on the FIB's Steve Haines' orders.",
        },
      ],
      outOfScope: [
        {
          match: [
            'fleeca job',
            'fleeca',
            'prison break',
            'humane labs',
            'humane labs raid',
            'series a funding',
            'pacific standard',
            'pacific standard job',
            'doomsday heist',
            'diamond casino heist',
            'casino heist',
            'cayo perico',
            'cayo perico heist',
            'cluckin bell farm raid',
          ],
          message: "That's a GTA Online heist. This sheet is story mode only.",
        },
        {
          match: ['three leaf clover', 'bank of liberty'],
          message: "That's GTA IV's bank job.",
        },
      ],
    },
    {
      id: 'vc-neighborhoods',
      era: 'series',
      label: 'Vice City, 1986',
      prompt: 'Name a neighborhood in GTA: Vice City (2002).',
      scope:
        "Named districts and zones of the 1986 city. Landmarks and whole islands don't count.",
      sources: [
        'https://en.wikipedia.org/wiki/Vice_City_(Grand_Theft_Auto)',
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Vice_City',
        'https://gta.fandom.com/api.php?action=parse&page=Vice_City_(3D_Universe)&format=json',
      ],
      missRevealId: 'escobar-international',
      answers: [
        {
          id: 'ocean-beach',
          name: 'Ocean Beach',
          aliases: [],
          tier: 'familiar',
          reveal: "Tommy's first safehouse, the Ocean View Hotel, sits in Ocean Beach.",
        },
        {
          id: 'downtown',
          name: 'Downtown',
          aliases: ['downtown vice city'],
          tier: 'familiar',
          reveal:
            "Downtown is Vice City's business sector, bordered by Little Haiti to the south.",
        },
        {
          id: 'starfish-island',
          name: 'Starfish Island',
          aliases: ['starfish'],
          tier: 'fan-pick',
          reveal:
            'One Starfish Island mansion has a swimming pool shaped like the Rockstar logo.',
        },
        {
          id: 'little-havana',
          name: 'Little Havana',
          aliases: ['havana'],
          tier: 'fan-pick',
          reveal: "The in-game tourist guide's Little Havana tip: stop by Café Robina.",
        },
        {
          id: 'little-haiti',
          name: 'Little Haiti',
          aliases: ['haiti'],
          tier: 'fan-pick',
          reveal: 'The tourist guide sends visitors to Auntie Poulet for "voodoo and gumbo."',
        },
        {
          id: 'vice-point',
          name: 'Vice Point',
          aliases: [],
          tier: 'fan-pick',
          reveal:
            "Vice Point is the city's most populous neighborhood, holding both North Point Mall and the Malibu Club.",
        },
        {
          id: 'washington-beach',
          name: 'Washington Beach',
          aliases: ['washington'],
          tier: 'fan-pick',
          reveal:
            "Tucked between Ocean Beach and Vice Point, Washington Beach is home to Ken Rosenberg's law office and the open-air Washington Mall.",
        },
        {
          id: 'escobar-international',
          name: 'Escobar International',
          aliases: [
            'escobar',
            'escobar airport',
            'escobar international airport',
            'vice city airport',
            'airport',
          ],
          tier: 'deep-cut',
          reveal:
            'Walk into its south terminal and metal detectors leave your weapons outside.',
        },
        {
          id: 'leaf-links',
          name: 'Leaf Links',
          aliases: ['leaf links golf course', 'golf course'],
          tier: 'deep-cut',
          reveal:
            'The Leaf Links Golf and Country Club stretches across its own chain of islands.',
        },
        {
          id: 'prawn-island',
          name: 'Prawn Island',
          aliases: ['prawn'],
          tier: 'deep-cut',
          reveal:
            'Apart from Vice City Beach, Prawn Island is the only area open from the very start.',
        },
        {
          id: 'viceport',
          name: 'Viceport',
          aliases: ['vice port'],
          tier: 'deep-cut',
          reveal: 'Stylized "VicePort," it is the city\'s industrial port on the mainland.',
        },
        {
          id: 'junk-yard',
          name: 'Junk Yard',
          aliases: ['junkyard'],
          tier: 'legendary',
          reveal:
            'The Junk Yard is a zone in western Little Haiti with its own on-screen area name.',
        },
      ],
      outOfScope: [
        {
          match: ['fort baxter', 'fort baxter air base'],
          message: 'Fort Baxter is a Vice City Stories thing.',
        },
        {
          match: ['vice city beach', 'beach', 'mainland', 'vice city mainland', 'ocean bay'],
          message: "That's a whole island or bay. Name a neighborhood.",
        },
        {
          match: [
            'malibu club',
            'north point mall',
            'ocean view hotel',
            'vercetti estate',
            'hyman memorial stadium',
          ],
          message: "That's a landmark. Name the neighborhood it's in.",
        },
      ],
    },
    {
      id: 'niko-hangouts',
      era: 'series',
      label: 'Liberty City Social Calendar',
      prompt: 'Name a friend or girlfriend Niko can take out in GTA IV.',
      scope:
        "The base game's five friends and five girlfriends. Episode characters don't count.",
      sources: [
        'https://en.wikipedia.org/wiki/List_of_Grand_Theft_Auto_IV_characters',
        'https://en.wikipedia.org/wiki/Grand_Theft_Auto_IV',
        'https://gta.fandom.com/api.php?action=parse&page=Friendships_in_GTA_IV&format=json',
        'https://gta.fandom.com/api.php?action=parse&page=Girlfriends_in_GTA_IV&format=json',
      ],
      missRevealId: 'kiki-jenkins',
      answers: [
        {
          id: 'roman-bellic',
          name: 'Roman Bellic',
          aliases: ['roman', 'cousin roman'],
          tier: 'familiar',
          reveal:
            "At 75% like, Roman's cab firm gives Niko free rides. And yes, he'll ask about bowling.",
        },
        {
          id: 'little-jacob',
          name: 'Little Jacob',
          aliases: ['jacob', 'lil jacob'],
          tier: 'fan-pick',
          reveal: 'Get Jacob to 75% like and he sells guns out of his trunk at a 30% discount.',
        },
        {
          id: 'brucie-kibbutz',
          name: 'Brucie Kibbutz',
          aliases: ['brucie', 'kibbutz'],
          tier: 'fan-pick',
          reveal: "Brucie's favor is a free helicopter ride across Liberty City.",
        },
        {
          id: 'packie-mcreary',
          name: 'Packie McReary',
          aliases: ['packie', 'patrick mcreary'],
          tier: 'fan-pick',
          reveal: "Packie's favor is a car bomb, rigged on request.",
        },
        {
          id: 'dwayne-forge',
          name: 'Dwayne Forge',
          aliases: ['dwayne'],
          tier: 'deep-cut',
          reveal:
            "Dwayne's backup crew only exists if Niko spares him in the Playboy X choice.",
        },
        {
          id: 'michelle',
          name: 'Michelle',
          aliases: ['karen'],
          tier: 'deep-cut',
          reveal:
            "Michelle is one of Niko's two storyline girlfriends; the other is Kate McReary.",
        },
        {
          id: 'kate-mcreary',
          name: 'Kate McReary',
          aliases: ['kate'],
          tier: 'deep-cut',
          reveal: "Packie's sister Kate is the one girlfriend who never invites Niko in.",
        },
        {
          id: 'carmen-ortiz',
          name: 'Carmen Ortiz',
          aliases: ['carmen'],
          tier: 'legendary',
          reveal:
            'Carmen, a nurse from love-meet.net, can talk Niko through a health boost over the phone.',
        },
        {
          id: 'alex-chilton',
          name: 'Alexandra Chilton',
          aliases: ['alex', 'alex chilton', 'alexandra'],
          tier: 'legendary',
          reveal:
            'Found on craplist.net, Alex can get Niko a 50% discount at clothing stores for 24 hours.',
        },
        {
          id: 'kiki-jenkins',
          name: 'Kiki Jenkins',
          aliases: ['kiki'],
          tier: 'legendary',
          reveal:
            'Kiki, a lawyer from love-meet.net, can clear up to a three-star wanted level with a phone call.',
        },
      ],
      outOfScope: [
        {
          match: ['mallorie'],
          message: "Mallorie is Roman's girlfriend, not one of Niko's hangouts.",
        },
        {
          match: ['johnny klebitz', 'luis', 'tony prince', 'gay tony', 'armando', 'henrique', 'jim'],
          message: "Episode friends don't count.",
        },
      ],
    },
  ],
};
