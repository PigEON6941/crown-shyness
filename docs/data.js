// Keep the saved summaries separate from the live dial readings.
// Bilingual values use [English, Chinese]. The site assigns A and B in upload order.
window.FIELD = {
  photos: [
    {key:'crown-a', label:['Photo A','照片 A'], text:['A narrow band of sky runs between two leafy edges.','树冠边缘之间有一条狭长的天空。']},
    {key:'crown-b', label:['Photo B','照片 B'], text:['Open sky also shows through bare branches on the left.','左侧的稀疏枝条之间也能看到大片天空。']}
  ],
  light: [2300, 2000, 4000, 8600],
  wind: [
    {time:'09:03', seconds:31, mean:16, peak:41, force:6, dial:'41.0', direction:'N 348°'},
    {time:'09:26', seconds:47, mean:15, peak:37, force:5, dial:'36.7', direction:'NW 335°', pressure:1024.1},
    {time:'09:43', seconds:103, mean:14, peak:37, force:5, dial:null, direction:null}
  ],
  distances: [
    {key:'tree-1', metres:'13.98', label:['Upward line beside a trunk','沿树向上的测距线']},
    {key:'ground', metres:'4.87', label:['Line across the ground','地面测距线']},
    {key:'tree-2', metres:'8.33', label:['Upward line among branches','枝条之间向上的测距线']}
  ],
  subjects:{
    B:['Biology','生物'], P:['Physics','物理'], C:['Chemistry','化学'],
    CS:['Computer Science','计算机科学'], ESS:['ESS','环境系统与社会']
  },
  roster:[
    ['#01','B'], ['#02','P','CS'], ['#03','P','C'], ['#04','B'],
    ['#05','P'], ['#06','P','C','ESS'], ['#07','C','ESS'], ['#08','P']
  ]
};
