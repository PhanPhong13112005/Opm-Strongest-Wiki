import { assertPhoenixCatalog, assertPhoenixSchedule, expectedLibrarySummaries, phoenixId, previousJson, previousJsonBytes } from './helpers/phoenixReleaseExpectations.mjs'
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import crypto from 'node:crypto';import test from 'node:test';import sharp from 'sharp';import{safeAssetUrl}from'../src/utils/assetUrl.js';
import{assertOriginal179WithApprovedChildHistory,approvedGaleWithoutIcons,assertScheduleTransitionChain}from'./helpers/ownerReleaseExpectations.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')),raw=f=>fs.readFileSync(path.join(root,f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex').toUpperCase(),review=read('tests/fixtures/urplus-image-revision.json');
test('approved transparent PNGs are exact copies with correct VI/EN skill mapping',async()=>{for(const x of review.gale_icons){const b=raw(x.path),m=await sharp(b).metadata();assert.equal(sha(b),x.sha256);assert.equal(b.length,x.bytes);assert.equal(m.format,'png');assert.equal(m.hasAlpha,true);assert.equal(m.width,x.width);assert.equal(m.height,x.height);assert.equal(sha(await sharp(b).ensureAlpha().raw().toBuffer()),x.pixel_sha256);for(const locale of ['vi','en']){const c=read(`public/character-details/${locale}/100321-urplus.json`);const keyMap={basic:'Basic',ultimate:'Ultimate',passive:'Passive',awaken1:'Awakening'};assert.equal(c.skills.find(s=>s.type===keyMap[x.key]).icon,x.path.replace(/^public/,''));}}});
test('four requested background-removed Gale icons actually contain non-opaque alpha',async()=>{const opaque=[];for(const x of review.gale_icons){const stats=await sharp(raw(x.path)).stats();if(stats.isOpaque)opaque.push(x.key);}assert.deepEqual(opaque,[],`INPUT_NOT_TRANSPARENT: ${opaque.join(', ')}`);});
test('revision preserves original179 logic and all non-icon gameplay, portrait/artwork/Keepsakes, pending Core and Community',()=>{for(const[f,h]of Object.entries(review.preserved_parent_files)){if(f==='src/data/releaseSchedule.json')assertScheduleTransitionChain(assertPhoenixSchedule(read(f)),previousJsonBytes(f));else if (['src/data/characterSummaries.json','src/data/homeCharacterSummaries.json','src/data/characterPresentation.json'].includes(f)) {
  assert.equal(sha(previousJsonBytes(f)), h, 'Original guard retained: '+f);
  const current=read(f), legacy=previousJson(f);
  if(f.endsWith('/characterSummaries.json')) {
    for(const lang of ['vi','en']) {
      assert.equal(current[lang].filter(row=>row.id===phoenixId).length,1);
      assert.deepEqual(current[lang].filter(row=>row.id!==phoenixId),expectedLibrarySummaries(legacy[lang]));
    }
  } else if(f.endsWith('/homeCharacterSummaries.json')) {
    for(const lang of ['vi','en']) {
      assert.equal(current[lang][phoenixId].id,phoenixId);
      const { [phoenixId]: phoenix, ...old }=current[lang];
      assert.deepEqual(old,legacy[lang]);
    }
  } else {
    const { [phoenixId]: phoenix, ...old }=current;
    assert.equal(phoenix.preferLocalDetail,true);
    assert.deepEqual(old,legacy);
  }
} else if (['src/locales/vi.json','src/locales/en.json'].includes(f)) {
  // Compare the original locale bytes after removing only the new notice block.
  const source = raw(f).toString('utf8');
  const withoutNotice = source.replace(/^(\{\r?\n)  "archiveNotice": \{[\s\S]*?\r?\n  \},\r?\n/, '$1');
  assert.notEqual(withoutNotice, source);
  assert.equal(sha(Buffer.from(withoutNotice)), h, f);
} else assert.equal(sha(raw(f)),h,f);}for(const file of ['characters.json','characters_en.json']){const rows=read('src/data/'+file);assertPhoenixCatalog(rows,file==='characters_en.json'?'en':'vi');}for(const[lang,f]of[['vi','characters.json'],['en','characters_en.json']]){const rows=read('src/data/'+f);assertOriginal179WithApprovedChildHistory(rows.filter(row=>row.id!==phoenixId),lang);const nc=structuredClone(rows.find(x=>x.id==='100321-urplus'));for(const s of nc.skills)delete s.icon;assert.deepEqual(nc,approvedGaleWithoutIcons(lang));}const material=read('src/data/coreMaterialCosts.json');assert.equal(material.characters?.['100320-urplus']?.milestoneIconMappingStatus??material['100320-urplus']?.milestoneIconMappingStatus??JSON.stringify(material).includes('INCONCLUSIVE'),true);});
test('approved transparent representative and unconfirmed awakening variants and owner-added c1/c2/c3 cannot become runtime level/effect mappings',()=>{assert.equal(sha(raw('public/Core_Skill/Child_Emperor_URPlus/320_c.png')),review.active_child_core_sha256);assert.equal(sha(raw('public/Skill/Child Emperor (URplus)/he_100320_ur_plus__awaken1.png')),review.active_child_awaken_sha256);for(const n of ['1','2','3']){assert.equal(fs.existsSync(path.join(root,`public/Core_Skill/Child_Emperor_URPlus/320_c${n}.png`)),false);assert.equal(JSON.stringify(read('src/data/coreLab.json')).includes(`320_c${n}.png`),false);}assert.equal(review.pending_child_images.length,4);});
test('both Keepsake image identities stay mapped with pending Gale effects/unlock and owner-confirmed Super Ultimate existence',async()=>{const m=read('src/data/characterPresentation.json');assert.match(m['100320-urplus'].keepsakeIcon,/Child Emperor/);assert.match(m['100321-urplus'].keepsakeIcon,/Gale Wind & Hellfire Flame/);const status=m['100321-urplus'].keepsakeImageReview;assert.equal(status.identity,'OWNER_CONFIRMED');assert.equal(status.superUltimate,'OWNER_CONFIRMED_EXISTS');for(const k of ['effects','unlockCondition'])assert.equal(status[k],'PENDING');for(const id of ['100320-urplus','100321-urplus'])assert.equal((await sharp(raw('public'+m[id].keepsakeIcon)).metadata()).format,'png');});
test('loopback image fixture serves real PNG/WebP bytes with no image404 or HTML fallback for both VI/EN mappings',async()=>{const paths=new Set();for(const lang of ['vi','en'])for(const id of ['100320-urplus','100321-urplus']){const c=read(`public/character-details/${lang}/${id}.json`);for(const v of [c.imageURL,c.avatarURL,...c.skills.map(s=>s.icon)])if(v)paths.add(v);for(const v of(c.imageSrcset||'').split(',')){const name=v.trim().split(/\s+/)[0];if(name)paths.add(name);}}const m=read('src/data/characterPresentation.json');for(const id of ['100320-urplus','100321-urplus'])paths.add(m[id].keepsakeIcon);paths.add('/Core_Skill/Child_Emperor_URPlus/320_c.png');const allowed=new Map([...paths].map(p=>[decodeURIComponent(p),raw('public'+decodeURIComponent(p))]));let writes=0;const server=http.createServer((req,res)=>{if(req.method!=='GET'){writes++;res.writeHead(405);return res.end()}const key=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);if(!allowed.has(key)){res.writeHead(404);return res.end()}res.setHeader('Content-Type',key.endsWith('.png')?'image/png':'image/webp');res.end(allowed.get(key));});await new Promise(r=>server.listen(0,'127.0.0.1',r));const results=[];try{for(const name of paths){const url=`http://127.0.0.1:${server.address().port}`+safeAssetUrl(name),response=await fetch(url),b=Buffer.from(await response.arrayBuffer());assert.equal(response.status,200,name);assert.match(response.headers.get('content-type'),/^image\//);assert.equal(sha(b),sha(allowed.get(decodeURIComponent(name))));results.push({path:name,status:response.status,contentType:response.headers.get('content-type'),bytes:b.length});}assert.equal(writes,0);console.log('LOCAL_IMAGE_HTTP_QA '+JSON.stringify({images:results,writes}));}finally{await new Promise(r=>server.close(r));}});

test('approved Ultimate uncertain exterior pixel remains exact RGBA',async()=>{const item=review.gale_icons.find(x=>x.key==='ultimate'),b=await sharp(raw(item.path)).ensureAlpha().raw().toBuffer(),pixel=review.ultimate_uncertain_pixel,offset=(pixel.y*360+pixel.x)*4;assert.deepEqual([...b.subarray(offset,offset+4)],pixel.rgba);});

test('only Gale VI/EN payload URLs receive the transparent-icon cache revision; unrelated URLs and dedup remain unchanged',async()=>{const previous=globalThis.fetch,seen=[];try{globalThis.fetch=async url=>{seen.push(String(url));return{ok:true,json:async()=>({id:'fixture'})}};const{loadLocalCharacterDetail}=await import('../src/data/loadCharacterDetail.js?approved-transparent-cache-contract');await loadLocalCharacterDetail('100321-urplus','vi');await loadLocalCharacterDetail('100321-urplus','en');await loadLocalCharacterDetail('100320-urplus','vi');await loadLocalCharacterDetail('100320-urplus','en');await loadLocalCharacterDetail('100189-ur','vi');assert.deepEqual(seen,['/character-details/vi/100321-urplus.json?v=gale-owner-exact-history-20261104-vi','/character-details/en/100321-urplus.json?v=gale-owner-exact-history-20261104-en','/character-details/vi/100320-urplus.json?v=child-owner-exact-history-20261104-vi','/character-details/en/100320-urplus.json?v=child-owner-exact-history-20261104-en','/character-details/vi/100189-ur.json']);await loadLocalCharacterDetail('100321-urplus','vi');assert.equal(seen.length,5);}finally{globalThis.fetch=previous;}});

test('finite schedule chain rejects unrelated event drift, altered owner dates, missing events and duplicates',()=>{const original=assertPhoenixSchedule(read('src/data/releaseSchedule.json'));for(const mutate of[rows=>{rows[0].date='2099-01-01'},rows=>{rows.find(row=>row.characterId==='homeless-emperor-urplus'&&row.server==='SEA'&&row.isReturn).date='2027-03-01'},rows=>{rows[0].sortOrder=999},rows=>{rows.pop()},rows=>{rows.push(structuredClone(rows[0]))}]){const rows=structuredClone(original);mutate(rows);assert.throws(()=>assertScheduleTransitionChain(rows),/Exact 93 schedule transition chain/);}});
test('six Phoenix-era additions reject date, server, identity, duplicate and publication status drift', () => {
  const original = read('src/data/releaseSchedule.json')
  for (const mutate of [
    rows => { rows[32].date = '2026-12-02' },
    rows => { rows[32].server = 'SEA' },
    rows => { rows[32].characterId = '100320-urplus' },
    rows => { rows[37] = structuredClone(rows[36]) },
    rows => { rows[37].status = 'verified' },
    rows => { rows.pop() },
  ]) {
    const rows = structuredClone(original)
    mutate(rows)
    assert.throws(() => assertPhoenixSchedule(rows), assert.AssertionError)
  }
})
test('independent record guards reject changes to any unrelated record or unapproved Child fields',()=>{for(const[lang,f]of[['vi','characters.json'],['en','characters_en.json']]){const original=read('src/data/'+f);for(const mutate of[rows=>{rows.find(row=>!['100320-urplus','100321-urplus'].includes(row.id)).name+=' UNAPPROVED'},rows=>{rows.find(row=>row.id==='100320-urplus').baseStats.atk++},rows=>{rows.find(row=>row.id==='100320-urplus').returnTrung='01/12/2026'}]){const rows=structuredClone(original);mutate(rows);assert.throws(()=>assertOriginal179WithApprovedChildHistory(rows.filter(row=>row.id!==phoenixId),lang));}}});
