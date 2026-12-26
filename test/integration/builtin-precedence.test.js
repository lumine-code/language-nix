const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Nix builtin scope precedence", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-nix");
    editor = await lumine.workspace.open("builtin-scopes.nix");
  });

  afterEach(() => editor.destroy());

  it("preserves builtin captures without adding an ordinary variable scope over them", async () => {
    editor.setText("[ builtins true (map (x: x) [1]) ordinary ]\n");
    assert.equal(await editor.whenGrammarSettled(), true);
    const scopes = (name) =>
      editor
        .scopeDescriptorForBufferPosition([0, editor.lineTextForBufferRow(0).indexOf(name)])
        .getScopesArray();
    for (const name of ["builtins", "true"]) {
      assert.ok(scopes(name).includes("variable.language.nix"));
      assert.ok(!scopes(name).includes("variable.other.nix"));
    }
    assert.ok(scopes("map").includes("support.function.builtin.nix"));
    assert.ok(!scopes("map").includes("variable.other.nix"));
    assert.ok(scopes("ordinary").includes("variable.other.nix"));
  });
});
