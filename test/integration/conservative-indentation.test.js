const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("Conservative nix indentation", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-nix");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.nix"));
    editor.update({ tabLength: 4, softTabs: true });
    await editor.whenGrammarSettled();
  });

  afterEach(() => editor?.destroy());

  for (const [name, source, row, columns] of [
    ["an open list", "{ values = [\n]; }", 0, 4],
    ["a complete expression", "{ values = [ 1 2 ]; }", 0, 0],
    ["interpolation in an open list", '{ values = [ "${value}"\n]; }', 0, 4],
    ["a literal", '"([{"', 0, 0],
    ["a comment", "# ([{", 0, 0],
    ["a nested body", "{ values = [\n    1\n]; }", 1, 4],
  ]) {
    it(`keeps the intended level after ${name}`, async () => {
      editor.setText(source);
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([row, Infinity]);
      editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(row + 1), " ".repeat(columns));
      assert.equal(editor.getCursorBufferPosition().column, columns);
    });
  }

  it("dedents a closing delimiter only when it is typed at the start of a row", async () => {
    editor.setText("[" + "\n    ");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([1, Infinity]);
    editor.insertText("]", { autoIndent: true, autoDecreaseIndent: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(1), "]");
  });

  it("preserves multiline literal contents during explicit reindent", async () => {
    const source = "''first\n\tkeep this tab\n  keep these spaces\n''\n";
    editor.setText(source);
    await editor.whenGrammarSettled();
    editor.getBuffer().clearUndoStack();
    editor.autoIndentBufferRows(0, editor.getLastBufferRow() - 1);
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), source);
    editor.autoIndentBufferRows(0, editor.getLastBufferRow() - 1);
    assert.equal(editor.getText(), source);
  });

  it("does not indent recovered delimiters in unfinished quoted strings", async () => {
    for (const source of [
      '"{',
      '"text [',
      '"(',
      "''{",
      '"price $10 {',
      '"${value} {',
      '"raw ${[1]} {',
    ]) {
      editor.setText(source);
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([0, Infinity]);
      editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(1), "", source);
    }
  });

  it("retains the inherited margin inside an unfinished quoted attribute value", async () => {
    editor.setText('{\n    value = "{');
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([1, Infinity]);
    editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(2), "    ");
  });

  it("still indents real unfinished containers around quotes and interpolation", async () => {
    for (const source of ["[", "(", "{", '"complete" + [', '"${[', '{\n    value = "{']) {
      editor.setText(source);
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([0, Infinity]);
      editor.insertText("\n", { autoIndent: true, autoIndentNewline: true });
      await editor.whenGrammarSettled();
      assert.equal(editor.lineTextForBufferRow(1), "    ", source);
    }
  });
});
