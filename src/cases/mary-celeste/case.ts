// src/cases/mary-celeste/case.ts
import type { Case, CaseLegend, CaseTheme } from '@/types/case';
import refBenjaminBriggsImage from './assets/images/ref-benjamin-briggs.webp';
import refGibraltarImage from './assets/images/ref-gibraltar.webp';
import refMaryCelesteImage from './assets/images/ref-mary-celeste.webp';
import refSarahBriggsImage from './assets/images/ref-sarah-briggs.webp';
import refConanDoyleImage from './assets/images/ref-conan-doyle.webp';
import refSophiaBriggsImage from './assets/images/ref-sophia-briggs.webp';
import foundImage from './assets/images/s-found.webp';
import inquiryImage from './assets/images/s-inquiry.webp';
import lastEntryImage from './assets/images/s-last-entry.webp';
import questionImage from './assets/images/s-question.webp';
import voyageImage from './assets/images/s-voyage.webp';

/**
 * The Mary Celeste (1872).
 * The legend intro, the story, the central question, the references and their sources are real content,
 * from docs/content/mary-celeste/story.md (tests: story-sync.test.ts).
 * The evidence (the 26 case files) is real content, from docs/content/mary-celeste/files.md, its theory names mapped
 * to this case's theories in files-map.ts (tests: files-sync.test.ts). The theories and historians' summary are the case's own.
 * The fork's wording comes from product.md.
 */
// The case's music: written by `npm run music:import -- mary-celeste` (scripts/music-import.mjs). Until it has been
// run there is no music.ts, and so no playlists.
const music = Object.values(import.meta.glob<{ playlists: NonNullable<CaseTheme['playlists']> }>('./music.ts', { eager: true }))[0];

const legends: CaseLegend[] = [
  {
    "id": "l-warm-meal",
    "title": "The warm meal on the table",
    "asToldIn": "As told in the Los Angeles Times, 1883, and in a hundred retellings since",
    "body": [
      "It was a bright December afternoon in 1872 when the lookout of the Dei Gratia saw her: a small brigantine, sails half set, wandering across the Atlantic as if no one was steering. Because no one was.",
      "Captain Morehouse called across the water. Nothing came back but the wind. So he sent a boat, and three men climbed aboard.",
      "They called out again. Still nothing.",
      "They went below, and that is where the story stops being strange and becomes impossible.",
      "In the galley, the fire was still burning. Something was cooking on the stove. In the captain's cabin, the table was laid for a meal: plates set out, food served and untouched, tea still steaming in the cups. Nobody had cleared it away, because nobody had finished it.",
      "In the corner stood a sewing machine, and in it a little dress for a child, half sewn, the needle still resting in the cloth, as if the mother had only stood up to see what the shouting was about.",
      "The beds were made. The cargo was untouched. The captain's watch, some tellings say, was still ticking.",
      "Everything on that ship was waiting. Waiting for ten people to walk back in, pull out their chairs and pick up their spoons.",
      "The men from the Dei Gratia waited too. They searched every corner, every hold, every cupboard. There was no blood, no sign of a fight, no note. Only the meal, going slowly cold, and the silence.",
      "Whatever happened on the Mary Celeste happened in the middle of an ordinary meal. It happened so fast that no one even had time to push back their chair.",
      "And no one ever came back to eat."
    ],
    "record": "none of this is in the sworn testimony. The men who boarded her described a wet, disordered ship, with water between the decks, and said nothing of a warm meal. The warm meal first appeared eleven years later, in a newspaper story full of invented details, and it has been repeated ever since.",
    "sources": [
      "src-maryceleste-net",
      "src-rmg"
    ]
  },
  {
    "id": "l-marie-celeste",
    "title": "The \"Marie Celeste\"",
    "asToldIn": "As told in The Cornhill Magazine, January 1884, by an author who signed no name",
    "body": [
      "His name was Joseph Habakuk Jephson, and he was a doctor from Boston: a Harvard man, wounded in the war he had fought against slavery. In the autumn of 1873 his lungs were failing, and his doctors told him the sea air would cure him. So he booked a quiet passage from Boston to Lisbon on a brigantine called the Marie Celeste.",
      "It was a small, happy ship. Captain Tibbs was kind and clever. His wife was cheerful, and their little child toddled about the deck and climbed into everyone's lap. There were two other passengers: a young clerk named Harton, who played the violin in the evenings, and a quiet, educated man from New Orleans named Septimius Goring, who said very little and watched everything.",
      "Jephson carried one thing everywhere: a small black stone, a charm given to him years before by an old woman he had helped. He thought nothing of it. Others on board seemed to think a great deal of it.",
      "Six days out, the captain's wife and child vanished. No splash, no cry. They were simply gone.",
      "The next morning, the captain was found dead in his cabin, shot. Grief, everyone said.",
      "The ship sailed on under the mate. But strange things kept happening. The instruments seemed wrong. Goring spent long hours alone. And the sea grew warmer every day, which made no sense on the way to Portugal.",
      "When land finally rose on the horizon, it wasn't Portugal. It was Africa.",
      "That night, they came for Jephson. Goring and the men loyal to him tied him up, and he saw that Harton had already been killed. Then Goring told him everything. He had lived through slavery in America and had carried a cold, patient hatred for years. He had killed the captain's family and the captain, and he had quietly turned the ship's instruments so that she would sail for Africa, carrying her people to their deaths.",
      "Every white man on board was to die, except one. Jephson's black stone, Goring explained, was the missing ear of a sacred idol, and no one would dare harm the man who carried it.",
      "Jephson was set adrift in a small boat and picked up by a passing ship, the only living soul who knew what had happened.",
      "Behind him, the Marie Celeste drifted on into the Atlantic, empty, to be found by sailors who would never understand what they were looking at."
    ],
    "record": "a short story, published without the author's name. He was a 25-year-old ship's doctor named Arthur Conan Doyle, three years before he wrote his first Sherlock Holmes story. He changed the ship's name, its captain, its route, its year and every person on board. Many readers, and at least one newspaper, believed it was true. The wrong name, \"Marie\", is still the one most people use.",
    "sources": [
      "src-doyle",
      "src-rmg"
    ]
  },
  {
    "id": "l-cursed-ship",
    "title": "The cursed ship",
    "asToldIn": "As told by sailors, from the docks of Nova Scotia to the reefs of Haiti",
    "body": [
      "Some ships are born unlucky. The old sailors could feel it in the timber. And they will tell you that the Mary Celeste was cursed before she was even called the Mary Celeste.",
      "She was built in 1861 at Spencer's Island, in Nova Scotia, from trees cut in the hills above the bay, and she was launched under another name: the Amazon.",
      "Her first captain, Robert McLellan, took her out on her very first voyage. Before she had even left the coast, he fell ill. They turned her round and brought him home, and within days he was dead. The Amazon had killed her first master before she had crossed a single sea.",
      "Her second captain had no better luck. One accident followed another.",
      "Then, in October 1867, a storm caught her off Cape Breton Island and threw her onto the shore. Her owners looked at the wreck and walked away. She was left for dead on the rocks.",
      "But someone pulled her off. Someone patched her up and sold her. And someone gave her a new name: the Mary Celeste.",
      "Every sailor knows you must never rename a ship. The sea remembers the name it was given, and it doesn't like being lied to.",
      "Four years later, the sea came to collect. In 1872 she was found drifting in the Atlantic, and the ten people who had sailed on her were never seen again.",
      "And still, she wasn't finished. After that, no one wanted her. Sailors wouldn't sign on. She passed from owner to owner, seventeen of them in thirteen years, and every one of them lost money. One of her captains fell ill at sea and died on the island of Saint Helena.",
      "Her last captain, a man named Gilman Parker, sailed her to Haiti in 1885 and ran her straight onto a coral reef. He had filled her with worthless cargo and insured it as treasure. He planned to sink her and collect the money.",
      "She wouldn't even sink. She sat on the reef, broken and stubborn, until the truth came out and Parker was taken to court.",
      "Twenty-four years. Two names. A dead captain at the start, a ruined captain at the end, and ten lost souls in between.",
      "The old sailors will tell you that's what a curse looks like."
    ],
    "record": "the bad luck is real. Her first captain died, she was wrecked in 1867, she was renamed, and she ended her life wrecked on purpose for insurance money. The curse is a story laid on top of those facts. Ships had accidents all the time, and there's no evidence that anything but bad luck and bad owners followed her.",
    "sources": [
      "src-rmg",
      "src-wikipedia"
    ]
  },
  {
    "id": "l-sea-monster",
    "title": "The sea monster",
    "asToldIn": "As told in Chambers's Journal, 17 September 1904",
    "body": [
      "The sea was flat that morning. Not a breath of wind. The Mary Celeste sat almost still on the grey water, her sails hanging loose, and the crew went about their work.",
      "The captain's little girl was playing on the deck. Her mother was sewing nearby. Somewhere below, the cook was clattering pots.",
      "Then the water beside the ship began to move.",
      "At first it was only a darkness, a shadow under the surface, wider than the ship herself. Then the sea bulged, and something rose out of it.",
      "An arm. Long, pale and glistening, as thick as the mainmast, lined with suckers the size of dinner plates. It slid over the rail, slowly, almost gently, feeling its way across the deck.",
      "Then another. And another.",
      "A giant squid, the kind sailors had sworn to for centuries and scientists had only just started to believe in, had come up from the deep.",
      "The men ran for the hatches. They didn't reach them. The arms found them one by one: the sailors at the ropes, the mate at the rail, the captain at the wheel. They were lifted off their feet and pulled over the side without a sound.",
      "The mother grabbed her daughter and ran. It made no difference.",
      "In a few minutes it was over. The arms slid back over the rail, and the great shape sank beneath the surface. The water closed over it and went still again.",
      "The Mary Celeste sat there, untouched. Her cargo was safe and her hull was sound. Not a rope was broken.",
      "There was simply no one left on board."
    ],
    "record": "there's no evidence of anything like it. Giant squid are real, but no one has ever recorded one taking people off the deck of a ship. And a sea creature can't explain what was really missing: the lifeboat, the captain's navigation instruments and the ship's papers. Whoever left the Mary Celeste took those with them.",
    "sources": [
      "src-maryceleste-net",
      "src-rmg"
    ]
  },
  {
    "id": "l-ghost-ship",
    "title": "The ghost ship",
    "asToldIn": "As told in books, films and ghost stories, from the 1935 film Phantom Ship to today",
    "body": [
      "They say she never really stopped sailing.",
      "After the court in Gibraltar closed its files, after the newspapers moved on, sailors kept talking about her: the little brigantine that sailed on with no one at the wheel.",
      "They tell it the same way, wherever you hear it.",
      "It always begins on a quiet night, with a fog lying on the water. The watch hears something first: the creak of timber, the slap of loose canvas, and somewhere, very faintly, a ship's bell.",
      "Then she comes out of the fog. A small two-masted ship, her sails grey and torn, moving steadily through the water, even though the wind is blowing the other way.",
      "There's a light in her cabin window. There's no one on her deck.",
      "If you call out to her, no one answers. If you steer closer, she seems to drift just out of reach. And if you look away for a moment, just a moment, she's gone, and the fog is empty again.",
      "Some say she's still searching for her crew. Some say the crew never left, and that if you were foolish enough to climb aboard, you'd find the table laid, the tea still warm, and ten people standing silently in the dark below decks, waiting.",
      "And some say that the worst thing you can do at sea is to see the Mary Celeste. Because she's always looking for someone to sail her.",
      "That's why sailors still call her by the name the films gave her: the ghost ship."
    ],
    "record": "no evidence. No one ever reliably reported seeing her drifting after 1872, because she wasn't drifting: she was taken to Gibraltar, put back to work and sailed for another twelve years. She ended her days broken on a reef off Haiti in 1885. The name \"ghost ship\" came from stories and films, and it stuck. It's how most people know her today.",
    "sources": [
      "src-rmg",
      "src-maryceleste-net"
    ]
  },
  {
    "id": "l-survivor",
    "title": "The survivor who told all",
    "asToldIn": "As told in The Strand Magazine, 1913",
    "body": [
      "In 1913, The Strand, the magazine that published Sherlock Holmes, asked its readers a question: what really happened on the Mary Celeste? Letters poured in. And then came one that seemed to settle it forever.",
      "It came from a respectable man, Howard Linford, the headmaster of a school in London. He wrote that an old servant of his, a man named Abel Fosdyk, had died, and on his deathbed had given him three boxes of papers. Inside, Fosdyk had said, was the true story of the Mary Celeste. And Fosdyk had been there.",
      "This is what the papers said.",
      "Fosdyk had sailed with Captain Briggs as a friend, leaving America in a hurry. The captain loved his little daughter, and so he had the ship's carpenter build her a small raised deck at the front of the ship, so that she and her mother could sit up high in the sun and watch the sea. The crew called it \"the baby's quarterdeck\".",
      "One calm morning, the captain and the mate got into an argument: how well can a man swim with his clothes on? Neither would give in. So they settled it the only way sailors could. They jumped over the side, fully dressed, and started swimming around the ship.",
      "Everyone wanted to watch. The captain's wife, the little girl, Fosdyk and the rest of the crew crowded onto the baby's quarterdeck, leaning over the rail, laughing and cheering them on.",
      "Then one of the swimmers screamed.",
      "A shark had found them. Then another.",
      "On the little deck everyone surged forward to see. The platform, never built for so many, groaned, tore loose from the ship and crashed into the sea, taking every one of them down with it.",
      "The water turned to chaos. The sharks were everywhere.",
      "Fosdyk clung to a piece of the broken platform, and the current carried him away while the ship sailed on without anyone to steer her. He drifted for days, until the wreckage washed up on the coast of Africa. He lived. He never told anyone, until the very end."
    ],
    "record": "almost certainly a hoax. No one named Abel Fosdyk was on board. The crew list has ten names, the papers named people who weren't, and there's no evidence that any raised deck was ever built. The story also can't explain why the lifeboat, the instruments and the papers were missing.",
    "sources": [
      "src-maryceleste-net",
      "src-wikipedia"
    ]
  },
  {
    "id": "l-cook",
    "title": "The cook who came back",
    "asToldIn": "As told by Laurence J. Keating in The Great Mary Celeste Hoax, 1929",
    "body": [
      "For more than fifty years, everyone said that no one from the Mary Celeste had ever been seen again. Then, in 1929, a writer named Laurence Keating announced that he had found one. He was an old man living quietly near Liverpool, eighty years old: John Pemberton, the ship's cook.",
      "And Pemberton, Keating said, had finally told him the truth. There was no mystery at all. There was a plan.",
      "Captain Briggs of the Mary Celeste and Captain Morehouse of the Dei Gratia were friends. Before they sailed from New York, the story goes, they made a deal. The Mary Celeste would be \"found\" abandoned at sea, the Dei Gratia would bring her in, and they would split the salvage money between them.",
      "But the voyage went wrong almost from the start.",
      "The mate, a hard man called Hullock, was known along the waterfront as \"the Baltimore Bully\". One of the crew, a sailor named Carl Venholdt, had been dragged aboard drunk against his will, and when he woke up at sea he demanded to be taken home. Hullock beat him into silence.",
      "The captain's wife had brought her piano on board. Hullock hated it, and he hated her. When a storm struck, the piano was tied down badly. It broke loose in the heaving ship and crushed her.",
      "The captain never recovered. He wandered the deck, half out of his mind, and one day he was gone, over the side. Some said he jumped to join his wife. Some said he had help.",
      "After that, Hullock ran the ship, and men began to disappear one by one, until only a handful were left on board.",
      "So when the Dei Gratia came over the horizon, the Mary Celeste wasn't empty at all. There were still four men on her. They slipped across, the deal went ahead, and the world was told the famous story of the ship with no one on board.",
      "Pemberton the cook had kept that secret for fifty-seven years."
    ],
    "record": "a hoax. There was no cook named Pemberton on the Mary Celeste, and no mate called Hullock, and no Carl Venholdt. These names appear in no official record: Keating invented them. The real cook, Edward Head, was never seen again, like everyone else on board. Even so, for a while, the story was believed.",
    "sources": [
      "src-maryceleste-net",
      "src-wikipedia"
    ]
  }
];


export const maryCeleste: Case = {
  id: 'mary-celeste',
  title: 'The Mary Celeste',
  year: 1872,
  yearEnd: 1873,
  unsolved: true,
  teaser: 'A ship found sailing with no one aboard. Ten people, never seen again.',
  caseNumber: 'CASE No. 1872-MC',
  deskGuideIntro: 'In 1872 the Mary Celeste was found drifting with no one aboard. Nobody knows why.',

  // The hook: the case's first screen (docs/content/mary-celeste/story.md, "Hook"), over the first chapter's picture.
  hook: {
    lines: ['The ship was sound.', 'The cargo was untouched.', 'There was food for six months.', 'Everyone on board had vanished.'],
    dateline: 'December 1872. The Atlantic.',
  },

  // The story text is docs/content/mary-celeste/story.md: five chapters, then the closing modal (`fork`). In a chapter, a
  // blank line in the file is a paragraph here, and its lines are separated by "\n": the pen writes them one after
  // another. Every chapter ends on a line that makes the reader suspicious. No central question, no per-chapter hooks.
  story: [
    {
      id: 's-voyage',
      emphasis: ['That decision saved his life.'],
      image: {
        src: voyageImage,
        alt: 'Painting of a tall sailing ship under full sail on choppy green water, with smaller boats around it and a red stone fort on the shore.',
        credit: 'A tall ship under full sail, painted by Edward Moran around 1870. Not the Mary Celeste. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      kicker: 'November 1872',
      heading: 'The ship and her people',
      body: [
        'In November 1872, a small cargo ship called the {{ref:mary-celeste|Mary Celeste}} left New York.\nToday, the world remembers her as "the ghost ship".\nShe was heading for {{ref:genoa|Genoa}}, in Italy, carrying 1,701 barrels of {{ref:alcohol|industrial alcohol}}.',
        'She was not a lucky ship.\nShe was built in Nova Scotia, Canada, eleven years earlier, under another name: the Amazon.\nHer first captain fell ill on her very first voyage, and died.\nYears later she was wrecked in a storm, rebuilt, and renamed, in the hope that her luck would change.',
        'Ten people sailed on her that November:\n**Benjamin Briggs**, the captain, 37.\n**Sarah Briggs**, his wife.\n**Sophia Briggs**, their daughter, two years old.\n**Albert Richardson**, first mate.\n**Andrew Gilling**, second mate.\n**Edward Head**, the steward and cook.\n**Volkert and Boz Lorenzen**, brothers, sailors.\n**Arian Martens** and **Gottlieb Goudschaal**, sailors.',
        "The Briggs had a son, too: Arthur, seven years old.\nHe stayed at home, so he wouldn't miss school.",
        'That decision saved his life.',
      ],
    },
    {
      id: 's-last-entry',
      emphasis: ['It is the last thing anyone on board ever wrote.'],
      image: {
        src: lastEntryImage,
        alt: 'Painting of a small ship with a slanted sail riding a large wave beside a rocky shore, under a hazy orange sun.',
        credit: 'A small ship on a large wave by a rocky shore, painted by Ivan Aivazovsky in 1896. Not the Mary Celeste. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      kicker: 'November 1872',
      heading: 'The voyage',
      body: [
        'A few days before leaving, Captain Briggs wrote to his mother that the ship was "in beautiful trim".',
        'The weather was uncertain, so Briggs waited for it to improve.\nOn 7 November 1872, the Mary Celeste sailed out of New York and headed across the Atlantic.',
        "On 25 November, at eight in the morning, someone noted the ship's position.\nThe island of {{ref:santa-maria|Santa Maria}}, in the {{ref:azores|Azores}}, was six miles away.",
        'It is the last thing anyone on board ever wrote.',
        'Eight days behind them, another ship had left New York on almost the same route.\nThe {{ref:dei-gratia|Dei Gratia}}, under Captain {{ref:david-morehouse|David Morehouse}}.\nSome say he and Briggs were friends, and had dinner together the night before the Mary Celeste sailed.',
      ],
    },
    {
      id: 's-found',
      emphasis: ['There was no one on board.'],
      image: {
        src: foundImage,
        alt: 'Painting of a two-masted sailing ship with pale sails and a red flag on calm blue water, seen from the side.',
        credit: 'The ship as the Amazon, her original name, painted in 1861. Artist unconfirmed. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      kicker: '4 December 1872',
      heading: 'The discovery',
      body: [
        'On 4 December 1872, the crew of the Dei Gratia saw a ship on the horizon.\nShe was about 400 miles east of the Azores, halfway between the islands and Portugal.\nShe was moving strangely, drifting off course with her sails in disorder.',
        'As she came closer, Captain Morehouse could see no one on deck.\nHe signalled. No one answered.',
        'He sent his first mate, {{ref:oliver-deveau|Oliver Deveau}}, and his second mate, John Wright, across in a small boat.\nIt was the Mary Celeste.',
        'There was no one on board.',
        "Here is what Deveau found:\nThe ship's only {{ref:lifeboat|lifeboat}} was gone.\nThere was water in the hold, a lot of it, but not enough to sink her.\nThere was food and fresh water for six months.\nThe crew's clothes and belongings were still in their places.\nThe cargo of alcohol was almost untouched.",
        "But a few things were missing:\nthe captain's sextant and {{ref:chronometer|chronometer}}, the two instruments a ship needed to know where it was,\nand all the ship's papers except the logbook.",
        "The Dei Gratia's men sailed the empty ship to {{ref:gibraltar|Gibraltar}}, expecting a reward for saving her.",
        'Instead, they were met with suspicion.',
      ],
    },
    {
      id: 's-inquiry',
      emphasis: ['No trace of it, or of the ten people in it, was ever found.'],
      image: {
        src: inquiryImage,
        alt: 'Engraving of the Rock of Gibraltar seen across a bay, with a town at its foot, small sailing boats on the water and three people sitting on the shore.',
        credit: 'The Rock of Gibraltar seen across the bay, engraved by J.H. Mann in 1870. U.S. Naval History and Heritage Command. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      kicker: 'Gibraltar',
      heading: "What doesn't add up",
      body: [
        "In Gibraltar, a court began to ask questions.\nLeading them was {{ref:solly-flood|Frederick Solly-Flood}}, the colony's Attorney General.\nHe was sure there had been a crime: mutiny, murder, or a trick by the men who found her.",
        'The hearings went on for more than three months.\nNo proof of any crime was ever found.',
        "The Dei Gratia's crew were paid for saving the ship, but only about a fifth of what she and her cargo were worth.\nMany saw it as a sign that the court never fully trusted them.",
        'But the bigger questions remain.',
        "Why would an experienced captain leave a ship that wasn't sinking,\nfor a small open boat, in the middle of the Atlantic, with his wife and baby daughter?",
        'Why take the instruments and the papers, but leave the food, the water, and everything they owned?',
        'And what happened to the lifeboat?\nNo trace of it, or of the ten people in it, was ever found.',
      ],
    },
    {
      id: 's-legend',
      emphasis: ['No one has proved what happened.'],
      image: {
        src: questionImage,
        alt: 'Painting of a dark, cloudy night at sea, with moonlight on the waves, a small boat pulled up on the beach and two ships far off on the horizon.',
        credit: 'A cloudy night at sea, painted by Ivan Aivazovsky in 1885. Not the Mary Celeste. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      // The eye may open in the storm clouds, top right, away from the page (dread pass, 4).
      eyeZones: [{ x: 62, y: 8, w: 26, h: 20 }],
      kicker: 'Twelve years later',
      heading: 'The legend grows',
      body: [
        'The court closed the case. The mystery stayed open.',
        'Twelve years later, a young writer named {{ref:conan-doyle|Arthur Conan Doyle}}, the man who would later create Sherlock Holmes, published a story about the ship, without signing his name.\nHe called her the "Marie Celeste", and filled the tale with invented details.\nMany readers believed it was true.\nThe wrong name stuck. So did some of the details.',
        'Since then, people have blamed almost everything:\na mutiny, pirates, a sea monster, a waterspout,\na seaquake, poisoned food, fumes from the alcohol in the hold,\nand, of course, ghosts.',
        'Scientists have tested theories in laboratories.\nWriters have filled books, and filmmakers have made films.\nIn Britain, her name even became a word: an empty place, abandoned without explanation, is called "a Mary Celeste".',
        'For 150 years, people have argued.\nNo one has proved what happened.',
      ],
    },
  ],

  // The question screen, after the last chapter and before the closing modal: one line on black.
  centralQuestion: 'So what happened to the ten people on the Mary Celeste?',
  centralQuestionLines: ['So what happened to the ten people on the Mary Celeste?'],
  centralQuestionEmphasis: ['the ten people'],

  // The closing modal, over the last chapter (docs/content/mary-celeste/story.md, "Closing modal").
  fork: {
    prompt: "The story ends here. The case doesn't.",
    body: [
      "We've gathered every claim ever made about the Mary Celeste.\nHistory and legend, side by side, waiting for you to investigate.",
      'Some come from sworn records. Some were made up later. Some, no one can agree on.',
      'Read what people said. Weigh the evidence. Decide what really happened.',
    ],
    investigateLabel: 'Open the case files',
  },

  theories: [
    { id: 't-sinking', title: 'She was sinking', standing: 'leading',
      claim: 'A clogged pump and a mistaken position made the captain believe the ship was sinking. After a stormy night, with land close, he ordered everyone into the lifeboat.',
      standingReason: 'It fits the water in the hold, the dismantled pump and the missing instruments. But the water was manageable for a ship her size, and the position error is a modern reconstruction.' },
    { id: 't-explosion', title: 'Fear of explosion', standing: 'leading',
      claim: 'Fumes from the alcohol cargo flared or burst, and the crew fled in the lifeboat, meaning to return once it was safe.',
      standingReason: 'A 2006 demonstration suggested such a flash could leave no scorch marks. But no fumes were reported, the empty barrels may simply have leaked, and why the hatches were open is unclear.' },
    { id: 't-mutiny', title: 'Drunken mutiny', standing: 'rejected',
      claim: 'The crew drank the cargo, killed the captain, his family and the officers, and escaped in the lifeboat.',
      standingReason: 'A survey found none of the barrels had been tampered with, the stains on the sword were not blood, and nothing of value was taken.' },
    { id: 't-salvage-murder', title: 'Murder for salvage', standing: 'rejected',
      claim: "The Dei Gratia's crew killed everyone aboard to claim the ship as salvage.",
      standingReason: 'The inquiry turned up no evidence of it, and the reward was small.' },
    { id: 't-fraud', title: 'Insurance fraud', standing: 'rejected',
      claim: 'The captain and others staged the loss to collect the insurance.',
      standingReason: 'Briggs owned part of the ship and had his wife and daughter aboard. The insurers never opened an inquiry, and no evidence of a plot was ever found.' },
    { id: 't-unnatural', title: 'Something unnatural', standing: 'rejected',
      claim: 'Some believe no human explanation fits: a sea monster, a curse, or something stranger took them. No record supports it, but the legend refuses to die.',
      standingReason: 'No record supports it. Every account of it comes from fiction, rumour or hoax, and it explains none of the facts: the missing lifeboat, instruments and papers.' },
  ],

  evidence: [
    // Record
    { id: 'e-lifeboat', status: 'record', title: 'The missing lifeboat',
      detail: ['The Mary Celeste carried a single small {{ref:lifeboat|lifeboat}}, a yawl, stowed across the main hatch. When {{ref:oliver-deveau|Deveau}} boarded her, it was gone. Nothing suggests it was torn away by a storm: it seems to have been launched.'],
      whoSaid: ['Oliver Deveau and John Wright of the {{ref:dei-gratia|Dei Gratia}}, who boarded her on 4 December 1872, and Deveau\'s sworn evidence at the {{ref:gibraltar|Gibraltar}} hearings.'],
      howSolid: ['Very solid. Sworn testimony, never contradicted.'],
      couldSupport: 'She was sinking, Fear of explosion. Everyone aboard seems to have left together, on purpose.',
      sources: ['src-rmg', 'src-maryceleste-net'],
      reading: { supports: ['t-sinking', 't-explosion'], weakens: [], note: 'Could support: She was sinking, Fear of explosion. Everyone aboard seems to have left together, on purpose.' } },
    { id: 'e-water', status: 'record', title: 'Water in the hold',
      detail: ['There was about three and a half feet (just over a metre) of water in the hold. That\'s a lot, but not dangerous for a ship of her size. A makeshift sounding rod, the stick used to measure water in the hold, was found lying on deck, as if someone had just been measuring.'],
      whoSaid: ['{{ref:oliver-deveau|Deveau}}, on boarding and at the hearings.'],
      howSolid: ['Solid. Deveau himself suggested that a wrong measurement, from a faulty {{ref:pump|pump}} or rod, may have made Briggs believe the ship was sinking faster than she was.'],
      couldSupport: 'She was sinking.',
      sources: ['src-american-heritage', 'src-maryceleste-net'],
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking.' } },
    { id: 'e-pump', status: 'record', title: 'The dismantled pump',
      detail: ['One of the ship\'s {{ref:pump|pumps}}, used to get water out of the hold, was found out of order, taken apart on deck. {{ref:oliver-deveau|Deveau}} could only use the other one on his way to {{ref:gibraltar|Gibraltar}}.'],
      whoSaid: ['Deveau\'s evidence at Gibraltar; highlighted again by a 2007 documentary.'],
      howSolid: ['Solid. What it means is the question: the crew may have been trying to repair it when something made them leave.'],
      couldSupport: 'She was sinking.',
      sources: ['src-rmg', 'src-smithsonian'],
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking.' } },
    { id: 'e-cargo-food', status: 'record', title: 'Six months of food and water',
      detail: ['The ship\'s stores held food for about six months and plenty of fresh drinking water, for a crossing expected to take about a month.'],
      whoSaid: ['The boarding party, and the {{ref:gibraltar|Gibraltar}} hearings.'],
      howSolid: ['Very solid.'],
      couldSupport: 'It rules out a slow death from hunger or thirst on board. Whatever happened, it happened fast.',
      sources: ['src-maryceleste-net', 'src-smithsonian'],
      reading: { supports: [], weakens: [], note: 'Could support: It rules out a slow death from hunger or thirst on board. Whatever happened, it happened fast.' } },
    { id: 'e-belongings', status: 'record', title: 'Belongings left behind',
      detail: ['The crew\'s clothes, their oilskins (waterproof coats) and even their pipes were left in their quarters. Sailors rarely went anywhere without their pipes. In the captain\'s cabin, personal things were scattered about.'],
      whoSaid: ['{{ref:oliver-deveau|Deveau}} and Wright, in sworn testimony at {{ref:gibraltar|Gibraltar}}.'],
      howSolid: ['Solid. Captain {{ref:david-morehouse|Morehouse}} read it as a sign they left in a panic.'],
      couldSupport: 'She was sinking, Fear of explosion. A hurried exit, not a planned one.',
      sources: ['src-rmg', 'src-american-heritage'],
      reading: { supports: ['t-sinking', 't-explosion'], weakens: [], note: 'Could support: She was sinking, Fear of explosion. A hurried exit, not a planned one.' } },
    { id: 'e-instruments', status: 'record', title: 'The missing instruments',
      detail: ['The captain\'s sextant and {{ref:chronometer|chronometer}} were gone. A sextant measures the angle of the sun to find your position; a chronometer is a very precise clock, needed for the same job. Without both, a ship in open sea can\'t know where it is. The navigation book and the ship\'s register were missing too.'],
      whoSaid: ['{{ref:oliver-deveau|Deveau}}\'s sworn evidence at {{ref:gibraltar|Gibraltar}}.'],
      howSolid: ['Very solid.'],
      couldSupport: 'She was sinking. Whoever left took exactly what a small boat would need to reach land.',
      sources: ['src-rmg', 'src-american-heritage'],
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking. Whoever left took exactly what a small boat would need to reach land.' } },
    { id: 'e-papers', status: 'record', title: 'The missing papers',
      detail: ['Most of the ship\'s papers were gone. Only the logbook and the {{ref:log-slate|log slate}}, the board where the crew noted the ship\'s position before copying it into the logbook, were left behind.'],
      whoSaid: ['{{ref:oliver-deveau|Deveau}} and Wright, at {{ref:gibraltar|Gibraltar}}.'],
      howSolid: ['Very solid.'],
      couldSupport: 'She was sinking (a captain abandoning ship takes his papers), Insurance fraud or Murder for salvage (papers prove ownership and cargo).',
      sources: ['src-rmg', 'src-american-heritage'],
      reading: { supports: ['t-sinking', 't-fraud', 't-salvage-murder'], weakens: [], note: 'Could support: She was sinking (a captain abandoning ship takes his papers), Insurance fraud or Murder for salvage (papers prove ownership and cargo).' } },
    { id: 'e-last-note', status: 'record', title: 'The last log entry',
      detail: ['The last entry on the {{ref:log-slate|log slate}} was written at 8 in the morning on 25 November 1872. It put the ship about six miles from {{ref:santa-maria|Santa Maria}}, the easternmost island of the {{ref:azores|Azores}}, close enough to see land. Nine days later, she was found hundreds of miles further on, with no one aboard.'],
      whoSaid: ['The log slate itself, presented at the {{ref:gibraltar|Gibraltar}} hearings.'],
      howSolid: ['Very solid. It\'s the last word from anyone on board.'],
      couldSupport: 'She was sinking. If they left soon after, land was in sight.',
      sources: ['src-maryceleste-net', 'src-rmg'],
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking. If they left soon after, land was in sight.' } },
    { id: 'e-hatches', status: 'record', title: 'The open hatches',
      detail: ['Two hatches, the openings into the hold, were open, with their covers lying on deck beside them: the fore hatch and the lazarette (a small storeroom at the back). The main hatch was still closed.'],
      whoSaid: ['The boarding party and the {{ref:gibraltar|Gibraltar}} surveyors.'],
      howSolid: ['Solid.'],
      couldSupport: 'Fear of explosion (opened to air out vapour), She was sinking (opened to check for leaks).',
      sources: ['src-maryceleste-net', 'src-american-heritage'],
      reading: { supports: ['t-explosion', 't-sinking'], weakens: [], note: 'Could support: Fear of explosion (opened to air out vapour), She was sinking (opened to check for leaks).' } },
    { id: 'e-ropes', status: 'record', title: 'The ropes over the side',
      detail: ['The rigging was damaged, with ropes hanging loosely over the sides of the ship.'],
      whoSaid: ['The boarding party and the {{ref:gibraltar|Gibraltar}} surveyors. Years later, Oliver Cobb, a cousin of Captain Briggs, suggested the main halyard (a long rope used to raise a sail) had been used to tow the {{ref:lifeboat|lifeboat}} behind the ship.'],
      howSolid: ['The ropes are solid fact. The idea that one was a tow line is a theory, not a record.'],
      couldSupport: 'She was sinking. They may have stayed tied to the ship, waiting to see if she sank, until the rope broke.',
      sources: ['src-maryceleste-net', 'src-wikipedia'],
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking. They may have stayed tied to the ship, waiting to see if she sank, until the rope broke.' } },
    { id: 'e-empty-barrels', status: 'record', title: 'Nine empty barrels',
      detail: ['When the cargo was unloaded in {{ref:genoa|Genoa}}, nine of the 1,701 barrels of alcohol were empty.'],
      whoSaid: ['The unloading in Genoa, 1873.'],
      howSolid: ['Solid. The usual explanation is seepage or minor damage, an ordinary loss for that kind of cargo.'],
      couldSupport: 'Fear of explosion (leaking barrels mean vapour in the hold), Drunken mutiny (a drunk crew, as Solly-Flood believed).',
      sources: ['src-ucl', 'src-maryceleste-net'],
      reading: { supports: ['t-explosion', 't-mutiny'], weakens: [], note: 'Could support: Fear of explosion (leaking barrels mean vapour in the hold), Drunken mutiny (a drunk crew, as Solly-Flood believed).' } },
    { id: 'e-letter', status: 'record', title: 'Briggs\'s letter to his mother',
      detail: ['On 3 November 1872, Briggs wrote to his mother: "our vessel is in beautiful trim and I hope we shall have a fine passage."'],
      whoSaid: ['The letter itself, kept by the family.'],
      howSolid: ['Very solid.'],
      couldSupport: 'It argues against Insurance fraud or Murder for salvage: a calm, hopeful captain, sailing with his wife and daughter.',
      sources: ['src-wikipedia', 'src-maryceleste-net'],
      reading: { supports: [], weakens: ['t-fraud', 't-salvage-murder'], note: 'Could support: It argues against Insurance fraud or Murder for salvage: a calm, hopeful captain, sailing with his wife and daughter.' } },
    { id: 'e-reward', status: 'record', title: 'The small reward',
      detail: ['On 8 April 1873, the court gave the {{ref:dei-gratia|Dei Gratia}}\'s crew £1,700 for saving the ship, about a fifth of the value of the ship and her cargo. One authority thought it should have been two or three times higher.'],
      whoSaid: ['The court\'s ruling in {{ref:gibraltar|Gibraltar}}, 1873.'],
      howSolid: ['Very solid. Many read the low amount as the court\'s lingering suspicion.'],
      couldSupport: 'Insurance fraud or Murder for salvage. Or, for others, a court that couldn\'t prove anything and couldn\'t let go.',
      sources: ['src-wikipedia', 'src-maryceleste-net'],
      reading: { supports: ['t-fraud', 't-salvage-murder'], weakens: [], note: 'Could support: Insurance fraud or Murder for salvage. Or, for others, a court that couldn\'t prove anything and couldn\'t let go.' } },
    { id: 'e-last-voyage', status: 'record', title: 'Her last voyage',
      detail: ['On 3 January 1885, Captain Gilman Parker deliberately ran the Mary Celeste onto a reef near Haiti. He had loaded her with near-worthless cargo, insured it for $30,000, and tried to claim it. The ship stuck on the reef and didn\'t sink, and the scheme came out. The trial ended without a verdict, and Parker died in poverty months later.'],
      whoSaid: ['Court records, Boston, 1885.'],
      howSolid: ['Very solid.'],
      couldSupport: 'None directly. But it shows insurance fraud with this very ship really happened, twelve years later, by different men.',
      sources: ['src-wikipedia', 'src-smithsonian'],
      reading: { supports: [], weakens: [], note: 'Could support: None directly. But it shows insurance fraud with this very ship really happened, twelve years later, by different men.' } },
    // Disputed
    { id: 'e-sword', status: 'disputed', title: 'The stained sword',
      detail: ['A sheathed sword was found under the captain\'s bed. Its blade had dark stains on it. {{ref:solly-flood|Frederick Solly-Flood}}, {{ref:gibraltar|Gibraltar}}\'s Attorney General, believed the stains were blood, and that someone on board had been killed.'],
      whoSaid: ['The surveyor John Austin reported possible blood on 23 December 1872. Solly-Flood had the stains tested by a doctor, J. Patron.'],
      howSolid: ['The test found the stains were not blood. It was a major blow to Solly-Flood\'s murder theory, and no other proof of violence was ever found.'],
      couldSupport: 'Drunken mutiny. But only if you believe the stains, and the test said otherwise.',
      sources: ['src-smithsonian', 'src-maryceleste-net'],
      dispute: { claim: 'A sheathed sword was found under the captain\'s bed.', challenge: 'The test found the stains were not blood. It was a major blow to Solly-Flood\'s murder theory, and no other proof of violence was ever found.' },
      reading: { supports: ['t-mutiny'], weakens: [], note: 'Could support: Drunken mutiny. But only if you believe the stains, and the test said otherwise.' } },
    { id: 'e-bow-marks', status: 'disputed', title: 'The cuts on the bow',
      detail: ['Cuts were found on both sides of the ship\'s bow (the front). Some officers saw marks from a sharp tool, possibly an axe, and possible blood on a rail.'],
      whoSaid: ['The surveyor John Austin and Royal Navy captains at {{ref:gibraltar|Gibraltar}}, 1872–1873.'],
      howSolid: ['Disputed at the time. A US Navy captain, Shufeldt, concluded the marks came from the sea itself, and a diver found no sign of a collision.'],
      couldSupport: 'Drunken mutiny, if the marks were deliberate.',
      sources: ['src-american-heritage', 'src-maryceleste-net'],
      dispute: { claim: 'Cuts were found on both sides of the ship\'s bow (the front).', challenge: 'Disputed at the time. A US Navy captain, Shufeldt, concluded the marks came from the sea itself, and a diver found no sign of a collision.' },
      reading: { supports: ['t-mutiny'], weakens: [], note: 'Could support: Drunken mutiny, if the marks were deliberate.' } },
    { id: 'e-dinner', status: 'disputed', title: 'The dinner with Morehouse',
      detail: ['The story goes that Captain Briggs and Captain {{ref:david-morehouse|Morehouse}} of the {{ref:dei-gratia|Dei Gratia}} were close friends, and dined together the night before the Mary Celeste sailed.'],
      whoSaid: ['Morehouse\'s widow, about 50 years later.'],
      howSolid: ['Weak. It\'s the only evidence for the friendship or the dinner, and historians doubt it. It still fuels the idea that the two captains planned something together.'],
      couldSupport: 'Insurance fraud or Murder for salvage, if you trust a memory told half a century later.',
      sources: ['src-wikipedia', 'src-maryceleste-net'],
      dispute: { claim: 'The story goes that Captain Briggs and Captain Morehouse of the Dei Gratia were close friends, and dined together the night before the Mary Celeste sailed.', challenge: 'Weak. It\'s the only evidence for the friendship or the dinner, and historians doubt it. It still fuels the idea that the two captains planned something together.' },
      reading: { supports: ['t-fraud', 't-salvage-murder'], weakens: [], note: 'Could support: Insurance fraud or Murder for salvage, if you trust a memory told half a century later.' } },
    { id: 'e-chronometer', status: 'disputed', title: 'The faulty chronometer',
      detail: ['A theory that the {{ref:chronometer|chronometer}} was wrong, placing the ship about 120 miles further west than Briggs believed. Combined with a clogged {{ref:pump|pump}} and rough seas, Briggs may have thought the ship was sinking and that land was close enough to reach by boat.'],
      whoSaid: ['The 2007 Smithsonian Channel documentary "The True Story of the Mary Celeste".'],
      howSolid: ['A modern reconstruction, built from the log and the testimony. It fits many facts, but nothing proves the chronometer was faulty: it was never found.'],
      couldSupport: 'She was sinking.',
      sources: ['src-ucl', 'src-wikipedia'],
      dispute: { claim: 'A theory that the chronometer was wrong, placing the ship about 120 miles further west than Briggs believed.', challenge: 'A modern reconstruction, built from the log and the testimony. It fits many facts, but nothing proves the chronometer was faulty: it was never found.' },
      reading: { supports: ['t-sinking'], weakens: [], note: 'Could support: She was sinking.' } },
    { id: 'e-fumes', status: 'disputed', title: 'The alcohol fumes',
      detail: ['The cargo was industrial alcohol. A theory says vapour from leaking barrels caught fire or exploded in a quick, harmless-looking flash, frightening everyone into the {{ref:lifeboat|lifeboat}}.'],
      whoSaid: ['Tested by chemist Andrea Sella for Channel Five in 2006, using a model of the hold: the blast left no soot and no scorch marks. A 2026 Channel Five documentary had University of Manchester chemists test a wood-and-ethanol model, and reached a similar conclusion.'],
      howSolid: ['Experiments show it could happen without leaving a trace. But a trace-free event is also impossible to prove from the ship.'],
      couldSupport: 'Fear of explosion.',
      sources: ['src-ucl', 'src-smithsonian'],
      dispute: { claim: 'The cargo was industrial alcohol.', challenge: 'Experiments show it could happen without leaving a trace. But a trace-free event is also impossible to prove from the ship.' },
      reading: { supports: ['t-explosion'], weakens: [], note: 'Could support: Fear of explosion.' } },
    { id: 'e-wreck', status: 'disputed', title: 'The wreck was found',
      detail: ['In August 2001, an expedition led by the novelist Clive Cussler announced it had found the Mary Celeste\'s remains on the reef off Haiti.'],
      whoSaid: ['Cussler\'s team, 2001. Then Scott St George of the Geological Survey of Canada, who dated the recovered wood by its tree rings.'],
      howSolid: ['Doubtful. The wood came from trees, most likely in Georgia, USA, that were still growing in 1894, years after the Mary Celeste was wrecked. So the wreck they found probably isn\'t her.'],
      couldSupport: 'None. It\'s about her end, not her mystery.',
      sources: ['src-wikipedia', 'src-smithsonian'],
      dispute: { claim: 'In August 2001, an expedition led by the novelist Clive Cussler announced it had found the Mary Celeste\'s remains on the reef off Haiti.', challenge: 'Doubtful. The wood came from trees, most likely in Georgia, USA, that were still growing in 1894, years after the Mary Celeste was wrecked. So the wreck they found probably isn\'t her.' },
      reading: { supports: [], weakens: [], note: 'Could support: None. It\'s about her end, not her mystery.' } },
    // Legend
    { id: 'e-legend-breakfast', status: 'legend', title: 'The warm meal on the table',
      detail: ['The famous image: breakfast or dinner still on the table, the food barely cold, the fire still burning in the galley.'],
      whoSaid: ['A Los Angeles Times retelling in June 1883, full of invented details: "The fire was burning in the galley. The dinner was standing untasted and scarcely cold." Later retellings spread the image further.'],
      howSolid: ['Not in the sworn testimony. The men who boarded her described a wet, disordered ship, and said nothing of a warm meal.'],
      couldSupport: 'Something unnatural, if you trust the legend over the record.',
      sources: ['src-maryceleste-net', 'src-wikipedia'],
      origin: 'A Los Angeles Times retelling in June 1883, full of invented details: "The fire was burning in the galley. The dinner was standing untasted and scarcely cold." Later retellings spread the image further.',
      reading: { supports: ['t-unnatural'], weakens: [], note: 'Could support: Something unnatural, if you trust the legend over the record.' } },
    { id: 'e-legend-name', status: 'legend', title: 'The "Marie" Celeste',
      detail: ['In January 1884, the Cornhill Magazine published "J. Habakuk Jephson\'s Statement", an unsigned story by a 25-year-old ship\'s surgeon named {{ref:conan-doyle|Arthur Conan Doyle}}. He renamed the ship the Marie Celeste and invented a new captain, a new route and a murderous passenger.'],
      whoSaid: ['Conan Doyle, 1884.'],
      howSolid: ['Fiction. But many readers, and even a newspaper, took it as a true account, and the wrong name is still used today.'],
      couldSupport: 'Drunken mutiny, the way the story tells it.',
      sources: ['src-doyle', 'src-rmg'],
      origin: 'Conan Doyle, 1884.',
      reading: { supports: ['t-mutiny'], weakens: [], note: 'Could support: Drunken mutiny, the way the story tells it.' } },
    { id: 'e-legend-cursed', status: 'legend', title: 'The cursed ship',
      detail: ['The idea that the ship was cursed from the start.'],
      whoSaid: ['Retellings over the years, built on her real history: her first captain died on her first voyage, she was wrecked in a storm in 1867, rebuilt and renamed, and ended her life wrecked on purpose in 1885.'],
      howSolid: ['The bad luck is real. The curse is a story laid on top of it.'],
      couldSupport: 'Something unnatural.',
      sources: ['src-wikipedia', 'src-rmg'],
      origin: 'Retellings over the years, built on her real history: her first captain died on her first voyage, she was wrecked in a storm in 1867, rebuilt and renamed, and ended her life wrecked on purpose in 1885.',
      reading: { supports: ['t-unnatural'], weakens: [], note: 'Could support: Something unnatural.' } },
    { id: 'e-legend-monster', status: 'legend', title: 'The sea monster',
      detail: ['A giant squid or octopus rose from the sea and dragged everyone overboard.'],
      whoSaid: ['Proposed in Chambers\'s Journal, 17 September 1904.'],
      howSolid: ['No evidence. And a sea creature wouldn\'t explain the missing {{ref:lifeboat|lifeboat}}, instruments and papers.'],
      couldSupport: 'Something unnatural.',
      sources: ['src-maryceleste-net', 'src-wikipedia'],
      origin: 'Proposed in Chambers\'s Journal, 17 September 1904.',
      reading: { supports: ['t-unnatural'], weakens: [], note: 'Could support: Something unnatural.' } },
    { id: 'e-legend-ghost', status: 'legend', title: 'The ghost ship',
      detail: ['The belief that something supernatural emptied the ship, and that she sailed on with no one at the wheel.'],
      whoSaid: ['Popular retellings, books and films since the 19th century, which gave her the name "the ghost ship".'],
      howSolid: ['No evidence. But the name stuck, and it\'s how most people know her.'],
      couldSupport: 'Something unnatural.',
      sources: ['src-wikipedia', 'src-rmg'],
      origin: 'Popular retellings, books and films since the 19th century, which gave her the name "the ghost ship".',
      reading: { supports: ['t-unnatural'], weakens: [], note: 'Could support: Something unnatural.' } },
    { id: 'e-legend-survivors', status: 'legend', title: 'The survivors who told all',
      detail: ['Over the years, several "survivors" came forward with the true story. In 1913, The Strand Magazine published papers said to be by Abel Fosdyk, a steward, in which the crew drowned when a deck platform collapsed while they watched a swimming race. In the 1920s, a writer named Laurence Keating published the account of a supposed survivor, John Pemberton. In 1924, the Daily Express ran another, from an informant whose name isn\'t on the crew list.'],
      whoSaid: ['The Strand Magazine (1913), Laurence J. Keating (1920s), the Daily Express (1924).'],
      howSolid: ['All hoaxes. None of these men was on board: the crew list has ten names, and none of them was ever seen again. Even so, a major New York newspaper believed Keating\'s story in 1926.'],
      couldSupport: 'Drunken mutiny, Something unnatural, depending on which "survivor" you believe.',
      sources: ['src-maryceleste-net', 'src-wikipedia'],
      origin: 'The Strand Magazine (1913), Laurence J. Keating (1920s), the Daily Express (1924).',
      reading: { supports: ['t-mutiny', 't-unnatural'], weakens: [], note: 'Could support: Drunken mutiny, Something unnatural, depending on which "survivor" you believe.' } },
  ],

  // Full retellings from docs/content/mary-celeste/legends.md. The volume keeps their words intact, then separates
  // each story from the record that corrects it (tests: legends-sync.test.ts).
  legends,

  sources: [
    { id: 'src-rmg', kind: 'secondary', title: 'The mystery of the Mary Celeste',
      url: 'https://www.rmg.co.uk/stories/maritime-history/mystery-mary-celeste',
      citation: 'Royal Museums Greenwich, "The mystery of the Mary Celeste"' },
    { id: 'src-maryceleste-net', kind: 'secondary', title: 'The Mary Celeste: Facts not fiction',
      url: 'https://www.maryceleste.net/facts.htm',
      citation: "maryceleste.net, \"The Mary Celeste: Facts not fiction\", drawing on Charles Edey Fay's 1942 study" },
    { id: 'src-smithsonian', kind: 'secondary', title: 'Abandoned Ship: The Mary Celeste',
      url: 'https://www.smithsonianmag.com/history/abandoned-ship-the-mary-celeste-174488104',
      citation: 'Smithsonian Magazine, "Abandoned Ship: The Mary Celeste"' },
    { id: 'src-american-heritage', kind: 'secondary', title: 'The Mystery of the Mary Celeste',
      url: 'https://www.americanheritage.com/mystery-mary-celeste',
      citation: 'American Heritage, "The Mystery of the Mary Celeste", Vol. 32, Issue 2 (1981)' },
    { id: 'src-doyle', kind: 'fiction', title: "J. Habakuk Jephson's Statement",
      url: 'https://babel.hathitrust.org/cgi/pt?id=umn.319510019047482&seq=13',
      citation: "Arthur Conan Doyle, \"J. Habakuk Jephson's Statement\", The Cornhill Magazine, January 1884 (fiction, published anonymously)" },
    { id: 'src-ucl', kind: 'secondary', title: 'Solved: The Mystery of the Mary Celeste',
      url: 'https://www.ucl.ac.uk/news/2006/may/solved-mystery-mary-celeste',
      citation: 'UCL News, "Solved: The Mystery of the Mary Celeste", 20 May 2006' },
    { id: 'src-wikipedia', kind: 'secondary', title: 'Mary Celeste',
      url: 'https://en.wikipedia.org/wiki/Mary_Celeste',
      citation: 'Wikipedia, "Mary Celeste"' },
  ],

  references: [
    { id: 'mary-celeste', kind: 'ship', label: 'Mary Celeste', sources: ['src-rmg', 'src-maryceleste-net'],
      image: {
        src: refMaryCelesteImage,
        alt: 'Painting of a two-masted sailing ship with pale sails and a red flag on blue water, with a handwritten inscription along the bottom edge.',
        credit: 'The Mary Celeste as the Amazon, 1861. Artist unconfirmed. Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      profile: ['A two-masted merchant ship, a brigantine. Built in Nova Scotia in 1861 under the name Amazon.', 'In 1872 she sailed from New York for Genoa with ten people aboard.'] },
    { id: 'dei-gratia', kind: 'ship', label: 'Dei Gratia', sources: ['src-rmg'],
      profile: ['The ship whose crew found the Mary Celeste drifting on 4 December 1872. Her captain was David Morehouse.'] },
    { id: 'benjamin-briggs', kind: 'person', label: 'Captain Benjamin Briggs', sources: ['src-rmg', 'src-maryceleste-net', 'src-smithsonian'],
      image: {
        src: refBenjaminBriggsImage,
        alt: 'Black-and-white photograph of a seated man with a short beard, wearing a dark buttoned jacket.',
        credit: 'Photograph, before 1872. Photographer unknown. Via Wikimedia Commons.',
        isIllustration: false,
      },
      profile: ['Captain of the Mary Celeste. An experienced, respected sailor who also owned a third of the ship, so losing her would have cost him money.', 'His wife and young daughter sailed with him.'] },
    { id: 'sarah-briggs', kind: 'person', label: 'Sarah Briggs', sources: ['src-rmg', 'src-maryceleste-net'],
      image: {
        src: refSarahBriggsImage,
        alt: 'Black-and-white photograph of a seated woman with her hair pulled back, wearing a striped dress with a dark belt.',
        credit: 'Photograph, before 1872. Photographer unknown. Via Wikimedia Commons.',
        isIllustration: false,
      },
      profile: ['Wife of Captain Briggs. She sailed with him, together with their two-year-old daughter.'] },
    { id: 'conan-doyle', kind: 'person', label: 'Arthur Conan Doyle', sources: ['src-doyle'],
      image: {
        src: refConanDoyleImage,
        alt: 'Black-and-white portrait photograph of a middle-aged man with a moustache, wearing a dark suit.',
        credit: 'Arthur Conan Doyle, photograph by Walter Benington, 1914. Public domain, via Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Arthur_Conan_Doyle_by_Walter_Benington,_1914.png).',
        isIllustration: false,
      },
      profile: ["Arthur Conan Doyle (1859–1930), a young doctor and writer in 1884. Three years later he created Sherlock Holmes. His unsigned Mary Celeste story invented the name 'Marie Celeste' and many of the details people still believe."] },
    { id: 'sophia-briggs', kind: 'person', label: 'Sophia Briggs', sources: ['src-rmg', 'src-maryceleste-net'],
      image: {
        src: refSophiaBriggsImage,
        alt: 'Black-and-white photograph of a baby in a pale dress sitting in a dark upholstered chair.',
        credit: 'Photograph, before 1872. Photographer unknown. Via Wikimedia Commons.',
        isIllustration: false,
      },
      profile: ["The Briggses' two-year-old daughter. Her brother Arthur, seven, stayed home in Massachusetts with his grandmother."] },
    { id: 'albert-richardson', kind: 'person', label: 'Albert Richardson', sources: ['src-rmg', 'src-maryceleste-net'],
      profile: ['First mate of the Mary Celeste, and a man Captain Briggs knew well.'] },
    { id: 'david-morehouse', kind: 'person', label: 'David Morehouse', sources: ['src-rmg', 'src-smithsonian', 'src-american-heritage'],
      profile: ['Captain of the Dei Gratia. His crew claimed salvage money for bringing the Mary Celeste in, which later made him a suspect.', 'The court found no evidence of foul play.'] },
    { id: 'oliver-deveau', kind: 'person', label: 'Oliver Deveau', sources: ['src-rmg', 'src-american-heritage'],
      profile: ['First mate of the Dei Gratia. He led the boarding party and sailed the Mary Celeste to Gibraltar.', 'His sworn testimony is one of our main sources.'] },
    { id: 'solly-flood', kind: 'person', label: 'Frederick Solly-Flood', sources: ['src-rmg', 'src-american-heritage'],
      profile: ["Attorney General of Gibraltar, the Crown's lawyer at the inquiry.", 'Convinced early on that there had been murder, he kept arguing it as the evidence turned against him.'] },
    { id: 'genoa', kind: 'place', label: 'Genoa', sources: ['src-rmg'],
      profile: ["A port city in northwestern Italy, and the Mary Celeste's destination."] },
    { id: 'azores', kind: 'place', label: 'Azores',
      profile: ['A group of Portuguese islands in the middle of the Atlantic, roughly 1,400 km west of mainland Portugal.'] },
    { id: 'santa-maria', kind: 'place', label: 'Santa Maria', sources: ['src-maryceleste-net'],
      profile: ['The southernmost island of the Azores. The last note on the log slate put it six miles away.'] },
    { id: 'gibraltar', kind: 'place', label: 'Gibraltar', sources: ['src-rmg', 'src-maryceleste-net'],
      image: {
        src: refGibraltarImage,
        alt: 'Old printed map of the Gibraltar peninsula, with Gibraltar Bay on the left and the Mediterranean on the right.',
        credit: 'Map of Gibraltar, from A History of Gibraltar and its Sieges (1870). Public domain, via Wikimedia Commons.',
        isIllustration: false,
      },
      profile: ['A British territory at the southern tip of Spain, where the inquiry was held.'] },
    { id: 'log-slate', kind: 'term', label: 'log slate', sources: ['src-rmg', 'src-maryceleste-net'],
      profile: ['A board for rough notes. Sailors wrote positions and times on it during the day, then copied them into the logbook.', 'The last note never made it into the logbook.'] },
    { id: 'alcohol', kind: 'term', label: 'high-grade alcohol', sources: ['src-rmg', 'src-maryceleste-net', 'src-smithsonian'],
      profile: ['Strong alcohol, shipped for industry and for fortifying wine.', 'Whether it was fit to drink is disputed, and that question matters for one of the theories.'] },
    { id: 'pump', kind: 'term', label: 'pumps', sources: ['src-rmg'],
      profile: ['Ships pumped seawater out of their hold. A sounding rod, found nearby, measures how much water is inside.'] },
    { id: 'lifeboat', kind: 'term', label: 'lifeboat', sources: ['src-rmg', 'src-american-heritage'],
      profile: ['A small open boat carried for emergencies. The Mary Celeste had one, and it was gone.'] },
    { id: 'chronometer', kind: 'term', label: 'chronometer', sources: ['src-rmg'],
      profile: ['A very accurate clock that navigators used to work out their position. Without one, a captain struggles to know how far east or west he is.'] },
  ],

  historiansSummary: [
    'No one knows for sure what happened. The inquiry in Gibraltar turned up no evidence of foul play.',
    'Two theories are most often put forward: the captain feared the ship was sinking, or feared the cargo would explode. Both say the ten left in the lifeboat, expecting to return or reach land, and were lost.',
    'No evidence for mutiny, murder for salvage or insurance fraud has ever been found.',
  ],

  closeThreshold: 6,

  // Positions from maryceleste.net, "Facts not fiction", item 15 (the slate position is worked out there,
  // not given in the testimony). West and south are negative.
  voyage: {
    // The Azores: the last written position and where she was found lie close together, so the chart magnifies that
    // stretch of sea in a box of its own, set in the open Atlantic below the route, to the right of the key. One point per event: the last log
    // entry (24 Nov) and the last slate note (25 Nov) are one point, the last position written down, 25 Nov.
    inset: { area: { west: -30, east: -15, south: 36, north: 39.5 }, at: { x: 0.55, y: 0.8 }, width: 0.42 },
    compass: { x: 0.9, y: 0.84 },
    points: [
      { id: 'new-york', label: 'New York', lat: 40.7, lon: -74.0, chapter: 's-voyage', kind: 'start' },
      { id: 'last-written', label: 'Last written position, 25 Nov', lat: 37.02, lon: -25.02, chapter: 's-last-entry', kind: 'last-written' },
      { id: 'found', label: 'Found adrift', lat: 38.33, lon: -17.25, chapter: 's-found', kind: 'found' },
      { id: 'gibraltar', label: 'Gibraltar', lat: 36.14, lon: -5.35, chapter: 's-inquiry', kind: 'taken-to' },
      { id: 'genoa', label: 'Genoa, never reached', lat: 44.41, lon: 8.93, chapter: 's-voyage', kind: 'never-reached', unreached: true },
    ],
  },

  theme: {
    id: 'mary-celeste-theme',
    ambientAudio: undefined,
    sounds: undefined,
    // Generated in code (src/lib/sound): the open sea under the story; a quiet room, a lamp and the sea far away at
    // the desk.
    ambience: {
      story: ['sea', 'wind', 'timber'],
      desk: ['room-tone', 'lamp-hum', 'distant-sea'],
      // A ship's bell, far away, once, as the Dei Gratia sights her.
      cues: [{ chapter: 's-found', sound: 'ships-bell' }]
    },
    // Everything recovered from the sea (dread pass, 1): a sailcloth board, salt and tide stains.
    materials: { board: 'sailcloth', stains: 'salt' },
    ...(music === undefined ? {} : { playlists: music.playlists })
  }
};

export default maryCeleste;
