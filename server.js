const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const flash = require('connect-flash');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Fecha de inicio de la relación (ajústala aquí)
const RELATION_START = '2025-04-09';

// Rutas de datos
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const GALLERY_FILE = path.join(DATA_DIR, 'gallery.json');
const SONGS_FILE = path.join(DATA_DIR, 'songs.json');
const BABY_FILE = path.join(DATA_DIR, 'baby.json');

const UPLOADS_ROOT = path.join(__dirname, 'public', 'uploads');
const PHOTOS_DIR = path.join(UPLOADS_ROOT, 'photos');
const SONGS_DIR = path.join(UPLOADS_ROOT, 'songs');
const COVERS_DIR = path.join(UPLOADS_ROOT, 'covers');
const BABY_DIR = path.join(UPLOADS_ROOT, 'baby');

function readJson(file, defaultValue) {
  try {
    if (!fs.existsSync(file)) return defaultValue;
    const raw = fs.readFileSync(file, 'utf8');
    return raw.trim() ? JSON.parse(raw) : defaultValue;
  } catch (err) {
    console.error('Error leyendo', file, err);
    return defaultValue;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function ensureData() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  fs.mkdirSync(SONGS_DIR, { recursive: true });
  fs.mkdirSync(COVERS_DIR, { recursive: true });
  fs.mkdirSync(BABY_DIR, { recursive: true });

  if (!fs.existsSync(USERS_FILE) || readJson(USERS_FILE, []).length === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    writeJson(USERS_FILE, [
      { id: 1, username: 'admin', password: hash, role: 'admin', createdAt: new Date().toISOString() }
    ]);
    console.log('Usuario inicial creado -> usuario: admin / clave: admin123');
  }
  if (!fs.existsSync(GALLERY_FILE)) writeJson(GALLERY_FILE, []);
  if (!fs.existsSync(SONGS_FILE)) writeJson(SONGS_FILE, []);
  if (!fs.existsSync(BABY_FILE)) writeJson(BABY_FILE, []);
}
ensureData();
// Configuración Express
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'familia-secret-key-cambiar',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 }
}));
app.use(flash());

app.use((req, res, next) => {
  res.locals.user = req.session.userId ? { id: req.session.userId, username: req.session.username } : null;
  res.locals.messages = req.flash();
  next();
});

// Multer para subir archivos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let type = 'photos';
    if (file.fieldname === 'song') type = 'songs';
    if (file.fieldname === 'cover') type = 'covers';
    if (file.fieldname === 'babyphoto') type = 'baby';
    cb(null, path.join(UPLOADS_ROOT, type));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'song') {
      const ok = /audio\/(mpeg|wav|ogg|mp3|x-mpeg|x-wav)|\.(mp3|wav|ogg)$/i.test(file.mimetype + '|' + file.originalname);
      if (ok) return cb(null, true);
      return cb(new Error('Solo se permiten archivos de audio (mp3, wav, ogg)'), false);
    }
    const ok = /^image\//.test(file.mimetype);
    if (ok) return cb(null, true);
    return cb(new Error('Solo se permiten imágenes'), false);
  }
});

// Middleware de autenticación
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    req.flash('error', 'Inicia sesión para continuar');
    return res.redirect('/login');
  }
  next();
}

function findUserById(id) {
  const users = readJson(USERS_FILE, []);
  return users.find((u) => u.id === Number(id)) || null;
}


// Rutas públicas
app.get('/', (req, res) => {
  const songs = readJson(SONGS_FILE, []);
  const gallery = readJson(GALLERY_FILE, []);
  const baby = readJson(BABY_FILE, []);
  const recent = [...gallery].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
  res.render('index', {
    songs: songs,
    recentPhotos: recent,
    babyPhotos: baby,
    relationStart: RELATION_START,
    path: req.path
  });
});

app.get('/gallery', (req, res) => {
  const gallery = readJson(GALLERY_FILE, []);
  const ordered = [...gallery].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('gallery', { photos: ordered, path: req.path });
});

app.get('/baby', (req, res) => {
  const baby = readJson(BABY_FILE, []);
  const ordered = [...baby].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.render('baby', { photos: ordered, path: req.path });
});

app.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/admin');
  res.render('login', { path: req.path });
});

app.post('/login', (req, res) => {
  const username = req.body ? req.body.username : '';
  const password = req.body ? req.body.password : '';
  const users = readJson(USERS_FILE, []);
  const user = users.find((u) => u.username === String(username || '').trim());
  if (!user || !bcrypt.compareSync(String(password || ''), user.password)) {
    req.flash('error', 'Usuario o clave incorrectos');
    return res.redirect('/login');
  }
  req.session.userId = user.id;
  req.session.username = user.username;
  req.flash('success', 'Bienvenido ' + user.username);
  res.redirect('/admin');
});

app.get('/logout', (req, res) => {
  req.session.destroy(function () {
    res.redirect('/login');
  });
});

// Panel de administración
app.get('/admin', requireAuth, (req, res) => {
  const users = readJson(USERS_FILE, []);
  const songs = readJson(SONGS_FILE, []);
  const gallery = readJson(GALLERY_FILE, []);
  const baby = readJson(BABY_FILE, []);
  res.render('admin', { users: users, songs: songs, gallery: gallery, baby: baby, path: req.path });
});

app.post('/admin/songs', requireAuth, upload.fields([{ name: 'song', maxCount: 1 }, { name: 'cover', maxCount: 1 }]), (req, res) => {
  const files = req.files || {};
  if (!files.song || !files.song[0]) {
    req.flash('error', 'No se recibió la canción');
    return res.redirect('/admin');
  }
  const songFile = files.song[0];
  const coverFile = files.cover && files.cover[0] ? files.cover[0] : null;
  const songs = readJson(SONGS_FILE, []);
  songs.push({
    id: songs.length ? songs[songs.length - 1].id + 1 : 1,
    filename: songFile.filename,
    originalName: songFile.originalname,
    cover: coverFile ? coverFile.filename : null,
    title: (req.body && req.body.title) || songFile.originalname.replace(/\.[^/.]+$/, ''),
    uploadedBy: req.session.username,
    createdAt: new Date().toISOString()
  });
  writeJson(SONGS_FILE, songs);
  req.flash('success', 'Canción subida');
  res.redirect('/admin');
});

app.post('/admin/photos', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) {
    req.flash('error', 'No se recibió la foto');
    return res.redirect('/admin');
  }
  const gallery = readJson(GALLERY_FILE, []);
  gallery.push({
    id: gallery.length ? gallery[gallery.length - 1].id + 1 : 1,
    filename: req.file.filename,
    originalName: req.file.originalname,
    caption: (req.body && req.body.caption) || req.file.originalname,
    uploadedBy: req.session.username,
    createdAt: new Date().toISOString()
  });
  writeJson(GALLERY_FILE, gallery);
  req.flash('success', 'Foto subida');
  res.redirect('/admin');
});

app.post('/admin/baby', requireAuth, upload.single('babyphoto'), (req, res) => {
  if (!req.file) {
    req.flash('error', 'No se recibió la foto');
    return res.redirect('/admin');
  }
  const baby = readJson(BABY_FILE, []);
  baby.push({
    id: baby.length ? baby[baby.length - 1].id + 1 : 1,
    filename: req.file.filename,
    originalName: req.file.originalname,
    caption: (req.body && req.body.caption) || req.file.originalname,
    uploadedBy: req.session.username,
    createdAt: new Date().toISOString()
  });
  writeJson(BABY_FILE, baby);
  req.flash('success', 'Foto del bebé subida');
  res.redirect('/admin');
});

// Agregar usuarios: solo nombre de usuario y clave
app.post('/admin/users', requireAuth, (req, res) => {
  const username = req.body ? req.body.username : '';
  const password = req.body ? req.body.password : '';
  const name = String(username || '').trim();
  if (!name || !password) {
    req.flash('error', 'Nombre de usuario y clave son obligatorios');
    return res.redirect('/admin');
  }
  const users = readJson(USERS_FILE, []);
  if (users.some((u) => u.username === name)) {
    req.flash('error', 'Ese nombre de usuario ya existe');
    return res.redirect('/admin');
  }
  const hash = bcrypt.hashSync(String(password), 10);
  users.push({
    id: users.length ? users[users.length - 1].id + 1 : 1,
    username: name,
    password: hash,
    role: 'user',
    createdAt: new Date().toISOString()
  });
  writeJson(USERS_FILE, users);
  req.flash('success', 'Usuario "' + name + '" agregado');
  res.redirect('/admin');
});

// Eliminar elementos
app.post('/admin/delete/user/:id', requireAuth, (req, res) => {
  const users = readJson(USERS_FILE, []);
  const me = findUserById(req.session.userId);
  const target = users.find((u) => u.id === Number(req.params.id));
  if (!target) { req.flash('error', 'Usuario no encontrado'); return res.redirect('/admin'); }
  if (target.id === me.id) { req.flash('error', 'No puedes eliminar tu propio usuario'); return res.redirect('/admin'); }
  writeJson(USERS_FILE, users.filter((u) => u.id !== Number(req.params.id)));
  req.flash('success', 'Usuario eliminado');
  res.redirect('/admin');
});

app.post('/admin/delete/song/:id', requireAuth, (req, res) => {
  const songs = readJson(SONGS_FILE, []);
  const song = songs.find((s) => s.id === Number(req.params.id));
  if (!song) { req.flash('error', 'Canción no encontrada'); return res.redirect('/admin'); }
  try { fs.unlinkSync(path.join(SONGS_DIR, song.filename)); } catch (e) { /* ya no existe */ }
  if (song.cover) { try { fs.unlinkSync(path.join(COVERS_DIR, song.cover)); } catch (e) { /* ya no existe */ } }
  writeJson(SONGS_FILE, songs.filter((s) => s.id !== Number(req.params.id)));
  req.flash('success', 'Canción eliminada');
  res.redirect('/admin');
});

app.post('/admin/delete/photo/:id', requireAuth, (req, res) => {
  const gallery = readJson(GALLERY_FILE, []);
  const photo = gallery.find((p) => p.id === Number(req.params.id));
  if (!photo) { req.flash('error', 'Foto no encontrada'); return res.redirect('/admin'); }
  try { fs.unlinkSync(path.join(PHOTOS_DIR, photo.filename)); } catch (e) { /* ya no existe */ }
  writeJson(GALLERY_FILE, gallery.filter((p) => p.id !== Number(req.params.id)));
  req.flash('success', 'Foto eliminada');
  res.redirect('/admin');
});

app.post('/admin/delete/babyphoto/:id', requireAuth, (req, res) => {
  const baby = readJson(BABY_FILE, []);
  const photo = baby.find((p) => p.id === Number(req.params.id));
  if (!photo) { req.flash('error', 'Foto no encontrada'); return res.redirect('/admin'); }
  try { fs.unlinkSync(path.join(BABY_DIR, photo.filename)); } catch (e) { /* ya no existe */ }
  writeJson(BABY_FILE, baby.filter((p) => p.id !== Number(req.params.id)));
  req.flash('success', 'Foto del bebé eliminada');
  res.redirect('/admin');
});

// Inicio del servidor
app.use(function (req, res) {
  res.status(404).render('404', { path: req.path });
});

app.listen(PORT, function () {
  console.log('Sitio familiar corriendo en http://localhost:' + PORT);
});
