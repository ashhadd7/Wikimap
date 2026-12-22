/**
 * Toronto Raptors 2018–19 Championship Season — Entity Dataset
 *
 * Lightweight metadata (`id`, `label`, `type`, `subtitle`, `brief`, `tier`)
 * is separated from `details` so the graph can render quickly from compact
 * metadata and load full profiles on demand via `dataProvider.js`.
 */

export const ENTITY_TYPES = {
  franchise: { label: 'Franchise', color: '#CE4052' },
  event: { label: 'Event', color: '#e2c26b' },
  award: { label: 'Award', color: '#A99AFF' },
  person: { label: 'Person', color: '#edf1f8' },
  corporation: { label: 'Corporation', color: '#55D6E8' },
  league: { label: 'League', color: '#9ab1d4' },
  venue: { label: 'Venue', color: '#78dec9' },
};

export const ENTITIES = [
  {
    id: 'toronto-raptors',
    label: 'Toronto Raptors',
    type: 'franchise',
    subtitle: 'NBA Franchise · Est. 1995',
    brief: 'Canada’s sole NBA franchise, winners of the 2019 NBA Championship in their 24th season.',
    tier: 1,
    details: {
      summary:
        'Founded in 1995 as part of the NBA’s expansion into Canada, the Toronto Raptors captured their first NBA Championship in the 2018–19 season. Finishing 58–24 (2nd in the Eastern Conference), they defeated Orlando, Philadelphia, Milwaukee, and two-time defending champion Golden State to bring the Larry O’Brien Trophy to Canada.',
      facts: [
        { label: '2018–19 Record', value: '58–24 (.707)' },
        { label: 'Conference', value: 'Eastern (Atlantic Division)' },
        { label: 'Ownership', value: 'Maple Leaf Sports & Entertainment' },
        { label: 'Home Arena', value: 'Scotiabank Arena, Toronto' },
        { label: 'Playoff Run', value: '16–8 overall' },
      ],
      sources: [
        { title: 'Wikipedia: 2018–19 Toronto Raptors season', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: 2018–19 TOR Roster', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'raptors-2019-championship',
    label: '2019 NBA Championship',
    type: 'event',
    subtitle: 'NBA Finals · 4–2 vs. GSW',
    brief: 'Toronto defeated the Golden State Warriors in six games (May 30 – June 13, 2019) for the franchise’s first title.',
    tier: 1,
    details: {
      summary:
        'The 2019 NBA Finals matched the Toronto Raptors against the two-time defending champion Golden State Warriors. Holding home-court advantage after a 58-win regular season, Toronto won Games 1, 3, 4, and 6—clinching the championship on June 13, 2019 with a 114–110 victory in Oakland.',
      facts: [
        { label: 'Dates', value: 'May 30 – June 13, 2019' },
        { label: 'Series Result', value: 'Raptors 4, Warriors 2' },
        { label: 'Finals MVP', value: 'Kawhi Leonard' },
        { label: 'Significance', value: 'First title won outside the U.S.' },
      ],
      sources: [
        { title: 'Wikipedia: 2019 NBA Finals', kind: 'Encyclopedia (sample)' },
        { title: 'NBA.com: 2019 Finals Archive', kind: 'League record' },
      ],
    },
  },
  {
    id: 'kawhi-leonard',
    label: 'Kawhi Leonard',
    type: 'person',
    subtitle: 'Small Forward · #2',
    brief: 'Acquired in July 2018 from San Antonio; led the postseason with 732 points and won 2019 Finals MVP.',
    tier: 2,
    details: {
      summary:
        'Acquired from the San Antonio Spurs in July 2018 alongside Danny Green, Kawhi Leonard delivered one of the most iconic single-season runs in NBA history. He averaged 30.5 points and 9.1 rebounds across 24 playoff games, hit the historic Game 7 four-bounce buzzer-beater against Philadelphia, and earned his second Finals MVP award.',
      facts: [
        { label: 'Position', value: 'Small Forward' },
        { label: '2018–19 Regular Season', value: '26.6 PPG · 7.3 RPG · 3.3 APG' },
        { label: '2019 Playoffs', value: '30.5 PPG · 9.1 RPG · 3.9 APG' },
        { label: 'Honors', value: 'Finals MVP, All-Star, All-NBA 2nd Team' },
      ],
      sources: [
        { title: 'Wikipedia: Kawhi Leonard', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: Kawhi Leonard', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'kyle-lowry',
    label: 'Kyle Lowry',
    type: 'person',
    subtitle: 'Point Guard · #7',
    brief: 'Longtime team captain and five-time All-Star who scored 26 points in the title-clinching Game 6.',
    tier: 2,
    details: {
      summary:
        'The longest-tenured Raptor on the roster during 2018–19, Kyle Lowry anchored Toronto’s offense, defense, and locker room culture. He led the club with 8.7 assists per game in the regular season and opened the championship-clinching Game 6 with 11 consecutive points, finishing with 26 points, 10 assists, and 7 rebounds.',
      facts: [
        { label: 'Position', value: 'Point Guard' },
        { label: '2018–19 Regular Season', value: '14.2 PPG · 8.7 APG · 4.8 RPG' },
        { label: 'Role', value: 'Team Captain / Floor General' },
        { label: 'Honors', value: '2019 All-Star (5th selection)' },
      ],
      sources: [
        { title: 'Wikipedia: Kyle Lowry', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: Kyle Lowry', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'pascal-siakam',
    label: 'Pascal Siakam',
    type: 'person',
    subtitle: 'Power Forward · #43',
    brief: 'Breakout forward who won 2019 NBA Most Improved Player and scored 32 points in Finals Game 1.',
    tier: 2,
    details: {
      summary:
        'In his third NBA season, Pascal Siakam leaped from bench energy player to Toronto’s second-leading scorer. He captured the 2018–19 Most Improved Player award, scored 32 points on 14-of-17 shooting in his NBA Finals debut, and hit the go-ahead floater in the final minute of Game 6.',
      facts: [
        { label: 'Position', value: 'Power Forward' },
        { label: '2018–19 Regular Season', value: '16.9 PPG · 6.9 RPG · 3.1 APG' },
        { label: '2019 Finals', value: '19.8 PPG · 7.5 RPG' },
        { label: 'Honors', value: 'NBA Most Improved Player (2019)' },
      ],
      sources: [
        { title: 'Wikipedia: Pascal Siakam', kind: 'Encyclopedia (sample)' },
        { title: 'NBA.com: 2019 MIP Announcement', kind: 'League record' },
      ],
    },
  },
  {
    id: 'fred-vanvleet',
    label: 'Fred VanVleet',
    type: 'person',
    subtitle: 'Guard · #23',
    brief: 'Undrafted guard who surged in the Finals, scoring 22 points in Game 6 and earning a Finals MVP vote.',
    tier: 3,
    details: {
      summary:
        'Undrafted out of Wichita State and developed in the Raptors’ G League system, Fred VanVleet became indispensable during the 2019 playoff run. After the birth of his son during the Eastern Conference Finals, he shot scorching percentages against Milwaukee and Golden State, scoring 22 points off the bench in Game 6.',
      facts: [
        { label: 'Position', value: 'Point / Shooting Guard' },
        { label: '2018–19 Regular Season', value: '11.0 PPG · 4.8 APG' },
        { label: 'Finals Highlight', value: '22 pts (5 threes) in Game 6' },
        { label: 'Path', value: 'Undrafted (2016) · Raptors 905 alum' },
      ],
      sources: [
        { title: 'Wikipedia: Fred VanVleet', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: Fred VanVleet', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'marc-gasol',
    label: 'Marc Gasol',
    type: 'person',
    subtitle: 'Center · #33',
    brief: 'Veteran playmaking center acquired at the February 2019 deadline to anchor Toronto’s half-court defense.',
    tier: 3,
    details: {
      summary:
        'Acquired from the Memphis Grizzlies on February 7, 2019, Marc Gasol transformed Toronto’s defensive structure and ball movement. His interior positioning, veteran composure, and perimeter shooting neutralised opposing All-Star big men throughout the playoffs, including Nikola Vučević and Joel Embiid.',
      facts: [
        { label: 'Position', value: 'Center' },
        { label: 'Acquisition Date', value: 'February 7, 2019 (trade deadline)' },
        { label: 'With Raptors (Reg.)', value: '9.1 PPG · 6.6 RPG · 3.9 APG' },
        { label: 'Strengths', value: 'Post defense, passing, floor spacing' },
      ],
      sources: [
        { title: 'Wikipedia: Marc Gasol', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: Marc Gasol', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'serge-ibaka',
    label: 'Serge Ibaka',
    type: 'person',
    subtitle: 'Forward / Center · #9',
    brief: 'Shot-blocking veteran who thrived as a mid-range scorer and key playoff reserve in 2018–19.',
    tier: 3,
    details: {
      summary:
        'Serge Ibaka enjoyed a career-best scoring campaign at 15.0 points per game during 2018–19, seamlessly shifting between starter and sixth-man center after Marc Gasol’s arrival. In the NBA Finals he provided crucial rim protection, timely mid-range jumpers, and 20 points in Game 4.',
      facts: [
        { label: 'Position', value: 'Power Forward / Center' },
        { label: '2018–19 Regular Season', value: '15.0 PPG · 8.1 RPG · 1.4 BPG' },
        { label: 'Role', value: 'Starting / Reserve Center' },
        { label: 'Finals Highlight', value: '20 pts in Game 4 road win' },
      ],
      sources: [
        { title: 'Wikipedia: Serge Ibaka', kind: 'Encyclopedia (sample)' },
        { title: 'Basketball-Reference: Serge Ibaka', kind: 'Statistical record' },
      ],
    },
  },
  {
    id: 'nick-nurse',
    label: 'Nick Nurse',
    type: 'person',
    subtitle: 'Head Coach',
    brief: 'First-year NBA head coach acclaimed for creative playoff defenses such as the box-and-one.',
    tier: 2,
    details: {
      summary:
        'Promoted from lead assistant to head coach in June 2018, Nick Nurse became just the ninth rookie head coach to win an NBA Championship. Known for tactical flexibility, he deployed a ball-movement offense during the season and unveiled bold defensive adjustments—including the famous box-and-one—in the 2019 Finals.',
      facts: [
        { label: 'Title', value: 'Head Coach (promoted June 2018)' },
        { label: '2018–19 Record', value: '58–24 (reg.) · 16–8 (playoffs)' },
        { label: 'Prior Role', value: 'Raptors Assistant Coach (2013–18)' },
        { label: 'Notable Tactic', value: 'Box-and-one vs. Stephen Curry' },
      ],
      sources: [
        { title: 'Wikipedia: Nick Nurse', kind: 'Encyclopedia (sample)' },
        { title: 'NBA.com: Coaching Record', kind: 'League record' },
      ],
    },
  },
  {
    id: 'masai-ujiri',
    label: 'Masai Ujiri',
    type: 'person',
    subtitle: 'President of Basketball Ops',
    brief: 'Architect of the championship roster who hired Nick Nurse and swung the trades for Leonard and Gasol.',
    tier: 2,
    details: {
      summary:
        'As President of Basketball Operations, Masai Ujiri executed the decisive sequence of moves behind the 2018–19 title: promoting Nick Nurse, trading for Kawhi Leonard and Danny Green in July 2018, and acquiring Marc Gasol before the February 2019 deadline, while maintaining a homegrown core led by Lowry, Siakam, and VanVleet.',
      facts: [
        { label: 'Role', value: 'President of Basketball Operations' },
        { label: 'Joined Raptors', value: 'May 2013' },
        { label: 'Key 2018–19 Moves', value: 'Nurse hire, Leonard & Gasol trades' },
      ],
      sources: [
        { title: 'Wikipedia: Masai Ujiri', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'mlse',
    label: 'MLSE',
    type: 'corporation',
    subtitle: 'Maple Leaf Sports & Entertainment',
    brief: 'Toronto sports and real-estate parent company that owns the Raptors, Maple Leafs, and Scotiabank Arena.',
    tier: 1,
    details: {
      summary:
        'Maple Leaf Sports & Entertainment (MLSE) is one of North America’s largest sports and entertainment holding companies. In 2018–19, it owned the Toronto Raptors, Toronto Maple Leafs, Toronto FC, and Toronto Argonauts, as well as operating Scotiabank Arena under joint ownership by Rogers Communications, Bell Canada, and Larry Tanenbaum’s Kilmer Sports.',
      facts: [
        { label: 'Headquarters', value: 'Toronto, Ontario, Canada' },
        { label: 'Major Properties', value: 'Raptors, Maple Leafs, TFC, Scotiabank Arena' },
        { label: '2018–19 Ownership', value: 'Rogers (37.5%), Bell (37.5%), Kilmer (25%)' },
      ],
      sources: [
        { title: 'Wikipedia: Maple Leaf Sports & Entertainment', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'rogers-communications',
    label: 'Rogers Communications',
    type: 'corporation',
    subtitle: 'Telecom & Media · 37.5% MLSE',
    brief: 'Canadian telecommunications and media giant; 37.5% co-owner of MLSE and Sportsnet broadcast partner.',
    tier: 3,
    details: {
      summary:
        'Rogers Communications held a 37.5% stake in MLSE during the 2018–19 season through a landmark joint acquisition alongside Bell Canada in 2012. Via its Sportsnet division, Rogers also served as one of the Raptors’ primary national broadcast partners throughout the championship run.',
      facts: [
        { label: 'Sector', value: 'Telecommunications & Media' },
        { label: '2018–19 MLSE Stake', value: '37.5% (via joint holding)' },
        { label: 'Broadcast Arm', value: 'Sportsnet' },
      ],
      sources: [
        { title: 'Wikipedia: Rogers Communications', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'bell-canada',
    label: 'Bell Canada',
    type: 'corporation',
    subtitle: 'Telecom & Media · 37.5% MLSE',
    brief: 'Major Canadian telecom and media company; 37.5% co-owner of MLSE and TSN broadcast partner.',
    tier: 3,
    details: {
      summary:
        'Bell Canada (BCE Inc.) co-owned 37.5% of Maple Leaf Sports & Entertainment in 2018–19 alongside Rogers Communications. Through Bell Media’s TSN network, it shared Canadian broadcasting rights for Raptors regular-season and playoff games.',
      facts: [
        { label: 'Sector', value: 'Telecommunications & Media' },
        { label: '2018–19 MLSE Stake', value: '37.5% (via joint holding)' },
        { label: 'Broadcast Arm', value: 'TSN (Bell Media)' },
      ],
      sources: [
        { title: 'Wikipedia: Bell Canada', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'nba',
    label: 'NBA',
    type: 'league',
    subtitle: 'National Basketball Association',
    brief: 'Premier professional basketball league in North America comprising 30 franchises across two conferences.',
    tier: 1,
    details: {
      summary:
        'The National Basketball Association is the top-tier professional basketball league in North America, featuring 29 teams in the United States and 1 in Canada (the Toronto Raptors). Founded in 1946, the league sanctions the regular season, playoffs, NBA Finals, and annual player awards.',
      facts: [
        { label: 'Founded', value: 'June 6, 1946' },
        { label: 'Teams', value: '30 (29 U.S., 1 Canada)' },
        { label: 'Championship Trophy', value: 'Larry O’Brien Trophy' },
      ],
      sources: [
        { title: 'Wikipedia: National Basketball Association', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'scotiabank-arena',
    label: 'Scotiabank Arena',
    type: 'venue',
    subtitle: 'Home Arena · Downtown Toronto',
    brief: 'Downtown Toronto arena owned by MLSE; renamed from Air Canada Centre in July 2018 before the title run.',
    tier: 2,
    details: {
      summary:
        'Opened in 1999 and operated by MLSE, Scotiabank Arena officially adopted its new name on July 1, 2018—weeks before the start of the championship season. Alongside its neighboring outdoor viewing zone, Jurassic Park, it hosted Games 1, 2, and 5 of the 2019 NBA Finals.',
      facts: [
        { label: 'Location', value: '40 Bay Street, Toronto' },
        { label: 'Basketball Capacity', value: '19,800' },
        { label: 'Renamed', value: 'July 1, 2018 (formerly ACC)' },
        { label: 'Owner / Operator', value: 'MLSE' },
      ],
      sources: [
        { title: 'Wikipedia: Scotiabank Arena', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'scotiabank',
    label: 'Scotiabank',
    type: 'corporation',
    subtitle: 'Canadian Bank · Naming Sponsor',
    brief: 'Toronto-headquartered bank holding a 20-year, CA$800M naming rights agreement for Scotiabank Arena.',
    tier: 3,
    details: {
      summary:
        'The Bank of Nova Scotia (Scotiabank) entered a landmark 20-year naming rights partnership with MLSE reported at CA$800 million, taking effect on July 1, 2018. The deal placed Scotiabank’s name on Toronto’s premier basketball and hockey venue right as the Raptors began their championship campaign.',
      facts: [
        { label: 'Sector', value: 'Banking & Financial Services' },
        { label: 'Headquarters', value: 'Toronto, Ontario' },
        { label: 'Arena Deal', value: '20 years · ~CA$800M (from 2018)' },
      ],
      sources: [
        { title: 'Wikipedia: Scotiabank Arena (Naming rights)', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'nba-finals-mvp-2019',
    label: '2019 NBA Finals MVP',
    type: 'award',
    subtitle: 'Bill Russell Trophy',
    brief: 'Awarded unanimously? Almost—Kawhi Leonard took 10 of 11 votes after averaging 28.5 PPG in the Finals.',
    tier: 3,
    details: {
      summary:
        'The Bill Russell NBA Finals Most Valuable Player Award honors the top performer of the championship series. Kawhi Leonard won the 2019 award with 10 of 11 media votes (Fred VanVleet received the remaining vote), averaging 28.5 points, 9.8 rebounds, and 4.2 assists across the six games.',
      facts: [
        { label: 'Recipient', value: 'Kawhi Leonard' },
        { label: 'Vote Tally', value: '10 votes Leonard · 1 vote VanVleet' },
        { label: 'Finals Averages', value: '28.5 PPG · 9.8 RPG · 4.2 APG' },
      ],
      sources: [
        { title: 'Wikipedia: Bill Russell NBA Finals MVP Award', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'san-antonio-spurs',
    label: 'San Antonio Spurs',
    type: 'franchise',
    subtitle: 'NBA Franchise · Trade Partner',
    brief: 'Western Conference franchise that traded Kawhi Leonard and Danny Green to Toronto in July 2018.',
    tier: 3,
    details: {
      summary:
        'On July 18, 2018, the San Antonio Spurs traded Kawhi Leonard and Danny Green to the Toronto Raptors in exchange for franchise icon DeMar DeRozan, center Jakob Poeltl, and a protected 2019 first-round draft pick—the pivotal transaction that propelled Toronto’s 2018–19 championship run.',
      facts: [
        { label: 'Conference', value: 'Western (Southwest Division)' },
        { label: 'Key Trade Date', value: 'July 18, 2018' },
        { label: 'Sent to Toronto', value: 'Kawhi Leonard, Danny Green' },
        { label: 'Received from TOR', value: 'DeMar DeRozan, Jakob Poeltl, 2019 1st' },
      ],
      sources: [
        { title: 'Wikipedia: San Antonio Spurs', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
  {
    id: 'golden-state-warriors',
    label: 'Golden State Warriors',
    type: 'franchise',
    subtitle: 'NBA Franchise · Finals Opponent',
    brief: 'Two-time defending NBA champions faced and defeated by Toronto in the 2019 NBA Finals (4–2).',
    tier: 2,
    details: {
      summary:
        'Aiming for a third consecutive NBA championship in their fifth straight Finals appearance, the Golden State Warriors entered 2019 as formidable favorites led by Stephen Curry, Klay Thompson, Draymond Green, and Kevin Durant. Injuries to Durant and Thompson reshaped the series as Toronto claimed the title in Game 6 at Oracle Arena.',
      facts: [
        { label: '2018–19 Record', value: '57–25 (1st in West)' },
        { label: 'Playoff Streak', value: '5th consecutive NBA Finals' },
        { label: '2019 Result', value: 'Lost Finals 2–4 vs. Raptors' },
      ],
      sources: [
        { title: 'Wikipedia: 2018–19 Golden State Warriors season', kind: 'Encyclopedia (sample)' },
      ],
    },
  },
];
