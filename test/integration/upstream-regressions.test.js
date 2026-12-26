const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Nix upstream builtin classification", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-nix");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.nix"));
  });

  afterEach(() => editor?.destroy());

  it("keeps attributes named like builtins in their member scopes", async () => {
    editor.setText("{ map = 1; builtins = 2; }\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const mapScopes = editor.scopeDescriptorForBufferPosition([0, 3]).getScopesArray();
    const builtinScopes = editor.scopeDescriptorForBufferPosition([0, 12]).getScopesArray();
    assert.ok(mapScopes.includes("variable.other.member.nix"));
    assert.ok(!mapScopes.includes("support.function.builtin.nix"));
    assert.ok(builtinScopes.includes("variable.other.member.nix"));
    assert.ok(!builtinScopes.includes("variable.language.nix"));
  });

  it("classifies an applied builtin function from its call position", async () => {
    editor.setText("map (x: x) [1]\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, 1])
        .getScopesArray()
        .includes("support.function.builtin.nix"),
    );
  });
});
