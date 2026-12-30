// Radio personalizada familiar
(function () {
  const audio = new Audio();
  let songs = [];
  let currentIndex = -1;
  let playing = false;
  let shuffle = false;

  const playBtn = document.getElementById('playBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const nowPlaying = document.getElementById('nowPlaying');
  const playlistEl = document.getElementById('radioPlaylist');

  function loadSongs() {
    songs = Array.from(document.querySelectorAll('.song-item')).map((el) => {
      const coverImg = el.querySelector('.song-cover');
      return {
        el: el,
        path: el.querySelector('.song-path').textContent.trim(),
        title: el.querySelector('.tit').textContent.trim(),
        cover: coverImg && coverImg.tagName === 'IMG' ? coverImg.src : null
      };
    });
    songs.forEach((s, i) => {
      s.el.addEventListener('click', () => play(i));
    });
    updateUI();
  }

  function refreshActive() {
    songs.forEach((s, i) => {
      if (s.el) s.el.classList.toggle('active', i === currentIndex);
    });
  }

  function play(i) {
    if (i < 0 || i >= songs.length) return;
    currentIndex = i;
    audio.src = songs[i].path;
    audio.play().catch(() => {});
    playing = true;
    updateUI();
  }

  function togglePlay() {
    if (!songs.length) return;
    if (playing) { audio.pause(); playing = false; }
    else {
      if (currentIndex < 0) currentIndex = 0;
      if (!audio.src) { play(currentIndex); }
      else { audio.play().catch(() => {}); playing = true; }
    }
    updateUI();
  }

  function next() {
    if (!songs.length) return;
    let i;
    if (shuffle) i = Math.floor(Math.random() * songs.length);
    else i = (currentIndex + 1) % songs.length;
    play(i);
  }

  function prev() {
    if (!songs.length) return;
    let i;
    if (shuffle) i = Math.floor(Math.random() * songs.length);
    else i = (currentIndex - 1 + songs.length) % songs.length;
    play(i);
  }

  function updateUI() {
    refreshActive();
    if (!playBtn) return;
    playBtn.textContent = playing ? '⏸' : '▶';
    playBtn.disabled = !songs.length;
    if (prevBtn) prevBtn.disabled = !songs.length;
    if (nextBtn) nextBtn.disabled = !songs.length;
    if (nowPlaying) {
      if (playing && currentIndex >= 0) {
        nowPlaying.textContent = '▶ Reproduciendo: ' + songs[currentIndex].title;
      } else {
        nowPlaying.textContent = songs.length ? 'Listo para reproducir' : 'No hay canciones aún';
      }
    }
    // Mostrar carátula grande de la canción actual
    const coverShow = document.getElementById('coverDisplay');
    if (coverShow && currentIndex >= 0 && songs[currentIndex].cover) {
      coverShow.src = songs[currentIndex].cover;
      coverShow.style.display = 'block';
    } else if (coverShow) {
      coverShow.style.display = 'none';
    }
  }

  if (playBtn) playBtn.addEventListener('click', togglePlay);
  if (nextBtn) nextBtn.addEventListener('click', next);
  if (prevBtn) prevBtn.addEventListener('click', prev);
  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', () => {
      shuffle = !shuffle;
      shuffleBtn.style.opacity = shuffle ? 1 : .5;
      shuffleBtn.style.background = shuffle ? '#FFD700' : '#000';
      shuffleBtn.style.color = shuffle ? '#000' : '#FFD700';
    });
  }

  audio.addEventListener('ended', next);
  audio.addEventListener('play', () => { playing = true; updateUI(); });
  audio.addEventListener('pause', () => { playing = false; updateUI(); });
  audio.addEventListener('error', () => { playing = false; updateUI(); });

  loadSongs();
})();
