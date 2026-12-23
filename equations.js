(() => {
  'use strict';
  const levels = ['До 20', 'До 100: без обмена', 'До 100: с обменом'];
  const modes = [
    {id:'chest', icon:'🔐', name:'Открой сундук', hint:'Разберись с неизвестным на кристаллах.'},
    {id:'solve', icon:'✏️', name:'Реши уравнение', hint:'Выбери действие, посчитай и проверь себя.'},
    {id:'pirate', icon:'🏴‍☠️', name:'Помоги пирату', hint:'Исправь число, которое перепутал пират.'}
  ];
  const types = [
    {name:'первое слагаемое', prompt:'Сколько было в сундуке до того, как доложили кристаллы?'},
    {name:'второе слагаемое', prompt:'Сколько кристаллов доложили в сундук?'},
    {name:'уменьшаемое', prompt:'Сколько было в сундуке до того, как забрали часть кристаллов?'},
    {name:'вычитаемое', prompt:'Сколько кристаллов забрали из сундука?'}
  ];
  const pools = Array.from({length:3}, () => Array.from({length:4}, () => []));
  const digits = n => [Math.floor(n/100), Math.floor(n/10)%10, n%10];
  function regroup(a, b, op) {
    const x = digits(a), y = digits(b);
    return op === '+' ? x[2]+y[2]>=10 || x[1]+y[1]>=10 : x[2]<y[2] || x[1]<y[1];
  }
  function question(whole, part, type, letter) {
    const rest = whole-part;
    const eq = [
      [null, '+', part, whole], [part, '+', null, whole],
      [null, '−', part, rest], [whole, '−', null, rest]
    ][type];
    const [a, op, b] = type === 2 ? [rest, '+', part] : [whole, '−', type===3 ? rest : part];
    return {eq, a, op, b, answer: type===2 ? whole : type===3 ? part : rest, letter, type, whole, part, rest};
  }
  for (let whole=1;whole<=100;whole++) {
    for(let part=0;part<=whole;part++) {
      for(let type=0;type<4;type++){
        const q=question(whole,part,type,'x');
        const exchange=regroup(q.a,q.b,q.op);
        if(whole<=20) pools[0][type].push(q);
        if(!exchange && whole>20) pools[1][type].push(q);
        if(exchange && whole>20) pools[2][type].push(q);
      }
    }
  }
  const draw = a => a[Math.floor(Math.random()*a.length)];
  let mode, level, q, stage, count=0, typeIndex=0, note='', bad, lastKey, moved=0, columnStep=0;
  let game, art, home;
  const currentMode=()=>modes.find(m=>m.id===mode);
  const formula=(eq, value)=>eq.slice(0,3).map(n=>n===null?value:n).join(' ')+' = '+eq[3];
  const equation=(value)=>formula(q.eq,value);
  const action=()=>q.a+' '+q.op+' '+q.b;
  const button=(label, name, cls='ghost')=>'<button type="button" class="'+cls+'" data-eq="'+name+'">'+label+'</button>';
  const badge=(n)=>n===0 ? 'Пусто' : String(n);
  const board=(label,n,reveal=true)=>{
    const groups = Array.from({length:Math.floor(n/10)},()=>'<span class="eq-ten" aria-hidden="true">'+art('chest','','')+'<b>10</b></span>').join('');
    const gems = Array.from({length:n%10},()=>art('gem','','')).join('');
    return '<div class="eq-pile"><b>'+label+(reveal?': '+n:'')+'</b><div class="eq-gems" role="img" aria-label="Сундучков по 10: '+Math.floor(n/10)+', отдельных кристаллов: '+(n%10)+'">'+(groups+gems||badge(n))+'</div></div>';
  };
  function explanation() {
    return [
      'Было неизвестно сколько, добавили '+q.part+', всего '+q.whole+'. Убери из общего количества то, что добавили.',
      'Было '+q.part+', добавили неизвестное число, всего '+q.whole+'. Убери из общего количества то, что было сначала.',
      'Забрали '+q.part+', осталось '+q.rest+'. Верни то, что забрали, чтобы узнать, сколько было сначала.',
      'Было '+q.whole+', осталось '+q.rest+'. Убери то, что осталось, чтобы узнать, сколько забрали.'
    ][q.type];
  }
  function chooseQuestion() {
    const type=typeIndex++%4;
    if(level===0 && typeIndex===1) {
      q=question(14,6,0,'x');
    } else {
      const pool=pools[level][type];
      const available=pool.filter(x=>x.whole+':'+x.part+':'+x.type!==lastKey);
      const zero=typeIndex%5===0 ? available.filter(x=>x.answer===0||x.part===0||x.rest===0) : [];
      const next=draw(zero.length?zero:available);
      q={...next,letter:typeIndex%2?'x':'y'};
    }
    lastKey=q.whole+':'+q.part+':'+q.type;
    const candidates=[q.answer-2,q.answer-1,q.answer+1,q.answer+2].filter(v=>v>=0&&v<=(level===0?20:100));
    bad=draw(candidates);
    moved=0;columnStep=0;stage=mode==='chest'?(q.b===0?'answer':'model'):mode==='pirate'?'answer':'operation';
    note='';
  }
  function layout(label, content, focus=true) {
    game.innerHTML='<section class="mission board eq-mission" aria-labelledby="eq-title"><div class="eq-top">'+button('← Карта','map')+(mode?button('Все режимы','menu'):'')+'</div><div class="eq-header"><div class="eyebrow">Новая локация</div><h1 id="eq-title" tabindex="-1">'+label+'</h1></div>'+content+'</section>';
    if(focus) document.querySelector('#eq-title').focus({preventScroll:true});
  }
  function showMenu() {
    mode=null;
    layout('Тайна сундука','<p>Икс и игрек — это числа, которые пока спрятаны. Найди их и проверь равенство.</p><div class="eq-menu">'+modes.map(m=>button('<span aria-hidden="true">'+m.icon+'</span><strong>'+m.name+'</strong><small>'+m.hint+'</small>',m.id,'eq-mode')).join('')+'</div><div class="note"><span aria-hidden="true">💡</span><span>Здесь можно пробовать сколько угодно. Подсказки всегда рядом.</span></div>');
    window.scrollTo(0,0);
  }
  function start(m) {
    mode=m;level=0;count=0;typeIndex=0;lastKey=null;
    chooseQuestion();render();window.scrollTo(0,0);
  }
  function chooseButtons() {
    return '<div class="eq-actions" role="group" aria-label="Выбери действие">'+button('+ Сложить','op+')+button('− Вычесть','op−')+'</div>';
  }
  function numberForm(label, name) {
    return '<form id="eq-form" data-step="'+name+'" class="eq-form"><label for="eq-value">'+label+'</label><div><input id="eq-value" name="value" type="text" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" autocomplete="off" placeholder="?" required><button class="primary" type="submit">Проверить</button></div></form>';
  }
  function columnFrames(a,b,op){
    const result=op==='+'?a+b:a-b;
    const cols=Math.max(a,b,result)>=100?3:2;
    const names=['единицы','десятки','сотни'];
    const singular=['единицу','десяток','сотню'];
    const ds=n=>Array.from({length:cols},(_,i)=>Math.floor(n/10**i)%10);
    const top=ds(a), bottom=ds(b), carries=Array(cols).fill(0), out=Array(cols).fill(null), frames=[];
    const upper=top.map((x,i)=>i===0||a>=10**i?String(x):'');
    const lower=bottom.map((x,i)=>i===0||b>=10**i?String(x):'');
    const before=Array(cols).fill(''), changed=Array(cols).fill(false);
    function save(title,explain,active=[],event={kind:'initial'}){
      frames.push({title,explain,active:[...active],top:[...top],upper:[...upper],lower:[...lower],carry:[...carries],out:[...out],before:[...before],changed:[...changed],cols,op,event});
    }
    function change(i,v){
      before[i]=upper[i]||'0';upper[i]=String(v);top[i]=v;changed[i]=true;
    }
    save('Записываем числа','Единицы под единицами, десятки под десятками. Начинаем справа, с единиц.',[0]);
    for(let i=0;i<cols;i++){
      if(op==='−' && top[i]<bottom[i]){
        let j=i+1;while(j<cols&&top[j]===0)j++;
        for(let k=j;k>i;k--){
          const donor=top[k], receiver=top[k-1];
          change(k,donor-1);change(k-1,receiver+10);
          const kind=k===2?'сотню':'десяток', received=k===2?'десятков':'единиц';
          save('Размениваем '+kind, (k===i+1?receiver+' < '+bottom[i]+'. ':'')+'Разменяли 1 '+kind+' на 10 '+received+'. Теперь '+top[k]+' '+(k===2?'сотен':'десятков')+' и '+top[k-1]+' '+received+'.',[k,k-1],{kind:'borrow',from:k,to:k-1});
        }
      }
      const value=op==='+'?top[i]+bottom[i]+carries[i]:top[i]-bottom[i];
      if(op==='+' && value>=10 && i+1<cols){
        out[i]=value%10;carries[i+1]=1;
        save('Считаем '+names[i],top[i]+' + '+bottom[i]+(carries[i]?' + 1':'')+' = '+value+'. Пишем '+out[i]+' в этом разряде, а 1 '+singular[i+1]+' переносим в следующий.',[i,i+1],{kind:'carry',at:i,to:i+1});
      }else{
        out[i]=value;
        const skipZero=i>0&&value===0&&Math.floor(result/10**i)===0;
        save('Считаем '+names[i],top[i]+' '+op+' '+bottom[i]+(op==='+'&&carries[i]?' + 1':'')+' = '+value+'. '+(skipZero?'Слева ведущий ноль не нужен.':'Запиши '+value+' внизу, в этом разряде.'),[i],{kind:op==='+'?'add':'take',at:i});
      }
    }
    save('Готово!',a+' '+op+' '+b+' = '+result+'. Теперь можешь записать ответ.',[],{kind:'finish'});
    return frames;
  }
  function columnModelState(f,a,b){
    const value=ds=>ds.reduce((sum,n,i)=>sum+n*10**i,0);
    const bottom=f.lower.map(n=>Number(n||0)), event=f.event;
    if(f.op==='−'){
      const left=f.top.map((n,i)=>f.out[i]===null?n:f.out[i]);
      const removed=bottom.map((n,i)=>f.out[i]===null?0:n);
      return {piles:[{label:'На столе',counts:left,total:value(left)},{label:'Убрали',counts:removed,total:value(removed)}],event};
    }
    if(event.kind==='initial'){
      return {piles:[{label:'Было',counts:f.top,total:a},{label:'Добавляем',counts:bottom,total:b}],event};
    }
    const combined=f.top.map((n,i)=>f.out[i]===null?n+bottom[i]+f.carry[i]:f.out[i]);
    return {piles:[{label:'Собираем вместе',counts:combined,total:event.kind==='finish'?value(combined):null}],event};
  }
  function columnVisual(f){
    const state=columnModelState(f,q.a,q.b), event=state.event;
    const forms=[['кристалл','кристалла','кристаллов'],['сундук','сундука','сундуков'],['ящик','ящика','ящиков']];
    const countLabel=(n,i)=>n+' '+forms[i][n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2]+(i===1?' по 10':i===2?' по 100':'');
    function modelPile(pile,index){
      const rows=pile.counts.map((n,i)=>{
        if(n===0)return '';
        let moved=0,style='';
        if(event.kind==='borrow'&&index===0&&i===event.to){moved=10;style='released';}
        if(event.kind==='take'&&index===1&&i===event.at){moved=Number(f.lower[i]||0);style='removed';}
        if(event.kind==='carry'&&index===0&&i===event.to){moved=1;style='packed';}
        if(event.kind==='add'&&index===0&&i===event.at){moved=Number(f.lower[i]||0);style='combined';}
        const pictures=Array.from({length:n},(_,k)=>{
          const animated=style&&k>=n-moved;
          return '<span class="eq-model-item '+(i===2?'hundred':'')+' '+(animated?'eq-anim-'+style:'')+'" '+(animated?'style="--piece:'+(k-(n-moved))+'"':'')+' aria-hidden="true">'+art(i===0?'gem':'chest','','')+(i>0?'<b>'+10**i+'</b>':'')+'</span>';
        }).join('');
        return '<div class="eq-model-line" data-place="'+i+'" data-count="'+n+'"><span>'+countLabel(n,i)+'</span><div class="eq-model-pieces" aria-hidden="true">'+pictures+'</div></div>';
      }).reverse().join('');
      return '<div class="eq-model-pile '+(index===1?'second':'')+'"><strong>'+pile.label+(pile.total===null?'':' <b>'+pile.total+'</b>')+'</strong><div class="eq-model-items">'+(rows||'<span class="eq-model-empty">Пусто</span>')+'</div></div>';
    }
    const action=event.kind==='borrow'?(event.from===2?'Открыли один большой ящик: +10 сундуков по 10.':'Открыли один сундук: +10 отдельных кристаллов.'):
      event.kind==='take'?(Number(f.lower[event.at]||0)?'Переложили: '+countLabel(Number(f.lower[event.at]),event.at)+'. Посмотри кучку «Убрали».':'В этом разряде ничего не убираем.'):
      event.kind==='carry'?(event.at===0?'Десять кристаллов собрали в один сундук.':'Десять сундуков собрали в один большой ящик.'):
      event.kind==='add'?'Объединили этот разряд.':event.kind==='finish'?'Посмотри, что получилось.':(f.cols===3?'Один сундук — 10 кристаллов; большой ящик — 100.':'Один сундук — 10 кристаллов.');
    const exchange=event.kind==='borrow'||event.kind==='carry';
    const transfer=exchange?'<div class="eq-exchange-strip" aria-hidden="true"><div class="eq-exchange-chest '+(event.kind==='carry'?'closing':'opening')+'"><span class="eq-exchange-lid"></span><span class="eq-exchange-base"><b>'+(event.kind==='borrow'?10**event.from:10**event.to)+'</b></span></div><b>'+(event.kind==='carry'?'←':'→')+'</b><span class="eq-exchange-spark">×10</span></div>':'';
    return '<div class="eq-model" aria-label="Наглядная модель"><div class="eq-model-title"><strong>Кристаллы и сундуки</strong><small>💎 1 · Сундук 10'+(f.cols===3?' · Ящик 100':'')+'</small></div>'+transfer+'<p class="eq-model-action">'+action+'</p><div class="eq-model-piles">'+state.piles.map(modelPile).join('')+'</div></div>';
  }
  function columnContent(){
    const frames=columnFrames(q.a,q.b,q.op), f=frames[columnStep], ids=Array.from({length:f.cols},(_,i)=>f.cols-1-i);
    const cell=(i,inside,cls='')=>'<div class="eq-col-cell '+cls+(f.active.includes(i)?' eq-col-active':'')+'">'+inside+'</div>';
    const headings=['Единицы','Десятки','Сотни'];
    const row=(items,cls='')=>'<div class="eq-col-row '+cls+'">'+items.join('')+'</div>';
    const marks=ids.map(i=>cell(i,f.changed[i]?'<s>'+f.before[i]+'</s> → <b>'+f.upper[i]+'</b>':f.carry[i]?'<b>+1</b>':'','eq-col-mark'));
    const top=ids.map(i=>cell(i,f.changed[i]?'<span class="eq-col-adjusted">'+f.upper[i]+'</span>':f.upper[i]||'&nbsp;'));
    const lower=ids.map(i=>cell(i,f.lower[i]||'&nbsp;'));
    const digitsOut=ids.map(i=>{let v=f.out[i];let leading=i>0&&v===0&&ids.filter(x=>x>i).every(x=>!f.out[x])&&Math.floor((q.op==='+'?q.a+q.b:q.a-q.b)/10**i)===0;return cell(i,v===null?'&nbsp;':leading?'&nbsp;':v,'eq-col-result');});
    return '<div class="eq-column-step"><div class="eq-column-progress">Шаг '+(columnStep+1)+' из '+frames.length+'</div><h3>'+f.title+'</h3><div class="eq-column-board" style="--column-count:'+f.cols+'">'+row(ids.map(i=>cell(i,headings[i],'eq-col-heading')))+row(marks,'eq-col-marks')+row(top)+row(lower,'eq-col-lower')+row(digitsOut,'eq-col-total')+'<span class="eq-col-operator">'+f.op+'</span></div><p class="eq-column-explain">'+f.explain+'</p>'+columnVisual(f)+'<div class="eq-actions">'+(columnStep>0?button('← Назад','colprev'):'')+(columnStep<frames.length-1?button('Дальше →','colnext','primary'):button('Повторить сначала','colreset','primary'))+'</div></div>';
  }
  function columnHint() {
    return '<details class="eq-hint eq-column-hint"><summary>Подсказка: посчитать столбиком</summary><div id="eq-column-content">'+columnContent()+'</div></details>';
  }
  function chestStory(){
    return [
      'В сундуке было неизвестное число кристаллов. Добавили '+q.part+', и стало '+q.whole+'.',
      'В сундуке было '+q.part+' кристаллов. Добавили неизвестное число, и стало '+q.whole+'.',
      'В сундуке было неизвестное число. Забрали '+q.part+', и осталось '+q.rest+'.',
      'В сундуке было '+q.whole+' кристаллов. Забрали неизвестное число, и осталось '+q.rest+'.'
    ][q.type];
  }
  function chestLabels(){
    return [
      ['Всего после добавления','Добавили','Было в сундуке'],
      ['Всего после добавления','Было сначала','Добавили'],
      ['Забрали из сундука','Возвращаем в сундук','Было в сундуке'],
      ['Было в сундуке','Осталось','Забрали']
    ][q.type];
  }
  function chestPile(label,n,active,hideCount=false){
    const small=level===0 || n<=20;
    const moveLabel=q.op==='+'?'Вернуть':'Переместить';
    const remaining=q.b-moved;
    const gem=art('gem','','');
    const icon=(value,i)=>active?
      '<button class="eq-crystal" type="button" data-eq="move'+value+'" aria-label="'+moveLabel+' '+value+' кристалл'+(value===10?'ов':'')+'">'+(value===10?art('chest','','')+'<b>10</b>':gem)+'</button>':
      '<span class="eq-crystal passive" aria-hidden="true">'+(value===10?art('chest','','')+'<b>10</b>':gem)+'</span>';
    let visuals='';
    if(small) visuals=Array.from({length:n},(_,i)=>icon(1,i)).join('');
    else {
      // A learner can move a whole ten only when that many are still needed.
      // Remaining singles are exposed as explicit moves; exchanging a ten is automatic.
      let tens=Math.floor(n/10),units=n%10;
      if(active && remaining<10 && tens>0 && units<remaining){tens--;units+=10;}
      visuals=Array.from({length:tens},(_,i)=>active&&remaining<10?'<span class="eq-crystal passive" aria-hidden="true">'+art('chest','','')+'<b>10</b></span>':icon(10,i)).join('')+Array.from({length:units},(_,i)=>icon(1,i)).join('');
    }
    const grouped=small?n+' отдельных кристаллов':Math.floor(n/10)+' десятков и '+(n%10)+' единиц';
    return '<div class="eq-play-pile '+(active?'active':'')+'"><div class="eq-play-label">'+label+(hideCount?'':' <b>'+n+'</b>')+'</div><div class="eq-play-gems" '+(active?'':'role="img" aria-label="'+grouped+'"')+'>'+(visuals||'<span class="eq-empty">Пусто</span>')+'</div></div>';
  }
  function chestStage() {
    const [sourceLabel,trayLabel,mysteryLabel]=chestLabels();
    const adding=q.op==='+', done=stage==='answer', remaining=q.b-moved;
    const source=adding?q.b-moved:q.a-moved;
    const dest=adding?q.a+moved:moved;
    let prompt;
    if(done) prompt='Посчитай кристаллы в выделенной кучке и запиши число вместо '+q.letter+'.';
    else if(adding) prompt='Нажимай на кристаллы в зелёной кучке, чтобы вернуть все '+q.b+' в сундук.';
    else prompt='Нажимай на кристаллы в зелёной кучке, чтобы переложить '+q.b+' в соседнюю кучку.';
    const currentLabel=done&&!adding?mysteryLabel:sourceLabel;
    const nextLabel=done&&adding?mysteryLabel:trayLabel;
    return '<div class="eq-story">'+art('chest','','')+'<div><strong>Что спрятано: '+q.letter+'</strong><p>'+chestStory()+'</p></div></div>'+
      '<div class="eq-step-prompt"><span>'+(done?'2':'1')+'</span><div><strong>'+prompt+'</strong><small>'+(done?'Каждый маленький сундук содержит 10 кристаллов.':(adding?'Возвращено ':'Перемещено ')+moved+' из '+q.b+'. Осталось '+remaining+'.')+'</small></div></div>'+
      '<div class="eq-play-board '+(done?'done':'')+'">'+
      '<div class="'+(done&&!adding?'eq-result-pile':'')+'">'+chestPile(currentLabel,source,!done,done&&!adding)+'</div>'+
      '<span class="eq-play-arrow" aria-hidden="true">→</span>'+
      '<div class="'+(done&&adding?'eq-result-pile':'')+'">'+chestPile(nextLabel,dest,false,done&&adding)+'</div></div>'+
      (done?numberForm(q.letter+' =','answer'):'<p class="eq-play-tip">Нажми на выделенный кристалл или сундук с десятком. Он переместится в соседнюю кучку.</p>');
  }
  function render(focus=true) {
    let extra='';
    let display=equation('<span class="eq-letter">'+q.letter+'</span>');
    if(mode==='chest' && (stage==='model'||stage==='answer')) display=equation('<span class="eq-letter">'+q.letter+'</span>');
    if(stage==='verify'){
      extra=(mode==='chest'?'<div class="eq-success"><strong>'+q.letter+' = '+action()+' = '+q.answer+'</strong><p>Вот почему мы '+(q.op==='+'?'вернули известную часть.':'убрали известную часть.')+'</p></div>':'')+'<p>Вместо '+q.letter+' поставь '+q.answer+'. Посчитай, сколько получится слева.</p><p class="eq-check">'+equation(q.answer).split(' = ')[0]+' = ?</p>'+numberForm('Результат проверки','verify');
    } else if(stage==='done') {
      extra='<div class="eq-success"><strong>⭐ Проверка сошлась!</strong><p>'+equation(q.answer)+'</p><p>'+q.letter+' = '+q.answer+'</p></div><div class="eq-actions">'+button('Следующее задание →','next','primary')+(count>=4&&level<2?button('Попробовать следующий уровень','harder'):'')+'</div>';
    } else if(mode==='chest'){
      extra=chestStage();
    } else if (stage==='operation') {
      extra='<p>Здесь нужно найти <strong>'+types[q.type].name+'</strong>. Каким действием?</p>'+chooseButtons()+'<details class="eq-hint"><summary>Подсказка с кристаллами</summary><p>'+explanation()+'</p></details>';
    } else {
      extra=(mode==='pirate'?'<div class="eq-pirate">🏴‍☠️ Пират записал: <b>'+q.letter+' = '+bad+'</b>. Проверь: '+equation(bad).replace(' = ',' ≠ ') +'.<br>Менять можно только число вместо буквы.</div>':'<p class="eq-check">'+q.letter+' = '+action()+'</p>')+
        numberForm(mode==='pirate'?'Исправь число за пирата':q.letter+' =','answer')+(mode==='pirate'?'<details class="eq-hint"><summary>Подсказка</summary><p>'+explanation()+'</p><p>'+q.letter+' = '+action()+'</p></details>':'')+columnHint();
    }
    layout(currentMode().name,'<div class="eq-levels" role="group" aria-label="Уровень">'+levels.map((text,i)=>'<button type="button" class="ghost" data-eq="level'+i+'" aria-pressed="'+(level===i)+'">'+text+'</button>').join('')+'</div><div class="eq-card"><div class="eq-equation">'+display+'</div>'+extra+'<p class="eq-feedback" role="status" id="eq-feedback">'+note+'</p></div>',focus);
  }
  function feedback(text) {
    note=text;
    const status=document.querySelector('#eq-feedback');
    if(status) status.textContent=text;
  }
  function click(e) {
    const btn=e.target.closest('button[data-eq]');
    if(!btn||!game.contains(btn))return;
    const key=btn.dataset.eq;
    if(key==='map'){mode=null;home();window.scrollTo(0,0);return;}
    if(key==='menu'){showMenu();return;}
    if(key==='open'){showMenu();return;}
    if(modes.some(m=>m.id===key)){start(key);return;}
    if(!mode)return;
    if(key==='colnext'||key==='colprev'||key==='colreset'){
      const frames=columnFrames(q.a,q.b,q.op);
      columnStep=key==='colreset'?0:Math.min(frames.length-1,Math.max(0,columnStep+(key==='colnext'?1:-1)));
      const container=document.querySelector('#eq-column-content');
      if(container){container.innerHTML=columnContent();container.querySelector('[data-eq="'+(columnStep===frames.length-1?'colreset':'colnext')+'"]').focus({preventScroll:true});}
      return;
    }
    if(key.startsWith('level')||key==='harder') {
      level=key==='harder'?level+1:Number(key.slice(5));
      typeIndex=0;count=0;chooseQuestion();render();return;
    }
    if(key==='next'){chooseQuestion();render();return;}
    if(key.startsWith('move')&&mode==='chest'&&stage==='model'){const amount=Number(key.slice(4));if(![1,10].includes(amount)||amount>q.b-moved)return;moved+=amount;if(moved===q.b){stage='answer';note='Все кристаллы на своих местах!';}render(false);return;}

    if(key.startsWith('op')&&stage==='operation'){
      if(key.slice(2)!==q.op){feedback(explanation()+' Попробуй другое действие.');return;}
      stage=mode==='chest'?'model':'answer';note='Действие выбрано верно.';render();
    }
  }
  function submit(e) {
    if(e.target.id!=='eq-form')return;
    e.preventDefault();
    const input=e.target.elements.value;
    if(!/^[0-9]{1,3}$/.test(input.value))return;
    const n=Number(input.value);
    const target=stage==='verify'?q.eq[3]:q.answer;
    if(n!==target){
      feedback(stage==='verify'?'Пересчитай левую сторону. Должно получиться число справа.':'Пока не сошлось. Можно пересчитать или открыть подсказку.');
      input.select();return;
    }
    if(stage==='verify'){stage='done';count++;}
    else stage='verify';
    note='';render();
  }
  function mount(el, img, renderHome) {
    if(game!==el){game=el;game.addEventListener('click',click);game.addEventListener('submit',submit);}
    mode=null;art=img;home=renderHome;
    const cards=game.querySelector('.cards');
    if(!cards)return;
    const card=document.createElement('button');
    card.type='button';card.className='topic eq-topic';card.dataset.eq='open';
    card.innerHTML='<div class="eq-topic-art">'+art('chest','','')+'<span>НОВАЯ ЛОКАЦИЯ</span></div><div class="topic-info"><h3>Тайна сундука</h3><p>Найди спрятанное число и помоги пирату проверить уравнения.</p><div class="topic-foot"><span>Три режима</span><span>→</span></div></div>';
    cards.append(card);
  }
  window.IslandEquations={mount,question,regroup,pools,formula,columnFrames,columnModelState};
})();
