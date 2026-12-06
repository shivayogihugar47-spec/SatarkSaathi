"use client";

import React from "react";

interface RedFlagQuote {
  quote_from_input: string;
  why_risky: string;
}

interface HighlightedTextProps {
  text: string;
  redFlags: RedFlagQuote[];
}

interface TextSegment {
  content: string;
  flag?: RedFlagQuote;
}

export function HighlightedText({ text, redFlags }: HighlightedTextProps) {
  if (!text) return null;

  const validFlags = redFlags.filter(
    (rf) => rf.quote_from_input && rf.quote_from_input.trim().length >= 3
  );

  if (validFlags.length === 0) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
        {text}
      </p>
    );
  }

  // Locate non-overlapping match ranges case-insensitively
  const lowerText = text.toLowerCase();
  const matches: Array<{ start: number; end: number; flag: RedFlagQuote }> = [];

  for (const flag of validFlags) {
    const needle = flag.quote_from_input.trim().toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const idx = lowerText.indexOf(needle, searchFrom);
      if (idx === -1) break;
      const end = idx + needle.length;
      const overlaps = matches.some(
        (m) => !(end <= m.start || idx >= m.end)
      );
      if (!overlaps) {
        matches.push({ start: idx, end, flag });
        break; // Highlight first non-overlapping match per red flag
      }
      searchFrom = idx + 1;
    }
  }

  matches.sort((a, b) => a.start - b.start);

  const segments: TextSegment[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start > cursor) {
      segments.push({ content: text.slice(cursor, m.start) });
    }
    segments.push({ content: text.slice(m.start, m.end), flag: m.flag });
    cursor = m.end;
  }
  if (cursor < text.length) {
    segments.push({ content: text.slice(cursor) });
  }

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
      {segments.map((seg, idx) =>
        seg.flag ? (
          <mark
            key={idx}
            title={seg.flag.why_risky}
            className="rounded bg-red-100 px-1 py-0.5 font-medium text-red-900 ring-1 ring-red-300/80"
          >
            {seg.content}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.content}</React.Fragment>
        )
      )}
    </p>
  );
}
