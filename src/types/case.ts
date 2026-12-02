// src/types/case.ts
// The content contract for every Histor case. Written to match product.md and content-integrity.md.

/** An array with at least one item. */
export type NonEmptyArray<T> = [T, ...T[]];

// ---------- Sources ----------

export type SourceKind = 'testimony' | 'official' | 'secondary' | 'fiction';

interface SourceBase {
  id: string;
  title: string;
  kind: SourceKind;
  author?: string;
  /** Year of publication or of the record. */
  year?: number;
}

/** Every source needs a link, a citation, or both. */
export type Source = SourceBase &
  ({ url: string; citation?: string } | { url?: string; citation: string });

// ---------- Images ----------

export interface ImageAsset {
  /** Path to an asset inside the case folder. */
  src: string;
  alt: string;
  credit: string;
  /** Optional short caption that is always shown on the image, e.g. "The Mary Celeste, 1861". */
  caption?: string;
  /** True for drawings, reconstructions or AI images. Never shown as a photograph. */
  isIllustration: boolean;
  /**
   * How the story shows it behind the text: 'cover' fills the screen (the default); 'contain' shows it whole on the
   * dark, for a document, a letter or a small map that must not be cropped.
   */
  fit?: 'cover' | 'contain';
}

// ---------- References (tappable portals in the story) ----------

export type ReferenceKind = 'person' | 'place' | 'term' | 'ship';

export interface Reference {
  /** Used in story text as {{ref:<id>|<label>}}. */
  id: string;
  kind: ReferenceKind;
  /** Display name, e.g. "Benjamin Briggs". */
  label: string;
  /** Short profile shown in the portal. One string per paragraph. */
  profile: string[];
  /** Portrait for a person, old map for a place. */
  image?: ImageAsset;
  sources?: string[];
}

// ---------- Theories ----------

export type TheoryStanding = 'leading' | 'considered' | 'rejected';

export interface Theory {
  /** Starts with "t-". */
  id: string;
  /** e.g. "Feared sinking". */
  title: string;
  /** One-line claim, e.g. "The captain believed the ship was sinking and abandoned her." */
  claim: string;
  /** How historians rate it. Revealed only at the verdict. */
  standing: TheoryStanding;
  /** One line explaining the standing. */
  standingReason: string;
}

// ---------- Evidence ----------

export type EvidenceStatus = 'record' | 'disputed' | 'legend';

export interface Reading {
  /** Theory ids this evidence supports, per historians. */
  supports: string[];
  /** Theory ids this evidence weakens, per historians. */
  weakens: string[];
  /** One line shown after the user pins: how historians read this. */
  note: string;
}

interface EvidenceBase {
  /** Starts with "e-". */
  id: string;
  /** Short claim shown on the closed file, e.g. "The only lifeboat was gone". */
  title: string;
  /** "What it is": the file's content, shown when it is opened. One string per paragraph. */
  detail: string[];
  /** "Who said it, and when": the source of the claim. One string per paragraph. */
  whoSaid?: string[];
  /** "How solid it is": why the claim is trusted, or not. One string per paragraph. */
  howSolid?: string[];
  /** "Could support": the theories the file points to, by their titles, with a line on how. */
  couldSupport?: string;
  /** Source ids. At least one, enforced by the type. */
  sources: NonEmptyArray<string>;
  reading: Reading;
  image?: ImageAsset;
}

export type Evidence =
  | (EvidenceBase & { status: 'record' })
  | (EvidenceBase & {
      status: 'disputed';
      /** One line each for the two sides. */
      dispute: { claim: string; challenge: string };
    })
  | (EvidenceBase & {
      status: 'legend';
      /** Where the legend came from, e.g. "Arthur Conan Doyle's 1884 short story". */
      origin: string;
    });

// ---------- Story ----------

/**
 * The case's first screen: the hook. Its lines appear one at a time over the case's picture, then the dateline, then
 * the screen dissolves into chapter 1.
 */
export interface CaseHook {
  /** The hook lines, one at a time, e.g. "The ship was sound." */
  lines: string[];
  /** The dateline after the last line, e.g. "December 1872. The Atlantic." */
  dateline: string;
  /** The picture behind the hook. Optional: without it, the first chapter's picture. */
  image?: ImageAsset;
}

/** A chapter's picture changing as the reader reaches one of its steps. */
export interface StoryImageChange {
  /** The step (a body paragraph, from 0) from which this picture shows. */
  fromStep: number;
  image: ImageAsset;
  /** Shown darker than the chapter's own grade, for a closing line. */
  darker?: boolean;
}

export interface StorySection {
  id: string;
  /** Small label above the heading, e.g. "New York · 7 November 1872". */
  kicker?: string;
  heading: string;
  /** Paragraphs. May contain {{ref:<id>|<label>}} markup. */
  body: string[];
  /** Optional closing line that pulls the reader into the next section. */
  hook?: string;
  /** The chapter's image, shown full screen behind the text, with its credit. */
  image?: ImageAsset;
  /** Later pictures of the chapter, in order: each takes over from its step. Optional. */
  laterImages?: StoryImageChange[];
  /**
   * The people this chapter calls by name, in order. They appear one by one just before the first beat that
   * names the first of them, and go out one by one at the chapter's hook.
   */
  rollCall?: RollCallEntry[];
  /** The heading of the slip the roll call is written on, e.g. "Crew list · Mary Celeste · Nov. 1872". */
  rollCallTitle?: string;
  /**
   * The weighted words of the chapter: phrases the pen writes after a breath, a touch slower and slightly brighter
   * (no line under them). Each must appear word for word in the chapter's text (a body
   * paragraph or the hook, with {{ref:…}} markup read as its label), e.g. "two-year-old daughter".
   */
  emphasis?: string[];
  /**
   * A recording of the chapter read aloud. With "Play the story" it plays as the page is written, and the story waits
   * for it; with "Read at my pace" it plays when the reader presses "Listen". Optional: the story works without it.
   */
  narration?: Narration;
  /**
   * Where the eye may open on this chapter's image (dread pass, 4): dark areas that hold no text, each as a share of
   * the image in percent (left, top, width, height). Optional: without them, the eye never opens on this image.
   */
  eyeZones?: EyeZone[];
  /**
   * Once per visit, a faint human-shaped shadow drifts across this chapter's image while its page is written (dread
   * pass, 6): which silhouette, which way, and how long after the page starts. Optional.
   */
  apparition?: Apparition;
}

/** The silhouettes an apparition can be: soft, blurred, with no face or features. */
export const APPARITION_SILHOUETTES = ['figure'] as const;

export interface Apparition {
  silhouette: (typeof APPARITION_SILHOUETTES)[number];
  /** The way it drifts across the image. */
  direction: 'left-to-right' | 'right-to-left';
  /** Seconds after the page starts being written. */
  delay: number;
}

/** A safe place for the eye on an image, in percent of the image: left, top, width, height. */
export interface EyeZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A recording of a passage read aloud, with its credit (who reads it, and where the recording comes from). */
export interface Narration {
  src: string;
  credit: string;
}

export interface RollCallEntry {
  /** e.g. "Benjamin Briggs". */
  name: string;
  /** e.g. "captain". */
  role: string;
}

// ---------- Voyage chart ----------

/**
 * What a point on the chart is, which sets its colour and its line in the chart's key: where she set out (dark ink), the
 * last written position (amber), where she was found (red), the port she was taken to (dark green), and a destination
 * never reached (a dashed circle).
 */
export type VoyagePointKind = 'start' | 'last-written' | 'found' | 'taken-to' | 'never-reached' | 'killed' | 'trace';

export interface VoyagePoint {
  id: string;
  /** Shown on the expanded chart, e.g. "Found adrift". */
  label: string;
  /** A second, smaller line under the label, e.g. a name and a date. Optional. */
  note?: string;
  /** Degrees, north positive. */
  lat: number;
  /** Degrees, east positive. */
  lon: number;
  /** The id of the story chapter in which the point appears on the chart. */
  chapter: string;
  kind: VoyagePointKind;
  /** A destination never reached: drawn faint and dotted, with no route to it. */
  unreached?: boolean;
}

/** A part of the world, in degrees (east and north positive). */
export interface ChartArea {
  west: number;
  east: number;
  south: number;
  north: number;
}

/**
 * A small box on the chart that magnifies a crowded area (for the Mary Celeste, the Azores), with its own labels.
 * The area is in degrees; the box sits where `at` says, as fractions of the chart's width and height (its centre).
 */
export interface VoyageInset {
  area: ChartArea;
  at: { x: number; y: number };
  /** The box's width as a fraction of the chart's width. Default 0.32. */
  width?: number;
}

/** The route drawn on the story's chart: through the reached points, in order. */
export interface Voyage {
  points: VoyagePoint[];
  /** The part of the world the chart shows. Default: the North Atlantic. */
  view?: ChartArea;
  /** A magnified box for a crowded area. Optional. */
  inset?: VoyageInset;
  /** Where the compass rose sits, as fractions of the chart's width and height (its centre). Default bottom right. */
  compass?: { x: number; y: number };
  /**
   * What the chart is drawn as: an old sea chart, its coasts and the route between the points (the default), or an
   * old street map of `streets`, its points marked one by one as the story reaches them, with no route between them.
   */
  style?: 'sea' | 'streets';
  /** The streets of a street map, in degrees. */
  streets?: MapStreet[];
  /** The chart's name, for its button and screen readers. Default "Chart of the voyage". */
  title?: string;
}

/** One street of an old street map. */
export interface MapStreet {
  /** Written along the street on the larger view. Optional: a street with a marked point is named by the point. */
  name?: string;
  /** The street's line, as [lat, lon] pairs (north and east positive), at least two. */
  path: [number, number][];
  /** A main road, drawn wider. */
  main?: boolean;
}

/** The closing modal at the end of the story: a line in bold, a few plain lines, and the way into the case files. */
export interface Fork {
  /** The bold line, e.g. "The story ends here. The case doesn't." */
  prompt: string;
  /** The lines under it, one paragraph each. */
  body?: string[];
  /** The button into the case files, e.g. "Open the case files". */
  investigateLabel: string;
  /** An optional second way out (a short close with where historians stand). The closing modal has none. */
  leaveLabel?: string;
}

// ---------- Legends ----------

/** A full retelling that the case separates from the historical record. */
export interface CaseLegend {
  /** Starts with "l-". Stable, so a link (?legend=<id>) can open at it. */
  id: string;
  title: string;
  /** The italic source line, beginning "As told in …". */
  asToldIn: string;
  /** The legend, one paragraph per item. */
  body: NonEmptyArray<string>;
  /** The historical correction, shown separately at the end. */
  record: string;
  /** Sources that establish the origin or correct the retelling. */
  sources: NonEmptyArray<string>;
}

// ---------- Theme ----------

export interface CaseTheme {
  /** Matches [data-case-theme="<id>"] in the case's theme.css, where colours and textures live. */
  id: string;
  /** Looping ambience, e.g. creaking hull. */
  ambientAudio?: string;
  /** Named sound effects for this case. */
  sounds?: Partial<Record<'stamp' | 'open' | 'pin' | 'portal' | 'close', string>>;
  /**
   * The case's generated ambience (src/lib/sound/ambience.ts): which layers play under the story and at the desk.
   * Optional: without it, the case is silent but for its effects.
   */
  ambience?: CaseAmbience;
  /**
   * The case's materials (dread pass, 1): the textures its desk is made of. Optional: without them, the plain felt.
   * The Mary Celeste brings salt and sailcloth; a later case its own (soot, fog, gaslight).
   */
  materials?: CaseMaterials;
}

/** The board's material: worn sailcloth. A later case adds its own (and its CSS in effects.css). */
export const BOARD_MATERIALS = ['sailcloth'] as const;
/** The stains on the case's paper and cloth. */
export const STAIN_MATERIALS = ['salt'] as const;

export interface CaseMaterials {
  board?: (typeof BOARD_MATERIALS)[number];
  stains?: (typeof STAIN_MATERIALS)[number];
}

/** One music track: where it streams from, its title, and its credit (the artist and the source). */
export interface Track {
  src: string;
  title: string;
  /** The full credit, as /credits lists it. */
  credit: string;
  /** Just the artist's name, for the music button's tooltip (parsed from the credit by `music:import`). */
  artist?: string;
}

/** One layer of generated ambience. More can be added for later cases (rain, fog, distant carriages). */
export type AmbienceLayer = 'sea' | 'wind' | 'timber' | 'room-tone' | 'lamp-hum' | 'distant-sea';

export interface CaseAmbience {
  /** Under the legend intro and the story, e.g. sea, wind and timber. */
  story: AmbienceLayer[];
  /** At the investigation desk, quieter, e.g. a room tone, a lamp's hum and the sea far away. */
  desk: AmbienceLayer[];
  /** One-off sounds of the story: each plays once, the first time its chapter enters, e.g. a ship's bell. */
  cues?: AmbienceCue[];
}

export interface AmbienceCue {
  /** The id of a story chapter. */
  chapter: string;
  sound: 'ships-bell';
}

// ---------- Case ----------

export interface Case {
  id: string;
  title: string;
  year: number;
  /** Last year of the case when it spans more than one, e.g. 1873 for "1872 – 1873". Never before `year`. */
  yearEnd?: number;
  /** True for a case with no accepted answer. Shows the UNSOLVED stamp. */
  unsolved?: boolean;
  /** The case's file number, stamped on its cards (the play modal, the closing modal, the desk's guide), e.g. "CASE No. 1872-MC". */
  caseNumber: string;
  /** One line for the home page. */
  teaser: string;
  /**
   * The first sentence of the desk's guide: what happened, in this case's own words, e.g. "In 1872 the Mary Celeste
   * was found adrift with no one aboard." Without it the guide starts with its generic lines.
   */
  deskGuideIntro?: string;
  hook: CaseHook;
  story: StorySection[];
  /** The question the story ends on. Optional: a story may end on its last chapter and the closing modal. */
  centralQuestion?: string;
  /**
   * The weighted parts of the central question: phrases that arrive like weighted words as the question builds.
   * Each must appear word for word in `centralQuestion`, e.g. "his two-year-old daughter".
   */
  centralQuestionEmphasis?: string[];
  /**
   * The lines the central question is shown in, one per step. Joined with single spaces they must give
   * `centralQuestion` exactly. Without them it is split at its commas and before "and".
   */
  centralQuestionLines?: string[];
  /** A recording of the central question read aloud (as `StorySection.narration`). Optional. */
  centralQuestionNarration?: Narration;
  fork: Fork;
  theories: Theory[];
  evidence: Evidence[];
  /** Full retellings kept apart from the evidence files. Omit when this case has none. */
  legends?: CaseLegend[];
  sources: Source[];
  references: Reference[];
  /** Shown to readers who stop at the fork, and in the case report. */
  historiansSummary: string[];
  /** Files the user must open before "Close the case" unlocks. */
  closeThreshold: number;
  /** The voyage, drawn on a small chart that follows the story. */
  voyage?: Voyage;
  theme: CaseTheme;
}

// ---------- Registry ----------

interface RegistryBase {
  id: string;
  title: string;
  year: number;
  teaser: string;
}

export type RegistryEntry =
  | (RegistryBase & { sealed: true })
  | (RegistryBase & { sealed: false; data: Case });

// ---------- Investigation ----------

/** Pin value: a theory id, or "none" when the user says it points to no theory. */
export type PinTarget = string | 'none';

export interface InvestigationState {
  /** Evidence ids the user has opened, in order. */
  opened: string[];
  /** Evidence id → the theory the user chose. */
  pins: Record<string, PinTarget>;
  /** Chosen theory id once the case is closed. */
  verdict: string | null;
}

export type InvestigationAction =
  | { type: 'OPEN_EVIDENCE'; evidenceId: string }
  | { type: 'PIN_EVIDENCE'; evidenceId: string; target: PinTarget }
  | { type: 'CLOSE_CASE'; theoryId: string }
  | { type: 'REOPEN_CASE' };