/* ============================
  Script principal
   - animaciones al hacer scroll
   - modo oscuro/claro
   - contador animado
   - back to top
   - API real (NHTSA vPIC) para fabricantes y modelos
   - buscador y comparador
   - galería zoom
   - comentarios con localStorage
   - mapa Leaflet
   - show more botones
  ============================ */

/* ---------- Helpers ---------- */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* ---------- Scroll reveal (IntersectionObserver) ---------- */
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('show');
  });
}, { threshold: 0.15 });

$$('.section').forEach(s => observer.observe(s));

/* ---------- Theme toggle (modo oscuro/claro) [7] ---------- */
const themeToggle = document.getElementById('themeToggle');
const body = document.body;
themeToggle.addEventListener('click', () => {
  body.classList.toggle('light-mode');
  themeToggle.textContent = body.classList.contains('light-mode') ? '☀️' : '🌙';
});

/* ---------- Back to top [12] ---------- */
const btnTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => {
  if (window.scrollY > 400) btnTop.style.display = 'inline-block';
  else btnTop.style.display = 'none';
});
btnTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Motor curiosidad ---------- */
const motorBtn = document.getElementById('motorBtn');
const datoMotor = document.getElementById('datoMotor');
const datos = [
  "El primer auto eléctrico fue creado en 1828.",
  "Los motores eléctricos entregan torque instantáneo.",
  "Un motor de F1 puede superar las 15.000 RPM."
];
if (motorBtn){
  motorBtn.addEventListener('click', () => {
    datoMotor.textContent = datos[Math.floor(Math.random()*datos.length)];
  });
}

/* ---------- Mostrar más en Partes (22) ---------- */
const btnPartesToggle = document.getElementById('btnPartesToggle');
if (btnPartesToggle){
  btnPartesToggle.addEventListener('click', () => {
    const extra = document.getElementById('partesExtra');
    extra.classList.toggle('d-none');
    btnPartesToggle.textContent = extra.classList.contains('d-none') ? 'Mostrar más' : 'Mostrar menos';
  });
}

/* ---------- Galería: zoom on click ---------- */
document.addEventListener('click', (e) => {
  if (e.target.matches('.galeria img')){
    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.innerHTML = `<img src="${e.target.src}" alt="${e.target.alt}">`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', () => overlay.remove());
  }
});

/* ---------- Comentarios en localStorage (20) ---------- */
function loadComments(){
  const out = $('#commentsList');
  out.innerHTML = '';
  const comments = JSON.parse(localStorage.getItem('car_comments') || '[]').reverse();
  if (!comments.length) { out.innerHTML = '<p class="text-muted">No hay comentarios todavía.</p>'; return; }
  comments.forEach(c => {
    const div = document.createElement('div');
    div.className = 'card mb-2 p-2';
    div.innerHTML = `<strong>${c.name}</strong> — <small>${c.rating}/5</small><p>${c.text}</p>`;
    out.appendChild(div);
  });
}
const commentForm = $('#commentForm');
if (commentForm){
  commentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#c-name').value.trim();
    const rating = $('#c-rating').value;
    const text = $('#c-text').value.trim();
    const arr = JSON.parse(localStorage.getItem('car_comments') || '[]');
    arr.push({ name, rating, text, date: new Date().toISOString() });
    localStorage.setItem('car_comments', JSON.stringify(arr));
    commentForm.reset();
    loadComments();
  });
  loadComments();
}

/* ---------- Contact form (simple, local) (6) ---------- */
const contactForm = $('#contactForm');
if (contactForm){
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#contactName').value;
    const email = $('#contactEmail').value;
    const msg = $('#contactMsg').value;
    // Guardamos local (o podés integrarlo con servidor/email)
    const subs = JSON.parse(localStorage.getItem('car_contacts') || '[]');
    subs.push({ name, email, msg, date: new Date().toISOString() });
    localStorage.setItem('car_contacts', JSON.stringify(subs));
    $('#contactMsgOK').textContent = 'Gracias — tu suscripción/consulta fue guardada localmente.';
    contactForm.reset();
  });
}

/* ---------- Contadores dinámicos (11) ---------- */
function animateCounter(id, to, ms=1200){
  const el = document.getElementById(id);
  if (!el) return;
  let start = 0, step = Math.ceil(to / (ms/30));
  const iv = setInterval(() => {
    start += step;
    if (start >= to){ el.textContent = to; clearInterval(iv); }
    else el.textContent = start;
  }, 30);
}
window.addEventListener('load', () => {
  animateCounter('statYears', 139); // ejemplo
  animateCounter('statMakes', 120); // ejemplo
  animateCounter('statModels', 8000); // ejemplo
});

/* ---------- MAPA con Leaflet (19) ---------- */
function setupMap(){
  const map = L.map('map').setView([-34.6037, -58.3816], 12); // Buenos Aires por defecto
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  // Marcadores de ejemplo
  const markers = [
    { name:'Concesionaria A', coords:[-34.615, -58.375] },
    { name:'Concesionaria B', coords:[-34.595, -58.39] },
    { name:'Fábrica (ejemplo)', coords:[-34.62, -58.42] }
  ];
  markers.forEach(m => {
    L.marker(m.coords).addTo(map).bindPopup(`<strong>${m.name}</strong>`);
  });
}
if (document.getElementById('map')) setupMap();

/* ========== API real: NHTSA vPIC (18) ========== */
/* Usamos estos endpoints:
   - GetAllMakes -> https://vpic.nhtsa.dot.gov/api/vehicles/GetAllMakes?format=json
   - GetModelsForMakeId/{makeId}?format=json
   - También existe GetMakesForVehicleType/car etc (documentación vPIC).
   (No requiere clave/API key)
*/
const makeSelect = document.getElementById('makeSelect');
const modelSelect = document.getElementById('modelSelect');
const loadModelsBtn = document.getElementById('loadModels');
const apiResults = document.getElementById('apiResults');

async function fetchMakes(){
  try {
    makeSelect.innerHTML = '<option value="">Cargando fabricantes...</option>';
    const res = await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/GetAllMakes?format=json');
    const json = await res.json();
    const makes = json.Results.slice(0,500).sort((a,b)=> a.Make_Name.localeCompare(b.Make_Name)); // limit para velocidad
    makeSelect.innerHTML = '<option value="">-- Seleccioná fabricante --</option>';
    makes.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.Make_ID;
      opt.textContent = m.Make_Name;
      opt.dataset.name = m.Make_Name;
      makeSelect.appendChild(opt);
    });

    // también auto-llenar selects comparador
    ['compMakeA','compMakeB'].forEach(id => {
      const sel = document.getElementById(id);
      sel.innerHTML = '<option value="">-- Seleccioná fabricante --</option>';
      makes.forEach(m => sel.appendChild(m.cloneNode(true)));
    });

    // mostrar contadores aproximados
    document.getElementById('statMakes').textContent = json.Count || makes.length;
  } catch(e){
    makeSelect.innerHTML = '<option value="">Error cargando fabricantes</option>';
    console.error(e);
  }
}
fetchMakes();

/* Cargar modelos para un fabricante (por Make_ID) */
async function loadModelsForMake(makeId, targetSelect, year){
  targetSelect.innerHTML = '<option>Cargando...</option>';
  try {
    // Si tenemos año, se puede usar otros endpoints; usamos GetModelsForMakeId para simplicidad
    const res = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeId/${makeId}?format=json`);
    const json = await res.json();
    const models = (json.Results || []).map(r => r.Model_Name).filter(Boolean);
    targetSelect.innerHTML = '<option value="">-- Seleccioná modelo --</option>';
    Array.from(new Set(models)).forEach(m => {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      targetSelect.appendChild(opt);
    });
    document.getElementById('statModels').textContent = models.length || 'N/A';
  } catch(err){
    targetSelect.innerHTML = '<option>Error al cargar modelos</option>';
    console.error(err);
  }
}

if (loadModelsBtn){
  loadModelsBtn.addEventListener('click', () => {
    const makeId = makeSelect.value;
    const year = document.getElementById('yearInput').value;
    if (!makeId) { apiResults.innerHTML = '<div class="text-danger">Seleccioná un fabricante primero.</div>'; return; }
    loadModelsForMake(makeId, modelSelect, year);
  });
}

/* ---------- Comparador (10) - usa la misma lógica de modelos cargados ---------- */
async function syncComparatorMakes(){
  // ya cargamos fabricantes en compMakeA/B al init; ahora al cambiar fabricante cargamos modelos
  ['A','B'].forEach(suf => {
    const mSel = document.getElementById('compMake'+suf);
    const modSel = document.getElementById('compModel'+suf);
    mSel.addEventListener('change', () => {
      const selected = mSel.value;
      if (!selected){ modSel.innerHTML = '<option>Seleccione fabricante</option>'; return; }
      // cargamos modelos (reutilizamos función)
      loadModelsForMake(selected, modSel);
    });
  });
}
setTimeout(syncComparatorMakes, 1200); // pequeña espera hasta que Make list cargue

document.getElementById('btnCompare').addEventListener('click', async () => {
  const makeA = document.getElementById('compMakeA').selectedOptions[0];
  const modelA = $('#compModelA').value || 'N/A';
  const yearA = $('#compYearA').value || 'N/A';
  const makeB = document.getElementById('compMakeB').selectedOptions[0];
  const modelB = $('#compModelB').value || 'N/A';
  const yearB = $('#compYearB').value || 'N/A';
  // Para specs detalladas se necesitaría otra API (CarQuery / Car API con key). Aquí comparamos lo que podemos.
  const html = `
    <div class="row">
      <div class="col-md-6">
        <div class="card p-3">
          <h5>${makeA?.textContent || 'N/A'} — ${modelA} (${yearA})</h5>
          <p>Datos disponibles: fabricante (${makeA?.textContent || 'N/A'}), modelo (${modelA})</p>
          <small class="text-muted">Para especificaciones técnicas más completas recomendamos integrar CarQuery o Car API (requieren key para algunos endpoints).</small>
        </div>
      </div>
      <div class="col-md-6">
        <div class="card p-3">
          <h5>${makeB?.textContent || 'N/A'} — ${modelB} (${yearB})</h5>
          <p>Datos disponibles: fabricante (${makeB?.textContent || 'N/A'}), modelo (${modelB})</p>
        </div>
      </div>
    </div>
  `;
  $('#compareResult').innerHTML = html;
});

/* ---------- Busca filtrado simple (ejemplo para la galería) (9) ---------- */
const galleryImgs = () => $$('.galeria img');
/* Podés agregar un input para filtrar por alt u otros metadatos; dejo la función lista */

/* ---------- Datos iniciales y UI ---------- */
window.addEventListener('load', () => {
  // Mostrar secciones iniciales con animación
  $$('#historia, #partes, #tipos, #motores, #marcas, #galeria, #api, #comparador, #stats, #mapa, #comentarios, #contacto').forEach(s => {
    if (s) s.classList.add('hidden');
    if (s) observer.observe(s);
  });

  // Inicializa contenido que depende del DOM
  // (make list ya se carga en fetchMakes())
});
