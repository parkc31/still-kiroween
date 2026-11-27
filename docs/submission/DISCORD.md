# Kiro Discord 질문 (#kiroween-hackathon)

목적: 제품의 핵심 판정(legacy-hook, legacy-agent)이 문서 해석과 실제 동작이 같은지 Kiro 팀에게 확인받는다.
답을 받으면 스크린샷이나 링크를 `docs/decisions-auto.md` 대신 노션 결정 로그에 남기고, 제출 글의 근거로 쓴다.

## 올릴 글 (그대로 복사)

> Hi! I'm building a Kiroween entry that flags Kiro config files that look alive but no longer take effect. Two quick questions so I don't report false positives:
>
> 1. In Kiro IDE 1.0, does a legacy `.kiro/hooks/*.kiro.hook` file (old `when`/`then` format, `enabled: true`, not `userTriggered`) still fire before it's migrated with the upgrade badge — or does it stay inactive until migrated? And does Kiro CLI V3 ever read `.kiro.hook` files, or only `.kiro/hooks/*.json` (v1)?
> 2. For a custom agent JSON that has `toolsSettings`/`allowedTools` but no `permissions` block: the docs say CLI V3 skips the profile until `/upgrade-agent`. What does the user actually see when they run `kiro-cli chat --v3 --agent <name>` with such a profile — an error / exit code 4, or a silent fallback to the default agent?
>
> Thanks — the docs were great, I just want the tool to be exactly right.

## 답에 따라 바꿀 것
- 1번이 "마이그레이션 전에도 실행된다"면: legacy-hook을 zombie(scary) → wandering(suspicious)로 낮추고 메시지를 "will stop working / should be migrated"로 바꾼다 (product.md, ghost-scanner requirements 3.2).
- 2번이 "기본 에이전트로 조용히 넘어간다"면: 이게 더 무서운 이야기다. 영상 전후 비교 문구를 "you think tester is running, but Kiro silently used the default agent"로 바꾼다.
