import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl, collectReport, assertCurrentRevision, assertSafeProject, escapeHtml, compactEditorAttributes, matchesTemplate } from '../src/core.mjs';

test('URL fields reject executable schemes and preserve explicit placeholders', () => {
  for (const value of ['javascript:alert(1)','data:text/html,<script>1</script>','https://u:p@example.com','//example.com/track','https://exa mple.com']) assert.equal(isSafeUrl(value),false,value);
  for (const value of ['https://example.com?a=1&b=2','{{primary_cta_url}}','']) assert.equal(isSafeUrl(value),true,value);
  assert.equal(isSafeUrl('data:image/png;base64,YWJj',true),true);
  assert.equal(isSafeUrl('data:image/svg+xml,<svg onload=1>',true),false);
});
test('configuration report distinguishes placeholders, local images, CSS backgrounds and demo state', () => {
  const html='<style>@media(max-width:480px){p{color:red}}</style><p style="background:url(/assets/food.jpg)">Sample</p><a href="{{primary_cta_url}}">Go</a><img src="/assets/mark.png">';
  const report=collectReport(html,'sample',7,true);
  assert.deepEqual(report.unresolved,['{{primary_cta_url}}']);
  assert.equal(report.localImages.length,2);assert.equal(report.revision,7);assert.equal(report.actualInboxTested,false);assert.equal(report.hasMediaQueries,true);assert.equal(report.status,'draft_needs_configuration');
});
test('configured content is ready for platform tests only when demo flag is explicitly cleared', () => {
  const html='<img src="https://example.com/photo.jpg"><a href="https://example.com/go">Go</a>';
  assert.equal(collectReport(html,'a',1,true).status,'draft_needs_configuration');
  assert.equal(collectReport(html,'a',1,false).status,'ready_for_platform_test');
});
test('stale editing proposals cannot apply against a newer revision', () => {
  assert.doesNotThrow(()=>assertCurrentRevision(4,4));
  assert.throws(()=>assertCurrentRevision(3,4),/stale_revision/);
});
test('project import rejects component scripts, event attributes, unsafe tags and nested snapshot scripts', () => {
  const project={id:'one',templateId:'cl-01',data:{pages:[{component:{tagName:'div',components:[]}}]},snapshots:[],headComments:[]};
  assert.doesNotThrow(()=>assertSafeProject(project));
  for (const component of [{script:'alert(1)'},{tagName:'script'},{attributes:{onclick:'alert(1)'}},{attributes:{href:'javascript:alert(1)'}}]) {
    assert.throws(()=>assertSafeProject({...project,data:{pages:[{component}]}}));
  }
  assert.throws(()=>assertSafeProject({...project,snapshots:[{data:{script:'alert(1)'}}]}));
});
test('subject and preheader input is escaped rather than executed', () => {
  assert.equal(escapeHtml('<img onerror="alert(1)">&'), '&lt;img onerror=&quot;alert(1)&quot;&gt;&amp;');
});
test('export compaction preserves media selectors, fragment targets and conditional comments', () => {
  const input='<style>@media(max-width:480px){.c123{width:100%}#phone{display:block}}</style><!--[if mso]><table><![endif]--><div id="phone" class="c123 c999 mj-column-per-50" data-studio-section="true">Hi</div><a href="#target">Jump</a><p id="target">End</p><p id="unused">Text</p>';
  const result=compactEditorAttributes(input);
  assert.ok(result.includes('class="c123 mj-column-per-50"'));assert.ok(result.includes('id="phone"'));assert.ok(result.includes('id="target"'));assert.ok(result.includes('<!--[if mso]>'));
  assert.ok(!result.includes('id="unused"'));assert.ok(!result.includes('data-studio-section'));assert.ok(!result.includes('c999'));
});
test('Chinese and English intent queries find the same category without requiring internal labels',()=>{
  const welcome={purpose:'welcome',title:{en:'A beginning','zh-CN':'账户启用'},industry:{en:'Community'},layout:{en:'Letter'}};
  assert.equal(matchesTemplate(welcome,'新用户欢迎邮件'),true);assert.equal(matchesTemplate(welcome,'welcome email'),true);assert.equal(matchesTemplate(welcome,'anniversary'),false);
});
