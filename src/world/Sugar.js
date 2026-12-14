import { Craft, brass, ivory, paint, sculpture, ruby } from './Regalia.js';
import { TAU } from '../utils/util.js';
import { mat4 } from './props.js';

// A repeating gilded sugar relief. Keep each panel within one slice, including
// the two panels belonging to the removable wedge of the bottom tier.
export function piping(cake){
  const k=new Craft();
  const pos=(x,y,z)=>[x,y,z-x*x/28];
  for(const s of [-1,1]){
    const line=(points,w,col,m=1,e=.21)=>k.wire(points.map(([x,y,z])=>pos(s*x,y,z)),w,col,m,e,22,5);
    line([[0,.23,.08],[.23,.422,.132],[.46,.26,.14],[.42,.016,.116],[0,-.444,.16]],.046,brass);
    line([[0,-.72,.073],[.51,-.618,.13],[.81,-.32,.17],[.96,.04,.18],[.755,.146,.194],[.634,.036,.18],[.68,-.084,.152]],.037,brass);
    line([[0,-.83,.064],[.534,-.725,.113],[1.07,-.47,.113],[1.29,-.164,.08],[1.516,-.053,.08],[1.677,-.197,.077]],.057,0xffb7b4,0,.024);
    line([[.43,.23,.056],[.78,.31,.082],[1.088,.18,.117],[1.384,.26,.086],[1.67,.063,.082]],.028,brass);
    for(let j=0;j<7;j++){
      const t=j/6,x=.41+1.194*t;
      k.dot(ivory,...pos(x,-.99+.55*t*t,.106),.049+.014*Math.cos(j*3),.13,.17);
    }
    for(let j=0;j<3;j++){
      const x=1.04+j*.142;
      k.dot(j===1?brass:0xffb3cd,...pos(x,-.54+j*.18,.083),[.084,.17,.067],.41,.07,0,s*(1.18-j*.21));
    }
    k.gem(brass,...pos(.69,-.078,.19),[.07,.108,.068],1,.26);
  }
  k.gem(brass,0,-.765,.143,[.158,.281,.066],1,.21);
  k.gem(ruby,0,-.753,.216,[.096,.176,.058],.35,.57);
  const panel=k.done();
  for(let j=0;j<24;j++){
    const a=(j+.5)*TAU/24;
    cake._add('tiara',panel,paint,mat4(14*Math.sin(a),4.25,14*Math.cos(a),a),a,null,0);
  }
}
export function crownJewels(group){
  const k=new Craft();
  k.turn([[2.841,1.28],[2.56,1.65],[2.29,2.34],[1.814,2.98],[1.29,3.41],[.61,3.54],[.001,3.48]],0x8d063c,.21,.45,58);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const pt=(u,y,r)=>[Math.sin(u)*r,y,Math.cos(u)*r];
    k.gem(i%2?0xdc1152:0x22bfe1,...pt(a,1.84,3.16),[.161,.335,.132],.35,.78,a);
    for(const sign of [-1,1])k.wire([pt(a,.48,3.14),pt(a+.143*sign,.71,3.19),pt(a,.86,3.14)],.033,brass,1,.68,12);
    for(let j=0;j<6;j++){
      const b=a+TAU/12*j/6;
      k.dot(0xffde99,...pt(b,1.213,3.134),.077,.1,1.11);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    for(let j=1;j<=13;j++){
      const t=j*.108;
      k.dot(ivory,3.02*Math.sin(a)*Math.cos(t),1.32+3.74*Math.sin(t),3.02*Math.cos(a)*Math.cos(t),.083,.17,.84);
    }
  }
  group.add(sculpture(k.done()));
}
