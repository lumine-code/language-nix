const { describe, beforeEach, afterEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("language-nix editing defaults", () => {
  let editor;
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-source");
    await lumine.packages.activatePackage("language-nix");
    await lumine.packages.activatePackage("bracket-matcher");
    editor = await lumine.workspace.open();
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.nix"));
    editor.setText("{ foo-bar = 1; }");
    await editor.whenGrammarSettled();
  });
  afterEach(() => editor?.destroy());

  it("uses the correct comment operation in source.nix", async () => {
    editor.setGrammar(lumine.grammars.grammarForScopeName("source.nix"));
    editor.setText("{ foo-bar = 1; }");
    await editor.whenGrammarSettled();
    await editor.toggleLineCommentsForBufferRows(0, editor.getLastBufferRow());
    await editor.whenGrammarSettled();
    assert.equal(editor.lineTextForBufferRow(0), "# { foo-bar = 1; }");
    await editor.toggleLineCommentsForBufferRows(0, editor.getLastBufferRow());
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "{ foo-bar = 1; }");
  });

  it("provides real block delimiters to snippet and comment consumers", async () => {
    const delimiters = await editor.getCommentDelimitersForBufferPosition([0, 0]);
    assert.deepEqual(delimiters.block, ["/*", "*/"]);
    assert.equal(delimiters.line, "#");
  });

  it("selects a complete language identifier without including adjacent syntax", () => {
    const index = editor.getText().indexOf("foo-bar");
    editor.setCursorBufferPosition(editor.getBuffer().positionForCharacterIndex(index + 2));
    editor.selectWordsContainingCursors();
    assert.equal(editor.getSelectedText(), "foo-bar");
  });
  it("keeps explicit user word-boundary overrides", () => {
    const options = { scopeSelector: ".source.nix" };
    try {
      lumine.config.set("editor.nonWordCharacters", "-", options);
      const index = editor.getText().indexOf("foo-bar");
      editor.setCursorBufferPosition(editor.getBuffer().positionForCharacterIndex(index + 2));
      editor.selectWordsContainingCursors();
      assert.notEqual(editor.getSelectedText(), "foo-bar");
    } finally {
      lumine.config.unset("editor.nonWordCharacters", options);
    }
  });

  it("does not insert a second apostrophe for an operator or unpaired token", async () => {
    editor.setText("");
    await editor.whenGrammarSettled();
    editor.setCursorBufferPosition([0, Infinity]);
    await editor.insertText("'");
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "'");
  });
  it("still pairs a clear opening parenthesis and honors user quote pairs", async () => {
    editor.setText("");
    await editor.whenGrammarSettled();
    await editor.insertText("(");
    await editor.whenGrammarSettled();
    assert.equal(editor.getText(), "()");
    const options = { scopeSelector: ".source.nix" };
    try {
      lumine.config.set("bracket-matcher.autocompleteCharacters", ["''"], options);
      lumine.config.set("bracket-matcher.autocompleteDisabledCharacters", [], options);
      editor.setText("");
      await editor.whenGrammarSettled();
      editor.setCursorBufferPosition([0, 0]);
      await editor.insertText("'");
      await editor.whenGrammarSettled();
      assert.equal(editor.getText(), "''");
    } finally {
      lumine.config.unset("bracket-matcher.autocompleteCharacters", options);
      lumine.config.unset("bracket-matcher.autocompleteDisabledCharacters", options);
    }
  });
});
