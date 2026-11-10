import test from 'node:test';
import assert from 'node:assert/strict';
import { projectSchema, projectData, projectView } from './projects.js';
const input = {name:'Obra',client:'Cliente',phone:'11999999999',material:0,labor:0,installments:1,paymentMethod:'Pix',commission:'captada'};
const photo = 'data:image/jpeg;base64,/9j/2Q==';
test('fotos s?o validadas, persistidas e devolvidas com a obra', () => {
 const parsed = projectSchema.parse({...input,photos:[photo]});
 const data = projectData(parsed);
 assert.deepEqual(data.fotos,[photo]);
 assert.deepEqual(projectView({...data,id:'obra',updatedDate:new Date()}).photos,[photo]);
 assert.equal(projectSchema.safeParse({...input,photos:Array(6).fill(photo)}).success,false);
 for (const invalid of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://example.com/photo.jpg', 'data:image/jpeg;base64,YWJj', photo+'!']) {
  assert.equal(projectSchema.safeParse({...input,photos:[invalid]}).success,false);
 }
 assert.equal(projectSchema.safeParse({...input,photos:['data:image/jpeg;base64,'+'A'.repeat(1_400_000)]}).success,false);
});
test('atualiza??es antigas sem fotos preservam o campo existente', () => {
 assert.equal(Object.hasOwn(projectData(projectSchema.parse(input)), 'fotos'),false);
 assert.deepEqual(projectData(projectSchema.parse({...input,photos:[]})).fotos,[]);
});
