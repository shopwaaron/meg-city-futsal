/**
 * ============================================================
 *  MEG CITY FUTSAL — SITE SETTINGS
 *  Every page is built from this file. Change something here,
 *  run `node scripts/build.mjs`, and it updates everywhere.
 * ============================================================
 *
 *  FLIPPING THE SEASONS (do this around June, and again around
 *  late November):
 *    1. Change `leadSeason` below to 'aug' or 'jan'.
 *    2. Set each season's `status` ('open', 'coming', or 'closed').
 *    3. Paste the new registration link into `links.register`
 *       (leave it as '' if the club doesn't have one yet; the
 *       Register buttons will send families to the Contact page).
 *  The nav order, homepage cards, "01 / 02" numbers, badges and
 *  headlines all follow automatically.
 */

export const leadSeason = 'jan'; // 'jan' or 'aug': whichever season the site promotes first

export const links = {
  // Season registration: "Meg City Experience 2027 Season One" (Jan–May). Families do this first.
  // It doesn't guarantee a spot; every new player is evaluated before being accepted.
  register: 'https://megcityfutsal.sportngin.com/register/form/067164351',
  // 2027 general player waiver: for tryouts/evaluations when no program is open. Collects no payment.
  waiver: 'https://megcityfutsal.sportngin.com/register/form/532902957',
  // Spirit Store, linked as "Shop Gear" in the footer.
  shop: 'https://shop.stimulusathletic.com/shops/meg-city-futsal',
  // Training gear for players in the Experience Program (linked from the New Players page).
  trainingGear: 'https://stimulusathletic.com/collections/meg-city-futsal-experience-program',
  instagram: 'https://www.instagram.com/megcityfutsal/',
  facebook: 'https://www.facebook.com/MegCityFutsal',
  x: 'https://twitter.com/megcityfutsal',
};

export const contact = {
  phone: '(909) 236-0798',
  phoneHref: 'tel:9092360798',
  phoneIntl: '+1-909-236-0798',
  email: 'info@megcityfutsal.com',
  street: '112 Harvard Ave #117',
  city: 'Claremont',
  region: 'CA',
  zip: '91711',
};

// Shared by both seasons. Each row is one hour; each cell is [group, level, inviteOnly?]
export const schedule = {
  intro: 'Sessions run in 1-hour blocks on Fridays and Sundays in Rancho Cucamonga and Upland.',
  locationNote: 'Sessions are held at indoor and school campuses across each city. The exact location is shared after registration and may vary by season.',
  days: [
    {
      key: 'fri',
      label: 'Fridays',
      columns: ['Boys — Rancho Cucamonga', 'Girls — Rancho Cucamonga'],
      rows: [
        { hour: '5 PM', range: '5:00 – 6:00', cells: [['Born 2017–2019', 'Intermediate'], ['Born 2017–2019', 'Intermediate']] },
        { hour: '6 PM', range: '6:00 – 7:00', cells: [['Born 2016 / 2017', 'Intermediate / Advanced'], ['Born 2015 / 2016', 'Intermediate / Advanced']] },
        { hour: '7 PM', range: '7:00 – 8:00', cells: [['Born 2014 / 2015', 'Intermediate / Advanced'], ['Born 2013 / 2014', 'Intermediate / Advanced']] },
      ],
      note: 'Friday sessions focus on technical skill, small-sided games, and speed of play across all age groups.',
    },
    {
      key: 'sun',
      label: 'Sundays',
      columns: ['Boys — Upland / Rancho Cucamonga', 'Girls — Upland / Rancho Cucamonga'],
      rows: [
        { hour: '5 PM', range: '5:00 – 6:00', cells: [['Born 2017–2019', 'Intermediate'], ['Born 2017–2019', 'Intermediate']] },
        { hour: '6 PM', range: '6:00 – 7:00', cells: [['Boys', 'Advanced', true], ['Girls', 'Advanced', true]] },
        { hour: '7 PM', range: '7:00 – 8:00', cells: [['Boys', 'Advanced', true], ['Girls', 'Advanced', true]] },
      ],
      note: 'Sunday 6PM and 7PM slots are invite-only. The 5PM slot is open. Placement assigned by coaches at the start of each season.',
    },
  ],
};

export const pricing = {
  rows: [
    { name: '1 player · 1 day/week', detail: '4 sessions/month · Fridays or Sundays', price: 100 },
    { name: '2 players · 1 day/week <em>or</em> 1 player · both days', detail: '4 sessions/month per player', price: 180 },
  ],
  note: 'Fees do not include training tops, equipment, games, events, ref fees, tournament fees, or travel. Games and events are not a guaranteed part of the program. Match uniforms are issued before each event and returned to the club. No contracts. All payments are final, with no refunds; cancellations and credits are explained in the <a href="/faq#cancellations">FAQ</a>. Sibling discounts available. Call <a href="tel:9092360798">(909) 236-0798</a> for details.',
};

export const seasons = {
  jan: {
    key: 'jan',
    name: 'Jan–May',
    path: '/jan-may',
    label: 'Spring Season',
    status: 'open', // 'open' | 'coming' | 'closed'
    title: 'Jan–May Season | Meg City Futsal Spring Training',
    description: "Join Meg City Futsal's Jan–May season. Weekly training, small-sided games, and local competition for youth futsal players born in late 2013 through late 2019.",
    lead: 'The heart of the spring competitive calendar. Weekly training, small-sided games, and opportunities to compete in local and regional events. Boys and girls born in late 2013 through late 2019.',
    card: 'Spring training through the heart of the competitive calendar. Weekly sessions, small-sided games, local + regional events.',
    tile: 'Spring Training',
    includedHeading: 'Built for<br>development.',
    tactics: 'positional roles (Fixo, Ala, Pivo), rotations, set pieces',
    ctaWord: 'spring season',
  },
  aug: {
    key: 'aug',
    name: 'Aug–Nov',
    path: '/aug-nov',
    label: 'Fall Season',
    status: 'coming',
    title: 'Aug–Nov Season | Meg City Futsal Fall Training',
    description: "Join Meg City Futsal's Aug–Nov season. Weekly training, small-sided games, and regional competition for youth futsal players born in late 2013 through late 2019.",
    lead: 'The fall arc of our year-round program, when players sharpen their game heading into winter regional events. Weekly training, small-sided games, and competitive opportunities for those ready.',
    card: 'Fall arc preparing players for winter regional events. Weekly training and competitive opportunities for those ready.',
    tile: 'Fall Training',
    includedHeading: 'Built for the<br>fall arc.',
    tactics: 'positional roles, rotations, set pieces',
    ctaWord: 'fall season',
  },
};

// Club results, newest first. Shown on the homepage and About page, and listed for search engines.
// Source: the club's Instagram posts. Only add results the club has announced.
export const honors = [
  {
    year: '2026',
    result: 'Southwest Regional Champions',
    event: 'US Youth Futsal Southwest Regional',
    team: 'U13 Boys',
    note: 'Won in San Diego and qualified for the National Championships in Virginia.',
  },
  {
    year: '2026',
    result: 'National Champions',
    event: 'US Futsal National Championship',
    team: '2010/2011 Boys',
    note: '',
  },
];
