const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Nix shell literal injections", () => {
  let editor;
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-shellscript");
    await lumine.packages.activatePackage("language-nix");
    editor = await lumine.workspace.open("shell.nix");
  });
  afterEach(() => editor.destroy());

  it("recognizes phases, hooks and standard shell writers without ordinary values", async () => {
    editor.setText(`{
  buildPhase = ''echo phase'';
  preBuild = ''echo hook'';
  customScript = ''echo script'';
  ordinary = ''ordinary text'';
  writer = pkgs.writeShellScript "demo" ''echo writer'';
  command = pkgs.runCommand "demo" {} ''echo command'';
  app = pkgs.writeShellApplication { name = "demo"; text = ''echo app''; };
}`);
    assert.equal(await editor.whenGrammarSettled(), true);
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    for (const row of [1, 2, 3, 5, 6, 7]) {
      const col = editor.lineTextForBufferRow(row).indexOf("echo");
      assert.ok(
        editor
          .scopeDescriptorForBufferPosition([row, col])
          .getScopesArray()
          .includes("source.shell"),
      );
    }
    assert.ok(
      !editor.scopeDescriptorForBufferPosition([4, 18]).getScopesArray().includes("source.shell"),
    );
  });

  it("leaves interpolated Nix expressions outside shell content", async () => {
    editor.setText("{ buildPhase = ''echo ${name}''; }");
    assert.equal(await editor.whenGrammarSettled(), true);
    const line = editor.getText();
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([0, line.indexOf("echo")])
        .getScopesArray()
        .includes("source.shell"),
    );
    assert.ok(
      !editor
        .scopeDescriptorForBufferPosition([0, line.indexOf("name")])
        .getScopesArray()
        .includes("source.shell"),
    );
  });
});
