'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const data = window.FIELD;
  const asset = name => window.FIELD_FILES[name] || 'assets/' + name + '.jpg';
  let chinese = false, selected = 0, samples = [];
  const translate = (en, zh) => chinese ? zh : en;
  const local = pair => pair[Number(chinese)];
  const number = n => n.toLocaleString('en-US');
  const strings = all('[data-zh]').map(el => [el,el.textContent,el.dataset.zh]);
  const labels = all('[data-za]').map(el => [el,el.getAttribute('aria-label'),el.dataset.za]);
  const set = (id, value) => { $(id).textContent = value; };
  const press = (element,value) => element.setAttribute('aria-pressed',String(value));
  const expand = (element,value) => element.setAttribute('aria-expanded',String(value));
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
  all('img[data-file]').forEach(img => { img.src = asset(img.dataset.file); });

  // Navigation, keyboard controls and the field note.
  const mast = $('mast');
  const links = all('#nav a');
  const sections = links.map(a => $(a.hash.slice(1)));
  const showMenu = open => {
    mast.classList.toggle('open',open);
    expand($('menu'),open);
  };
  function showNote(open) {
    $('note').hidden = !open;
    expand($('note-toggle'),open);
  }
  function updateNav(){
    mast.classList.toggle('solid',window.scrollY > 36);
    const end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
    const current = end ? links.length - 1 : Math.max(0,sections.filter(s => s.getBoundingClientRect().top < window.innerHeight * .32).length - 1);
    links.forEach((a,i) => i === current ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  $('menu').onclick = () => showMenu(!mast.classList.contains('open'));
  $('note-toggle').onclick = () => showNote($('note').hidden);
  $('note-close').onclick = () => { showNote(false); $('note-toggle').focus(); };
  document.addEventListener('click', e => {
    if(!e.target.closest('#menu')) showMenu(false);
    if(!e.target.closest('#annot')) showNote(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key !== 'Escape' || $('viewer').open) return;
    if(mast.classList.contains('open')) { showMenu(false); $('menu').focus(); }
    if(!$('note').hidden){ showNote(false); $('note-toggle').focus(); }
  });
  window.addEventListener('scroll',updateNav,{passive:true});
  window.addEventListener('resize',()=>{if(innerWidth>900)showMenu(false);updateNav();placeNote();});
  function placeNote(){
    // On wide screens, anchor the marker to the actual gap in each cropped photograph.
    const img = $(selected ? 'cover-b' : 'cover-a');
    const pos = $('annot');
    pos.style.left = pos.style.top = '';
    if(!img.naturalWidth) return;
    const w = img.clientWidth, h = img.clientHeight;
    const fit = Math.max(w/img.naturalWidth,h/img.naturalHeight);
    const [xOff, yOff] = getComputedStyle(img).objectPosition.split(' ').map(str=>parseFloat(str)/100);
    const dw=img.naturalWidth*fit, dh=img.naturalHeight*fit;
    const mobile = window.innerWidth<=760;
    const [x,y]=selected ? [0.635,.48] : [.52,.516];
    if(mobile){
      const targetX = selected ? .635 : .518;
      const targetY = selected ? .48 : .212;
      const px = (w-dw)*xOff + targetX*dw, py = img.offsetTop+(h-dh)*yOff+targetY*dh;
      pos.style.left = Math.max(165,Math.min(innerWidth-28,px))+'px';
      pos.style.top = Math.max(135,Math.min(0.235*$('overview').clientHeight,py))+'px';
    }else{
      pos.style.left = Math.min(innerWidth-245, (w-dw)*xOff + x*dw)+'px';
      pos.style.top = ((h-dh)*yOff + y*dh)+'px';
    }
    const note = $('note');
    const anchor = pos.getBoundingClientRect().left;
    const width = Math.min(340,innerWidth*.86);
    note.style.width = width+'px';
    note.style.left = Math.min(Math.max(-anchor+16,-100),innerWidth-anchor-width-16)+'px';
    note.style.right='auto';
  }
  function select(index){
    selected = index;
    const rec=data.photos[index];
    all('[data-photo]').forEach(b=>press(b,b.dataset.photo === (selected?'b':'a')));
    $('cover-a').classList.toggle('visible',!selected);
    $('cover-b').classList.toggle('visible',!!selected);
    if($('original').src !== asset(rec.key)) $('original').src = asset(rec.key);
    $('original').alt=local(rec.text);
    set('photo-caption',local(rec.text));
    showNote(false);
    placeNote();
    updateLab();
  }
  all('[data-photo]').forEach(b=>b.onclick=()=>select(b.dataset.photo==='b'?1:0));

  // Full-resolution computation. A reverse cumulative histogram gives every threshold
  // in a single pass. Only the selected mask is repainted when the slider moves.
  // For each pixel find the highest threshold at which a bright four-neighbour
  // path to the chosen seed exists. Start with the brightest available paths.
  // A bucket holds pixels whose best path has that minimum grey value.
  // The first discovery is optimal: future parents can only have lower levels.
  function connectedMap(grey,w,seed){
    const n=grey.length, levels=new Uint8Array(n), next=new Int32Array(n);
    const heads=new Int32Array(256).fill(-1), counts=new Uint32Array(256);
    next.fill(-2);
    function enqueue(j,limit){
      const k=Math.min(grey[j],limit);
      next[j]=heads[k]; heads[k]=j; levels[j]=k;
      counts[k]++;
    }
    enqueue(seed[1]*w+seed[0],255);
    for(let k=255;k>=0;k--){
      while(heads[k]!==-1){
        const i=heads[k], x=i%w;
        heads[k]=next[i];
        if(x>0 && next[i-1]===-2)enqueue(i-1,k);
        if(x<w-1 && next[i+1]===-2)enqueue(i+1,k);
        if(i>=w && next[i-w]===-2)enqueue(i-w,k);
        if(i+w<n && next[i+w]===-2)enqueue(i+w,k);
      }
      if(k<255)counts[k]+=counts[k+1];
    }
    return {levels,counts,seed};
  }
  function analyse(img,index){
    const w=img.naturalWidth,h=img.naturalHeight;
    const scratch=document.createElement('canvas');
    scratch.width=w; scratch.height=h;
    const ctx=scratch.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const rgba=ctx.getImageData(0,0,w,h).data;
    const grey=new Uint8Array(w*h), counts=new Uint32Array(256);
    for(let i=0,j=0;i<grey.length;i++,j+=4){
      const value=Math.round(.299*rgba[j]+.587*rgba[j+1]+.114*rgba[j+2]);
      grey[i]=value;
      counts[value]++;
    }
    for(let i=254;i>=0;i--)counts[i]+=counts[i+1];
    scratch.width=0;
    return {w,h,grey,counts,connected:connectedMap(grey,w,index?[812,819]:[665,880])};
  }
  const mask=$('mask'), painter=mask.getContext('2d');
  let pixels, frame;
  function paint(){
    const {w,h,grey,connected}=samples[selected];
    const source=$('connected').checked ? connected.levels : grey;
    const threshold=Number($('threshold').value);
    if(!pixels || w!==mask.width || h!==mask.height){
      mask.width=w; mask.height=h;
      pixels=painter.createImageData(w,h);
    }
    const rgba=pixels.data;
    for(let i=0,j=0;i<grey.length;i++,j+=4){
      const sky=source[i]>=threshold;
      rgba[j]=sky?215:19; rgba[j+1]=sky?243:49; rgba[j+2]=sky?161:34; rgba[j+3]=255;
    }
    painter.putImageData(pixels,0,0);
  }
  function percent(sample,t,connected=false){
    return ((connected?sample.connected:sample).counts[t]*100 / sample.grey.length).toFixed(2)+'%';
  }
  function divider(){
    $('compare').style.setProperty('--split',$('divider').value+'%');
    $('divider').setAttribute('aria-valuetext',$('divider').value+translate('% original','% 原图'));
    $('compare').classList.toggle('near-start',$('divider').value<22);
    $('compare').classList.toggle('near-end',$('divider').value>78);
  }
  function updateLab(){
    const t=Number($('threshold').value);
    set('t',t);
    if(!samples.length)return;
    const current=samples[selected];
    const connected=$('connected').checked;
    const measured=connected?current.connected:current;
    const seed=current.connected.seed;
    $('seed').hidden=!connected;
    $('seed').style.left=(seed[0]+.5)/current.w*100+'%';
    $('seed').style.top=(seed[1]+.5)/current.h*100+'%';
    set('metric',connected?translate('connected area','连通区域占比'):translate('bright pixels','亮像素占比'));
    set('ratio',percent(current,t,connected));
    set('count',number(measured.counts[t])+' / '+ number(current.grey.length)+translate(' pixels',' 个像素'));
    for(const [i,letter] of ['a','b'].entries()){
      const val=percent(samples[i],t,connected);
      $('bar-'+letter).style.width=val;
      set('score-'+letter,val);
    }
    let insight=translate('Look at the left side of photo B. The program also counts sky between sparse branches. A higher percentage alone cannot establish a wider gap between trees.','看照片 B 左侧。程序把稀疏枝条之间的天空也算了进去。仅凭亮像素占比更高，无法断定两棵树之间的缝隙更宽。');
    if(t<65)insight=translate('At a low threshold, even some of the leaves pass the brightness test. Watch the green mask spread across the canopy.','阈值较低，部分叶片也达到了亮度要求。观察浅绿色区域如何延伸到树冠内部。');
    if(t>205)insight=translate('At a high threshold, even parts of the sky may be left out. Slide the divider across the brightest opening to check.','阈值较高，部分天空也可能被排除。把分界线拖过最明亮的缝隙，对照原图检查。');
    if(connected){
      insight=translate('Only bright pixels linked to the orange marker count. A single dark twig can split the opening. Try thresholds of 100 and 128 on photo B.','程序只计入与橙色标记点相连的亮像素。一根暗色细枝就能分隔亮区。切到照片 B，试试阈值 100 和 128。');
      if(!measured.counts[t])insight=translate('The marked pixel is darker than this threshold. Lower it to bring the opening back.','标记点低于当前阈值。调低阈值就能重新看到连通区域。');
    }
    set('insight',insight);
    const [a,b]=samples;
    const allA=percent(a,128),allB=percent(b,128),gapA=percent(a,128,true),gapB=percent(b,128,true);
    set('connection-test',translate('In B, the connected area drops from '+percent(b,100,true)+' at 100 to '+gapB+' at 128. As the threshold rises, thin links between bright areas disappear. The result depends on the threshold and the chosen starting point.','照片 B 中，阈值从 100 增加到 128，连通区域占比从 '+percent(b,100,true)+' 降到 '+gapB+'。阈值升高时，连接两片亮区的狭窄通道可能断开。因此结果既取决于阈值，也取决于起点。'));
    set('result-text',translate('At a threshold of 128, B has a larger share of bright pixels than A ('+allB+' versus '+allA+'). When we count only the opening connected to each marked point, A comes out ahead ('+gapA+' versus '+gapB+'). The ranking depends on what we count. Neither measure tells us the gap width in metres.','阈值为 128 时，照片 B 的亮像素占比为 '+allB+'，高于 A 的 '+allA+'。只统计与标记点相连的亮区，A 占 '+gapA+'，反而高于 B 的 '+gapB+'。统计范围改变，结果的排序也会改变。两种占比都不能直接换算成以米为单位的缝宽。'));
    set('sensitivity',translate('Raising T from 100 to 160 changes A from '+percent(a,100)+' to '+percent(a,160)+' and B from '+percent(b,100)+' to '+percent(b,160)+'. B has more bright pixels at both settings.','将阈值从 100 提高到 160，照片 A 的亮像素占比从 '+percent(a,100)+' 变为 '+percent(a,160)+'，照片 B 从 '+percent(b,100)+' 变为 '+percent(b,160)+'。两次都是 B 更高。'));
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(paint);
  }
  $('divider').oninput=divider;
  $('connected').onchange=()=>{
    if($('connected').checked && +$('divider').value>40){$('divider').value=26;divider();}
    set('status','');updateLab();
  };
  $('threshold').oninput=()=>{set('status','');updateLab();};
  $('restart').onclick=()=>{
    $('threshold').value=128; $('divider').value=52; $('connected').checked=false;
    divider();select(0);set('status','');
  };
  $('csv').onclick=()=>{
    if(!samples.length)return;
    const rows=['photo,width_px,height_px,threshold_0_to_255,bright_pixels,total_pixels,bright_percent,seed_x,seed_y,connected_pixels,connected_percent,selected_threshold'];
    samples.forEach((s,i)=>{
      for(let t=0;t<=255;t++){
        rows.push([i?'B':'A',s.w,s.h,t,s.counts[t],s.grey.length,percent(s,t).slice(0,-1),...s.connected.seed,s.connected.counts[t],percent(s,t,true).slice(0,-1),Number(t===+$('threshold').value)].join(','));
      }
    });
    const csv=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=csv; a.download='canopy-thresholds.csv';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(csv),15000);
    set('status',translate('CSV prepared for both photographs at all 256 thresholds.','CSV 已生成，包含两张照片在全部 256 个阈值下的结果。'));
  };
  // The viewer keeps the uncropped image accessible, including annotations and units.
  const viewer=$('viewer'), viewImg=$('view-img');
  function zoom(on){
    $('frame').classList.toggle('zoomed',on);
    press($('zoom'),on);
    if(on){
      const f=$('frame');
      f.scrollTop=(f.scrollHeight-f.clientHeight)/2;
      f.scrollLeft=(f.scrollWidth-f.clientWidth)/2;
    }
  }
  function display(key,title,description){
    viewImg.src=asset(key);viewImg.alt=description;
    set('view-title',title);set('view-text',description);
    zoom(false); viewer.showModal();
  }
  $('zoom').onclick=viewImg.onclick=()=>zoom(!$('frame').classList.contains('zoomed'));
  $('shut').onclick=()=>viewer.close();
  viewer.addEventListener('click',e=>{
    if(e.target!==viewer)return;
    const r=viewer.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();
  });
  $('full').onclick=$('enlarge').onclick=()=>{
    const photo=data.photos[selected];
    display(photo.key,local(photo.label),local(photo.text));
  };
  function record(key,label,description){
    const btn=document.createElement('button');
    btn.type='button';btn.className='record';
    const img=document.createElement('img');img.loading='lazy';img.src=asset(key);img.alt='';
    const span=document.createElement('span');span.textContent=label;
    btn.append(img,span);btn.onclick=()=>display(key,label,description);
    return btn;
  }
  function records(){
    $('light-records').replaceChildren(...data.light.map(k=>record('k'+k,k+' K',translate('LM-3000 in colour temperature mode. The tree and measurement position are unlabelled.','LM-3000 处于色温模式。截图中没有标出树种和测点。'))));
    $('distance-records').replaceChildren(...data.distances.map(r=>record(r.key,r.metres+' m',local(r.label)+translate('. Both endpoints need verification.','。起止点有待核实。'))));
    $('wind-records').replaceChildren(...data.wind.map((r,i)=>{
      const btn=document.createElement('button');
      btn.className='wind-row';btn.type='button';
      const bar=v=>'<span class="wind-bar"><i style="width:'+v/45*100+'%"></i>'+v+'</span>';
      btn.innerHTML='<span>'+r.time+'<small>'+r.seconds+' s</small></span><span>'+bar(r.mean)+bar(r.peak)+'</span>'+icon('expand');
      const summary=translate('Mean '+r.mean+' km/h, peak '+r.peak+' km/h (B'+r.force+'). ','平均 '+r.mean+' km/h，最大阵风 '+r.peak+' km/h（B'+r.force+'）。');
      btn.setAttribute('aria-label',r.time+' · '+r.seconds+' s · '+summary);
      const dial=r.dial?translate('Dial ','表盘显示 ')+r.dial+' km/h, '+r.direction:translate('Dial and direction unavailable.','无实时表盘及方向读数。');
      btn.onclick=()=>display('wind-'+(i+1),r.time+' · '+r.seconds+' s',summary+dial+(r.pressure?' · '+r.pressure+' hPa':''));
      return btn;
    }));
    $('roster').replaceChildren(...data.roster.map(([name,...keys])=>{
      const li=document.createElement('li'), b=document.createElement('b'), span=document.createElement('span');
      b.textContent=translate('Member ','成员 ')+name; span.textContent=keys.map(k=>local(data.subjects[k])).join(translate(', ','、'));
      li.append(b,span);return li;
    }));
  }
  const tabs=all('[role=tab]');
  function activate(tab){
    tabs.forEach(el=>{
      const active=el===tab;
      el.setAttribute('aria-selected',String(active));
      el.tabIndex=active?0:-1;
      $(el.getAttribute('aria-controls')).hidden=!active;
    });
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>activate(tab);
    tab.onkeydown=e=>{
      const next={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[e.key];
      if(next==null)return;
      e.preventDefault();activate(tabs[next]);tabs[next].focus();
    };
  });
  function language(zh){
    chinese=zh; document.documentElement.lang=zh?'zh-CN':'en';
    document.title=translate('Crown Shyness · Canopy','树冠羞避 · Canopy');
    strings.forEach(([el,en,cn])=>{el.textContent=translate(en,cn);});
    labels.forEach(([el,en,cn])=>el.setAttribute('aria-label',translate(en,cn)));
    records();window.renderPhysics(zh,display);window.renderChemistry(zh);select(selected);divider();set('status','');updateNav();
  }
  $('language').onclick=()=>{
    const active=sections.find(s=>s.getBoundingClientRect().bottom>mast.clientHeight+1);
    const top=active?.getBoundingClientRect().top;
    language(!chinese);
    if(active && scrollY>0)window.scrollBy({top:active.getBoundingClientRect().top-top,behavior:'instant'});
  };
  language(new URLSearchParams(location.search).get('lang')==='zh');
  const inputs=[$('cover-a'),$('cover-b')];
  $('csv').disabled=true;
  Promise.all(inputs.map(img=>img.decode())).then(()=>{
    samples=inputs.map(analyse);
    $('csv').disabled=false;
    updateLab();placeNote();
  }).catch(()=>{
    set('status',translate('The photograph could not be processed. Reload the page to try again.','照片处理失败，请刷新页面再试。'));
  });
  document.fonts.ready.then(()=>{placeNote();updateNav();});
})();
