---
title: "Still Kiroween: my hackathon ran into finals week, so Kiro agents worked while I studied"
published: false
description: "Six exams and one hackathon. Kiro agents wrote the code while I studied, and I wrote the rules they had to follow. The code stayed under control. The design didn't."
tags: kiro, devtools, hackathon, ai
cover_image: https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/cover-1000x420.png
---
<!-- 사용법(붙이지 않는다): published: false 삭제, [[...]] 채우기. 한국어판(BLOG_KO.md)과 같은 구성. 숫자는 WRITING_STATUS.md 표와 같아야 한다. -->

*This post was written as part of the Kiroween 2026 hackathon.*

The hackathon landed right on top of my finals. I had six courses to prepare for: IoT fundamentals, Java, C++, IoT security, deep learning and data structures. I sat one exam while I was building, and studied for the other five at the same time. The worst day was the first one. I started my agents for the first time on the same day I took an exam.

With no time to code, I had one option. Kiro agents would write the code. I would write the rules they had to follow, and then I would go study.

## Rules that pretend to be alive

Kiro works from the rules in your project's `.kiro/` folder: "write the code in this folder this way", "never run the publish command", and so on. The trouble is that when one of those rules dies, nobody notices.

- A rule points at a file that was deleted weeks ago, and the rule is still sitting there as if nothing happened.
- A config file clearly says "never publish", but that line is in an old-format block that Kiro no longer reads. The publish command just runs.

Looking at the files, everything seems alive. In practice, these rules do nothing. That's a ghost. So I built a Kiro IDE extension that finds these rules and shows them as ghosts, and called it Still Kiroween. My agents sit at their desks in a Christmas office. The longer a dead rule is ignored, the further the room rots, starting from the spot on the wall where that rule hangs. Exorcise it with a Quick Fix, and Christmas comes back to that corner.

It's Christmas, but the Kiroween nightmare isn't over yet... 👻

![A cozy Christmas office with clay elves at their desks](https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-1-cute.png)
![The same room after five dead rules were ignored for weeks: a four-tone dither covers it, and the possessed agents' eyes glow red](https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-3-final.png)
*Same files, different date.*

I wondered if it was just me, so I scanned 146 public repos that have a `.kiro/` folder. **101 of them (69%) had at least one ghost.** The most common kind was a rule pointing at a file or folder that no longer exists (52%).

## I wrote rules instead of code

For the agents to keep working during the hours I spent studying, they had to make decisions without asking me. So these were the rules:

- Every task ends with a check command. Even if the agent says it's done, it isn't done until that command passes.
- When something is unclear, pick the simplest option that's easiest to undo. If the same fix fails three times, write it down in `BLOCKED.md` and stop. Loosening a test to make it pass is not allowed.
- Each agent gets its own folders it may touch, and its own list of banned commands.
- When an agent says "done", the loop doesn't take its word for it. It runs the checks again itself.

## Study, check, decide, study again

The rhythm settled in quickly. I studied, checked on the agents now and then, made only the decisions that were mine to make, and went back to my notes.

When I came back from a class or a short break, I sometimes found an agent stopped, with a note in `BLOCKED.md`. I was already worn out from exams, and I had just come back from a class with nothing left. Seeing the work stopped felt hopeless. I wanted to give up.

Once, a performance test failed three times in a row. The agent didn't lower the bar. It stopped and asked me. It turned out the code was fine: my laptop was busy downloading 146 repos at the time. I kept the bar where it was, ran the test again when the laptop was idle, and it passed.

The agents stopped exactly where a person had to decide. So most of my time went into decisions, and very little into code.

The same went for the demo video. A Kiro IDE session wrote the recording scripts, clicked through Kiro IDE while ffmpeg recorded the screen, added the captions and cut the final video.

## The tech was easy. The design was hard.

I expected running five agents at once to be the hard part. It mostly just worked. The agents finished 60 of 61 tasks. The loop re-checked their "done" claims 58 times and found 0 false ones. The agents' code never once conflicted.

Design is where I got stuck. A test can't tell you whether a room feels cozy or a ghost looks scary. I had to judge it with my own eyes, and describing a fix in words rarely got me to the screen I wanted in one go. I looked, said what was off, waited, and looked again, over and over.

Switching the characters completely, partway through, made it a big bottleneck. They went from people drawn in code, to people in generated images, to AI model mascots, and finally to the Christmas elves you see now. The characters alone changed three times. 

Here is why the mascots went. First, mascots for well-known AI models felt like they could get me into trouble, and the design didn't blend in with the rest of the design system and assets. Put simply, I didn't like them. Frankly, they looked lame, so I decided to scrap the character design completely. Christmas was coming, so I thought: what if they were little elves? That would be cute and fun. I tore it all down and started over, and I think it was the right call.

The automated review didn't help much either. The agent grading the design failed it six times in a row. When I finally opened the real demo, the problem was somewhere else entirely: the screen the grading agent looked at and the real demo were drawn by different code. Five seconds on the real screen told me more than six rounds of automated review.

Some of the mistakes were mine. I told an agent to "turn red pixels into the horror red". It did exactly that, and the orange wooden floor turned completely red. An instruction with a hard number in it gives a precisely wrong result when the number is wrong.

In the end, design alone used about 2,000 credits in roughly one day. I had 4,000 in total, so that's half. It was the biggest bottleneck of the whole project.

## What I'd do differently

**Lock the design first.** The rules kept the code under control, but the design direction kept moving, and that's where most of the time and credits went. I'd also open the real screen earlier and more often. What the tests and the grading agent missed showed up on the real screen.

> Specs could control the code. They couldn't control whether it looked good. That took my own eyes.

## Limits

The 146 repos were picked at random from GitHub code search results, so they don't stand for every repo out there. Which rule affects which agent is worked out from Kiro's documented loading rules, not by watching real sessions. The art was generated with OpenAI's GPT image generation during the hackathon, and code draws the rot, the eyes and all the motion on top of it. I set up the agent environment (rules, specs, permissions, loop scripts) with help from Claude, outside Kiro. Kiro agents did the implementation.

## Try it

- Web demo, no login: https://parkc31.github.io/still-kiroween/ (pick **Haunted demo**, press **Let it rot**, click a prop on the wall)
- Kiro IDE extension: https://github.com/parkc31/still-kiroween/releases/latest
- Source (MIT, with `.kiro/` at the root): https://github.com/parkc31/still-kiroween
- Video: https://youtu.be/4WKPetjhF8s

If your `.kiro/` folder hasn't been touched in a few weeks, give it a scan. I'm curious what turns up.
