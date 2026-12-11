import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlanningDraft,restorePlanningDraft} from '../src/design-workflow.mjs';
const brief={brand:'Example Beauty',website:'https://example.com',purpose:'welcome',facts:'New customers. Introduce the starter set; no discount.',language:'zh-HK',action:'Explore the set'};
test('design brief survives JSON persistence without becoming an email or a model result',()=>{
 const saved=createPlanningDraft(brief,{id:'project-1',step:2,imageMode:'generate',styleNotes:'Use our original logo.',referenceId:'cl-27'});
 const restored=restorePlanningDraft(JSON.parse(JSON.stringify(saved)));
 assert.equal(restored.id,saved.id);assert.equal(restored.campaign.facts,brief.facts);assert.equal(restored.campaign.language,'zh-HK');
 assert.equal(restored.designBrief.imageMode,'generate');assert.equal(restored.designBrief.direction,'auto');assert.equal(restored.designBrief.step,2);
 assert.deepEqual(restored.data,{});assert.equal(restored.subject,'');assert.equal(restored.generation,undefined);assert.equal(restored.needsReview,true);
});
test('references do not become a fixed template binding and each project keeps its own facts and assets',()=>{
 const a=createPlanningDraft({...brief,logo:'https://example.com/logo.png'},{referenceId:'cl-27',direction:'product'});
 const b=createPlanningDraft({...brief,brand:'Another app',purpose:'notice',facts:'Maintenance notice.'});
 assert.equal(a.templateId,'__design_brief__');assert.equal(b.templateId,'__design_brief__');assert.notEqual(a.id,b.id);
 assert.equal(b.campaign.logo,'');assert.equal(b.designBrief.referenceId,'');assert.equal(b.campaign.facts,'Maintenance notice.');
});
test('planning imports reject executable assets, missing campaign facts and incompatible records',()=>{
 assert.throws(()=>createPlanningDraft({...brief,logo:'javascript:alert(1)'}));
 assert.throws(()=>createPlanningDraft({...brief,facts:''}));
 assert.throws(()=>restorePlanningDraft({id:'x',templateId:'cl-27',designBrief:{version:1},campaign:brief}));
 assert.throws(()=>restorePlanningDraft({id:'x',templateId:'__design_brief__',designBrief:{version:99},campaign:brief}));
});
