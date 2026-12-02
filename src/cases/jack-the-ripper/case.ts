// src/cases/jack-the-ripper/case.ts
import type { Case, ImageAsset } from '@/types/case';
import { evidenceFromDoc, legendsFromDoc } from '@/lib/files-evidence';
import filesDoc from '../../../docs/content/jack-the-ripper/files.md?raw';
import legendsDoc from '../../../docs/content/jack-the-ripper/legends.md?raw';
import { FILES, FILES_THEORY_MAP, FILE_LINKS, LEGENDS } from './files-map';
import boothMapImage from './assets/images/s-booth-map.webp';
import dearBossImage from './assets/images/s-dear-boss.webp';
import dorsetStreetImage from './assets/images/s-dorset-street.webp';
import fromHellImage from './assets/images/s-from-hell.webp';
import goulstonWritingImage from './assets/images/s-goulston-writing.webp';
import macnaghtenMemoImage from './assets/images/s-macnaghten-memo.webp';
import streetLifeImage from './assets/images/s-street-life.webp';
import vigilanceImage from './assets/images/s-vigilance.webp';
import refDruittImage from './assets/images/ref-druitt.webp';
import refMacnaghtenImage from './assets/images/ref-macnaghten.webp';
import refSickertImage from './assets/images/ref-sickert.webp';
import refWarrenImage from './assets/images/ref-warren.webp';

/**
 * The pictures (credits: ~/histor-media/cases/jack-the-ripper/images/credits.txt; imported by scripts/case-images.mjs).
 * No injury and no crime-scene picture anywhere. The documents are shown whole (`fit: 'contain'`).
 */
const IMAGES = {
  dorsetStreet: {
    src: dorsetStreetImage,
    alt: 'Old photograph of a narrow cobbled street of tall brick lodging houses, with women and a child sitting and standing on the pavement.',
    credit: 'Dorset Street, Spitalfields, 1902. Photograph by Jack London, from The People of the Abyss (1903). Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Dorset-street-1902.jpg',
    isIllustration: false,
  },
  boothMap: {
    src: boothMapImage,
    alt: "A detail of Charles Booth's coloured poverty map of Whitechapel, its streets shaded in reds, blues and black, with Whitechapel High Street running across.",
    credit: "Map of Whitechapel from Charles Booth's Life and Labour of the People, Volume 1: East London (Macmillan, 1889). Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Booth_map_of_Whitechapel.jpg",
    isIllustration: false,
    fit: 'contain',
  },
  streetLife: {
    src: streetLifeImage,
    alt: 'Old photograph of two women in aprons talking in the doorway of a cramped second-hand shop on a London street.',
    credit: "John Thomson and Adolphe Smith, Street Life in London, 1877 (LSE Library). Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:From_'Street_Life_in_London',_1877,_by_John_Thomson_and_Adolphe_Smith-_(6960859488).jpg",
    isIllustration: false,
  },
  vigilance: {
    src: vigilanceImage,
    alt: 'Newspaper engraving in two panels: men of the vigilance committee watching a homeless woman at night, and a group of men eyeing a suspicious-looking man under a lamp.',
    credit: 'R. Taylor after M. Brown, "With the Vigilance Committee in the East End", The Illustrated London News, 13 October 1888. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:The_Illustrated_London_News_-_October_13,_1888_-_With_the_Vigilance_Committee_in_the_East_End.jpg',
    isIllustration: false,
  },
  dearBoss: {
    src: dearBossImage,
    alt: 'The first page of the "Dear Boss" letter, handwritten in red ink and dated 25 Sept. 1888.',
    credit: 'The "Dear Boss" letter, 25 September 1888, page 1. The National Archives, MEPO 3/142. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:DearBossletterJacktheRipper.jpg',
    isIllustration: false,
    fit: 'contain',
  },
  fromHell: {
    src: fromHellImage,
    alt: 'The "From hell" letter to Mr Lusk, handwritten in dark ink on stained paper.',
    credit: 'The "From hell" letter, October 1888. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:FromHellLetter.jpg',
    isIllustration: false,
    fit: 'contain',
  },
  goulstonWriting: {
    src: goulstonWritingImage,
    alt: 'A police copy of the chalked line, in five handwritten lines: "The Juwes are the men That Will not be Blamed for nothing".',
    credit: "Police copy of the writing in Goulston Street, attached to Sir Charles Warren's report, 1888. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:The_Juwes_are_the_men_that_Will_not_be_Blamed_for_nothing.JPG",
    isIllustration: false,
    fit: 'contain',
  },
  macnaghtenMemo: {
    src: macnaghtenMemoImage,
    alt: "A handwritten page of Sir Melville Macnaghten's memorandum, its numbered paragraphs naming three men.",
    credit: "Sir Melville Macnaghten's memorandum, 23 February 1894. Metropolitan Police Service. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Macnaghten_memorandum.JPG",
    isIllustration: false,
    fit: 'contain',
  },
} as const satisfies Record<string, ImageAsset>;

/**
 * Jack the Ripper (1888).
 * The hook, the story, the closing modal and the central question are docs/content/jack-the-ripper/story.md
 * (tests: story-sync.test.ts). The 26 case files and the seven legends are built from files.md and legends.md by
 * src/lib/files-evidence.ts, with the ids, sources and theory mapping in files-map.ts (tests: files-sync.test.ts,
 * legends-sync.test.ts). The theories and their standings are the table at the end of files.md.
 * Tone rule for this case: the five women are people first. No injuries, no crime-scene detail, anywhere.
 */
export const jackTheRipper: Case = {
  id: 'jack-the-ripper',
  title: 'Jack the Ripper',
  year: 1888,
  unsolved: true,
  teaser: 'Whitechapel, 1888. The killer was never named.',
  caseNumber: 'CASE No. 1888-JR',
  deskGuideIntro: 'In the autumn of 1888, five women were killed in Whitechapel, London. The killer was never named.',

  // The hook: the case's first screen (story.md, "Hook").
  hook: {
    lines: ['Five women were murdered.', "The world remembers their killer's nickname.", 'Almost no one remembers their names.'],
    dateline: 'Autumn 1888. London.',
    image: IMAGES.dorsetStreet,
  },

  // story.md: five chapters, then the closing modal. A blank line in the file is a paragraph here; its lines are
  // separated by "\n".
  story: [
    {
      id: 's-whitechapel',
      kicker: 'London, 1888',
      heading: 'Whitechapel',
      image: IMAGES.boothMap,
      laterImages: [{ fromStep: 1, image: IMAGES.streetLife }],
      emphasis: ['more famous than any of them'],
      body: [
        "In 1888, {{ref:whitechapel|Whitechapel}} was one of the poorest corners of London.\nThousands of people crowded into its narrow streets.\nA bed in a {{ref:lodging-house|lodging house}} cost a few pennies a night.\nThose who couldn't pay slept in doorways, stairwells and yards.",
        'Five of them were women whose lives had fallen apart:\n**{{ref:polly-nichols|Mary Ann "Polly" Nichols}}**, 43, a mother of five, separated from her husband.\n**{{ref:annie-chapman|Annie Chapman}}**, 47, once married to a coachman, until drink cost her her family.\n**{{ref:elizabeth-stride|Elizabeth Stride}}**, 44, born in Sweden, who came to London as a young woman.\n**{{ref:catherine-eddowes|Catherine Eddowes}}**, 46, a mother of three.\n**{{ref:mary-jane-kelly|Mary Jane Kelly}}**, about 25, whose past is still a mystery.',
        'They never met.\nBut by the end of that autumn, all five would be dead.',
        'And the man who killed them would become more famous than any of them.',
      ],
    },
    {
      id: 's-terror',
      kicker: 'August – September 1888',
      heading: 'The autumn of terror',
      image: IMAGES.vigilance,
      emphasis: ['Then one of them received a letter.'],
      body: [
        "On 31 August 1888, Polly Nichols was found dead in a street called {{ref:bucks-row|Buck's Row}}.\nA week later, on 8 September, Annie Chapman was found in a backyard on {{ref:hanbury-street|Hanbury Street}}.",
        'The police had no suspect.\nWhitechapel was terrified.\nLocal businessmen formed a {{ref:vigilance-committee|vigilance committee}} to patrol the streets themselves.\nIts chairman was a builder named {{ref:george-lusk|George Lusk}}.',
        'Newspapers sold out every edition.\nThen one of them received a letter.',
      ],
    },
    {
      id: 's-name',
      kicker: 'September – October 1888',
      heading: 'The name',
      image: IMAGES.dearBoss,
      laterImages: [{ fromStep: 2, image: IMAGES.fromHell }],
      emphasis: ['Jack the Ripper.'],
      body: [
        'On 27 September, a news agency in London received a letter written in red ink.\nIt was addressed "{{ref:dear-boss|Dear Boss}}", and its writer claimed to be the killer.\nIt was signed with a name no one had heard before: Jack the Ripper.',
        'Three nights later, two more women were killed, less than an hour apart.\nElizabeth Stride, in a yard off {{ref:berner-street|Berner Street}}.\nCatherine Eddowes, in {{ref:mitre-square|Mitre Square}}.',
        'Two weeks after that, George Lusk received a small parcel.\nInside was a letter that began "{{ref:from-hell|From hell}}".\nAnd half of a human kidney.',
      ],
    },
    {
      id: 's-last',
      kicker: '9 November 1888',
      heading: 'The last one',
      image: IMAGES.goulstonWriting,
      emphasis: ['And who was he?'],
      body: [
        'On 9 November, Mary Jane Kelly was killed in {{ref:dorset-street|her own room}}, the only one of the five killed indoors.\nAfter that, the killings stopped.',
        'The police went from house to house.\nThey handed out eighty thousand leaflets.\nThey investigated three hundred people and held eighty.\nNo one was ever charged.',
        'But the bigger questions remain.',
        'Were the letters really from the killer, or from someone selling a story?',
        'Why did the killings stop?',
        'And who was he?',
      ],
    },
    {
      id: 's-wrong-question',
      kicker: 'Since 1892',
      heading: 'The wrong question',
      image: IMAGES.macnaghtenMemo,
      // The last line, over the street where the last of them lived, darkened.
      laterImages: [{ fromStep: 5, image: IMAGES.dorsetStreet, darker: true }],
      emphasis: ['Very few asked who they were.'],
      body: [
        'In 1892, the police closed the file. The legend never closed at all.',
        'Years later, senior detectives said they believed the "Dear Boss" letter had been written by a journalist, to sell newspapers.\nIf so, the most famous name in crime was invented by the press.',
        "Since then, people have accused almost everyone:\n{{ref:francis-tumblety|a doctor}}, {{ref:aaron-kosminski|a barber}}, {{ref:walter-sickert|a painter}}, a poet, even {{ref:albert-victor|a member of the royal family}}.\nIn 2014, a businessman claimed {{ref:shawl|a shawl's DNA}} had finally solved the case.\nScientists are still arguing about it.",
        "Meanwhile, the five women were remembered with a single word: prostitutes.\nIn 2019, the historian {{ref:hallie-rubenhold|Hallie Rubenhold}} argued that there's no evidence three of them ever were.\nOther researchers disagree, and the argument goes on.\nWhat no one disputes is that they were poor, often homeless, and alone in the streets at night.",
        'For more than 130 years, people have asked who he was.',
        'Very few asked who they were.',
      ],
    },
  ],

  // The question screen, after the last chapter and before the closing modal.
  centralQuestion: 'So who was Jack the Ripper?',
  centralQuestionLines: ['So who was Jack the Ripper?'],
  centralQuestionEmphasis: ['Jack the Ripper'],

  // The closing modal (story.md, "Closing modal").
  fork: {
    prompt: "The story ends here. The case doesn't.",
    body: [
      "We've gathered every claim ever made about Jack the Ripper.\nHistory and legend, side by side, waiting for you to investigate.",
      'Some come from police records. Some were made up later. Some, no one can agree on.',
      'Read what people said. Weigh the evidence. Decide what really happened.',
    ],
    investigateLabel: 'Open the case files',
  },

  // files.md, "Theory names used below" and the standings table at its end.
  theories: [
    { id: 't-local', title: 'A local man nobody noticed', standing: 'leading',
      claim: 'The killer was an ordinary man who lived in Whitechapel. He knew every alley, looked like everyone else on the street, and was never caught or named.',
      standingReason: 'The places, the timing and the witnesses all point to someone local and ordinary-looking. Most experts lean this way.' },
    { id: 't-kosminski', title: 'The barber in the asylum', standing: 'considered',
      claim: 'The killer was Aaron Kosminski, a Polish barber who lived nearby. Senior detectives privately believed it was him, and in 1891 he was locked away in an asylum.',
      standingReason: 'Named by senior police, but on evidence never made public, and the link to Aaron Kosminski is weak.' },
    { id: 't-druitt', title: 'The lawyer in the river', standing: 'considered',
      claim: 'The killer was Montague Druitt, a young lawyer. The killings stopped when he drowned himself in the Thames in December 1888.',
      standingReason: "Considered, but weak. The timing of his death fits; his alibi and where he lived don't." },
    { id: 't-doctor', title: 'A man with medical skill', standing: 'considered',
      claim: 'The killer had medical training. Some police suspected an American who sold fake cures and called himself a doctor, Francis Tumblety.',
      standingReason: 'Considered, but weak. The doctors at the time disagreed about medical skill, and no doctor was ever tied to the killings.' },
    { id: 't-royal', title: 'A royal cover-up', standing: 'rejected',
      claim: "The women knew a royal secret: that the Queen's grandson had secretly married. They were silenced on orders from the palace.",
      standingReason: 'Built on a story its own source admitted was a hoax.' },
    { id: 't-sickert', title: "The painter's secret", standing: 'rejected',
      claim: 'The killer was Walter Sickert, a famous London painter, who some writers say hid clues to the crimes in his paintings.',
      standingReason: 'Letters place him in France for much of September 1888, and the case against him leans on hoax letters.' },
  ],


  evidence: evidenceFromDoc(filesDoc, { theories: FILES_THEORY_MAP, files: FILES, links: FILE_LINKS }),

  // The full retellings of legends.md, for the bound volume (tests: legends-sync.test.ts).
  legends: legendsFromDoc(legendsDoc, LEGENDS),

  sources: [
    { id: 'src-wiki-whitechapel', kind: 'secondary', title: 'Whitechapel murders', url: 'https://en.wikipedia.org/wiki/Whitechapel_murders', citation: 'Wikipedia, "Whitechapel murders"' },
    { id: 'src-wiki-ripper', kind: 'secondary', title: 'Jack the Ripper', url: 'https://en.wikipedia.org/wiki/Jack_the_Ripper', citation: 'Wikipedia, "Jack the Ripper"' },
    { id: 'src-wiki-suspects', kind: 'secondary', title: 'Jack the Ripper suspects', url: 'https://en.wikipedia.org/wiki/Jack_the_Ripper_suspects', citation: 'Wikipedia, "Jack the Ripper suspects"' },
    { id: 'src-wiki-graffito', kind: 'secondary', title: 'Goulston Street graffito', url: 'https://en.wikipedia.org/wiki/Goulston_Street_graffito', citation: 'Wikipedia, "Goulston Street graffito"' },
    { id: 'src-wiki-pizer', kind: 'secondary', title: 'John Pizer', url: 'https://en.wikipedia.org/wiki/John_Pizer', citation: 'Wikipedia, "John Pizer"' },
    { id: 'src-wiki-druitt', kind: 'secondary', title: 'Montague Druitt', url: 'https://en.wikipedia.org/wiki/Montague_Druitt', citation: 'Wikipedia, "Montague Druitt"' },
    { id: 'src-wiki-kosminski', kind: 'secondary', title: 'Aaron Kosminski', url: 'https://en.wikipedia.org/wiki/Aaron_Kosminski', citation: 'Wikipedia, "Aaron Kosminski"' },
    { id: 'src-wiki-swanson', kind: 'secondary', title: 'Donald Swanson', url: 'https://en.wikipedia.org/wiki/Donald_Swanson', citation: 'Wikipedia, "Donald Swanson"' },
    { id: 'src-wiki-schwartz', kind: 'secondary', title: 'Israel Schwartz', url: 'https://en.wikipedia.org/wiki/Israel_Schwartz', citation: 'Wikipedia, "Israel Schwartz"' },
    { id: 'src-wiki-phillips', kind: 'secondary', title: 'George Bagster Phillips', url: 'https://en.wikipedia.org/wiki/George_Bagster_Phillips', citation: 'Wikipedia, "George Bagster Phillips"' },
    { id: 'src-wiki-bond', kind: 'secondary', title: 'Thomas Bond (British physician)', url: 'https://en.wikipedia.org/wiki/Thomas_Bond_(British_physician)', citation: 'Wikipedia, "Thomas Bond (British physician)"' },
    { id: 'src-wiki-dear-boss', kind: 'secondary', title: 'Dear Boss letter', url: 'https://en.wikipedia.org/wiki/Dear_Boss_letter', citation: 'Wikipedia, "Dear Boss letter"' },
    { id: 'src-wiki-final-solution', kind: 'secondary', title: 'Jack the Ripper: The Final Solution', url: 'https://en.wikipedia.org/wiki/Jack_the_Ripper:_The_Final_Solution', citation: 'Wikipedia, "Jack the Ripper: The Final Solution"' },
    { id: 'src-wiki-from-hell', kind: 'secondary', title: 'From Hell letter', url: 'https://en.wikipedia.org/wiki/From_Hell_letter', citation: 'Wikipedia, "From Hell letter"' },
    { id: 'src-wiki-lusk', kind: 'secondary', title: 'George Lusk', url: 'https://en.wikipedia.org/wiki/George_Lusk', citation: 'Wikipedia, "George Lusk"' },
    { id: 'src-wiki-warren', kind: 'secondary', title: 'Charles Warren', url: 'https://en.wikipedia.org/wiki/Charles_Warren', citation: 'Wikipedia, "Charles Warren"' },
    { id: 'src-wiki-macnaghten', kind: 'secondary', title: 'Melville Macnaghten', url: 'https://en.wikipedia.org/wiki/Melville_Macnaghten', citation: 'Wikipedia, "Melville Macnaghten"' },
    { id: 'src-wiki-tumblety', kind: 'secondary', title: 'Francis Tumblety', url: 'https://en.wikipedia.org/wiki/Francis_Tumblety', citation: 'Wikipedia, "Francis Tumblety"' },
    { id: 'src-wiki-sickert', kind: 'secondary', title: 'Walter Sickert', url: 'https://en.wikipedia.org/wiki/Walter_Sickert', citation: 'Wikipedia, "Walter Sickert"' },
    { id: 'src-wiki-stride', kind: 'secondary', title: 'Elizabeth Stride', url: 'https://en.wikipedia.org/wiki/Elizabeth_Stride', citation: 'Wikipedia, "Elizabeth Stride"' },
    { id: 'src-wiki-eddowes', kind: 'secondary', title: 'Catherine Eddowes', url: 'https://en.wikipedia.org/wiki/Catherine_Eddowes', citation: 'Wikipedia, "Catherine Eddowes"' },
    { id: 'src-wiki-the-five', kind: 'secondary', title: 'The Five: The Untold Lives of the Women Killed by Jack the Ripper', url: 'https://en.wikipedia.org/wiki/The_Five:_The_Untold_Lives_of_the_Women_Killed_by_Jack_the_Ripper', citation: 'Wikipedia, "The Five: The Untold Lives of the Women Killed by Jack the Ripper"' },
    { id: 'src-national-archives', kind: 'official', title: 'The "Dear Boss" letter', url: 'https://www.nationalarchives.gov.uk/explore-the-collection/stories/hoax-letter-signed-by-jack-the-ripper/', citation: 'The National Archives, MEPO 3/142' },
    { id: 'src-jtr-org-druitt', kind: 'secondary', title: 'Montague John Druitt', url: 'https://www.jack-the-ripper.org/druitt.htm', citation: 'jack-the-ripper.org, "Montague John Druitt"' },
    { id: 'src-jtr-org-tumblety', kind: 'secondary', title: 'Francis Tumblety', url: 'https://www.jack-the-ripper.org/francis-tumblety.htm', citation: 'jack-the-ripper.org, "Francis Tumblety"' },
    { id: 'src-casebook-memo', kind: 'official', title: 'The Macnaghten memoranda', url: 'https://casebook.org/official_documents/memo.html', author: 'Melville Macnaghten', year: 1894, citation: 'Casebook: Jack the Ripper, the full text of the memoranda of 23 February 1894' },
    { id: 'src-casebook-littlechild', kind: 'official', title: 'The Littlechild letter', url: 'https://casebook.org/official_documents/lcletter.html', author: 'John Littlechild', year: 1913, citation: 'Casebook: Jack the Ripper, John Littlechild\'s letter of 23 September 1913' },
    { id: 'src-history-com', kind: 'secondary', title: 'Jack the Ripper claims first victim', url: 'https://www.history.com/this-day-in-history/august-31/jack-the-ripper-claims-first-victim', citation: 'History.com, "Jack the Ripper claims first victim"' },
    { id: 'src-nini', kind: 'secondary', title: 'An authorship analysis of the Jack the Ripper letters', url: 'https://doi.org/10.1093/llc/fqx065', author: 'Andrea Nini', year: 2018, citation: 'Andrea Nini, Digital Scholarship in the Humanities (Oxford University Press), 2018' },
    { id: 'src-livescience', kind: 'secondary', title: 'The Questionable Science Behind the New Jack the Ripper Claim', url: 'https://www.livescience.com/65034-jack-the-ripper-shawl-evidence.html', citation: 'Live Science, 2019' },
    { id: 'src-smithsonian-shawl', kind: 'secondary', title: 'The shawl DNA study and its doubts', url: 'https://www.smithsonianmag.com/smart-news/no-we-still-cannot-confirm-identity-jack-rippers-180971726/', citation: 'Smithsonian Magazine, 2019' },
    { id: 'src-txst', kind: 'secondary', title: 'Jack the Ripper: A wrongful conviction based on flawed DNA analysis', url: 'https://news.txst.edu/research-and-innovation/2019/jack-the-ripped-wrong-conviction-based-on-flawed-dna-analysis.html', citation: 'Texas State University News, 2019 (Kim Rossmo)' },
    { id: 'src-spectator', kind: 'secondary', title: "Walter Sickert's letters from France", citation: 'The Spectator, on the family letters that place Walter Sickert in France in September 1888' },
    { id: 'src-history-today', kind: 'secondary', title: "'The Five' by Hallie Rubenhold review", url: 'https://www.historytoday.com/node/54725', citation: 'History Today' },
    { id: 'src-smithsonian-five', kind: 'secondary', title: "New Book Chronicles the Lives of Jack the Ripper's Victims", url: 'https://www.smithsonianmag.com/smart-news/new-book-chronicles-lives-jack-rippers-victims-180971646/', citation: 'Smithsonian Magazine, 2019' },
    { id: 'src-paperspast', kind: 'secondary', title: 'The Press, 20 June 1978', url: 'https://paperspast.natlib.govt.nz/newspapers/CHP19780620.2.64.16', citation: 'The Press (Christchurch), 20 June 1978, via Papers Past: Joseph Gorman tells the Sunday Times the royal story was a hoax' },
  ],

  // The portals: short and factual, consistent with files.md. Portraits only where a real one exists; none is known
  // for Aaron Kosminski, and the five women are named, not pictured.
  references: [
    // The five women
    { id: 'polly-nichols', kind: 'person', label: 'Mary Ann "Polly" Nichols', sources: ['src-wiki-whitechapel', 'src-wiki-the-five'],
      profile: ['Mary Ann "Polly" Nichols, 43, a mother of five, separated from her husband.', "She was found dead in Buck's Row, Whitechapel, on 31 August 1888."] },
    { id: 'annie-chapman', kind: 'person', label: 'Annie Chapman', sources: ['src-wiki-whitechapel', 'src-wiki-the-five'],
      profile: ['Annie Chapman, 47. She was once married to a coachman, until drink cost her her family.', 'She was found in a backyard on Hanbury Street on 8 September 1888.'] },
    { id: 'elizabeth-stride', kind: 'person', label: 'Elizabeth Stride', sources: ['src-wiki-stride', 'src-wiki-the-five'],
      profile: ['Elizabeth Stride, 44, born in Sweden. She came to London as a young woman.', 'She was killed in a yard off Berner Street in the early hours of 30 September 1888.'] },
    { id: 'catherine-eddowes', kind: 'person', label: 'Catherine Eddowes', sources: ['src-wiki-eddowes', 'src-wiki-the-five'],
      profile: ['Catherine Eddowes, 46, a mother of three.', 'She was killed in Mitre Square, inside the City of London, less than an hour after Elizabeth Stride, on 30 September 1888.'] },
    { id: 'mary-jane-kelly', kind: 'person', label: 'Mary Jane Kelly', sources: ['src-wiki-whitechapel', 'src-wiki-the-five'],
      profile: ['Mary Jane Kelly, about 25. Her past is still a mystery.', "She was killed in her own room in Miller's Court, off Dorset Street, on 9 November 1888: the only one of the five killed indoors."] },
    // The people around the case
    { id: 'george-lusk', kind: 'person', label: 'George Lusk', sources: ['src-wiki-lusk', 'src-wiki-from-hell'],
      profile: ['A builder, and the chairman of the vigilance committee that local businessmen formed in September 1888.', 'On 16 October he received a small box holding the "From hell" letter.'] },
    { id: 'charles-warren', kind: 'person', label: 'Sir Charles Warren', sources: ['src-wiki-warren', 'src-wiki-graffito'],
      image: {
        src: refWarrenImage,
        alt: 'Engraved portrait of a man with a heavy moustache and side-whiskers, in a uniform with a star on his chest.',
        credit: 'Engraved portrait of Sir Charles Warren, The Graphic, 3 September 1887. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Sir_Charles_Warren_(engraved_portrait).png',
        isIllustration: false,
      },
      profile: ['Commissioner of the Metropolitan Police in 1888.', 'He ordered the chalked line in Goulston Street rubbed out before dawn, before it could be photographed, fearing riots against the Jewish families who lived there.'] },
    { id: 'melville-macnaghten', kind: 'person', label: 'Sir Melville Macnaghten', sources: ['src-wiki-macnaghten', 'src-casebook-memo'],
      image: {
        src: refMacnaghtenImage,
        alt: 'Old photograph of a seated man with a moustache, in an embroidered court uniform with medals, a sword across his knees.',
        credit: 'Sir Melville Macnaghten (1853–1921). Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Sir_Melville_Leslie_Macnaghten_(1853-1921).jpg',
        isIllustration: false,
      },
      profile: ['A senior detective at Scotland Yard.', 'In a private note of February 1894 he listed three men he thought more likely than the one a newspaper had named: Druitt, Kosminski and Ostrog. He did not say any of them did it, and he got basic facts about Druitt wrong.'] },
    { id: 'montague-druitt', kind: 'person', label: 'Montague Druitt', sources: ['src-wiki-druitt', 'src-jtr-org-druitt'],
      image: {
        src: refDruittImage,
        alt: 'Faded old photograph of a young man with a small moustache and neatly parted hair, in a jacket and tie.',
        credit: 'Montague John Druitt, c. 1875–76. Photograph by William Savage. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Druitt2.jpg',
        isIllustration: false,
      },
      profile: ['A 31-year-old barrister and part-time schoolmaster.', 'He disappeared in early December 1888, and his body was found in the Thames at Chiswick on 31 December. The inquest found that he had taken his own life. The timing made him a suspect; where he was on 1 September, and where he lived, argue against it.'] },
    { id: 'aaron-kosminski', kind: 'person', label: 'Aaron Kosminski', sources: ['src-wiki-kosminski', 'src-wiki-swanson'],
      profile: ['A Polish-born barber in Whitechapel, committed to an asylum in 1891. He lived until 1919.', 'Senior police named a "Kosminski" in private, on evidence never made public. Whether they meant him is disputed.', 'No photograph or portrait of him is known.'] },
    { id: 'walter-sickert', kind: 'person', label: 'Walter Sickert', sources: ['src-wiki-sickert', 'src-spectator'],
      image: {
        src: refSickertImage,
        alt: 'Old black-and-white photograph of a young man with tousled hair, in a dark jacket and a cravat.',
        credit: 'Walter Sickert, 1884. Unknown photographer. Public domain, via Wikimedia Commons: https://commons.wikimedia.org/wiki/File:Walter_Sickert_1884.jpg',
        isIllustration: false,
      },
      profile: ['A painter, living in London in 1888.', 'Modern writers have accused him, leaning on the letters. Family letters place him in France for much of September 1888.'] },
    { id: 'francis-tumblety', kind: 'person', label: 'Francis Tumblety', sources: ['src-wiki-tumblety', 'src-casebook-littlechild', 'src-jtr-org-tumblety'],
      profile: ['An American quack doctor.', 'In a private letter of 1913, a retired chief inspector, John Littlechild, named him "a very likely" suspect among those the police had considered, while noting that he was not known to be violent.'] },
    { id: 'albert-victor', kind: 'person', label: 'Prince Albert Victor', sources: ['src-wiki-final-solution', 'src-paperspast'],
      profile: ["Queen Victoria's grandson, second in line to the throne in 1888.", 'A book of 1976 claimed the killings were ordered to hide his secret marriage. Its main source told the Sunday Times in 1978 that he had made it all up.'] },
    { id: 'hallie-rubenhold', kind: 'person', label: 'Hallie Rubenhold', sources: ['src-wiki-the-five', 'src-history-today'],
      profile: ['A historian. Her book The Five (2019) tells the lives of the five women.', 'She argued that there is no evidence three of them ever sold sex. Other researchers disagree.'] },
    // The places
    { id: 'whitechapel', kind: 'place', label: 'Whitechapel', sources: ['src-wiki-whitechapel'],
      profile: ["A district of London's East End, just outside the City.", 'In 1888 it was one of the poorest corners of the capital, its narrow streets crowded with cheap lodging houses.'] },
    { id: 'bucks-row', kind: 'place', label: "Buck's Row", sources: ['src-wiki-whitechapel'],
      profile: ['A narrow street in Whitechapel, behind Whitechapel Road.', 'Polly Nichols was found there on 31 August 1888.'] },
    { id: 'hanbury-street', kind: 'place', label: 'Hanbury Street', sources: ['src-wiki-whitechapel'],
      profile: ['A street in Spitalfields, just north of Whitechapel.', 'Annie Chapman was found in a backyard there on 8 September 1888.'] },
    { id: 'berner-street', kind: 'place', label: 'Berner Street', sources: ['src-wiki-stride', 'src-wiki-schwartz'],
      profile: ['A street running south from Commercial Road.', 'Elizabeth Stride was killed in a yard off it in the early hours of 30 September 1888.'] },
    { id: 'mitre-square', kind: 'place', label: 'Mitre Square', sources: ['src-wiki-eddowes'],
      profile: ['A small square inside the City of London, which had its own police force.', 'Catherine Eddowes was killed there on 30 September 1888, so two forces were now hunting one man.'] },
    { id: 'dorset-street', kind: 'place', label: 'Dorset Street', sources: ['src-wiki-whitechapel'],
      profile: ['A short street in Spitalfields, lined with lodging houses.', "Mary Jane Kelly lived in a room in Miller's Court, off it, and was killed there on 9 November 1888."] },
    { id: 'goulston-street', kind: 'place', label: 'Goulston Street', sources: ['src-wiki-graffito'],
      profile: ['A street back towards Whitechapel from Mitre Square.', "A piece of Catherine Eddowes's apron was found in a doorway there on 30 September 1888, under a line written in chalk."] },
    // The terms
    { id: 'lodging-house', kind: 'term', label: 'lodging house', sources: ['src-wiki-whitechapel'],
      profile: ['A house that let beds by the night, for a few pennies each, in shared rooms.', "Those who couldn't pay slept in doorways, stairwells and yards."] },
    { id: 'vigilance-committee', kind: 'term', label: 'vigilance committee', sources: ['src-wiki-lusk'],
      profile: ['A group of local men who patrolled the streets themselves.', 'In Whitechapel, businessmen formed one in September 1888, with the builder George Lusk as its chairman.'] },
    { id: 'dear-boss', kind: 'term', label: '"Dear Boss"', sources: ['src-wiki-dear-boss', 'src-national-archives'],
      profile: ['A letter in red ink, dated 25 September 1888, that reached the Central News Agency on 27 September. It was the first to be signed "Jack the Ripper".', 'Senior police later said they believed a journalist wrote it.'] },
    { id: 'from-hell', kind: 'term', label: '"From hell"', sources: ['src-wiki-from-hell', 'src-wiki-lusk'],
      profile: ['The letter George Lusk received in a small box on 16 October 1888. It began "From hell".', 'Whether it came from the killer is far less certain.'] },
    { id: 'shawl', kind: 'term', label: 'the shawl', sources: ['src-livescience', 'src-txst', 'src-smithsonian-shawl'],
      profile: [
        'A family story says a policeman took a silk shawl from beside Catherine Eddowes in 1888.',
        'It was sold at auction in 2007.',
        'Two stains on it were compared with living people: one with a relative of Catherine Eddowes, the other with a relative of Aaron Kosminski. Both seemed to match.',
        "But that type of DNA is shared by many people in the same family line, so it can't point to one man.",
      ] },
  ],

  historiansSummary: [
    'No one knows who killed the five women. No one was ever charged.',
    'Most experts lean towards a local man nobody noticed: the places, the timing and the witnesses all point to someone local and ordinary-looking.',
    'The named suspects, from Kosminski and Druitt to a man with medical skill, rest on weak or private evidence. The royal cover-up and the case against Walter Sickert are rejected.',
  ],

  closeThreshold: 6,

  // The story's chart is an old street map of Whitechapel, drawn in the sea chart's hand. The streets were traced on the
  // Ordnance Survey map of 1894 (~/histor-media, map-1894: a reference only, never shipped), anchored at Mitre Square
  // at about 0.65 m to the pixel; Hanbury Street and Buck's Row lie off that sheet and are placed from their real
  // distances to Dorset Street and Berner Street. Each place is marked as the story reaches it; there is no route
  // between them. The apron in Goulston Street is a trace, marked with a cross.
  voyage: {
    style: 'streets',
    title: 'Map of Whitechapel, 1888',
    view: { west: -0.0805, east: -0.058, south: 51.5118, north: 51.5212 },
    compass: { x: 0.92, y: 0.86 },
    points: [
      { id: 'bucks-row', label: "Buck's Row", note: 'Polly Nichols, 31 Aug', lat: 51.52006, lon: -0.0614, chapter: 's-terror', kind: 'killed' },
      { id: 'hanbury-street', label: 'Hanbury Street', note: 'Annie Chapman, 8 Sep', lat: 51.51957, lon: -0.07313, chapter: 's-terror', kind: 'killed' },
      { id: 'berner-street', label: 'Berner Street', note: 'Elizabeth Stride, 30 Sep', lat: 51.51346, lon: -0.0662, chapter: 's-name', kind: 'killed' },
      { id: 'mitre-square', label: 'Mitre Square', note: 'Catherine Eddowes, 30 Sep', lat: 51.5134, lon: -0.0777, chapter: 's-name', kind: 'killed' },
      { id: 'goulston-street', label: 'Goulston Street', note: 'The apron, 30 Sep', lat: 51.51601, lon: -0.07489, chapter: 's-name', kind: 'trace' },
      { id: 'dorset-street', label: "Dorset Street, Miller's Court", note: 'Mary Jane Kelly, 9 Nov', lat: 51.51807, lon: -0.075, chapter: 's-last', kind: 'killed' },
    ],
    streets: [
      { name: 'Aldgate High Street', main: true, path: [[51.51308, -0.0774], [51.51372, -0.07573], [51.51424, -0.07396]] },
      { name: 'Whitechapel High Street', main: true, path: [[51.51424, -0.07396], [51.51488, -0.07182], [51.51592, -0.06903]] },
      { name: 'Whitechapel Road', main: true, path: [[51.51592, -0.06903], [51.51719, -0.06578], [51.51829, -0.06252], [51.51945, -0.0588]] },
      { name: 'Commercial Street', main: true, path: [[51.51488, -0.07182], [51.51638, -0.07322], [51.51795, -0.07443], [51.51962, -0.07573], [51.52072, -0.07657]] },
      { name: 'Commercial Road', main: true, path: [[51.51482, -0.07145], [51.51464, -0.06857], [51.51453, -0.06531], [51.51424, -0.06113]] },
      // Berner Street (named by its point)
      { path: [[51.51456, -0.06629], [51.51346, -0.0662], [51.5125, -0.06615]] },
      { name: 'Brick Lane', path: [[51.51569, -0.07024], [51.51656, -0.07071], [51.51748, -0.07108], [51.51916, -0.07154], [51.52072, -0.07187]] },
      // Hanbury Street (named by its point)
      { path: [[51.51958, -0.07601], [51.51969, -0.07154], [51.51997, -0.06764]] },
      // Buck's Row (named by its point)
      { path: [[51.51993, -0.06345], [51.52016, -0.05964]] },
      { name: 'Brady Street', path: [[51.51928, -0.0601], [51.52096, -0.05973]] },
      // Dorset Street (named by its point)
      { path: [[51.51801, -0.07601], [51.51796, -0.07445]] },
      // Goulston Street (named by its point)
      { path: [[51.5143, -0.07387], [51.51528, -0.07443], [51.51615, -0.07503]] },
      { name: 'Wentworth Street', path: [[51.51592, -0.07657], [51.51615, -0.07503], [51.51638, -0.07322], [51.51661, -0.07071]] },
      { name: 'Middlesex Street', path: [[51.51418, -0.07396], [51.5154, -0.07573], [51.51725, -0.07731]] },
      // Mitre Street, beside the square (named by its point)
      { path: [[51.5132, -0.0768], [51.51383, -0.07824]] },
      { name: 'Leman Street', path: [[51.51482, -0.07173], [51.51378, -0.07099], [51.5125, -0.07043]] },
      { name: 'Houndsditch', path: [[51.51331, -0.07647], [51.5147, -0.07843]] },
    ],
  },

  theme: {
    id: 'jack-the-ripper-theme',
  },
};

export default jackTheRipper;
