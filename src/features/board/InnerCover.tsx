// src/features/board/InnerCover.tsx
// The sources' index card, at the foot of the reader's last page: the file's sources by title, linked where the
// source has an address.

import type { Source } from '@/types/case';

interface InnerCoverProps {
  sources: Source[];
  /** An invisible copy only measured for its height: no ids, so none repeats. */
  probe?: boolean;
}

export default function InnerCover({ sources, probe = false }: InnerCoverProps) {
  return (
    <div className="flex flex-col gap-6">
      {sources.length > 0 && (
        <section
          data-file="index-card"
          aria-labelledby={probe ? undefined : 'file-sources'}
          className="desk-index-card evidence-aged evidence-taped relative max-w-sm -rotate-1 rounded-[2px] px-4 pt-3 pb-4 text-ink shadow-[0_2px_6px] shadow-black/35"
        >
          <h3 id={probe ? undefined : 'file-sources'} className="font-voice text-[0.6875rem] tracking-[0.18em] text-rust uppercase">
            Sources
          </h3>
          <ul className="mt-2 flex flex-col gap-1.5 font-record text-[0.9375rem] leading-snug lg:text-[1.0625rem]">
            {sources.map(source => (
              <li key={source.id}>
                {source.url !== undefined && source.url.trim() !== '' ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-[0.12em] text-record underline decoration-record/45 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out hover:decoration-record focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                  >
                    {source.title}
                  </a>
                ) : (
                  <span>{source.title}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
