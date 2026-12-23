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

import { answerQuestion, normalizeAnswers, questionIndex } from '../src/features/onboarding/adaptiveInterview.ts';
test('custom skill text is bounded and normalized for stable draft question IDs', () => {
  const a = normalizeAnswers({ habilidades: [' Revoque ', 'Revoque', 'x'.repeat(121), ''] });
  assert.deepEqual(a.habilidades, ['Revoque']);
  assert.equal(questions(a)[2].id, 'nivel:Revoque');
  assert.equal(questionIndex(a, 'nivel:Revoque'), 2);
  assert.equal(questionIndex(a, 'nivel:missing'), 0);
});
test('changing trade removes stale trade-specific declarations', () => {
  const a = answerQuestion({ oficio: 'albañilería', habilidades: ['Revoque'], niveles: { Revoque: 'enseña' }, obras: ['Obra nueva'], herramientas: ['Nivel'] }, questions({})[0], 'electricidad');
  assert.deepEqual(a.habilidades, []);
  assert.deepEqual(a.niveles, {});
  assert.deepEqual(a.obras, []);
  assert.ok(!preview(a).description.includes('Revoque'));
});
test('individual levels can be skipped or edited and removed skills lose levels', () => {
  let a = normalizeAnswers({ oficio:'albañilería', habilidades:['Revoque','Nivel'] });
  const level = questions(a).find(q => q.id === 'nivel:Revoque');
  a = answerQuestion(a, level, 'autónomo');
  assert.equal(a.niveles.Revoque, 'autónomo');
  a = answerQuestion(a, level, '');
  assert.equal(a.niveles.Revoque, undefined);
  a = answerQuestion(a, level, 'enseña');
  a = answerQuestion(a, questions(a)[1], ['Nivel']);
  assert.equal(a.niveles.Revoque, undefined);
});
test('unknown prototype names and invalid stored data are not treated as catalog or evidence', () => {
  assert.deepEqual(questions({oficio:'constructor'})[1].options, []);
  assert.deepEqual(normalizeAnswers({ habilidades:[123,'Nivel'], niveles:{Nivel:'certificado'} }).niveles, {});
});
