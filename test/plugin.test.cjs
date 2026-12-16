const fs = require('node:fs'), vm = require('node:vm'), test = require('node:test');
const assert = require('node:assert/strict');
const info = require('../plugin/info.json');
const js = fs.readFileSync(__dirname + '/../plugin/main.js','utf8');
const models = info.options.find(o=>o.identifier==='model').menuValues.map(m=>m.value);
function setup(options={}) {
  const c = {calls:[], frames:[], end:[], signal:{}};
  const defaults = Object.fromEntries(info.options.map(o=>[o.identifier,o.defaultValue||'']));
  c.env = {$http:{streamRequest:req=>c.calls.push(req)}, $option:{...defaults,apiKey:'test-only',...options}};
  vm.runInNewContext(js, c.env);
  c.query = {text:'Hello, $targetLang!',detectFrom:'en',detectTo:'zh-Hans',cancelSignal:c.signal,
    onStream:x=>c.frames.push(x.content.text),onCompletion:x=>c.end.push(x)};
  c.begin = ()=>{c.env.translate(c.query);return c.calls.at(-1)};
  return c;
}
const frame = (text, finish_reason=null) => 'data: '+JSON.stringify({choices:[{delta:{content:text},finish_reason}]})+'\r\n\r\n';
const ok = {response:{statusCode:200}};
test('preserves plugin ID, model IDs and secure API field',()=>{
  assert.equal(info.identifier,'local.translate.opencodemodels.go');
  assert.equal(info.options.find(o=>o.identifier==='apiKey').textConfig.type,'secure');
  assert.deepEqual(models,['claude-haiku-5-5','grok-4.7','gpt-6-luna','deepseek-v4.1-flash','gemini-4-argon','custom']);
  assert(!js.includes('$log')&&!js.includes('$file'));
});
test('24 combinations of model and mode, fresh sessions, no key in request body',()=>{
  const sessions = new Set(), rules = new Set();
  for(const model of models) for(const mode of ['quick','precise','technical','custom']) {
    const c=setup({model,mode,customPrompt:'From $sourceLang to $targetLang.',customModel:'opencode-go/example-model'});
    const req=c.begin(), body=req.body;
    assert.equal(req.url,'https://opencode.ai/inference/go/openai/v1/chat/completions');
    assert.equal(req.header.Authorization,'Bearer test-only');assert.equal(req.cancelSignal,c.signal);
    assert(req.header['User-Agent'].endsWith(info.version));assert(!JSON.stringify(body).includes('test-only'));
    sessions.add(req.header['x-opencode-session']);
    assert.equal(body.model,model==='custom'?'example-model':model);assert.equal(body.stream,true);
    assert.equal(body.messages[1].content,c.query.text);
    const prompt=body.messages[0].content;
    rules.add(prompt);assert(prompt.includes('Simplified Chinese'));
    if(mode==='custom')assert(prompt.endsWith('From English to Simplified Chinese.'));
    assert.equal(body.reasoning_effort,model==='custom'?undefined:model==='gpt-6-luna'&&mode==='quick'?'none':'low');
  }
  assert.equal(sessions.size,24);assert.equal(rules.size,4);
});
test('technical and precise modes differ, Chinese input translates to English',()=>{
  const c=setup({mode:'technical'});
  Object.assign(c.query,{text:'请保留 MAX_RETRIES',detectFrom:'zh-Hans',detectTo:'en'});
  const req=c.begin();assert.match(req.body.messages[0].content,/into English/);
  assert.match(req.body.messages[0].content,/code blocks/);
  assert.match(setup({mode:'precise'}).begin().body.messages[0].content,/negation/);
});
test('invalid settings fail before sending anything',()=>{
  for(const x of [{apiKey:''},{apiKey:'k\nx'},{mode:'custom'},{model:'custom',customModel:'https://invalid.test'},{model:'grok-4.7',effort:'none'},{model:'deepseek-v4.1-flash',effort:'medium'},{model:'__proto__'}]){
    const c=setup(x);assert.equal(c.begin(),undefined);assert(c.end[0].error);
  }
  assert.equal(setup({model:'gpt-6-luna',effort:'none'}).begin().body.reasoning_effort,'none');
  assert.equal(setup({model:'grok-4.7',effort:'medium'}).begin().body.reasoning_effort,'medium');
});
test('fragmented SSE, ignored reasoning, cumulative frames and single completion',()=>{
  const c=setup(),req=c.begin();
  const s=': comment\r\ndata: {"choices":[{"delta":{"reasoning_content":"private"}}]}\r\n'+frame('译文')+frame('\n第 2 行','stop')+'data: [DONE]';
  for(const part of s)req.streamHandler({text:part});
  req.handler(ok);req.handler(ok);assert.deepEqual(c.frames,['译文','译文\n第 2 行']);
  assert.equal(c.end.length,1);assert.equal(c.end[0].result.content.text,c.frames.at(-1));
});
test('truncated, empty, malformed and incomplete responses fail closed',()=>{
  for(const s of [frame('partial'),frame('cut','length'),frame('','stop'),'data: invalid\ndata: [DONE]',frame('unsafe','content_filter'),'data: {"error":{"message":"test-only"}}\n']){
    const c=setup(),req=c.begin();req.streamHandler({text:s});req.handler(ok);
    assert(c.end[0].error);assert(!JSON.stringify(c.end).includes('test-only'));
  }
});
test('server errors do not leak keys or retry calls',()=>{
  for(const statusCode of [400,401,403,404,422,429,503]){
    const c=setup(),req=c.begin();req.handler({response:{statusCode},error:{message:'test-only'}});
    assert(c.end[0].error);assert.equal(c.calls.length,1);assert(!JSON.stringify(c.end).includes('test-only'));
  }
});
test('Verify calls the active model and checks for Chinese output',()=>{
  for(const s of ['中文译文','wrong language']){
    const c=setup({model:'grok-4.7',mode:'precise'});let pass;
    c.env.pluginValidate(x=>pass=x.result);
    const req=c.calls[0];assert.equal(req.body.model,'grok-4.7');
    req.streamHandler({text:frame(s,'stop')});req.handler(ok);assert.equal(pass,s==='中文译文');
  }
});
test('the plugin and every model use the same 256px service icon',()=>{
  const icon = fs.readFileSync(__dirname + '/../plugin/icon.png');
  assert.equal(icon.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([icon.readUInt32BE(16),icon.readUInt32BE(20)],[256,256]);
  const assets = new Map(info.icons.map(a=>[a.identifier,a]));
  for(const item of info.options.find(o=>o.identifier==='model').menuValues){
    const ref=assets.get(item.defaultPluginIconIdentifier);
    assert.equal(ref.type,'file');assert.equal(ref.filePath,'icon.png');
  }
  assert.match(fs.readFileSync(__dirname+'/../plugin/NOTICE.txt','utf8'),/MIT License/);
});
