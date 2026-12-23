import { test } from 'node:test';
import assert from 'node:assert/strict';
import { questions, preview, levels } from '../src/features/onboarding/adaptiveInterview.ts';

test('catalog adapts to trade and accepts unknown trades', () => {
  const skills = oficio => questions({ oficio }).find(q => q.id === 'habilidades').options;
  assert.ok(skills('Albañilería').includes('Mampostería'));
  assert.ok(skills('electricidad').includes('Cableado'));
  assert.deepEqual(skills('Carpintería'), []);
});
test('one level question per distinct selected skill', () => {
  const qs = questions({ habilidades: ['Revoque', 'Revoque', 'Mampostería'] }).filter(q => q.id.startsWith('nivel:'));
  assert.deepEqual(qs.map(q => q.id), ['nivel:Revoque', 'nivel:Mampostería']);
  assert.deepEqual(qs[0].options, levels);
});
test('empty or skipped answers do not invent experience', () => {
  assert.equal(preview({}).description, '');
  assert.equal(preview({ oficio: ' ', habilidades: [' '] }).description, '');
});
test('availability is not evidence and removed skills stay absent', () => {
  const p = preview({ habilidades: ['Revoque'], niveles: { Revoque: 'autónomo', Cableado: 'enseña' }, referencias: 'Sí', fotos: 'Sí' });
  assert.equal(p.description, 'Habilidades: Revoque (autónomo)');
  assert.equal(p.source, 'autodeclarado');
  assert.deepEqual(p.verifiedEvidence, []);
});
