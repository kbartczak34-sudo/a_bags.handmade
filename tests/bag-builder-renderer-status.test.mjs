import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";

const { outputText } = ts.transpileModule(readFileSync("app/bag-builder-renderer-status.tsx", "utf8"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});

function mount(dataset) {
  let subscribed;
  let read;
  let clicks = 0;
  let updates = 0;
  const jsx = (type, props) => ({ type, props });
  const context = {
    exports: {},
    require(name) {
      if (name === "react/jsx-runtime") return { jsx, jsxs: jsx };
      if (name === "react") return {
        useCallback: fn => fn,
        useSyncExternalStore(subscribe, getSnapshot) {
          subscribe(() => updates++);
          read = getSnapshot;
          return read();
        },
      };
      throw new Error(name);
    },
    MutationObserver: class {
      constructor(notify) { this.notify = notify; }
      observe(_stage, options) { subscribed = { options, notify: this.notify }; }
      disconnect() {}
    },
  };
  runInNewContext(outputText, context);
  const output = context.exports.default({ stage: { dataset }, onRetry: () => clicks++ });
  return { output, subscribed, read, clicks: () => clicks, updates: () => updates };
}

test("empty construction never advertises a failed product render", () => {
  const view = mount({ abagsFinal3d: "fallback", abagsFidelity3dError: "webgl-unavailable" });
  assert.equal(view.output, null);
  assert(view.subscribed.options.attributeFilter.includes("data-family"));
});

test("a raw renderer error during a model switch does not show a premature fallback", () => {
  const dataset = { family: "round", abagsFinal3d: "promoting", abagsFidelity3dError: "render-failed" };
  const view = mount(dataset);
  assert.equal(view.output, null);
  dataset.abagsFinal3d = "fallback";
  dataset.abagsFinal3dReason = "renderer-error:webgl-unavailable";
  view.subscribed.notify();
  assert.equal(view.updates(), 1);
  assert.equal(view.read(), "renderer-error:webgl-unavailable");
  dataset.abagsFinal3d = "ready";
  assert.equal(view.read(), "");
});

test("a real fallback for a selected model explains the interruption and keeps retry", () => {
  const view = mount({ family: "mini", abagsFinal3d: "fallback", abagsFinal3dReason: "context-lost" });
  assert.equal(view.output.type, "aside");
  const [notice, retry] = view.output.props.children;
  assert.match(notice.props.children[1].props.children, /Widok 3D został przerwany/);
  assert.equal(retry.type, "button");
  retry.props.onClick();
  assert.equal(view.clicks(), 1);
});
