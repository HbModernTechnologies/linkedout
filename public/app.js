const API = '/api';
let allStories = [];
const token = localStorage.getItem('token');
if (!token) { window.location.href = 'login.html'; }
const user = JSON.parse(localStorage.getItem('user') || '{}');
document.getElementById('welcomeUser').textContent = 'Hi, @' + (user.username || '');

async function loadStories() {
  const res = await fetch(`${API}/stories`, { headers: { 'Authorization': 'Bearer ' + token } });
  if (res.status === 401) { logout(); return; }
  allStories = await res.json();
  renderStories(allStories);
}
function renderStories(stories) {
  const list = document.getElementById('storiesList');
  list.innerHTML = stories.map(s => `
    <div class="story-card">
      <small>@${s.author} • ${s.date} • ${s.company}</small>
      <h3 style="margin:8px 0">${s.title}</h3>
      <p>${s.text}</p>
      <p style="font-size:13px;margin-top:8px">⭐ Culture ${s.culture}/5 | Pay ${s.pay}/5 | Boss ${s.boss}/5 | Work-Life ${s.worklife}/5</p>
      <span class="tag">#${s.tag}</span>
      <div style="margin-top:10px"><b>Comments (${s.comments.length})</b>${s.comments.map(c => `<p style="font-size:13px">• <b>@${c.author}:</b> ${c.text}</p>`).join('')}</div>
      <div class="comment-box"><input id="comment-${s.id}" placeholder="Support them..."><button onclick="addComment(${s.id})">Reply</button></div>
    </div>`).join('');
}
async function postStory() {
  const body = {
    company: document.getElementById('companyName').value.trim(),
    title: document.getElementById('storyTitle').value.trim(),
    text: document.getElementById('storyText').value.trim(),
    tag: document.getElementById('storyTag').value,
    culture: document.getElementById('rCulture').value,
    pay: document.getElementById('rPay').value,
    boss: document.getElementById('rBoss').value,
    worklife: document.getElementById('rWorklife').value
  };
  if (!body.company || !body.title || !body.text) return alert('Fill all fields');
  const res = await fetch(`${API}/stories`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify(body) });
  if (res.ok) { alert('Story posted anonymously!'); loadStories(); }
}
async function addComment(id) {
  const text = document.getElementById(`comment-${id}`).value.trim();
  if (!text) return;
  await fetch(`${API}/stories/${id}/comment`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token }, body: JSON.stringify({ text }) });
  loadStories();
}
function filterStories() {
  const q = document.getElementById('searchInput').value.toLowerCase();
  renderStories(allStories.filter(s => s.company.toLowerCase().includes(q) || s.title.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q)));
}
function logout() {
  localStorage.removeItem('token'); localStorage.removeItem('user');
  window.location.href = 'login.html';
}
loadStories();
const avatarInput = document.getElementById('avatarInput');
const myAvatar = document.getElementById('myAvatar');
if (avatarInput) {
  avatarInput.onchange = () => {
    const file = avatarInput.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      localStorage.setItem('myAvatar', reader.result);
      myAvatar.src = reader.result;
      myAvatar.style.display = 'block';
    };
    reader.readAsDataURL(file);
  };
  const saved = localStorage.getItem('myAvatar');
  if (saved) { myAvatar.src = saved; myAvatar.style.display = 'block'; }
}
const darkBtn = document.getElementById('darkBtn');
if (darkBtn) {
  if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark');
  darkBtn.onclick = () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  };
}