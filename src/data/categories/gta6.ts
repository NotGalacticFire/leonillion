import type { Category } from '../../types.ts';

/**
 * Spoiler-free GTA VI–only categories sourced strictly from Rockstar's
 * official GTA VI website profiles, Leonida places guide, and Official Trailers 1 & 2.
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
];
