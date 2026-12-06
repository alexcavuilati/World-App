const $ = (s, scope=document) => scope.querySelector(s);
const $$ = (s, scope=document) => [...scope.querySelectorAll(s)];

const defaults = {
  target: 36000,
  theme: 'light',
  prompts: [
    {title:'Senior code review', category:'Coding', content:'Review this code for bugs, security concerns, performance, and maintainability. Prioritize findings by severity and provide concrete fixes.'},
    {title:'Landing page critique', category:'Writing', content:'Critique this landing page as a senior conversion designer. Identify unclear messaging, weak hierarchy, missing trust signals, and provide specific improvements.'},
    {title:'Research synthesis', category:'Research', content:'Synthesize the supplied sources into key findings, disagreements, confidence levels, implications, and open questions.'},
    {title:'Data-to-story', category:'Analysis', content:'Turn this data into an executive narrative. Lead with the decision, explain the evidence, and distinguish facts from assumptions.'}
  ],
  projects: [
    {name:'Product launch', notes:'Positioning, launch copy, and rollout planning.'},
    {name:'Weekly research', notes:'Source synthesis and recurring market analysis.'},
    {name:'Engineering review', notes:'Architecture, code quality, and technical decisions.'}
  ]
};

function load(){ return {...defaults, ...JSON.parse(localStorage.getItem('world-app') || '{}')}; }
function save(data){ localStorage.setItem('world-app', JSON.stringify(data)); }
let state = load();

function words(text){ return text.trim() ? text.trim().split(/\s+/).length : 0; }
function tokenEstimate(text){ return Math.ceil(text.trim().length / 4); }

function renderBars(){
  const values = [38,64,48,78,57,88,70];
  $('#bars').innerHTML = values.map((v,i)=>`<div class="bar-wrap"><div class="bar" style="height:${v}%"></div><span>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</span></div>`).join('');
}

function renderRecent(){
  const list = state.prompts.slice(0,4);
  $('#recent-prompts').innerHTML = list.length ? list.map(p=>`<div class="prompt-row"><strong>${escapeHtml(p.title)}</strong><span>${escapeHtml(p.category)}</span><span>${tokenEstimate(p.content)} est. tokens</span></div>`).join('') : '<p class="muted">No prompts saved yet.</p>';
}

function renderPrompts(){
  const search = ($('#prompt-search')?.value || '').toLowerCase();
  const filtered = state.prompts.filter(p => (p.title+p.category+p.content).toLowerCase().includes(search));
  $('#prompt-grid').innerHTML = filtered.map((p,i)=>`<article class="prompt-card"><span class="badge">${escapeHtml(p.category)}</span><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.content.slice(0,140))}${p.content.length>140?'…':''}</p><div class="card-actions"><button class="text-button copy-prompt" data-index="${i}">Copy</button><button class="text-button delete-prompt" data-index="${i}">Delete</button></div></article>`).join('') || '<p>No prompts match this search.</p>';
  $('#prompt-stat').textContent = state.prompts.length;
  renderRecent();
}

function renderProjects(){
  $('#project-grid').innerHTML = state.projects.map((p,i)=>`<article class="project-card"><span class="badge">Project</span><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.notes || 'No notes yet.')}</p><div class="card-actions"><button class="text-button open-project" data-index="${i}">Open</button><button class="text-button delete-project" data-index="${i}">Delete</button></div></article>`).join('') || '<p>No projects yet.</p>';
  $('#project-stat').textContent = state.projects.length;
}

function escapeHtml(text){ const el=document.createElement('div'); el.textContent=text; return el.innerHTML; }

function switchView(view){
  $$('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  $$('.view').forEach(v=>v.classList.remove('active'));
  $(`#${view}-view`).classList.add('active');
  $('#page-title').textContent = ({dashboard:'Overview',prompts:'Prompt library',projects:'Projects',settings:'Settings'})[view];
  $('.sidebar').classList.remove('open');
}

$$('.nav-item').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.view)));
$$('[data-view-link]').forEach(b=>b.addEventListener('click',()=>switchView(b.dataset.viewLink)));
$('.mobile-menu').addEventListener('click',()=>$('.sidebar').classList.toggle('open'));

$('#quick-input').addEventListener('input',e=>{$('#quick-count').textContent=`${words(e.target.value)} words · ~${tokenEstimate(e.target.value)} tokens`});
$('#analyze-button').addEventListener('click',()=>{
  const text=$('#quick-input').value.trim(), result=$('#analysis');
  if(!text){result.classList.remove('hidden');result.textContent='Add a prompt to begin the analysis.';return}
  const w=words(text), specificity=/(specific|include|avoid|format|audience|goal|example)/i.test(text);
  result.classList.remove('hidden');
  result.innerHTML=`<strong>Estimated: ${tokenEstimate(text)} tokens</strong><br>${w<20?'This prompt is concise; consider adding success criteria.':w>180?'This prompt is detailed; remove repeated instructions for better efficiency.':'A good length for focused work.'}<br>${specificity?'It includes useful constraints.':'Add an audience, format, or success criteria.'}`;
});

function openPromptDialog(content='',title='',category='Writing'){ $('#prompt-title').value=title;$('#prompt-category').value=category;$('#prompt-content').value=content;$('#prompt-dialog').showModal(); }
$('#quick-prompt').addEventListener('click',()=>openPromptDialog($('#quick-input').value));
$('#add-prompt').addEventListener('click',()=>openPromptDialog());
$('#prompt-form').addEventListener('submit',e=>{
  e.preventDefault();
  state.prompts.unshift({title:$('#prompt-title').value.trim(),category:$('#prompt-category').value,content:$('#prompt-content').value.trim()});
  save(state);renderPrompts();$('#prompt-dialog').close();
});

$('#prompt-grid').addEventListener('click',async e=>{
  const card=e.target.closest('button'); if(!card)return;
  const i=Number(card.dataset.index);
  if(card.classList.contains('delete-prompt')){state.prompts.splice(i,1);save(state);renderPrompts()}
  if(card.classList.contains('copy-prompt')){await navigator.clipboard?.writeText(state.prompts[i].content);card.textContent='Copied';setTimeout(()=>card.textContent='Copy',1200)}
});
$('#prompt-search').addEventListener('input',renderPrompts);

$('#add-project').addEventListener('click',()=>{$('#project-name').value='';$('#project-notes').value='';$('#project-dialog').showModal()});
$('#project-form').addEventListener('submit',e=>{e.preventDefault();state.projects.push({name:$('#project-name').value.trim(),notes:$('#project-notes').value.trim()});save(state);renderProjects();$('#project-dialog').close()});
$('#project-grid').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=Number(b.dataset.index);if(b.classList.contains('delete-project')){state.projects.splice(i,1);save(state);renderProjects()}if(b.classList.contains('open-project')){switchView('prompts');openPromptDialog('',state.projects[i].name,'Writing')}});

$('#target-input').value=state.target||36000;$('#theme-input').value=state.theme||'light';
document.body.classList.toggle('dark',state.theme==='dark');
$('#save-settings').addEventListener('click',()=>{state.target=Number($('#target-input').value);state.theme=$('#theme-input').value;save(state);document.body.classList.toggle('dark',state.theme==='dark');$('#ring-value').textContent=Math.min(100,Math.round(24800/state.target*100))+'%'});
$('#export-data').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='usage-studio-data.json';a.click();URL.revokeObjectURL(a.href)});
$('#clear-data').addEventListener('click',()=>{if(confirm('Clear all prompts and projects stored in this browser?')){localStorage.removeItem('world-app');state=load();renderPrompts();renderProjects();}});

renderBars();renderPrompts();renderProjects();
const percentage=Math.min(100,Math.round(24800/(state.target||36000)*100));$('#ring-value').textContent=percentage+'%';document.querySelector('.usage-ring').style.setProperty('--progress',percentage);
