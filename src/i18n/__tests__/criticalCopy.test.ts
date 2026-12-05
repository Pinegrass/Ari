import ar from '../localized/ar.json';
import es from '../localized/es.json';
import fr from '../localized/fr.json';
import ptBR from '../localized/pt-BR.json';

const measurement = 'Optional action counts, notification opens and verified billing lifecycle events are stored for up to 90 days. No amounts, notes, merchants or recordings. Private mode stops device events, but account-level measurement continues until you turn this off here. Minimal consent state remains until then. Turning this off deletes your measurement data.';

it.each([
  'Tomo helps review recorded spending and budgets. AI suggestions can be wrong; check the details. It does not provide specific investment advice.',
  'Tomo helps you review recorded spending and budgets. AI suggestions can be wrong; check the details. Tomo does not provide specific investment advice.',
] as const)('Arabic disclaimer identifies artificial intelligence rather than an unrelated organization: %s', key => {
  expect(ar[key]).toContain('الذكاء الاصطناعي');
  expect(ar[key]).not.toContain('منظمة العفو الدولية');
});

it.each([
  ['ar', ar[measurement], 'حذف بيانات القياس'],
  ['pt-BR', ptBR[measurement], 'exclui seus dados de medição'],
  ['es', es[measurement], 'elimina tus datos de medición'],
  ['fr', fr[measurement], 'supprime vos données de mesure'],
])('%s measurement disclosure retains the delete-on-disable explanation', (_language, text, deletion) => {
  expect(text).toContain('90');
  expect(text).toContain(deletion);
});

it('keeps the Arabic reminder and private report label localized', () => {
  expect(ar['Tomo can show what changed and offer one optional next step.']).toBe('يمكن لتومو عرض ما تغير واقتراح خطوة تالية اختيارية واحدة.');
  expect(ar['Amounts hidden in Private Mode']).toBe('المبالغ مخفية في الوضع الخاص');
});
