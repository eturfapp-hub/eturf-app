// Review photos are uploaded as multipart parts. The server compares each file's real bytes with the type the app
// claims, so the claimed type has to be right: PNG must not be sent as JPEG, HEIC must stay HEIC.
import test from 'node:test';
import assert from 'node:assert/strict';
import { photoMimeType, photoPart } from '../src/utils/photoUpload.ts';

test('the picker\'s own type wins when it is an allowed image type', () => {
  assert.equal(photoMimeType({ uri: 'file:///a/b.jpg', mimeType: 'image/png' }), 'image/png');
  assert.equal(photoMimeType({ uri: 'file:///a/b', mimeType: 'IMAGE/HEIC' }), 'image/heic');
});

test('without a usable type it comes from the file extension, ignoring a query string', () => {
  assert.equal(photoMimeType({ uri: 'file:///a/shot.PNG' }), 'image/png');
  assert.equal(photoMimeType({ uri: 'file:///a/shot.webp?x=1.jpg' }), 'image/webp');
  assert.equal(photoMimeType({ uri: 'file:///a/IMG_1.heic', mimeType: null }), 'image/heic');
  assert.equal(photoMimeType({ uri: 'file:///a/IMG_1.jpeg', mimeType: 'application/octet-stream' }), 'image/jpeg');
});

test('an unknown type or extension falls back to JPEG (what the picker produces when it recompresses)', () => {
  assert.equal(photoMimeType({ uri: 'content://media/42' }), 'image/jpeg');
  assert.equal(photoMimeType({ uri: 'file:///a/b.gif', mimeType: 'image/gif' }), 'image/jpeg');
});

test('the part gets a name whose extension matches its type', () => {
  assert.deepEqual(photoPart({ uri: 'file:///x/p.png', mimeType: 'image/png' }, 2, 'review'), { uri: 'file:///x/p.png', name: 'review2.png', type: 'image/png' });
  assert.deepEqual(photoPart({ uri: 'content://media/9' }, 0), { uri: 'content://media/9', name: 'photo0.jpg', type: 'image/jpeg' });
});
