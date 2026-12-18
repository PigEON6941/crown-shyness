'use strict';
(() => {
  // Only labelled distances are exported. The pair IDs and species are from
  // Table 1 of the physics report. Matching by value is tentative.
  const pairs = [
    {id:'P1', species:['Chinese pistache','黄连木'], upward:'tree-2', ground:'ground'},
    {id:'P2', species:['Camphor','香樟'], upward:'tree-1'}
  ];
  const distances = new Map(window.FIELD.distances.map(d => [d.key,d]));
  const $ = id => document.getElementById(id);
  const set = (id,value) => { $(id).textContent=value; };
  const expandIcon = '<svg class="icon" aria-hidden="true"><use href="#expand"/></svg>';
  let zh = false, motion = 'together';
  const t = (en,cn) => zh ? cn : en;
  function measurementCard(pair,display){
    const card = document.createElement('article');
    const upward = distances.get(pair.upward);
    const ground = distances.get(pair.ground);
    const title = t(...pair.species);
    const source = window.FIELD_FILES[upward.key] || 'assets/'+upward.key+'.jpg';
    const label = t('Upward line','向上测距');
    const groundLabel = t('Ground line','地面测距');
    const caption = t('The number matches the report entry. The photograph itself has no pair ID.','读数与报告中的记录相符。照片本身没有树对编号。');
    const open = rec => display(rec.key,rec.metres+' m',t(...rec.label)+t('. ','。')+caption);
    card.className = 'pair-photo';
    card.id = 'measure-'+pair.id;
    card.innerHTML = '<h3><span>'+pair.id+'</span>'+title+'</h3>'+
      '<button type="button" class="upward"><img src="'+source+'" alt=""><span class="read-label">'+label+'<b>'+upward.metres+' m</b></span>'+expandIcon+'</button>';
    card.querySelector('button').onclick = () => open(upward);
    const row = document.createElement(ground?'button':'div');
    row.className = 'ground-line';
    row.innerHTML = '<span>'+groundLabel+'</span><b>'+(ground ? ground.metres+' m' : t('No photograph','无测距照片'))+'</b>';
    if(ground){
      row.type='button';
      row.insertAdjacentHTML('beforeend',expandIcon);
      row.onclick=()=>open(ground);
    }
    card.append(row);
    return card;
  }

  // The SVG positions are drawing coordinates only, with no physical scale.
  const controls=[...document.querySelectorAll('#motion-switch button')];
  function setMotion(state){
    motion=state;
    for(const el of controls)el.setAttribute('aria-pressed',String(el.dataset.motion===state));
    const rest=state==='rest', together=state==='together';
    const x1=rest?220:together?168:264;
    const x2=rest?360:together?308:316;
    $('tip-left').setAttribute('transform','translate('+x1+' 0)');
    $('tip-right').setAttribute('transform','translate('+x2+' 0) scale(-1 1)');
    $('measure-line').setAttribute('d','M'+x1+' 98V13M'+x2+' 98V13M'+x1+' 20H'+x2);
    $('model-width').setAttribute('x',(x1+x2)/2);
    set('model-width',rest?'w':together?'d = w':'d < w');
    set('model-math',rest?t('Starting gap','初始间距'):together?t('Same separation','间距不变'):t('Smaller separation','间距缩小'));
    set('model-comment',rest?t('The dashed lines mark the initial positions of the two tips.','两条虚线标记左右枝梢的起始位置。'):
      together?t('Both tips move the same distance to the left. Their relative position stays the same.','两个枝梢向左移动相同的距离，彼此之间的距离不变。'):
      t('The left tip moves right and the right tip moves left. The gap shrinks by the sum of those distances.','左侧枝梢向右，右侧枝梢向左。间距缩小的量等于两端移动的距离之和。'));
  }
  controls.forEach(el=>el.onclick=()=>setMotion(el.dataset.motion));

  $('pair-csv').onclick=()=>{
    const header='report_pair,reported_species,upward_line_label_m,upward_image,ground_line_label_m,ground_image,pair_assignment';
    const rows=pairs.map(p=>[p.id,p.species[0],distances.get(p.upward).metres,p.upward+'.jpg',
      p.ground?distances.get(p.ground).metres:'',p.ground?p.ground+'.jpg':'','tentative_match_by_value'].join(','));
    const href=URL.createObjectURL(new Blob([header+'\r\n'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=href;a.download='crown-pairs.csv';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(href),15000);
  };
  window.renderPhysics=(useChinese,display)=>{
    zh=useChinese;
    $('pair-chart').replaceChildren(...pairs.map(p=>measurementCard(p,display)));
    setMotion(motion);
  };
})();
