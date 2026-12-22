---
module: deep-learning
title: Nobody told it what a cat is
length: 87
hook_style: wonder
character: Halima
---

| # | VO line | Pill label | Visual | Screen asset | Sec |
|---|---|---|---|---|---|
| 1 | Nobody ever told this program what a cat looks like. It knows anyway. | NOBODY TOLD IT | A cat photo; the word CAT appears | world scene | 6 |
| 2 | There is no line of code that says ears, or whiskers. | NO SUCH LINE | Halima scrolls through code and finds nothing | terminal: empty search for "whiskers" | 5 |
| 3 | So where does the knowledge live? | WHERE? | An X-ray of the program glows | world scene | 3 |
| 4 | It starts as random numbers. Show it a cat, and it says: seven percent cat, sixty percent toaster. | 60% TOASTER | A cat with a toaster label | big number: 60% toaster | 8 |
| 5 | Wrong. Now comes the clever part. | THE CLEVER PART | The scene freezes | world scene | 3 |
| 6 | It measures how wrong it was. One number. That is the loss. | HOW WRONG? | A thermometer rises | diagram: loss | 5 |
| 7 | Then it walks backwards, and asks each number: how much of this was your fault? | YOUR FAULT? | A light moves back through the layers | diagram: backpropagation | 7 |
| 8 | Each one shifts a tiny bit. Then the next picture. And again, a million times. | A TINY BIT | Thousands of small dials turn | diagram: dials | 7 |
| 9 | Slowly, the first layer notices edges. The next one, shapes. The last one, a face. | EDGES, SHAPES, FACE | Three layers light up in turn | diagram: three layers | 7 |
| 10 | Nobody planned that. It is simply what made the error smaller. | NOBODY PLANNED | The thermometer falls | diagram: loss falls | 5 |
| 11 | Text works the same way. But one word can depend on another, far away. | FAR AWAY | A line jumps across a sentence | world scene | 6 |
| 12 | So each word looks at all the others, and decides which matter. That is attention. | ATTENTION | "it" shines a torch on "the cat" | diagram: attention | 7 |
| 13 | One danger. It can learn the photos by heart, and fail on a new cat. | BY HEART | It names every old photo, then calls a new cat a toaster | world scene | 7 |
| 14 | So we always test it with cats it has never met. | NEW CATS | A stranger cat walks in | diagram: validation curve | 5 |
| 15 | The knowledge is not in the code. It is in the numbers that survived. | IN THE NUMBERS | The X-ray glows softly; the cat sits down | world scene | 6 |

**Held question:** So how does it know?
**What the viewer keeps:**
1. The loop: guess, measure the error, share the blame, adjust, repeat.
2. Early layers find edges, later layers find whole things.
3. Always test on examples it has never seen.

**Who shares it:** Send this to someone who thinks a person typed in the rules.
**Comment question:** What would you teach it to recognise?

**Payoff line:** IT LEARNS FROM ITS MISTAKES / Guess, measure, blame, adjust, repeat.
**CTA card:** Learn it free: Digital Study Hub (github.com/thesavvybyjude/devops-study-hub)
**Caption:** It called a cat a toaster. A million small corrections later it is right. This is all of deep learning in one minute.
**Lessons that teach the rest:** Neurons, layers and backpropagation, Training craft: initialisation, normalisation, regularisation and optimisers, Convolutional neural networks (CNNs) for images, Recurrent networks, LSTM and GRU, Attention and the transformer, PyTorch: tensors, autograd and the training loop, TensorFlow, Keras, JAX and choosing a framework, GPUs, memory and good practice, Autoencoders: compress, denoise and spot anomalies
**Motion notes:**
- First three seconds: show beat 1 as a picture, with no logo and no greeting.
- The question from beat 3 stays small in a corner until the last beats answer it.
- Change the picture on every beat. Hold still only on a big number.
- End on the payoff line in silence for one second, then the CTA card.
