'use strict';
(() => {
  // The chemistry report, section 4. Keep the displayed precision of the source.
  // Each value is a zone summary. No individual plots or tree IDs are inferred.
  const groups = [
    ['Leaf litter', '枯落物'], ['Topsoil', '表土'], ['Living leaves', '活叶']
  ];
  const zones = [
    ['A', 'Gap', '间隙下'], ['B', 'Closed', '密接区'], ['C', 'Open', '林缘草地']
  ];
  const measures = [
    {key:'phenolics',g:0,label:['Total phenolics','总酚'],unit:'mg GAE/g',max:30,
      mean:['18.6','24.3','14.5'],sd:['0.6','0.7','0.6'],
      note:['The team used the Folin–Ciocalteu colour test at 765 nm. GAE expresses the response relative to gallic acid.','化学组用 Folin–Ciocalteu 法在 765 nm 处测定显色反应，以没食子酸当量（GAE）表示结果。']},
    {key:'conductivity',g:0,label:['Extract conductivity','浸提液电导率'],unit:'μS/cm',max:300,
      mean:['182','234','146'],sd:['5','5','6'],
      note:['The report describes a conductivity reading at 25 °C. Dissolved ions can carry current through the litter extract.','报告记录了 25 ℃ 下的电导率。落叶浸提液中的可溶性离子能够传导电流。']},
    {key:'tannins',g:0,label:['Condensed tannins','缩合单宁'],unit:'mg CE/g',max:10,
      mean:['6.20','8.34','4.46'],sd:['0.27','0.32','0.31'],
      note:['The vanillin colour test at 500 nm estimates tannins in catechin equivalents (CE).','报告采用香草醛显色法，在 500 nm 处读数，以儿茶素当量（CE）表示结果。']},
    {key:'extract_ph',g:0,label:['Extract pH','浸提液 pH'],unit:'pH',max:8,
      mean:['6.42','6.19','6.59'],sd:['0.06','0.05','0.06'],
      note:['The team used a 1 to 10 litter–water extract. A lower pH indicates a more acidic extract.','化学组按 1 比 10 的比例用水浸提落叶。pH 越低，浸提液酸性越强。']},
    {key:'ratio',g:0,label:['Phenolics / tannins','总酚与单宁比'],unit:'',max:4,
      mean:['3.0','2.9','3.3'],sd:null,
      note:['This is the report’s numerical ratio of two assays with different reference standards. It cannot identify individual phenolic compounds.','这是两种不同标准物质对应的显色测定值之比。仅凭这一比值，无法确定具体的酚类组成。']},
    {key:'soil_phenolics',g:1,label:['Soil phenolics','土壤总酚'],unit:'mg/kg',max:70,
      mean:['41.2','56.8','29.5'],sd:['2.1','2.6','1.8'],
      note:['The report gives total phenolics for the top 5 cm of soil. The soil values and litter values use different units.','报告列出表层 0–5 cm 土壤的总酚读数。土壤和枯落物总酚采用不同的计量单位。']},
    {key:'organic',g:1,label:['Organic matter','土壤有机质'],unit:'%',max:9,
      mean:['5.8','7.2','4.3'],sd:['0.3','0.3','0.3'],
      note:['The team estimated organic matter from the mass lost when heating soil to 550 °C.','化学组用土样加热至 550 ℃ 后的质量损失估算有机质含量。']},
    {key:'soil_ph',g:1,label:['Soil pH','土壤 pH'],unit:'pH',max:8,
      mean:['6.72','6.33','6.83'],sd:['0.06','0.05','0.06'],
      note:['The report gives pH for a soil–water mixture of one part soil to 2.5 parts water.','报告列出土壤与水按 1 比 2.5 混合后的 pH 值。']},
    {key:'leaf_rec',g:2,label:['Relative conductivity','叶片相对电导率'],unit:'%',max:35,
      mean:['21.2','28.3','17.5'],sd:['0.6','0.7','0.6'],
      note:['The team compared conductivity before and after heating the leaves. This ratio does not directly measure photosynthesis.','化学组比较叶片加热前后浸泡液的电导率。这一比值无法直接反映光合速率。']}
  ];
  const $ = id => document.getElementById(id);
  const picker = $('chem-metric');
  let lang = 0;
  const local = values => values[lang];
  const cell = (m,i) => m.mean[i] + (m.sd ? ' ± ' + m.sd[i] : '');

  // Small section drawings show the sampling positions. They are schematic.
  function scene(i) {
    const offset = i === 0 ? -13 : 2;
    const tree = '<path fill="currentColor" opacity=".35" d="M9 37C-2 35-2 24 6 20Q3 8 16 9Q23 -2 34 6Q45 1 48 12Q60 13 57 24Q66 32 56 37Q35 41 9 37Z"/>' +
      '<path stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" d="M27 56L27 31L17 17 M27 33L39 18 M27 40L44 28L51 27 M27 37L11 27 M21 23L12 20 M33 26L33 14"/>';
    return '<svg class="chem-sketch" viewBox="0 0 120 65" fill="none" aria-hidden="true">' +
      (i < 2 ? '<g transform="translate('+offset+' 0)">'+tree+'</g><g transform="translate('+(120-offset)+' 0) scale(-1 1)">'+tree+'</g>' :
        '<circle cx="60" cy="24" r="9" stroke="currentColor" stroke-width="1.35"/><path stroke="currentColor" stroke-linecap="round" d="M60 9V4 M60 39v5 M45 24h-5 M75 24h5 M49 13l-4-4 M71 13l4-4 M49 35l-4 4 M71 35l4 4"/>')+
      '<path stroke="currentColor" d="M1 56H119M11 56l-3-5M11 56v-8M11 56l5-4M40 56l-4-4M40 56l1-6M82 56l-2-7M82 56l5-4M103 56l-4-5M103 56l2-8M103 56l5-3"/><circle cx="60" cy="56" r="4.4" fill="#f8ca85"/></svg>';
  }

  function draw() {
    const m = measures.find(row => row.key === picker.value);
    const [a,b] = m.mean.map(Number);
    const ph = m.unit === 'pH', pct = m.unit === '%';
    const change = ph ? (a-b).toFixed(2) : pct || !m.sd ? (a-b).toFixed(1) : ((a-b)/b*100).toFixed(1);
    const suffix = ph ? ' pH' : pct ? local([' pp',' 个百分点']) : m.sd ? '%' : '';
    $('chem-delta').textContent = (change>0?'+':'−')+Math.abs(change).toFixed(ph?2:1)+suffix;
    const diff = pct ? ['Difference in percentage points between the gap and closed canopy (A − B).','间隙下与密接区的差值（A − B），单位为百分点。'] :
      ph || !m.sd ? ['Difference between the gap and closed canopy (A − B).','间隙下与密接区的差值（A − B）。'] :
      ['Difference beneath the gap relative to closed crowns (A compared with B).','间隙下（A）相对于密接区（B）的变化幅度，以 B 为基准。'];
    $('chem-reading').textContent = local(diff);
    $('chem-method').textContent = local(m.note);
    $('chem-name').textContent = local(m.label);
    $('chem-unit').textContent = m.unit === 'pH' ? '' : m.unit;
    $('chem-key').textContent = m.sd ? local(['Mean ± 1 SD across five plots per zone','每区 5 个样方的均值 ± 1 个标准差']) : local(['Reported ratios · No standard deviations supplied','报告所列比值 · 未提供标准差']);
    $('chem-zones').replaceChildren(...zones.map((z,i) => {
      const zone = document.createElement('div');
      zone.className = 'chem-zone';
      const height = Number(m.mean[i])*100/m.max;
      const spread = m.sd ? Number(m.sd[i])*100/m.max : 0;
      zone.innerHTML = '<div class="chem-stem" style="--mean:'+height+'%;--sd:'+spread+'%">' +
        '<div class="chem-bar"></div>' + (m.sd ? '<i class="chem-whisker" aria-hidden="true"></i>' : '') +
        '<span>'+m.mean[i]+(m.sd ? '<small> ± '+m.sd[i]+'</small>' : '')+'</span></div>' +
        scene(i)+'<b>'+z[0]+' · '+z[lang+1]+'</b>';
      return zone;
    }));
  }
  picker.addEventListener('change',draw);
  $('chem-csv').onclick = () => {
    const lines = ['source,zone_id,zone,sample,measurement,unit,reported_value,reported_sd,reported_plots_per_zone,statistic'];
    for(const m of measures) zones.forEach(([id,en],i) => {
      lines.push(['team_chemistry_report_section_4',id,en,groups[m.g][0],m.label[0],m.unit||'ratio',m.mean[i],m.sd?.[i]||'',5,m.sd?'mean':'reported_ratio'].join(','));
    });
    const a = document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download='canopy-chemistry-summary.csv';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),15000);
  };
  window.renderChemistry = zh => {
    lang = Number(zh);
    const current = picker.value || 'phenolics';
    picker.replaceChildren(...groups.map((group,g) => {
      const items = document.createElement('optgroup');
      items.label = local(group);
      for (const m of measures.filter(m=>m.g===g)) {
        items.append(new Option(local(m.label),m.key));
      }
      return items;
    }));
    picker.value=current;
    $('chem-table-body').replaceChildren(...measures.map(m=>{
      const row=document.createElement('tr');
      const units=m.unit && m.unit!=='pH' ? ' · '+m.unit : '';
      row.innerHTML='<th scope="row">'+local(m.label)+'<small>'+local(groups[m.g])+units+'</small></th>'+
        zones.map((_,i)=>'<td>'+cell(m,i)+'</td>').join('');
      return row;
    }));
    draw();
  };
})();
