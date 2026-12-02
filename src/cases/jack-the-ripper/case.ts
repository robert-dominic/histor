// src/cases/jack-the-ripper/case.ts
import type { Case } from '@/types/case';
import { evidenceFromDoc, legendsFromDoc } from '@/lib/files-evidence';
import filesDoc from '../../../docs/content/jack-the-ripper/files.md?raw';
import legendsDoc from '../../../docs/content/jack-the-ripper/legends.md?raw';
import { FILES, FILES_THEORY_MAP, FILE_LINKS, LEGENDS } from './files-map';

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
  },

  // story.md: five chapters, then the closing modal. A blank line in the file is a paragraph here; its lines are
  // separated by "\n".
  story: [
    {
      id: 's-whitechapel',
      kicker: 'London, 1888',
      heading: 'Whitechapel',
      emphasis: ['more famous than any of them'],
      body: [
        "In 1888, Whitechapel was one of the poorest corners of London.\nThousands of people crowded into its narrow streets.\nA bed in a lodging house cost a few pennies a night.\nThose who couldn't pay slept in doorways, stairwells and yards.",
        'Five of them were women whose lives had fallen apart:\n**Mary Ann "Polly" Nichols**, 43, a mother of five, separated from her husband.\n**Annie Chapman**, 47, once married to a coachman, until drink cost her her family.\n**Elizabeth Stride**, 44, born in Sweden, who came to London as a young woman.\n**Catherine Eddowes**, 46, a mother of three.\n**Mary Jane Kelly**, about 25, whose past is still a mystery.',
        'They never met.\nBy the end of that autumn, all five would be dead.',
        'And the man who killed them would become more famous than any of them.',
      ],
    },
    {
      id: 's-terror',
      kicker: 'August – September 1888',
      heading: 'The autumn of terror',
      emphasis: ['Then one of them received a letter.'],
      body: [
        "On 31 August 1888, Polly Nichols was found dead in a street called Buck's Row.\nA week later, on 8 September, Annie Chapman was found in a backyard on Hanbury Street.",
        'The police had no suspect.\nWhitechapel was terrified.\nLocal businessmen formed a vigilance committee to patrol the streets themselves.\nIts chairman was a builder named George Lusk.',
        'Newspapers sold out every edition.\nThen one of them received a letter.',
      ],
    },
    {
      id: 's-name',
      kicker: 'September – October 1888',
      heading: 'The name',
      emphasis: ['Jack the Ripper.'],
      body: [
        'On 27 September, a news agency in London received a letter written in red ink.\nIt was addressed "Dear Boss", and its writer claimed to be the killer.\nIt was signed with a name no one had heard before: Jack the Ripper.',
        'Three nights later, two more women were killed, less than an hour apart.\nElizabeth Stride, in a yard off Berner Street.\nCatherine Eddowes, in Mitre Square.',
        'Two weeks after that, George Lusk received a small parcel.\nInside was a letter that began "From hell".\nAnd half of a human kidney.',
      ],
    },
    {
      id: 's-last',
      kicker: '9 November 1888',
      heading: 'The last one',
      emphasis: ['And who was he?'],
      body: [
        'On 9 November, Mary Jane Kelly was killed in her own room, the only one of the five killed indoors.\nAfter that, the killings stopped.',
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
      emphasis: ['Very few asked who they were.'],
      body: [
        'In 1892, the police closed the file. The legend never closed at all.',
        'Years later, senior detectives said they believed the "Dear Boss" letter had been written by a journalist, to sell newspapers.\nIf so, the most famous name in crime was invented by the press.',
        "Since then, people have accused almost everyone:\na doctor, a barber, a painter, a poet, even a member of the royal family.\nIn 2014, a businessman claimed a shawl's DNA had finally solved the case.\nScientists are still arguing about it.",
        "Meanwhile, the five women were remembered with a single word: prostitutes.\nIn 2019, the historian Hallie Rubenhold argued that there's no evidence three of them ever were.\nOther researchers disagree, and the argument goes on.\nWhat no one disputes is that they were poor, often homeless, and alone in the streets at night.",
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
    { id: 't-local', title: 'An unknown local man', standing: 'leading',
      claim: 'Someone who lived in or near Whitechapel, knew its streets, and was never caught.',
      standingReason: 'The places, the timing and the witnesses all point to someone local and ordinary-looking. Most experts lean this way.' },
    { id: 't-kosminski', title: 'Aaron Kosminski', standing: 'considered',
      claim: 'A Polish-born barber, the suspect senior police named in private.',
      standingReason: 'Named by senior police, but on evidence never made public, and the link to Aaron Kosminski is weak.' },
    { id: 't-druitt', title: 'Montague Druitt', standing: 'considered',
      claim: 'A young barrister found drowned in the Thames weeks after the last killing.',
      standingReason: "Considered, but weak. The timing of his death fits; his alibi and where he lived don't." },
    { id: 't-doctor', title: 'A doctor', standing: 'considered',
      claim: 'A man with medical training, such as the American "doctor" Francis Tumblety.',
      standingReason: 'Considered, but weak. The doctors at the time disagreed about medical skill, and no doctor was ever tied to the killings.' },
    { id: 't-royal', title: 'A royal conspiracy', standing: 'rejected',
      claim: 'The killings were ordered to hide a royal scandal.',
      standingReason: 'Built on a story its own source admitted was a hoax.' },
    { id: 't-sickert', title: 'Walter Sickert', standing: 'rejected',
      claim: 'The painter Walter Sickert was the killer.',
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

  references: [],

  historiansSummary: [
    'No one knows who killed the five women. No one was ever charged.',
    'Most experts lean towards an unknown local man: the places, the timing and the witnesses all point to someone local and ordinary-looking.',
    'The named suspects, from Kosminski and Druitt to a doctor, rest on weak or private evidence. The royal conspiracy and the case against Walter Sickert are rejected.',
  ],

  closeThreshold: 6,

  theme: {
    id: 'jack-the-ripper-theme',
  },
};

export default jackTheRipper;
