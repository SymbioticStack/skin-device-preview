import test from 'node:test';
import assert from 'node:assert/strict';
import { lessonMedia } from '../hosting/lesson-media.mjs';

const file=Uint8Array.from([1,2,3,4,5]);
const request=(range,method='GET')=>new Request('https://example.test/api/lessons/site.mp4',{method,headers:range?{range}:{}});
test('private lesson player receives correct full and partial HTTP responses',async()=>{
  for (const [range,status,to,bytes] of [
    [null,200,null,[1,2,3,4,5]],
    ['bytes=0-1',206,'bytes 0-1/5',[1,2]],
    ['bytes=2-',206,'bytes 2-4/5',[3,4,5]],
    ['bytes=-2',206,'bytes 3-4/5',[4,5]],
    ['bytes=4-9',206,'bytes 4-4/5',[5]],
    ['bytes=7-9',416,'bytes */5',[]],
    ['bytes=-',416,'bytes */5',[]],
  ]) {
    const response=lessonMedia(file,'mp4',request(range));
    assert.equal(response.status,status);
    assert.equal(response.headers.get('content-range'),to);
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],bytes);
  }
  const head=lessonMedia(file,'mp4',request(null,'HEAD'));
  assert.equal(head.body,null);
  assert.equal(head.headers.get('content-length'),'5');
});
