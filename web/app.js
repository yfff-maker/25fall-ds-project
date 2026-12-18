import { Lab, TYPES, count, height, runDSL, huffmanCodes } from "./engine.js";

const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const lab = new Lab();
let type = "bst";
let frames = [];
let cursor = 0;
let timer = null;
let zoom = 1;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const notes = {
  insert: "插入时观察比较路径和节点位置变化。搜索树不接受重复值。",
  delete: "BST 使用中序后继处理双孩子节点；普通二叉树会删除匹配节点的整棵子树。",
  search: "从根节点开始比较，沿路径寻找目标。未找到时也会显示完整过程。",
  traverse: "选择遍历顺序，单步观察访问路径和输出序列。",
  push: "新元素压入栈顶，遵循后进先出（LIFO）原则。",
  pop: "仅移除栈顶元素，栈内其余元素保持原有顺序。",
  clear: "清空当前结构，之后可以重新创建。"
};
const insights = {
  arraylist: ["下标，让访问一步到位。", "顺序表的随机访问为 O(1)，但插入和删除需要移动后续元素，因此一般为 O(n)。", "连续存储 · 下标访问"],
  linkedlist: ["连接，比相邻更重要。", "节点不必在内存中相邻。通过指针连接，下标定位需要逐个访问；找到位置后，重连指针即可完成插入。", "数据域 → 指针域"],
  stack: ["最后到达，最先离开。", "栈只允许在栈顶操作。函数调用、括号匹配与撤销操作，都藏着这个简单而有用的规则。", "LIFO · 后进先出"],
  binarytree: ["同一棵树，不同的视角。", "前序先访问根，中序先访问左子树，后序最后访问根。换一种访问顺序，就能得到不同的节点序列。", "每个节点至多两个孩子"],
  bst: ["有序，是高效的开始。", "每次比较，都能排除一侧子树。平衡时查找为 O(log n)，退化成链时则为 O(n)。h 表示树的高度。", "左子树 < 根节点 < 右子树"],
  avl: ["在变化中，保持平衡。", "任一节点左右子树的高度差不超过 1。通过单旋或双旋恢复平衡，让查找和插入保持 O(log n)。", "平衡因子 ∈ {−1, 0, 1}"],
  huffman: ["越常出现，编码越短。", "反复合并权重最小的两个节点，得到最优前缀编码。这里用排序队列演示，优先保证每一步清晰可见。", "左分支 0 · 右分支 1"]
};
const operationOptions = {
  arraylist: [["insert", "插入元素"], ["delete", "按下标删除"], ["search", "查找元素"], ["clear", "清空结构"]],
  linkedlist: [["insert", "插入节点"], ["delete", "按下标删除"], ["search", "查找节点"], ["clear", "清空结构"]],
  stack: [["push", "Push · 入栈"], ["pop", "Pop · 出栈"], ["search", "查找元素"], ["clear", "清空结构"]],
  binarytree: [["insert", "插入孩子节点"], ["delete", "删除节点及子树"], ["search", "查找节点"], ["traverse", "遍历二叉树"], ["clear", "清空结构"]],
  bst: [["insert", "插入节点"], ["search", "查找节点"], ["delete", "删除节点"], ["traverse", "遍历二叉树"], ["clear", "清空结构"]],
  avl: [["insert", "插入与平衡"], ["search", "查找节点"], ["traverse", "遍历二叉树"], ["clear", "清空结构"]],
  huffman: [["clear", "清空结构"]]
};
function element(tag, attributes = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}
function feedback(message, error = false) {
  $("feedback").textContent = message;
  $("feedback").className = `feedback ${error ? "error" : "success"}`;
}
function log(message) {
  const item = document.createElement("li");
  const dot = document.createElement("span");
  dot.className = "log-dot";
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  const text = document.createElement("span");
  text.textContent = message;
  item.append(dot, time, text);
  $("activity-log").prepend(item);
  if ($("activity-log").children.length > 40) $("activity-log").lastElementChild.remove();
}
function pause() {
  clearTimeout(timer);
  timer = null;
  $("play").textContent = "▶";
  $("play").setAttribute("aria-label", "播放");
}
function schedule() {
  timer = setTimeout(() => {
    if (cursor >= frames.length - 1) { pause(); return; }
    cursor++;
    showFrame();
    schedule();
  }, Number($("speed").value));
}
function play() {
  if (!frames.length) return;
  if (timer !== null) { pause(); return; }
  if (cursor >= frames.length - 1) cursor = 0;
  showFrame();
  $("play").textContent = "Ⅱ";
  $("play").setAttribute("aria-label", "暂停");
  schedule();
}
function start(nextFrames, message) {
  pause();
  frames = nextFrames;
  cursor = 0;
  log(message);
  feedback(`${message}，可用底部控制器逐步回看。`);
  showFrame();
  if (reducedMotion.matches) { cursor = frames.length - 1; showFrame(); }
  else play();
}
function perform(action, args = {}) {
  try { start(lab.execute(type, action, args), `${TYPES[type].name} · ${action === "create" ? "创建结构" : operationOptions[type].find(option => option[0] === action)?.[1] || action}`); }
  catch (error) { feedback(error.message, true); }
}
function setupFields() {
  const action = $("operation").value;
  const indexed = ["arraylist", "linkedlist"].includes(type) && ["insert", "delete"].includes(action);
  const showValue = ["insert", "push", "search"].includes(action) || (action === "delete" && !indexed);
  $("value-field").hidden = !showValue;
  $("value").disabled = !showValue;
  $("index-field").hidden = !indexed;
  $("index").disabled = !indexed;
  $("parent-fields").hidden = !(type === "binarytree" && action === "insert");
  $("order-field").hidden = action !== "traverse";
  $("operation-note").textContent = notes[action];
}
function configure(nextType) {
  type = nextType;
  const config = TYPES[type];
  for (const button of $("structure-nav").querySelectorAll("button")) {
    const selected = button.dataset.type === type;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  $("breadcrumb-current").textContent = config.name;
  $("structure-icon").textContent = config.icon;
  $("structure-title").replaceChildren(document.createTextNode(config.name + " "));
  const en = document.createElement("span");
  en.textContent = config.en;
  $("structure-title").append(en);
  $("structure-description").textContent = config.description;
  $("canvas-label").textContent = config.en.toUpperCase();
  $("initial-values").value = config.sample;
  $("input-format").textContent = type === "huffman" ? "符号:权重，以逗号分隔" : "用逗号分隔数字";
  $("operation").replaceChildren(...operationOptions[type].map(([value, name]) => new Option(name, value)));
  $("insight-title").textContent = insights[type][0];
  $("insight-text").textContent = insights[type][1];
  $("structure-tip").textContent = insights[type][2];
  $("insight-tag").textContent = config.en.toUpperCase();
  setupFields();
}
function selectStructure(nextType) {
  pause();
  frames = [];
  cursor = 0;
  zoom = 1;
  configure(nextType);
  showFrame();
  $("feedback").textContent = "选择一个操作，开始你的探索。";
  $("feedback").className = "feedback";
}
function layout(state) {
  const nodes = [];
  const edges = [];
  if (["arraylist", "linkedlist", "stack"].includes(type)) {
    const stack = type === "stack";
    const n = state.items.length;
    const columns = stack ? 1 : Math.min(n, 8);
    const rows = stack ? n : Math.ceil(n / 8);
    state.items.forEach((node, i) => {
      const x = stack ? 410 : 70 + (i % 8) * 96;
      const y = stack ? 70 + (n - 1 - i) * 58 : 110 + Math.floor(i / 8) * 95;
      nodes.push({ ...node, x, y, rectangular: true, caption: stack ? (i === n - 1 ? "TOP" : `${i}`) : `[${i}]` });
      if (type === "linkedlist" && i > 0) edges.push({ from: nodes[i - 1], to: nodes[i], linear: true });
    });
    return { nodes, edges, width: Math.max(820, columns * 96 + 70), height: Math.max(380, rows * (stack ? 58 : 95) + 100) };
  }
  const roots = state.root ? [state.root] : state.items;
  const total = roots.reduce((sum, root) => sum + count(root), 0);
  const width = Math.max(820, total * 65 + 80);
  let slot = 0;
  const place = (node, depth) => {
    if (!node) return null;
    const left = place(node.left, depth + 1);
    const current = { ...node, x: 65 + slot++ * (width - 130) / Math.max(1, total - 1), y: 70 + depth * 92 };
    if (total === 1) current.x = width / 2;
    nodes.push(current);
    const right = place(node.right, depth + 1);
    for (const [child, label] of [[left, "0"], [right, "1"]]) {
      if (child) edges.push({ from: current, to: child, label: type === "huffman" ? label : "" });
    }
    return current;
  };
  roots.forEach(root => place(root, 0));
  return { nodes, edges, width, height: Math.max(380, ...nodes.map(node => node.y + 75)) };
}
function render(state, active) {
  const diagram = layout(state);
  const svg = $("diagram");
  svg.setAttribute("viewBox", `0 0 ${diagram.width} ${diagram.height}`);
  $("viewport").setAttribute("transform", `translate(${diagram.width / 2} ${diagram.height / 2}) scale(${zoom}) translate(${-diagram.width / 2} ${-diagram.height / 2})`);
  $("zoom-label").textContent = `${Math.round(zoom * 100)}%`;
  $("empty-state").hidden = diagram.nodes.length > 0;
  $("diagram").setAttribute("aria-label", `${TYPES[type].name}，${diagram.nodes.length} 个节点`);
  const currentIds = new Set(diagram.nodes.map(node => String(node.id)));
  for (const existing of [...$("nodes").children]) {
    if (currentIds.has(existing.dataset.id) || existing.dataset.exiting) continue;
    existing.dataset.exiting = "true";
    if (!reducedMotion.matches) {
      const animation = existing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-in-out" });
      animation.onfinish = () => existing.remove();
    } else existing.remove();
  }
  $("edges").replaceChildren();
  for (const edge of diagram.edges) {
    const { from, to } = edge;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const inset = edge.linear ? 33 : 25;
    $("edges").append(element("line", { x1: from.x + dx / length * inset, y1: from.y + dy / length * inset, x2: to.x - dx / length * inset, y2: to.y - dy / length * inset, class: "diagram-edge" }));
    if (edge.linear || edge.label) $("edges").append(element("text", { x: (from.x + to.x) / 2 + (edge.linear ? 0 : 7), y: (from.y + to.y) / 2 - 5, class: "edge-label" }, edge.linear ? "→" : edge.label));
  }
  diagram.nodes.forEach((node, index) => {
    let group = $("nodes").querySelector(`[data-id="${node.id}"]:not([data-exiting])`);
    const fresh = !group;
    if (!group) {
      group = element("g", { class: "diagram-node", "data-id": node.id });
      $("nodes").append(group);
    }
    group.classList.toggle("active", active.includes(node.id));
    group.style.transform = `translate(${node.x}px, ${node.y}px)`;
    const shape = node.rectangular ? element("rect", { x: -30, y: -21, width: 60, height: 42, rx: type === "stack" ? 7 : 6 }) : element("circle", { r: 24 });
    group.replaceChildren(shape, element("text", { class: `node-value${node.symbol ? " symbol-value" : ""}`, y: 1 }, node.symbol ? `${node.symbol}:${node.value}` : node.value));
    if (node.caption) group.append(element("text", { class: "node-caption", y: node.rectangular ? 34 : 40 }, node.caption));
    if (fresh && !reducedMotion.matches) group.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 330, delay: Math.min(index * 24, 180), fill: "backwards", easing: "ease-in-out" });
  });
  const linear = ["arraylist", "linkedlist", "stack"].includes(type);
  const n = linear ? state.items.length : state.root ? count(state.root) : diagram.nodes.length;
  $("stat-count").replaceChildren(document.createTextNode(`${n} `), Object.assign(document.createElement("small"), { textContent: "nodes" }));
  $("height-label").textContent = linear ? "存储方式" : "树的高度";
  $("stat-height").textContent = linear ? type === "stack" ? "LIFO" : type === "linkedlist" ? "指针" : "连续" : height(state.root);
  const action = $("operation").value;
  const randomAccessSearch = action === "search" && type === "stack";
  $("complexity-label").textContent = type === "huffman" ? "构建复杂度" : action === "traverse" ? "遍历复杂度" : action === "clear" ? "清空复杂度" : action === "search" ? "查找复杂度" : "操作复杂度";
  $("stat-complexity").textContent = type === "huffman" ? TYPES[type].complexity : action === "clear" ? "O(1)" : action === "traverse" || randomAccessSearch ? "O(n)" : TYPES[type].complexity;
  if (type === "huffman" && state.root) $("structure-tip").textContent = huffmanCodes(state.root).join("  ·  ");
}
function showFrame() {
  const frame = frames[cursor];
  if (frame && frame.type !== type) configure(frame.type);
  const state = frame ? frame.state : lab.states[type];
  render(state, frame?.active || []);
  $("timeline").max = String(Math.max(0, frames.length - 1));
  $("timeline").value = String(cursor);
  $("timeline").disabled = frames.length < 2;
  $("step-label").textContent = frames.length ? `${cursor + 1} / ${frames.length}` : "准备就绪";
  $("current-step").textContent = frame?.message || `${TYPES[type].name}示例已就绪，可以开始探索。`;
  $("rewind").disabled = cursor === 0;
  $("previous").disabled = cursor === 0;
  $("next").disabled = cursor >= frames.length - 1;
  $("play").disabled = frames.length < 2;
}
function sampleDSL() {
  if (type === "huffman") return `build huffman with ${TYPES[type].sample}`;
  if (type === "stack") return "create stack\npush 10 to stack\npush 20 to stack\npop from stack";
  if (type === "arraylist" || type === "linkedlist") return `create ${type} with ${TYPES[type].sample}\ninsert 25 at 1 in ${type}\ndelete at 0 from ${type}`;
  if (type === "binarytree") return `create binarytree with ${TYPES[type].sample}\ninsert 8 as left of 4 in binarytree`;
  return `create ${type} with ${TYPES[type].sample}\ninsert 45 in ${type}\nsearch 45 in ${type}`;
}
function switchTab(dsl) {
  $("manual-panel").hidden = dsl;
  $("dsl-panel").hidden = !dsl;
  for (const [id, selected] of [["manual-tab", !dsl], ["dsl-tab", dsl]]) {
    $(id).setAttribute("aria-selected", String(selected));
    $(id).tabIndex = selected ? 0 : -1;
  }
  if (dsl && !$("dsl-source").value) $("dsl-source").value = sampleDSL();
}

let lastGroup = "";
for (const [key, config] of Object.entries(TYPES)) {
  if (config.group !== lastGroup) {
    const heading = document.createElement("p");
    heading.className = "nav-group";
    heading.textContent = config.group;
    $("structure-nav").append(heading);
    lastGroup = config.group;
  }
  const button = document.createElement("button");
  button.className = "nav-item";
  button.dataset.type = key;
  const icon = document.createElement("span");
  icon.className = "nav-icon";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = config.icon;
  button.append(icon, document.createTextNode(config.name));
  button.addEventListener("click", () => selectStructure(key));
  $("structure-nav").append(button);
  lab.execute(key, "create", { text: config.sample });
}
$("create-form").addEventListener("submit", event => { event.preventDefault(); perform("create", { text: $("initial-values").value }); });
$("operation-form").addEventListener("submit", event => {
  event.preventDefault();
  perform($("operation").value, { value: $("value").value, index: $("index").value, parent: $("parent").value, side: $("side").value, order: $("order").value });
});
$("operation").addEventListener("change", () => { setupFields(); showFrame(); });
$("reset-example").addEventListener("click", () => { $("initial-values").value = TYPES[type].sample; perform("create", { text: TYPES[type].sample }); });
$("manual-tab").addEventListener("click", () => switchTab(false));
$("dsl-tab").addEventListener("click", () => switchTab(true));
for (const id of ["manual-tab", "dsl-tab"]) $(id).addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const dsl = event.key === "End" || (event.key !== "Home" && id === "manual-tab");
  switchTab(dsl);
  $(dsl ? "dsl-tab" : "manual-tab").focus();
});
$("load-dsl").addEventListener("click", () => { $("dsl-source").value = sampleDSL(); });
$("run-dsl").addEventListener("click", () => {
  try { start(runDSL(lab, $("dsl-source").value), "DSL 脚本执行成功"); }
  catch (error) { feedback(error.message, true); }
});
$("play").addEventListener("click", play);
for (const [id, delta] of [["previous", -1], ["next", 1]]) $(id).addEventListener("click", () => {
  pause();
  cursor = Math.max(0, Math.min(frames.length - 1, cursor + delta));
  showFrame();
});
$("rewind").addEventListener("click", () => { pause(); cursor = 0; showFrame(); });
$("timeline").addEventListener("input", () => { pause(); cursor = Number($("timeline").value); showFrame(); });
$("speed").addEventListener("change", () => { if (timer !== null) { clearTimeout(timer); schedule(); } });
for (const [id, delta] of [["zoom-in", .1], ["zoom-out", -.1], ["fit", 0]]) $(id).addEventListener("click", () => {
  zoom = delta ? Math.max(.5, Math.min(1.8, zoom + delta)) : 1;
  showFrame();
});
$("clear-log").addEventListener("click", () => $("activity-log").replaceChildren());
for (const id of ["guide-open", "help-open"]) $(id).addEventListener("click", () => $("guide").showModal());
for (const id of ["guide-close", "guide-start"]) $(id).addEventListener("click", () => $("guide").close());
selectStructure("bst");
log("已加载二叉搜索树示例 · 7 个节点");
