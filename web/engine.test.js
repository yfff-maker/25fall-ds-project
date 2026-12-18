import test from "node:test";
import assert from "node:assert/strict";
import { Lab, traverse, height, count, huffmanCodes, parseDSL, runDSL } from "./engine.js";

const orderedValues = root => traverse(root).map(node => node.value);

test("BST inserts, records comparison snapshots, searches and deletes a two-child root", () => {
  const lab = new Lab();
  lab.execute("bst", "create", { text: "50,30,70,20,40,60,80,65" });
  const frames = lab.execute("bst", "insert", { value: 45 });
  assert.equal(count(frames[0].state.root), 8);
  assert.equal(count(frames.at(-1).state.root), 9);
  assert.ok(frames.some(frame => frame.message.includes("比较") && frame.active.length));
  assert.match(lab.execute("bst", "search", { value: 65 }).at(-1).message, /找到 65/);
  assert.match(lab.execute("bst", "search", { value: 99 }).at(-1).message, /未找到 99/);
  lab.execute("bst", "delete", { value: 50 });
  assert.deepEqual(orderedValues(lab.states.bst.root), [20, 30, 40, 45, 60, 65, 70, 80]);
  assert.equal(lab.states.bst.root.value, 60);
  lab.execute("bst", "delete", { value: 70 });
  lab.execute("bst", "delete", { value: 80 });
  assert.deepEqual(orderedValues(lab.states.bst.root), [20, 30, 40, 45, 60, 65]);
});

test("AVL handles all four rotations and stays balanced after successive insertions", () => {
  for (const text of ["30,20,10", "10,20,30", "30,10,20", "10,30,20"]) {
    const lab = new Lab();
    const frames = lab.execute("avl", "create", { text });
    assert.equal(lab.states.avl.root.value, 20);
    assert.ok(frames.some(frame => frame.message.includes("旋转")));
  }
  const lab = new Lab();
  lab.execute("avl", "create", { text: Array.from({ length: 31 }, (_, i) => i + 1).join(",") });
  for (const node of traverse(lab.states.avl.root)) {
    assert.ok(Math.abs(height(node.left) - height(node.right)) <= 1);
  }
  assert.equal(height(lab.states.avl.root), 5);
});

test("linear structures validate indices, preserve ordering and enforce LIFO", () => {
  const lab = new Lab();
  for (const type of ["arraylist", "linkedlist"]) {
    lab.execute(type, "create", { text: "10,20,30" });
    lab.execute(type, "insert", { value: -5, index: 1 });
    lab.execute(type, "delete", { index: 2 });
    assert.deepEqual(lab.states[type].items.map(node => node.value), [10, -5, 30]);
    assert.throws(() => lab.execute(type, "delete", { index: 3 }), /超出范围/);
    assert.throws(() => lab.execute(type, "insert", { value: 5, index: 1.5 }), /下标/);
    assert.equal(lab.states[type].items.length, 3);
  }
  lab.execute("stack", "push", { value: 10 });
  lab.execute("stack", "push", { value: 20 });
  const frames = lab.execute("stack", "pop");
  assert.equal(frames[1].state.items.at(-1).value, 20);
  assert.equal(lab.states.stack.items.at(-1).value, 10);
  lab.execute("stack", "pop");
  assert.throws(() => lab.execute("stack", "pop"), /结构为空/);
});

test("binary tree uses level order, traverses in three orders and removes a subtree", () => {
  const lab = new Lab();
  lab.execute("binarytree", "create", { text: "1,2,3,4,5,6,7" });
  lab.execute("binarytree", "insert", { value: 8, parent: 4, side: "left" });
  assert.equal(lab.states.binarytree.root.left.left.left.value, 8);
  for (const [order, expected] of [
    ["preorder", [1, 2, 4, 8, 5, 3, 6, 7]],
    ["inorder", [8, 4, 2, 5, 1, 6, 3, 7]],
    ["postorder", [8, 4, 5, 2, 6, 7, 3, 1]]
  ]) {
    const frames = lab.execute("binarytree", "traverse", { order });
    assert.equal(frames.at(-1).active.length, 8);
    assert.ok(frames.at(-1).message.endsWith(expected.join(" → ")));
  }
  assert.throws(() => lab.execute("binarytree", "insert", { value: 9, parent: 4, side: "left" }), /已有/);
  lab.execute("binarytree", "delete", { value: 2 });
  assert.deepEqual(orderedValues(lab.states.binarytree.root), [1, 6, 3, 7]);
});

test("Huffman merge snapshots lead to prefix-free codes and the correct total weight", () => {
  const lab = new Lab();
  const frames = lab.execute("huffman", "create", { text: "a:5,b:9,c:12,d:13,e:16,f:45" });
  assert.equal(lab.states.huffman.root.value, 100);
  assert.equal(count(lab.states.huffman.root), 11);
  assert.equal(frames.filter(frame => frame.message.startsWith("合并")).length, 5);
  const codes = huffmanCodes(lab.states.huffman.root).map(pair => pair.split(": ")[1]);
  for (let i = 0; i < codes.length; i++) {
    for (let j = 0; j < codes.length; j++) if (i !== j) assert.ok(!codes[i].startsWith(codes[j]));
  }
  assert.deepEqual(huffmanCodes(lab.states.huffman.root).find(code => code.startsWith("f:")), "f: 0");
  lab.execute("huffman", "create", { text: "x:1" });
  assert.deepEqual(huffmanCodes(lab.states.huffman.root), ["x: 0"]);
  for (const text of ["a:0", "a:-1", "a:2,a:3", "a:no", "a:1:2"]) {
    assert.throws(() => lab.execute("huffman", "create", { text }));
    assert.equal(lab.states.huffman.root.symbol, "x");
  }
});

test("invalid inputs do not mutate a structure and size limits are enforced", () => {
  const lab = new Lab();
  lab.execute("bst", "create", { text: "2,1,3" });
  const before = structuredClone(lab.states.bst);
  for (const text of ["1,1", "1,no", "1,,2"]) assert.throws(() => lab.execute("bst", "create", { text }));
  assert.throws(() => lab.execute("bst", "insert", { value: 2 }), /已存在/);
  assert.throws(() => lab.execute("bst", "insert", { value: "" }), /有效数字/);
  assert.deepEqual(lab.states.bst, before);
  lab.execute("arraylist", "create", { text: Array.from({ length: 31 }, (_, i) => i).join(",") });
  assert.throws(() => lab.execute("arraylist", "insert", { value: 32, index: 0 }), /上限/);
  assert.throws(() => lab.execute("arraylist", "create", { text: Array.from({ length: 32 }, (_, i) => i).join(",") }), /最多/);
});

test("DSL supports mixed structures, case-insensitive keywords and comments", () => {
  const lab = new Lab();
  const frames = runDSL(lab, `# demo
CREATE ARRAYLIST WITH 1,2,3 # comment
insert 4 at 1 in arraylist
delete at 0 from arraylist
create linkedlist with 10,20
insert 15 at 1 in linkedlist
create stack
push 5 to stack
pop from stack
build binarytree with 1,2,3
insert 4 as left of 2 in binarytree
delete 3 from binarytree
build bst with 5,3,7
insert 6 in bst
search 6 in bst
delete 3 from bst
create avl with 3,2,1
clear avl
build huffman with a:2,b:3`);
  assert.deepEqual(lab.states.arraylist.items.map(node => node.value), [4, 2, 3]);
  assert.deepEqual(lab.states.linkedlist.items.map(node => node.value), [10, 15, 20]);
  assert.equal(lab.states.stack.items.length, 0);
  assert.equal(lab.states.binarytree.root.left.left.value, 4);
  assert.equal(lab.states.binarytree.root.right, null);
  assert.equal(lab.states.avl.root, null);
  assert.equal(lab.states.huffman.root.value, 5);
  assert.ok(frames.some(frame => frame.type === "bst"));
  assert.equal(frames.at(-1).type, "huffman");
});

test("DSL reports exact error lines and rolls back an entire failed script", () => {
  const lab = new Lab();
  lab.execute("bst", "create", { text: "50,30,70" });
  const before = structuredClone(lab.states);
  const serial = lab.serial;
  assert.throws(() => runDSL(lab, "create stack\npush 5 to stack\ninsert 50 in bst"), /第 3 行.*已存在/);
  assert.deepEqual(lab.states, before);
  assert.equal(lab.serial, serial);
  assert.throws(() => parseDSL("# comment\n\nunknown command"), /第 3 行/);
  assert.throws(() => parseDSL("# empty"), /先输入/);
});
