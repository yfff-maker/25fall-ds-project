# 数据结构可视化模拟器 (PyQt5)

## 交互网页版 · Structure Lab

新增 `web/` 静态网页版，保留原 PyQt5 桌面应用不变。无需安装前端依赖或配置 API 密钥。

- 七种结构：顺序表、链表、栈、二叉树、BST、AVL、哈夫曼树。
- 支持创建、适用的插入/删除/查找、树遍历、AVL 插入旋转和哈夫曼编码展示。
- 分步快照、播放/暂停、前后单步、进度拖动、速度调整和画布缩放。
- DSL 支持下文的常用命令，错误包含行号；脚本失败不会部分修改数据。
- 支持移动端与减少动态效果偏好。数据仅保存在当前页面内存，刷新即重置。

### 本地预览与测试

在仓库根目录运行（Python 3）：

```bash
python -m http.server 8000 --directory web
```

访问 http://localhost:8000 。测试需要 Node.js 22 或更新版本：

```bash
npm test --prefix web
```

### 发布 GitHub Pages

1. 将本次新增文件推送到你有写权限的 GitHub 仓库的 `main` 分支。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 在 **Actions** 中运行 **Deploy Structure Lab to Pages**，或推送 `web/` 下的修改。
4. 部署成功后，地址通常为 `https://<用户名>.github.io/<仓库名>/`。
   若发布到原仓库，则为 https://yfff-maker.github.io/25fall-ds-project/ 。

工作流先运行模型测试，再上传 `web/` 并部署。网页采用相对资源路径，可部署在项目子路径；
使用系统字体，无需连接字体 CDN。公开站点只包含静态网页，不上传 Python 虚拟环境。

### 网页版边界

- 网页操作使用数字，单个普通结构最多 31 个元素；哈夫曼树最多 16 个唯一符号，权重须大于零。
- BST/AVL 不接受重复值；普通二叉树按层序创建，插入时指定父节点及左右位置，删除会移除匹配节点的子树。
- AVL 提供插入、旋转、查找、遍历及清空，不提供删除；哈夫曼树通过频率表重建。
- 哈夫曼构建使用排序队列方便展示，复杂度为 O(n² log n)，非优先队列优化版本。
- 点击新操作或切换结构会结束当前回放；下一次操作基于上一次操作的最终数据，而非回放中的历史帧。
- 网页不接入桌面版 LLM 服务，也不支持 `.dsv` 桌面会话文件。请勿在公开页面或脚本中填写 API 密钥。

## 运行
```bash
pip install PyQt5 requests
python main.py
```

**注意：** 使用LLM自然语言功能需要：
1. 安装requests库：`pip install requests`（通常Python已自带）
2. 设置环境变量：`OPENROUTER_API_KEY=your_api_key_here`
3. （可选）指定模型：`OPENROUTER_MODEL=openai/gpt-3.5-turbo`（默认值）

## 功能
- 左侧分组选择数据结构；中间是绘图区域；底部是算法控制面板（播放/暂停/下一步/速度）。
- 已实现：
  - 链表：尾插、按值删除（带高亮动画与指针重连）。
  - 栈：push/pop（动画移除）。
  - BST：插入/查找（路径高亮）。
  - 二叉树：简化的插入（首次插入作为根）与遍历（前/中/后序高亮）。
  - 哈夫曼树：根据频率表动态合并可视化。
- 动画系统：基于步进队列 + QTimer（播放/暂停/逐步/速度）。
- **DSL自动化**: 支持通过简洁的DSL命令自动化操作数据结构
- **LLM自然语言交互**: 支持使用自然语言描述操作，AI自动转换为操作指令并执行（新增功能）

## DSL语法

DSL（领域特定语言）允许用户通过简洁的文本命令来自动化操作数据结构。

### 顺序表操作
```
create arraylist with 1,2,3
insert 4 at 1 in arraylist
delete at 0 from arraylist
delete at 1 from arraylist
```

### 链表操作
```
create linkedlist with 10,20,30
insert 15 at 1 in linkedlist
delete at 2 from linkedlist
```

### 栈操作
```
create stack
push 100 to stack
push 200 to stack
pop from stack
```

### 二叉树操作(层序构建和单个插入)
```
create binarytree with 1,2,3,4,5,6,7  # 层序构建完整树
insert 8 as left of 4 in binarytree      # 在指定位置插入
insert 9 as right of 4 in binarytree
```

### 二叉搜索树操作
```
create bst with 50,30,70,20,40,60,80
insert 25 in bst
search 60 in bst
delete 30 from bst
```

### AVL树操作
```
create avl with 7,19,16,27,9,5,14,11,17,12
insert 25 in avl
clear avl
```

### 哈夫曼树操作
```
build huffman with a:5,b:9,c:12,d:13,e:16,f:45
```

### 使用方法
1. 在左侧面板的"DSL命令"区域输入命令
2. 点击"执行"按钮运行
3. 点击"从文件导入"可加载`.dsl`脚本文件
4. 脚本示例见 `example_commands.dsl`

## LLM自然语言交互

### 功能说明
通过AI助手，用户可以使用自然语言描述操作，系统会自动将其转换为操作指令并执行。

### 使用方法
1. 注册OpenRouter账户：访问 https://openrouter.ai 并获取API密钥
2. 设置环境变量 `OPENROUTER_API_KEY`（您的OpenRouter API密钥）
   - Windows PowerShell: `$env:OPENROUTER_API_KEY="your_api_key_here"`
   - Windows CMD: `set OPENROUTER_API_KEY=your_api_key_here`
   - Linux/Mac: `export OPENROUTER_API_KEY="your_api_key_here"`
3. （可选）指定模型：`OPENROUTER_MODEL=openai/gpt-3.5-turbo`（支持多种模型，如claude、llama等）
4. 在菜单栏点击"AI助手" -> "自然语言操作"（或按 Ctrl+L）
5. 在对话框中输入自然语言描述，例如：
   - "创建一个包含数据元素[5,3,7,2,4]的二叉搜索树"
   - "在BST中插入25"
   - "创建一个包含1,2,3的顺序表"
6. 点击"执行"，系统会自动转换并执行操作

### 支持的自然语言操作
- 创建数据结构（顺序表、链表、栈、二叉树、BST、AVL树、哈夫曼树）
- 插入、删除、查找等操作
- 支持多种自然语言表达方式

### 注意事项
- 需要有效的OpenRouter API密钥（可在 https://openrouter.ai 获取）
- 支持多种大模型（GPT、Claude、Llama等），通过环境变量`OPENROUTER_MODEL`指定
- 首次使用需要网络连接
- 如果LLM转换失败，可以尝试在DSL输入框中手动输入DSL命令
- OpenRouter提供统一的API接口，访问多个模型提供商

## 目录
- main.py：应用入口、左侧动态面板、状态栏、控制面板绑定、DSL命令输入界面。
- canvas.py：QGraphicsScene 封装、绘图与动画原语（节点/箭头/高亮/队列动画）。
- widgets/control_panel.py：底部控制面板（Dock）。
- controllers/：
  - main_controller.py：主控制器，协调所有数据结构操作。
  - dsl_parser.py：DSL解析器，将文本命令解析为结构化命令对象。
  - dsl_executor.py：DSL执行器，将命令转换为控制器方法调用。
  - llm_service.py：LLM服务，通过OpenRouter API将自然语言转换为JSON格式的操作动作。
  - action_executor.py：动作执行器，根据JSON动作直接调用控制器方法。
- structures/：
  - base.py：BaseStructure 抽象基类（持有 Canvas 的可视化调用）。
  - sequential_list.py：顺序表可视化逻辑。
  - linked_list.py：链表可视化逻辑。
  - stack.py：栈可视化逻辑。
  - binary_tree.py：普通二叉树遍历可视化。
  - bst.py：二叉搜索树插入/查找可视化。
  - avl.py：AVL平衡树可视化。
  - huffman.py：哈夫曼树构建可视化。
- example_commands.dsl：DSL命令脚本示例文件。
