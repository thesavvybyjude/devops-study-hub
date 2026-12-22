---
id: generative-ai
title: "Generative AI: Diffusion, Multimodal, Speech, Evaluation and Provenance"
group: AI Engineering
order: 58
level: intermediate → advanced
time: 20h
summary: How generative models make images, audio and video and how to build with them. Generative model families, diffusion and the noise schedule, latent diffusion and classifier-free guidance, controlling image generation, vision-language models, speech recognition and synthesis, evaluation with FID and CLIP score, and safety, watermarking, provenance and licensing.
clear: true
---
## Overview
Large Language Models covered language models that generate text. **Generative AI** is the wider family: models that generate **images, audio, video, code and structured data**, and models that **read several kinds of input** (a photo plus a question, a voice note). This module explains how the main model families work, which settings you control, how to evaluate output that has no single right answer and how to ship generated content responsibly.

You will learn the families (autoregressive models, diffusion models, GANs, VAEs), then diffusion in depth, because it powers most image, video and audio generation: the forward noising process, the noise schedule, the learned denoiser, sampling steps, **latent diffusion** (working in a compressed space) and **classifier-free guidance** (steering toward the prompt). Then control (image-to-image, inpainting, LoRA, ControlNet-style conditioning), **vision-language models** that answer questions about images, **speech** (automatic speech recognition and text-to-speech), **evaluation** (FID, CLIP score, human review) and the responsibilities that come with synthetic media (provenance, watermarking, copyright, consent).

Sources behind this module: the original diffusion papers (Ho et al., DDPM; Rombach et al., latent diffusion; Ho and Salimans, classifier-free guidance), Hugging Face Diffusers documentation, survey material on multimodal LLMs, the CLIP and Whisper papers, and papers on FID, CLIPScore and image watermarking including SynthID. All text, code and exercises are written for this course. Runnable examples use NumPy and SciPy on small toy problems that show the mathematics exactly; the Diffusers, Whisper and VLM API snippets were written from documentation and not run here because no GPU or model download is available. Model names and limits change quickly, so verify them in the current documentation.

**You will be able to:**
- Name the families of generative models.
- Explain diffusion and latent diffusion with guidance.
- Describe control, vision-language models and speech.
- Evaluate output and handle safety, provenance and licensing.

**Before you start:** You know deep learning ([Deep Learning](#deep-learning)) and LLMs ([Large Language Models](#large-language-models)).

## Why it matters
**Before:** a team generates product images with a hosted tool, cannot reproduce results, discovers one image resembles a real person, and has no way to prove which pictures are synthetic.

**After:** the team pins model version and seed, writes prompts and negative prompts as configuration, uses image-to-image on real product photos for consistency, checks results against a CLIP-based score and a human review, attaches provenance metadata and keeps a record of licences and consent.

**Real-world example:** a church media team (like the Family Worship Center work in Jos) transcribes sermons with a speech model, generates a subtitled clip, produces a thumbnail with a diffusion model and labels the thumbnail as AI-generated. The workflow saves hours, while a human checks names, scripture references and any face in the generated image.

## Diagram
```mermaid
flowchart LR
    A[Prompt and inputs<br/>text, image, audio] --> B[Encoders<br/>text, image, audio]
    B --> C{Generator}
    C -->|noise to image| D[Diffusion<br/>iterative denoising]
    C -->|token by token| E[Autoregressive<br/>transformer]
    D --> F[Decode<br/>VAE or vocoder]
    E --> F
    F --> G[Output<br/>image, audio, video, text]
    G --> H[Checks<br/>quality, safety, provenance]
```
Different generators share one pattern: encode the request, generate step by step, decode to pixels or sound, then check the result.

## Core concepts
### The families of generative models
A generative model learns the **distribution** of its training data so it can sample new examples. **Autoregressive models** generate one token at a time conditioned on everything before; language models ([Large Language Models](#large-language-models)) are the main example, and the same idea works for image tokens and audio codec tokens. **Diffusion models** start from random noise and remove it in many small steps, guided by a learned denoiser; they dominate image, video and audio generation because they are stable to train and produce high quality. **Variational autoencoders (VAEs)** learn to compress data into a small latent code and decode it back; they are the compressors inside latent diffusion. **Generative adversarial networks (GANs)** train a generator against a discriminator and produce sharp images in one pass, but are harder to train and can miss parts of the data (mode collapse). **Flow-matching and rectified-flow models** are close relatives of diffusion that learn a direct path from noise to data and often need fewer steps.

Choose by the job. Text and code: autoregressive transformers. Photos, art, video and music: diffusion or flow models, usually in a latent space. Fast single-pass tasks (super-resolution, some filters): GAN-style or distilled models. Compression and editing: VAEs and their codes. A product often chains several: a language model writes a prompt, a diffusion model draws the image, an upscaler sharpens it, a captioning model describes it for accessibility and a classifier screens it. Each link adds cost, latency and failure modes, so evaluate the chain, not only the parts.

- **Distribution:** the pattern of possible outputs the model learned.
- **Autoregressive versus diffusion:** one token at a time versus whole-sample refinement.
- **VAE and latent space:** compress to a code and decode back.
- **GAN:** generator against discriminator.
- **Flow matching:** a straight path from noise to data.

<!-- flow: Learn the distribution:chart|Sample from it:gear|Decode:box|Check output:check -->
<!-- say: A generative model learns what data looks like. | It samples something new from that learned pattern. | Then you decode and check the result. -->
<!-- ex: 0 -->
<!-- q: Which family removes noise from a random start in many small steps? | model = ___Model()  # many small denoising steps | Diffusion | Start from noise and refine. -->

<!-- simple: A generative model learns what data looks like so it can make more. -->
<!-- deep: GANs, VAEs, autoregressive models and diffusion. -->

### Diffusion: the forward and reverse process
Diffusion has two halves. The **forward process** gradually adds Gaussian noise to a clean sample `x0` over `T` steps according to a **noise schedule** `beta_t`. A useful property lets you jump to any step directly: `x_t = sqrt(abar_t) * x0 + sqrt(1 - abar_t) * eps`, where `eps` is standard normal noise and `abar_t` is the running product of `(1 - beta_s)`. Early steps keep most of the signal, late steps leave almost pure noise. The **signal-to-noise ratio** `abar_t / (1 - abar_t)` falls as `t` grows, and the schedule (linear, cosine, and others) decides how quickly.

The **reverse process** is learned. A neural network (a U-Net or a transformer) takes the noisy sample `x_t` and the step `t` (plus any condition such as text) and **predicts the noise** `eps` (or equivalently the clean sample or a "velocity"). The training loss is simply the mean squared error between the predicted and the true noise on randomly noised training samples. To generate, start from pure noise `x_T` and repeat for `t = T` down to 1: predict the noise, compute the slightly cleaner `x_{t-1}` with the DDPM update (which also adds a little fresh noise), and continue. Faster **samplers** (DDIM, DPM-Solver and others) follow the same learned model with fewer steps, trading a little quality for speed. More steps usually improve fidelity up to a point; the number is a cost-quality dial. The seed fixes the starting noise, which is why the same prompt, model, settings and seed reproduce an image.

- **Forward process:** add noise on a schedule.
- **Noise prediction:** the network learns to estimate `eps` from `x_t` and `t`.
- **Reverse sampling:** start from noise and denoise step by step.
- **Sampler and steps:** how many denoising steps and which solver.
- **Seed:** determines the initial noise and so the repeatability.

<!-- flow: Clean image:img|Add noise stepwise:fire|Network predicts noise:robot|Remove noise stepwise:check -->
<!-- say: Training adds noise to clean data at random steps. | The network learns to predict that noise. | Generation runs the process backwards from pure noise. -->
<!-- ex: 0,1 -->
<!-- q: What does the denoising network usually predict? | loss = mse(model(x_t, t), ___) | noise | The loss compares predicted and true noise. -->

<!-- simple: Diffusion adds noise, then learns to remove it. -->
<!-- deep: Forward noising and reverse denoising steps. -->

### Latent diffusion and classifier-free guidance
Working on full-resolution pixels is expensive. **Latent diffusion** (the idea behind Stable Diffusion) first trains a VAE to compress images into a much smaller **latent** tensor, runs diffusion in that latent space, and uses the VAE decoder to turn the final latent back into pixels. The reported gain is a large cut in compute for training and generation with little quality loss. A typical pipeline has a **text encoder** (such as a CLIP or T5 model) that turns the prompt into embeddings, a **denoiser** that attends to those embeddings through cross-attention, a **scheduler** that implements the sampler, and the **VAE decoder**.

**Classifier-free guidance (CFG)** makes the image follow the prompt more closely. During training the condition (the prompt) is randomly dropped, so one network learns both conditional and unconditional noise prediction. At sampling time you run both and extrapolate: `eps = eps_uncond + w * (eps_cond - eps_uncond)`, where `w` is the **guidance scale**. At `w = 1` you get the plain conditional model; higher values follow the prompt more strongly, but too high produces oversaturated, less diverse or distorted images, so typical values sit in a middle range that depends on the model. Guidance doubles the network evaluations per step. A **negative prompt** replaces the unconditional branch with a description of what to avoid, pushing the image away from it. Some newer distilled models are trained to need little or no guidance, so check the model's documentation rather than copying settings between models.

- **Latent space:** a compressed representation where diffusion runs.
- **Text encoder and cross-attention:** how the prompt conditions the denoiser.
- **Guidance scale `w`:** strength of prompt-following.
- **Negative prompt:** what to steer away from.
- **Scheduler:** the solver and its step count.

<!-- flow: Prompt embedding:doc|Denoise in latent space:gear|Guide with CFG:chart|VAE decode:img -->
<!-- say: The prompt becomes embeddings. | The denoiser works on a small latent and is steered by guidance. | The VAE decoder turns the final latent into pixels. -->
<!-- ex: 2 -->
<!-- q: What does a higher classifier-free guidance scale do? | image = pipe(prompt, guidance_scale=___)  # follows the prompt more | 7.5 | Moderate values are typical. -->

<!-- simple: Latent diffusion works in a small space, and guidance steers it toward the prompt. -->
<!-- deep: Autoencoder latent space and classifier-free guidance. -->

### Controlling image generation
Plain text prompts give limited control, so practical systems add more. **Prompt craft**: describe subject, style, composition, lighting and medium in plain words, put the most important items first, use a **negative prompt** for unwanted features and test one change at a time with a fixed seed. **Image-to-image** starts denoising from a noised version of an existing image; a **strength** setting decides how far the result may drift from the original (low keeps the layout, high changes more). **Inpainting** regenerates only a masked region, for removing objects or fixing parts. **Outpainting** extends an image. **Upscaling** models add detail at higher resolution.

For precise structure use **conditioning adapters** in the **ControlNet** family, which take an edge map, depth map or pose skeleton and force the layout to match it. For a consistent character, product or style, train a **LoRA** ([Large Language Models](#large-language-models)'s technique applied to the denoiser) on a few dozen images, or use image-prompt adapters; full fine-tuning methods such as DreamBooth exist but need more care. For video, models add a time dimension and temporal attention, and are far more expensive; the practical pipelines are text-to-video, image-to-video and video-to-video, with short clips and visible artefacts to check (flicker, warped hands, inconsistent objects). Always version the pipeline: model, adapters, scheduler, steps, guidance, seed and resolution, so a result can be reproduced and improved.

- **Image-to-image strength:** how much noise is added to the input.
- **Inpainting mask:** the region to regenerate.
- **ControlNet-style conditioning:** edges, depth or pose guide the layout.
- **LoRA for style or subject:** a small adapter trained on a few images.
- **Reproducibility record:** model, adapters, settings and seed.

<!-- flow: Choose control:gear|Set strength and seed:chart|Generate:robot|Review and version:check -->
<!-- say: Pick the control that fits: prompt, image, mask or structure. | Set strength, steps and a fixed seed. | Review the result and record every setting. -->
<!-- ex: 6 -->
<!-- q: Which technique regenerates only a masked region of an image? | pipe = ___Pipeline(...)  # fill the masked area | Inpaint | Inpainting. -->

<!-- simple: Plain prompts give limited control. -->
<!-- deep: Image-to-image, inpainting, ControlNet and LoRA styles. -->

### Vision-language models: reading images
A **vision-language model (VLM)**, also called a multimodal LLM, accepts images (and sometimes video or documents) with text and replies in text. A common design has a **vision encoder** (a vision transformer, often trained with CLIP-style contrastive learning on image-text pairs) that turns the image into patch features, a **projector** that maps them into the language model's embedding space, and the **language model** that treats the projected patches like extra tokens. Training uses large image-caption sets, then instruction data with questions and answers about images.

Uses: describing images for accessibility, reading charts and screenshots, extracting fields from invoices and forms, answering questions about documents, inspecting product photos and, with care, helping to read handwriting. Limits: the model can **miss small text or fine detail**, miscount objects, misread charts and **hallucinate** content that is not there; it may also reveal or infer sensitive information about people in images. An image costs tokens: larger or higher-detail images are split into more patches, so cost and latency grow with resolution and with the number of images, and context limits apply. Practical rules: send the smallest image that still shows the needed detail, crop to the region of interest, ask specific questions, request structured output and validate it ([Large Language Models](#large-language-models)), keep a human check for anything that matters, and do not use a VLM to identify private individuals from their faces. OCR engines remain more reliable and cheaper for clean printed text, and the best pipelines often combine OCR with a language model.

- **Vision encoder and projector:** turn pixels into tokens the LLM understands.
- **CLIP:** contrastive image-text training that aligns pictures and captions.
- **Patch tokens:** an image becomes many tokens; cost scales with them.
- **Hallucination and small text:** common failure modes.
- **OCR plus LLM:** a robust hybrid for documents.

<!-- flow: Image:img|Vision encoder:eye|Projector to LLM space:gear|Text answer:doc -->
<!-- say: The vision encoder turns an image into patch features. | A projector maps them into the language model's space. | The language model answers using text and those patches. -->
<!-- ex: 3 -->
<!-- q: An image sent to a vision-language model is split into many what? | tokens = model.encode_image(img)  # many ___ | patches | Cost grows with how many. -->

<!-- simple: A vision-language model reads images and answers in text. -->
<!-- deep: Image encoder, projector and language model. -->

### Speech and audio: recognition and synthesis
**Automatic speech recognition (ASR)** turns audio into text. Whisper-style models are encoder-decoder transformers trained on a very large, varied, multilingual set of labelled audio; they work from a log-Mel spectrogram of 30-second windows, handle accents and background noise reasonably well, can translate to English and can output timestamps, but can still **hallucinate text during silence**, mis-transcribe names, drop low-resource languages or dialects and mix languages. Check accuracy on your own audio and measure **word error rate (WER)**: substitutions plus deletions plus insertions, divided by the number of reference words. Improvements: clean audio (good microphone, noise reduction), voice-activity detection to cut silence, a **glossary** of names and terms for post-correction, domain fine-tuning and human review for anything published.

**Text-to-speech (TTS)** turns text into audio, usually in two stages: a model predicts an acoustic representation (a spectrogram or codec tokens) and a **vocoder** or codec decoder produces the waveform. Quality depends on the voice, language and text normalisation (numbers, abbreviations, names). Voice cloning raises serious consent and fraud questions: only clone a voice with the speaker's explicit permission, disclose synthetic voices and never use them to impersonate. Music and sound generation use similar diffusion or token-based methods. A voice assistant chains speech recognition, a language model and speech synthesis; **latency** is the main design problem, so stream every stage, use short responses and handle interruptions. Store audio carefully because it is biometric and personal data.

- **ASR and WER:** transcription and the standard error measure.
- **Spectrogram and vocoder:** the audio representations used by models.
- **Silence hallucination:** invented text where there is no speech.
- **Voice consent:** permission before cloning.
- **Streaming pipeline:** overlap recognition, thinking and speaking.

<!-- flow: Audio:disk|Speech recognition:eye|Language model:robot|Speech synthesis:users -->
<!-- say: Audio is converted to text by a speech model. | A language model decides what to say. | A speech model turns the answer back into audio. -->
<!-- ex: 5 -->
<!-- q: Which metric measures transcription errors per reference word? | score = ___(reference, hypothesis) | wer | Word error rate. -->

<!-- simple: Speech recognition turns audio into text, synthesis does the reverse. -->
<!-- deep: ASR, TTS and common pipelines. -->

### Evaluating generative output
There is no single correct image or paragraph, so you combine several signals. **Distribution metrics** compare many generated samples with real ones. **Fréchet Inception Distance (FID)** fits a Gaussian to feature vectors of real images and another to generated images and measures the distance between them: `||mu1 - mu2||^2 + Tr(S1 + S2 - 2 (S1 S2)^(1/2))`. Lower is better. It needs thousands of samples, depends on the feature extractor and image preprocessing, and can miss problems such as prompt mismatch; **KID** is an unbiased variant that works better with few samples. **CLIP score** measures how well an image matches its prompt by the cosine similarity of CLIP embeddings; it is useful for prompt alignment but is blind to many errors such as extra fingers or wrong counts and can be gamed.

Add **task checks** (does the image contain the logo, is the text legible, is the aspect ratio right), **VQA-based or VLM-based judges** for counting and attributes (with the judge model's own errors in mind), **diversity** measures, **safety classifiers** and, above all, **human evaluation**: side-by-side preference tests with clear instructions and enough raters. Published research on watermarking and generation notes that none of the automatic metrics fully replaces human judgement, especially on real generated content. Keep a fixed **prompt set** for regression testing, vary seeds, track cost and latency per asset and review failures by category (anatomy, text rendering, brand safety, bias). For audio use WER, speaker similarity and listening tests; for video add temporal consistency checks.

- **FID and KID:** distance between real and generated feature distributions.
- **CLIP score:** prompt-image similarity.
- **Human preference tests:** the final judge.
- **Fixed prompt set:** repeatable regression testing.
- **Failure taxonomy:** categories of mistakes to track.

<!-- flow: Fixed prompt set:doc|Generate with seeds:gear|Score FID and CLIP:chart|Human review:users -->
<!-- say: Keep a fixed set of prompts. | Generate several seeds per prompt and compute metrics. | Always confirm with human review. -->
<!-- ex: 4 -->
<!-- q: Which metric compares Gaussian statistics of real and generated image features? | fid = ___(real_feats, fake_feats) | FID | Lower is better. -->

<!-- simple: There is no single right image, so use several measures and humans. -->
<!-- deep: FID, CLIP score and human review. -->

### Safety, provenance, watermarking and licensing
Generated media can mislead, harass or infringe. Build controls in layers. **Input controls**: block prompts that ask for sexual content involving minors, non-consensual or sexual images of real people, targeted harassment, instructions for violence or impersonation of real individuals for deception. **Output controls**: safety classifiers on images and audio, face and brand checks and human review for sensitive uses. **Provenance**: record how content was made. **C2PA content credentials** attach signed metadata about origin and edits to a file, but metadata can be stripped when a file is re-saved or screenshotted. **Invisible watermarks** (such as Google's SynthID or research schemes) embed a signal in the pixels or audio themselves, designed to survive common edits; research papers report that quality impact can be negligible, while robustness against determined attacks and the risk of forgery remain open problems, so treat watermarking as one layer, not proof. Also add a **visible label** such as "AI-generated" where people could be misled, and keep generation logs (prompt, model version, seed, user, time) so you can investigate misuse.

**Legal and ethical checks.** Read each model's **licence** (commercial use, output ownership, attribution, restrictions) and the terms of any dataset used for fine-tuning. Copyright law on training data and on generated outputs differs by country and is still changing, so ask a qualified lawyer for commercial decisions. Do not fine-tune on people's images, voices or artwork without permission; obtain **consent** and respect **personality and privacy rights** (in Nigeria, the Nigeria Data Protection Act applies to personal data such as faces and voices). Test for **bias**: image models can reflect stereotypes in professions, skin tones and cultures, so review outputs for the audiences you serve and write prompts and filters that avoid harm. Disclose synthetic media honestly, never present a generated image as a real photograph in news, evidence or testimonials.

- **C2PA credentials:** signed provenance metadata.
- **Invisible watermarking:** a hidden signal in the content.
- **Visible labels and logs:** disclosure and accountability.
- **Licences and consent:** legal basis for models, data, faces and voices.
- **Bias review:** check outputs across the audiences you serve.

<!-- flow: Screen the prompt:shield|Generate:robot|Classify output:eye|Label and log:doc -->
<!-- say: Screen the request before generating. | Check the output with classifiers and review. | Label it as AI-generated and keep a record. -->
<!-- ex: 6 -->
<!-- q: Signed metadata that records how a file was made is called content ___ | add_c2pa(file, ___='ai-generated') | credentials | Provenance metadata can be stripped, so it is one layer. -->

<!-- simple: Generated media can mislead, so add safeguards. -->
<!-- deep: Watermarks, provenance, licences and abuse prevention. -->

## Commands and examples
### Forward diffusion: noise a signal and watch the signal-to-noise ratio fall
```python
import numpy as np

T = 1000
betas = np.linspace(1e-4, 0.02, T)                  # a linear noise schedule
alphas = 1.0 - betas
abar = np.cumprod(alphas)                            # abar_t = product of (1 - beta_s)

rng = np.random.default_rng(0)
x0 = rng.normal(3.0, 0.5, size=100_000)              # "clean data": numbers around 3
eps = rng.standard_normal(x0.shape)

def noised(t):
    return np.sqrt(abar[t]) * x0 + np.sqrt(1 - abar[t]) * eps

for t in (0, 100, 300, 600, 999):
    xt = noised(t)
    snr = abar[t] / (1 - abar[t])
    print(f"t={t:3d}  mean={xt.mean():6.3f}  std={xt.std():5.3f}  signal weight={np.sqrt(abar[t]):.3f}  SNR={snr:10.4f}")
print("at the end the data is close to standard noise: mean about 0 and std about 1")
```

**Predict first.** What is the goal of this example: Forward diffusion: noise a signal and watch the signal-to-noise ratio fall? <details><summary>Check your prediction</summary>Forward diffusion: noise a signal and watch the signal-to-noise ratio fall Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>betas = np.linspace(1e-4, 0.02, T)                  # a linear nois...</code>
3. Read: <code>alphas = 1.0 - betas</code>
4. Read: <code>abar = np.cumprod(alphas)                            # abar_t = pro...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Reverse diffusion with an exact denoiser, on data we can solve
For Gaussian data the ideal noise predictor has a closed form, so we can run real DDPM sampling without training a network.
```python
import numpy as np

T = 1000
betas = np.linspace(1e-4, 0.02, T)
alphas = 1.0 - betas
abar = np.cumprod(alphas)
MU, SIGMA = 3.0, 0.5                                  # the data distribution we want to recover

def eps_hat(x, t):
    # the optimal noise prediction when x0 ~ N(MU, SIGMA^2)
    return np.sqrt(1 - abar[t]) * (x - np.sqrt(abar[t]) * MU) / (abar[t] * SIGMA**2 + 1 - abar[t])

rng = np.random.default_rng(1)
x = rng.standard_normal(50_000)                       # start from pure noise
for t in range(T - 1, -1, -1):
    mean = (x - betas[t] / np.sqrt(1 - abar[t]) * eps_hat(x, t)) / np.sqrt(alphas[t])
    noise = rng.standard_normal(x.shape) if t > 0 else 0.0
    x = mean + np.sqrt(betas[t]) * noise              # DDPM update, sigma_t^2 = beta_t
print(f"generated: mean={x.mean():.3f} std={x.std():.3f}   target: mean={MU} std={SIGMA}")
```

**Predict first.** What is the goal of this example: Reverse diffusion with an exact denoiser, on data we can solve? <details><summary>Check your prediction</summary>For Gaussian data the ideal noise predictor has a closed form, so we can run real DDPM sampling without training a network. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>betas = np.linspace(1e-4, 0.02, T)</code>
3. Read: <code>alphas = 1.0 - betas</code>
4. Read: <code>abar = np.cumprod(alphas)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Classifier-free guidance as a vector mix
```python
import numpy as np

rng = np.random.default_rng(2)
eps_uncond = rng.normal(0, 1, size=6)                 # noise prediction without the prompt
direction = np.array([1, 0, 0, 0, 0, 0.0])            # what the prompt adds
eps_cond = eps_uncond + 0.5 * direction

def guided(w):
    return eps_uncond + w * (eps_cond - eps_uncond)

for w in (0, 1, 3, 7.5, 15):
    step = guided(w) - eps_uncond
    print(f"w={w:>4}: push toward the prompt = {step[0]:6.2f}   length of change = {np.linalg.norm(step):6.2f}")
print("w=1 is the plain conditional model; large w pushes far past it, which can oversaturate images")
```

**Predict first.** What is the goal of this example: Classifier-free guidance as a vector mix? <details><summary>Check your prediction</summary>Classifier-free guidance as a vector mix Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>rng = np.random.default_rng(2)</code>
3. Read: <code>eps_uncond = rng.normal(0, 1, size=6)                 # noise predi...</code>
4. Read: <code>direction = np.array(&#91;1, 0, 0, 0, 0, 0.0&#93;)            # what the pr...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Image tokens and cost for a vision-language model
Every provider differs; this shows the shape of the calculation with an assumed 28-pixel patch and a placeholder price.
```python
import math

def image_tokens(width, height, patch=28, max_side=1568):
    scale = min(1.0, max_side / max(width, height))        # providers usually downscale large images
    w, h = int(width * scale), int(height * scale)
    return math.ceil(w / patch) * math.ceil(h / patch)

PRICE_PER_M_TOKENS = 3.0                                  # placeholder: read your provider's price page
for name, (w, h) in {"thumbnail": (320, 240), "phone photo": (4000, 3000), "scanned page": (2480, 3508)}.items():
    n = image_tokens(w, h)
    print(f"{name:13s} {w}x{h}  ->  about {n:5d} tokens  (~${n / 1e6 * PRICE_PER_M_TOKENS:.4f} per image)")
print("crop to the region you need and send a smaller image when detail allows")
```

**Predict first.** What is the goal of this example: Image tokens and cost for a vision-language model? <details><summary>Check your prediction</summary>Every provider differs; this shows the shape of the calculation with an assumed 28-pixel patch and a placeholder price. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import math</code>
2. Read: <code>scale = min(1.0, max_side / max(width, height))        # providers ...</code>
3. Read: <code>w, h = int(width * scale), int(height * scale)</code>
4. Read: <code>return math.ceil(w / patch) * math.ceil(h / patch)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___
```
<details><summary>Check the blanks</summary><code>math</code></details>

### Compute FID from feature vectors
FID is the Fréchet distance between two Gaussians fitted to feature vectors. Real FID uses Inception-network features; here we use toy features so the mathematics is visible.
```python
import numpy as np
from scipy import linalg

def fid(f1, f2):
    mu1, mu2 = f1.mean(0), f2.mean(0)
    s1, s2 = np.cov(f1, rowvar=False), np.cov(f2, rowvar=False)
    covmean = linalg.sqrtm(s1 @ s2)
    covmean = covmean.real if np.iscomplexobj(covmean) else covmean
    return float(((mu1 - mu2) ** 2).sum() + np.trace(s1 + s2 - 2 * covmean))

rng = np.random.default_rng(3)
d = 16
real = rng.normal(0, 1, size=(5000, d))
good = rng.normal(0.05, 1.0, size=(5000, d))             # close to the real distribution
blurry = rng.normal(0, 0.5, size=(5000, d))              # too little variety
shifted = rng.normal(1.0, 1.0, size=(5000, d))           # wrong content
print("real vs good   :", round(fid(real, good), 3))
print("real vs blurry :", round(fid(real, blurry), 3))
print("real vs shifted:", round(fid(real, shifted), 3))
print("real vs real   :", round(fid(real, rng.normal(0, 1, size=(5000, d))), 3), "(noise floor for this sample size)")
```

**Predict first.** What is the goal of this example: Compute FID from feature vectors? <details><summary>Check your prediction</summary>FID is the Fréchet distance between two Gaussians fitted to feature vectors. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import numpy as np</code>
2. Read: <code>from scipy import linalg</code>
3. Read: <code>mu1, mu2 = f1.mean(0), f2.mean(0)</code>
4. Read: <code>s1, s2 = np.cov(f1, rowvar=False), np.cov(f2, rowvar=False)</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ as np
```
<details><summary>Check the blanks</summary><code>numpy</code></details>

### Word error rate for speech recognition
```python
def wer(reference: str, hypothesis: str) -> float:
    r, h = reference.lower().split(), hypothesis.lower().split()
    d = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1): d[i][0] = i
    for j in range(len(h) + 1): d[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            cost = 0 if r[i - 1] == h[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
    return d[-1][-1] / len(r)

ref = "welcome to family worship center in jos this sunday"
print("perfect      :", wer(ref, ref))
print("one wrong    :", round(wer(ref, "welcome to family worship centre in jos this sunday"), 3))
print("dropped words:", round(wer(ref, "welcome to family worship center this sunday"), 3))
print("hallucinated :", round(wer(ref, ref + " thanks for watching and please subscribe"), 3))
```

**Predict first.** What is the goal of this example: Word error rate for speech recognition? <details><summary>Check your prediction</summary>Word error rate for speech recognition Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>r, h = reference.lower().split(), hypothesis.lower().split()</code>
2. Read: <code>d = &#91;&#91;0&#93; * (len(h) + 1) for _ in range(len(r) + 1)&#93;</code>
3. Read: <code>cost = 0 if r&#91;i - 1&#93; == h&#91;j - 1&#93; else 1</code>
4. Read: <code>d&#91;i&#93;&#91;j&#93; = min(d&#91;i - 1&#93;&#91;j&#93; + 1, d&#91;i&#93;&#91;j - 1&#93; + 1, d&#91;i - 1&#93;&#91;j - 1&#93; + c...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
cost = 0 if r[i - 1] == h[j - 1] ___ 1
```
<details><summary>Check the blanks</summary><code>else</code></details>

### Diffusers, a vision model and Whisper (not run here)
Written from the Hugging Face documentation; they need a GPU and model downloads. Use your own model ids and read each licence.
```python
# Text-to-image with Diffusers (pip install diffusers transformers accelerate torch)
import os, torch
from diffusers import AutoPipelineForText2Image

MODEL_ID = os.environ.get("T2I_MODEL", "<text-to-image-model-id>")           # check its licence first
pipe = AutoPipelineForText2Image.from_pretrained(MODEL_ID, torch_dtype=torch.float16).to("cuda")
generator = torch.Generator("cuda").manual_seed(1234)                         # fixed seed for reproducibility
image = pipe(
    prompt="a community library in Jos, warm evening light, documentary photograph",
    negative_prompt="text, watermark, distorted hands",
    num_inference_steps=30,
    guidance_scale=6.0,
    generator=generator,
).images[0]
image.save("library.png")
# record: model id and revision, scheduler, steps, guidance, seed, size and the prompt

# Speech recognition with the Transformers pipeline
from transformers import pipeline
asr = pipeline("automatic-speech-recognition", model=os.environ.get("ASR_MODEL", "<whisper-model-id>"))
print(asr("sermon.wav", return_timestamps=True)["text"])
```

**Predict first.** What is the goal of this example: Diffusers, a vision model and Whisper (not run here)? <details><summary>Check your prediction</summary>Written from the Hugging Face documentation; they need a GPU and model downloads. Not executed for this prediction: check it yourself by running it.</details>

**Trace it.**
1. Read: <code>import os, torch</code>
2. Read: <code>from diffusers import AutoPipelineForText2Image</code>
3. Read: <code>MODEL_ID = os.environ.get(&quot;T2I_MODEL&quot;, &quot;&lt;text-to-image-model-id&gt;&quot;) ...</code>
4. Read: <code>pipe = AutoPipelineForText2Image.from_pretrained(MODEL_ID, torch_dt...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import os, ___
```
<details><summary>Check the blanks</summary><code>torch</code></details>

## Try it
### Lab 1: Watch noise destroy a signal
Goal: understand the schedule.
1. Run the forward example with a linear and then a cosine schedule.
2. Plot the signal weight and SNR against `t` for each.

**Verify:** you can explain which schedule keeps more signal early and why that matters.

### Lab 2: Recover a distribution
Goal: see reverse sampling work.
1. Run the DDPM sampling example, then change `MU` and `SIGMA`.
2. Reduce the step count by sampling every 10th step and compare the result.

**Verify:** the generated mean and standard deviation match the target, and you can describe what fewer steps costs.

### Lab 3: Tune guidance
Goal: choose a guidance scale by evidence.
1. With a model you can run (or a free hosted demo), generate 8 images for the same prompt at guidance 1, 4, 7 and 12 with fixed seeds.
2. Record prompt match and artefacts for each.

**Verify:** you can justify one value and name what goes wrong at the extremes.

### Lab 4: Build a small evaluation set
Goal: test, not guess.
1. Write 20 prompts covering your use case, including hard ones (text in image, counting, hands).
2. Generate three seeds each, label each result pass or fail with a reason and compute the pass rate.

**Verify:** you have a table of failure categories you can re-run after any change.

### Lab 5: Measure an ASR system
Goal: find where transcription fails.
1. Record or collect 10 short clips in your own accents and noise conditions with reference text.
2. Transcribe them and compute WER with the example code, plus a list of repeated errors.

**Verify:** you have a glossary or cleaning step that lowers WER on your clips.

### Lab 6: Write a synthetic-media policy
Goal: ship responsibly.
1. Write one page: allowed and blocked prompts, labelling rule, consent rule for faces and voices, logging and who reviews.
2. Add a checklist item for model and dataset licences.

**Verify:** a teammate can follow it without asking you any questions.

## Common mistakes
- **Judging a model from three cherry-picked images** — results vary with seed → test a fixed prompt set across several seeds.
- **Cranking guidance to the maximum** — images become oversaturated and repetitive → choose a moderate value by testing.
- **Not recording the seed and settings** — you cannot reproduce or improve a good result → log the full configuration.
- **Trusting a VLM on small text or counts** — it misreads and invents → crop, verify and use OCR for clean text.
- **Publishing raw ASR output** — names and silent sections get wrong text → review and use a glossary.
- **Using a single metric** — FID or CLIP score alone misses many errors → combine metrics with human review.
- **Cloning a voice or face without consent** — legal and ethical harm → get written permission and disclose.
- **Ignoring licences** — commercial use may be restricted → read model and dataset terms first.

## Security notes
- **Prompt and image injection** — instructions can be hidden in images (text in a photo) or audio and followed by a multimodal model; treat all media content as data, restrict tool permissions and confirm sensitive actions ([AI Security](#ai-security)).
- **Deepfake and impersonation misuse** — voice and image models are used for fraud; add consent checks, rate limits, abuse monitoring and disclosure, and educate staff about voice-clone scams.
- **Sensitive data in media** — faces, voices, documents and metadata (EXIF location) are personal data; strip metadata, minimise retention and encrypt storage.
- **Unsafe model files** — download checkpoints only from trusted sources, prefer safetensors and verify hashes; pickle-based files can run code.
- **Training data poisoning and memorisation** — models can reproduce training images or text; avoid fine-tuning on private or copyrighted material and test for regurgitation.
- **Compute abuse** — an open generation endpoint is expensive to attack; add authentication, quotas and spending caps ([AI Backend and APIs](#ai-backend-apis)).

## Interview questions
**Q:** How does a diffusion model generate an image?
**A:** It starts from random noise and repeatedly applies a learned network that predicts the noise in the current sample, removing a little at each step until a clean sample remains. Training teaches the network by adding known noise to real data and asking it to predict that noise.

**Q:** Why do many image models work in a latent space?
**A:** A VAE compresses images into a much smaller latent so the denoiser works on far fewer numbers, cutting compute and memory with small quality loss; the VAE decoder converts the final latent back into pixels.

**Q:** What does classifier-free guidance do?
**A:** It runs the model with and without the prompt and extrapolates away from the unconditional prediction, scaled by a guidance weight, so the image follows the prompt more closely. Too high a weight reduces diversity and creates artefacts.

**Q:** How would you evaluate a text-to-image feature?
**A:** Use a fixed prompt set with several seeds, task-specific checks, metrics such as CLIP score for prompt alignment and FID when I have enough samples, safety classifiers and, most importantly, human preference review, tracked by failure category.

**Q:** What are the weaknesses of vision-language models?
**A:** They can miss small text and fine detail, miscount and hallucinate, and cost grows with image size. I crop, ask specific questions, request validated structured output and combine them with OCR where text is clean.

**Q:** How do you measure speech recognition quality?
**A:** Word error rate on my own audio: substitutions, deletions and insertions divided by reference words. I also review recurring errors such as names and check for hallucinated text in silence.

**Q:** How would you make AI-generated media traceable?
**A:** Combine layers: signed provenance metadata such as C2PA, an invisible watermark in the content, visible labels and internal generation logs. No single layer is enough because metadata can be stripped and watermarks can be attacked.

**Q:** What legal and ethical checks come before launching a generative feature?
**A:** Model and dataset licences, consent for any faces and voices, privacy law for personal data, bias testing for the audience, safety filters, a disclosure policy and legal advice on copyright for commercial use.

**Q:** What risks come with publishing generated content?
**A:** Factual errors, copyright or likeness concerns, bias and misleading realism. I review it, follow licence terms and label it where needed.

**Q:** What is multimodal AI?
**A:** A model that handles more than one kind of input or output, such as text with images or audio, using shared representations.

**Q:** How do you evaluate generative output?
**A:** I combine automatic checks, human review against a rubric and task-specific tests, because a single score rarely captures quality or safety.

## Quiz
### What does a diffusion model's network usually learn to predict?
- [ ] The final caption of the image
- [x] The noise that was added to a sample at a given step
- [ ] The user's next prompt
- [ ] The file size
> Training compares predicted noise with the true noise.

### What is the main benefit of latent diffusion?
- [ ] It removes the need for training
- [x] It runs diffusion in a compressed space, cutting compute with little quality loss
- [ ] It guarantees safe images
- [ ] It makes prompts unnecessary
> A VAE decoder converts the final latent into pixels.

### What does a very high guidance scale tend to cause?
- [ ] Faster generation
- [x] Stronger prompt-following but oversaturated, less diverse or distorted images
- [ ] A smaller model
- [ ] Better watermark survival
> A moderate value is usually best.

### What does the seed control in image generation?
- [ ] The licence
- [x] The initial random noise, so the same settings reproduce the same image
- [ ] The image resolution
- [ ] The number of GPUs
> Record it together with the model and settings.

### Which statement about FID is correct?
- [ ] Higher is better
- [x] Lower is better and it compares feature statistics of real and generated images
- [ ] It measures prompt alignment only
- [ ] It needs only one sample
> It needs many samples and depends on the feature extractor.

### Why is CLIP score alone not enough?
- [ ] It cannot be computed
- [x] It measures prompt-image similarity but misses many errors such as wrong counts or distorted hands
- [ ] It only works for audio
- [ ] It requires a watermark
> Combine it with task checks and human review.

### What is a common failure of speech recognition models like Whisper?
- [ ] They cannot hear speech
- [x] They can produce invented text during silence and mis-transcribe names
- [ ] They always return perfect text
- [ ] They only work on music
> Use voice-activity detection, a glossary and review.

### Why can C2PA metadata alone not prove an image is synthetic?
- [ ] It is not a standard
- [x] The metadata can be stripped when the file is re-saved or screenshotted
- [ ] It works only for text
- [ ] It changes the pixels
> Use it with watermarking, labels and logs.

### What is a good practice before cloning someone's voice?
- [ ] Do it quietly
- [x] Get their explicit permission and disclose that the voice is synthetic
- [ ] Use any recording found online
- [ ] Remove all logs
> Voice cloning is often used in fraud.

### What does image-to-image strength control?
- [ ] The monitor brightness
- [x] How much noise is added to the input, and so how far the result may drift from it
- [ ] The number of prompts
- [ ] The file format
> Low strength keeps the layout.

### Recall (Deep Learning): what is an autoencoder?
- [ ] A database
- [ ] A browser
- [x] A network that rebuilds its input
- [ ] A router
> It learns compact summaries.

### Recall (LLMs): what does temperature control?
- [x] Randomness of sampling
- [ ] Disk size
- [ ] Network speed
- [ ] Colour
> Higher is more random.

### Recall (LLM Security): why treat model output as untrusted?
- [ ] It is free
- [ ] It is slow
- [x] It can be wrong or malicious
- [ ] It is old
> Validate output.

## Cheat sheet
| Topic | Rule of thumb |
|---|---|
| Families | Autoregressive for text, diffusion or flow for images, audio, video |
| Diffusion training | Add known noise, predict it, minimise the squared error |
| Sampling | Start from noise, denoise stepwise; fewer steps are faster and slightly worse |
| Latent diffusion | Denoise in a VAE latent, decode at the end |
| Guidance | `eps = uncond + w * (cond - uncond)`; moderate `w` |
| Control | Image-to-image strength, inpainting masks, ControlNet-style inputs, LoRA |
| VLMs | Crop, ask precise questions, validate, combine with OCR |
| ASR | Measure WER on your audio, glossary, review |
| Evaluation | Fixed prompts, several seeds, FID or KID, CLIP score and humans |
| Responsibility | Consent, licences, labels, provenance, logs, bias review |

## Go deeper
- [Deep Learning](#deep-learning) for U-Nets and attention; [Large Language Models](#large-language-models) (LLMs) for the language side; [AI Backend and APIs](#ai-backend-apis) and [AI Infrastructure](#ai-infrastructure) for serving image and audio models.
- Ho, Jain, Abbeel, Denoising Diffusion Probabilistic Models (2020); Rombach et al., High-Resolution Image Synthesis with Latent Diffusion Models (2022); Ho and Salimans, Classifier-Free Diffusion Guidance (2022): https://arxiv.org/abs/2207.12598
- Hugging Face Diffusers documentation and the Diffusion Models course: https://huggingface.co/docs/diffusers
- Radford et al., CLIP (2021) and Whisper (2022); Heusel et al., FID (2017); Hessel et al., CLIPScore (2021).
- Survey of multimodal large language models for vision-language tasks: https://arxiv.org/abs/2411.06284
- SynthID-Image, image watermarking at internet scale: https://arxiv.org/abs/2510.09263 and the C2PA specification: https://c2pa.org
- Nigeria Data Protection Act 2023 for personal data in images and voices.
