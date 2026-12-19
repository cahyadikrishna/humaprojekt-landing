---
title: I made 22 animated wildlife shorts in code
description: What I learned making a series of animal videos with Remotion and AI agents, and why I ended up rebuilding the animation engine.
date: 2026-12-19
draft: true
---

Outside work hours I make short animated videos about animals, in Indonesian, for an account called @taubinatang. There is no video editor involved. Every frame is TypeScript.

It started when Claude Opus 5.5 came out and "AI writes the video" demos were everywhere. Most of them were one clip, made once. I wanted to know if the idea survives a whole series: the same look every time, and facts that are right.

I finished 22 episodes that way. Then I built a new engine to replace the one I had. This is what happened in between.

## A video is a function of the frame number

The tool underneath is [Remotion](https://www.remotion.dev). You write a React component, ask it which frame it's on, and draw that frame:

```tsx
const frame = useCurrentFrame()
const opacity = interpolate(frame, [0, 24], [0, 1])
```

Remotion opens the component in a browser, takes a picture of every frame and joins them into an MP4. At 60 frames per second, a 48 second short is about 2,900 pictures.

This suits an AI agent well. It can write the code, render frame 455 as an image, look at it and fix what's wrong. A correction is a small code change, not a new recording.

## The first version: rules and drawings

The first project is called huma-motion. Claude Code wrote the episodes, one agent per animal, working side by side.

The animals are SVG drawings with a grainy print texture. One camera moves through one continuous world for the whole video, so there are no hard cuts. The voice comes from ElevenLabs with a time stamp for each word, so the captions and the motion land on what's being said.

What made 22 videos look like one series wasn't a clever prompt. It was two boring things.

**A rule book.** One file says what every episode must do and must never do. No bullet point slides. No boxes around captions. The same palette in every frame. The camera never moves faster than 30 pixels per frame. When something looked bad, I added a rule instead of fixing only that video.

**A check before anything expensive.** Before paying for a voice or rendering the full video, a script renders the key frames and inspects them. Is text covering the animal? Is anything cut off? Did the camera jump? The dragonfly episode had 55 frames checked: 47 passed, 8 had warnings, none failed. Then it stops and waits for me to look.

## The script needs checking too

My first draft about the dragonfly called it "the deadliest predator". The research says something different: it's the one that catches its prey most often. So the line became "the most accurate hunter".

I had also written that it succeeds 95 percent of the time. The studies I found measured about 92 and up to about 97, and none of them said 95. The voice-over now says "more than ninety percent".

Small changes, but a confident wrong number is exactly what an AI-written video would get away with. Every claim now gets looked up before any drawing starts, and I approve the script myself.

## Where it stopped getting better

By then the videos were consistent, and they were also stiff.

Everything moved along smooth curves from A to B. The dragonfly lifted off nicely, but its body had no weight. Its legs didn't grip the clothesline, and the line didn't bounce when it left. I kept improving the instructions and the motion kept looking the same.

The texture was a problem as well. The grain was an SVG filter that the browser worked out again for every one of those 2,900 frames.

Better prompts couldn't fix either of those. The limit was the engine.

## The second version: give things weight

The new project is called tau-binatang. Remotion still runs the timeline and makes the MP4, but the way a frame is drawn and the way things move are new. I built this one with Antigravity and Gemini.

![The dragonfly episode in both engines. On the left, the first version with the insect flat on a clothesline. On the right, the new version just after take-off, tilted in the air.](../../assets/blog/animated-shorts-with-remotion/dragonfly-before-after.webp)

**Drawing.** Body parts are painted once, texture included, and then handed to the graphics chip through WebGL2. Wings are flexible grids that bend. The grain no longer costs anything per frame.

**Moving.** The dragonfly's body is now a chain of points that trails behind and settles, the way a real one would. Its legs work out their own angles so the feet stay on the line while the body crouches. When it takes off, the line springs back.

Physics comes with a catch here. Remotion renders frames out of order, in several browser tabs at once, so frame 300 can't ask what happened in frame 299. The answer was to run the whole simulation once at the start, save the position for every frame, and look it up:

```ts
for (let f = 1; f <= totalFrames; f++) {
  // move every point one step, then remember where it was
  history.push(pos.map((p) => [p[0], p[1]]))
}
```

That takes a few milliseconds, and frame 300 looks the same on every render.

![Stills from three episodes made with the new engine: a cockroach, a mosquito beside a bedroom lamp, and a wombat.](../../assets/blog/animated-shorts-with-remotion/new-engine-episodes.webp)

Six full episodes have come out of the new engine so far, including a cockroach, a mosquito and a wombat. Each one is a handful of files on top of a shared core.

## What I'd tell you before you try

- **Write the rules down.** A prompt fixes one video. A rule fixes all the next ones.
- **Make the agent look at its own work.** A still image costs seconds, and it catches most mistakes.
- **Keep the decisions that matter.** Facts, spending and the final look are still mine. The agents stop and wait at those points.
- **When instructions stop helping, look at the tools.** I lost time polishing prompts for a problem that lived in the engine.

Next I want to remake the dragonfly as a full episode. It's the one that showed me what was missing.
