import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module';
const root=path.resolve(process.env.OPMWIKI_QA_SOURCE_ROOT || path.join(import.meta.dirname,'..'));
const source=fs.readFileSync(root+'/src/views/DetailView.vue','utf8');
const begin=source.indexOf('const hasCompleteLocalGaleDetail'),end=source.indexOf('watch([() => props.id, locale]',begin);
assert(begin>=0&&end>begin);const lifecycle=source.slice(begin,end);
const id='100320-urplus';
const presentations=JSON.parse(fs.readFileSync(path.join(root,'src/data/characterPresentation.json'),'utf8'));
const getCharacterPresentation=({id})=>presentations[id]||{};
const complete=()=>({id,tier:'UR+',name:'Independent QA Child',imageURL:'/qa.png',type:'Hi-Tech',faction:'Hero',baseStats:{atk:10,hp:20,def:30,spd:40},skills:['Basic','Ultimate','Passive','Awakening'].map(type=>({type,desc:'Independent fixture description',icon:'/qa-'+type+'.png'}))});
function setup(local,language,api=async()=>({id,name:'Independent API detail'}),unit=id){
 const props={id:unit},locale={value:language},localCharacter={value:null},apiCharacter={value:null},calls=[],redirects=[];
 const load=new Function('props','locale','localCharacter','apiCharacter','loadLocalCharacterDetail','getCharacterById','getCharacterPresentation','router','let activeDetailRequest=0;\n'+lifecycle+'\nreturn loadCharacter')(props,locale,localCharacter,apiCharacter,typeof local==='function'?local:async()=>local,async(...args)=>{calls.push(args);return api(...args)},getCharacterPresentation,{push:r=>redirects.push(r)});
 return{load,props,locale,localCharacter,apiCharacter,calls,redirects};
}
for(const language of ['vi','en']){
 test('complete independent Child local data avoids API '+language,async()=>{const local=complete(),r=setup(local,language);await r.load();assert.equal(r.calls.length,0);assert.equal(r.localCharacter.value,local);assert.deepEqual(r.redirects,[])});
 for(const [label,local] of [['null',null],['missing stats',{...complete(),baseStats:undefined}],['nonfinite stat',{...complete(),baseStats:{...complete().baseStats,atk:NaN}}],['missing skill',{...complete(),skills:complete().skills.slice(0,3)}],['empty description',{...complete(),skills:complete().skills.map(s=>({...s,desc:''}))}],['empty icon',{...complete(),skills:complete().skills.map(s=>({...s,icon:''}))}],['wrong ID',{...complete(),id:'100023-ur'}]])test('incomplete Child retains usable API: '+label+' '+language,async()=>{const r=setup(local,language);await r.load();assert.equal(r.calls.length,1);assert.equal(r.calls[0][0],id);assert.equal(r.calls[0][1],language);assert.deepEqual(r.calls[0][3],{trackLoading:false});assert.equal(r.apiCharacter.value.name,'Independent API detail');assert.deepEqual(await r.calls[0][2],local??{})});
 test('404 with partial Child retains existing local data '+language,async()=>{const local={id,name:'Partial'},r=setup(local,language,async()=>{throw Object.assign(Error('Fixture 404'),{status:404})});await r.load();assert.equal(r.calls.length,1);assert.equal(r.localCharacter.value,local);assert.deepEqual(r.redirects,[])});
 test('404 without local Child redirects '+language,async()=>{const r=setup(null,language,async()=>{throw Object.assign(Error('Fixture 404'),{status:404})});await r.load();assert.deepEqual(r.redirects,['/'])});
 test('other complete unit keeps API '+language,async()=>{const r=setup({...complete(),id:'100023-ur'},language,undefined,'100023-ur');await r.load();assert.equal(r.calls.length,1)});
}
test('late Child local payload cannot override newer route',async()=>{let done;const r=setup(unit=>unit===id?new Promise(resolve=>done=resolve):Promise.resolve({id:unit,name:'Other'}),'vi');const first=r.load();r.props.id='100023-ur';await r.load();const current=r.apiCharacter.value;done(complete());await first;assert.equal(r.calls.length,1);assert.equal(r.localCharacter.value.id,'100023-ur');assert.equal(r.apiCharacter.value,current)});
// Real characterApi and apiClient merge: verify null-local fallback is usable, not merely called.
const require=createRequire(import.meta.url);const {build}=require('esbuild');
const built=await build({entryPoints:[path.join(root,'src/services/characterApi.js')],bundle:true,write:false,platform:'node',format:'esm',define:{'import.meta.env.VITE_API_BASE_URL':JSON.stringify('http://127.0.0.1:5181'),'import.meta.env.DEV':'false'}});
const service=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
for(const language of ['vi','en'])test('real service merges successful API with absent Child payload '+language,async()=>{const originalFetch=globalThis.fetch;const requests=[];globalThis.fetch=async url=>{requests.push(String(url));return new Response(JSON.stringify({id,name:'Independent API detail',imageUrl:'/server.png',tier:'UR+',type:'Hi-Tech',faction:'Hero',baseStats:{atk:11,hp:22,def:33,spd:44},skills:[]}),{status:200,headers:{'Content-Type':'application/json'}})};try{const r=setup(null,language,service.getCharacterById);await r.load();assert.equal(requests.length,1);assert.equal(r.apiCharacter.value.name,'Independent API detail');assert.equal(r.apiCharacter.value.baseStats.atk,11);assert.deepEqual(r.redirects,[])}finally{globalThis.fetch=originalFetch}});
