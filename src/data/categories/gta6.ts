import type { Category } from '../../types.ts';

/**
 * Eight spoiler-free GTA VI–only categories (~109 verified answers) sourced from
 * Rockstar's official GTA VI Leonida guide, cast profiles, radio credits, and trailers.
 */
export const VI_CATEGORIES: Category[] = [
  {
    id: 'vi-regions',
    era: 'gta6',
    label: 'Welcome to Leonida',
    prompt: 'Name one of the six official regions of Leonida in GTA VI.',
    scope: "The six regions profiled in Rockstar's official GTA VI Leonida guide.",
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=GTA_VI_Website&format=json',
    ],
    missRevealId: 'port-gellhorn',
    answers: [
      {
        id: 'vice-city-vi',
        name: 'Vice City',
        aliases: ['vc'],
        tier: 'familiar',
        reveal:
          'Rockstar\'s GTA VI guide bills modern Vice City as "the sun and fun capital of America," stretching from Ocean Beach to Little Cuba and VC Port.',
      },
      {
        id: 'leonida-keys',
        name: 'Leonida Keys',
        aliases: ['the keys', 'keys'],
        tier: 'fan-pick',
        reveal:
          'A tropical archipelago sitting on the doorstep of "some of the most beautiful and dangerous waters in all of America."',
      },
      {
        id: 'grassrivers',
        name: 'Grassrivers',
        aliases: ['the grassrivers'],
        tier: 'fan-pick',
        reveal:
          "Leonida's primordial mangrove wetlands, home to gators, airboats, and weirder backwater discoveries.",
      },
      {
        id: 'port-gellhorn',
        name: 'Port Gellhorn',
        aliases: ['gellhorn'],
        tier: 'deep-cut',
        reveal:
          'A faded Leonida coast vacation spot of empty strip malls, cheap motels, dirt bikes, and pawn shops.',
      },
      {
        id: 'ambrosia',
        name: 'Ambrosia',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'In the heart of Leonida, the Allied Crystal sugar refinery provides the jobs while a local biker gang provides almost everything else.',
      },
      {
        id: 'mount-kalaga',
        name: 'Mount Kalaga National Park',
        aliases: ['mount kalaga', 'mt kalaga', 'kalaga', 'kalaga national park'],
        tier: 'legendary',
        reveal:
          'A northern border landmark offering hunting, fishing, off-road trails, and backwoods mystics.',
      },
    ],
    outOfScope: [
      {
        match: ['miami', 'florida', 'everglades', 'florida keys', 'key west'],
        message: "That's the real-world Florida inspiration — name its GTA VI Leonida counterpart.",
      },
      {
        match: ['los santos', 'blaine county', 'liberty city', 'alderney', 'san fierro', 'las venturas'],
        message: 'Wrong state — name one of the six regions of Leonida in GTA VI.',
      },
    ],
  },
  {
    id: 'vi-cast',
    era: 'gta6',
    label: 'Faces of Leonida',
    prompt: "Name a character or duo profiled on Rockstar's official GTA VI website.",
    scope:
      "The eight cast profiles on Rockstar's official GTA VI site — individual duo members count too.",
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=GTA_VI_Website&format=json',
    ],
    missRevealId: 'boobie-ike',
    answers: [
      {
        id: 'lucia-caminos-vi',
        name: 'Lucia Caminos',
        aliases: ['lucia', 'caminos'],
        tier: 'familiar',
        reveal:
          "Rockstar's official profile notes Lucia's father taught her to fight as soon as she could walk.",
      },
      {
        id: 'jason-duval-vi',
        name: 'Jason Duval',
        aliases: ['jason', 'duval'],
        tier: 'familiar',
        reveal:
          'Jason grew up around grifters and crooks, tried a stint in the Army, and wound up running jobs in the Keys.',
      },
      {
        id: 'boobie-ike',
        name: 'Boobie Ike',
        aliases: ['boobie', 'ike'],
        tier: 'fan-pick',
        reveal:
          'A Vice City legend whose empire spans real estate, a recording studio, and the Jack of Hearts strip club.',
      },
      {
        id: 'real-dimez',
        name: 'Real Dimez',
        aliases: ['real dimes'],
        tier: 'fan-pick',
        reveal:
          'High-school friends Bae-Luxe and Roxy turned viral social-media hooks into a deal with Only Raw Records.',
      },
      {
        id: 'cal-hampton',
        name: 'Cal Hampton',
        aliases: ['cal', 'hampton'],
        tier: 'deep-cut',
        reveal:
          "Jason's conspiracy-minded friend feels safest at home snooping on Coast Guard comms with a few beers.",
      },
      {
        id: 'drequan-priest',
        name: "Dre'Quan Priest",
        aliases: ['drequan', 'dre quan', 'priest', 'dre quan priest'],
        tier: 'deep-cut',
        reveal:
          "More music hustler than gangster, Dre'Quan is building Only Raw Records in Vice City.",
      },
      {
        id: 'raul-bautista',
        name: 'Raul Bautista',
        aliases: ['raul', 'bautista'],
        tier: 'deep-cut',
        reveal:
          'A seasoned, charming bank robber always scouting talent ready to chase bigger scores.',
      },
      {
        id: 'brian-heder',
        name: 'Brian Heder',
        aliases: ['brian', 'heder'],
        tier: 'legendary',
        reveal:
          'A veteran Keys drug runner who moves product out of his boatyard alongside his third wife, Lori.',
      },
      {
        id: 'bae-luxe',
        name: 'Bae-Luxe',
        aliases: ['baeluxe', 'bae luxe'],
        tier: 'legendary',
        reveal:
          'One half of Vice City viral rap duo Real Dimez alongside longtime friend Roxy.',
      },
      {
        id: 'roxy-vi',
        name: 'Roxy',
        aliases: [],
        tier: 'legendary',
        reveal:
          "One half of Vice City rap duo Real Dimez, signed to Dre'Quan Priest's Only Raw Records.",
      },
    ],
    outOfScope: [
      {
        match: ['tommy vercetti', 'lance vance', 'ken rosenberg', 'ricardo diaz'],
        message: "That's 1986 Vice City — name someone from Rockstar's official GTA VI cast.",
      },
    ],
  },
  {
    id: 'vi-radio',
    era: 'gta6',
    label: 'Leonida Airwaves',
    prompt: 'Name a radio station in Grand Theft Auto VI.',
    scope: 'Any of the music or talk stations broadcasting across Leonida in GTA VI.',
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=Radio_Stations_in_GTA_VI&format=json',
    ],
    missRevealId: 'cocoteo-fm',
    answers: [
      {
        id: 'vi-flash-fm',
        name: 'Flash FM',
        aliases: ['flash'],
        tier: 'familiar',
        reveal:
          'Vice City\'s flagship pop callsign returns on the modern Leonida radio dial — now streamable on foot via earbuds too.',
      },
      {
        id: 'vi-v-rock',
        name: 'V-Rock',
        aliases: ['vrock'],
        tier: 'familiar',
        reveal:
          'Hosted by The Buck (Lindsey Buckingham), V-Rock brings classic and hard rock back to Vice City.',
      },
      {
        id: 'vi-emotion-983',
        name: 'Emotion 98.3',
        aliases: ['emotion'],
        tier: 'familiar',
        reveal:
          'Doug Stanhope voices host Doug Van Dyke on GTA VI\'s soft-rock and power-ballad station Emotion 98.3.',
      },
      {
        id: 'vice-city-fm',
        name: 'Vice City FM',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Weird Al Yankovic and Brigitte Nielsen co-host 1980s pop hits on 102.2 Vice City FM.',
      },
      {
        id: 'vi-wktt',
        name: 'WKTT',
        aliases: ['wktt talk radio'],
        tier: 'fan-pick',
        reveal:
          'Conservative talk radio WKTT airs across Leonida, featuring The Richard Bastion Show voiced by Jason Sudeikis.',
      },
      {
        id: 'vcrr',
        name: 'VCRR',
        aliases: ['vice city rap radio'],
        tier: 'fan-pick',
        reveal:
          'Hosted by JT and DJ Stevie J on 92.3 FM, VCRR spins contemporary rap and chart hip-hop across Vice City.',
      },
      {
        id: 'cocoteo-fm',
        name: 'Cocoteo FM',
        aliases: ['cocoteo'],
        tier: 'fan-pick',
        reveal:
          'Bad Bunny and RaiNao host Cocoteo FM, Leonida\'s home for reggaeton, dembow, bachata, and merengue.',
      },
      {
        id: 'dirty-south-classics',
        name: 'Dirty South Classics',
        aliases: ['dirty south'],
        tier: 'fan-pick',
        reveal:
          'Dirty South Classics celebrates Southern hip-hop anthems and bounce across the State of Leonida.',
      },
      {
        id: 'back-country-radio',
        name: 'Back Country Radio',
        aliases: ['back country'],
        tier: 'deep-cut',
        reveal:
          'Broadcasting out to Leonida\'s rural highways and wetlands, Back Country Radio spins country staples.',
      },
      {
        id: 'honey-fm',
        name: 'Honey FM',
        aliases: ['honey'],
        tier: 'deep-cut',
        reveal:
          'TLC\'s Chilli and T-Boz host 90.0 Honey FM, dedicated to 1990s R&B and classic soul.',
      },
      {
        id: 'circoloco-radio',
        name: 'CircoLoco Records Radio',
        aliases: ['circoloco', 'circoloco radio'],
        tier: 'deep-cut',
        reveal:
          'DJ Seth Troxler hosts CircoLoco Records Radio, spotlighting club and house cuts from Rockstar\'s joint label.',
      },
      {
        id: 'stockyard-fm',
        name: 'Stockyard FM',
        aliases: ['stockyard radio'],
        tier: 'deep-cut',
        reveal:
          'PinkPantheress and The Dare voice hosts Victoria and Harrison on indie-dance station Stockyard FM.',
      },
      {
        id: 'radio-la-ola',
        name: 'Radio La Ola',
        aliases: ['la ola'],
        tier: 'deep-cut',
        reveal:
          'Gloria Estefan and Emilio Estefan host classic salsa, Cuban, and Caribbean sounds on 106.5 Radio La Ola.',
      },
      {
        id: 'gloriana-blues',
        name: 'Gloriana Blues Radio',
        aliases: ['gloriana blues'],
        tier: 'deep-cut',
        reveal:
          'Keith Richards and Buddy Guy co-host 107.3 Gloriana Blues Radio, spanning historic and electric blues.',
      },
      {
        id: 'the-wipe',
        name: 'The Wipe',
        aliases: ['wipe'],
        tier: 'deep-cut',
        reveal:
          'Satirical Leonida talk station 92.0 The Wipe features shows hosted by John Leguizamo, Anitta, and Janelle James.',
      },
      {
        id: 'leonida-jazz',
        name: 'Leonida Jazz Radio',
        aliases: ['leonida jazz'],
        tier: 'legendary',
        reveal:
          'Randy Brecker and Stanley Clarke host jazz fusion and instrumental classics on 100.5 Leonida Jazz Radio.',
      },
      {
        id: 'kaleidoscope-fm',
        name: 'Kaleidoscope FM',
        aliases: ['kaleidoscope'],
        tier: 'legendary',
        reveal:
          'Jeremy Irons hosts 103.1 Kaleidoscope FM, curating eclectic global tracks and rare covers.',
      },
      {
        id: 'symphony-fm',
        name: 'Symphony FM',
        aliases: ['symphony'],
        tier: 'legendary',
        reveal:
          'Concert pianist Yuja Wang hosts orchestral works across 96.0 Symphony FM.',
      },
      {
        id: 'afrobank-fm',
        name: 'AfroBank FM',
        aliases: ['afrobank'],
        tier: 'legendary',
        reveal:
          'AfroBank FM brings Afrobeats and contemporary African club sounds to Vice City.',
      },
      {
        id: 'radio-on-u',
        name: 'Radio On-U',
        aliases: ['on u', 'radio on u'],
        tier: 'legendary',
        reveal:
          'Producer Adrian Sherwood hosts dub and reggae cuts from his On-U Sound imprint on 95.5 FM.',
      },
      {
        id: 'the-chamber',
        name: 'The Chamber 106.6',
        aliases: ['the chamber', 'chamber 106.6'],
        tier: 'legendary',
        reveal:
          'The Chamber 106.6 rounds out Leonida\'s heavy rock and underground rotation.',
      },
      {
        id: 'the-vault-radio',
        name: 'The Vault Radio',
        aliases: ['vault radio'],
        tier: 'legendary',
        reveal:
          'A hidden rave station unlocked by scanning a pink gas-mask poster inside Vice City\'s Vault Nightclub.',
      },
      {
        id: 'sniper-of-la-perle',
        name: 'The Sniper of La Perle',
        aliases: ['sniper of la perle'],
        tier: 'legendary',
        reveal:
          'Hosted by Kodak Black and presented by Michaël Brun, spotlighting Haitian and Caribbean music.',
      },
    ],
  },
  {
    id: 'vi-districts',
    era: 'gta6',
    label: 'Modern Vice City',
    prompt: 'Name a neighborhood or island district of Vice City in GTA VI.',
    scope: 'Named beach, island, and mainland neighborhoods of HD-era Vice City.',
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=Vice_City_(HD_Universe)&format=json',
    ],
    missRevealId: 'little-cuba',
    answers: [
      {
        id: 'vi-ocean-beach',
        name: 'Ocean Beach',
        aliases: [],
        tier: 'familiar',
        reveal:
          'Vice Beach\'s neon art-deco strip of pastel hotels, white sands, and beachfront nightlife.',
      },
      {
        id: 'vi-downtown',
        name: 'Downtown Vice City',
        aliases: ['downtown'],
        tier: 'familiar',
        reveal:
          'Modern Vice City\'s high-rise financial core and home to the Sahara Arena.',
      },
      {
        id: 'vi-starfish-island',
        name: 'Starfish Island',
        aliases: ['starfish'],
        tier: 'fan-pick',
        reveal:
          'The luxury gated island estate bridging Vice Beach and mainland Vice City.',
      },
      {
        id: 'vi-washington-beach',
        name: 'Washington Beach',
        aliases: ['washington'],
        tier: 'fan-pick',
        reveal:
          'Sitting just north of Ocean Beach along the eastern barrier island of Vice Beach.',
      },
      {
        id: 'little-cuba',
        name: 'Little Cuba',
        aliases: ['cuba'],
        tier: 'fan-pick',
        reveal:
          'Highlighted on Rockstar\'s GTA VI site for its bustling panaderías and Cuban heritage.',
      },
      {
        id: 'vi-leaf-links',
        name: 'Leaf Links',
        aliases: ['leaf links golf course'],
        tier: 'fan-pick',
        reveal:
          'Vice Beach\'s manicured country-club islands return in HD-era Vice City.',
      },
      {
        id: 'crosstown',
        name: 'Crosstown',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Mainland Vice City nightlife district that houses Boobie Ike\'s Jack of Hearts strip club.',
      },
      {
        id: 'stockyard',
        name: 'Stockyard',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'A gritty mainland Vice City district that also lends its name to indie-dance station Stockyard FM.',
      },
      {
        id: 'southside-vc',
        name: 'Southside',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'A southern mainland Vice City neighborhood bordering Vice-Dale\'s busy urban corridors.',
      },
      {
        id: 'tisha-wocka',
        name: 'Tisha-Wocka',
        aliases: ['tisha wocka'],
        tier: 'deep-cut',
        reveal:
          'Famed in Rockstar\'s Vice City guide for the sprawling Tisha-Wocka flea market and bootleg brands.',
      },
      {
        id: 'la-perle',
        name: 'La Perle',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Vice City\'s Haitian cultural neighborhood, celebrated on Kodak Black\'s station The Sniper of La Perle.',
      },
      {
        id: 'rockridge',
        name: 'Rockridge',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Mainland Vice City neighborhood where the Vice City Mambas play at Fleeca Field.',
      },
      {
        id: 'tequesta',
        name: 'Tequesta',
        aliases: [],
        tier: 'legendary',
        reveal:
          'An upscale mainland Vice City district near Tequesta Retreat.',
      },
      {
        id: 'peacock-bay',
        name: 'Peacock Bay',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Lush bayfront residential enclave modeled on Coconut Grove along Vice City\'s coast.',
      },
      {
        id: 'belville',
        name: 'Belville',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Northern Vice City metropolitan neighborhood bordering Leonard County.',
      },
      {
        id: 'ekanfinaka',
        name: 'Ekanfinaka',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Western mainland Vice City district sitting on the edge of the Grassrivers wetlands.',
      },
    ],
    outOfScope: [
      {
        match: ['little havana', 'little haiti', 'vice point', 'prawn island'],
        message: "That's a 1986 Vice City (2002) district name — try one from GTA VI's Vice City.",
      },
    ],
  },
  {
    id: 'vi-trailer-music',
    era: 'gta6',
    label: 'Leonida Broadcast',
    prompt: "Name a song or artist featured in GTA VI's Official Trailers 1 & 2.",
    scope:
      'Any of the six licensed tracks (or their artists) from GTA VI Trailer 1 (2023) and Trailer 2 (2025).',
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=Grand_Theft_Auto_VI/Trailers&format=json',
    ],
    missRevealId: 'hot-together',
    answers: [
      {
        id: 'love-is-a-long-road',
        name: 'Love Is a Long Road — Tom Petty',
        aliases: ['love is a long road', 'tom petty'],
        tier: 'familiar',
        reveal:
          "Tom Petty's 1989 Full Moon Fever opener scored GTA VI's record-breaking December 2023 reveal trailer.",
      },
      {
        id: 'hot-together',
        name: 'Hot Together — The Pointer Sisters',
        aliases: ['hot together', 'pointer sisters', 'the pointer sisters'],
        tier: 'fan-pick',
        reveal:
          "Spotify streams of The Pointer Sisters' 1986 track jumped 182,000% after anchoring GTA VI Trailer 2.",
      },
      {
        id: 'everybody-have-fun-tonight',
        name: 'Everybody Have Fun Tonight — Wang Chung',
        aliases: ['everybody have fun tonight', 'wang chung'],
        tier: 'deep-cut',
        reveal:
          "Wang Chung's 1986 hit blasts from Jason's car radio while cruising Vice City in Trailer 2.",
      },
      {
        id: 'thunder-island',
        name: 'Thunder Island — Jay Ferguson',
        aliases: ['thunder island', 'jay ferguson'],
        tier: 'deep-cut',
        reveal:
          "Jay Ferguson's breezy 1977 single opens GTA VI Trailer 2 in the Leonida Keys.",
      },
      {
        id: 'talkin-to-myself-again',
        name: "Talkin' to Myself Again — Tammy Wynette",
        aliases: ['talkin to myself again', 'talking to myself again', 'tammy wynette'],
        tier: 'legendary',
        reveal:
          "Tammy Wynette's country ballad plays mid-way through GTA VI's May 2025 second trailer.",
      },
      {
        id: 'child-support',
        name: 'Child Support — Zenglen',
        aliases: ['child support', 'zenglen'],
        tier: 'legendary',
        reveal:
          "Haitian konpa band Zenglen's track pulses through Vice City street scenes in Trailer 2.",
      },
    ],
    outOfScope: [
      {
        match: [
          'blinding lights',
          'the weeknd',
          'thats all',
          'genesis',
          'flock of seagulls',
          'billie jean',
          'self control',
        ],
        message: 'Fan rumor or 2002 Vice City track — not in GTA VI Trailers 1 or 2.',
      },
    ],
  },
  {
    id: 'vi-counties-keys',
    era: 'gta6',
    label: 'Leonida Atlas',
    prompt: "Name a county, island key, or town in GTA VI's State of Leonida.",
    scope: "Named counties, keys, and towns across Leonida outside Vice City's neighborhoods.",
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=State_of_Leonida&format=json',
    ],
    missRevealId: 'vice-dale-county',
    answers: [
      {
        id: 'atlas-leonida-keys',
        name: 'Leonida Keys',
        aliases: ['keys', 'the keys'],
        tier: 'familiar',
        reveal:
          'Southern chain of tropical islands linked by highway bridges across turquoise waters.',
      },
      {
        id: 'atlas-port-gellhorn',
        name: 'Port Gellhorn',
        aliases: ['gellhorn'],
        tier: 'familiar',
        reveal:
          'Kelly County\'s gritty gulf-coast town of motels, pawn shops, and dirt-bike trails.',
      },
      {
        id: 'atlas-ambrosia',
        name: 'Ambrosia',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Refinery town in Kelly County near the heart of the State of Leonida.',
      },
      {
        id: 'vice-dale-county',
        name: 'Vice-Dale County',
        aliases: ['vice dale', 'vicedale'],
        tier: 'fan-pick',
        reveal:
          'Leonida\'s most populous county, encompassing Vice City, Vice Beach, Hamlet, and nearby keys.',
      },
      {
        id: 'kelly-county',
        name: 'Kelly County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Leonida county containing Port Gellhorn, Emerald Springs, and Ambrosia.',
      },
      {
        id: 'mariana-county',
        name: 'Mariana County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Southern Leonida county spanning Key Lento, Watson Bay, and Pelican Valley.',
      },
      {
        id: 'leonard-county',
        name: 'Leonard County',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'County north of Vice-Dale that includes Waning Sands and shores of Lake Leonida.',
      },
      {
        id: 'key-lento',
        name: 'Key Lento',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Upper-keys town in Mariana County modeled on Florida\'s Key Largo.',
      },
      {
        id: 'watson-bay',
        name: 'Watson Bay',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Coastal community tucked inside Mariana County along the southern bay.',
      },
      {
        id: 'hamlet',
        name: 'Hamlet',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Inland municipality in Vice-Dale County modeled on Homestead, Florida.',
      },
      {
        id: 'lummox-county',
        name: 'Lummox County',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Outlying Leonida county home to Milsport, Frampton Islands, and Feathersture Islands.',
      },
      {
        id: 'gloriana-key',
        name: 'Gloriana Key',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Named island key off Vice-Dale County in the State of Leonida.',
      },
      {
        id: 'catalan-key',
        name: 'Catalan Key',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Barrier island key sitting off the coast of Vice-Dale County.',
      },
      {
        id: 'corsair-key',
        name: 'Corsair Key',
        aliases: [],
        tier: 'legendary',
        reveal:
          'One of Vice-Dale County\'s offshore island keys in GTA VI.',
      },
      {
        id: 'waning-sands',
        name: 'Waning Sands',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Coastal town in Leonard County just north of the Vice City metro.',
      },
      {
        id: 'emerald-springs',
        name: 'Emerald Springs',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Inland town located between Port Gellhorn and Ambrosia in Kelly County.',
      },
      {
        id: 'lake-leonida',
        name: 'Lake Leonida',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Massive inland freshwater lake in central Leonida inspired by Lake Okeechobee.',
      },
    ],
    outOfScope: [
      {
        match: ['miami dade', 'dade county', 'broward', 'monroe county', 'key west', 'okeechobee'],
        message: "That's real-world Florida — name its State of Leonida counterpart.",
      },
    ],
  },
  {
    id: 'vi-venues-brands',
    era: 'gta6',
    label: 'Leonida Landmarks',
    prompt: "Name a club, hotel, stadium, or company in GTA VI's Leonida.",
    scope: 'Named nightlife venues, beachfront hotels, sports arenas, and businesses in GTA VI.',
    sources: [
      'https://www.rockstargames.com/VI',
      'https://gta.fandom.com/api.php?action=parse&page=Vice_City_(HD_Universe)&format=json',
      'https://gta.fandom.com/api.php?action=parse&page=GTA_VI_Website&format=json',
    ],
    missRevealId: 'jack-of-hearts',
    answers: [
      {
        id: 'vi-ocean-view-hotel',
        name: 'Ocean View Hotel',
        aliases: ['ocean view'],
        tier: 'familiar',
        reveal:
          'Ocean Beach\'s signature neon-lit Art Deco hotel returns on GTA VI\'s Vice Beach strip.',
      },
      {
        id: 'jack-of-hearts',
        name: 'Jack of Hearts',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Boobie Ike\'s flagship Vice City strip club in Crosstown that bankrolls his studio empire.',
      },
      {
        id: 'only-raw-records',
        name: 'Only Raw Records',
        aliases: ['only raw'],
        tier: 'fan-pick',
        reveal:
          'Vice City hip-hop label run by Dre\'Quan Priest and Boobie Ike, home to rap duo Real Dimez.',
      },
      {
        id: 'allied-crystal',
        name: 'Allied Crystal',
        aliases: ['allied crystal sugar'],
        tier: 'deep-cut',
        reveal:
          'Major Leonida sugar company whose sprawling refinery dominates the town of Ambrosia.',
      },
      {
        id: 'the-vault-nightclub',
        name: 'The Vault Nightclub',
        aliases: ['the vault'],
        tier: 'deep-cut',
        reveal:
          'Vice City rave club where scanning a pink gas-mask poster unlocks The Vault Radio.',
      },
      {
        id: 'sahara-arena',
        name: 'Sahara Arena',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Downtown Vice City indoor arena and home court of the Vice City Narcos basketball team.',
      },
      {
        id: 'fleeca-field',
        name: 'Fleeca Field',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Rockridge stadium where the Vice City Mambas football team plays its home games.',
      },
      {
        id: 'vice-city-oceanarium',
        name: 'Vice City Oceanarium',
        aliases: ['oceanarium'],
        tier: 'legendary',
        reveal:
          'Marine park attraction in Vice City inspired by the historic Miami Seaquarium.',
      },
      {
        id: 'hotel-dixon',
        name: 'Hotel Dixon',
        aliases: ['dixon hotel'],
        tier: 'legendary',
        reveal:
          'Pastel Art Deco boutique hotel standing along Vice Beach in GTA VI.',
      },
      {
        id: 'boardwalk-hotel',
        name: 'Boardwalk Hotel',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Waterfront Vice Beach hotel overlooking the sand and boardwalk in GTA VI.',
      },
      {
        id: 'neptune-hotel',
        name: 'Neptune Hotel',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Classic neon-trimmed hotel lining the Vice Beach strip in GTA VI.',
      },
      {
        id: 'seahorse-hotel',
        name: 'Seahorse Hotel',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Coastal hotel property tucked into GTA VI\'s Vice Beach district.',
      },
    ],
  },
  {
    id: 'vi-celebrity-hosts',
    era: 'gta6',
    label: 'Celebrity DJs of Leonida',
    prompt: "Name a real-world musician, DJ, or actor who hosts on GTA VI's radio.",
    scope: "Credited celebrity DJs and talk hosts across GTA VI's Leonida radio dial.",
    sources: [
      'https://www.rockstargames.com/VI',
      'https://en.wikipedia.org/wiki/Grand_Theft_Auto_VI',
      'https://gta.fandom.com/api.php?action=parse&page=Radio_Stations_in_GTA_VI&format=json',
    ],
    missRevealId: 'host-bad-bunny',
    answers: [
      {
        id: 'host-bad-bunny',
        name: 'Bad Bunny',
        aliases: ['el martillo'],
        tier: 'familiar',
        reveal:
          'Bad Bunny co-hosts modern Latin station Cocoteo FM under the persona El Martillo.',
      },
      {
        id: 'host-weird-al',
        name: 'Weird Al Yankovic',
        aliases: ['weird al'],
        tier: 'familiar',
        reveal:
          'Weird Al Yankovic spins 80s pop classics as DJ Al alongside Brigitte Nielsen on Vice City FM.',
      },
      {
        id: 'host-kodak-black',
        name: 'Kodak Black',
        aliases: ['kodak'],
        tier: 'fan-pick',
        reveal:
          'Florida rapper Kodak Black hosts Haitian and Caribbean station The Sniper of La Perle.',
      },
      {
        id: 'host-pinkpantheress',
        name: 'PinkPantheress',
        aliases: ['pink pantheress'],
        tier: 'fan-pick',
        reveal:
          'PinkPantheress voices co-host Victoria on GTA VI\'s indie-dance station Stockyard FM.',
      },
      {
        id: 'host-gloria-estefan',
        name: 'Gloria Estefan',
        aliases: [],
        tier: 'fan-pick',
        reveal:
          'Miami icon Gloria Estefan co-hosts classic Latin and Cuban station 106.5 Radio La Ola.',
      },
      {
        id: 'host-jason-sudeikis',
        name: 'Jason Sudeikis',
        aliases: ['richard bastion'],
        tier: 'fan-pick',
        reveal:
          'Jason Sudeikis returns to WKTT Talk Radio as fiery host Richard Bastion.',
      },
      {
        id: 'host-emilio-estefan',
        name: 'Emilio Estefan',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Producer Emilio Estefan co-hosts 106.5 Radio La Ola alongside Gloria Estefan.',
      },
      {
        id: 'host-john-leguizamo',
        name: 'John Leguizamo',
        aliases: ['leguizamo'],
        tier: 'deep-cut',
        reveal:
          'John Leguizamo hosts El Otro Lado on satirical talk station 92.0 The Wipe.',
      },
      {
        id: 'host-anitta',
        name: 'Anitta',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Brazilian pop star Anitta hosts relationship call-in segment Ask Dr. Nita on 92.0 The Wipe.',
      },
      {
        id: 'host-keith-richards',
        name: 'Keith Richards',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Rolling Stones guitarist Keith Richards co-hosts 107.3 Gloriana Blues Radio with Buddy Guy.',
      },
      {
        id: 'host-buddy-guy',
        name: 'Buddy Guy',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'Chicago blues legend Buddy Guy co-hosts 107.3 Gloriana Blues Radio alongside Keith Richards.',
      },
      {
        id: 'host-chilli',
        name: 'Chilli',
        aliases: [],
        tier: 'deep-cut',
        reveal:
          'TLC\'s Chilli co-hosts 1990s R&B and soul station 90.0 Honey FM with bandmate T-Boz.',
      },
      {
        id: 'host-t-boz',
        name: 'T-Boz',
        aliases: ['tboz'],
        tier: 'deep-cut',
        reveal:
          'TLC\'s T-Boz co-hosts 90.0 Honey FM across Vice City alongside Chilli.',
      },
      {
        id: 'host-lindsey-buckingham',
        name: 'Lindsey Buckingham',
        aliases: ['the buck'],
        tier: 'deep-cut',
        reveal:
          'Fleetwood Mac\'s Lindsey Buckingham hosts classic rock station V-Rock as The Buck.',
      },
      {
        id: 'host-jeremy-irons',
        name: 'Jeremy Irons',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Oscar winner Jeremy Irons hosts eclectic world-music station 103.1 Kaleidoscope FM.',
      },
      {
        id: 'host-brigitte-nielsen',
        name: 'Brigitte Nielsen',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Brigitte Nielsen co-hosts 102.2 Vice City FM as Madame Brigitte with Weird Al Yankovic.',
      },
      {
        id: 'host-yuja-wang',
        name: 'Yuja Wang',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Virtuoso pianist Yuja Wang curates and hosts classical station 96.0 Symphony FM.',
      },
      {
        id: 'host-seth-troxler',
        name: 'Seth Troxler',
        aliases: [],
        tier: 'legendary',
        reveal:
          'House and techno DJ Seth Troxler hosts CircoLoco Records Radio in GTA VI.',
      },
      {
        id: 'host-janelle-james',
        name: 'Janelle James',
        aliases: [],
        tier: 'legendary',
        reveal:
          'Comedian Janelle James hosts talk program She Got Assets on 92.0 The Wipe.',
      },
    ],
  },
];
