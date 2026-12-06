const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET = 'linkedout-secret-key-2026';

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const DB_FILE = path.join(__dirname, 'db.json');
if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify({ users: [], stories: [], companies: [] }));
}
function readDB() { return JSON.parse(fs.readFileSync(DB_FILE)); }
function writeDB(data) { fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2)); }

let db = readDB();
if (db.companies.length === 0) {
  db.companies = [
    { id: 1, name: 'XYZ Ltd', industry: 'Tech', location: 'Lagos' },
    { id: 2, name: 'ABC Tech', industry: 'IT', location: 'Abuja' }
  ];
  db.stories = [
    { id: 1, company: 'XYZ Ltd', title: 'I quit after 6 months of no salary', text: 'They kept promising next week. I finally walked away for my peace.', tag: 'Delayed Salary', author: 'QuietQuitter_22', culture: 1, pay: 1, boss: 2, worklife: 1, date: new Date().toLocaleDateString(), comments: [] },
    { id: 2, company: 'ABC Tech', title: 'My boss shouted at me in front of everyone', text: 'I decided my peace is more important than the job.', tag: 'Toxic Boss', author: 'Anonymous', culture: 2, pay: 3, boss: 1, worklife: 2, date: new Date().toLocaleDateString(), comments: [] }
  ];
  writeDB(db);
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Unauthorized. Please login.' });
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid token. Please login again.' });
  }
}

app.post('/api/signup', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) return res.status(400).json({ message: 'All fields required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const db = readDB();
  if (db.users.find(u => u.email === email)) return res.status(400).json({ message: 'Email already registered' });
  const hashed = await bcrypt.hash(password, 10);
  const newUser = { id: Date.now(), username, email, password: hashed };
  db.users.push(newUser);
  writeDB(db);
  const token = jwt.sign({ id: newUser.id, username, email }, SECRET, { expiresIn: '7d' });
  res.json({ message: 'Account created', token, user: { username, email } });
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(400).json({ message: 'Invalid email or password' });
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ message: 'Invalid email or password' });
  const token = jwt.sign({ id: user.id, username: user.username, email }, SECRET, { expiresIn: '7d' });
  res.json({ message: 'Login successful', token, user: { username: user.username, email } });
});

app.get('/api/stories', authMiddleware, (req, res) => {
  const db = readDB();
  res.json(db.stories.reverse());
});

app.post('/api/stories', authMiddleware, (req, res) => {
  const { company, title, text, tag, culture, pay, boss, worklife } = req.body;
  if (!company || !title || !text) return res.status(400).json({ message: 'Fill all fields' });
  const db = readDB();
  const story = { id: Date.now(), company, title, text, tag: tag || 'Toxic Boss', author: req.user.username, culture: Number(culture) || 3, pay: Number(pay) || 3, boss: Number(boss) || 3, worklife: Number(worklife) || 3, date: new Date().toLocaleDateString(), comments: [] };
  db.stories.push(story);
  writeDB(db);
  res.json({ message: 'Story posted', story });
});

app.post('/api/stories/:id/comment', authMiddleware, (req, res) => {
  const db = readDB();
  const story = db.stories.find(s => s.id == req.params.id);
  if (!story) return res.status(404).json({ message: 'Story not found' });
  story.comments.push({ author: req.user.username, text: req.body.text, date: new Date().toLocaleDateString() });
  writeDB(db);
  res.json({ message: 'Comment added' });
});

app.get('/api/companies', authMiddleware, (req, res) => {
  const db = readDB();
  res.json(db.companies);
});

app.listen(PORT, () => console.log(`LinkedOut running on http://localhost:${PORT}`));