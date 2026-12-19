export interface AttractionItem {
  name: string;
  imageUrl?: string;
  mapsUrl?: string;
}

export const defaultPainanAttractions: AttractionItem[] = [
  { name: 'Pantai Carocok' },
  { name: 'Bukik Langkisau' },
  { name: 'Pulau Cingkuak' },
  { name: 'Kawasan Mandeh' },
  { name: 'Air Terjun Bayang Sani' },
  { name: 'Jembatan Akar' },
];

export function attractionsKey(location: string) {
  return location === 'padang' ? 'tourist_attractions_padang_json' : 'tourist_attractions_json';
}

export function isValidHttpUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseAttractions(
  value: unknown,
  fallback: AttractionItem[] = []
): AttractionItem[] {
  if (typeof value !== 'string') return fallback;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return fallback;
    const result: AttractionItem[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && item.trim()) {
        result.push({ name: item.trim() });
      } else if (item && typeof item === 'object' && !Array.isArray(item)) {
        const rec = item as Record<string, unknown>;
        const name = typeof rec.name === 'string' ? rec.name.trim() : '';
        if (!name) continue;
        const imageUrl = typeof rec.imageUrl === 'string' ? rec.imageUrl.trim() : '';
        const mapsUrl = typeof rec.mapsUrl === 'string' ? rec.mapsUrl.trim() : '';
        result.push({
          name,
          ...(imageUrl ? { imageUrl } : {}),
          ...(mapsUrl ? { mapsUrl } : {}),
        });
      }
    }
    return result;
  } catch {
    return fallback;
  }
}
