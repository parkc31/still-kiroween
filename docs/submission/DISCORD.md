# Kiro Discord 질문 (#kiroween-hackathon)

목적: 제품의 핵심 판정(legacy-hook, legacy-agent)이 문서 해석과 실제 동작이 같은지 Kiro 팀에게 확인받는다.
답을 받으면 스크린샷이나 링크를 `docs/decisions-auto.md` 대신 노션 결정 로그에 남기고, 제출 글의 근거로 쓴다.

## 올릴 글 (그대로 복사)

> Hi! I'm building a Kiroween entry that flags Kiro config files that look alive but no longer take effect. Two quick questions so I don't report false positives:
>
> 1. In Kiro IDE 1.0, does a legacy `.kiro/hooks/*.kiro.hook` file (old `when`/`then` format, `enabled: true`, not `userTriggered`) still fire before it's migrated with the upgrade badge — or does it stay inactive until migrated? And does Kiro CLI V3 ever read `.kiro.hook` files, or only `.kiro/hooks/*.json` (v1)?
> 2. I noticed CLI 3.6.2 auto-upgrades a legacy agent JSON to V3 on load and keeps the old `allowedTools`/`toolsSettings` blocks in the file (plus `kiroUpgrade`). Is it intended that those old blocks stay, and is it right that anything added to `toolsSettings` afterwards is ignored (only `permissions` is read)?
>
> Thanks — the docs were great, I just want the tool to be exactly right.

## 답에 따라 바꿀 것
- 1번이 "마이그레이션 전에도 실행된다"면: legacy-hook을 zombie(scary) → wandering(suspicious)로 낮추고 메시지를 "will stop working / should be migrated"로 바꾼다 (product.md, ghost-scanner requirements 3.2).
- 2번이 "아니다, 변환 뒤에도 toolsSettings를 읽는다"면: legacy-agent (a)를 suspicious로 낮추고 영상 전후 비교 1을 legacy-hook으로 바꾼다. (12/3 녹화 전에 tester로 직접 확인하면 답이 없어도 된다)
