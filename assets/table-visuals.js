/* The stock drawing follows the game state; it never changes inventory. */
(function(root){
  'use strict';
  let lastAmount=null,lastGameId=null,lastHost=null,clearAnimation=null;
  const layouts={
    1:[[95,58,1.15,-7]],
    2:[[57,60,1.02,-18],[130,63,1.02,18]],
    3:[[93,43,.98,2],[53,75,.98,-20],[135,77,.98,17]],
    4:[[60,44,.92,-12],[125,44,.92,14],[49,79,.98,-21],[135,80,.98,17]],
    5:[[91,32,.91,0],[47,57,.93,-18],[137,59,.93,18],[73,88,.93,-10],[128,86,.93,15]],
    6:[[64,31,.88,-13],[126,37,.88,12],[39,68,.91,-23],[98,64,.91,1],[149,72,.91,23],[91,97,.91,-3]],
    7:[[92,24,.86,0],[50,47,.88,-17],[137,48,.88,18],[31,82,.91,-24],[91,75,.91,1],[154,82,.91,22],[91,103,.88,-5]],
    8:[[62,23,.85,-10],[124,28,.85,12],[42,53,.87,-18],[101,51,.87,1],[151,61,.87,22],[43,88,.9,-20],[104,86,.9,3],[145,101,.87,19]],
    9:[[88,17,.84,1],[46,35,.85,-17],[130,37,.85,17],[29,65,.88,-23],[88,61,.88,-2],[150,65,.88,22],[45,96,.89,-17],[105,93,.89,3],[154,100,.86,22]]
  };
  const bone='<path d="M29 28C17 18 6 32 17 41C5 51 16 66 29 56L68 34C80 44 94 31 83 21C91 9 73 5 67 18Z" fill="#edd1a5" stroke="#9c7151" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 31C19 24 13 30 18 35M33 31 64 22M33 51 68 30" fill="none" stroke="#fff2d5" stroke-width="3" stroke-linecap="round"/><path d="m33 54 36-21M23 51c-5 7-9 3-9-1" fill="none" stroke="#c79b70" stroke-width="2" stroke-linecap="round"/>';

  function piece(position,kind='',delay=0){
    const [x,y,scale,turn]=position;
    return '<g transform="translate('+x+' '+y+') scale('+scale+') rotate('+turn+' 50 40)"><g class="bone-stock-piece '+kind+'" style="--bone-delay:'+delay+'ms">'+bone+'</g></g>';
  }
  function drawing(amount,previous,animate){
    const visible=Math.min(9,amount),delta=previous===null?0:amount-previous;
    const incoming=animate&&delta>0?Math.min(visible,delta,4):0;
    const positions=layouts[visible]||[];
    const shapes=positions.map((p,i)=>piece(p,i>=positions.length-incoming?'is-arriving':'',(i-(positions.length-incoming))*45));
    if(animate&&delta<0){
      const old=layouts[Math.min(9,previous)]||[];
      old.slice(-Math.min(-delta,4)).forEach((p,i)=>shapes.push(piece(p,'is-leaving',i*35)));
    }
    return '<svg class="bone-stock-art" viewBox="0 0 280 180" aria-hidden="true" focusable="false"><ellipse cx="140" cy="159" rx="104" ry="12" fill="#8f795b" opacity=".09"/><ellipse cx="140" cy="119" rx="118" ry="38" fill="#dddcc8" stroke="#a7ae95" stroke-width="1.5"/><ellipse cx="140" cy="117" rx="105" ry="29" fill="#e8e6d3" stroke="#c7cbb6" stroke-width="1"/>'+shapes.join('')+'<path d="M22 119C24 157 256 157 258 119L253 139C247 174 33 174 27 139Z" fill="#d8ddc5" stroke="#a7ae95" stroke-width="1.5"/><path d="M29 126C69 151 212 151 252 126" fill="none" stroke="#f8f9ed" stroke-width="3" stroke-linecap="round"/><path d="M58 152C107 163 183 163 229 152" fill="none" stroke="#b4bea0" stroke-width="1.5" opacity=".75"/></svg>';
  }
  function render({bones,gameId=null,animate=true}={}){
    if(!Number.isSafeInteger(bones)||bones<0||!root.document)return;
    const art=root.document.getElementById('bonePoolArt'),number=root.document.getElementById('bonePoolN');
    const host=art?.closest('.bone-pool');
    if(!host||!number)return;
    if(host===lastHost&&gameId===lastGameId&&bones===lastAmount)return;
    const sameGame=host===lastHost&&lastAmount!==null&&gameId===lastGameId;
    const previous=sameGame?lastAmount:null,changed=sameGame&&bones!==previous;
    const animateChange=animate&&changed;
    if(clearAnimation!==null){root.clearTimeout(clearAnimation);clearAnimation=null;}
    host.classList.remove('is-changing');
    host.classList.toggle('has-large-stock',String(bones).length>5);
    host.dataset.boneStock=String(bones);
    art.innerHTML=drawing(bones,previous,animateChange);
    let delta=host.querySelector('.bone-pool-delta');
    if(!delta){delta=root.document.createElement('span');delta.className='bone-pool-delta';delta.setAttribute('aria-hidden','true');host.appendChild(delta);}
    if(animateChange){
      const change=bones-previous;
      delta.textContent=(change>0?'+':'−')+Math.abs(change);
      host.dataset.boneDirection=change>0?'gain':'spend';
      // Restart only this small visual transition after a real inventory change.
      void host.offsetWidth;
      host.classList.add('is-changing');
      clearAnimation=root.setTimeout(()=>{
        host.classList.remove('is-changing');
        delta.textContent='';
        host.querySelectorAll('.bone-stock-piece.is-leaving').forEach(p=>p.parentElement.remove());
        clearAnimation=null;
      },1100);
    }else{
      delta.textContent='';delete host.dataset.boneDirection;
    }
    lastAmount=bones;lastGameId=gameId;lastHost=host;
  }
  function reset(){
    if(clearAnimation!==null)root.clearTimeout(clearAnimation);
    if(lastHost){lastHost.classList.remove('is-changing');const delta=lastHost.querySelector('.bone-pool-delta');if(delta)delta.textContent='';}
    lastAmount=null;lastGameId=null;lastHost=null;clearAnimation=null;
  }
  root.PipTableVisuals=Object.freeze({render,reset});
})(globalThis);
