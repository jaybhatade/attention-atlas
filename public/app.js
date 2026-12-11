const el = id => document.getElementById(id);
const form = document.querySelector('form');
el('words').textContent = 'Verbs: move, send, carry, bring, take, push, pull, slide. Colors: red, blue, green, black, white, yellow, gray, pink. Items: box, bag, folder, parcel, book, basket, tube, binder. Places: desk, depot, garage, laboratory, workshop, warehouse, office, counter. Numbers: one to four.';

function cell(row, tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  row.append(node);
  return node;
}

function render({source, target, attention}) {
  el('translation').textContent = target.join(' ');
  const grid = el('grid');
  grid.replaceChildren();
  const header = grid.createTHead().insertRow();
  cell(header, 'th', 'FR ↓ / EN →');
  source.forEach(word => cell(header, 'th', word).scope = 'col');
  const body = grid.createTBody();
  target.forEach((word, i) => {
    const row = body.insertRow();
    cell(row, 'th', word).scope = 'row';
    attention[i].forEach((weight, j) => {
      const button = cell(row.insertCell(), 'button', Math.round(weight * 100) + '%');
      const color = [238,246,242].map((v,k) => Math.round(v + weight * ([7,91,80][k] - v)));
      button.style.backgroundColor = 'rgb(' + color.join(',') + ')';
      button.style.color = weight > 0.57 ? 'white' : '#163a36';
      const detail = 'French “' + word + '” (step ' + (i+1) + ') → English “' + source[j] + '” (position ' + (j+1) + '): ' + (100*weight).toFixed(3) + '% attention';
      button.setAttribute('aria-label', detail);
      for (const event of ['focus','mouseenter','click']) button.addEventListener(event, () => el('detail').textContent = detail);
    });
  });
  el('detail').textContent = 'Select a cell to inspect its weight.';
  el('result').hidden = false;
}

let request = 0;
async function run() {
  const id = ++request;
  el('result').hidden = true;
  el('status').textContent = 'Translating…';
  try {
    const response = await fetch('/api/translate?text=' + encodeURIComponent(el('source').value));
    const data = await response.json();
    if (id !== request) return;
    if (!response.ok) throw new Error(data.error || 'Translation failed.');
    render(data);
    el('status').textContent = '';
  } catch (error) {
    if (id === request) el('status').textContent = error.message;
  }
}
form.addEventListener('submit', event => { event.preventDefault(); run(); });
el('examples').addEventListener('change', event => {
  if (event.target.value) { el('source').value = event.target.value; run(); }
});
run();
