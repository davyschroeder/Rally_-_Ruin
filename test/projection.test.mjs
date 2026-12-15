import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';

test('2:1 tile diamonds and pointer positions agree on phones and desktops at multiple zoom levels',async()=>{
 const canvas=()=>({getContext:()=>({})});
 globalThis.document={getElementById:canvas,createElement:canvas};
 globalThis.Image=class {set src(value){this.onload()}};
 await import('../render.js');
 await View.load;
 const home=Rules.init().ps[0];
 for(const [w,h] of [[405,718],[718,405],[1366,768]]){
  Object.assign(globalThis,{innerWidth:w,innerHeight:h,devicePixelRatio:1.75});
  View.resize({quality:1});View.focus(home);
  for(const z of [.44,.67,1,1.35,2.1]){
   View.cam.z=z;
   const [top,right,left,bottom]=Rules.square(home,2).map(View.screen);
   assert(Math.abs(Math.abs(right.x-left.x)-2*(bottom.y-top.y))<1e-8);
   for(const a of Rules.square(home,9)){
    const {x,y}=View.screen(a);
    assert.deepEqual(Rules.snap(View.world(Math.round(x),Math.round(y))),a)
   }
  }
 }
});
