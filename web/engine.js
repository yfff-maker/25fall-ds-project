export const TYPES = {
  arraylist: { name: "顺序表", en: "Array List", icon: "▤", group: "线性结构", complexity: "O(n)", description: "连续存储，有序探索。通过下标直接访问每一个元素。", sample: "12, 24, 36, 48, 60" },
  linkedlist: { name: "链表", en: "Linked List", icon: "⇢", group: "线性结构", complexity: "O(n)", description: "沿着指针，连接离散的节点。观察插入与删除时的指针变化。", sample: "10, 20, 30, 40, 50" },
  stack: { name: "栈", en: "Stack", icon: "▱", group: "线性结构", complexity: "O(1)", description: "后进先出。让每一次入栈和出栈，都变得清晰可见。", sample: "10, 20, 30, 40" },
  binarytree: { name: "二叉树", en: "Binary Tree", icon: "⑂", group: "树形结构", complexity: "O(n)", description: "从根节点出发，理解层次关系，探索三种深度优先遍历。", sample: "1, 2, 3, 4, 5, 6, 7" },
  bst: { name: "二叉搜索树", en: "Binary Search Tree", icon: "⑂", group: "树形结构", complexity: "O(h)", description: "左小右大，有序生长。一步步看懂数据的插入、查找与删除。", sample: "50, 30, 70, 20, 40, 60, 80" },
  avl: { name: "AVL 平衡树", en: "AVL Tree", icon: "♧", group: "树形结构", complexity: "O(log n)", description: "在每一次插入后重获平衡，探索旋转如何保持树的高效。", sample: "30, 20, 40, 10, 25, 35, 50" },
  huffman: { name: "哈夫曼树", en: "Huffman Tree", icon: "⋔", group: "树形结构", complexity: "O(n² log n)", description: "从最小的权重开始合并，构建一棵最优前缀编码树。", sample: "a:5, b:9, c:12, d:13, e:16, f:45" }
};

const clone = value => structuredClone(value);
export const height = node => node ? 1 + Math.max(height(node.left), height(node.right)) : 0;
export const count = node => node ? 1 + count(node.left) + count(node.right) : 0;
export function traverse(node, order = "inorder", result = []) {
  if (!node) return result;
  if (order === "preorder") result.push(node);
  traverse(node.left, order, result);
  if (order === "inorder") result.push(node);
  traverse(node.right, order, result);
  if (order === "postorder") result.push(node);
  return result;
}

function number(text) {
  if (String(text).trim() === "" || !Number.isFinite(Number(text))) throw new Error("请输入有效数字。");
  return Number(text);
}
function values(text) {
  const result = text.split(/[,，]/).map(number);
  if (result.length > 31) throw new Error("单个结构最多支持 31 个元素，以保证演示清晰。");
  return result;
}
function rotateRight(root) {
  const next = root.left;
  root.left = next.right;
  next.right = root;
  return next;
}
function rotateLeft(root) {
  const next = root.right;
  root.right = next.left;
  next.left = root;
  return next;
}

export class Lab {
  constructor() {
    this.serial = 0;
    this.states = Object.fromEntries(Object.keys(TYPES).map(type => [type, { items: [], root: null }]));
  }
  node(value, extra = {}) { return { id: ++this.serial, value, left: null, right: null, ...extra }; }
  execute(type, action, args = {}) {
    if (!TYPES[type]) throw new Error("未知的数据结构。");
    const state = clone(this.states[type]);
    const frames = [];
    const emit = (message, active = []) => frames.push({ type, state: clone(state), message, active: [...active] });
    const isLinear = ["arraylist", "linkedlist", "stack"].includes(type);
    const size = () => isLinear ? state.items.length : count(state.root);
    const ordered = type === "bst" || type === "avl";
    const find = value => traverse(state.root).find(node => node.value === value);
    const insert = (root, value) => {
      if (!root) return this.node(value);
      emit(`比较 ${value} 与 ${root.value}，${value < root.value ? "向左" : "向右"}查找插入位置`, [root.id]);
      if (value === root.value) throw new Error(`值 ${value} 已存在，搜索树不插入重复值。`);
      const side = value < root.value ? "left" : "right";
      root[side] = insert(root[side], value);
      if (type !== "avl") return root;
      const balance = height(root.left) - height(root.right);
      if (balance > 1) {
        emit(`节点 ${root.value} 左侧过高，执行${value > root.left.value ? "左右双" : "右"}旋转`, [root.id]);
        if (value > root.left.value) root.left = rotateLeft(root.left);
        return rotateRight(root);
      }
      if (balance < -1) {
        emit(`节点 ${root.value} 右侧过高，执行${value < root.right.value ? "右左双" : "左"}旋转`, [root.id]);
        if (value < root.right.value) root.right = rotateRight(root.right);
        return rotateLeft(root);
      }
      return root;
    };
    emit("操作开始");
    if (action === "clear") {
      state.items = [];
      state.root = null;
      emit("结构已清空");
    } else if (action === "create") {
      state.items = [];
      state.root = null;
      emit("准备构建新结构");
      if (type === "huffman") {
        const symbols = new Set();
        const queue = String(args.text).split(/[,，]/).map(pair => {
          const parts = pair.trim().split(":");
          if (parts.length !== 2 || !parts[0].trim()) throw new Error("频率格式应为 a:5, b:9，权重必须大于 0。");
          const symbol = parts[0].trim();
          const weight = number(parts[1]);
          if (weight <= 0 || symbols.has(symbol) || symbol.length > 8) throw new Error("符号须唯一且不超过 8 个字符，权重必须大于 0。");
          symbols.add(symbol);
          return this.node(weight, { symbol });
        });
        if (queue.length > 16) throw new Error("哈夫曼树最多支持 16 个符号。");
        state.items = queue;
        emit("将所有符号按权重放入待合并队列");
        while (queue.length > 1) {
          queue.sort((a, b) => a.value - b.value || a.id - b.id);
          const [left, right] = queue.splice(0, 2);
          emit(`选择最小权重 ${left.value} 和 ${right.value}`, [left.id, right.id]);
          const parent = this.node(left.value + right.value, { left, right });
          queue.push(parent);
          state.items = [...queue];
          emit(`合并为 ${parent.value}，放回队列`, [parent.id]);
        }
        state.root = queue[0];
        state.items = [];
        emit("哈夫曼树构建完成：左分支为 0，右分支为 1");
      } else {
        const input = args.text?.trim() ? values(args.text) : [];
        if (ordered && new Set(input).size !== input.length) throw new Error("搜索树的初始值不能重复。");
        for (const value of input) {
          if (isLinear) state.items.push(this.node(value));
          else if (ordered) state.root = insert(state.root, value);
          else {
            const node = this.node(value);
            if (!state.root) state.root = node;
            else {
              const queue = [state.root];
              while (queue.length) {
                const parent = queue.shift();
                if (!parent.left) { parent.left = node; break; }
                if (!parent.right) { parent.right = node; break; }
                queue.push(parent.left, parent.right);
              }
            }
          }
          emit(`添加 ${value}`, isLinear ? [state.items.at(-1).id] : [find(value).id]);
        }
        emit(`构建完成，共 ${size()} 个节点`);
      }
    } else if (action === "traverse") {
      if (isLinear || type === "huffman") throw new Error("请选择二叉树、BST 或 AVL 进行遍历。");
      if (!state.root) throw new Error("结构为空，请先创建。");
      if (!["preorder", "inorder", "postorder"].includes(args.order)) throw new Error("未知的遍历顺序。");
      const visited = [];
      const sequence = [];
      for (const node of traverse(state.root, args.order)) {
        visited.push(node.id);
        sequence.push(node.value);
        emit(`遍历序列：${sequence.join(" → ")}`, visited);
      }
    } else if (action === "insert" || action === "push") {
      if (size() >= 31) throw new Error("已达到 31 个元素的演示上限。");
      const value = number(args.value);
      if (isLinear) {
        const index = type === "stack" ? state.items.length : number(args.index);
        if (!Number.isInteger(index) || index < 0 || index > state.items.length) throw new Error("插入下标必须在 0 到长度之间。");
        state.items.splice(index, 0, this.node(value));
        emit(`将 ${value} ${type === "stack" ? "压入栈顶" : `插入下标 ${index}`}`, [state.items[index].id]);
      } else if (ordered) {
        state.root = insert(state.root, value);
        emit(`插入 ${value} 完成`, [find(value).id]);
      } else if (type === "binarytree") {
        if (!state.root) state.root = this.node(value);
        else {
          const parent = find(number(args.parent));
          if (!parent) throw new Error("未找到父节点。");
          if (!["left", "right"].includes(args.side)) throw new Error("请选择左孩子或右孩子。");
          if (parent[args.side]) throw new Error("该位置已有孩子节点。");
          parent[args.side] = this.node(value);
        }
        emit(`插入 ${value} 完成`, [find(value).id]);
      } else throw new Error("哈夫曼树请使用频率表重新构建。");
    } else if (action === "search") {
      const value = number(args.value);
      let found;
      if (ordered) {
        let current = state.root;
        while (current) {
          emit(`比较目标 ${value} 与节点 ${current.value}`, [current.id]);
          if (value === current.value) { found = current; break; }
          current = value < current.value ? current.left : current.right;
        }
      } else {
        for (const node of isLinear ? state.items : traverse(state.root, "preorder")) {
          emit(`检查节点 ${node.value}`, [node.id]);
          if (node.value === value) { found = node; break; }
        }
      }
      emit(found ? `找到 ${value}` : `未找到 ${value}`, found ? [found.id] : []);
    } else if (action === "delete" || action === "pop") {
      if (!size()) throw new Error("结构为空，无法删除。");
      if (isLinear) {
        const index = type === "stack" ? state.items.length - 1 : number(args.index);
        if (!Number.isInteger(index) || index < 0 || index >= state.items.length) throw new Error("删除下标超出范围。");
        emit(`移除 ${state.items[index].value}`, [state.items[index].id]);
        state.items.splice(index, 1);
      } else {
        if (type === "avl" || type === "huffman") throw new Error("此结构请使用清空或重新构建。");
        const value = number(args.value);
        if (!find(value)) throw new Error(`未找到 ${value}，无法删除。`);
        const remove = root => {
          if (!root) return null;
          if (root.value === value) {
            emit(`找到待删除节点 ${value}`, [root.id]);
            if (!ordered) return null;
            if (!root.left) return root.right;
            if (!root.right) return root.left;
            let successor = root.right;
            let parent = root;
            while (successor.left) { parent = successor; successor = successor.left; }
            emit(`用中序后继 ${successor.value} 替换 ${value}`, [root.id, successor.id]);
            root.value = successor.value;
            if (parent === root) root.right = successor.right;
            else parent.left = successor.right;
          } else {
            root.left = remove(root.left);
            root.right = remove(root.right);
          }
          return root;
        };
        state.root = remove(state.root);
      }
      emit("删除完成");
    } else throw new Error("不支持的操作。");
    this.states[type] = state;
    return frames;
  }
}

export function parseDSL(source) {
  const commands = [];
  for (const [index, raw] of source.split(/\r?\n/).entries()) {
    const line = raw.split("#")[0].trim();
    if (!line) continue;
    let m;
    let command;
    if ((m = /^(?:create|build)\s+(arraylist|linkedlist|stack|binarytree|bst|avl|huffman)(?:\s+with\s+(.+))?$/i.exec(line)))
      command = { type: m[1].toLowerCase(), action: "create", args: { text: m[2] || "" } };
    else if ((m = /^insert\s+(\S+)\s+at\s+(\d+)\s+in\s+(arraylist|linkedlist)$/i.exec(line)))
      command = { type: m[3].toLowerCase(), action: "insert", args: { value: m[1], index: m[2] } };
    else if ((m = /^delete\s+at\s+(\d+)\s+from\s+(arraylist|linkedlist)$/i.exec(line)))
      command = { type: m[2].toLowerCase(), action: "delete", args: { index: m[1] } };
    else if ((m = /^push\s+(\S+)\s+to\s+stack$/i.exec(line)))
      command = { type: "stack", action: "push", args: { value: m[1] } };
    else if (/^pop\s+from\s+stack$/i.test(line))
      command = { type: "stack", action: "pop", args: {} };
    else if ((m = /^(insert|search|delete)\s+(\S+)\s+(?:in|from)\s+(bst|avl)$/i.exec(line)))
      command = { type: m[3].toLowerCase(), action: m[1].toLowerCase(), args: { value: m[2] } };
    else if ((m = /^insert\s+(\S+)\s+as\s+(left|right)\s+of\s+(\S+)\s+in\s+binarytree$/i.exec(line)))
      command = { type: "binarytree", action: "insert", args: { value: m[1], side: m[2].toLowerCase(), parent: m[3] } };
    else if ((m = /^delete\s+(\S+)\s+from\s+binarytree$/i.exec(line)))
      command = { type: "binarytree", action: "delete", args: { value: m[1] } };
    else if ((m = /^clear\s+(arraylist|linkedlist|stack|binarytree|bst|avl|huffman)$/i.exec(line)))
      command = { type: m[1].toLowerCase(), action: "clear", args: {} };
    else throw new Error(`第 ${index + 1} 行：无法识别命令「${line}」。`);
    command.line = index + 1;
    commands.push(command);
  }
  if (!commands.length) throw new Error("请先输入 DSL 命令。");
  return commands;
}

export function runDSL(lab, source) {
  const commands = parseDSL(source);
  const draft = new Lab();
  draft.states = clone(lab.states);
  draft.serial = lab.serial;
  const frames = [];
  for (const command of commands) {
    try { frames.push(...draft.execute(command.type, command.action, command.args)); }
    catch (error) { throw new Error(`第 ${command.line} 行：${error.message}`); }
  }
  lab.states = draft.states;
  lab.serial = draft.serial;
  return frames;
}

export function huffmanCodes(root, prefix = "", result = []) {
  if (!root) return result;
  if (root.symbol) result.push(`${root.symbol}: ${prefix || "0"}`);
  huffmanCodes(root.left, prefix + "0", result);
  huffmanCodes(root.right, prefix + "1", result);
  return result;
}
