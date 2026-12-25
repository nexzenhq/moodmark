// Moodmark's own oxlint rules, loaded through `jsPlugins` in .oxlintrc.json.

const EFFECT_HOOKS = new Set(["useEffect", "useLayoutEffect"]);

/** Name of the effect hook a call uses (`useEffect` or `React.useEffect`), or null. */
const effectHookName = (callee) => {
  if (callee.type === "Identifier" && EFFECT_HOOKS.has(callee.name))
    return callee.name;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier" &&
    EFFECT_HOOKS.has(callee.property.name)
  )
    return callee.property.name;
  return null;
};

/**
 * Flags every effect so each one carries a written reason. Effects are for
 * syncing with something outside React; derived state belongs in render.
 */
const noUnreasonedStateSync = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require an explicit reason for useEffect/useLayoutEffect calls.",
    },
    messages: {
      avoidEffect:
        'Avoid {{name}} unless syncing with an external system. Derive state in render, act in handlers, or justify with "// oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- <why>".',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const name = effectHookName(node.callee);
        if (!name) return;
        context.report({
          node: node.callee,
          messageId: "avoidEffect",
          data: { name },
        });
      },
    };
  },
};

export default {
  meta: { name: "moodmark" },
  rules: { "no-unreasoned-state-sync": noUnreasonedStateSync },
};
