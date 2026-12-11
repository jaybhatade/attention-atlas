"""Train a recurrent encoder and decoder, then export portable weights."""
import json
from pathlib import Path

import torch
from torch import nn

from corpus import splits

ROOT = Path(__file__).resolve().parent
SIZE = 48


class Translator(nn.Module):
    def __init__(self, ns, nt):
        super().__init__()
        self.source = nn.Embedding(ns, SIZE)
        self.target = nn.Embedding(nt, SIZE)
        self.encoder = nn.RNN(SIZE, SIZE, batch_first=True)
        self.decoder = nn.RNNCell(SIZE, SIZE)
        self.output = nn.Linear(SIZE * 2, nt)

    def forward(self, src, dst, greedy=False):
        states, last = self.encoder(self.source(src))
        hidden = last[0]
        token = torch.zeros_like(src[:, 0])
        scores = []
        for expected in dst.unbind(1):
            hidden = self.decoder(self.target(token), hidden)
            attention = (states @ hidden.unsqueeze(2)).softmax(1)
            context = (states * attention).sum(1)
            logits = self.output(torch.cat((hidden, context), 1))
            scores.append(logits)
            token = logits.argmax(1) if greedy else expected
        return torch.stack(scores, 1)


def vocabulary(sentences, special=()):
    return list(special) + sorted({word for line in sentences for word in line.split()})


def encode(lines, vocab):
    ids = {word: i for i, word in enumerate(vocab)}
    return torch.tensor([[ids[w] for w in line.split()] for line in lines])


def main():
    torch.manual_seed(17)
    torch.set_num_threads(2)
    train, validation, test = splits()
    source, target = zip(*train)
    sv = vocabulary(source)
    tv = vocabulary(target, ("<start>", "<end>"))
    model = Translator(len(sv), len(tv))
    optimizer = torch.optim.Adam(model.parameters(), lr=0.004)

    def tensors(pairs):
        source, target = zip(*pairs)
        return encode(source, sv), encode([line + " <end>" for line in target], tv)

    @torch.no_grad()
    def accuracy(pairs):
        x, y = tensors(pairs)
        hits = [model(a, b, True).argmax(2).eq(b).all(1)
                for a, b in zip(x.split(128), y.split(128))]
        return torch.cat(hits).float().mean().item()

    x, y = tensors(train)
    for epoch in range(20):
        for batch in torch.randperm(len(x)).split(128):
            optimizer.zero_grad()
            scores = model(x[batch], y[batch])
            loss = nn.functional.cross_entropy(scores.flatten(0, 1), y[batch].flatten())
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 5)
            optimizer.step()
        valid = accuracy(validation)
        print(f"Epoch {epoch+1}: validation exact match {valid:.4f}", flush=True)
        if valid >= 0.999:
            break
    artifact = dict(source=sv, target=tv, weights={
        k: v.detach().tolist() for k, v in model.state_dict().items()},
        metrics=dict(train=len(train), validation=len(validation), test=len(test),
                     epochs=epoch+1, validation_exact=valid, test_exact=accuracy(test)))
    (ROOT / "api" / "model.json").write_text(json.dumps(artifact, separators=(",", ":")), encoding="utf8")
    print(artifact["metrics"])


if __name__ == "__main__":
    main()
