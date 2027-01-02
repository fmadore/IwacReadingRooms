import assert from 'node:assert/strict';
import test from 'node:test';
import { textePublic } from '../../asset/js/transcriptions.js';

const article = { id: '98', f: 'iwac-article-0000098' };
const valeur = { type: 'literal', is_public: true, '@value': 'Premier paragraphe.' };
const notice = { 'o:id': 98, 'o:is_public': true, 'dcterms:identifier': [{ '@value': article.f }], 'bibo:content': [valeur] };

test('only explicit public literals belonging to this clipping can be read', () => {
  for (const change of [{ 'o:id': 42 }, { 'o:is_public': false }, { 'dcterms:identifier': [] }, { 'bibo:content': undefined }]) {
    assert.equal(textePublic({ ...notice, ...change }, article), '');
  }
  const valeurs = [valeur, { ...valeur, is_public: false }, { ...valeur, is_public: undefined },
    { ...valeur, type: 'uri' }, { ...valeur, '@value': 'Suite.\nFin.' }];
  assert.equal(textePublic({ ...notice, 'bibo:content': valeurs }, article), 'Premier paragraphe.\n\nSuite.\nFin.');
});
