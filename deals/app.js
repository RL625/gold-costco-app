var DATA=null,CAT='全部',BRAND='全部',SORT='save',SORT_DIR=-1,ONLY_STOCK=false,ONLY_SAVE=false,ONLY_ACTIVE=true,Q='';
var CATS=[{id:'全部',label:'全部'},{id:'收藏',label:'★ 收藏',cls:'cat-fav'},{id:'Apple',label:'Apple',cls:'cat-apple'},{id:'貴金屬',label:'貴金屬',cls:'cat-metal'},{id:'3C家電',label:'3C家電'},{id:'食品飲料',label:'食品飲料'},{id:'日用清潔',label:'日用清潔'},{id:'服飾',label:'服飾'},{id:'家具家飾',label:'家具家飾'},{id:'美妝保養',label:'美妝保養'},{id:'其他',label:'其他'}];
function isApple(x){var n=x.n||'';return /Apple|iPhone|iPad|MacBook|AirPods|Apple Watch|iMac|Mac mini|AirTag|Mac\s/i.test(n)}
function isMetal(x){var n=x.n||'';if(/鉑金|鑽石戒指|鑽石 戒|克拉/.test(n))return false;if(/蕎麥|飲|茶|零食|食品/.test(n))return false;if(/金條|金塊|黃金條|金磚|純金|金片|金條塊/.test(n))return true;if(/24K|22K|18K\s*金|K金|黃金/.test(n)&&/戒|鍊|項鍊|手鍊|手環|耳環|墜|飾|金條|金塊|條塊|貴金屬/.test(n))return true;if(/貴金屬|黃金條塊|Gold\s*Bar|Gold\s*Coin|金幣|銀條|銀塊|白銀條/.test(n))return true;if(/999\.9|9999\s*金/.test(n))return true;return false}
function catOf(x){if(isApple(x))return 'Apple';if(isMetal(x))return '貴金屬';return x.k||'其他'}
function brandOf(x){var n=(x.n||'').trim();if(!n)return '其他';var t=n.split(/\s+/)[0];return /^[0-9$￥]/.test(t)?'其他':t}
function origPrice(x){if(x.p!=null&&x.save>0)return x.p+x.save;return null}
function pctOff(x){var o=origPrice(x);if(o&&o>0&&x.save>0)return Math.round(x.save/o*1000)/10;return null}
function money(p,t){if(t&&t!=='—')return t.startsWith('$')||t.startsWith('NT')?t:('NT$'+t);if(p==null||p==='')return '登入顯示';return 'NT$'+Number(p).toLocaleString('zh-TW',{maximumFractionDigits:0})}
function loadHist(){try{return JSON.parse(localStorage.getItem('costco_ph')||'{}')}catch(e){return{}}}
function saveHist(h){try{localStorage.setItem('costco_ph',JSON.stringify(h))}catch(e){}}
function loadFavs(){try{return JSON.parse(localStorage.getItem('costco_fav')||'[]')}catch(e){return[]}}
function saveFavs(a){try{localStorage.setItem('costco_fav',JSON.stringify(a))}catch(e){}}
function isFav(c){return loadFavs().indexOf(String(c))>=0}
function toggleFav(c){c=String(c);var a=loadFavs(),i=a.indexOf(c);if(i>=0)a.splice(i,1);else a.push(c);saveFavs(a);render()}
function recordPrices(items,date){var h=loadHist();items.forEach(function(x){if(x.p==null)return;var c=String(x.c);if(!h[c])h[c]=[];var last=h[c][h[c].length-1];if(!last||last.p!==x.p){h[c].push({d:date,p:x.p});if(h[c].length>12)h[c]=h[c].slice(-12)}});saveHist(h)}
function priceChange(x){var h=loadHist()[String(x.c)];if(!h||h.length<2)return'';var prev=h[h.length-2].p,cur=h[h.length-1].p;if(prev==null||cur==null||prev===cur)return'';var d=cur-prev;return d<0?'<div class="ph down">↓'+Math.abs(d).toLocaleString()+'</div>':'<div class="ph up">↑'+d.toLocaleString()+'</div>'}
function sparkline(x){var h=loadHist()[String(x.c)];if(!h||h.length<2)return'<span style="color:var(--mu)">—</span>';var prices=h.map(function(p){return p.p}).filter(function(p){return p!=null});if(prices.length<2)return'<span style="color:var(--mu)">—</span>';var min=Math.min.apply(null,prices),max=Math.max.apply(null,prices),range=max-min||1;var w=56,ht=18,pad=1;var pts=prices.map(function(p,i){var xx=pad+i*(w-2*pad)/Math.max(prices.length-1,1);var yy=ht-pad-((p-min)/range)*(ht-2*pad);return xx.toFixed(1)+','+yy.toFixed(1)}).join(' ');var last=prices[prices.length-1],first=prices[0];var col=last<first?'#22c55e':last>first?'#ef4444':'#8b9bb4';return '<svg class="spark" width="'+w+'" height="'+ht+'" viewBox="0 0 '+w+' '+ht+'"><polyline fill="none" stroke="'+col+'" stroke-width="1.5" points="'+pts+'"/></svg>'}
function daysLeft(x){if(!x.end)return null;var m=String(x.end).match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);if(!m)return null;var end=new Date(+m[1],+m[2]-1,+m[3],23,59,59);return Math.ceil((end-new Date())/86400000)}
function isExpired(x){var d=daysLeft(x);return d!=null&&d<0}
function daysCell(x){var d=daysLeft(x);if(d==null)return'<span class="days-none">—</span>';if(d===0)return'<span class="days-urgent">今天</span>';if(d<0)return'<span class="days-urgent">已截止</span>';if(d<=3)return'<span class="days-urgent">'+d+' 天</span>';if(d<=7)return'<span class="days-warn">'+d+' 天</span>';return'<span class="days-ok">'+d+' 天</span>'}
function unitPrice(x){if(x.p==null)return null;var n=x.n||'',m;m=n.match(/(\d+(?:\.\d+)?)\s*公克\s*[xX×]\s*(\d+)/);if(m){var g=+m[1]*+m[2];return{per:x.p/g*100,label:'/100g'}}m=n.match(/(\d+(?:\.\d+)?)\s*g\s*[xX×]\s*(\d+)/i);if(m){var g=+m[1]*+m[2];return{per:x.p/g*100,label:'/100g'}}m=n.match(/(\d+(?:\.\d+)?)\s*公斤/);if(m)return{per:x.p/(+m[1]*10),label:'/100g'};m=n.match(/(\d+(?:\.\d+)?)\s*kg/i);if(m)return{per:x.p/(+m[1]*10),label:'/100g'};m=n.match(/(\d+(?:\.\d+)?)\s*公克/);if(m&&+m[1]>=50)return{per:x.p/+m[1]*100,label:'/100g'};m=n.match(/(\d+(?:\.\d+)?)\s*毫升\s*[xX×]\s*(\d+)/);if(m){var ml=+m[1]*+m[2];return{per:x.p/ml*100,label:'/100ml'}}m=n.match(/(\d+(?:\.\d+)?)\s*公升/);if(m)return{per:x.p/(+m[1]*10),label:'/100ml'};m=n.match(/(\d+(?:\.\d+)?)\s*ml\s*[xX×]\s*(\d+)/i);if(m){var ml=+m[1]*+m[2];return{per:x.p/ml*100,label:'/100ml'};m=n.match(/(\d+(?:\.\d+)?)\s*毫升/);if(m&&+m[1]>=100)return{per:x.p/+m[1]*100,label:'/100ml'};return null}
function unitCell(x){var u=unitPrice(x);if(!u)return'—';return 'NT$'+Math.round(u.per).toLocaleString()+'<span style="color:var(--mu)">'+u.label+'</span>'}
function fullUrl(u){if(!u)return'https://www.costco.com.tw/c/hot-buys';return u.startsWith('http')?u:('https://www.costco.com.tw'+u)}
function stockBadge(s){return s===1?'<span class="badge in">有貨</span>':s===2?'<span class="badge low">庫存少</span>':'<span class="badge out">缺貨</span>'}
function stockRank(s){return s===1?0:s===2?1:2}
function filtered(){if(!DATA)return[];var list=(DATA.items||[]).slice();list=list.filter(function(x){if(ONLY_ACTIVE&&isExpired(x))return false;if(ONLY_STOCK&&x.s!==1)return false;if(ONLY_SAVE&&!(x.save>0)&&catOf(x)!=='Apple'&&catOf(x)!=='貴金屬')return false;if(CAT==='收藏'){if(!isFav(x.c))return false}else if(CAT==='全部'){if(catOf(x)==='Apple'||catOf(x)==='貴金屬')return false}else if(catOf(x)!==CAT)return false;if(BRAND!=='全部'&&brandOf(x)!==BRAND)return false;if(Q){var s=(x.n+' '+(x.c||'')+' '+brandOf(x)+' '+catOf(x)).toLowerCase();if(s.indexOf(Q)<0)return false}return true});var dir=SORT_DIR;list.sort(function(a,b){var cmp=0;if(SORT==='fav')cmp=(isFav(b.c)?1:0)-(isFav(a.c)?1:0);else if(SORT==='brand')cmp=brandOf(a).localeCompare(brandOf(b),'zh-TW');else if(SORT==='name')cmp=(a.n||'').localeCompare(b.n||'','zh-TW');else if(SORT==='cat')cmp=catOf(a).localeCompare(catOf(b),'zh-TW');else if(SORT==='code')cmp=String(a.c||'').localeCompare(String(b.c||''));else if(SORT==='price')cmp=(a.p!=null?a.p:1e12)-(b.p!=null?b.p:1e12);else if(SORT==='orig')cmp=(origPrice(a)||1e12)-(origPrice(b)||1e12);else if(SORT==='pct')cmp=(pctOff(a)||0)-(pctOff(b)||0);else if(SORT==='save')cmp=(a.save||0)-(b.save||0);else if(SORT==='stock')cmp=stockRank(a.s)-stockRank(b.s);else if(SORT==='days'){var da=daysLeft(a),db=daysLeft(b);cmp=(da==null?9999:da)-(db==null?9999:db)}else if(SORT==='unit'){var ua=unitPrice(a),ub=unitPrice(b);cmp=(ua?ua.per:1e12)-(ub?ub.per:1e12)}if(cmp===0)cmp=(b.save||0)-(a.save||0);return cmp*dir});return list}
function renderHead(){[].forEach.call(document.querySelectorAll('th[data-s]'),function(th){var s=th.getAttribute('data-s'),on=s===SORT;th.classList.toggle('on',on);var ar=th.querySelector('.arrow');if(ar)ar.textContent=on?(SORT_DIR>0?'▲':'▼'):''})}
function updateBrandInfo(){var el=document.getElementById('brandInfo');if(!el)return;if(BRAND==='全部'){el.className='brand-info';el.innerHTML='';return}var items=(DATA.items||[]).filter(function(x){return brandOf(x)===BRAND});var cats={};items.forEach(function(x){var c=catOf(x);cats[c]=(cats[c]||0)+1});var catStr=Object.keys(cats).map(function(c){return c+' '+cats[c]+' 件'}).join('、');el.className='brand-info show';el.innerHTML='品牌 <b>'+BRAND+'</b>：共 '+items.length+' 件 · 跨分類：'+catStr+' <button class="rbtn" style="margin-left:8px;padding:2px 8px" id="btnClearBrand">清除品牌</button>';var b=document.getElementById('btnClearBrand');if(b)b.onclick=function(){BRAND='全部';buildBrands();updateBrandInfo();render()}}
function render(){renderHead();updateBrandInfo();var list=filtered(),tb=document.getElementById('tbody'),empty=document.getElementById('empty'),meta=document.getElementById('meta');var total=(DATA&&DATA.items)?DATA.items.length:0,inStock=0,outStock=0,withSave=0,expired=0;if(DATA&&DATA.items)DATA.items.forEach(function(x){if(x.s===1)inStock++;else outStock++;if(x.save>0)withSave++;if(isExpired(x))expired++});var ud=DATA&&DATA.updated?DATA.updated:'—';var warn=(ud&&ud<'2026-12-01')?' ⚠️資料較舊，點更新僅重載快照':'';meta.innerHTML='顯示 <b>'+list.length+'</b> 件 · 共 '+total+' 件（有效約 '+(total-expired)+' / 已過期 '+expired+' · 有貨 '+inStock+' · 收藏 '+loadFavs().length+'） · 資料日 <b>'+ud+'</b>'+warn;if(!list.length){tb.innerHTML='';empty.style.display='block';return}empty.style.display='none';tb.innerHTML=list.map(function(x){var saveCell='—';if(x.save>0){var amt=x.saveT||('NT$'+Number(x.save).toLocaleString('zh-TW'));saveCell='<span class="save-pill">'+amt+'</span>'}var o=origPrice(x),pct=pctOff(x),cat=catOf(x);var catCls=cat==='Apple'?'tag-apple':cat==='貴金屬'?'tag-metal':'';var fav=isFav(x.c);return '<tr><td class="col-fav"><span class="star '+(fav?'on':'')+'" data-c="'+x.c+'">'+(fav?'★':'☆')+'</span></td><td class="col-brand" data-brand="'+brandOf(x)+'">'+brandOf(x)+'</td><td class="col-name">'+x.n+'</td><td class="col-unit">'+unitCell(x)+'</td><td class="col-cat '+catCls+'">'+cat+'</td><td class="col-code">'+x.c+'</td><td class="col-orig">'+(o!=null?money(o):'—')+'</td><td class="col-price">'+money(x.p,x.t)+priceChange(x)+'</td><td class="col-pct">'+(pct!=null?(pct+'%'):'—')+'</td><td class="col-save">'+saveCell+'</td><td class="col-stock">'+stockBadge(x.s)+'</td><td class="col-days">'+daysCell(x)+'</td><td class="col-hist">'+sparkline(x)+'</td><td class="col-link"><a class="buy" href="'+fullUrl(x.u)+'" target="_blank" rel="noopener">查看</a></td></tr>'}).join('')}
function buildBrands(){var counts={},src=(DATA.items||[]);if(CAT==='收藏')src=src.filter(function(x){return isFav(x.c)});else if(CAT==='全部')src=src.filter(function(x){var c=catOf(x);return c!=='Apple'&&c!=='貴金屬'});else src=src.filter(function(x){return catOf(x)===CAT});src.forEach(function(x){var b=brandOf(x);counts[b]=(counts[b]||0)+1});var list=Object.keys(counts).sort(function(a,b){return counts[b]-counts[a]||a.localeCompare(b,'zh-TW')});var el=document.getElementById('brands');el.innerHTML='<button data-b="全部" class="'+(BRAND==='全部'?'on':'')+'">全部品牌</button>'+list.slice(0,80).map(function(b){return '<button data-b="'+b+'" class="'+(b===BRAND?'on':'')+'">'+b+' ('+counts[b]+')</button>'}).join('');el.onclick=function(e){var btn=e.target.closest('button[data-b]');if(!btn)return;BRAND=btn.getAttribute('data-b');if(BRAND!=='全部'&&CAT!=='收藏'){CAT='全部';buildTabs()}[].forEach.call(el.querySelectorAll('button'),function(x){x.classList.toggle('on',x===btn)});render()}}
function buildTabs(){var counts={};(DATA.items||[]).forEach(function(x){var c=catOf(x);counts[c]=(counts[c]||0)+1});counts['收藏']=loadFavs().length;var el=document.getElementById('tabs');el.innerHTML=CATS.map(function(c){var n;if(c.id==='全部'){n=0;(DATA.items||[]).forEach(function(x){var cc=catOf(x);if(cc!=='Apple'&&cc!=='貴金屬')n++;});}else n=counts[c.id]||0;var cls=(c.cls||'')+(c.id===CAT?' on':'');return '<button data-c="'+c.id+'" class="'+cls+'">'+c.label+(n?' · '+n:'')+'</button>'}).join('');el.onclick=function(e){var b=e.target.closest('button[data-c]');if(!b)return;CAT=b.getAttribute('data-c');BRAND='全部';[].forEach.call(el.querySelectorAll('button'),function(x){x.classList.toggle('on',x===b)});buildBrands();render()}}
function exportCsv(){var list=filtered();var rows=[['收藏','品牌','商品名稱','單位價','分類','編號','原價','售價','折扣%','現省','庫存','剩餘天數','截止','連結']];list.forEach(function(x){var o=origPrice(x),pct=pctOff(x),u=unitPrice(x),d=daysLeft(x);var stock=x.s===1?'有貨':x.s===2?'庫存少':'缺貨';rows.push([isFav(x.c)?'Y':'',brandOf(x),x.n,u?Math.round(u.per)+u.label:'',catOf(x),x.c,o!=null?o:'',x.p!=null?x.p:'',pct!=null?pct:'',x.save||'',stock,d!=null?d:'',x.end||'',fullUrl(x.u)])});var csv=rows.map(function(r){return r.map(function(c){c=String(c==null?'':c);if(/[",\n]/.test(c))c='"'+c.replace(/"/g,'""')+'"';return c}).join(',')}).join('\n');var blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='costco-deals-'+new Date().toISOString().slice(0,10)+'.csv';a.click()}
function loadData(){
document.getElementById('meta').textContent='載入中…';
return Promise.all(Array.from({length:20},function(_,i){
return fetch('./e'+i+'.txt?v='+Date.now(),{cache:'no-store'}).then(function(r){
if(!r.ok)throw new Error('e'+i+' HTTP '+r.status);
return r.text();
});
})).then(function(arr){
var a=arr.map(function(t){return t.trim();});
if(a[0]&&a[0].length>1301&&a[0][1301]==='g')a[0]=a[0].slice(0,1301)+'m'+a[0].slice(1302);
if(a[7]&&a[7].length>1020&&a[7][1020]==='t')a[7]=a[7].slice(0,1020)+'d'+a[7].slice(1021);
if(a[16]&&a[16].length>1023&&a[16][1022]==='z'&&a[16][1023]==='q')a[16]=a[16].slice(0,1022)+'qd'+a[16].slice(1024);
var b64=a.join('');
var bin=atob(b64);
var u8=new Uint8Array(bin.length);
for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}).then(function(ab){
DATA=JSON.parse(new TextDecoder().decode(ab));
return Promise.all([
fetch('./g0.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return[]}),
fetch('./ap0.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return[]}),
fetch('./ap1.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return[]}),
fetch('./m0.json?v='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return[]})
]).then(function(extras){
var by={};
(DATA.items||[]).forEach(function(x){by[String(x.c)]=x;});
extras.forEach(function(arr){(arr||[]).forEach(function(x){
var c=String(x.c);
if(!by[c])by[c]=x;
else if(x.k==='Apple'||x.k==='貴金屬')by[c].k=x.k;
});});
DATA.items=Object.keys(by).map(function(k){return by[k];});
recordPrices(DATA.items,DATA.updated||'2026-11-16');
buildTabs();buildBrands();render();
return DATA;
});
});
}
document.querySelectorAll('th[data-s]').forEach(function(th){th.onclick=function(){var s=th.getAttribute('data-s');if(SORT===s)SORT_DIR=-SORT_DIR;else{SORT=s;SORT_DIR=(s==='name'||s==='brand'||s==='cat'||s==='code')?1:-1}render()}});
document.getElementById('tbody').addEventListener('click',function(e){var star=e.target.closest('.star[data-c]');if(star){toggleFav(star.getAttribute('data-c'));return}var br=e.target.closest('.col-brand[data-brand]');if(br){BRAND=br.getAttribute('data-brand');if(CAT!=='收藏'){CAT='全部';buildTabs()}buildBrands();render()}});
document.getElementById('q').addEventListener('input',function(e){Q=(e.target.value||'').trim().toLowerCase();render()});
document.getElementById('btnStock').onclick=function(){ONLY_STOCK=!ONLY_STOCK;this.textContent=ONLY_STOCK?'顯示全部':'只看有貨';this.classList.toggle('on',ONLY_STOCK);render()};
document.getElementById('btnSave').onclick=function(){ONLY_SAVE=!ONLY_SAVE;this.textContent=ONLY_SAVE?'顯示全部':'只看有折價';this.classList.toggle('on',ONLY_SAVE);render()};
var btnActive=document.getElementById('btnActive');if(btnActive){btnActive.classList.toggle('on',ONLY_ACTIVE);btnActive.textContent=ONLY_ACTIVE?'隱藏過期':'顯示過期';btnActive.onclick=function(){ONLY_ACTIVE=!ONLY_ACTIVE;this.textContent=ONLY_ACTIVE?'隱藏過期':'顯示過期';this.classList.toggle('on',ONLY_ACTIVE);render()}};
document.getElementById('btnCsv').onclick=exportCsv;
document.getElementById('btnRefresh').onclick=function(){var btn=this;btn.disabled=true;btn.textContent='更新中…';loadData().then(function(){btn.textContent='✅ 已重載';setTimeout(function(){btn.textContent='🔄 更新';btn.disabled=false},1400)}).catch(function(e){document.getElementById('meta').textContent='更新失敗：'+(e.message||e);btn.textContent='🔄 更新';btn.disabled=false})};
loadData().catch(function(e){document.getElementById('meta').textContent='載入失敗：'+(e.message||e)});
