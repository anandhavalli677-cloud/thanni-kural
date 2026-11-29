const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('ta') : null;

function normalizeName(name) {
  return name.normalize('NFKC').toLowerCase()
    .replace(/[\u200C\u200D]/gu, '')
    .replace(/[\p{P}\p{S}\s\u200B]+/gu, ' ')
    .trim();
}

function graphemes(value) {
  if (segmenter) return Array.from(segmenter.segment(value), ({ segment }) => segment);
  return value.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
}

function editDistance(input, candidate) {
  let previous = Array.from({ length: candidate.length + 1 }, (_, index) => index);
  for (const [index, character] of input.entries()) {
    const row = [index + 1];
    for (const [position, other] of candidate.entries()) {
      row.push(Math.min(
        previous[position + 1] + 1,
        row[position] + 1,
        previous[position] + Number(character !== other),
      ));
    }
    previous = row;
  }
  return previous[candidate.length];
}

export function matchStreets(transcript, streets) {
  const query = normalizeName(transcript);
  if (!query) return [];

  const names = streets.map((street) => ({
    street,
    variants: [street.name, ...(street.aliases ?? [])].map(normalizeName),
  }));
  const exact = names.filter(({ variants }) => variants.includes(query));
  if (exact.length) return exact.slice(0, 3).map(({ street }) => street);

  const input = graphemes(query);
  const length = input.filter((segment) => segment !== ' ').length;
  if (length < 5) return [];
  const maxEdits = length < 10 ? 1 : 2;

  const matches = [];
  for (const { street, variants } of names) {
    let distance = Infinity;
    for (const variant of variants) {
      const candidate = graphemes(variant);
      if (Math.abs(input.length - candidate.length) > maxEdits) continue;
      distance = Math.min(distance, editDistance(input, candidate));
    }
    if (distance <= maxEdits) matches.push({ street, distance });
  }

  return matches.sort((left, right) => left.distance - right.distance)
    .slice(0, 3).map(({ street }) => street);
}
