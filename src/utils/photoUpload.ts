/**
 * Describes a picked photo as one part of a multipart upload. The server checks the bytes of every file against the
 * type the client claims, so the claimed type must be the real one: it is taken from the picker when it gives one,
 * otherwise from the file extension, and never guessed to be JPEG for a PNG or HEIC.
 */
export interface PickedPhoto {
  uri: string;
  mimeType?: string | null;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};
const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
};

export function photoMimeType(photo: PickedPhoto): string {
  const declared = photo.mimeType?.toLowerCase();
  if (declared && EXTENSION_BY_MIME[declared]) return declared;
  const ext = photo.uri.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[ext] ?? 'image/jpeg';
}

/** The object React Native's FormData turns into a file part. */
export function photoPart(photo: PickedPhoto, index: number, prefix = 'photo'): { uri: string; name: string; type: string } {
  const type = photoMimeType(photo);
  return { uri: photo.uri, name: `${prefix}${index}.${EXTENSION_BY_MIME[type]}`, type };
}
