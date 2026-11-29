// src/lib/__tests__/validate-case.property.test.ts
import { describe, test } from 'vitest';
import * as fc from 'fast-check';
import { validateCase } from '@/lib/validate-case';
import type {
  Case,
  Theory,
  Evidence,
  Source,
  StorySection,
  CaseHook,
  CaseTheme,
  SourceKind,
} from '@/types/case';

// ===== Custom Arbitraries =====

/**
 * Generate a non-empty string (avoid pure whitespace)
 */
function nonEmptyString(): fc.Arbitrary<string> {
  return fc
    .string({ minLength: 1 })
    .filter(s => s.trim().length > 0 && !/[{}]/.test(s));
}

/**
 * Generate a positive integer (year >= 1)
 */
function positiveInteger(): fc.Arbitrary<number> {
  return fc.integer({ min: 1, max: 2100 });
}

/**
 * Generate a valid source kind
 */
function sourceKindArbitrary(): fc.Arbitrary<SourceKind> {
  return fc.oneof(
    fc.constant('testimony'),
    fc.constant('official'),
    fc.constant('secondary'),
    fc.constant('fiction')
  );
}

/**
 * Generate a valid Source with at least url or citation
 * Each source gets a unique ID
 */
function sourceArbitrary(index: number = 0): fc.Arbitrary<Source> {
  return fc.tuple(
    nonEmptyString(),
    nonEmptyString(),
    sourceKindArbitrary(),
    fc.option(nonEmptyString(), { freq: 2, nil: undefined }),
    fc.option(positiveInteger(), { freq: 1, nil: undefined }),
    fc.boolean()
  ).map(([id, title, kind, author, year, hasUrl]) => {
    const base: Record<string, unknown> = { id: `source-${index}-${id}`, title, kind, author, year };
    
    if (hasUrl) {
      base.url = 'https://example.com/' + id;
      if (fc.sample(fc.boolean(), 1)[0]) {
        base.citation = 'A citation';
      }
    } else {
      base.citation = 'A citation';
    }
    
    return base as unknown as Source;
  });
}

/**
 * Generate a valid Theory
 * Each theory gets a unique ID
 */
function theoryArbitrary(index: number = 0): fc.Arbitrary<Theory> {
  return fc.tuple(
    nonEmptyString(),
    nonEmptyString(),
    nonEmptyString(),
    fc.oneof(
      fc.constant('leading'),
      fc.constant('considered'),
      fc.constant('rejected')
    ),
    nonEmptyString()
  ).map(([id, title, claim, standing, standingReason]) => ({
    id: `theory-${index}-${id}`,
    title,
    claim,
    standing: standing as 'leading' | 'considered' | 'rejected',
    standingReason
  }));
}

/**
 * Generate a valid Evidence item
 * Each evidence gets a unique ID
 */
function evidenceArbitrary(
  availableSourceIds: string[],
  availableTheoryIds: string[],
  index: number = 0
): fc.Arbitrary<Evidence> {
  return fc
    .tuple(
      nonEmptyString(),
      nonEmptyString(),
      fc.array(nonEmptyString(), { minLength: 1 }),
      fc.subarray(availableSourceIds, { minLength: 1 }),
      fc.subarray(availableTheoryIds),
      fc.subarray(availableTheoryIds),
      nonEmptyString(),
      fc.oneof(
        fc.constant('record'),
        fc.constant('disputed'),
        fc.constant('legend')
      )
    )
    .map(
      ([id, title, detail, sources, supports, weakens, note, status]) => {
        const baseEvidence: Record<string, unknown> = {
          id: `evidence-${index}-${id}`,
          title,
          detail,
          sources: sources.length > 0 ? sources : [availableSourceIds[0]],
          reading: {
            supports,
            weakens,
            note
          }
        };

        if (status === 'disputed') {
          baseEvidence.status = 'disputed';
          baseEvidence.dispute = {
            claim: 'A claim',
            challenge: 'A challenge'
          };
        } else if (status === 'legend') {
          baseEvidence.status = 'legend';
          baseEvidence.origin = 'A legend origin';
        } else {
          baseEvidence.status = 'record';
        }

        return baseEvidence as unknown as Evidence;
      }
    );
}

/**
 * Generate a valid StorySection
 * Each section gets a unique ID
 */
function storySectionArbitrary(index: number = 0): fc.Arbitrary<StorySection> {
  return fc.tuple(
    nonEmptyString(),
    fc.option(nonEmptyString(), { freq: 1, nil: undefined }),
    nonEmptyString(),
    fc.array(nonEmptyString(), { minLength: 1 }),
    fc.option(nonEmptyString(), { freq: 1, nil: undefined })
  ).map(([id, kicker, heading, body, hook]) => ({
    id: `section-${index}-${id}`,
    kicker,
    heading,
    body,
    hook
  }));
}

/**
 * Generate a valid CaseHook
 */
function legendIntroArbitrary(): fc.Arbitrary<CaseHook> {
  return fc.tuple(
    fc.array(nonEmptyString(), { minLength: 1 }),
    nonEmptyString()
  ).map(([lines, dateline]) => ({
    lines,
    dateline
  }));
}

/**
 * Generate a valid CaseTheme
 */
function caseThemeArbitrary(): fc.Arbitrary<CaseTheme> {
  return nonEmptyString().map(id => ({
    id
  }));
}

/**
 * Generate a completely valid Case with no violations
 */
function validCaseArbitrary(): fc.Arbitrary<Case> {
  return fc
    .tuple(
      nonEmptyString(),
      nonEmptyString(),
      positiveInteger(),
      nonEmptyString(),
      nonEmptyString(),
      // Ids are unique within each list, so a valid case can never contain a duplicate by chance
      // (failing seed -1131047925 gave two theories the id "theory-97-apply").
      fc.uniqueArray(
        fc.integer({ min: 0, max: 100 }).chain(i => theoryArbitrary(i)),
        { selector: theory => theory.id, minLength: 1, maxLength: 10 }
      ),
      fc.uniqueArray(
        fc.integer({ min: 0, max: 100 }).chain(i => sourceArbitrary(i)),
        { selector: source => source.id, minLength: 1, maxLength: 10 }
      ),
      fc.uniqueArray(
        fc.integer({ min: 0, max: 100 }).chain(i => storySectionArbitrary(i)),
        { selector: section => section.id, minLength: 1, maxLength: 10 }
      ),
      legendIntroArbitrary(),
      caseThemeArbitrary()
    )
    .chain(
      ([
        id,
        title,
        year,
        teaser,
        centralQuestion,
        theories,
        sources,
        story,
        legendIntro,
        theme
      ]) => {
        const sourceIds = sources.map(s => s.id);
        const theoryIds = theories.map(t => t.id);

        return fc
          .tuple(
            fc.uniqueArray(
              fc.integer({ min: 0, max: 100 }).chain(i => evidenceArbitrary(sourceIds, theoryIds, i)),
              { selector: evidence => evidence.id, minLength: 1, maxLength: 10 }
            ),
            fc.array(nonEmptyString(), { minLength: 1, maxLength: 10 })
          )
          .map(([evidence, historiansSummary]) => {
            const validCloseThreshold = fc.sample(
              fc.integer({ min: 0, max: evidence.length }),
              1
            )[0];

            return {
              id: 'case-' + id,
              title,
              year,
              caseNumber: 'CASE No. 0000-XX',
              teaser,
              centralQuestion,
              theories,
              evidence,
              sources,
              story,
              hook: legendIntro,
              theme,
              references: [],
              historiansSummary,
              closeThreshold: validCloseThreshold,
              fork: {
                prompt: 'Continue investigating?',
                investigateLabel: 'Investigate',
                leaveLabel: 'Leave'
              }
            } as Case;
          });
      }
    );
}

// ===== Tests =====

describe('validateCase - Property Tests', () => {
  test('Property 8: Validator Accepts Valid Cases', () => {
    // Feature: histor-data-foundation, Property 8: Validator Accepts Valid Cases
    fc.assert(
      fc.property(validCaseArbitrary(), (validCase) => {
        const errors = validateCase(validCase);
        return errors.length === 0;
      }),
      { numRuns: 100 }
    );
  });

  test('Property 9: Validator Detects Duplicate Theory IDs', () => {
    // Feature: histor-data-foundation, Property 9: Validator Detects Duplicate Theory IDs
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have at least 1 theory
          if (validCase.theories.length < 1) {
            return true;
          }
          
          // Create case with duplicate theory ID
          const duplicateId = validCase.theories[0].id;
          const duplicateTheory = {
            ...validCase.theories[validCase.theories.length - 1],
            id: duplicateId
          };
          
          const caseWithDuplicate = {
            ...validCase,
            theories: [...validCase.theories, duplicateTheory]
          };
          
          const errors = validateCase(caseWithDuplicate);
          return errors.some(
            (err) =>
              err.includes('theories') && err.includes('duplicate ID')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 10: Validator Detects Duplicate Evidence IDs', () => {
    // Feature: histor-data-foundation, Property 10: Validator Detects Duplicate Evidence IDs
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have at least 1 evidence item
          if (validCase.evidence.length < 1) {
            return true;
          }
          
          // Create case with duplicate evidence ID
          const duplicateId = validCase.evidence[0].id;
          const duplicateEvidence = {
            ...validCase.evidence[validCase.evidence.length - 1],
            id: duplicateId
          };
          
          const caseWithDuplicate = {
            ...validCase,
            evidence: [...validCase.evidence, duplicateEvidence]
          };
          
          const errors = validateCase(caseWithDuplicate);
          return errors.some(
            (err) =>
              err.includes('evidence') && err.includes('duplicate ID')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 11: Validator Detects Duplicate Source IDs', () => {
    // Feature: histor-data-foundation, Property 11: Validator Detects Duplicate Source IDs
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have at least 1 source
          if (validCase.sources.length < 1) {
            return true;
          }
          
          // Create case with duplicate source ID
          const duplicateId = validCase.sources[0].id;
          const duplicateSource = {
            ...validCase.sources[validCase.sources.length - 1],
            id: duplicateId
          };
          
          const caseWithDuplicate = {
            ...validCase,
            sources: [...validCase.sources, duplicateSource]
          };
          
          const errors = validateCase(caseWithDuplicate);
          return errors.some(
            (err) =>
              err.includes('sources') && err.includes('duplicate ID')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 12: Validator Detects Duplicate Reference IDs', () => {
    // Feature: histor-data-foundation, Property 12: Validator Detects Duplicate Reference IDs
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Start with at least 2 references for testing
          const references = [
            {
              id: 'ref-1',
              kind: 'person' as const,
              label: 'Test Person',
              profile: ['Profile']
            },
            {
              id: 'ref-2',
              kind: 'place' as const,
              label: 'Test Place',
              profile: ['Profile']
            }
          ];
          
          // Create case with duplicate reference ID
          const duplicateId = references[0].id;
          const duplicateReference = {
            ...references[1],
            id: duplicateId
          };
          
          const caseWithDuplicate = {
            ...validCase,
            references: [...references, duplicateReference]
          };
          
          const errors = validateCase(caseWithDuplicate);
          return errors.some(
            (err) =>
              err.includes('references') && err.includes('duplicate ID')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 13: Validator Detects Invalid Source References in Evidence', () => {
    // Feature: histor-data-foundation, Property 13: Validator Detects Invalid Source References in Evidence
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have evidence
          if (validCase.evidence.length < 1) {
            return true;
          }

          // Create a case where evidence references a non-existent source
          const invalidCase = {
            ...validCase,
            evidence: [
              {
                ...validCase.evidence[0],
                sources: ['non-existent-source-12345'] as [string]
              },
              ...validCase.evidence.slice(1)
            ]
          } as Case;

          const errors = validateCase(invalidCase);
          return errors.some(
            (err) =>
              err.includes('evidence') &&
              err.includes('sources') &&
              err.includes('non-existent-source-12345')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 14: Validator Detects Invalid Theory References in Evidence Reading', () => {
    // Feature: histor-data-foundation, Property 14: Validator Detects Invalid Theory References in Evidence Reading
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have evidence
          if (validCase.evidence.length < 1) {
            return true;
          }

          // Create a case where evidence reading weakens a non-existent theory
          const invalidCase = {
            ...validCase,
            evidence: [
              {
                ...validCase.evidence[0],
                reading: {
                  ...validCase.evidence[0].reading,
                  weakens: ['non-existent-theory-xyz']
                }
              },
              ...validCase.evidence.slice(1)
            ]
          } as Case;

          const errors = validateCase(invalidCase);
          return errors.some(
            (err) =>
              err.includes('evidence') &&
              err.includes('reading.weakens') &&
              err.includes('non-existent-theory-xyz')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 15: Validator Detects Invalid Reference IDs in Story Markup', () => {
    // Feature: histor-data-foundation, Property 15: Validator Detects Invalid Reference IDs in Story Markup
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have story
          if (validCase.story.length < 1) {
            return true;
          }

          // Create a case where story markup references a non-existent reference
          const invalidCase = {
            ...validCase,
            story: [
              {
                ...validCase.story[0],
                body: [
                  ...validCase.story[0].body.slice(0, -1),
                  (validCase.story[0].body[validCase.story[0].body.length - 1] || '') +
                    ' {{ref:non-existent-ref-abc|Invalid Reference}}'
                ]
              },
              ...validCase.story.slice(1)
            ]
          } as Case;

          const errors = validateCase(invalidCase);
          return errors.some(
            (err) =>
              err.includes('story') &&
              err.includes('references') &&
              err.includes('non-existent-ref-abc')
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 18: Source Has URL or Citation', () => {
    // Feature: histor-data-foundation, Property 18: Source Has URL or Citation
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have sources
          if (validCase.sources.length < 1) {
            return true;
          }

          // Create a source with neither url nor citation
          const invalidSource: Record<string, unknown> = {
            id: 'invalid-source-xyz',
            title: 'Invalid Source',
            kind: 'testimony'
            // Both url and citation are missing
          };

          const invalidCase = {
            ...validCase,
            sources: [...validCase.sources, invalidSource]
          } as Case;

          const errors = validateCase(invalidCase);
          return (
            errors.length > 0 &&
            errors.some(
              (err) =>
                err.includes('sources') &&
                (err.includes('url') || err.includes('citation'))
            )
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 19: Validator Detects Empty Evidence Sources', () => {
    // Feature: histor-data-foundation, Property 19: Validator Detects Empty Evidence Sources
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Only test if we have evidence
          if (validCase.evidence.length < 1) {
            return true;
          }

          // Create evidence with empty sources array (violates NonEmptyArray)
          const invalidCase = {
            ...validCase,
            evidence: [
              {
                ...validCase.evidence[0],
                sources: [] as unknown as [string]
              },
              ...validCase.evidence.slice(1)
            ]
          } as Case;

          const errors = validateCase(invalidCase);
          return (
            errors.length > 0 &&
            errors.some(
              (err) =>
                err.includes('evidence') &&
                err.includes('sources') &&
                (err.includes('empty') || err.includes('not be empty'))
            )
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 25: Validator Detects Empty Legend Origin', () => {
    // Feature: histor-data-foundation, Property 25: Validator Detects Empty Legend Origin
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        (validCase) => {
          // Create evidence with legend status but empty origin
          const invalidEvidence: Evidence = {
            id: 'evidence-legend-invalid',
            title: 'Invalid Legend',
            detail: ['Some detail'],
            sources: [validCase.sources[0].id] as [string],
            reading: { supports: [], weakens: [], note: 'A note' },
            status: 'legend',
            origin: '' // Empty origin violates requirement
          };

          const invalidCase = {
            ...validCase,
            evidence: [...validCase.evidence, invalidEvidence]
          } as Case;

          const errors = validateCase(invalidCase);
          return (
            errors.length > 0 &&
            errors.some(
              (err) =>
                err.includes('origin') &&
                (err.includes('empty') || err.includes('non-empty string'))
            )
          );
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property 26: Validator Detects Empty Disputed Evidence Fields', () => {
    // Feature: histor-data-foundation, Property 26: Validator Detects Empty Disputed Evidence Fields
    fc.assert(
      fc.property(
        validCaseArbitrary(),
        fc.oneof(
          fc.constant('claim'),
          fc.constant('challenge')
        ),
        (validCase, fieldToEmpty) => {
          // Create evidence with disputed status but empty claim or challenge
          const invalidEvidence: Evidence = {
            id: 'evidence-disputed-invalid',
            title: 'Invalid Disputed',
            detail: ['Some detail'],
            sources: [validCase.sources[0].id] as [string],
            reading: { supports: [], weakens: [], note: 'A note' },
            status: 'disputed',
            dispute: {
              claim: fieldToEmpty === 'claim' ? '' : 'A claim',
              challenge: fieldToEmpty === 'challenge' ? '' : 'A challenge'
            }
          };

          const invalidCase = {
            ...validCase,
            evidence: [...validCase.evidence, invalidEvidence]
          } as Case;

          const errors = validateCase(invalidCase);
          return (
            errors.length > 0 &&
            errors.some(
              (err) =>
                err.includes('dispute') &&
                err.includes(fieldToEmpty) &&
                (err.includes('empty') || err.includes('non-empty string'))
            )
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});
