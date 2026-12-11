const model = require('../api/model.json');
const w = model.weights;
const sourceIds = new Map(model.source.map((word, i) => [word, i]));
const dot = (x, y) => x.reduce((sum, v, i) => sum + v * y[i], 0);

function recurrent(input, previous, layer, suffix) {
  return w[layer + '.weight_ih' + suffix].map((row, i) => Math.tanh(
    dot(row, input) + dot(w[layer + '.weight_hh' + suffix][i], previous)
    + w[layer + '.bias_ih' + suffix][i] + w[layer + '.bias_hh' + suffix][i]
  ));
}

function translate(sentence) {
  if (typeof sentence !== 'string' || !sentence.trim() || sentence.length > 240)
    throw new Error('Enter a sentence between 1 and 240 characters.');
  const source = sentence.trim().toLowerCase().replace(/[.!?]+$/, '').trim().split(/\s+/);
  if (source.length > 32) throw new Error('Use at most 32 source tokens.');
  let hidden = w['encoder.bias_ih_l0'].map(() => 0);
  const states = source.map(word => {
    if (!sourceIds.has(word)) throw new Error('Outside the training vocabulary: ' + word);
    hidden = recurrent(w['source.weight'][sourceIds.get(word)], hidden, 'encoder', '_l0');
    return hidden;
  });
  const target = [], attention = [];
  let token = 0;
  for (let step = 0; step < 24; step++) {
    hidden = recurrent(w['target.weight'][token], hidden, 'decoder', '');
    const scores = states.map(state => dot(state, hidden));
    const max = Math.max(...scores);
    const exp = scores.map(s => Math.exp(s - max));
    const sum = exp.reduce((a, b) => a + b, 0);
    const row = exp.map(v => v / sum);
    const context = hidden.map((_, i) => dot(row, states.map(s => s[i])));
    const features = hidden.concat(context);
    const logits = w['output.weight'].map((r, i) => dot(r, features) + w['output.bias'][i]);
    token = logits.indexOf(Math.max(...logits));
    if (token === 1) break;
    target.push(model.target[token]);
    attention.push(row);
  }
  return {source, target, attention};
}

module.exports = {translate};
