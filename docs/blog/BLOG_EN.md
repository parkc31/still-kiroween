---
title: "Still Kiroween: my hackathon ran into finals week, so Kiro agents worked while I studied"
published: false
description: "Six exams and one hackathon. Kiro agents wrote the code while I studied, and I wrote the rules they had to follow. The code stayed under control. The design didn't."
tags: kiro, devtools, hackathon, ai
cover_image: https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/cover-1000x420.png
---
<!-- 사용법(붙이지 않는다): published: false 삭제, [[...]] 채우기. 한국어판(BLOG_KO.md)과 같은 구성. 숫자는 WRITING_STATUS.md 표와 같아야 한다. -->

*This post was written as part of the Kiroween 2026 hackathon.*

## What Kiroween is

Kiroween is an online hackathon run by Kiro, the AI IDE, and managed by Devpost. It has a Halloween theme, and the tagline sets the tone: "Build something wicked and git commit to the darkness." The 2026 edition took entries from October 30 to December 4, and only projects started in that window count. The rules are simple: build working software with Kiro, and publish its `.kiro/` folder at the root of a public repo. A demo video under three minutes and a write-up on how you used Kiro go in with it.

There are four categories. Resurrection brings a dead technology back to life. Frankenstein stitches together technologies that don't belong together. Skeleton Crew builds one template and two different apps from it. Costume Contest is for a polished, haunting interface where the spooky design supports what the app does. I entered Costume Contest, because the cozy room going dark is the feature itself.

The hackathon landed right on top of my finals. I had six courses to prepare for: IoT fundamentals, Java, C++, IoT security, deep learning and data structures. I sat one exam while I was building, and studied for the other five at the same time. The worst day was the first one. I started my agents for the first time on the same day I took an exam.

With no time to code, I had one option. Kiro agents would write the code. I would write the rules they had to follow, and then I would go study.

## Rules that pretend to be alive

Kiro works from the rules in your project's `.kiro/` folder: "write the code in this folder this way", "never run the publish command", and so on. The trouble is that when one of those rules dies, nobody notices.

- A rule points at a file that was deleted weeks ago, and the rule is still sitting there as if nothing happened.
- A config file clearly says "never publish", but that line sits in an old-format block. Kiro IDE and Kiro CLI V3 read only the new format, and Kiro copies changes from the old block over only when it upgrades the file again. Once someone has hand-edited the new rules, Kiro stops doing that on its own. The publish command just runs.

Looking at the files, everything seems alive. In practice, these rules do nothing. That's a ghost. So I built a Kiro IDE extension that finds these rules and shows them as ghosts, and called it Still Kiroween. My agents sit at their desks in a Christmas office. The longer a dead rule is ignored, the further the room rots, starting from the spot on the wall where that rule hangs. Exorcise it with a Quick Fix, and Christmas comes back to that corner.

It's Christmas, but the Kiroween nightmare isn't over yet... 👻

![A cozy Christmas office with clay elves at their desks](https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-1-cute.png)
![The same room after five dead rules were ignored for weeks: a four-tone dither covers it, and the possessed agents' eyes glow red](https://raw.githubusercontent.com/parkc31/still-kiroween/main/docs/readme/stage-3-final.png)
*Same files, different date.*

I wondered if it was just me, so I scanned 146 public repos that have a `.kiro/` folder. **101 of them (69%) had at least one ghost.** The most common kind was a rule pointing at a file or folder that no longer exists (52%).

## I wrote the rules first

The agents had to make decisions while I was away, so the rules came before any code. This is what went into Kiro's steering files:

- One task, one fresh session. Every task ends with a check command, and it isn't done until that command passes.
- When something is unclear, pick the simplest option that's easiest to undo, and write one line in `decisions-auto.md` saying why.
- If the same fix fails three times, write it down in `BLOCKED.md` and stop. Loosening a test to make it pass is not allowed.
- Each agent gets its own folders it may write to, and its own list of banned commands.

On top of that I added an unattended loop script. When an agent says "done", the loop doesn't take its word for it. It runs the check command again itself, and if it fails, the failure goes to the next session.

Before the hackathon credits arrived, I tested that loop against a fake kiro-cli. I wanted to know the guardrails worked before any agent ran inside them. That paid off once. Rereading the docs, I found that a headless run that doesn't name a harness uses the older V2 harness. If I had gone ahead, every deny rule I had written in the V3 format would have been ignored. I ran into the exact problem my tool warns about, in my own repo, before writing a line of it.

## Study, check, decide, study again

The credits arrived on the morning of December 2. Around noon I started five specs at once, each in its own git worktree. The expensive model (GPT-5.6 Sol) only got screen polish. Terra took the scanner and the scene, and Luna took the extension.

The day settled into a rhythm. I studied, checked the agents' reports now and then, made only the decisions that were mine to make, and went back to my notes. By about 3:40 that afternoon all 59 required tasks were done, and I hadn't written a line of code myself.

It wasn't smooth the whole way. Twenty minutes in, one agent stopped. The log showed it wasn't the code: five sessions on one account were sending requests at the same time and hit the rate limit. That's when I learned that how many agents you can run in parallel depends on your request limit, not on how good the model is. I waited for another agent to finish, restarted it, and it cleared its remaining tasks in under ten minutes.

There were three merge conflicts, all in shared log files that every agent was told to append to. Code conflicts: zero. Giving each agent its own folders did what it was supposed to do.

## Hard part 1: coming back from class to a stopped agent

When I came back from a class or a short break, I sometimes found an agent stopped, with a note in `BLOCKED.md`. I was already worn out from exams, and I had just come back from a class with nothing left. Seeing the work stopped felt hopeless. I wanted to give up.

Once, a performance test failed three times in a row. The agent didn't lower the bar. It stopped and asked me. It turned out the code was fine: my laptop was busy downloading 146 repos at the time. I kept the bar where it was, ran the test again when the laptop was idle, and it passed.

Looking back, the agents mostly stopped exactly where a person had to decide. When the web demo's "click a ghost to select it" test failed three times and the agent stopped, there was a real bug behind it: on a real click, the selection cleared itself immediately, every time. The unit tests never caught it. A stop was often a find, not a failure.

## Hard part 2: the design needed my own eyes

The tech was easier than I expected. I thought running five agents at once would be the hard part, and it mostly just worked. The agents finished 60 of 61 tasks. The loop re-checked their "done" claims 58 times and found 0 false ones.

Design is where I got stuck. A test can't tell you whether a room feels cozy or a ghost looks scary. I had to judge it with my own eyes, and describing a fix in words rarely got me to the screen I wanted in one go. I looked, said what was off, waited, and looked again, over and over.

The automated review didn't help much. I had a separate agent grading the design, and it failed it six times in a row. I only found the cause when I opened the real demo myself: the screen the grading agent looked at and the real demo were drawn by different code. The flat orange block covering the right third of the real screen wasn't an effect at all. The canvas was stuck at 480px wide, and the tests even expected that 480px. Five seconds on the real screen told me more than six rounds of automated review.

Some of the mistakes were mine. I told an agent to "turn red pixels into the horror red", with a hard number for what counts as red. Kiro did exactly that, and the orange wooden floor turned completely red. An instruction with a hard number in it gives a precisely wrong result when the number is wrong.

The biggest bottleneck was switching the characters completely, partway through. They went from people drawn in code, to people in generated images, to AI model mascots, and finally to the Christmas elves you see now. The characters alone changed three times. The mascots looked too much like well-known AI models, which felt like it could get me into trouble, and they didn't fit the design system or the other assets. Mostly, I just didn't like them. Christmas was coming, so I thought little elves would be cute and fun. I tore it all down and started over, and I think it was the right call.

That cost about 2,000 credits on design alone, in roughly one day. I had 4,000 in total, so that's half.

## Hard part 3: every test passed, and it still wouldn't open

I installed the extension in Kiro IDE, and the panel wouldn't open. Every unit test and the full check command passed. The Kiro IDE log showed the cause right away: `package.json` had `"type": "module"`, so Node tried to load my CommonJS extension bundle as an ES module and failed. Renaming the bundle to `.cjs` fixed it. Passing tests and actually installing the thing and turning it on are two different checks, and I won't forget that one.

## What I'd do differently

Lock the design first. The rules kept the code under control, but the design direction kept moving, and that's where most of the time and credits went. I'd also open the real screen earlier and more often. Everything the tests and the grading agent missed showed up on the real screen.

## Looking back

When it was all done, I was really happy that I had planned and finished the whole thing on my own, from the idea and the code to the demo video and the music. With a Kiro IDE session, I scripted the recording and editing too, and the music is "Silent Night", a public-domain carol, synthesized and arranged in code. When I started, I didn't think I could get this far in the middle of finals.

I think I got better at using AI. Before, I mostly asked AI to write code for me. This time I spent my time writing the rules it had to follow, deciding where it should stop, and making sure its results were checked before I trusted them. The agents worked better than I expected, and they stopped right where a person had to decide. My job was to make those decisions well.

This was also my first real try at harness engineering: instead of writing the code, I built the loop, the checks and the stop rules around the agents. I had never done this before, and I could only try it at this scale because the Kiro team gave participants credits to build with. I'm grateful for that.

## Limits

The 146 repos were picked at random from GitHub code search results, so they don't stand for every repo out there. Which rule affects which agent is worked out from Kiro's documented loading rules, not by watching real sessions. The art was generated with OpenAI's GPT image generation during the hackathon, and code draws the rot, the eyes and all the motion on top of it. I set up the agent environment (rules, specs, permissions, loop scripts) with help from Claude, outside Kiro. Kiro agents did the implementation.

## Try it

- Web demo, no login: https://parkc31.github.io/still-kiroween/ (pick **Haunted demo**, press **Let it rot**, click a prop on the wall)
- Kiro IDE extension: https://github.com/parkc31/still-kiroween/releases/latest
- Source (MIT, with `.kiro/` at the root): https://github.com/parkc31/still-kiroween
- Video: https://youtu.be/4WKPetjhF8s

If your `.kiro/` folder hasn't been touched in a few weeks, give it a scan. I'm curious what turns up.
