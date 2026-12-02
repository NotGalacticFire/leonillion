import type { Category } from '../../types.ts';

/**
 * All-GTA series categories spanning GTA III through GTA VI (12 verified categories).
 */
export const SERIES_CATEGORIES: Category[] = [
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
  {
    id: 'sa-regions',
    era: 'series',
    label: 'San Andreas Atlas',
    prompt: 'Name a city or county on the GTA: San Andreas (2004) map.',
    scope: 'The three cities and five counties of the 2004 state of San Andreas.',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_San_Andreas',
      'https://gta.fandom.com/api.php?action=parse&page=State_of_San_Andreas_(3D_Universe)&format=json',
    ],
    missRevealId: 'bone-county',
    answers: [
      {
        id: 'los-santos',
        name: 'Los Santos',
        aliases: ['ls'],
        tier: 'familiar',
        reveal:
          'Modeled on Los Angeles, Los Santos is the largest city by both population and area in San Andreas.',
      },
      {
        id: 'las-venturas',
        name: 'Las Venturas',
        aliases: ['lv'],
        tier: 'familiar',
        reveal:
          'The neon desert casino city of Las Venturas hosts the Four Dragons and Caligula\'s Palace.',
      },
      {
        id: 'san-fierro',
        name: 'San Fierro',
        aliases: ['sf'],
        tier: 'fan-pick',
        reveal:
          'Built on a western peninsula inspired by San Francisco, San Fierro is home to CJ\'s Doherty garage.',
      },
      {
        id: 'red-county',
        name: 'Red County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Red County wraps north of Los Santos with small towns like Palomino Creek, Blueberry, and Dillimore.',
      },
      {
        id: 'bone-county',
        name: 'Bone County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Bone County\'s arid desert surrounds Las Venturas and hides the Verdant Meadows airstrip and Area 69.',
      },
      {
        id: 'flint-county',
        name: 'Flint County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Largely rural farmland and pine hills stretching between Los Santos and San Fierro.',
      },
      {
        id: 'tierra-robada',
        name: 'Tierra Robada',
        aliases: [],
        tier: 'legendary',
        reveal:
          'North of San Fierro across Gant Bridge, Tierra Robada holds Bayside, El Quebrados, and Mike Toreno\'s ranch.',
      },
      {
        id: 'whetstone',
        name: 'Whetstone',
        aliases: [],
        tier: 'legendary',
        reveal:
          'San Andreas\'s forested southwest corner is dominated by Mount Chiliad and the logging town of Angel Pine.',
      },
    ],
    outOfScope: [
      {
        match: ['blaine county'],
        message: 'Blaine County is GTA V — name one of the 8 regions from 2004 San Andreas.',
      },
      {
        match: ['grove street', 'vinewood', 'idlewood', 'angel pine', 'palomino creek'],
        message: "That's a town or neighborhood — name its city or county.",
      },
    ],
  },
  {
    id: 'vc-radio',
    era: 'series',
    label: '1986 FM Dial',
    prompt: 'Name a radio station from GTA: Vice City (2002).',
    scope: 'Any of the nine broadcast stations in the original 2002 game.',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_Vice_City_soundtrack',
      'https://gta.fandom.com/api.php?action=parse&page=Radio_Stations_in_GTA_Vice_City&format=json',
    ],
    missRevealId: 'vcpr',
    answers: [
      {
        id: 'flash-fm',
        name: 'Flash FM',
        aliases: ['flash'],
        tier: 'familiar',
        reveal:
          'Hosted by Toni, Flash FM defined 1986 Vice City pop with Hall & Oates, Laura Branigan, and Michael Jackson.',
      },
      {
        id: 'v-rock',
        name: 'V-Rock',
        aliases: ['vrock'],
        tier: 'familiar',
        reveal:
          'Lazlow spun hard rock and 80s metal on V-Rock, featuring fictional Scottish band Love Fist.',
      },
      {
        id: 'fever-105',
        name: 'Fever 105',
        aliases: ['fever'],
        tier: 'fan-pick',
        reveal:
          'Oliver "Ladykiller" Biscuit hosted Fever 105, spinning classic 80s disco, funk, and soul.',
      },
      {
        id: 'emotion-983',
        name: 'Emotion 98.3',
        aliases: ['emotion'],
        tier: 'fan-pick',
        reveal:
          'Fernando Martinez hosted Emotion 98.3, the home of dramatic 80s power ballads.',
      },
      {
        id: 'wave-103',
        name: 'Wave 103',
        aliases: ['wave'],
        tier: 'fan-pick',
        reveal:
          'Adam First played new wave and synth-pop on Wave 103, from Blondie to A Flock of Seagulls.',
      },
      {
        id: 'wildstyle',
        name: 'Wildstyle',
        aliases: ['wildstyle pirate radio'],
        tier: 'deep-cut',
        reveal:
          'Mr. Magic hosted Wildstyle Pirate Radio, bringing early hip-hop and electro to Vice City.',
      },
      {
        id: 'radio-espantoso',
        name: 'Radio Espantoso',
        aliases: ['espantoso'],
        tier: 'deep-cut',
        reveal:
          'Pepe hosted Radio Espantoso, blasting salsa, mambo, and Latin jazz across Little Havana.',
      },
      {
        id: 'vcpr',
        name: 'VCPR',
        aliases: ['vice city public radio'],
        tier: 'deep-cut',
        reveal:
          'Maurice Chavez tried (and failed) to keep Pressing Issues civil on Vice City Public Radio.',
      },
      {
        id: 'k-chat',
        name: 'K-Chat',
        aliases: ['kchat'],
        tier: 'legendary',
        reveal:
          'Amy Sheckenhausen interviewed Vice City oddballs and celebrities on talk station K-Chat.',
      },
    ],
    outOfScope: [
      {
        match: ['mp3 player', 'tape deck'],
        message: "Custom playlists don't count — name one of the nine broadcast stations.",
      },
    ],
  },
  {
    id: 'gtav-radio',
    era: 'series',
    label: 'Los Santos Dial',
    prompt: 'Name an original launch radio station from GTA V (2013).',
    scope:
      'Any of the 17 stations on the GTA V radio wheel at its 2013 launch (excluding Self Radio and later updates).',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_V_soundtrack',
      'https://gta.fandom.com/api.php?action=parse&page=Radio_Stations_in_GTA_V&format=json',
    ],
    missRevealId: 'radio-mirror-park',
    answers: [
      {
        id: 'rls-v',
        name: 'Radio Los Santos',
        aliases: ['rls'],
        tier: 'familiar',
        reveal:
          'Hosted by Big Boy, GTA V\'s Radio Los Santos brought contemporary hip-hop back to the iconic callsign.',
      },
      {
        id: 'lsrr',
        name: 'Los Santos Rock Radio',
        aliases: ['rock radio'],
        tier: 'familiar',
        reveal:
          'Kenny Loggins hosted Los Santos Rock Radio, steering classic rock across Southern San Andreas.',
      },
      {
        id: 'non-stop-pop',
        name: 'Non-Stop-Pop FM',
        aliases: ['non stop pop'],
        tier: 'familiar',
        reveal:
          'Cara Delevingne hosted Non-Stop-Pop FM, packed with dance-pop anthems across the decades.',
      },
      {
        id: 'west-coast-classics',
        name: 'West Coast Classics',
        aliases: ['wcc'],
        tier: 'familiar',
        reveal:
          'DJ Pooh hosted West Coast Classics, celebrating golden-era West Coast hip-hop.',
      },
      {
        id: 'rebel-radio',
        name: 'Rebel Radio',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Jesco White hosted Rebel Radio, blasting outlaw country out of Blaine County.',
      },
      {
        id: 'channel-x',
        name: 'Channel X',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Keith Morris of Black Flag and Circle Jerks hosted Channel X, dedicated to California punk.',
      },
      {
        id: 'radio-mirror-park',
        name: 'Radio Mirror Park',
        aliases: ['mirror park'],
        tier: 'fan-pick',
        reveal:
          'Twin Shadow hosted Radio Mirror Park, spinning indie synth-pop and chillwave.',
      },
      {
        id: 'east-los-fm',
        name: 'East Los FM',
        aliases: ['east los'],
        tier: 'fan-pick',
        reveal:
          'Don Cheto and Camilo Lara hosted East Los FM, mixing Mexican cumbia, ska, and regional hits.',
      },
      {
        id: 'flylo-fm',
        name: 'FlyLo FM',
        aliases: ['flylo'],
        tier: 'deep-cut',
        reveal:
          'Flying Lotus curated FlyLo FM with experimental beat music, IDM, and original tracks.',
      },
      {
        id: 'soulwax-fm',
        name: 'Soulwax FM',
        aliases: ['soulwax'],
        tier: 'deep-cut',
        reveal:
          'Belgian duo Soulwax mixed a nonstop electronic DJ set specifically for GTA V.',
      },
      {
        id: 'vinewood-boulevard',
        name: 'Vinewood Boulevard Radio',
        aliases: ['vbr'],
        tier: 'deep-cut',
        reveal:
          'Nate Williams and Stephen Pope of Wavves hosted Vinewood Boulevard Radio\'s modern garage rock.',
      },
      {
        id: 'space-1032',
        name: 'Space 103.2',
        aliases: ['space'],
        tier: 'deep-cut',
        reveal:
          'Bootsy Collins hosted Space 103.2, keeping classic funk and boogie alive in Los Santos.',
      },
      {
        id: 'wctr-v',
        name: 'West Coast Talk Radio',
        aliases: ['wctr'],
        tier: 'deep-cut',
        reveal:
          'Broadcast inside Los Santos, WCTR features Chakra Attack with JB Smoove and Chattersphere with Lazlow.',
      },
      {
        id: 'blaine-county-radio',
        name: 'Blaine County Radio',
        aliases: ['bcr', 'blaine county talk radio'],
        tier: 'deep-cut',
        reveal:
          'Only tunable outside Los Santos, Blaine County Radio airs conspiracy host Ron Jakowski.',
      },
      {
        id: 'the-blue-ark',
        name: 'The Blue Ark',
        aliases: ['blue ark'],
        tier: 'legendary',
        reveal:
          'Dub legend Lee "Scratch" Perry hosted The Blue Ark, spinning reggae, dancehall, and dub.',
      },
      {
        id: 'the-lowdown',
        name: 'The Lowdown 91.1',
        aliases: ['the lowdown', 'lowdown', 'lowdown 91.1'],
        tier: 'legendary',
        reveal:
          'Pam Grier hosted The Lowdown 91.1, a tribute to classic soul and R&B grooves.',
      },
      {
        id: 'worldwide-fm',
        name: 'WorldWide FM',
        aliases: ['worldwide'],
        tier: 'legendary',
        reveal:
          'Gilles Peterson hosted WorldWide FM, blending jazz-funk, lounge, and global beats.',
      },
    ],
    outOfScope: [
      {
        match: [
          'blonded',
          'blonded los santos',
          'ifruit radio',
          'the lab',
          'kult fm',
          'motomami',
          'lsur',
          'los santos underground radio',
          'self radio',
        ],
        message: 'Added in a later GTA V/Online update (or custom audio) — name a 2013 launch station.',
      },
    ],
  },
  {
    id: 'gta-antagonists',
    era: 'series',
    label: 'Public Enemies',
    prompt: 'Name a main story antagonist from GTA III through GTA V.',
    scope:
      'Primary villains and betrayers across the 3D and HD single-player stories (GTA III through GTA V).',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto',
      'https://gta.fandom.com/api.php?action=parse&page=Antagonist&format=json',
    ],
    missRevealId: 'dimitri-rascalov',
    answers: [
      {
        id: 'big-smoke',
        name: 'Big Smoke',
        aliases: ['melvin harris', 'smoke'],
        tier: 'familiar',
        reveal:
          'Melvin "Big Smoke" Harris betrayed Grove Street Families to build a drug empire in Los Santos.',
      },
      {
        id: 'frank-tenpenny',
        name: 'Frank Tenpenny',
        aliases: ['tenpenny', 'officer tenpenny'],
        tier: 'familiar',
        reveal:
          'Samuel L. Jackson voiced corrupt C.R.A.S.H. Officer Frank Tenpenny in GTA: San Andreas.',
      },
      {
        id: 'lance-vance',
        name: 'Lance Vance',
        aliases: ['lance'],
        tier: 'fan-pick',
        reveal:
          'Tommy Vercetti\'s Vice City partner turned on him in the final showdown at Vercetti Estate.',
      },
      {
        id: 'sonny-forelli',
        name: 'Sonny Forelli',
        aliases: ['sonny'],
        tier: 'fan-pick',
        reveal:
          'Forelli Crime Family boss Sonny sent Tommy Vercetti south to Vice City — then came to collect.',
      },
      {
        id: 'catalina',
        name: 'Catalina',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Catalina shot Claude in the opening seconds of GTA III and took over the Colombian Cartel.',
      },
      {
        id: 'dimitri-rascalov',
        name: 'Dimitri Rascalov',
        aliases: ['dimitri'],
        tier: 'fan-pick',
        reveal:
          'Dimitri betrayed both Mikhail Faustin and Niko Bellic to become GTA IV\'s ruthless mastermind.',
      },
      {
        id: 'devin-weston',
        name: 'Devin Weston',
        aliases: ['devin'],
        tier: 'fan-pick',
        reveal:
          'Billionaire investor Devin Weston stiffed the GTA V trio on a car boost and tried to have Michael killed.',
      },
      {
        id: 'steve-haines',
        name: 'Steve Haines',
        aliases: ['haines'],
        tier: 'fan-pick',
        reveal:
          'Corrupt FIB agent and TV host Steve Haines blackmailed Michael, Franklin, and Trevor throughout GTA V.',
      },
      {
        id: 'ryder-sa',
        name: 'Ryder',
        aliases: ['lance wilson'],
        tier: 'fan-pick',
        reveal:
          'Lance "Ryder" Wilson sided with Big Smoke and C.R.A.S.H. before CJ caught up with him in San Fierro.',
      },
      {
        id: 'ricardo-diaz',
        name: 'Ricardo Diaz',
        aliases: ['diaz'],
        tier: 'deep-cut',
        reveal:
          'Starfish Island drug baron Ricardo Diaz ambushed Tommy\'s deal at Vice City\'s docks.',
      },
      {
        id: 'salvatore-leone',
        name: 'Salvatore Leone',
        aliases: ['salvatore'],
        tier: 'deep-cut',
        reveal:
          'Leone Family Don Salvatore tried to blow Claude up in a rigged car in GTA III.',
      },
      {
        id: 'billy-grey',
        name: 'Billy Grey',
        aliases: ['billy'],
        tier: 'deep-cut',
        reveal:
          'Reckless Lost MC president Billy Grey fractured the club against Johnny Klebitz in The Lost and Damned.',
      },
      {
        id: 'eddie-pulaski',
        name: 'Eddie Pulaski',
        aliases: ['pulaski', 'officer pulaski'],
        tier: 'deep-cut',
        reveal:
          'Tenpenny\'s right-hand C.R.A.S.H. officer Eddie Pulaski met his end in the Bone County desert.',
      },
      {
        id: 'jimmy-pegorino',
        name: 'Jimmy Pegorino',
        aliases: ['pegorino', 'james pegorino'],
        tier: 'deep-cut',
        reveal:
          'Alderney mob boss Jimmy Pegorino pushed Niko into GTA IV\'s fateful final Deal-or-Revenge choice.',
      },
      {
        id: 'wei-cheng',
        name: 'Wei Cheng',
        aliases: ['cheng'],
        tier: 'legendary',
        reveal:
          'Triad boss Wei Cheng feuded with Trevor Philips after passing over Trevor Philips Enterprises.',
      },
      {
        id: 'jerry-martinez',
        name: 'Jerry Martinez',
        aliases: ['martinez'],
        tier: 'legendary',
        reveal:
          'Corrupt Fort Baxter sergeant Jerry Martinez got Victor Vance dishonorably discharged in Vice City Stories.',
      },
      {
        id: 'massimo-torini',
        name: 'Massimo Torini',
        aliases: ['torini'],
        tier: 'legendary',
        reveal:
          'Sicilian Mafia envoy Massimo Torini plotted to take Liberty City from Salvatore Leone in Liberty City Stories.',
      },
      {
        id: 'ray-bulgarin',
        name: 'Ray Bulgarin',
        aliases: ['bulgarin'],
        tier: 'legendary',
        reveal:
          'Russian crime boss Ray Bulgarin hounded Niko in GTA IV and clashed with Luis Lopez in The Ballad of Gay Tony.',
      },
    ],
  },
  {
    id: 'sa-gangs',
    era: 'series',
    label: 'San Andreas Turf',
    prompt: 'Name a street gang or crime syndicate in GTA: San Andreas.',
    scope: 'Named gangs, triads, and mafia families active in 1992 San Andreas.',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto:_San_Andreas',
      'https://gta.fandom.com/api.php?action=parse&page=Gangs_in_GTA_San_Andreas&format=json',
    ],
    missRevealId: 'da-nang-boys',
    answers: [
      {
        id: 'grove-street-families',
        name: 'Grove Street Families',
        aliases: ['grove street', 'gsf', 'families'],
        tier: 'familiar',
        reveal:
          'Wearing signature green, Grove Street Families is CJ and Sweet\'s home set in Ganton, Los Santos.',
      },
      {
        id: 'ballas',
        name: 'Ballas',
        aliases: [],
        tier: 'familiar',
        reveal:
          'The purple-clad Ballas are Grove Street\'s fiercest rivals across East Los Santos and Idlewood.',
      },
      {
        id: 'los-santos-vagos',
        name: 'Los Santos Vagos',
        aliases: ['vagos'],
        tier: 'fan-pick',
        reveal:
          'Sporting yellow bandanas, the Vagos control Los Santos\'s northeast barrios and hills.',
      },
      {
        id: 'varrios-los-aztecas',
        name: 'Varrios Los Aztecas',
        aliases: ['aztecas', 'los aztecas'],
        tier: 'fan-pick',
        reveal:
          'Led by Cesar Vialpando in turquoise colors, the Aztecas run El Corona\'s lowrider scene.',
      },
      {
        id: 'san-fierro-triads',
        name: 'San Fierro Triads',
        aliases: ['triads', 'mountain cloud boys', 'blood feather triad', 'red gecko tong'],
        tier: 'fan-pick',
        reveal:
          'Woozie\'s Mountain Cloud Boys branch of the San Fierro Triads partners with CJ to open The Four Dragons Casino.',
      },
      {
        id: 'russian-mafia',
        name: 'Russian Mafia',
        aliases: ['russians'],
        tier: 'deep-cut',
        reveal:
          'Russian arms dealers ally with Big Smoke and the Ballas in Los Santos during the story.',
      },
      {
        id: 'san-fierro-rifa',
        name: 'San Fierro Rifa',
        aliases: ['rifa'],
        tier: 'deep-cut',
        reveal:
          'Led by T-Bone Mendez, the San Fierro Rifa run drug manufacturing in Garcia and Doherty.',
      },
      {
        id: 'da-nang-boys',
        name: 'Da Nang Boys',
        aliases: ['da nang'],
        tier: 'deep-cut',
        reveal:
          'The Vietnamese Da Nang Boys clash violently with Woozie\'s Triads around San Fierro\'s docks.',
      },
      {
        id: 'loco-syndicate',
        name: 'Loco Syndicate',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Jizzy B., T-Bone Mendez, and Mike Toreno fronted the Loco Syndicate supplying Los Santos from San Fierro.',
      },
      {
        id: 'leone-family-sa',
        name: 'Leone Family',
        aliases: ['leone crime family'],
        tier: 'legendary',
        reveal:
          'Salvatore Leone\'s Liberty City family invests heavily in Caligula\'s Palace in Las Venturas.',
      },
      {
        id: 'sindacco-family',
        name: 'Sindacco Family',
        aliases: ['sindacco crime family'],
        tier: 'legendary',
        reveal:
          'Johnny Sindacco\'s family co-owns Caligula\'s Palace and tries to sabotage the Triads\' Four Dragons.',
      },
      {
        id: 'forelli-family-sa',
        name: 'Forelli Family',
        aliases: ['forelli crime family'],
        tier: 'legendary',
        reveal:
          'Marco Forelli\'s Liberty City crew holds a stake in Caligula\'s Palace — and sends CJ flying back to Saint Mark\'s Bistro.',
      },
    ],
  },
  {
    id: 'gta-brands',
    era: 'series',
    label: 'Consumer Culture',
    prompt: 'Name a fictional fast-food, coffee, or drink brand in the GTA series.',
    scope: 'In-universe restaurant, coffeehouse, soda, and beer brands across GTA.',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_V',
    ],
    missRevealId: 'up-n-atom',
    answers: [
      {
        id: 'cluckin-bell',
        name: "Cluckin' Bell",
        aliases: ['cluckin bell', 'clucking bell'],
        tier: 'familiar',
        reveal:
          'Where Big Smoke famously ordered two number 9s, a number 9 large, and a number 6 with extra dip.',
      },
      {
        id: 'burger-shot',
        name: 'Burger Shot',
        aliases: ['burgershot'],
        tier: 'familiar',
        reveal:
          'Home of the Bleeder Burger and the Heart Stopper across Vice City, San Andreas, Liberty City, and Los Santos.',
      },
      {
        id: 'sprunk',
        name: 'Sprunk',
        aliases: [],
        tier: 'familiar',
        reveal:
          'GTA\'s ubiquitous neon-green lemon-lime soda, stocked in vending machines across both 3D and HD games.',
      },
      {
        id: 'ecola',
        name: 'eCola',
        aliases: ['e cola'],
        tier: 'fan-pick',
        reveal:
          'Sprunk\'s perennial red cola rival, sold from vending machines and billboards across the series.',
      },
      {
        id: 'pisswasser',
        name: 'Pißwasser',
        aliases: ['pisswasser', 'piswasser'],
        tier: 'fan-pick',
        reveal:
          'The HD Universe\'s inescapable German export lager — even listed as PIS on the BAWSAQ exchange.',
      },
      {
        id: 'up-n-atom',
        name: 'Up-n-Atom Burger',
        aliases: ['up n atom', 'up n atom burger'],
        tier: 'deep-cut',
        reveal:
          'A retro 1950s burger chain in GTA V whose stock you can trade on the LCN exchange.',
      },
      {
        id: 'well-stacked-pizza',
        name: 'The Well Stacked Pizza Co.',
        aliases: ['well stacked pizza', 'pizza stack'],
        tier: 'deep-cut',
        reveal:
          'Known as Pizza Stack in Vice City and San Andreas, where Tommy and CJ could grab slices to heal.',
      },
      {
        id: 'bean-machine',
        name: 'Bean Machine',
        aliases: ['the bean machine', 'bean machine coffee'],
        tier: 'legendary',
        reveal:
          'A Liberty City and Los Santos coffeehouse chain returning across GTA IV, V, and VI.',
      },
      {
        id: 'taco-bomb',
        name: 'Taco Bomb',
        aliases: ['tacobomb'],
        tier: 'fan-pick',
        reveal: "Taco Bomb is GTA V's Mexican fast-food chain, with taco stands dotted around Los Santos.",
      },
      {
        id: 'logger-beer',
        name: 'Logger Beer',
        aliases: ['logger'],
        tier: 'fan-pick',
        reveal: "Logger is GTA's homegrown American beer, advertised across San Andreas.",
      },
      {
        id: 'patriot-beer',
        name: 'Patriot Beer',
        aliases: ['patriot'],
        tier: 'fan-pick',
        reveal: 'Patriot Beer sells itself on all-American flag-waving in its GTA V adverts.',
      },
      {
        id: 'lucky-plucker',
        name: 'Lucky Plucker',
        aliases: [],
        tier: 'deep-cut',
        reveal: "Lucky Plucker is a fried-chicken brand in GTA V, a rival to Cluckin' Bell.",
      },
      {
        id: 'pizza-this',
        name: 'Pizza This...',
        aliases: ['pizza this'],
        tier: 'deep-cut',
        reveal: 'Pizza This... is a pizza chain found in both GTA IV and GTA V.',
      },
      {
        id: 'hornys-burgers',
        name: "Horny's Burgers",
        aliases: ['hornys', 'hornys burgers', 'horny burgers'],
        tier: 'deep-cut',
        reveal: "Horny's Burgers is a GTA V burger joint with a cartoon bull mascot.",
      },
      {
        id: 'wigwam-burger',
        name: 'Wigwam Burger',
        aliases: ['wigwam'],
        tier: 'deep-cut',
        reveal: 'Wigwam Burger is a GTA V burger brand, with a branch on the Vespucci boardwalk.',
      },
      {
        id: 'chihuahua-hotdogs',
        name: 'Chihuahua Hotdogs',
        aliases: ['chihuahua hot dogs', 'chihuahua'],
        tier: 'deep-cut',
        reveal: 'Chihuahua Hotdogs runs hot dog stands around Los Santos in GTA V.',
      },
      {
        id: 'dusche-gold',
        name: 'Dusche Gold',
        aliases: ['dusche'],
        tier: 'deep-cut',
        reveal: 'Dusche Gold is a German-style beer brand in GTA V.',
      },
      {
        id: 'orang-o-tang',
        name: 'Orang-O-Tang',
        aliases: ['orangotang', 'orang o tang', 'orangutan'],
        tier: 'deep-cut',
        reveal: 'Orang-O-Tang is an orange soda brand in GTA V.',
      },
      {
        id: 'cherenkov-vodka',
        name: 'Cherenkov Vodka',
        aliases: ['cherenkov'],
        tier: 'deep-cut',
        reveal: 'Cherenkov is the vodka brand seen across GTA IV and GTA V.',
      },
      {
        id: 'bleuterd',
        name: "Bleuter'd Champagne",
        aliases: ['bleuterd', 'bleuter d'],
        tier: 'legendary',
        reveal: "Bleuter'd is GTA's champagne brand, a parody of high-end bubbly.",
      },
      {
        id: 'stronzo-beer',
        name: 'Stronzo',
        aliases: ['stronzo beer'],
        tier: 'legendary',
        reveal: 'Stronzo is an Italian-style beer brand in GTA V; its name is Italian slang for a jerk.',
      },
      {
        id: 'raine-water',
        name: 'Raine',
        aliases: ['raine water', 'rain water'],
        tier: 'legendary',
        reveal: 'Raine is the bottled water brand of GTA IV and GTA V.',
      },
      {
        id: 'junk-energy-drink',
        name: 'Junk Energy Drink',
        aliases: ['junk', 'junk energy'],
        tier: 'legendary',
        reveal: 'Junk is the energy drink brand of the HD-era GTA games.',
      },
    ],
  },
  {
    id: 'gta3-gangs',
    era: 'series',
    label: 'Liberty City 2001',
    prompt: 'Name a gang or crime family in Grand Theft Auto III (2001).',
    scope:
      'The eight major and minor criminal factions across Portland, Staunton Island, and Shoreside Vale.',
    sources: [
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_III',
      'https://gta.fandom.com/api.php?action=parse&page=Gangs_in_GTA_III&format=json',
    ],
    missRevealId: 'uptown-yardies',
    answers: [
      {
        id: 'leone-family',
        name: 'Leone Family',
        aliases: ['leone crime family', 'leones', 'mafia'],
        tier: 'familiar',
        reveal:
          'Saint Mark\'s shotgun-toting Mafia turn Portland into a death trap once Claude crosses Salvatore Leone.',
      },
      {
        id: 'triads-gta3',
        name: 'Triads',
        aliases: ['liberty city triads'],
        tier: 'familiar',
        reveal:
          'Operating out of Chinatown and the Belly-Up Fish Factory in Portland, the Triads feud bitterly with the Leones.',
      },
      {
        id: 'colombian-cartel',
        name: 'Colombian Cartel',
        aliases: ['cartel'],
        tier: 'fan-pick',
        reveal:
          'Led by Catalina and Miguel, the Cartel floods Liberty City with SPANK out of Fort Staunton and Cedar Grove.',
      },
      {
        id: 'yakuza-gta3',
        name: 'Yakuza',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Siblings Asuka and Kenji Kasen lead the Yakuza across Staunton Island, hiring Claude after he flees Portland.',
      },
      {
        id: 'diablos',
        name: 'Diablos',
        aliases: ['el burros gang'],
        tier: 'deep-cut',
        reveal:
          'El Burro\'s Hispanic street gang runs Hepburn Heights in Portland and cruises in flame-painted Stallions.',
      },
      {
        id: 'uptown-yardies',
        name: 'Uptown Yardies',
        aliases: ['yardies'],
        tier: 'deep-cut',
        reveal:
          'King Courtney\'s Jamaican gang rules Newport on Staunton Island in hopping hydraulic Yardie Lobos.',
      },
      {
        id: 'southside-hoods',
        name: 'Southside Hoods',
        aliases: ['red jacks', 'purple nines'],
        tier: 'legendary',
        reveal:
          'Split into the Red Jacks and rival Purple Nines, the Hoods patrol Wichita Gardens in Shoreside Vale.',
      },
      {
        id: 'forelli-brothers',
        name: 'Forelli Brothers',
        aliases: ['forelli family', 'forellis'],
        tier: 'legendary',
        reveal:
          'The weakened Forelli Brothers appear in early Portland hits — including rigging Mike "Lips" Forelli\'s car at Marco\'s Bistro.',
      },
    ],
  },
];
