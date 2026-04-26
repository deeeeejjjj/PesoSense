/* ============================================================
   PesoSense — Smart Budgeting for Boarding Students
   ============================================================ */

/* ── Config ──────────────────────────────────────── */
const BASE = window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '');
const API  = {
  tx:         BASE + '/api/transactions.php',
  bud:        BASE + '/api/budgets.php',
  cats:       BASE + '/api/categories.php',
  auth:       BASE + '/api/auth.php',
  allowances: BASE + '/api/allowances.php',
  summary:    BASE + '/api/summary.php',
  settings:   BASE + '/api/settings.php',
  upcoming:   BASE + '/api/upcoming.php',
};

/* ── State ───────────────────────────────────────── */
let TX=[], BU=[], CATS=[];
let delT = { type:null, id:null };
let lcInst=null, dcInst=null, nwInst=null;
let useMock=false, mId=20;

/* ── 10 Student Categories ───────────────────────── */
const MOCK_CATS = [
  {id:1,  name:'Rent / Accommodation', icon:'house-door',       color:'#16A34A', type:'need'},
  {id:2,  name:'Utilities',            icon:'lightning-charge', color:'#F59E0B', type:'need'},
  {id:3,  name:'Food / Meals',         icon:'egg-fried',        color:'#EF4444', type:'need'},
  {id:4,  name:'Transportation',       icon:'bus-front',        color:'#3B82F6', type:'need'},
  {id:5,  name:'School Expenses',      icon:'book',             color:'#8B5CF6', type:'need'},
  {id:6,  name:'Personal & Hygiene',   icon:'droplet',          color:'#06B6D4', type:'need'},
  {id:7,  name:'Laundry',              icon:'basket',           color:'#10B981', type:'need'},
  {id:8,  name:'Load / Mobile Data',   icon:'phone',            color:'#F97316', type:'want'},
  {id:9,  name:'Miscellaneous',        icon:'tools',            color:'#6B7280', type:'want'},
  {id:10, name:'Leisure / Allowance',  icon:'emoji-smile',      color:'#EC4899', type:'want'},
];

/* ── Mock Data ───────────────────────────────────── */
function dago(d){ const x=new Date(); x.setDate(x.getDate()-d); return x.toISOString().split('T')[0]; }

const MOCK_TX = [
  {id:1,  type:'income',  category_id:null, category_name:'Allowance',           icon:'arrow-down-circle', color:'#16A34A', description:'Weekly Allowance - Parents',   amount:3500, transaction_date:dago(3),  notes:'Week 3'},
  {id:2,  type:'income',  category_id:null, category_name:'Income',              icon:'briefcase',         color:'#3B82F6', description:'Part-time Tutoring Salary',   amount:4500, transaction_date:dago(7),  notes:'Math tutoring'},
  {id:3,  type:'income',  category_id:null, category_name:'Scholarship',         icon:'award',             color:'#8B5CF6', description:'CHED Scholarship Stipend',    amount:2000, transaction_date:dago(1),  notes:'Monthly stipend'},
  {id:4,  type:'expense', category_id:1,   category_name:'Rent / Accommodation', icon:'house-door',        color:'#16A34A', description:'Monthly Rent - Bed Space',    amount:2500, transaction_date:dago(14), notes:'Paid for the month'},
  {id:5,  type:'expense', category_id:2,   category_name:'Utilities',            icon:'lightning-charge',  color:'#F59E0B', description:'Electric Bill Share',          amount:450,  transaction_date:dago(10), notes:'Shared w/ 3 roommates'},
  {id:6,  type:'expense', category_id:2,   category_name:'Utilities',            icon:'lightning-charge',  color:'#F59E0B', description:'Globe Prepaid WiFi 30-Day',   amount:299,  transaction_date:dago(5),  notes:'Unlimited'},
  {id:7,  type:'expense', category_id:3,   category_name:'Food / Meals',         icon:'egg-fried',         color:'#EF4444', description:'Carinderia - Lunch & Dinner',  amount:120,  transaction_date:dago(0),  notes:'Daily meals'},
  {id:8,  type:'expense', category_id:3,   category_name:'Food / Meals',         icon:'egg-fried',         color:'#EF4444', description:'Jollijeep Merienda',           amount:55,   transaction_date:dago(1),  notes:'Afternoon snack'},
  {id:9,  type:'expense', category_id:3,   category_name:'Food / Meals',         icon:'egg-fried',         color:'#EF4444', description:'Grocery - Instant Noodles',   amount:380,  transaction_date:dago(4),  notes:'Weekly groceries'},
  {id:10, type:'expense', category_id:4,   category_name:'Transportation',       icon:'bus-front',         color:'#3B82F6', description:'Jeepney Fare to School',       amount:60,   transaction_date:dago(0),  notes:'Daily x2'},
  {id:11, type:'expense', category_id:4,   category_name:'Transportation',       icon:'bus-front',         color:'#3B82F6', description:'Tricycle - Late Night',        amount:40,   transaction_date:dago(2),  notes:''},
  {id:12, type:'expense', category_id:5,   category_name:'School Expenses',      icon:'book',              color:'#8B5CF6', description:'Printing - Thesis Chapter',    amount:85,   transaction_date:dago(3),  notes:'17 pages'},
  {id:13, type:'expense', category_id:5,   category_name:'School Expenses',      icon:'book',              color:'#8B5CF6', description:'Bond Paper & Pens',            amount:75,   transaction_date:dago(6),  notes:'School supplies'},
  {id:14, type:'expense', category_id:6,   category_name:'Personal & Hygiene',   icon:'droplet',           color:'#06B6D4', description:'Shampoo & Conditioner',        amount:89,   transaction_date:dago(7),  notes:'Head & Shoulders'},
  {id:15, type:'expense', category_id:6,   category_name:'Personal & Hygiene',   icon:'droplet',           color:'#06B6D4', description:'Toothpaste & Soap',            amount:55,   transaction_date:dago(7),  notes:'Colgate + Safeguard'},
  {id:16, type:'expense', category_id:7,   category_name:'Laundry',              icon:'basket',            color:'#10B981', description:'Laundry Shop - 3kg',           amount:120,  transaction_date:dago(5),  notes:'Every 2 weeks'},
  {id:17, type:'expense', category_id:8,   category_name:'Load / Mobile Data',   icon:'phone',             color:'#F97316', description:'GigaSurf 99 - SMART',          amount:99,   transaction_date:dago(3),  notes:'7-day data'},
  {id:18, type:'expense', category_id:9,   category_name:'Miscellaneous',        icon:'tools',             color:'#6B7280', description:'Chair Repair Contribution',    amount:30,   transaction_date:dago(8),  notes:'Shared repair'},
  {id:19, type:'expense', category_id:10,  category_name:'Leisure / Allowance',  icon:'emoji-smile',       color:'#EC4899', description:'Jollibee with Blockmates',     amount:185,  transaction_date:dago(2),  notes:'Post-exam'},
];

const MOCK_BU = [
  {id:1, category_id:1,  category_name:'Rent / Accommodation', icon:'house-door',       color:'#16A34A', cat_type:'need', budget_limit:2500, spent:2500, month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:2, category_id:2,  category_name:'Utilities',            icon:'lightning-charge', color:'#F59E0B', cat_type:'need', budget_limit:800,  spent:749,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:3, category_id:3,  category_name:'Food / Meals',         icon:'egg-fried',        color:'#EF4444', cat_type:'need', budget_limit:3000, spent:555,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:4, category_id:4,  category_name:'Transportation',       icon:'bus-front',        color:'#3B82F6', cat_type:'need', budget_limit:1200, spent:100,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:5, category_id:5,  category_name:'School Expenses',      icon:'book',             color:'#8B5CF6', cat_type:'need', budget_limit:600,  spent:160,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:6, category_id:6,  category_name:'Personal & Hygiene',   icon:'droplet',          color:'#06B6D4', cat_type:'need', budget_limit:400,  spent:144,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:7, category_id:7,  category_name:'Laundry',              icon:'basket',           color:'#10B981', cat_type:'need', budget_limit:300,  spent:120,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:8, category_id:8,  category_name:'Load / Mobile Data',   icon:'phone',            color:'#F97316', cat_type:'want', budget_limit:300,  spent:99,   month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:9, category_id:9,  category_name:'Miscellaneous',        icon:'tools',            color:'#6B7280', cat_type:'want', budget_limit:200,  spent:30,   month:new Date().getMonth()+1, year:new Date().getFullYear()},
  {id:10,category_id:10, category_name:'Leisure / Allowance',  icon:'emoji-smile',      color:'#EC4899', cat_type:'want', budget_limit:500,  spent:185,  month:new Date().getMonth()+1, year:new Date().getFullYear()},
];

const TIPS = [
  "Set aside your rent money FIRST every time you receive your allowance.",
  "The 50-30-20 rule: 50% needs, 30% wants, 20% savings — even ₱200/month saved adds up!",
  "Cook your own meals even once a day — it can save ₱50-80 per meal.",
  "Walk short distances instead of taking a tricycle — saves ₱20-40 per trip.",
  "Buy school supplies in bulk at the start of the semester for bigger savings.",
  "Share streaming subscriptions with a blockmate — split the cost monthly.",
  "Bring a refillable water tumbler to school — avoid buying bottled water daily.",
  "Track every peso you spend for a week — you'll be surprised where it goes.",
  "Avoid borrowing for 'wants' like food trips — enjoy when you can actually afford it.",
  "Keep a ₱500 emergency fund that you never touch unless truly necessary.",
];

/* ── API ─────────────────────────────────────────── */
async function aFetch(url, opts={}) {
  if (useMock) return null;
  try {
    const r = await fetch(url, { headers:{'Content-Type':'application/json'}, ...opts });
    return await r.json();
  } catch(e) { useMock=true; return null; }
}

/* ══════════════════════════════════════════════════
   SIDEBAR & MOBILE NAV
══════════════════════════════════════════════════ */
function openSidebar() {
  document.getElementById('sb').classList.add('open');
  document.getElementById('sb-overlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}
function closeSidebar() {
  document.getElementById('sb').classList.remove('open');
  document.getElementById('sb-overlay').classList.remove('show');
  document.body.style.overflow = '';
}

/* ── Navigation ──────────────────────────────────── */
function nav(p, btn) {
  document.querySelectorAll('.pg').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.sb-link').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.bn-btn').forEach(x => x.classList.remove('active'));

  document.getElementById('pg-' + p).classList.add('active');
  if (btn) btn.classList.add('active');

  // Sync bottom nav
  const bnMap = {dashboard:'bn-dash', expenses:'bn-exp', allowance:'bn-inc', budget:'bn-bud', reports:'bn-rpt'};
  const bnId = bnMap[p];
  if (bnId) { const el = document.getElementById(bnId); if (el) el.classList.add('active'); }

  const titles = {dashboard:'Dashboard', expenses:'Expenses', allowance:'Allowance & Income', budget:'Budget Limits', reports:'Monthly Reports', tips:'Money Tips'};
  document.getElementById('ptitle').textContent = titles[p] || p;

  closeSidebar();

  if (p==='dashboard') loadDash();
  if (p==='expenses')  loadExpenses();
  if (p==='allowance') loadAllowance();
  if (p==='budget')    loadBudget();
  if (p==='reports')   loadReports();
  if (p==='tips')      loadTips();
}

/* ══════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════ */
async function loadDash() {
  const h = new Date().getHours();
  const sess = JSON.parse(localStorage.getItem('ps_session') || '{}');
  const firstName = (sess.name || 'Juan').split(' ')[0];
  document.getElementById('greeting').textContent =
    (h<12?'Good Morning':h<18?'Good Afternoon':'Good Evening') +
    ', ' + firstName + '! ' + (h<12?'☀️':h<18?'🌤️':'🌙');
  document.getElementById('ds-date').textContent =
    new Date().toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  document.getElementById('tip-txt').textContent = TIPS[Math.floor(Math.random()*TIPS.length)];

  const [td, bd] = await Promise.all([aFetch(API.tx+'?limit=200'), aFetch(API.bud)]);
  TX   = td?.data  || (useMock ? [...MOCK_TX] : []);
  BU   = bd?.data  || (useMock ? [...MOCK_BU] : []);
  CATS = MOCK_CATS;

  const inc   = TX.filter(t=>t.type==='income').reduce((s,t)=>s+parseFloat(t.amount),0);
  const exp   = TX.filter(t=>t.type==='expense').reduce((s,t)=>s+parseFloat(t.amount),0);
  const rem   = inc-exp;
  const days  = new Date().getDate();
  const daily = days>0 ? exp/days : 0;

  document.getElementById('ds-income').textContent    = peso(inc);
  document.getElementById('ds-expense').textContent   = peso(exp);
  document.getElementById('ds-remaining').textContent = peso(rem);
  document.getElementById('ds-daily').textContent     = peso(daily);
  document.getElementById('sbc').textContent          = TX.filter(t=>t.type==='expense').length;

  const rate = inc>0 ? Math.max(0,Math.min(100,Math.round((rem/inc)*100))) : 0;
  document.getElementById('gpct').textContent            = rate+'%';
  document.getElementById('garc').style.strokeDashoffset = 172.8*(1-rate/100);

  const today     = new Date();
  const nextFirst = new Date(today.getFullYear(), today.getMonth()+1, 1);
  document.getElementById('days-till-rent').textContent =
    Math.ceil((nextFirst-today)/(1000*60*60*24));

  rCatCards(); rBarChart(); rRecentTx(); rDashBud(); rUpcoming();
}

function rCatCards() {
  const el  = document.getElementById('cat-cards');
  const exp = TX.filter(t=>t.type==='expense');
  el.innerHTML = CATS.map(c => {
    const total = exp.filter(t=>t.category_id===c.id).reduce((s,t)=>s+parseFloat(t.amount),0);
    return `<div class="cat-card" onclick="filterByCat(${c.id})" style="border-color:${c.color}30">
      <div class="cat-ico-wrap" style="background:${c.color}20;color:${c.color}"><i class="bi bi-${c.icon}"></i></div>
      <div>
        <div class="cat-name">${c.name.split('/')[0].trim()}</div>
        <div class="cat-amt" style="color:${c.color}">${peso(total)}</div>
        <div class="cat-tag ${c.type==='need'?'tag-need':'tag-want'}">${c.type}</div>
      </div>
    </div>`;
  }).join('');
}

function rBarChart() {
  const el  = document.getElementById('bc-el');
  const now = new Date(); const tod = now.getDay();
  const data = Array.from({length:7},(_,i)=>{
    const d  = new Date(now); d.setDate(now.getDate()-now.getDay()+i);
    const ds = d.toISOString().split('T')[0];
    return {
      exp:TX.filter(t=>t.type==='expense'&&t.transaction_date===ds).reduce((s,t)=>s+parseFloat(t.amount),0),
      inc:TX.filter(t=>t.type==='income' &&t.transaction_date===ds).reduce((s,t)=>s+parseFloat(t.amount),0),
    };
  });
  const mx = Math.max(...data.flatMap(d=>[d.exp,d.inc]),1);
  el.innerHTML = data.map((d,i)=>{
    const eH=Math.max(5,Math.round((d.exp/mx)*95));
    const iH=Math.max(5,Math.round((d.inc/mx)*95));
    const isT = i===tod;
    return `<div class="bcol">
      <div class="bpct">${isT&&d.exp>0?Math.round((d.exp/mx)*100)+'%':''}</div>
      <div class="bpair">
        <div class="bbar ${isT?'dk':'lt'}" style="height:${eH}px;width:11px"></div>
        <div class="bbar ${isT?'ac':'dk'}" style="height:${iH}px;width:11px;opacity:${isT?1:.35}"></div>
      </div>
    </div>`;
  }).join('');
}

function rRecentTx() {
  const el  = document.getElementById('ds-rtx');
  const txs = TX.filter(t=>t.type==='expense').slice(0,5);
  if (!txs.length) { el.innerHTML='<div class="empty"><i class="bi bi-inbox"></i><p>No expenses yet</p></div>'; return; }
  el.innerHTML = txs.map(t=>`
    <div class="txr">
      <div class="txic" style="background:${t.color}20;color:${t.color}"><i class="bi bi-${t.icon}"></i></div>
      <div style="flex:1;min-width:0">
        <div class="txn" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.description)}</div>
        <div class="txm">${esc(t.category_name||'')}</div>
      </div>
      <div class="txa expense">−${peso(t.amount)}</div>
    </div>`).join('');
}

function rDashBud() {
  const el = document.getElementById('ds-bud');
  if (!BU.length) { el.innerHTML='<div class="empty"><i class="bi bi-pie-chart"></i><p>No budgets set</p></div>'; return; }
  el.innerHTML = BU.slice(0,5).map(b=>{
    const p = Math.min(100,Math.round((b.spent/b.budget_limit)*100));
    const c = p>=90?'var(--red)':p>=70?'var(--amb)':'var(--gm)';
    return `<div class="br">
      <div class="bi2">
        <span class="bc-name" style="font-size:11.5px"><i class="bi bi-${b.icon}" style="color:${b.color}"></i>${esc(b.category_name)}</span>
        <span class="bv">${peso(b.spent)}/${peso(b.budget_limit)}</span>
      </div>
      <div class="bt"><div class="bf" style="width:${p}%;background:${c}"></div></div>
    </div>`;
  }).join('');
}

async function rUpcoming() {
  const el = document.getElementById('upcoming-list');
  const d  = await aFetch(API.upcoming);
  const items = d?.data || [
    {label:'Rent Due',      amount:2500, icon:'house-door',       color:'var(--gm)', type:'expense'},
    {label:'Electric Bill', amount:450,  icon:'lightning-charge', color:'var(--amb)', type:'expense'},
    {label:'WiFi Renewal',  amount:299,  icon:'wifi',             color:'var(--blu)', type:'expense'},
  ];
  if (!items.length) {
    el.innerHTML = '<div style="font-size:12px;color:var(--g400)">No upcoming bills detected.</div>';
    return;
  }
  el.innerHTML = items.map(u => {
    const label  = u.description || u.label || 'Bill';
    const amt    = u.amount;
    const color  = u.type === 'income' ? 'var(--gm)' : 'var(--red)';
    const prefix = u.type === 'income' ? '+' : '−';
    const days   = u.days_until != null ? `<span style="font-size:10px;color:var(--g400);margin-left:4px">in ${u.days_until}d</span>` : '';
    return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12px">
      <span style="display:flex;align-items:center;gap:5px;font-weight:600;color:var(--g700)">
        <i class="bi bi-${u.icon||'cash'}" style="color:${u.color||color}"></i>${esc(label)}${days}
      </span>
      <span style="font-weight:800;color:${color};font-family:'JetBrains Mono',monospace">${prefix}₱${parseFloat(amt).toLocaleString()}</span>
    </div>`;
  }).join('');
}

/* ══════════════════════════════════════════════════
   EXPENSES
══════════════════════════════════════════════════ */
function filterByCat(id) {
  nav('expenses', document.querySelectorAll('.sb-link')[1]);
  setTimeout(()=>{ document.getElementById('exp-filter-cat').value=id; loadExpenses(); },100);
}

async function loadExpenses() {
  const catId = document.getElementById('exp-filter-cat')?.value||'';
  const d     = await aFetch(API.tx+'?limit=200'+(catId?'&category='+catId:''));
  TX          = d?.data||(useMock?[...MOCK_TX]:[]);
  let txs     = TX.filter(t=>t.type==='expense');
  if (catId) txs = txs.filter(t=>t.category_id===parseInt(catId));
  document.getElementById('sbc').textContent = TX.filter(t=>t.type==='expense').length;

  const sel = document.getElementById('exp-filter-cat');
  if (sel.options.length<=1) CATS.forEach(c=>{ const o=document.createElement('option'); o.value=c.id; o.textContent=c.name; sel.appendChild(o); });
  rExpTbl(txs);
}

function rExpTbl(list) {
  const tb = document.getElementById('exp-tbody');
  if (!list.length) { tb.innerHTML=`<tr><td colspan="7"><div class="empty"><i class="bi bi-inbox"></i><p>No expenses found</p></div></td></tr>`; return; }
  tb.innerHTML = list.map((t,i)=>`<tr>
    <td style="color:var(--g400);font-size:11px">${i+1}</td>
    <td style="font-weight:700">${esc(t.description)}</td>
    <td><span style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;padding:2px 9px;border-radius:20px;background:${t.color||'#eee'}20;color:${t.color||'#666'}">
      <i class="bi bi-${t.icon||'tag'}"></i>${esc(t.category_name||'—')}
    </span></td>
    <td class="txa expense" style="margin-left:0">−${peso(t.amount)}</td>
    <td style="color:var(--g400);font-size:11.5px">${fmtD(t.transaction_date)}</td>
    <td style="font-size:11.5px;color:var(--g500)">${esc(t.notes||'—')}</td>
    <td><div class="d-flex gap-1">
      <button class="txbtn e" onclick="editTx(${t.id})"><i class="bi bi-pencil"></i></button>
      <button class="txbtn d" onclick="askDel('transaction',${t.id})"><i class="bi bi-trash"></i></button>
    </div></td>
  </tr>`).join('');
}

function onSearch(q) {
  rExpTbl(TX.filter(t=>t.type==='expense'&&(
    t.description.toLowerCase().includes(q.toLowerCase())||
    (t.category_name||'').toLowerCase().includes(q.toLowerCase())
  )));
}

/* ══════════════════════════════════════════════════
   ALLOWANCE
══════════════════════════════════════════════════ */
async function loadAllowance() {
  const d  = await aFetch(API.tx+'?limit=200');
  TX       = d?.data||(useMock?[...MOCK_TX]:[]);
  const inc = TX.filter(t=>t.type==='income');

  const parents = inc.filter(t=>/parent|allowance|family|nanay|tatay|mama|papa/i.test(t.description)).reduce((s,t)=>s+parseFloat(t.amount),0);
  const job     = inc.filter(t=>/tutor|job|work|part.?time|salary|gig|freelanc/i.test(t.description)).reduce((s,t)=>s+parseFloat(t.amount),0);
  const scholar = inc.filter(t=>/scholar|ched|stipend|grant/i.test(t.description)).reduce((s,t)=>s+parseFloat(t.amount),0);

  document.getElementById('inc-parents').textContent    = peso(parents);
  document.getElementById('inc-job').textContent        = peso(job);
  document.getElementById('inc-scholarship').textContent = peso(scholar);

  const tb = document.getElementById('inc-tbody');
  if (!inc.length) { tb.innerHTML=`<tr><td colspan="6"><div class="empty"><i class="bi bi-inbox"></i><p>No income recorded yet</p></div></td></tr>`; return; }
  tb.innerHTML = inc.map((t,i)=>`<tr>
    <td style="color:var(--g400);font-size:11px">${i+1}</td>
    <td style="font-weight:700">${esc(t.description)}</td>
    <td class="txa income" style="margin-left:0">+${peso(t.amount)}</td>
    <td style="color:var(--g400);font-size:11.5px">${fmtD(t.transaction_date)}</td>
    <td style="font-size:11.5px;color:var(--g500)">${esc(t.notes||'—')}</td>
    <td><div class="d-flex gap-1">
      <button class="txbtn e" onclick="editTx(${t.id})"><i class="bi bi-pencil"></i></button>
      <button class="txbtn d" onclick="askDel('transaction',${t.id})"><i class="bi bi-trash"></i></button>
    </div></td>
  </tr>`).join('');
}

/* ══════════════════════════════════════════════════
   BUDGET
══════════════════════════════════════════════════ */
async function loadBudget() {
  const d  = await aFetch(API.bud);
  BU       = d?.data||(useMock?[...MOCK_BU]:[]);
  const el = document.getElementById('budg');
  if (!BU.length) { el.innerHTML='<div class="col-12"><div class="empty"><i class="bi bi-pie-chart"></i><p>No budgets set yet</p></div></div>'; return; }
  el.innerHTML = BU.map(b=>{
    const p    = Math.min(100,Math.round((b.spent/b.budget_limit)*100));
    const left = Math.max(0,b.budget_limit-b.spent);
    const c    = p>=90?'var(--red)':p>=70?'var(--amb)':'var(--gm)';
    const over = p>=100;
    return `<div class="col-md-4 col-6"><div class="card h-100"><div class="cb">
      <div class="d-flex justify-content-between align-items-start mb-3">
        <div>
          <div style="display:flex;align-items:center;gap:7px;font-size:13.5px;font-weight:800">
            <span style="width:28px;height:28px;border-radius:7px;background:${b.color}20;color:${b.color};display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="bi bi-${b.icon}"></i></span>
            ${esc(b.category_name)}
          </div>
          <div style="font-size:11px;color:${over?'var(--red)':'var(--g400)'};margin-top:4px;font-weight:600">${over?'⚠️ Over budget!':'₱'+left.toLocaleString()+' remaining'}</div>
        </div>
        <div class="d-flex gap-1">
          <button class="txbtn e" onclick="editBud(${b.id})"><i class="bi bi-pencil"></i></button>
          <button class="txbtn d" onclick="askDel('budget',${b.id})"><i class="bi bi-trash"></i></button>
        </div>
      </div>
      <div style="font-size:28px;font-weight:800;color:${c};font-family:'JetBrains Mono',monospace;letter-spacing:-1px">${p}%</div>
      <div style="font-size:11px;color:var(--g400);margin-bottom:9px;font-family:'JetBrains Mono',monospace">${peso(b.spent)} of ${peso(b.budget_limit)}</div>
      <div class="bt"><div class="bf" style="width:${p}%;background:${c}"></div></div>
      <div style="margin-top:8px"><span class="cat-tag ${b.cat_type==='need'?'tag-need':'tag-want'}">${b.cat_type}</span></div>
    </div></div></div>`;
  }).join('');
}

/* ══════════════════════════════════════════════════
   REPORTS
══════════════════════════════════════════════════ */
async function loadReports() {
  const d   = await aFetch(API.tx+'?limit=200');
  const txs = d?.data||(useMock?[...MOCK_TX]:[]);
  const inc = txs.filter(t=>t.type==='income').reduce((s,t)=>s+parseFloat(t.amount),0);
  const exp = txs.filter(t=>t.type==='expense').reduce((s,t)=>s+parseFloat(t.amount),0);

  document.getElementById('rpt-inc').textContent = peso(inc);
  document.getElementById('rpt-exp').textContent = peso(exp);
  document.getElementById('rpt-sav').textContent = peso(inc-exp);
  document.getElementById('rpt-cnt').textContent = txs.filter(t=>t.type==='expense').length;

  const mos = get6Mo();
  const ml  = mos.map(m=>{const[y,mo]=m.split('-');return new Date(y,mo-1).toLocaleString('default',{month:'short'});});
  const mi  = mos.map(m=>txs.filter(t=>t.type==='income'  &&t.transaction_date?.startsWith(m)).reduce((s,t)=>s+parseFloat(t.amount),0));
  const me  = mos.map(m=>txs.filter(t=>t.type==='expense' &&t.transaction_date?.startsWith(m)).reduce((s,t)=>s+parseFloat(t.amount),0));

  if (lcInst) lcInst.destroy();
  lcInst = new Chart(document.getElementById('lc').getContext('2d'),{
    type:'line',
    data:{labels:ml,datasets:[
      {label:'Income/Allowance',data:mi,borderColor:'#16A34A',backgroundColor:'rgba(22,163,74,.1)',tension:.4,fill:true,pointRadius:4,pointBackgroundColor:'#16A34A'},
      {label:'Expenses',data:me,borderColor:'#EF4444',backgroundColor:'rgba(239,68,68,.08)',tension:.4,fill:true,pointRadius:4,pointBackgroundColor:'#EF4444'},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{position:'top',labels:{font:{family:'Plus Jakarta Sans',size:12},usePointStyle:true}}},
      scales:{
        x:{grid:{display:false},ticks:{font:{family:'Plus Jakarta Sans',size:11}}},
        y:{grid:{color:'#F3F4F6'},ticks:{font:{family:'Plus Jakarta Sans',size:11},callback:v=>'₱'+pesoK(v)}},
      },
    },
  });

  const cats={};
  txs.filter(t=>t.type==='expense').forEach(t=>{const k=t.category_name||'Other';cats[k]=(cats[k]||0)+parseFloat(t.amount);});
  if (dcInst) dcInst.destroy();
  dcInst = new Chart(document.getElementById('dc').getContext('2d'),{
    type:'doughnut',
    data:{labels:Object.keys(cats),datasets:[{data:Object.values(cats),backgroundColor:CATS.map(c=>c.color),borderWidth:0,hoverOffset:5}]},
    options:{cutout:'62%',responsive:true,maintainAspectRatio:false,
      plugins:{legend:{position:'right',labels:{font:{family:'Plus Jakarta Sans',size:11},usePointStyle:true,boxWidth:10}},
               tooltip:{callbacks:{label:c=>` ${c.label}: ${peso(c.raw)}`}}},
    },
  });

  const needs=txs.filter(t=>t.type==='expense'&&CATS.find(c=>c.id===t.category_id)?.type==='need').reduce((s,t)=>s+parseFloat(t.amount),0);
  const wants=txs.filter(t=>t.type==='expense'&&CATS.find(c=>c.id===t.category_id)?.type==='want').reduce((s,t)=>s+parseFloat(t.amount),0);
  if (nwInst) nwInst.destroy();
  nwInst = new Chart(document.getElementById('nwc').getContext('2d'),{
    type:'doughnut',
    data:{labels:['Needs (Essential)','Wants (Optional)'],datasets:[{data:[needs,wants],backgroundColor:['#16A34A','#F59E0B'],borderWidth:0,hoverOffset:5}]},
    options:{cutout:'60%',responsive:true,maintainAspectRatio:false,
      plugins:{legend:{position:'bottom',labels:{font:{family:'Plus Jakarta Sans',size:12},usePointStyle:true}},
               tooltip:{callbacks:{label:c=>` ${c.label}: ${peso(c.raw)}`}}},
    },
  });

  const sorted = Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const maxAmt = sorted[0]?.[1]||1;
  document.getElementById('top-cats').innerHTML = sorted.map(([name,amt])=>{
    const cat = CATS.find(c=>c.name===name);
    const pct = Math.round((amt/maxAmt)*100);
    return `<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:12.5px;font-weight:700">
        <span style="display:flex;align-items:center;gap:6px;color:${cat?.color||'#666'}"><i class="bi bi-${cat?.icon||'tag'}"></i>${name}</span>
        <span class="mono" style="font-size:12px">${peso(amt)}</span>
      </div>
      <div class="bt"><div class="bf" style="width:${pct}%;background:${cat?.color||'#999'}"></div></div>
    </div>`;
  }).join('');
}

/* ══════════════════════════════════════════════════
   TIPS
══════════════════════════════════════════════════ */
function loadTips() {
  const tips = [
    {ico:'house-door',       color:'var(--gm)',  title:'Prioritize Rent First',    body:'As soon as you get your allowance, set aside your rent money immediately. This is your biggest fixed expense as a boarder.'},
    {ico:'egg-fried',        color:'var(--red)', title:'Save on Food',              body:'Buy rice and canned goods in bulk. Cook your own meals even twice a week. Carinderia meals (~₱40-70) are cheaper than fastfood.'},
    {ico:'bus-front',        color:'var(--blu)', title:'Smart Commuting',           body:'Walk short distances instead of riding. Use student discounts on public transit. Avoid rush-hour tricycles that charge extra.'},
    {ico:'book',             color:'var(--pur)', title:'School Supply Savings',     body:'Buy supplies at the start of the sem in bulk. Share textbooks with blockmates or borrow from the library.'},
    {ico:'lightning-charge', color:'var(--amb)', title:'Cut Utility Costs',         body:'Unplug chargers when not in use. Use natural light during daytime. Share a WiFi plan with roommates.'},
    {ico:'droplet',          color:'var(--cyn)', title:'Hygiene on a Budget',       body:'Buy personal care products in sachets or bote-bote. Use multi-purpose soap. Buy generic brands — they work just as well.'},
    {ico:'basket',           color:'var(--teal)',title:'Laundry Hacks',             body:'Wash light clothes by hand to save on laundry shop fees. Do laundry every 2 weeks to save water and detergent.'},
    {ico:'phone',            color:'var(--org)', title:'Data Savings',              body:'Use school or boarding house WiFi whenever possible. Buy weekly data promos instead of daily to save more.'},
    {ico:'piggy-bank',       color:'var(--gdk)', title:'Save ₱200/Week',           body:'Even saving ₱200 every week means ₱800/month or ₱9,600/year — enough for emergency or semester fees!'},
    {ico:'emoji-smile',      color:'var(--pnk)', title:'Enjoy Wisely',             body:'Budget for fun too! Set a ₱300-500 monthly leisure limit so you can enjoy without guilt. Saying yes to yourself is okay — just planned.'},
  ];
  document.getElementById('tips-grid').innerHTML = tips.map(t=>`
    <div class="col-md-4 col-sm-6"><div class="card h-100"><div class="cb">
      <div style="width:40px;height:40px;border-radius:11px;background:${t.color}20;color:${t.color};display:flex;align-items:center;justify-content:center;font-size:18px;margin-bottom:12px"><i class="bi bi-${t.ico}"></i></div>
      <div style="font-size:14px;font-weight:800;margin-bottom:6px">${t.title}</div>
      <div style="font-size:12.5px;color:var(--g500);line-height:1.6">${t.body}</div>
    </div></div></div>`).join('');
}

/* ══════════════════════════════════════════════════
   MODALS
══════════════════════════════════════════════════ */
function om(id) { document.getElementById(id).classList.add('open'); }
function cm(id) { document.getElementById(id).classList.remove('open'); }

function openTxM(type='expense') {
  document.getElementById('txmt').textContent = type==='expense'?'Add Expense':'Record Allowance / Income';
  document.getElementById('txid').value=''; document.getElementById('txam').value='';
  document.getElementById('txds').value=''; document.getElementById('txnt').value='';
  document.getElementById('txdt').value=new Date().toISOString().split('T')[0];
  sTy(type); rCatPicker(); om('txM');
}

function rCatPicker(selId=null) {
  document.getElementById('cat-picker').innerHTML = CATS.map(c=>`
    <button type="button" class="cp-btn ${selId===c.id?'sel':''}" onclick="selCat(${c.id},this)">
      <span class="cp-ico" style="color:${c.color}"><i class="bi bi-${c.icon}"></i></span>
      <span class="cp-lbl">${c.name.split('/')[0].replace('Leisure','Fun').trim()}</span>
    </button>`).join('');
}
function selCat(id,btn) {
  document.querySelectorAll('.cp-btn').forEach(b=>b.classList.remove('sel'));
  btn.classList.add('sel'); document.getElementById('txcat').value=id;
}
function sTy(t) {
  document.getElementById('txty').value=t;
  document.getElementById('btin').className='tybtn'+(t==='income'?' ty-i':'');
  document.getElementById('btex').className='tybtn'+(t==='expense'?' ty-e':'');
  document.getElementById('cat-picker-wrap').style.display=t==='expense'?'block':'none';
}
function editTx(id) {
  const t=TX.find(x=>x.id===id); if(!t)return;
  document.getElementById('txmt').textContent=t.type==='expense'?'Edit Expense':'Edit Income';
  document.getElementById('txid').value=t.id; document.getElementById('txam').value=t.amount;
  document.getElementById('txds').value=t.description; document.getElementById('txnt').value=t.notes||'';
  document.getElementById('txdt').value=t.transaction_date;
  sTy(t.type); rCatPicker(t.category_id); document.getElementById('txcat').value=t.category_id||''; om('txM');
}
async function saveTx() {
  const id=document.getElementById('txid').value;
  const amt=parseFloat(document.getElementById('txam').value);
  const desc=document.getElementById('txds').value.trim();
  const date=document.getElementById('txdt').value;
  const type=document.getElementById('txty').value;
  const catId=document.getElementById('txcat').value;
  const notes=document.getElementById('txnt').value.trim();
  if(!amt||!desc||!date){toast('Please fill required fields.','err');return;}
  if(type==='expense'&&!catId){toast('Please select a category.','err');return;}
  const cat=CATS.find(c=>c.id===parseInt(catId));
  const p={type,category_id:catId||null,description:desc,amount:amt,transaction_date:date,notes};
  if(useMock){
    const np={...p,id:id?parseInt(id):mId++,category_name:cat?.name||'',icon:cat?.icon||'tag',color:cat?.color||'#888'};
    if(id){const i=MOCK_TX.findIndex(t=>t.id===parseInt(id));if(i>-1)MOCK_TX[i]=np;} else MOCK_TX.unshift(np);
    TX=[...MOCK_TX]; toast(id?'Updated!':'Saved!','ok');
  }else{
    const r=await aFetch(id?API.tx+'?id='+id:API.tx,{method:id?'PUT':'POST',body:JSON.stringify(p)});
    if(!r?.success){toast(r?.message||'Error','err');return;} toast(id?'Updated!':'Saved!','ok');
  }
  cm('txM'); loadDash();
  if(document.getElementById('pg-expenses').classList.contains('active'))loadExpenses();
  if(document.getElementById('pg-allowance').classList.contains('active'))loadAllowance();
}

function openBudM() {
  document.getElementById('budmt').textContent='Set Budget Limit';
  document.getElementById('b-id').value=''; document.getElementById('b-lim').value='';
  document.getElementById('b-mon').value=new Date().getMonth()+1;
  document.getElementById('b-yr').value=new Date().getFullYear();
  document.getElementById('b-cat').innerHTML=CATS.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');
  om('budM');
}
function editBud(id) {
  const b=BU.find(x=>x.id===id); if(!b)return;
  document.getElementById('budmt').textContent='Edit Budget Limit';
  document.getElementById('b-id').value=b.id; document.getElementById('b-lim').value=b.budget_limit;
  document.getElementById('b-mon').value=b.month; document.getElementById('b-yr').value=b.year;
  document.getElementById('b-cat').innerHTML=CATS.map(c=>`<option value="${c.id}" ${c.id===b.category_id?'selected':''}>${c.name}</option>`).join('');
  om('budM');
}
async function saveBud() {
  const id=document.getElementById('b-id').value;
  const catId=parseInt(document.getElementById('b-cat').value);
  const lim=parseFloat(document.getElementById('b-lim').value);
  const mon=parseInt(document.getElementById('b-mon').value);
  const yr=parseInt(document.getElementById('b-yr').value);
  if(!catId||isNaN(lim)){toast('Fill all fields.','err');return;}
  const cat=CATS.find(c=>c.id===catId);
  const p={category_id:catId,budget_limit:lim,month:mon,year:yr};
  if(useMock){
    if(id){const i=MOCK_BU.findIndex(b=>b.id===parseInt(id));if(i>-1)MOCK_BU[i]={...MOCK_BU[i],...p};}
    else MOCK_BU.push({id:Math.max(0,...MOCK_BU.map(b=>b.id))+1,...p,category_name:cat?.name||'',icon:cat?.icon||'tag',color:cat?.color||'#888',cat_type:cat?.type||'need',spent:0});
    BU=[...MOCK_BU]; toast(id?'Updated!':'Budget set!','ok');
  }else{
    const r=await aFetch(id?API.bud+'?id='+id:API.bud,{method:id?'PUT':'POST',body:JSON.stringify(p)});
    if(!r?.success){toast(r?.message||'Error','err');return;} toast(id?'Updated!':'Budget set!','ok');
  }
  cm('budM'); loadBudget();
}

function askDel(type,id){delT={type,id};om('delM');}
async function confDel(){
  const{type,id}=delT;
  if(useMock){
    if(type==='transaction'){const i=MOCK_TX.findIndex(x=>x.id===id);if(i>-1)MOCK_TX.splice(i,1);TX=[...MOCK_TX];}
    if(type==='budget'){const i=MOCK_BU.findIndex(x=>x.id===id);if(i>-1)MOCK_BU.splice(i,1);BU=[...MOCK_BU];}
    toast('Deleted!','ok');
  }else{
    const u={transaction:API.tx,budget:API.bud};
    const r=await aFetch(u[type]+'?id='+id,{method:'DELETE'});
    if(!r?.success){toast(r?.message||'Error','err');cm('delM');return;} toast('Deleted!','ok');
  }
  cm('delM'); loadDash();
  if(type==='transaction'){loadExpenses();loadAllowance();}
  if(type==='budget')loadBudget();
}

/* ── Timer ───────────────────────────────────────── */
let tS=0,tR=false,tI=null;
function tgl(){tR=!tR;document.getElementById('tico').className=tR?'bi bi-pause-fill':'bi bi-play-fill';if(tR)tI=setInterval(()=>{tS++;rT();},1000);else clearInterval(tI);}
function rst(){clearInterval(tI);tS=0;tR=false;document.getElementById('tico').className='bi bi-play-fill';rT();}
function rT(){const h=Math.floor(tS/3600),m=Math.floor((tS%3600)/60),s=tS%60;document.getElementById('tdisplay').textContent=[h,m,s].map(x=>String(x).padStart(2,'0')).join(':');}

/* ── Helpers ─────────────────────────────────────── */
function peso(n){return'₱'+parseFloat(n||0).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});}
function pesoK(n){const v=parseFloat(n||0);return v>=1000?(v/1000).toFixed(0)+'K':v.toFixed(0);}
function fmtD(d){if(!d)return'';return new Date(d+'T00:00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'});}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function get6Mo(){const r=[];const n=new Date();for(let i=5;i>=0;i--){const d=new Date(n.getFullYear(),n.getMonth()-i,1);r.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'));}return r;}
function toast(msg,type=''){
  const c=document.getElementById('tst');
  const t=document.createElement('div');
  t.className='tn '+type;
  t.innerHTML=`<i class="bi bi-${type==='ok'?'check-circle':type==='err'?'exclamation-circle':'info-circle'}"></i> ${msg}`;
  c.appendChild(t);
  setTimeout(()=>{t.style.opacity='0';t.style.transform='translateX(14px)';t.style.transition='.25s';setTimeout(()=>t.remove(),300);},3200);
}

/* ── Close modals on backdrop ────────────────────── */
document.querySelectorAll('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('open');}));

/* ── Init ────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', ()=>{

  // Sidebar overlay click to close
  document.getElementById('sb-overlay').addEventListener('click', closeSidebar);

  // Close sidebar on resize to desktop
  window.addEventListener('resize', ()=>{
    if(window.innerWidth>=768) closeSidebar();
  });

  // Restore dark mode preference
  if (localStorage.getItem('ps_dark') === '1') applyDark(true);

  // Always start with MOCK_CATS so the UI is ready immediately
  CATS = [...MOCK_CATS];

  // Check for a valid saved session
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem('ps_session') || 'null'); } catch(e) { localStorage.removeItem('ps_session'); }

  if (sess && sess.name) {
    // Returning user — hide auth screen and go to dashboard
    applyUserToUI(sess);
    hideAuthScreen();
    // Upgrade CATS from API in the background (non-blocking)
    aFetch(API.cats).then(r => { if (r?.data?.length) CATS = r.data; });
    loadDash();
  }
  // No valid session — auth screen stays visible, user must log in
});

/* ══════════════════════════════════════════════════
   AUTH — Login / Sign Up / Logout
══════════════════════════════════════════════════ */
function switchAuthTab(tab) {
  document.getElementById('auth-login').style.display  = tab === 'login'  ? '' : 'none';
  document.getElementById('auth-signup').style.display = tab === 'signup' ? '' : 'none';
  document.getElementById('tab-login').classList.toggle('active',  tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
}

function togglePw(id, btn) {
  const inp  = document.getElementById(id);
  const show = inp.type === 'password';
  inp.type   = show ? 'text' : 'password';
  btn.innerHTML = show ? '<i class="bi bi-eye-slash"></i>' : '<i class="bi bi-eye"></i>';
}

async function doAuthLogin() {
  const user = document.getElementById('li-user').value.trim();
  const pass = document.getElementById('li-pass').value;
  const err  = document.getElementById('li-err');
  err.textContent = '';
  if (!user) { err.textContent = 'Please enter your username or email.'; return; }
  if (!pass) { err.textContent = 'Please enter your password.'; return; }

  // Try real backend first
  if (!useMock) {
    const res = await aFetch(API.auth + '?action=login', {
      method: 'POST',
      body: JSON.stringify({ username: user, password: pass }),
    });
    if (res?.success) {
      const u = { name: res.user.full_name, email: res.user.email, course: res.user.course, year: res.user.year_level, dorm: res.user.boarding_house };
      if (document.getElementById('li-rem').checked) localStorage.setItem('ps_session', JSON.stringify(u));
      applyUserToUI(u);
      hideAuthScreen();
      loadDash();
      toast('Welcome back, ' + (res.user.full_name || user).split(' ')[0] + '! 👋', 'ok');
      return;
    } else if (res && !res.success) {
      err.textContent = res.message || 'Incorrect username or password.';
      return;
    }
    // If res is null, aFetch already set useMock=true — fall through to localStorage
  }

  // Offline / mock fallback — original localStorage logic
  const accounts = JSON.parse(localStorage.getItem('ps_accounts') || '[]');
  const found    = accounts.find(a => (a.email === user || a.name === user) && a.pass === pass);
  if (accounts.length > 0 && !found) { err.textContent = 'Incorrect username or password.'; return; }
  const u = found || { name: user.split('@')[0] || user, email: user, course: '', year: '', dorm: '' };
  if (document.getElementById('li-rem').checked) localStorage.setItem('ps_session', JSON.stringify(u));
  applyUserToUI(u);
  hideAuthScreen();
  loadDash();
  toast('Welcome back, ' + u.name.split(' ')[0] + '! 👋', 'ok');
}

async function doAuthSignup() {
  const name   = document.getElementById('su-name').value.trim();
  const year   = document.getElementById('su-year').value;
  const course = document.getElementById('su-course').value.trim();
  const dorm   = document.getElementById('su-dorm').value.trim();
  const email  = document.getElementById('su-email').value.trim();
  const pass   = document.getElementById('su-pass').value;
  const pass2  = document.getElementById('su-pass2').value;
  const err    = document.getElementById('su-err');
  err.textContent = '';

  if (!name)  { err.textContent = 'Please enter your full name.'; return; }
  if (!email) { err.textContent = 'Please enter your email.'; return; }
  if (!/\S+@\S+\.\S+/.test(email)) { err.textContent = 'Please enter a valid email.'; return; }
  if (pass.length < 6)  { err.textContent = 'Password must be at least 6 characters.'; return; }
  if (pass !== pass2)   { err.textContent = 'Passwords do not match.'; return; }

  // Try real backend first
  if (!useMock) {
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '') || 'user';
    const res = await aFetch(API.auth + '?action=signup', {
      method: 'POST',
      body: JSON.stringify({ username, email, password: pass, full_name: name, course, year_level: year, boarding_house: dorm }),
    });
    if (res?.success) {
      const u = { name, email, course, year, dorm };
      localStorage.setItem('ps_session', JSON.stringify(u));
      applyUserToUI(u);
      hideAuthScreen();
      loadDash();
      toast('Account created! Welcome, ' + name.split(' ')[0] + '! 🎉', 'ok');
      return;
    } else if (res && !res.success) {
      err.textContent = res.message || 'Sign-up failed.';
      return;
    }
  }

  // Offline / mock fallback — original localStorage logic
  const accounts = JSON.parse(localStorage.getItem('ps_accounts') || '[]');
  if (accounts.find(a => a.email === email)) { err.textContent = 'An account with this email already exists.'; return; }
  const u = { name, email, pass, course, year, dorm };
  accounts.push(u);
  localStorage.setItem('ps_accounts', JSON.stringify(accounts));
  localStorage.setItem('ps_session',  JSON.stringify(u));
  applyUserToUI(u);
  hideAuthScreen();
  loadDash();
  toast('Account created! Welcome, ' + name.split(' ')[0] + '! 🎉', 'ok');
}

function doGuestLogin() {
  // Guest sessions are NOT saved to localStorage — auth screen shows fresh on next visit
  const u = { name: 'Guest', email: '', course: '', year: '', dorm: '', guest: true };
  applyUserToUI(u);
  hideAuthScreen();
  loadDash();
  toast('Continuing as Guest 👤');
}

function applyUserToUI(u) {
  const firstName = (u.name || 'User').split(' ')[0];
  const av = document.querySelector('.sb-profile-av');
  const nm = document.querySelector('.sb-profile-name');
  const sc = document.querySelector('.sb-profile-school');
  const dr = document.querySelector('.sb-profile-dorm');
  if (av) av.textContent = firstName.charAt(0).toUpperCase();
  if (nm) nm.textContent = u.name || 'Guest';
  if (sc) sc.textContent = (u.course && u.year) ? `${u.course} — ${u.year}` : (u.course || u.year || 'PesoSense User');
  if (dr) dr.textContent = u.dorm ? '🏠 ' + u.dorm : '';
}

function hideAuthScreen() {
  const s = document.getElementById('authScreen');
  if (!s) return;
  s.classList.add('hide');
  setTimeout(() => { s.style.display = 'none'; }, 350);
}

function showForgot() {
  const f = document.getElementById('forgotScreen');
  if (f) { f.style.display = 'flex'; }
}
function hideForgot() {
  const f = document.getElementById('forgotScreen');
  if (f) f.style.display = 'none';
  const e = document.getElementById('fp-err');
  if (e) e.textContent = '';
}
function doForgot() {
  const email = document.getElementById('fp-email').value.trim();
  const err   = document.getElementById('fp-err');
  if (!email || !/\S+@\S+\.\S+/.test(email)) { err.textContent = 'Enter a valid email.'; return; }
  hideForgot();
  toast('Reset link sent to ' + email + ' ✉️', 'ok');
}

function openLogout() {
  om('logoutM');
}
async function doLogout() {
  cm('logoutM');
  if (!useMock) await aFetch(API.auth + '?action=logout', { method: 'POST' });
  localStorage.removeItem('ps_session');
  document.getElementById('li-user').value = '';
  document.getElementById('li-pass').value = '';
  document.getElementById('li-err').textContent = '';
  switchAuthTab('login');
  const s = document.getElementById('authScreen');
  if (s) { s.style.display = 'flex'; s.classList.remove('hide'); }
  toast('Logged out. See you soon! 👋');
}

/* ══════════════════════════════════════════════════
   SETTINGS
══════════════════════════════════════════════════ */
function openSettings() {
  const cfg = JSON.parse(localStorage.getItem('ps_settings') || '{}');
  document.getElementById('s-name').value      = cfg.name      || '';
  document.getElementById('s-course').value    = cfg.course    || '';
  document.getElementById('s-year').value      = cfg.year      || '3rd Year';
  document.getElementById('s-dorm').value      = cfg.dorm      || '';
  document.getElementById('s-allowance').value = cfg.allowance || '';
  document.getElementById('s-tips').checked    = cfg.tips    !== false;
  document.getElementById('s-alerts').checked  = cfg.alerts  !== false;
  document.getElementById('s-currency').value  = cfg.currency  || '₱';
  om('settingsM');
}
async function saveSettings() {
  const cfg = {
    name:      document.getElementById('s-name').value.trim(),
    course:    document.getElementById('s-course').value.trim(),
    year:      document.getElementById('s-year').value,
    dorm:      document.getElementById('s-dorm').value.trim(),
    allowance: parseFloat(document.getElementById('s-allowance').value) || 0,
    tips:      document.getElementById('s-tips').checked,
    alerts:    document.getElementById('s-alerts').checked,
    currency:  document.getElementById('s-currency').value,
  };
  localStorage.setItem('ps_settings', JSON.stringify(cfg));
  applyUserToUI(cfg);
  const sess = JSON.parse(localStorage.getItem('ps_session') || '{}');
  if (cfg.name) { sess.name = cfg.name; sess.course = cfg.course; sess.year = cfg.year; sess.dorm = cfg.dorm; localStorage.setItem('ps_session', JSON.stringify(sess)); }

  // Persist to backend (non-blocking)
  if (!useMock) {
    aFetch(API.settings, {
      method: 'PUT',
      body: JSON.stringify({ full_name: cfg.name, course: cfg.course, year_level: cfg.year, boarding_house: cfg.dorm }),
    });
  }

  cm('settingsM');
  toast('Settings saved!', 'ok');
}

/* ══════════════════════════════════════════════════
   CLEAR DATA
══════════════════════════════════════════════════ */
function confirmClearData() {
  cm('settingsM');
  om('clearM');
}
function doClearData() {
  const keep = ['ps_accounts','ps_session','ps_dark'];
  Object.keys(localStorage).filter(k => k.startsWith('ps_') && !keep.includes(k)).forEach(k => localStorage.removeItem(k));
  cm('clearM');
  toast('All data cleared.', 'ok');
  setTimeout(() => location.reload(), 900);
}

/* ══════════════════════════════════════════════════
   DARK MODE
══════════════════════════════════════════════════ */
function applyDark(on) {
  document.body.classList.toggle('dark-mode', on);
  const btn = document.getElementById('dm-btn');
  if (btn) btn.innerHTML = on ? '<i class="bi bi-sun"></i>' : '<i class="bi bi-moon"></i>';
}
function toggleDarkMode() {
  const on = !document.body.classList.contains('dark-mode');
  applyDark(on);
  localStorage.setItem('ps_dark', on ? '1' : '0');
}
