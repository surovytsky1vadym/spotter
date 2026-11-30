// plates r3b generator
import {write,page,status,tabbar,chev,xIcon,backIcon,fmt,checkIcon,platesPerSide} from './lib.mjs';
const S='plates';
const FONTS='https://fonts.googleapis.com/css2?family=Science+Gothic:wdth,wght@50..200,100..900&family=Golos+Text:wght@400;500;600;700&subset=cyrillic&display=swap';
const SPEC={25:[24,3.2],20:[24,2.6],15:[24,2.1],10:[24,1.7],5:[15,1.4],2.5:[11,1.1],1.25:[8,.8]};
let uid=0;
const r2=n=>Math.round(n*100)/100;
const t=fmt;
const sideList=kg=>{const p=platesPerSide(kg);const a=[];for(const {kg:k,count} of p.perSide)for(let i=0;i<count;i++)a.push(k);return a};

// ---------- shared material defs (one per page) ----------
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--steel-hi)"/><stop offset=".38" style="stop-color:var(--steel)"/><stop offset=".62" style="stop-color:var(--steel)"/><stop offset="1" style="stop-color:var(--steel-lo)"/></linearGradient>
<linearGradient id="gSteelH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--steel-lo)"/><stop offset=".3" style="stop-color:var(--steel-hi)"/><stop offset=".6" style="stop-color:var(--steel)"/><stop offset="1" style="stop-color:var(--steel-lo)"/></linearGradient>
<linearGradient id="gRub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--rubber-hi)"/><stop offset=".3" style="stop-color:var(--rubber)"/><stop offset="1" style="stop-color:var(--rubber-lo)"/></linearGradient>
<linearGradient id="gRubH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--rubber-hi)"/><stop offset=".45" style="stop-color:var(--rubber)"/><stop offset="1" style="stop-color:var(--rubber-lo)"/></linearGradient>
<linearGradient id="gAcc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--accent-hi)"/><stop offset=".35" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent-lo)"/></linearGradient>
<linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--wall-hi)"/><stop offset="1" style="stop-color:var(--wall)"/></linearGradient>
<radialGradient id="gHub" cx=".5" cy=".38" r=".62"><stop offset="0" style="stop-color:var(--hub-hi)"/><stop offset="1" style="stop-color:var(--hub)"/></radialGradient>
<radialGradient id="gGlow" cx=".5" cy=".5" r=".5"><stop offset="0" style="stop-color:var(--accent);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--accent);stop-opacity:0"/></radialGradient>
</defs></svg>`;

// ---------- glyph family ----------
// state: done | live | pending | warm.  mat: material rendering (M/XL sizes)
const pendStroke=`fill="none" stroke="var(--line-2)" stroke-width="1"`;
const open=(W,H,o)=>`<svg class="g${o.mat?' mat':''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"${o.state==='warm'?' opacity=".55"':''}>`;

// 1. barbell (side view)
export function barbell(kg,o){
  const {W,H}=o,u=H/24,cx=W/2,cy=H/2,id='k'+(++uid),mat=!!o.mat;
  const st=o.state||'done',pend=st==='pending',list=sideList(kg);
  const plateFill=mat?'url(#gRub)':'var(--done-plate)';
  const steel=pend?pendStroke:`fill="${mat?'url(#gSteel)':'var(--steel)'}"`;
  const shaftHalf=W*(o.shaft??.2),collW=Math.max(1.2*u,2),collH=6*u,gap=mat?.35*u:1,ins=1.2*u;
  let s=open(W,H,{...o,state:st});
  if(mat)s+=`<defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H3M0 0V3" stroke="rgba(0,0,0,.28)" stroke-width=".7"/></pattern></defs>`;
  const slH=2*u;
  for(const d of [-1,1]){
    const x=d>0?cx+shaftHalf:cx-W/2+ins,w=W/2-ins-shaftHalf;
    s+=`<rect x="${r2(x)}" y="${r2(cy-slH/2)}" width="${r2(w)}" height="${r2(slH)}" rx="${r2(.5*u)}" ${steel}/>`;
    if(mat)s+=`<rect x="${r2(x+2)}" y="${r2(cy-slH/2+1)}" width="${r2(w-4)}" height="1" fill="#fff" opacity=".35"/>`;
  }
  const shH=Math.max(1.2*u,1);
  s+=`<rect x="${r2(cx-shaftHalf)}" y="${r2(cy-shH/2)}" width="${r2(2*shaftHalf)}" height="${r2(shH)}" ${steel}/>`;
  if(mat){s+=`<rect x="${r2(cx-shaftHalf+6*u)}" y="${r2(cy-shH/2)}" width="${r2(2*shaftHalf-12*u)}" height="${r2(shH)}" fill="url(#${id})"/>`;
    // centre knurl gap marks
    s+=`<rect x="${r2(cx-2*u)}" y="${r2(cy-shH/2)}" width="${r2(4*u)}" height="${r2(shH)}" fill="url(#gSteel)"/>`}
  for(const d of [-1,1]){
    const x0=cx+d*shaftHalf;
    s+=`<rect x="${r2(d>0?x0:x0-collW)}" y="${r2(cy-collH/2)}" width="${r2(collW)}" height="${r2(collH)}" rx="${r2(.3*u)}" ${pend?pendStroke:`fill="${mat?'url(#gSteelH)':'var(--steel)'}"`}/>`;
    let x=x0+d*(collW+gap);
    list.forEach((k,i)=>{
      const [h,th]=SPEC[k];const pw=Math.max(th*u,mat?0:2),ph=h*u,px=d>0?x:x-pw,py=cy-ph/2;
      const live=o.live&&o.live.includes(i);
      let f=`fill="${plateFill}"${mat?` stroke="var(--plate-edge)" stroke-width="1"`:''}`;
      if(pend)f=pendStroke;else if(live)f=`fill="${mat?'url(#gAcc)':'var(--accent)'}"`;
      s+=`<rect x="${r2(px)}" y="${r2(py)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(Math.min(.5*u,pw/2.2))}" ${f}/>`;
      if(mat&&!pend){
        // rim highlight on lit edge + moulded lip + steel hub insert
        const lx=d>0?px+.8:px+pw-1.6;
        s+=`<rect x="${r2(lx)}" y="${r2(py+.5*u)}" width=".8" height="${r2(ph-u)}" fill="#fff" opacity="${live?.3:.16}"/>`;
        if(ph>12*u)s+=`<rect x="${r2(px)}" y="${r2(cy-ph*.18)}" width="${r2(pw)}" height="${r2(ph*.36)}" fill="#000" opacity=".12"/>`;
        s+=`<rect x="${r2(px-.25*u)}" y="${r2(cy-1.6*u)}" width="${r2(pw+.5*u)}" height="${r2(3.2*u)}" rx="${r2(.25*u)}" fill="url(#gSteel)"/>`;
      }
      x+=d*(pw+gap);
    });
  }
  return s+'</svg>';
}

// 2. dumbbell: short handle + one plate pair
export function dumbbell(kg,o){
  const {W,H}=o,mat=!!o.mat,st=o.state||'done',pend=st==='pending';
  const cx=W/2,cy=H/2;
  const hw=mat?H*1.05:W*.34, pw=mat?H*.34:Math.max(7,W*.13), ph=mat?H*.82:H*.78, hh=mat?H*.13:3, capW=mat?H*.06:2;
  const fillP=pend?pendStroke:`fill="${mat?'url(#gRub)':'var(--done-plate)'}"${mat?' stroke="var(--plate-edge)"':''}`;
  const steel=pend?pendStroke:`fill="${mat?'url(#gSteel)':'var(--steel)'}"`;
  let s=open(W,H,o);
  s+=`<rect x="${r2(cx-hw/2-2)}" y="${r2(cy-hh/2)}" width="${r2(hw+4)}" height="${r2(hh)}" rx="${r2(hh/2)}" ${steel}/>`;
  if(mat){const id='d'+(++uid);s+=`<defs><pattern id="${id}" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H3M0 0V3" stroke="rgba(0,0,0,.3)" stroke-width=".7"/></pattern></defs><rect x="${r2(cx-hw*.32)}" y="${r2(cy-hh/2)}" width="${r2(hw*.64)}" height="${r2(hh)}" fill="url(#${id})"/>`}
  for(const d of [-1,1]){
    const px=d>0?cx+hw/2:cx-hw/2-pw;
    const r=mat?pw*.28:Math.min(2,pw/3);
    s+=`<rect x="${r2(px)}" y="${r2(cy-ph/2)}" width="${r2(pw)}" height="${r2(ph)}" rx="${r2(r)}" ${fillP}/>`;
    if(mat&&!pend){
      s+=`<rect x="${r2(px+3)}" y="${r2(cy-ph/2+r)}" width="1" height="${r2(ph-2*r)}" fill="#fff" opacity=".16"/>`;
      if(o.live)s+=`<rect x="${r2(d>0?px:px+pw-pw*.22)}" y="${r2(cy-ph/2+r*.6)}" width="${r2(pw*.22)}" height="${r2(ph-r*1.2)}" rx="2" fill="url(#gAcc)"/>`;
      // moulded weight on the face
      s+=`<text x="${r2(px+pw/2)}" y="${r2(cy)}" transform="rotate(-90 ${r2(px+pw/2)} ${r2(cy)})" text-anchor="middle" dominant-baseline="central" font-family="Science Gothic" font-weight="700" font-size="${r2(pw*.42)}" style="font-variation-settings:'wdth' 125" fill="#fff" fill-opacity=".22" letter-spacing="1">${t(kg)}</text>`;
    }
    // end cap
    const ex=d>0?px+pw:px-capW;
    s+=`<rect x="${r2(ex)}" y="${r2(cy-hh*.8)}" width="${r2(capW)}" height="${r2(hh*1.6)}" rx="${r2(capW/2)}" ${steel}/>`;
  }
  return s+'</svg>';
}

// 3. machine / cable pin-stack: 12 blocks, pin at selected block
export function stack(sel,o){
  const {W,H}=o,n=12,mat=!!o.mat,st=o.state||'done',pend=st==='pending';
  const gap=mat?2:1,bh=(H-(n-1)*gap)/n,bw=mat?176:Math.min(26,W*.42),x0=(W-bw)/2;
  let s=open(W,H,o);
  if(mat){ // guide rods
    for(const gx of [x0-14,x0+bw+10])s+=`<rect x="${gx}" y="0" width="4" height="${H}" rx="2" fill="url(#gSteelH)"/>`;
  }
  for(let i=0;i<n;i++){
    const y=i*(bh+gap),on=i<sel,live=o.live!=null&&i===o.live;
    let f;
    if(pend)f=on?`fill="none" stroke="var(--line-2)" stroke-width="1"`:`fill="var(--line)"`;
    else if(live)f=`fill="${mat?'url(#gAcc)':'var(--accent)'}"`;
    else if(on)f=`fill="${mat?'url(#gRub)':'var(--done-plate)'}"${mat?' stroke="var(--plate-edge)"':''}`;
    else f=`fill="var(--line)"${mat?' stroke="var(--line-2)" stroke-dasharray="2 3"':''}`;
    s+=`<rect x="${r2(x0)}" y="${r2(y)}" width="${r2(bw)}" height="${r2(bh)}" rx="${mat?2:.6}" ${f}/>`;
    if(mat&&on&&!pend)s+=`<rect x="${r2(x0+3)}" y="${r2(y+1)}" width="${r2(bw-6)}" height="1" fill="#fff" opacity="${live?.35:.14}"/>`;
    if(mat&&(i+1)%3===0)s+=`<text x="${r2(x0-26)}" y="${r2(y+bh/2)}" text-anchor="end" dominant-baseline="central" font-family="Golos Text" font-weight="500" font-size="11" fill="var(--text-3)">${(i+1)*10}</text>`;
  }
  // pin
  const py=(sel-1)*(bh+gap)+bh/2;
  if(mat){
    s+=`<rect x="${r2(x0+bw-6)}" y="${r2(py-2)}" width="34" height="4" rx="2" fill="url(#gSteel)"/><circle cx="${r2(x0+bw+30)}" cy="${r2(py)}" r="7" fill="url(#gSteel)" stroke="var(--steel-lo)"/><circle cx="${r2(x0+bw+30)}" cy="${r2(py)}" r="2.5" fill="var(--steel-lo)"/>`;
    s+=`<text x="${r2(x0+bw+46)}" y="${r2(py)}" dominant-baseline="central" font-family="Golos Text" font-weight="600" font-size="12" fill="var(--text)">штифт</text>`;
  }else if(!pend)s+=`<rect x="${r2(x0+bw+1)}" y="${r2(py-1)}" width="6" height="2" rx="1" fill="var(--steel-hi)"/><circle cx="${r2(x0+bw+8)}" cy="${r2(py)}" r="2" fill="var(--steel-hi)"/>`;
  else s+=`<rect x="${r2(x0+bw+1)}" y="${r2(py-1)}" width="6" height="2" rx="1" fill="var(--line-2)"/>`;
  return s+'</svg>';
}

// 4. bodyweight: the bar only, reps as ticks
export function bodyweight(reps,o){
  const {W,H}=o,mat=!!o.mat,st=o.state||'done',pend=st==='pending';
  let s=open(W,H,o);
  const barY=mat?14:6,barH=mat?8:2,span=mat?W:W-8,bx=(W-span)/2;
  if(mat){
    for(const mx of [0,W-10])s+=`<rect x="${mx}" y="0" width="10" height="${barY+barH+6}" rx="3" fill="url(#gSteelH)"/>`;
  }
  s+=`<rect x="${r2(bx+(mat?6:0))}" y="${barY}" width="${r2(span-(mat?12:0))}" height="${barH}" rx="${barH/2}" ${pend?pendStroke:`fill="${mat?'url(#gSteel)':'var(--steel)'}"`}/>`;
  if(mat)s+=`<rect x="12" y="${barY+1.5}" width="${W-24}" height="1" fill="#fff" opacity=".4"/>`;
  const tw=mat?14:2,top=barY+barH+(mat?10:3),th=H-top-(mat?4:1);
  const inner=mat?W*.7:span-6,gapx=(inner-reps*tw)/(reps-1),sx=(W-inner)/2;
  for(let i=0;i<reps;i++){
    const x=sx+i*(tw+gapx),live=o.live!=null&&i>=o.live;
    let f;
    if(pend)f=mat?pendStroke:`fill="var(--line-2)"`;
    else if(live)f=`fill="${mat?'url(#gAcc)':'var(--accent)'}"`;
    else f=`fill="${mat?'url(#gRubH)':'var(--done-plate)'}"${mat?' stroke="var(--plate-edge)"':''}`;
    s+=`<rect x="${r2(x)}" y="${r2(top)}" width="${tw}" height="${r2(th)}" rx="${r2(tw/2)}" ${f}/>`;
    if(mat&&!pend)s+=`<text x="${r2(x+tw/2)}" y="${r2(top+th+0)}" dy="-9" text-anchor="middle" font-family="Science Gothic" font-weight="700" font-size="9" fill="${live?'#fff':'var(--text)'}" fill-opacity="${live?.7:.42}">${i+1}</text>`;
  }
  return s+'</svg>';
}

// 5. timed: mini rest-dial
export function timed(sec,o){
  const {W,H}=o,mat=!!o.mat,st=o.state||'done',pend=st==='pending';
  const cx=W/2,cy=H/2,R=mat?H/2-2:H/2-1,ring=mat?14:5,rr=R-ring/2;
  const C=2*Math.PI*rr,frac=Math.min(sec/60,1);
  let s=open(W,H,o);
  s+=`<circle cx="${cx}" cy="${cy}" r="${r2(rr)}" fill="none" stroke="${pend?'var(--line-2)':(mat?'var(--rubber)':'var(--line-2)')}" stroke-width="${pend?1:ring}"/>`;
  if(mat){
    s+=`<circle cx="${cx}" cy="${cy}" r="${r2(R)}" fill="none" stroke="var(--line-2)" stroke-width="1"/>`;
    for(let i=0;i<60;i++){const a=i/60*2*Math.PI,r1=rr-ring/2+3,r0=rr+ring/2-3;s+=`<line x1="${r2(cx+Math.sin(a)*r1)}" y1="${r2(cy-Math.cos(a)*r1)}" x2="${r2(cx+Math.sin(a)*(i%5?r1+3:r0))}" y2="${r2(cy-Math.cos(a)*(i%5?r1+3:r0))}" stroke="#fff" stroke-opacity="${i%5?.12:.24}" stroke-width="1"/>`}
    s+=`<circle cx="${cx}" cy="${cy}" r="${r2(rr-ring/2-3)}" fill="url(#gHub)"/><circle cx="${cx}" cy="${cy}" r="${r2(rr-ring/2-1.5)}" fill="none" stroke="url(#gSteelH)" stroke-width="2"/>`;
  }
  if(!pend){
    const doneF=o.live!=null?o.live/60:frac;
    const col=mat?'var(--text)':'var(--done-plate-ring)';
    const arcR=mat?R-2:rr, sw=mat?4:ring;
    s+=`<circle cx="${cx}" cy="${cy}" r="${r2(arcR)}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="${mat?'round':'butt'}" stroke-dasharray="${r2(C*(arcR/rr)*doneF)} 2000" transform="rotate(-90 ${cx} ${cy})"/>`;
    if(o.live!=null){const st0=o.live/60;s+=`<circle cx="${cx}" cy="${cy}" r="${r2(arcR)}" fill="none" stroke="var(--accent)" stroke-width="${sw}" stroke-linecap="${mat?'round':'butt'}" stroke-dasharray="0 ${r2(2*Math.PI*arcR*st0+ (mat?6:0))} ${r2(2*Math.PI*arcR*(frac-st0)-(mat?6:0))} 2000" transform="rotate(-90 ${cx} ${cy})"/>`}
  }
  return s+'</svg>';
}

// front-view plate disc (icon dot, week, inventory)
const front=(d,fill,hole=.3,strokeCol)=>`<svg width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true">${fill?`<circle cx="${d/2}" cy="${d/2}" r="${d/2}" fill="${fill}"/><circle cx="${d/2}" cy="${d/2}" r="${r2(d/2-d*.09)}" fill="none" stroke="var(--bg)" stroke-opacity=".28" stroke-width="1"/><circle cx="${d/2}" cy="${d/2}" r="${r2(d*hole/2)}" fill="var(--bg)"/>`:`<circle cx="${d/2}" cy="${d/2}" r="${d/2-.5}" fill="none" stroke="${strokeCol||'var(--line-2)'}" stroke-width="1"/>`}</svg>`;

// ---------- css ----------
const css=`
:root{--bg:#0E0E10;--surface:#17171A;--surface-2:#202024;--hub:#141417;--hub-hi:#232328;
--rubber:#3A3A40;--rubber-hi:#5A5A62;--rubber-lo:#1E1E22;--plate-edge:rgba(255,255,255,.14);
--steel:#8E9196;--steel-hi:#E4E6E9;--steel-lo:#45484D;
--wall:#4A4A52;--wall-hi:#76767F;--wall-o:1;
--line:rgba(255,255,255,.08);--line-2:rgba(255,255,255,.24);
--text:#F4F3F0;--text-2:#A9A8A4;--text-3:#8E8D89;
--accent:#E5483A;--accent-hi:#FF8069;--accent-lo:#A3241A;--accent-ink:#190806;--accent-t:#FF6B5C;
--done-plate:var(--text);--done-plate-ring:var(--text);--rim:rgba(255,255,255,.12);--rim-ink:#FFFFFF;
--knurl:rgba(0,0,0,.16);--tab:rgba(14,14,16,.74);
--shadow:inset 0 1px 0 rgba(255,255,255,.06);
--glyph-shadow:drop-shadow(0 14px 18px rgba(0,0,0,.55)) drop-shadow(0 2px 2px rgba(0,0,0,.5));
--cta-shadow:0 1px 0 rgba(255,255,255,.22) inset,0 -2px 0 rgba(0,0,0,.18) inset,0 12px 32px -8px rgba(229,72,58,.55)}
@media (prefers-color-scheme:light){:root{--bg:#F3F2EF;--surface:#FFFFFF;--surface-2:#E8E7E3;--hub:#ECEBE7;--hub-hi:#FFFFFF;
--rubber:#2A2A2E;--rubber-hi:#4C4C52;--rubber-lo:#121214;--plate-edge:rgba(255,255,255,.12);
--steel:#8A8D92;--steel-hi:#DADCDF;--steel-lo:#55585D;
--wall:#2A2A2E;--wall-hi:#4C4C52;--wall-o:.72;
--line:rgba(20,20,22,.10);--line-2:rgba(20,20,22,.28);
--text:#121214;--text-2:#55555A;--text-3:#68686E;
--accent:#D63B2D;--accent-hi:#EE6150;--accent-lo:#A6261A;--accent-ink:#FFFFFF;--accent-t:#B32A1D;
--done-plate:var(--rubber);--done-plate-ring:var(--rubber);--rim:var(--line-2);--rim-ink:#FFFFFF;
--knurl:rgba(0,0,0,.12);--tab:rgba(243,242,239,.76);
--shadow:0 1px 0 rgba(255,255,255,.85) inset,0 1px 2px rgba(0,0,0,.06),0 8px 24px rgba(0,0,0,.05);
--glyph-shadow:drop-shadow(0 12px 14px rgba(0,0,0,.16)) drop-shadow(0 2px 2px rgba(0,0,0,.12));
--cta-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 -2px 0 rgba(0,0,0,.14) inset,0 12px 28px -10px rgba(214,59,45,.6)}}
*{box-sizing:border-box;margin:0;padding:0}
html{background:var(--bg)}
body{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:var(--bg);color:var(--text);font:400 17px/1.35 'Golos Text',-apple-system,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
body:before{content:"";position:absolute;left:-60px;right:-60px;top:-120px;height:520px;background:radial-gradient(60% 50% at 50% 40%,var(--glow,rgba(255,255,255,.045)),transparent 70%);pointer-events:none}
@media (prefers-color-scheme:light){body:before{--glow:rgba(255,255,255,.9)}}
a{color:inherit;text-decoration:none}
.sb{position:absolute;top:0;left:0;right:0;height:54px;padding:0 30px 10px 34px;display:flex;align-items:flex-end;justify-content:space-between;font:600 16px/1 'Golos Text'}
.a{position:absolute;left:16px;right:16px}
.num{font-family:'Science Gothic','Golos Text',sans-serif;font-variant-numeric:tabular-nums}
.kick{font:600 12px/16px 'Golos Text';letter-spacing:.06em;color:var(--text-2)}
.hd{font:600 13px/16px 'Golos Text';color:var(--text-2)}
.t2{color:var(--text-2)}.t3{color:var(--text-3)}
.wm{display:flex;align-items:baseline;font:700 17px/20px 'Golos Text';letter-spacing:-.01em}
.wm i{display:inline-block;width:5px;height:5px;border-radius:50%;background:var(--accent);margin-left:1.5px}
.date{font:400 13px/18px 'Golos Text';color:var(--text-2)}
.av{position:absolute;right:10px;top:54px;width:44px;height:44px;display:grid;place-items:center}
.av i{width:32px;height:32px;border-radius:50%;border:1px solid var(--line-2);display:grid;place-items:center;font:600 13px 'Golos Text';font-style:normal;color:var(--text-2)}
.day{font:800 64px/64px 'Science Gothic';font-variation-settings:'wdth' 150;letter-spacing:-.005em}
.meta{font:400 15px/20px 'Golos Text';color:var(--text-2)}
.glyphbox{display:flex;justify-content:center}
.g.mat{filter:var(--glyph-shadow);overflow:visible}
.stat{font:700 34px/38px 'Science Gothic';font-variation-settings:'wdth' 130}
.stat small{font:600 17px 'Golos Text';margin-left:6px;color:var(--text-2)}
.row2{display:flex;justify-content:space-between;align-items:baseline}
.cta{position:absolute;left:16px;right:16px;height:56px;border-radius:16px;background:linear-gradient(180deg,var(--accent-hi) -40%,var(--accent) 45%,var(--accent-lo) 160%);color:var(--accent-ink);font:600 17px/56px 'Golos Text';text-align:center;overflow:hidden;box-shadow:var(--cta-shadow);display:flex;align-items:center;justify-content:center;gap:10px}
.cta.big{height:64px}
.cta:before,.cta:after{content:"";position:absolute;top:0;bottom:0;width:24px;background:repeating-linear-gradient(45deg,var(--knurl) 0 1px,transparent 1px 4px),repeating-linear-gradient(-45deg,var(--knurl) 0 1px,transparent 1px 4px)}
.cta:before{left:0}.cta:after{right:0}
.cta.alt{background:var(--surface-2);color:var(--text);box-shadow:var(--shadow)}.cta.alt:before,.cta.alt:after{display:none}
.tabbar{position:absolute;left:0;right:0;bottom:0;height:84px;padding:8px 12px 0;display:flex;background:var(--tab);backdrop-filter:blur(24px) saturate(1.4);-webkit-backdrop-filter:blur(24px) saturate(1.4);border-top:1px solid var(--line);z-index:9}
.tabbar a{flex:1;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:500 11px/13px 'Golos Text';color:var(--text-3)}
.tabbar a.on{color:var(--text)}
.tabbar svg{width:24px;height:24px;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.tabbar:after,.hi{content:"";position:absolute;left:50%;margin-left:-67px;bottom:8px;width:134px;height:5px;border-radius:3px;background:var(--text);opacity:.9}
/* home week */
.week{position:absolute;left:16px;right:16px;top:530px;height:60px;display:flex;justify-content:space-between}
.col{width:44px;height:60px;display:flex;flex-direction:column;align-items:center;font:500 12px/16px 'Golos Text';color:var(--text-2)}
.col .m{height:38px;display:grid;place-items:center}
.col.done{color:var(--text)}
.col.today{color:var(--text);font-weight:600}
.col.today .ring{width:36px;height:36px;border-radius:50%;border:1.5px solid var(--text)}
.col .hl{width:12px;height:1px;background:var(--line-2)}
.last{position:absolute;left:16px;right:16px;top:626px}
.last .lr{display:flex;align-items:center;height:52px;border-top:1px solid var(--line);margin-top:8px}
.last .lr .l{display:flex;align-items:center;gap:12px;font:500 17px 'Golos Text'}
.last .lr .r{margin-left:auto;font:400 15px 'Golos Text';color:var(--text-2)}
/* workout header */
.wh{position:absolute;top:54px;left:0;right:0;height:44px;display:grid;grid-template-columns:76px 1fr 76px;align-items:center;z-index:2}
.wh .x{width:44px;height:44px;display:grid;place-items:center;margin-left:8px;color:var(--text)}
.wh .c{text-align:center;display:flex;flex-direction:column;align-items:center;gap:5px;font:600 15px/18px 'Golos Text'}
.wh .seg{display:flex;gap:4px}.wh .seg i{display:block;width:26px;height:3px;border-radius:2px;background:var(--line-2);position:relative;overflow:hidden}.wh .seg i.d{background:var(--text)}.wh .seg i.p:after{content:"";position:absolute;left:0;top:0;bottom:0;width:60%;background:var(--text)}
.wh .tm{text-align:right;padding-right:16px;font:600 15px/18px 'Science Gothic';font-variation-settings:'wdth' 120;color:var(--text)}
/* set */
.inp{position:absolute;top:260px;height:64px;display:flex;align-items:flex-end;gap:6px;border-bottom:1.5px solid var(--text);padding-bottom:6px}
.inp b{font:700 64px/52px 'Science Gothic';font-variation-settings:'wdth' 118;letter-spacing:-.02em;color:var(--text)}
.inp u{text-decoration:none;font:400 15px/20px 'Golos Text';color:var(--text-2)}
.step{position:absolute;top:336px;height:44px;display:flex;align-items:center;justify-content:space-between}
.step a{flex:none;width:56px;height:44px;border-radius:14px;background:var(--surface-2);display:grid;place-items:center;font:600 16px 'Science Gothic';font-variation-settings:'wdth' 115;box-shadow:var(--shadow)}
.step small{font:500 12px/16px 'Golos Text';color:var(--text-2);text-align:center;flex:1}
.rackcap{position:absolute;top:392px;font:400 12px/16px 'Golos Text';color:var(--text-2)}
.rack{position:absolute;top:412px;left:16px;right:16px;height:84px;display:flex;justify-content:space-between}
.slot{width:64px;height:84px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:12px;gap:8px;border-radius:14px;position:relative}
.slot .cap{font:600 15px/20px 'Golos Text';white-space:nowrap;letter-spacing:-.01em;color:var(--text)}
.slot.warm>*{opacity:.55}
.slot.live{box-shadow:inset 0 0 0 1.5px var(--text)}
.slot.pend{box-shadow:inset 0 0 0 1px var(--line-2)}
.slot.pend .cap{font-weight:400;color:var(--text-3)}
.lastl{position:absolute;top:512px;font:400 13px/16px 'Golos Text';color:var(--text-2)}
.info{position:absolute;top:536px;height:48px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.info span:first-child{font:400 15px 'Golos Text';color:var(--text-2)}
.info span:last-child{font:600 17px 'Golos Text'}
.feel{position:absolute;top:604px;height:44px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.feel a{height:44px;border-radius:12px;display:grid;place-items:center;font:500 15px 'Golos Text';color:var(--text-2);box-shadow:inset 0 0 0 1px var(--line-2)}
.tx{position:absolute;top:756px;left:16px;right:16px;height:44px;display:flex;justify-content:space-between;align-items:center;font:500 15px 'Golos Text';color:var(--text-2)}
.tx a{display:flex;align-items:center;justify-content:center;min-width:88px;height:44px}
/* rest */
.dial{position:absolute;left:16px;top:112px;width:358px;height:358px}
.clock{position:absolute;left:16px;width:358px;top:112px;height:358px;display:grid;place-items:center;font:700 80px/.9 'Science Gothic';font-variation-settings:'wdth' 130;letter-spacing:-.03em;color:var(--text)}
.seg3{position:absolute;left:16px;right:16px;top:526px;height:56px;display:grid;grid-template-columns:1fr 1.6fr 1fr;border-radius:16px;background:var(--surface-2);box-shadow:var(--shadow)}
.seg3 a{display:grid;place-items:center;font:600 17px 'Golos Text';position:relative}
.seg3 a.n{font:600 17px 'Science Gothic';font-variation-settings:'wdth' 115}
.seg3 a+a:before{content:"";position:absolute;left:0;top:12px;bottom:12px;width:1px;background:var(--line-2)}
/* stats */
.h-large{font:700 34px/38px 'Golos Text';letter-spacing:-.02em}
.sc{position:absolute;left:16px;right:16px;top:122px;height:44px;border-radius:14px;background:var(--surface-2);display:grid;grid-template-columns:repeat(3,1fr);box-shadow:var(--shadow)}
.sc a{display:grid;place-items:center;position:relative;font:500 15px 'Golos Text';color:var(--text-2)}.sc a span{position:relative}.sc a.on{color:var(--bg);font-weight:600}.sc a.on:before{content:'';position:absolute;inset:3px;border-radius:11px;background:var(--text)}
.recs .rr{display:flex;align-items:center;height:44px;border-top:1px solid var(--line);gap:12px;font:500 17px 'Golos Text'}
.recs .rr span{margin-left:auto;font:400 15px 'Golos Text';color:var(--text-2)}
.prc{position:absolute;left:16px;right:16px;top:412px;height:68px;border-radius:18px;background:var(--surface);box-shadow:var(--shadow),0 0 0 1px var(--line);display:flex;align-items:center;padding:0 12px 0 14px;gap:12px;overflow:hidden}
.prc svg{flex:none}.prc .tx2{display:flex;min-width:0;flex-direction:column;gap:2px}
.prc .tx2 small{white-space:nowrap;font:600 12px/16px 'Golos Text';letter-spacing:.06em;color:var(--text-2)}
.prc .tx2 b{white-space:nowrap;font:600 17px/22px 'Golos Text'}
.prc .sh{margin-left:auto;height:44px;padding:0 14px;border-radius:12px;background:var(--text);color:var(--bg);display:flex;align-items:center;gap:7px;font:600 15px 'Golos Text'}
/* list */
.back{position:absolute;top:54px;left:8px;height:44px;display:flex;align-items:center;padding:0 12px 0 4px;font:400 17px 'Golos Text';color:var(--text)}
.sec{font:600 12px/16px 'Golos Text';letter-spacing:.06em;text-transform:uppercase;color:var(--text-2);margin:28px 0 8px}
.lrow{height:52px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line);font:400 17px 'Golos Text'}
.lrow.end{border-bottom:1px solid var(--line)}
.lrow .v{display:flex;align-items:center;gap:10px;font:400 17px 'Golos Text';color:var(--text-2)}
.chev{color:var(--text-3)}
.tg{width:51px;height:31px;border-radius:16px;position:relative;flex:none}.tg:after{content:"";position:absolute;top:3px;width:25px;height:25px;border-radius:50%}
.tg.on{background:var(--text)}.tg.on:after{right:3px;background:var(--bg)}
.inv{display:flex;align-items:flex-end;gap:5px}
.inv span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:2px;min-width:20px;height:36px;font:500 11px/13px 'Golos Text';color:var(--text-3)}
.inv span.miss{color:var(--text-3)}
/* glyph sheet */
.fam{position:absolute;left:16px;right:16px}
.fam .fh{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}
.fam .fh b{font:600 17px/22px 'Golos Text'}
.fam .fh span{font:400 13px/16px 'Golos Text';color:var(--text-2)}
.fam .row{display:flex;align-items:center;justify-content:space-between}
.fam .m{width:150px;height:80px;display:grid;place-items:center;border-radius:16px;background:var(--surface);box-shadow:var(--shadow),0 0 0 1px var(--line)}
.fam .ss{display:flex;gap:4px}
.fam .s{width:64px;display:flex;flex-direction:column;align-items:center;gap:6px;font:500 12px/16px 'Golos Text';color:var(--text-2)}
`;
write(S,'style.css',css);

const PAGE=(title,body)=>page({title,fonts:FONTS,body:DEFS+body});

// ---------- 1 home ----------
const wk=(kind,label)=>{
  if(kind==='done')return `<div class="col done"><div class="m">${front(28,'var(--text)',.3)}</div><span>${label}</span></div>`;
  if(kind==='plan')return `<div class="col"><div class="m">${front(28,null)}</div><span>${label}</span></div>`;
  if(kind==='today')return `<div class="col today"><div class="m"><i class="ring"></i></div><span>${label}</span></div>`;
  return `<div class="col"><div class="m"><i class="hl"></i></div><span>${label}</span></div>`};
write(S,'home-nophoto.html',PAGE('plates · Дім',`${status}
<div class="wm" style="position:absolute;top:54px;left:16px">Spotter<i></i></div>
<div class="date" style="position:absolute;top:76px;left:16px">Середа, 2 грудня</div><a class="av"><i>В</i></a>
<div class="kick a" style="top:122px">Сьогодні · 2/3</div>
<div class="day a" style="top:140px">Ноги</div>
<div class="meta a" style="top:212px">5 вправ · ~50 хв · Back Squat 3 × 5</div>
<div class="a glyphbox" style="top:250px;height:112px">${barbell(77.5,{W:358,H:112,mat:true})}</div>
<div class="a row2" style="top:372px"><span class="stat">${t(77.5)}<small>кг</small></span><span class="meta">+2,5 від минулого разу</span></div>
<a class="cta" style="top:422px">Почати тренування</a>
<div class="a row2" style="top:506px"><span class="hd">Тиждень</span><span class="hd" style="font-weight:500">4 тижні без пропусків</span></div>
<div class="week">${wk('done','Пн')}${wk('rest','Вт')}${wk('today','Ср')}${wk('rest','Чт')}${wk('plan','Пт')}${wk('rest','Сб')}${wk('rest','Нд')}</div>
<div class="last"><div class="hd">Остання сесія</div><div class="lr"><div class="l">${barbell(60,{W:28,H:12})}Пн · Жим</div><div class="r">9,4 т · 48 хв</div></div></div>
${tabbar('home')}`));

// ---------- set template ----------
const wheader=(name,ex,tm='18:42')=>`<div class="wh"><a class="x" aria-label="Закрити">${xIcon}</a><div class="c"><span>${name} · ${ex}/5</span><div class="seg">${[1,2,3,4,5].map(i=>`<i class="${i<ex?'d':i===ex?'p':''}"></i>`).join('')}</div></div><div class="tm">${tm}</div></div>`;
const slot=(svg,cap,cls)=>`<div class="slot ${cls}">${svg}<span class="cap">${cap}</span></div>`;
const setPage=({file,title,head,kick,glyph,in1,in2,st1,st2,rackcap,slots,last,info,cta='Зарахувати підхід'})=>write(S,file,PAGE(title,`${status}${head}
<div class="kick a" style="top:104px">${kick}</div>
<div class="a glyphbox" style="top:124px;height:120px;align-items:center">${glyph}</div>
<div class="inp" style="left:16px;width:216px"><b>${in1[0]}</b><u>${in1[1]}</u></div>
<div class="inp" style="left:248px;width:126px"><b>${in2[0]}</b><u>${in2[1]}</u></div>
<div class="step" style="left:16px;width:216px"><a>${st1[0]}</a><small>${st1[1]}</small><a>${st1[2]}</a></div>
<div class="step" style="left:248px;width:126px"><a style="width:44px">${st2[0]}</a><small>${st2[1]}</small><a style="width:44px">${st2[2]}</a></div>
<div class="rackcap a">${rackcap}</div>
<div class="rack">${slots.join('')}</div>
<div class="lastl a">${last}</div>
<div class="info a"><span>${info[0]}</span><span>${info[1]}</span></div>
<div class="feel a"><a>Легко</a><a>Саме те</a><a>На межі</a></div>
<a class="cta big" style="top:676px">${checkIcon}${cta}</a>
<div class="tx"><a>Техніка</a><a>Замінити</a><a>Біль</a></div><i class="hi"></i>`));
const S64=(fn,v,o)=>fn(v,{W:64,H:36,...o});

// 2 set (barbell)
setPage({file:'set.html',title:'plates · Підхід',head:wheader('Back Squat',1),kick:'Підхід 3/5 · робочий',
  glyph:barbell(77.5,{W:358,H:120,live:[2],mat:true}),in1:[t(77.5),'кг'],in2:['5','повт'],st1:['−2,5','кг','+2,5'],st2:['−1','повт','+1'],
  rackcap:'кг на штанзі',slots:[slot(S64(barbell,20,{}),'20 × 8','warm'),slot(S64(barbell,50,{}),'50 × 5','warm'),slot(S64(barbell,77.5,{}),'77,5 × 5','live'),slot(S64(barbell,77.5,{state:'pending'}),'77,5 × 5','pend'),slot(S64(barbell,77.5,{state:'pending'}),'77,5 × 5','pend')],
  last:'Минулого разу 75 × 5 · рекорд 80 × 3',info:['На кожну сторону','25 + 2,5 + 1,25']});
// 2b pull-up (bodyweight)
setPage({file:'set-pullup.html',title:'plates · Підтягування',head:wheader('Pull-up',3,'31:05'),kick:'Підхід 2/4 · робочий',
  glyph:bodyweight(8,{W:358,H:120,live:7,mat:true}),in1:['8','повт'],in2:['+0','кг'],st1:['−1','повт','+1'],st2:['−','кг','+'],
  rackcap:'повтори · вага тіла',slots:[slot(S64(bodyweight,8,{}),'× 8',''),slot(S64(bodyweight,8,{}),'× 8','live'),slot(S64(bodyweight,8,{state:'pending'}),'× 8','pend'),slot(S64(bodyweight,8,{state:'pending'}),'× 8','pend')],
  last:'Минулого разу 7 · рекорд 10',info:['До рекорду','ще 2 повтори']});
// 2c leg press (pin-stack)
setPage({file:'set-legpress.html',title:'plates · Жим ногами',head:wheader('Leg Press',2,'24:10'),kick:'Підхід 2/3 · робочий',
  glyph:stack(9,{W:358,H:120,live:8,mat:true}),in1:['90','кг'],in2:['12','повт'],st1:['−10','кг','+10'],st2:['−1','повт','+1'],
  rackcap:'кг у стеку',slots:[slot(S64(stack,5,{}),'50 × 12','warm'),slot(S64(stack,9,{}),'90 × 12',''),slot(S64(stack,9,{}),'90 × 12','live'),slot(S64(stack,9,{state:'pending'}),'90 × 12','pend')],
  last:'Минулого разу 80 × 12 · рекорд 100 × 8',info:['Штифт','блок 9 із 12']});
// 2d dumbbell
setPage({file:'set-dumbbell.html',title:'plates · Гантелі',head:wheader('DB Bench',4,'38:20'),kick:'Підхід 1/3 · робочий',
  glyph:dumbbell(22.5,{W:358,H:120,live:true,mat:true}),in1:[t(22.5),'кг'],in2:['10','повт'],st1:['−2,5','кг','+2,5'],st2:['−1','повт','+1'],
  rackcap:'кг у кожній руці',slots:[slot(S64(dumbbell,12.5,{}),'12,5 × 10','warm'),slot(S64(dumbbell,22.5,{}),'22,5 × 10','live'),slot(S64(dumbbell,22.5,{state:'pending'}),'22,5 × 10','pend'),slot(S64(dumbbell,22.5,{state:'pending'}),'22,5 × 10','pend')],
  last:'Минулого разу 20 × 10 · рекорд 22,5 × 8',info:['Пара','2 × 22,5 кг']});
// 2e timed (plank)
setPage({file:'set-plank.html',title:'plates · Планка',head:wheader('Plank',5,'44:52'),kick:'Підхід 2/3 · утримання',
  glyph:timed(45,{W:120,H:120,live:40,mat:true}),in1:['0:45',''],in2:['+0','кг'],st1:['−5','сек','+5'],st2:['−','кг','+'],
  rackcap:'секунди утримання',slots:[slot(S64(timed,40,{}),'0:40',''),slot(S64(timed,45,{}),'0:45','live'),slot(S64(timed,45,{state:'pending'}),'0:45','pend')],
  last:'Минулого разу 0:40 · рекорд 1:10',info:['Відлік','3 · 2 · 1 і погнали'],cta:'Почати відлік'});

// ---------- 3 rest ----------
const R=179,RUB=28,rc=R-RUB/2,arcR=R-2;
const arcLen=2*Math.PI*arcR*.4;
const rim='ПАУЗА · 2:00 · '.repeat(6);
const ticks=(()=>{let s='';for(let i=0;i<120;i++){const a=i/120*2*Math.PI,ro=R-RUB+1,ri=ro-(i%10?3:6);s+=`<line x1="${r2(179+Math.sin(a)*ri)}" y1="${r2(179-Math.cos(a)*ri)}" x2="${r2(179+Math.sin(a)*ro)}" y2="${r2(179-Math.cos(a)*ro)}" stroke="var(--text)" stroke-opacity="${i%10?.1:.22}" stroke-width="1"/>`}return s})();
write(S,'rest.html',PAGE('plates · Пауза',`${status}${wheader('Back Squat',1)}
<svg class="dial" viewBox="0 0 358 358" aria-hidden="true" style="overflow:visible">
<circle cx="179" cy="179" r="${R+18}" fill="url(#gGlow)" opacity=".5"/>
<circle cx="179" cy="179" r="${rc}" fill="none" stroke="var(--rubber)" stroke-width="${RUB}"/>
<circle cx="179" cy="179" r="${rc}" fill="none" stroke="url(#gRub)" stroke-opacity=".55" stroke-width="${RUB}"/>
<circle cx="179" cy="179" r="${R-1}" fill="none" stroke="var(--rim)" stroke-width="2"/>
<circle cx="179" cy="179" r="${R-RUB+.5}" fill="none" stroke="var(--plate-edge)" stroke-width="1"/>
<path id="tp" d="M179 179m-${rc} 0a${rc} ${rc} 0 1 1 ${2*rc} 0a${rc} ${rc} 0 1 1 -${2*rc} 0" fill="none"/>
<text font-family="Golos Text" font-weight="600" font-size="10" fill="var(--rim-ink)" fill-opacity=".22" letter-spacing="2.2" dominant-baseline="central"><textPath href="#tp" startOffset="0" textLength="${r2(2*Math.PI*rc-6)}" lengthAdjust="spacing">${rim}</textPath></text>
<circle cx="179" cy="179" r="${R-RUB-1}" fill="url(#gHub)"/>
${ticks}
<circle cx="179" cy="179" r="${R-RUB-1}" fill="none" stroke="url(#gSteel)" stroke-width="2.5"/>
<circle cx="179" cy="179" r="${arcR}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" stroke-dasharray="${r2(arcLen)} 3000" transform="rotate(-90 179 179)"/>
<circle cx="${r2(179+Math.sin(.4*2*Math.PI)*arcR)}" cy="${r2(179-Math.cos(.4*2*Math.PI)*arcR)}" r="5" fill="var(--accent)" stroke="var(--bg)" stroke-width="2"/>
</svg>
<div class="clock num">0:48</div>
<div class="meta a" style="top:486px;text-align:center">Минуло 1:12 · пауза 2:00</div>
<div class="seg3"><a class="n">−15</a><a>Пропустити</a><a class="n">+15</a></div>
<div class="hd a" style="top:606px">Далі</div>
<div class="a" style="top:626px;height:60px;display:flex;align-items:center;gap:16px">${barbell(77.5,{W:64,H:36,state:'pending'})}<div><div style="font:600 17px/22px 'Golos Text'">Підхід 4 · ${t(77.5)} × 5</div><div class="meta" style="font-size:13px;line-height:18px">Минулого разу 75 × 5. Сьогодні більше</div></div></div>
<a class="cta alt" style="top:712px">Почати підхід</a><i class="hi"></i>`).replace('</style>','</style>'));

// ---------- 4 stats ----------
const W8=[65,67.5,67.5,70,72.5,75,77.5,80],LB=['5 жов','12','19','26','2 лис','9','16','23'];
const X0=70,P=40,CW=24,BASE=372; // col x = X0+i*P (relative to page)
let wall=`<line x1="16" x2="374" y1="${BASE+.5}" y2="${BASE+.5}" stroke="var(--line-2)"/>`;
W8.forEach((kg,i)=>{const n=Math.round((kg-60)/2.5),x=X0+i*P,pr=i===7;
  const top=BASE-n*8+2;
  wall+=`<rect x="${x+CW/2-1}" y="${top-8}" width="2" height="${BASE-top+8}" rx="1" fill="url(#gSteelH)" opacity="${pr?1:.8}"/>`;
  for(let k=0;k<n;k++){const y=BASE-(k+1)*8+2,isTop=k===n-1;
    const acc=pr&&isTop;
    wall+=`<g style="opacity:${acc||pr?1:'var(--wall-o)'}"><rect x="${x}" y="${y}" width="${CW}" height="6" rx="1.5" fill="${acc?'url(#gAcc)':'url(#gWall)'}"/><rect x="${x+2}" y="${y}" width="${CW-4}" height="1" fill="#fff" opacity="${acc?.35:.18}"/></g>`}
});
const TON=[6.5,7,7.5,8.5,8,9,9.5,10],TB=590;
let tons='';
TON.forEach((v,i)=>{const x=X0+i*P-2,n=Math.floor(v),half=v-n>.01;
  for(let k=0;k<n;k++){const y=TB-(k+1)*7+1;tons+=`<rect x="${x}" y="${y}" width="28" height="5" rx="1.2" fill="url(#gWall)" style="opacity:var(--wall-o)"/>`}
  if(half){const y=TB-n*7-2.5;tons+=`<rect x="${x}" y="${y-1}" width="28" height="2.5" rx="1" fill="url(#gWall)" style="opacity:var(--wall-o)"/>`}
});
const prTop=BASE-8*8+2;
const shareIc=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>`;
write(S,'stats.html',PAGE('plates · Прогрес',`${status}
<div class="h-large a" style="top:62px">Прогрес</div>
<div class="sc"><a class="on"><span>Сила</span></a><a><span>Обсяг</span></a><a><span>Історія</span></a></div>
<div class="a" style="top:178px;display:flex;align-items:center;gap:6px;height:44px;font:600 22px 'Golos Text'">Back Squat<svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 5l5 5 5-5" fill="none" stroke="var(--text-3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
<div class="a row2" style="top:222px"><span class="stat">+15<small>кг</small></span><span class="meta">за 8 тижнів · 65 → 80</span></div>
<svg style="position:absolute;left:0;top:0" width="390" height="844" viewBox="0 0 390 844" aria-hidden="true">${wall}${tons}<line x1="16" x2="374" y1="${TB+.5}" y2="${TB+.5}" stroke="var(--line-2)"/></svg>
<span style="position:absolute;left:16px;top:${BASE-16}px;font:500 12px/16px 'Golos Text';color:var(--text-2)">60</span>
${LB.map((l,i)=>`<span style="position:absolute;top:${BASE+8}px;left:${X0+i*P+CW/2-20}px;width:40px;text-align:center;font:${i===7?600:500} 12px/16px 'Golos Text';color:${i===7?'var(--text)':'var(--text-2)'};white-space:nowrap">${l}</span>`).join('')}
<span class="num" style="position:absolute;top:${prTop-8-24}px;left:${X0+7*P+CW/2-20}px;width:40px;text-align:center;font:700 17px/20px 'Science Gothic';font-variation-settings:'wdth' 125;color:var(--text)">80</span>
<div class="prc"><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="url(#gGlow)"/><circle cx="20" cy="20" r="14" fill="url(#gAcc)"/><circle cx="20" cy="20" r="12" fill="none" stroke="#fff" stroke-opacity=".25"/><circle cx="20" cy="20" r="4.2" fill="var(--surface)"/></svg><div class="tx2"><small>НОВИЙ РЕКОРД</small><b>80 кг × 3</b></div><a class="sh">${shareIc}Похвалитися</a></div>
<div class="a row2" style="top:500px"><span class="hd">Тоннаж за тиждень</span></div>
<span style="position:absolute;left:${X0+7*P+CW/2-22}px;width:44px;top:${TB-70-20}px;text-align:center;font:600 12px/16px 'Golos Text';white-space:nowrap">10 т</span>
<div class="hd a" style="top:608px">Рекорди</div>
<div class="a recs" style="top:628px">
<div class="rr">${barbell(60,{W:28,H:12})}Bench Press<span>60 × 5 · 21 лис</span></div>
<div class="rr">${barbell(110,{W:28,H:12})}Deadlift<span>110 × 3 · 14 лис</span></div>
<div class="rr" style="border-bottom:1px solid var(--line)">${barbell(40,{W:28,H:12})}Overhead Press<span>40 × 5 · 7 лис</span></div></div>
${tabbar('prog')}`));

// ---------- 5 list ----------
const inv=[25,20,15,10,5,2.5,1.25],dia={25:20,20:20,15:20,10:20,5:14,2.5:11,1.25:8};
const invHtml=inv.map(k=>`<span class="${k===15?'miss':''}">${front(dia[k],k===15?null:'var(--text-2)',.3,'var(--text-3)')}${t(k)}</span>`).join('');
const row=(l,v,{c=true,end=false}={})=>`<div class="lrow${end?' end':''}"><span>${l}</span><span class="v">${v}${c?chev:''}</span></div>`;
write(S,'list.html',PAGE('plates · Налаштування',`${status}
<a class="back">${backIcon}<span>Профіль</span></a>
<div class="h-large a" style="top:104px">Налаштування</div>
<div class="a" style="top:142px">
<div class="sec">Графік</div>
${row('Днів на тиждень','3')}${row('Дні','Пн · Ср · Пт')}${row('Спліт','Тяга · Жим · Ноги',{end:true})}
<div class="sec">Зал</div>
${row('Місце','Зал')}${row('Обладнання','Усе доступне')}<div class="lrow end" style="height:56px"><span>Диски</span><span class="v"><span class="inv">${invHtml}</span>${chev}</span></div>
<div class="sec">Пауза</div>
${row('Тривалість','2:00')}<div class="lrow end"><span>Вібрація</span><i class="tg on"></i></div>
<div class="sec">Вигляд</div>
${row('Тема','Системна',{end:true})}
</div><i class="hi"></i>`));

// ---------- 6 glyph family sheet ----------
const fam=(top,name,note,M,ss)=>`<div class="fam" style="top:${top}px"><div class="fh"><b>${name}</b><span>${note}</span></div><div class="row"><div class="m">${M}</div><div class="ss">${ss.map(([g,c])=>`<div class="s">${g}<span>${c}</span></div>`).join('')}</div></div></div>`;
write(S,'glyphs.html',PAGE('plates · Гліфи',`${status}
<a class="back">${backIcon}<span>Вправи</span></a>
<div class="h-large a" style="top:104px">Гліфи</div>
<div class="meta a" style="top:146px">Одна мова для кожного снаряда</div>
${fam(186,'Штанга','диски на кожну сторону',barbell(77.5,{W:136,H:52,mat:true,live:[1,2]}),[[S64(barbell,77.5,{}),'готово'],[S64(barbell,50,{state:'warm'}),'розминка'],[S64(barbell,77.5,{state:'pending'}),'далі']])}
${fam(310,'Гантелі','ручка й пара дисків',dumbbell(22.5,{W:136,H:52,mat:true,live:true}),[[S64(dumbbell,22.5,{}),'готово'],[S64(dumbbell,12.5,{state:'warm'}),'розминка'],[S64(dumbbell,22.5,{state:'pending'}),'далі']])}
${fam(434,'Блок','штифт у вибраному блоці',stack(9,{W:136,H:52,mat:false,live:8}).replace('width="136" height="52"','width="136" height="52"'),[[S64(stack,9,{}),'готово'],[S64(stack,5,{state:'warm'}),'розминка'],[S64(stack,9,{state:'pending'}),'далі']])}
${fam(558,'Вага тіла','перекладина, повтори рисками',bodyweight(8,{W:136,H:52,mat:false,live:7}),[[S64(bodyweight,8,{}),'готово'],[S64(bodyweight,5,{state:'warm'}),'розминка'],[S64(bodyweight,8,{state:'pending'}),'далі']])}
${fam(682,'Час','міні-диск паузи',timed(45,{W:52,H:52,mat:false,live:40}),[[S64(timed,45,{}),'готово'],[S64(timed,30,{state:'warm'}),'розминка'],[S64(timed,45,{state:'pending'}),'далі']])}
<i class="hi"></i>`));
console.log('plates r3b ok');
