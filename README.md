# Attention Atlas

An interactive English-to-French translation inspector. Enter a handling instruction, translate it, then select a heatmap cell to see how much attention one decoder step assigned to one source position.

## Run locally

Use Node.js 22 and run the following commands from this directory. The trained weights ship with the app. The server uses only Node built-ins.

```sh
npm start
```

Open [localhost on port 3000](http://localhost:3000). Set the PORT environment variable to change the port. Run `npm test` to check a known translation, matrix dimensions, row normalization and input validation.

## Try an instruction

Enter **move the red box to desk one**. The model generates **déplacez le boîtier rouge vers le bureau un**. The interface lists the supported vocabulary and lets you load example sentences. Use the pattern **verb the color item to place number**. Word order outside this pattern is experimental. Unknown words receive a validation error.

Read the matrix one row at a time. Columns are English source positions. Rows are emitted French tokens. Darker cells carry greater weight. Hover, focus or tap a cell for its numeric weight. The encoder embeds context into each position, so a high weight need not indicate a word-for-word translation.

## Model and corpus

The encoder is a single-layer, 48-unit tanh RNN. Its final state initializes a recurrent decoder. At each step the decoder reads the previous target token and computes a dot product between its new hidden state and each encoder state. A softmax converts the scores to weights. The output layer receives the decoder state and the weighted sum of encoder states. One attention head serves one layer.

The corpus generator enumerates 16,384 unique instruction pairs using eight verbs, eight objects, eight colors, eight destinations and four numbers. It shuffles pairs with seed 17 and assigns 14,000 to training, 1,000 to validation and 1,384 to testing. The splits contain distinct instructions and share grammar and vocabulary. This synthetic corpus evaluates recombination within a constrained domain. General French translation quality is outside the evaluation.

Training uses teacher forcing, token cross-entropy, Adam, minibatches of 128 and gradient clipping. Validation uses greedy decoding and exact sentence match, including the end token. The first epoch reached 73.6% validation exact match. The second reached 100%, meeting the stopping criterion. The final checkpoint achieved **1,384 / 1,384** exact matches on the test split.

## Reproduce training

Use Python 3.12 in a virtual environment. Retraining overwrites api/model.json. Serving the checkpoint requires only Node.js.

```sh
python -m pip install torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu
python train.py
npm test
```

## API

Send a GET request to `/api/translate?text=move%20the%20red%20box%20to%20desk%20one`. A successful response contains arrays named `source`, `target` and `attention`. Entry `attention[i][j]` is the weight on source position j when generating target position i. Each row sums to one before display rounding. Start and end markers are omitted. The API limits inputs to 240 characters and 32 tokens and caps greedy generation at 24 steps. Invalid input returns HTTP 400. Unsupported methods return 405.

## Project layout

| Path | Purpose |
| --- | --- |
| corpus.py | Bilingual lexicon, sentence generation and deterministic splits |
| train.py | Encoder, decoder, training, evaluation and export |
| api/model.json | Learned weights, vocabularies and evaluation metrics |
| lib/inference.js | Forward pass and attention extraction used by both servers |
| api/translate.js | Stateless HTTP handler for deployment |
| public/ | Responsive interface and keyboard-accessible heatmap |
| server.js | Local HTTP server |
| test.js | Inference and validation checks |

## Deploy

Deploy this directory as the project root on Vercel. Use the Other framework preset and public as the static output directory. The Node function in api/translate.js loads the checked-in checkpoint. Each inference request computes its matrix directly from the model.
