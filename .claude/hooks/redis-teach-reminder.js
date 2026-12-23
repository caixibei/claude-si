#!/usr/bin/env node
/**
 * SessionStart hook（用户级通用）：涉及 Redis 时主动调用 teach-me 技能的固定提醒注入。
 *
 * 业务背景：用户不擅长 Redis，希望所有项目在讨论或排查 Redis 相关问题时，都从基础概念、
 * 实际代码、执行过程、并发场景和异常边界展开讲解，而不是默认用户已经掌握。把这条提醒从
 * settings.json 的内联 printf 抽成脚本：多行中文与 JSON 嵌套不再需要 shell 转义，写法也与
 * 既有 guard-config-edit.js、vue-parse-check.js 保持一致。
 *
 * 行为契约：
 * 1. 不做任何分支判断、不读写项目文件、不读取或保存用户提问，仅向 stdout 输出一条固定的
 *    hookSpecificOutput JSON，供会话开始时注入上下文；
 * 2. 输出内容不随会话、工作目录或提问变化，因此不需要解析 stdin；
 * 3. 脚本自身异常时静默放行（exit 0），提醒缺失属于可接受降级，绝不阻塞会话启动。
 */
const reminder = '当用户的问题或排查内容涉及 Redis 时，主动调用 teach-me 技能，从基础概念、实际代码、执行过程、并发场景及异常边界进行深入讲解，不默认用户已经掌握 Redis。';

try {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: reminder,
    },
  }) + '\n');
} catch (e) {
  // 输出失败不得阻塞会话启动；下一条会话仍会再次注入，无需重试或记录
}
process.exit(0);