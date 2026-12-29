const reading = document.querySelector('#reading');
for (const card of document.querySelectorAll('article')) {
  const title = card.querySelector('h3').textContent;
  const button = card.querySelector('button');
  button.setAttribute('aria-label', 'Ler poesia ' + title);
  button.addEventListener('click', () => {
    reading.className = card.className;
    reading.querySelector('h2').textContent = title;
    reading.querySelector('div').replaceChildren(card.querySelector('template').content.cloneNode(true));
    reading.showModal();
  });
}

const picture = document.querySelector('#picture');
const images = document.querySelectorAll('#galeria img');
let photoIndex = 0;

function showImage(index) {
  photoIndex = (index + images.length) % images.length;
  const image = picture.querySelector('img');
  image.src = images[photoIndex].src;
  image.alt = images[photoIndex].alt;
}

images.forEach((image, index) => {
  image.parentElement.addEventListener('click', () => {
    showImage(index);
    picture.showModal();
  });
});
picture.querySelector('.previous').addEventListener('click', () => showImage(photoIndex - 1));
picture.querySelector('.next').addEventListener('click', () => showImage(photoIndex + 1));
picture.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showImage(photoIndex - 1);
  if (event.key === 'ArrowRight') showImage(photoIndex + 1);
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}

// O controle do cabeçalho acompanha a mesma fila de músicas da página.
const sound = document.querySelector('.sound');
const error = document.querySelector('[role="alert"]');
const tracks = Array.from(document.querySelectorAll('.song'), row => {
  const audio = new Audio();
  audio.preload = 'metadata';
  audio.src = row.dataset.src;
  return {
    audio,
    name: row.querySelector('h3').textContent,
    button: row.querySelector('button'),
    slider: row.querySelector('input'),
    time: row.querySelector('time')
  };
});
let current = tracks[0];
let ambient = false;

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function updateControls() {
  for (const {audio, name, button} of tracks) {
    button.classList.toggle('playing', !audio.paused);
    button.setAttribute('aria-label', (audio.paused ? 'Tocar ' : 'Pausar ') + name);
    button.querySelector('use').setAttribute('href', audio.paused ? '#tocar' : '#pausa');
  }
  sound.setAttribute('aria-pressed', String(!current.audio.paused));
  sound.querySelector('use').setAttribute('href', current.audio.paused ? '#mudo' : '#som');
  sound.title = (current.audio.paused ? 'Ouvir ' : 'Pausar ') + current.name;
}

async function toggle(track, continuous) {
  if (current !== track) current.audio.pause();
  current = track;
  ambient = continuous;
  error.textContent = '';
  if (!track.audio.paused) {
    track.audio.pause();
    return;
  }
  try {
    await track.audio.play();
  } catch (exception) {
    if (exception.name !== 'AbortError') {
      error.textContent = 'Não foi possível tocar ' + track.name + '. Tente novamente.';
      updateControls();
    }
  }
}

tracks.forEach((track, index) => {
  const {audio, name, button, slider, time} = track;
  function progress() {
    if (!Number.isFinite(audio.duration)) return;
    slider.disabled = false;
    slider.max = audio.duration;
    slider.value = audio.currentTime;
    slider.style.setProperty('--played', (audio.currentTime / audio.duration * 100) + '%');
    slider.setAttribute('aria-valuetext', formatTime(audio.currentTime) + ' de ' + formatTime(audio.duration));
    time.textContent = formatTime(audio.currentTime || audio.duration);
  }
  slider.setAttribute('aria-label', 'Posição de ' + name);
  slider.addEventListener('input', () => { audio.currentTime = Number(slider.value); });
  button.addEventListener('click', () => toggle(track, false));
  audio.addEventListener('play', updateControls);
  audio.addEventListener('pause', updateControls);
  audio.addEventListener('loadedmetadata', progress);
  audio.addEventListener('timeupdate', progress);
  audio.addEventListener('ended', () => {
    audio.currentTime = 0;
    if (ambient && track === current) toggle(tracks[(index + 1) % tracks.length], true);
  });
  progress();
});
sound.addEventListener('click', () => toggle(current, true));
updateControls();
