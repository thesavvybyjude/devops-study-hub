---
id: deep-learning
title: "Deep Learning: Neural Nets, CNNs, RNNs, Transformers and PyTorch"
group: AI Engineering
order: 55
level: intermediate → advanced
time: 28h
summary: How neural networks learn and why they work. Layers and backpropagation built from scratch, training stability, convolutional networks for images, recurrent networks for sequences, attention and the transformer, then PyTorch, TensorFlow and Keras workflows, GPUs and transfer learning.
clear: true
---
## Overview
Deep learning is machine learning with many-layered neural networks. It is the reason images, speech and language became solvable at scale, and it is the base under every large language model in Large Language Models. The core idea is small: stack simple functions with adjustable weights, measure the error, and nudge every weight to reduce it using the chain rule of calculus (backpropagation).

This module builds the idea from the ground up. **Neural networks and backpropagation** in plain NumPy so nothing is magic. **Training craft**: initialisation, normalisation, regularisation, optimisers and schedules. **CNNs** for images, **RNNs and LSTMs** for sequences, **attention and the transformer** for almost everything now. Then the tools: **PyTorch** (the research and industry default), **TensorFlow and Keras**, and **GPUs**.

The sources behind it: the official PyTorch tutorials (tensors, autograd, build model, optimisation, save and load), Andrej Karpathy's *Neural Networks: Zero to Hero* (backpropagation by hand up to GPT), the open textbook *Dive into Deep Learning* (d2l.ai) and the original transformer paper, *Attention Is All You Need*. All text and code here are written for this course. The NumPy examples run anywhere; the PyTorch, Keras and GPU examples are written from the documentation and were not run in this workspace.

**You will be able to:**
- Explain neurons, layers and backpropagation.
- Describe CNNs, recurrent networks, attention and transformers.
- Write a PyTorch training loop and choose a framework.
- Use GPUs well and build an autoencoder.

**Before you start:** You know ML basics ([Machine Learning](#machine-learning)) and derivatives ([AI Math](#ai-math)).

## Why it matters
**Before:** a learner copies a PyTorch snippet, the loss turns to `nan`, and they cannot tell if the data, the learning rate or the architecture is at fault.

**After:** the learner knows what each line of the loop does, can overfit one batch to test the code, reads loss curves, and chooses between a CNN, a recurrent model and a transformer for a reason.

**Real-world example:** a clinic wants to flag X-ray images for review. Training a CNN from scratch on 800 images overfits. Starting from a pretrained network and fine-tuning the last layers with augmentation works, and a held-out set from a different hospital reveals how much it really generalises.

## Diagram
```mermaid
flowchart LR
    A[Batch of data] --> B[Forward pass<br/>layers]
    B --> C[Loss<br/>how wrong]
    C --> D[Backward pass<br/>gradients]
    D --> E[Optimizer step<br/>update weights]
    E --> A
    C -.-> F[Validation loss<br/>stop and tune]
```
Every deep learning framework runs this loop: forward, loss, backward, update, repeat, while watching validation loss.

## Core concepts
### Neurons, layers and backpropagation
A **neuron** computes a weighted sum of its inputs plus a bias, then passes it through an **activation function**. A **layer** is many neurons side by side; a **network** stacks layers. Without activations a stack of layers collapses into one linear map, so activations (ReLU, GELU, tanh, sigmoid, softmax at the output) are what let a network model curved, complex relationships. The **universal approximation theorem** says a wide enough network can approximate almost any function, but it does not say how easily it can be learned.

Training needs a **loss** (mean squared error for numbers, **cross-entropy** for classes) and **gradients**. **Backpropagation** applies the chain rule layer by layer, from the loss back to every weight, reusing intermediate results so the cost is about that of the forward pass. Each weight then moves a small step against its gradient (gradient descent, [Math Foundations for AI](#ai-math)). Frameworks do this automatically (**autograd**), but building one network by hand in NumPy is the best way to demystify it. A key test: a correct implementation can **overfit a tiny dataset to near-zero loss**; if it cannot, there is a bug.

- **Forward pass:** compute outputs layer by layer.
- **Backward pass:** compute gradients with the chain rule.
- **Softmax and cross-entropy:** the standard pairing for classification; use the logits version of the loss in frameworks.
- **Vanishing and exploding gradients:** gradients that shrink or blow up in deep stacks.
- **Computational graph:** the record of operations autograd walks backwards.

<!-- flow: Inputs:chart|Weighted sum and activation:gear|Loss:fire|Gradients back to weights:robot -->
<!-- say: Inputs flow through weighted sums and activations. | The loss measures the error. | The chain rule sends gradients back to every weight. -->
<!-- ex: 0 -->
<!-- q: Which algorithm applies the chain rule backwards through a network to get every gradient? | loss.___() | backward | PyTorch exposes it as backward. -->

<!-- simple: A neuron is a weighted sum plus a bend. Layers stack them. Backprop learns the weights. -->
<!-- deep: Forward pass, loss, backward pass and updates. -->

### Training craft: initialisation, normalisation, regularisation and optimisers
Training deep networks is mostly about keeping signals and gradients healthy. **Initialisation** (Xavier/Glorot for tanh, He/Kaiming for ReLU) sets starting weights so activations neither vanish nor explode. **Normalisation** layers (BatchNorm for CNNs, **LayerNorm** for transformers) keep activations well scaled and make training faster and steadier. **Residual (skip) connections** let gradients flow around layers, which is what made very deep networks trainable (ResNet) and is used in every transformer.

Fight overfitting with **more data**, **data augmentation** (flips, crops, noise), **dropout** (randomly zero activations during training), **weight decay** (a penalty on large weights) and **early stopping**. Choose the **optimiser**: SGD with momentum is a strong classic; **Adam** and **AdamW** adapt step sizes per weight and are the usual default (AdamW decouples weight decay). A **learning rate schedule** (warm-up then cosine or linear decay) usually matters more than the optimiser. Practical tools: **gradient clipping** against exploding gradients, **mixed precision** (float16 or bfloat16) for speed and memory, and **gradient accumulation** to simulate large batches. Debug by overfitting one batch, checking the initial loss is about `ln(num_classes)`, and plotting training and validation loss together.

- **Learning rate:** the most important hyperparameter; find it first.
- **Batch size:** larger is faster per epoch but changes the best learning rate.
- **Dropout and weight decay:** regularisers for overfitting.
- **AdamW with warm-up and decay:** the common modern recipe.
- **Seeds and determinism:** set seeds, expect small run-to-run differences.

<!-- flow: Healthy init:gear|Normalise and skip:box|Regularise:lock|Schedule the learning rate:chart -->
<!-- say: Start from a sensible initialisation. | Add normalisation and skip connections. | Regularise, then schedule the learning rate. -->
<!-- ex: 0 -->
<!-- q: Which layer randomly zeroes activations during training to reduce overfitting? | nn.___(p=0.1) | Dropout | It is active only in training mode. -->

<!-- simple: Training is a craft of good starting values and guardrails. -->
<!-- deep: Initialisation, normalisation, regularisation and optimisers like Adam. -->

### Convolutional neural networks (CNNs) for images
An image is a grid of pixels; a fully connected network would need millions of weights and ignore spatial structure. A **convolution** slides a small filter (kernel) across the image and computes a dot product at each position. The same weights are reused everywhere (**weight sharing**), so the layer detects a pattern wherever it appears (**translation equivariance**) with few parameters. Early layers learn edges and textures, deeper layers learn shapes and parts. **Pooling** (max or average) shrinks the map and adds a little invariance; **stride** and **padding** control the output size.

Landmark designs: LeNet and AlexNet (the deep learning breakthrough on ImageNet), VGG (stacks of small filters), **ResNet** (residual blocks, still a strong baseline), EfficientNet and ConvNeXt. For most real projects you do not train from scratch: you take a **pretrained** model, replace the final layer and **fine-tune** (transfer learning). Beyond classification, CNN-style networks do **object detection** (YOLO), **segmentation** (U-Net) and feature extraction. Vision transformers (ViT) now compete with and often replace CNNs, but CNNs remain efficient and a good first choice for small image tasks.

- **Kernel, stride, padding:** filter size, step and border handling.
- **Feature map:** the output of one filter.
- **Output size:** `(W − K + 2P) / S + 1`.
- **Data augmentation:** random flips, crops and colour changes.
- **Transfer learning:** reuse pretrained features.

<!-- flow: Image pixels:img|Convolution filters:gear|Pooling:box|Class scores:check -->
<!-- say: Filters slide across the image to find patterns. | Pooling shrinks the maps. | Later layers combine parts into a class score. -->
<!-- ex: 1 -->
<!-- q: What do you call reusing a pretrained network and training only a new head or the last layers? | ___ learning | transfer | Used when you have little data. -->

<!-- simple: CNNs slide small filters over images. -->
<!-- deep: Convolutions, pooling and feature maps. -->

### Recurrent networks, LSTM and GRU
Text, audio and sensor streams are **sequences** where order and context matter. A **recurrent neural network (RNN)** reads one step at a time and keeps a **hidden state** that carries information forward; the same weights are applied at every step. Training uses backpropagation through time, and plain RNNs struggle with long sequences because gradients shrink (vanish) or blow up across many steps. **LSTM** and **GRU** cells add **gates** that decide what to keep, write and forget, which lets them remember over longer spans. Sequence-to-sequence models (an encoder RNN and a decoder RNN) powered the first neural translation systems, and adding an attention mechanism let the decoder look back at all encoder states instead of one compressed vector.

RNNs are inherently sequential, so they train slowly on modern hardware and still forget very distant context. That is why transformers took over language. RNN-like ideas live on in state-space models (Mamba) and are still a sensible small, low-latency choice for streaming signals and tiny devices. Understanding them explains why attention was invented.

- **Hidden state:** the memory passed from step to step.
- **Backpropagation through time:** unroll the loop and apply the chain rule.
- **Gates (LSTM, GRU):** learned switches that control memory.
- **Gradient clipping:** a standard fix for exploding gradients in RNNs.
- **Teacher forcing:** feed the true previous token while training a decoder.

<!-- flow: Token at step t:doc|Update hidden state:gear|Carry memory forward:disk|Predict next:robot -->
<!-- say: At each step the RNN reads one item. | It updates a hidden state. | That state carries memory to the next step. -->
<!-- ex: 2 -->
<!-- q: Which recurrent cell type adds gates to keep or forget memory over long spans? | nn.___(input_size, hidden_size) | LSTM | Long short-term memory. -->

<!-- simple: Recurrent networks read sequences step by step. -->
<!-- deep: RNN, LSTM and GRU with their memory gates. -->

### Attention and the transformer
**Attention** lets a model weigh which parts of the input matter for each output. Each token makes a **query**, a **key** and a **value** vector. A token's output is a weighted average of all values, where the weight comes from how well its query matches each key: `softmax(Q·Kᵀ / √d) · V`. This is **scaled dot-product attention**, and the √d keeps the scores in a range where softmax gradients stay healthy. **Multi-head attention** runs several attention operations in parallel so different heads can specialise (syntax, position, topic). Because attention has no built-in order, **positional encodings** (sinusoidal, learned or rotary) tell the model where each token sits.

The **transformer** (Vaswani et al., 2017, *Attention Is All You Need*) stacks blocks of multi-head attention and a feed-forward network, each wrapped with residual connections and layer normalisation. All positions are processed in parallel, which is why transformers train fast on GPUs and scale to huge sizes. The **encoder** (bidirectional, like BERT) suits understanding tasks; the **decoder** (causal masked, like GPT) predicts the next token and generates text; encoder-decoder models (T5) translate and summarise. A **causal mask** hides future tokens so generation cannot cheat. The cost of attention grows with the square of the sequence length, which motivates efficient variants such as FlashAttention, grouped-query attention and long-context tricks covered in [Large Language Models](#large-language-models).

- **Query, key, value:** what I look for, what I offer, what I pass on.
- **Self-attention:** every token attends to every token in the same sequence.
- **Causal mask:** blocks attention to future positions.
- **Positional encoding:** injects order information.
- **Quadratic cost:** memory and compute grow with sequence length squared.

<!-- flow: Tokens to Q K V:doc|Score and softmax:chart|Weighted values:gear|Next layer:robot -->
<!-- say: Each token produces a query, key and value. | Scores come from query-key matches, then softmax. | The output is a weighted blend of values. -->
<!-- ex: 3 -->
<!-- q: In scaled dot-product attention, scores are divided by the square root of what? | scores = q @ k.T / ___(d) | sqrt | It keeps scores in a stable range. -->

<!-- simple: Attention lets a model focus on the useful parts of the input. -->
<!-- deep: Self-attention and the transformer block. -->

### PyTorch: tensors, autograd and the training loop
**PyTorch** is the dominant framework for research and for most production work on language models. Its parts: **tensors** (NumPy-like arrays that can live on a GPU), **autograd** (records operations and computes gradients), **`nn.Module`** (a model with parameters), **`Dataset` and `DataLoader`** (batches, shuffling, parallel loading), **loss functions** and **optimisers** (`torch.optim`). The official tutorials teach exactly this path: tensors, datasets and dataloaders, transforms, building the model, autograd, optimisation, then saving and loading.

The standard loop: for each batch, move data to the device, zero the gradients, run the forward pass, compute the loss, call `loss.backward()`, then `optimizer.step()`. Remember `model.train()` and `model.eval()` (they change dropout and batch-norm behaviour) and wrap evaluation in `torch.no_grad()`. Save the model's `state_dict` rather than the whole object, and track a **checkpoint** with the optimiser state and epoch so you can resume. Use `torch.compile`, mixed precision (`torch.autocast`) and a learning rate scheduler once the basic loop is correct. Libraries such as PyTorch Lightning, Hugging Face Accelerate and the Hugging Face `Trainer` remove boilerplate, but know the raw loop first so you can debug it.

- **`.to(device)`:** move tensors and models to CPU or GPU.
- **`optimizer.zero_grad()`:** clear old gradients, since PyTorch accumulates them.
- **`model.train()` and `model.eval()`:** switch layer behaviour.
- **`state_dict`:** the portable set of parameters to save.
- **`torch.no_grad()`:** skip gradient tracking in evaluation.

<!-- flow: DataLoader batch:disk|Forward and loss:gear|backward:robot|optimizer.step:check -->
<!-- say: The loader hands over a batch. | Forward pass and loss. | backward, then the optimizer updates the weights. -->
<!-- ex: 4 -->
<!-- q: Which call clears accumulated gradients before the next backward pass? | optimizer.___() | zero_grad | PyTorch adds new gradients to old ones. -->

<!-- simple: PyTorch gives tensors, automatic gradients and a simple training loop. -->
<!-- deep: Datasets, DataLoaders, loss, optimiser and eval mode. -->

### TensorFlow, Keras, JAX and choosing a framework
**TensorFlow** with its high-level **Keras** API is the other major framework, strong in production tooling (TensorFlow Serving, TFLite for mobile and edge, TensorFlow.js for browsers). Keras 3 now runs on top of TensorFlow, PyTorch or JAX, so the same model code can target different backends. Keras gives a concise `model.fit()` workflow: define layers, `compile` with an optimiser and loss, then `fit`. **JAX** offers NumPy-style code with automatic differentiation, JIT compilation and easy vectorisation and parallelism; it is popular in research and large-scale training.

How to choose: for learning, jobs and the open-source language model ecosystem (Hugging Face, vLLM, most papers) use **PyTorch**. Choose Keras for quick, readable prototypes and when your deployment target is the TensorFlow ecosystem. Consider JAX for research that needs fine control over compilation and TPUs. Whatever you pick, learn the concepts once; the frameworks differ in syntax far more than in ideas. To move a model between frameworks and runtimes use **ONNX**, and for fast CPU or edge inference use ONNX Runtime or TFLite ([AI Infrastructure](#ai-infrastructure)).

- **Keras `fit` workflow:** compile, fit, evaluate, predict.
- **TFLite and ONNX Runtime:** lightweight inference for devices and servers.
- **JIT compilation:** compile a function to run faster.
- **Eager versus graph mode:** run line by line or as an optimised graph.
- **Interoperability:** ONNX as a shared model format.

<!-- flow: Define layers:code|Compile loss and optimizer:gear|fit on data:robot|Export for serving:server -->
<!-- say: Define the layers. | Compile with a loss and an optimizer. | Fit, then export the model for serving. -->
<!-- ex: 5 -->
<!-- q: Which Keras method trains the model on data? | model.___(x, y, epochs=5) | fit | Called after compile. -->

<!-- simple: TensorFlow, Keras and JAX are other good frameworks. -->
<!-- deep: Choose by ecosystem, team and deployment. -->

### GPUs, memory and good practice
Neural networks are mostly matrix multiplications, and **GPUs** do thousands of them in parallel, so training on a GPU can be tens of times faster than on a CPU. Key facts: the model weights, the activations saved for backprop, the gradients and the optimiser state all sit in **GPU memory (VRAM)**, and running out causes the familiar **out-of-memory error**. Reduce memory with a smaller batch, **mixed precision** (bfloat16 or float16), **gradient accumulation**, **gradient checkpointing** (recompute activations instead of storing them) and, for large models, sharding across several GPUs. Keep the **data loader** fast (parallel workers, pinned memory) so the GPU is never waiting. `nvidia-smi` shows memory use and utilisation; a GPU stuck below full utilisation usually means a data bottleneck.

Good practice scales with project size: fix **random seeds**, log the **learning rate and loss curves** (TensorBoard or Weights and Biases, [MLOps and LLMOps](#mlops-llmops)), **checkpoint** regularly, **overfit a small batch first**, change one thing at a time, and keep a **validation set** that is never used for training. Start with a small model and dataset to iterate fast. Be honest about cost: training large models is expensive, so prefer fine-tuning and pretrained weights ([Large Language Models](#large-language-models)), and check the licence of any weights and datasets.

- **VRAM:** GPU memory that holds weights, activations, gradients and optimiser state.
- **Mixed precision:** lower-precision math for speed and memory.
- **Gradient checkpointing:** trade compute for memory.
- **Data loader workers:** parallel loading so the GPU stays busy.
- **Checkpointing:** save progress so a crash does not lose a run.

<!-- flow: Small model first:gear|Check GPU memory:eye|Mixed precision:chart|Checkpoint and resume:disk -->
<!-- say: Start with a small model and a small dataset. | Watch GPU memory and utilisation. | Use mixed precision and checkpoints for bigger runs. -->
<!-- ex: 6 -->
<!-- q: Which command line tool shows GPU memory use and utilisation on NVIDIA machines? | $ ___-smi | nvidia | It lists processes and memory. -->

<!-- simple: Neural nets are mostly matrix multiplications, which GPUs do well. -->
<!-- deep: Batch size, memory and mixed precision. -->

### Autoencoders: compress, denoise and spot anomalies
An **autoencoder** is a network trained to rebuild its own input through a narrow middle layer (the bottleneck or code). Because the code is smaller than the input, the network must keep the most useful structure and drop the rest, so it learns a compressed representation without labels. With purely linear layers and a squared-error loss it ends up learning the same subspace as PCA; non-linear layers can follow curved structure.

Three practical variants matter. A **denoising autoencoder** is fed a corrupted input but scored against the clean one, which stops it from just copying. A **sparse** autoencoder penalises active units so few of them fire at once. A **variational autoencoder** learns a distribution in the code space so you can sample new items. For **anomaly detection**, train only on normal data and flag rows whose reconstruction error is far above the usual range, since the model has never learned to rebuild them. Choose the threshold on held-out normal data (for example a high percentile) and check it against known bad cases, because a model with a wide bottleneck can rebuild anything.

- **Bottleneck:** forces a compressed code; too wide and it just copies.
- **Denoising:** corrupt the input, reconstruct the clean target.
- **Anomaly detection:** high reconstruction error on rows unlike the training data.
- **Variational:** a distribution in code space for sampling.

<!-- flow: Encode to a small code:gear|Decode back:box|Compare with the input:chart|Flag a large error:eye -->
<!-- say: The bottleneck forces the network to keep only the important structure. | A denoising autoencoder reconstructs the clean version of a noisy input. | Rows that rebuild badly are anomaly candidates. -->
<!-- ex: 7 -->
<!-- q: To detect anomalies with an autoencoder, you flag rows with a large reconstruction ___ | score = reconstruction____(row)  # the difference between input and rebuilt output | error | Train on normal data only and set the threshold on held-out normal rows. -->

<!-- simple: An autoencoder learns to rebuild its input from a small summary. -->
<!-- deep: Compression, denoising and anomaly detection. -->

## Commands and examples
### A neural network and backpropagation in NumPy
Learns XOR, which no single linear layer can. If it cannot overfit this, there is a bug.
```python
import numpy as np

rng = np.random.default_rng(0)
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
y = np.array([[0], [1], [1], [0]], dtype=float)

W1 = rng.normal(0, 1, (2, 8)); b1 = np.zeros(8)
W2 = rng.normal(0, 1, (8, 1)); b2 = np.zeros(1)
sigmoid = lambda z: 1 / (1 + np.exp(-z))
lr = 0.5

for step in range(4000):
    h = np.tanh(X @ W1 + b1)                 # forward
    p = sigmoid(h @ W2 + b2)
    loss = -np.mean(y * np.log(p + 1e-9) + (1 - y) * np.log(1 - p + 1e-9))
    dz2 = (p - y) / len(X)                   # backward: cross-entropy through sigmoid
    dW2 = h.T @ dz2; db2 = dz2.sum(0)
    dh = dz2 @ W2.T * (1 - h ** 2)           # chain rule through tanh
    dW1 = X.T @ dh; db1 = dh.sum(0)
    W1 -= lr * dW1; b1 -= lr * db1; W2 -= lr * dW2; b2 -= lr * db2
    if step in (0, 1000, 3999):
        print(f"step {step:>4} loss {loss:.4f}")
print("predictions:", p.round(2).ravel())
```

**Predict first.** What is the goal of this example: A neural network and backpropagation in NumPy? <details><summary>Check your prediction</summary>Learns XOR, which no single linear layer can. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>X = np.array(&#91;&#91;0, 0&#93;, &#91;0, 1&#93;, &#91;1, 0&#93;, &#91;1, 1&#93;&#93;, dtype=float)</code>
4. Read: <code>y = np.array(&#91;&#91;0&#93;, &#91;1&#93;, &#91;1&#93;, &#91;0&#93;&#93;, dtype=float)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### A convolution and max pooling in NumPy
```python
import numpy as np

def conv2d(img, kernel):
    kh, kw = kernel.shape
    H, W = img.shape
    out = np.zeros((H - kh + 1, W - kw + 1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]):
            out[i, j] = (img[i:i + kh, j:j + kw] * kernel).sum()
    return out

def max_pool(x, k=2):
    H, W = x.shape[0] // k * k, x.shape[1] // k * k
    return x[:H, :W].reshape(H // k, k, W // k, k).max(axis=(1, 3))

img = np.zeros((8, 8)); img[:, 4:] = 1.0                      # a vertical edge
edge = np.array([[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], dtype=float)
fm = conv2d(img, edge)
print("feature map shape:", fm.shape, " strongest response column:", int(np.abs(fm).sum(0).argmax()))
print("after pooling:", max_pool(fm).shape, "  size formula (8-3+0)/1+1 =", (8 - 3) // 1 + 1)
```

**Predict first.** What is the goal of this example: A convolution and max pooling in NumPy? <details><summary>Check your prediction</summary>A convolution and max pooling in NumPy Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>kh, kw = kernel.shape</code>
3. Read: <code>H, W = img.shape</code>
4. Read: <code>out = np.zeros((H - kh + 1, W - kw + 1))</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Why plain RNNs forget: the gradient across many steps
```python
import numpy as np

rng = np.random.default_rng(1)
H = 16
for scale in (0.5, 1.0, 1.5):
    W = rng.normal(0, 1, (H, H)); W *= scale / max(abs(np.linalg.eigvals(W)))   # set the largest eigenvalue magnitude
    g = np.ones(H)
    for t in range(50):                      # gradient flowing back through 50 time steps (linear case)
        g = W.T @ g
    print(f"recurrent weight scale {scale}: gradient norm after 50 steps = {np.linalg.norm(g):.3g}")
# scale below 1 vanishes, above 1 explodes; LSTM gates and clipping are the fixes.
```

**Predict first.** What is the goal of this example: Why plain RNNs forget: the gradient across many steps? <details><summary>Check your prediction</summary>Why plain RNNs forget: the gradient across many steps Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(1)</code>
3. Read: <code>W = rng.normal(0, 1, (H, H)); W *= scale / max(abs(np.linalg.eigval...</code>
4. Read: <code>g = np.ones(H)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Scaled dot-product attention with a causal mask
```python
import numpy as np

def causal_attention(Q, K, V):
    d = Q.shape[-1]
    scores = Q @ K.T / np.sqrt(d)
    mask = np.triu(np.ones_like(scores), k=1).astype(bool)          # hide future positions
    scores = np.where(mask, -1e9, scores)
    w = np.exp(scores - scores.max(-1, keepdims=True)); w /= w.sum(-1, keepdims=True)
    return w @ V, w

rng = np.random.default_rng(0)
T, d = 5, 8
x = rng.normal(size=(T, d))
Wq, Wk, Wv = (rng.normal(0, 0.5, (d, d)) for _ in range(3))
out, w = causal_attention(x @ Wq, x @ Wk, x @ Wv)
print("attention weights (row t only sees positions <= t):")
print(w.round(2))
print("rows sum to 1:", np.allclose(w.sum(-1), 1), " output shape:", out.shape)
```

**Predict first.** What is the goal of this example: Scaled dot-product attention with a causal mask? <details><summary>Check your prediction</summary>Scaled dot-product attention with a causal mask Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>d = Q.shape&#91;-1&#93;</code>
3. Read: <code>scores = Q @ K.T / np.sqrt(d)</code>
4. Read: <code>mask = np.triu(np.ones_like(scores), k=1).astype(bool)          # h...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### The PyTorch training loop (not run here)
Written from the PyTorch tutorials. Needs `pip install torch`. The model, data and sizes are placeholders.
```python
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

device = "cuda" if torch.cuda.is_available() else "cpu"
torch.manual_seed(0)

X = torch.randn(2000, 20); y = (X[:, 0] + X[:, 1] > 0).long()
train = DataLoader(TensorDataset(X[:1600], y[:1600]), batch_size=64, shuffle=True)
val = DataLoader(TensorDataset(X[1600:], y[1600:]), batch_size=256)

model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Dropout(0.1), nn.Linear(64, 2)).to(device)
loss_fn = nn.CrossEntropyLoss()                      # takes raw logits
opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)

for epoch in range(5):
    model.train()
    for xb, yb in train:
        xb, yb = xb.to(device), yb.to(device)
        opt.zero_grad()
        loss = loss_fn(model(xb), yb)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
    model.eval()
    with torch.no_grad():
        correct = sum((model(xb.to(device)).argmax(1).cpu() == yb).sum().item() for xb, yb in val)
    print(f"epoch {epoch} val accuracy {correct / len(val.dataset):.3f}")

torch.save({"model": model.state_dict(), "opt": opt.state_dict(), "epoch": epoch}, "checkpoint.pt")
```

**Predict first.** What is the goal of this example: The PyTorch training loop (not run here)? <details><summary>Check your prediction</summary>Written from the PyTorch tutorials. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import torch</code>
2. Read: <code>from torch import nn</code>
3. Read: <code>from torch.utils.data import DataLoader, TensorDataset</code>
4. Read: <code>device = &quot;cuda&quot; if torch.cuda.is_available() else &quot;cpu&quot;</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>torch</code></details>

### Transfer learning with a pretrained CNN, and the Keras equivalent (not run here)
Model names and weights change between releases; check the current torchvision and Keras documentation.
```python
import torch
from torch import nn
from torchvision import models

weights = models.ResNet18_Weights.DEFAULT                   # pretrained on ImageNet
net = models.resnet18(weights=weights)
for p in net.parameters():
    p.requires_grad = False                                 # freeze the pretrained features
net.fc = nn.Linear(net.fc.in_features, 5)                   # new head for 5 classes
trainable = [p for p in net.parameters() if p.requires_grad]
opt = torch.optim.AdamW(trainable, lr=1e-3)
preprocess = weights.transforms()                           # use the matching resize and normalisation
print(sum(p.numel() for p in trainable), "trainable parameters")

# Keras 3 equivalent of a small classifier:
# import keras
# model = keras.Sequential([keras.layers.Input((20,)), keras.layers.Dense(64, activation="relu"), keras.layers.Dense(2)])
# model.compile(optimizer="adamw", loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
# model.fit(X_train, y_train, validation_split=0.2, epochs=5)
```

**Predict first.** What is the goal of this example: Transfer learning with a pretrained CNN, and the Keras equivalent (not run here)? <details><summary>Check your prediction</summary>Model names and weights change between releases; check the current torchvision and Keras documentation. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import torch</code>
2. Read: <code>from torch import nn</code>
3. Read: <code>from torchvision import models</code>
4. Read: <code>weights = models.ResNet18_Weights.DEFAULT                   # pretr...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>torch</code></details>

### GPU checks and a safe memory habit
Standard NVIDIA commands; the Python lines need PyTorch with CUDA.
```bash
nvidia-smi                                   # memory, utilisation and processes
watch -n 1 nvidia-smi                        # live view while training
python - <<'PY'
import torch
print(torch.cuda.is_available(), torch.cuda.device_count())
if torch.cuda.is_available():
    print(torch.cuda.get_device_name(0), round(torch.cuda.memory_allocated() / 1e6), "MB allocated")
PY
```

**Predict first.** What is the goal of this example: GPU checks and a safe memory habit? <details><summary>Check your prediction</summary>Standard NVIDIA commands; the Python lines need PyTorch with CUDA. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>nvidia-smi                                   # memory, utilisation ...</code>
2. Read: <code>watch -n 1 nvidia-smi                        # live view while trai...</code>
3. Read: <code>python - &lt;&lt;&#x27;PY&#x27;</code>
4. Read: <code>import torch</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
nvidia-smi                                   # memory, ___ and processes
```
<details><summary>Check the blanks</summary><code>utilisation</code></details>

### A linear autoencoder, denoising and anomaly flags in NumPy
```python
import numpy as np
rng = np.random.default_rng(0)

# 200 points near a 2-D plane inside 6-D space, plus a few off-plane outliers.
basis = rng.normal(size=(2, 6))
Z = rng.normal(size=(200, 2))
X = Z @ basis + 0.05 * rng.normal(size=(200, 6))
outliers = rng.normal(size=(5, 6)) * 2.0
X_all = np.vstack([X, outliers])
mu = X.mean(0); Xc = X - mu

# A linear autoencoder 6 -> 2 -> 6 trained by gradient descent.
W1 = rng.normal(scale=0.1, size=(6, 2)); W2 = rng.normal(scale=0.1, size=(2, 6))
lr = 0.02
for step in range(3000):
    H = Xc @ W1; R = H @ W2; err = R - Xc
    gW2 = H.T @ err / len(Xc); gW1 = Xc.T @ (err @ W2.T) / len(Xc)
    W1 -= lr * gW1; W2 -= lr * gW2
recon = lambda A: (((A - mu) @ W1) @ W2)
mse = lambda A: ((recon(A) - (A - mu)) ** 2).mean(1)
print("training reconstruction error: %.4f" % mse(X).mean())
print("outlier reconstruction error:  %.4f" % mse(outliers).mean())
thr = np.percentile(mse(X), 99)
print("flagged as anomalies: %d of %d outliers, %d of %d normal rows" %
      ((mse(outliers) > thr).sum(), len(outliers), (mse(X) > thr).sum(), len(X)))

# A denoising autoencoder trains on corrupted inputs and targets the clean ones.
noisy = Xc + 0.3 * rng.normal(size=Xc.shape)
W1d = rng.normal(scale=0.1, size=(6, 2)); W2d = rng.normal(scale=0.1, size=(2, 6))
for step in range(3000):
    n = Xc + 0.3 * rng.normal(size=Xc.shape)
    H = n @ W1d; err = H @ W2d - Xc
    gW2 = H.T @ err / len(Xc); gW1 = n.T @ (err @ W2d.T) / len(Xc)
    W1d -= lr * gW1; W2d -= lr * gW2
print("noisy input error: %.4f -> after denoising: %.4f" %
      (((noisy - Xc) ** 2).mean(), (((noisy @ W1d) @ W2d - Xc) ** 2).mean()))
```

**Predict first.** What is the goal of this example: A linear autoencoder, denoising and anomaly flags in NumPy? <details><summary>Check your prediction</summary>A linear autoencoder, denoising and anomaly flags in NumPy Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(0)</code>
3. Read: <code>basis = rng.normal(size=(2, 6))</code>
4. Read: <code>Z = rng.normal(size=(200, 2))</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

## Try it
### Lab 1: Overfit one batch
Goal: use the most useful debugging trick.
1. Take 16 examples from any dataset and train a small network on only those.
2. Check the loss falls to near zero.
3. If not, find the bug before touching hyperparameters.

**Verify:** the loss reaches near zero within a few hundred steps, and the initial loss is close to `ln(classes)`.

### Lab 2: Learning rate sweep
Goal: find a good learning rate by experiment.
1. Run the NumPy network with learning rates 0.001, 0.01, 0.1, 0.5 and 3.0.
2. Plot or print the loss at fixed steps.

**Verify:** you can name the rate that is too slow and the one that diverges.

### Lab 3: Build a conv layer by hand
Goal: understand convolution and sizes.
1. Run the NumPy convolution on an image with vertical and horizontal edge kernels.
2. Predict the output size for different kernel, stride and padding values before running.

**Verify:** your formula matches the output shapes every time.

### Lab 4: See attention
Goal: read an attention matrix.
1. Run the attention example with the mask on and off.
2. Print the weights and explain why the upper triangle is zero with the mask.

**Verify:** you can say what each row of the matrix means.

### Lab 5: Fine-tune a pretrained model
Goal: use transfer learning.
1. On a machine with PyTorch, follow the transfer learning example with a small image dataset of your own (two or three classes, 50 images each).
2. Add augmentation and a validation split.
3. Report training and validation accuracy.

**Verify:** validation accuracy beats a model trained from scratch, and you can say why.

### Lab 6: Checkpoint and resume
Goal: survive a crash.
1. Save a checkpoint each epoch.
2. Stop the run midway, reload and continue.

**Verify:** the resumed run continues from the saved epoch with the same loss trend.

## Common mistakes
- **Forgetting `optimizer.zero_grad()`** — gradients accumulate and the loss behaves strangely → clear them each step.
- **Applying softmax before `CrossEntropyLoss`** — the loss already does it → feed raw logits.
- **Evaluating in train mode** — dropout and batch norm distort results → use `model.eval()` and `no_grad`.
- **Learning rate too high or too low** — divergence or no progress → sweep it first, then add warm-up and decay.
- **Skipping the overfit-one-batch test** — silent bugs survive for days → do it before any long run.
- **Training from scratch on tiny data** — overfits → use pretrained models and augmentation.
- **Leaking validation data into training or augmentation** — fake scores → split first, augment training only.
- **Saving the whole model object** — it breaks when code changes → save the `state_dict` and the config.

## Security notes
- **Untrusted model files can run code** — `torch.load` and pickle-based checkpoints can execute code when loaded; load only from sources you trust, prefer `safetensors`, and use `weights_only=True` where available.
- **Adversarial examples** — tiny, deliberate input changes can flip an image classifier; test robustness and avoid relying on one model for safety decisions.
- **Backdoors and poisoned data** — a model trained on tampered data or weights can contain a trigger; check provenance and hashes of datasets and pretrained weights.
- **Privacy** — networks can memorise training examples; do not train on personal data without a legal basis and consider limits on what the model can reveal.
- **Licences** — pretrained weights and datasets carry licences; check them before commercial use.
- **Supply chain** — pin and scan packages such as torch and torchvision ([Software Supply Chain Security](#supply-chain)).

## Interview questions
**Q:** What is backpropagation?
**A:** An efficient way to compute the gradient of the loss with respect to every weight by applying the chain rule from the output back through each layer, reusing values from the forward pass.

**Q:** Why do we need activation functions?
**A:** Without them, stacked linear layers collapse into one linear transformation. Non-linearities let the network represent curved, complex functions.

**Q:** What problem do residual connections solve?
**A:** They give gradients a short path around layers, which eases optimisation in very deep networks and prevents the degradation that appears when plain layers are simply stacked.

**Q:** Explain self-attention.
**A:** Each token forms a query, key and value. Its output is a weighted average of all values, with weights from a softmax over query-key similarity scaled by the square root of the dimension. Multiple heads let it capture different relations.

**Q:** Why did transformers replace RNNs for language?
**A:** They process all positions in parallel, which trains much faster on GPUs, and attention connects distant tokens directly instead of passing information through many recurrent steps.

**Q:** How do you debug a network that will not learn?
**A:** Overfit a single small batch, check the initial loss and shapes, verify the data and labels, lower the learning rate, check for `nan`, and compare gradients or a simpler model.

**Q:** What is the difference between `model.train()` and `model.eval()`?
**A:** Training mode enables dropout and batch-norm updates, evaluation mode disables them so predictions are deterministic. Evaluation should also use `torch.no_grad()`.

**Q:** When would you pick a CNN over a vision transformer?
**A:** With limited data or compute and for small images, where convolution's built-in assumptions help. With lots of data and compute, transformers often win, and pretrained versions of either are usually the better start.

**Q:** Why use activation functions?
**A:** Without a non-linear activation, stacked layers collapse into one linear transformation. Non-linearities such as ReLU let networks learn complex patterns.

**Q:** What does batch normalisation do?
**A:** It normalises layer inputs within a mini-batch, which stabilises and speeds training and lets higher learning rates work. It also has a mild regularising effect.

**Q:** How do you diagnose overfitting in a neural network?
**A:** Compare training and validation loss over epochs. If training keeps improving while validation worsens, I add regularisation, data augmentation or early stopping, or reduce model size.

**Q:** Why do transformers replace RNNs for most language tasks?
**A:** Self-attention processes all tokens in parallel and links distant tokens directly, so training is faster and long-range dependencies are easier to learn than with sequential recurrence.


**Q:** How can an autoencoder find anomalies?
**A:** Train it only on normal data so it learns to rebuild that pattern. Rows it rebuilds badly, with a reconstruction error above a threshold chosen on held-out normal data, are anomaly candidates. A bottleneck that is too wide would let it rebuild anything, so I check the threshold against known bad cases.

## Quiz
### What does the backward pass compute?
- [ ] The next input batch
- [x] The gradient of the loss with respect to each parameter
- [ ] The validation score
- [ ] The learning rate
> It applies the chain rule from the loss back to every weight.

### Why does a network need non-linear activation functions?
- [ ] To use less memory
- [x] Otherwise stacked linear layers behave like a single linear layer
- [ ] To speed up the GPU
- [ ] To normalise labels
> Non-linearity gives the network its expressive power.

### What is the quickest test that a training loop is correct?
- [ ] Train for a week
- [x] Overfit a very small batch to near-zero loss
- [ ] Compare with a bigger model
- [ ] Remove validation data
> If it cannot memorise 16 examples, something is broken.

### What does `optimizer.zero_grad()` prevent?
- [ ] Overfitting
- [x] Gradients from earlier batches accumulating into the current step
- [ ] The GPU running out of memory
- [ ] Data leakage
> PyTorch adds new gradients to existing ones by default.

### Which pairing is correct in PyTorch classification?
- [ ] Softmax output then `CrossEntropyLoss`
- [x] Raw logits into `CrossEntropyLoss`
- [ ] Sigmoid then `CrossEntropyLoss`
- [ ] ReLU output then `CrossEntropyLoss`
> The loss applies log-softmax internally.

### What does weight sharing in a CNN give you?
- [ ] More parameters
- [x] The same pattern detector applied everywhere with few parameters
- [ ] Faster labels
- [ ] Exact rotation invariance
> A filter finds its pattern wherever it appears.

### Why do plain RNNs struggle with long sequences?
- [ ] They cannot read text
- [x] Gradients vanish or explode across many time steps
- [ ] They have no weights
- [ ] They need images
> Gates in LSTM and GRU cells, and attention, address this.

### What does a causal mask do in a decoder transformer?
- [ ] Hides the first token
- [x] Stops each position from attending to future positions
- [ ] Removes padding
- [ ] Speeds up the optimiser
> This lets the model be trained to predict the next token without seeing it.

### What is the best default when you have a small image dataset?
- [ ] Train a huge network from scratch
- [x] Fine-tune a pretrained network with augmentation
- [ ] Skip validation
- [ ] Use only the test set
> Transfer learning reuses features learned from large data.

### What is a safer way to share model weights than pickle-based checkpoints?
- [ ] A screenshot
- [x] A format such as safetensors
- [ ] A zip file with a password in the name
- [ ] A text file of print outputs
> Loading pickle can execute code; safetensors stores only tensors.

### Recall (Machine Learning): what is overfitting?
- [ ] Training too little
- [ ] A hardware fault
- [ ] A bad label
- [x] Memorising training data
> Overfit models fail on new data.

### Recall (AI Math): what does the chain rule help with?
- [ ] Sorting
- [ ] File naming
- [x] Derivatives of composed functions
- [ ] Networking
> Backprop uses it.

### Recall (Python for AI): what is a tensor?
- [ ] A single string
- [ ] A server
- [ ] A password
- [x] A multi-dimensional array
> Tensors are arrays.

## Cheat sheet
| Topic | Remember |
|---|---|
| Loop | zero_grad, forward, loss, backward, step |
| Loss | MSE for numbers, cross-entropy on logits for classes |
| Optimiser | AdamW, warm-up then decay |
| Stability | Good init, normalisation, residual connections, clipping |
| Overfitting | Data, augmentation, dropout, weight decay, early stopping |
| CNN output size | `(W − K + 2P) / S + 1` |
| Attention | `softmax(QKᵀ / √d) V` with a causal mask for decoders |
| Debug | Overfit one batch, check initial loss is ln(classes) |
| Eval | `model.eval()` and `torch.no_grad()` |
| Save | `state_dict`, plus optimiser and epoch for resuming |
| GPU | Watch VRAM, use mixed precision, keep the data loader fast |
| Safety | Load only trusted weights, prefer safetensors |

## Go deeper
- [Machine Learning](#machine-learning) before this one and [NLP Essentials](#nlp-essentials) after.
- PyTorch tutorials, Learn the Basics: https://pytorch.org/tutorials/beginner/basics/intro.html
- Andrej Karpathy, Neural Networks: Zero to Hero (backpropagation to GPT): https://karpathy.ai/zero-to-hero.html
- Dive into Deep Learning (free, interactive): https://d2l.ai
- Vaswani et al., Attention Is All You Need (2017), the transformer paper on arXiv.
- Stanford CS231n, Convolutional Neural Networks for Visual Recognition.
- Google Research, Deep Learning Tuning Playbook: https://github.com/google-research/tuning_playbook
