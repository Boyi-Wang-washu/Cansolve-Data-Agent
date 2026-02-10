# Project Context: Cansolve Data Agent
> **Last Updated:** 2026-02-09  
> **Purpose:** This document is the SINGLE SOURCE OF TRUTH for the entire project. Any AI assistant (Claude Code, Cursor, etc.) must read this file AND `PRD.md` before making any changes.

---

## 1. Project Goal
Build a friction-free, visually "ethereal" data analysis agent. Users upload CSV/Excel/JSON data, ask natural language questions, and receive **interactive ECharts visualizations + Markdown analysis reports** — all powered by DeepSeek V3 code generation with a "Metadata-Only" safety strategy.

## 2. Tech Stack (with Versions)

### Frontend (`/frontend`)
| Package | Version | Purpose |
|---------|---------|---------|
| Next.js | 14.2.35 | App Router, SSR |
| React | ^18 | UI framework |
| TypeScript | ^5 | Type safety |
| Tailwind CSS | ^3.4.1 | Styling |
| Framer Motion | ^11.0.0 | Animations |
| Shadcn/UI | (manual) | Table component (`/components/ui/table.tsx`) |
| ECharts | ^5.6.0 | Interactive charts |
| echarts-for-react | ^3.0.6 | React wrapper for ECharts |
| react-markdown | ^10.1.0 | Render Markdown reports |
| jspdf | ^4.1.0 | PDF export |
| html2canvas | ^1.4.1 | PDF/PNG export |
| axios | ^1.13.4 | HTTP client |
| clsx + tailwind-merge | latest | Utility for class merging |

### Backend (`/backend`)
| Package | Purpose |
|---------|---------|
| FastAPI | API server |
| uvicorn | ASGI server |
| openai | DeepSeek V3 API client |
| pandas / numpy | Data processing |
| matplotlib / seaborn | Fallback chart generation |
| python-dotenv | .env loading |
| openpyxl / xlrd | Excel support |

### Infrastructure
| Tool | Purpose |
|------|---------|
| Docker + docker-compose | Containerization (backend Dockerfile exists) |
| DeepSeek V3 | LLM engine (API key in `backend/.env`) |

### Important Ports
| Service | Port |
|---------|------|
| Frontend (Next.js dev) | **3003** |
| Backend (FastAPI) | **8001** |

---

## 3. Complete File Structure

```
Cansolve Data Agent/
├── .cursorrules              # AI coding rules (Ethereal Light, China mirrors, etc.)
├── PRD.md                    # Product Requirements Document (DO NOT MODIFY)
├── project_context.md        # THIS FILE - Single source of truth
├── docker-compose.yml        # Docker Compose config
│
├── frontend/
│   ├── package.json
│   ├── next.config.mjs
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── src/
│       ├── app/
│       │   ├── page.tsx              # ⭐ MAIN PAGE - Upload → Split View orchestration
│       │   ├── layout.tsx            # Root layout
│       │   ├── globals.css           # ⭐ Crystalline Flow animations & glass styles
│       │   └── fonts/                # Geist fonts
│       │   ├── login/
│       │   │   └── page.tsx          # ⭐ Login 路由 (角色路由: admin→dashboard, user→主页)
│       │   ├── admin/
│       │   │   └── dashboard/
│       │   │       └── page.tsx      # ⭐ Admin Dashboard (auth guard + 6 metric panels)
│       ├── components/
│       │   ├── UploadPortal.tsx      # Upload drop zone with ethereal animations
│       │   ├── SessionIndicator.tsx  # Session ID badge + Logout 按钮 (top-right)
│       │   ├── LoginCard.tsx         # ⭐ Login 表单卡片 (角色路由)
│       │   ├── FloatingParticles.tsx # ⭐ Login 背景浮动粒子 + 光球
│       │   ├── AIThinkingOrb.tsx     # Blue pulsing orb animation
│       │   ├── admin/               # ⭐ ADMIN DASHBOARD COMPONENTS
│       │   │   ├── DashboardHeader.tsx   # 标题 + 刷新按钮
│       │   │   ├── MetricCard.tsx        # KPI 卡片 (jarvis-breathe)
│       │   │   ├── UserGrowthChart.tsx   # 折线+柱状: 用户增长
│       │   │   ├── FeatureUsageChart.tsx # 堆叠柱状: 功能使用
│       │   │   ├── QualityChart.tsx      # 双轴: 质量指标
│       │   │   └── RetentionPanel.tsx    # D1/D7/D30 仪表盘
│       │   ├── ui/
│       │   │   └── table.tsx         # Shadcn Table component
│       │   └── vibe/                 # ⭐ ACTIVE COMPONENTS
│       │       ├── DataGrid.tsx      # Left panel: Data preview table
│       │       ├── ChatInterface.tsx # Right panel: Chat UI
│       │       └── AnalysisResultPanel.tsx # Left panel replacement (ECharts + Report)
│       └── lib/
│           ├── use-auth.ts           # ⭐ Auth hook (角色支持: admin/user)
│           ├── use-dashboard.ts      # ⭐ Dashboard 数据 hook (30s轮询)
│           ├── use-brain.ts          # Core hook: askJarvis(), message management
│           ├── use-upload.ts         # File upload hook
│           ├── export-utils.ts       # PDF/HTML/PNG export + analytics tracking
│           └── utils.ts              # cn() utility (clsx + tailwind-merge)
│
├── backend/
│   ├── main.py                       # ⭐ FastAPI app with all endpoints
│   ├── .env                          # DeepSeek API key (DEEPSEEK_API_KEY)
│   ├── requirements.txt              # Python dependencies
│   ├── Dockerfile                    # Backend Docker (Tsinghua mirrors)
│   ├── app/
│   │   └── services/
│   │       ├── brain.py              # ⭐ CORE: DataBrain service (LLM + code exec)
│   │       └── analytics.py          # ⭐ SQLite analytics service (events/sessions/snapshots)
│   ├── uploads/                      # User-uploaded files (session-based folders)
│   ├── ARCHITECTURE.md               # Design philosophy docs
│   ├── MIGRATION_GUIDE.md            # Integration docs
│   ├── QUICK_REFERENCE.md            # API reference
│   ├── REACT_TESTING_GUIDE.md        # ReAct pattern testing guide
│   └── test_*.py                     # Various test scripts
```

---

## 4. Architecture & Data Flow

### 4.1 Overall Flow
```
User → Upload File → /api/upload → File saved to backend/uploads/{session_id}/
     → /api/profile → Returns metadata (columns, dtypes, 20-row sample)
     → /api/suggestions (async) → LLM generates 3-5 suggested questions
     → User asks question via Chat → /api/query
     → Backend: LLM generates Python code → exec() in sandbox → Result filtered
     → Response: { type: "analysis", charts: [...ECharts configs], report: "markdown" }
     → Frontend: Left panel shows interactive ECharts + report, Chat shows summary
```

### 4.2 Critical Architecture: "Metadata-Only" Strategy
- **Problem:** Large datasets (100K+ rows) would explode LLM context window.
- **Solution:** LLM receives ONLY: column names, dtypes, shape, 3-row sample.
- **Code execution:** Python `exec()` runs on the FULL dataset locally.
- **Output filtering:** DataFrames >20 rows auto-truncated to head(10) + describe().
- **Impact:** Token consumption is O(1) regardless of dataset size.

### 4.3 Backend API Endpoints (`backend/main.py`)

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/upload` | POST | Upload file, returns `session_id`, `file_name`, `file_path` |
| `/api/profile` | POST | Extract metadata (fast, <1s, NO LLM call) |
| `/api/suggestions` | POST | Async LLM-generated analysis suggestions (3-5 items) |
| `/api/query` | POST | Execute user query via LLM code generation |
| `/api/admin/login` | POST | Verify admin credentials, return role |
| `/api/admin/dashboard` | GET | All dashboard metrics (user_growth, activity, retention, feature_usage, quality) |
| `/api/admin/track-export` | POST | Track export events from frontend |

### 4.4 `/api/query` Response Structure (NEW - ECharts)
The backend now returns **ECharts JSON configs** instead of matplotlib images:
```json
{
  "status": "success",
  "result": {
    "type": "analysis",
    "charts": [
      {
        "title": "Chart Title",
        "chart_type": "line",
        "echarts_option": { /* Standard ECharts option object */ }
      }
    ],
    "report": "# Markdown Report\n\n## Analysis\n...",
    "data": "same as report (for backward compatibility)",
    "code": "# The generated Python code"
  }
}
```
**Other possible `type` values:** `"text"`, `"dataframe"`, `"chart"` (legacy matplotlib base64), `"error"`.

### 4.5 Coding Agent Robustness (ReAct Pattern)
- **ReAct loop:** LLM generates code → AST syntax check → exec() → if error, feed error back to LLM → regenerate → retry (max 2 retries).
- **AST pre-check:** `_validate_code_syntax()` catches SyntaxError before exec().
- **Friendly errors:** Users never see Python stack traces; they see "已尝试3次但未能解决" + suggestions.
- **Config:** `MAX_RETRY_ATTEMPTS = 2`, `VERBOSE_ERROR_FEEDBACK = False` (set False for Windows to avoid GBK emoji encoding issues).

---

## 5. Frontend Architecture

### 5.1 State Machine (`page.tsx`)
```
AppState: 'upload' | 'analysis'

upload → [User drops file] → analysis (with loading spinner)
analysis → [metadata loaded] → Split View (DataGrid | AnalysisResultPanel + ChatInterface)
```

### 5.2 Left Panel State Switching (Option C)
- **Initial state:** `DataGrid` shows 20-row data preview.
- **After first analysis:** Transitions to `AnalysisResultPanel`:
  - Collapsed data preview at top (expandable)
  - Interactive ECharts charts (accumulated across queries)
  - Markdown analysis report
  - Export buttons (PDF/HTML/PNG)
- **State managed by:** `showAnalysis` boolean + `analysisResults` array in `page.tsx`.

### 5.3 Key State Variables (`page.tsx`)
```typescript
const [appState, setAppState] = useState<'upload' | 'analysis'>('upload');
const [uploadedData, setUploadedData] = useState<any>(null);      // sessionId, fileName, etc.
const [metadata, setMetadata] = useState<any>(null);               // columns, dtypes, shape, sample
const [messages, setMessages] = useState<any[]>([]);               // Welcome message
const [suggestions, setSuggestions] = useState<string[]>([]);      // LLM suggestions
const [isThinking, setIsThinking] = useState(false);               // Loading state
const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]); // Accumulated charts+reports
const [showAnalysis, setShowAnalysis] = useState(false);           // Toggle DataGrid vs AnalysisPanel
```

### 5.4 Message Flow
- `handleFileUpload`: Upload → profile → set metadata → switch to analysis view → async fetch suggestions.
- `handleSendMessage` / `handleSuggestionClick`: Call `brain.askJarvis()` → if response type is `analysis`, append to `analysisResults` and set `showAnalysis=true`.
- `useBrain` hook manages chat messages internally; `page.tsx` uses `brain.messages` when available.

### 5.5 Chart Accumulation (Phase 2.1)
- Each analysis query appends a new `AnalysisResult` to the array.
- `AnalysisResultPanel` flattens all charts from all results and displays them vertically with scroll.
- Latest report is displayed at the bottom.

---

## 6. Design System: "Crystalline Flow" (晶莹流体)

### 6.1 Core Principles
- **NO Dark Mode.** Ever.
- **NO solid white surfaces.** Use `bg-white/70 backdrop-blur-xl`.
- **NO harsh borders.** Use `border border-white/40` or light shadows.
- **Blue = Light, not Paint.** Use `bg-blue-500/20` with glow shadows.
- **Layout:** 70% left (data/charts) / 30% right (chat).

### 6.2 Global Background
```css
body: linear-gradient(to bottom right, #F8FAFC, #F1F5F9);  /* slate-50 to slate-100 */
```
Plus a fixed div: `bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100`.

### 6.3 Panel Materials
| Element | Classes |
|---------|---------|
| Main containers | `bg-white/70 backdrop-blur-xl border border-white/40 shadow-xl shadow-slate-200/40` |
| User chat bubble | `bg-blue-500/20 backdrop-blur-md border border-blue-400/30 shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]` |
| AI response card | `bg-white/80 backdrop-blur-md border border-white/50 shadow-sm shadow-slate-200/50` |
| Input field | `bg-slate-100/50 backdrop-blur-sm border-transparent focus:shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]` |
| Suggestion chips | `bg-blue-500/15 backdrop-blur-md border border-blue-400/30` |
| Info badges | `bg-blue-500/15 border border-blue-400/30 shadow-[0_0_12px_-3px_rgba(59,130,246,0.2)]` |

### 6.4 Animations (globals.css)
- `chart-breathe`: Subtle box-shadow breathing on chart containers (4s cycle).
- `breathe-idle`: Idle glow pulse for panels.
- `edge-flow`: Moving light border effect.
- `gradient-wave`: Background gradient shift.
- `pulse-glow`: Active/drag state glow.
- `pulse-orb`: AI thinking orb animation.

---

## 7. Current Status (2026-02-09)

### ✅ Completed
1. **Upload Portal** - Full ethereal design with edge-flow, gradient-wave animations
2. **Backend DataBrain Service** - LLM code generation + safe execution
3. **Metadata-Only Strategy** - O(1) token consumption for any dataset size
4. **API Endpoints** - `/api/upload`, `/api/profile`, `/api/suggestions`, `/api/query`
5. **Split View Layout** - 70%/30% with Framer Motion transitions
6. **DataGrid** - 20-row preview with Crystalline Flow glass styling
7. **ChatInterface** - Message bubbles, suggestions, thinking state, code display
8. **Coding Agent Robustness** - ReAct pattern + AST syntax check + friendly errors
9. **Crystalline Flow Design** - All components upgraded to frosted glass aesthetic
10. **Performance Optimization** - Profile <1s (removed LLM from profile), async suggestions
11. **Backend ECharts System Prompt** - LLM generates ECharts JSON + Markdown report instead of matplotlib
12. **Backend `_sanitize_for_json()`** - Handles NaN/Infinity/numpy types for JSON serialization
13. **Backend `_execute_code_safely()` Case 0** - Detects `analysis` type result with charts array
14. **Frontend `use-brain.ts`** - Updated to handle `analysis` response type, stores charts/report on Message
15. **Frontend `page.tsx`** - Added `analysisResults` accumulation, `showAnalysis` toggle, `AnalysisResultPanel` import
16. **Frontend `AnalysisResultPanel.tsx`** - NEW component: collapsible data preview + ECharts render + Markdown report + export dropdown
17. **Frontend `export-utils.ts`** - NEW: exportToPDF, exportToHTML, exportToPNG functions
18. **Frontend `globals.css`** - Added `chart-breathe` animation

### ✅ Recently Fixed (2026-02-07)
19. **canvg 依赖安装** - `npm install canvg` 解决 jspdf v4 peer dependency 构建错误
20. **Backend profile `summary` 字段** - `/api/profile` 现在返回 `summary` 字段，前端不再读到 undefined
21. **ESLint 配置** - 禁用 `no-explicit-any`（项目大量使用动态数据类型），`no-unused-vars` 降为 warn
22. **未使用变量清理** - `page.tsx` 移除 `isSuccess`、`AnalysisResultPanel.tsx` 移除 `dtypes`、`use-brain.ts` 移除 `useCallback`
23. **构建成功** - `next build` 零错误零警告通过
24. **Coding Agent 稳定性三层防护** - 解决 LLM 在 ECharts 配置中混入 JavaScript 函数导致 SyntaxError 的问题：
    - System Prompt 明确禁止 JS function/let/var/const/=> 语法
    - `_sanitize_js_in_code()` 正则清洗函数，在 AST 检查前自动移除 JS 代码
    - ReAct 重试 correction_prompt 中重申禁止 JS 的约束
25. **MAX_RETRY_ATTEMPTS 提升至 3** - 给 coding agent 更多自我修复机会（原为 2）
26. **max_tokens 修正为 8192** - DeepSeek V3 API 上限为 8192，不可设更高（之前误设 20000 导致 400 错误）

27. **Login Page** - 独立 `/login` 路由，Crystalline Flow 风格，硬编码凭据 (`admin@cansolve.ai` / `cansolve2026`)
    - `use-auth.ts`: Auth hook (login/logout/isAuthenticated, localStorage 持久化)
    - `LoginCard.tsx`: 登录卡片 (品牌标题 + 内测徽章 + 邮箱密码输入 + 1.5s 加载动画 + 错误提示)
    - `FloatingParticles.tsx`: 18 个小粒子 + 3 个大光球背景
    - `login/page.tsx`: 已登录自动跳主页
    - `page.tsx`: Auth guard，未登录跳 `/login`
    - `SessionIndicator.tsx`: 新增 Logout 按钮
    - `globals.css`: 新增 `login-card-glow` + `float-ambient` 动画
    - `layout.tsx`: metadata 更新为 "Cansolve Data Agent"

28. **Admin Dashboard** - 运营分析 Dashboard 实现：
    - `analytics.py`: SQLite 分析服务 (events/sessions/daily_snapshots 表, WAL 模式)
    - `main.py`: 4 个现有 endpoint 添加事件追踪 + 3 个 admin endpoint
    - `brain.py`: `execute_user_query` 返回 `retry_count` 字段
    - `use-auth.ts`: 角色支持 (admin/user), `isAdmin` 字段
    - `LoginCard.tsx`: 登录后按角色路由 (admin→dashboard, user→主页)
    - `login/page.tsx`: 已登录用户按角色自动跳转
    - `use-dashboard.ts`: Dashboard 数据 hook (30s 轮询)
    - `globals.css`: `jarvis-breathe` 动画
    - 6 个 admin 组件: DashboardHeader, MetricCard, UserGrowthChart, FeatureUsageChart, QualityChart, RetentionPanel
    - `admin/dashboard/page.tsx`: Dashboard 页面 (auth guard, 4 KPI + 4 图表)
    - `export-utils.ts`: 导出事件追踪

### ⏳ Not Yet Tested (Code Written but Not Verified)
- ECharts rendering in AnalysisResultPanel (build now passes, needs runtime test)
- Markdown report rendering
- Export PDF/HTML/PNG functionality
- Chart breathing animations
- Multi-chart accumulation across queries
- Left panel transition (DataGrid → AnalysisResultPanel)
- Admin Dashboard (all components, auth guard, data polling, analytics.db creation)

---

## 8. How to Run

### Backend
```bash
cd backend
# Ensure .env has DEEPSEEK_API_KEY
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
python -m uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev -- -p 3003
```

### CORS Configuration
Backend `main.py` allows these origins:
```python
allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3003", "*"]
```

---

## 9. Key Decisions & Constraints

1. **Auth:** 硬编码凭据登录 (`admin@cansolve.ai` / `cansolve2026`, role: admin)，状态存 localStorage，永不过期。独立 `/login` 路由。Admin 登录后跳转 `/admin/dashboard`。
2. **Chart Library:** ECharts (frontend rendering, NOT matplotlib images). Backend generates ECharts JSON option objects.
3. **Report:** LLM generates Markdown analysis reports based on user intent and data characteristics.
4. **Multi-chart:** Charts accumulate across queries (Option B). All displayed vertically with scroll.
5. **Left Panel Switch:** Option C - Data preview collapses to top, charts + report fill below.
6. **Export:** PDF (jspdf+html2canvas), HTML (standalone with CDN ECharts), PNG (html2canvas).
7. **Docker:** Backend packaged in Docker with all Python dependencies. Coding agent runs inside Docker in production.
8. **China Deployment:** Tsinghua/Aliyun mirrors mandatory for pip/npm/Docker.
9. **Windows Compatibility:** `VERBOSE_ERROR_FEEDBACK = False` to avoid GBK emoji encoding errors on Windows terminals.
10. **No Dark Mode.** The design is "Ethereal Light / Crystalline Flow" exclusively.

---

## 10. Known Past Bugs & Solutions (Reference)

| Bug | Root Cause | Fix |
|-----|-----------|-----|
| React "Rendered more hooks" | Conditional `useBrain` call in page.tsx | Always call hooks unconditionally |
| CORS Network Error | Backend missing `localhost:3003` in allowed origins | Added to CORS middleware |
| DataGrid crash on `sample.map` | Backend didn't include `sample` in metadata | Added `preview_clean` to profile response |
| 15-20s upload delay | LLM call blocked `/api/profile` | Split into `/api/profile` (fast) + `/api/suggestions` (async) |
| "Query failed" shown to user | Frontend only checked `status==='success'` | Changed to also accept `status==='error'` and display backend message |
| GBK codec error on Windows | Python print() with emoji (❌✅🔄) to GBK terminal | Set `VERBOSE_ERROR_FEEDBACK = False` |
| JSON serialization (NaN) | numpy NaN not JSON compliant | `_sanitize_for_json()` recursive cleaner |
| Backend 500 error | Multiple uvicorn processes on same port | Kill all python.exe, restart single instance |

---

## 11. What Claude Code Should Do Next

### Priority 1: Admin Dashboard 验证
1. 启动后端 → 确认 `analytics.db` 自动创建
2. 通过主产品上传文件、提问 → 确认 events 表有记录
3. 访问 `localhost:3003/login` → 用 `admin@cansolve.ai` 登录 → 自动跳转 `/admin/dashboard`
4. Dashboard 显示所有指标卡片和图表（初始数据可能为零）
5. 在主产品中操作几次 → 回到 Dashboard → 30s 内看到数据更新
6. 测试非 admin 用户无法访问 `/admin/dashboard`（跳转到 /login）

### Priority 2: End-to-End Test
1. Upload `backend/uploads/voac-p2ad-4k40/tesla_stock_data.csv` (or any CSV).
2. Verify: DataGrid shows 20-row preview with Crystalline Flow styling.
3. Ask: "请分析股价变化趋势" in the chat.
4. Verify: Left panel transitions from DataGrid to AnalysisResultPanel with:
   - Collapsed data table at top
   - Interactive ECharts chart (not static image)
   - Markdown analysis report below
   - Chart breathing animation
5. Verify: Chat shows summary message about charts generated.
6. Test export: Click Export → PDF/HTML/PNG and verify downloads.

### Priority 3: Polish & Bugs
- Fix any rendering issues in AnalysisResultPanel.
- Ensure ECharts charts have transparent backgrounds.
- Test multi-query chart accumulation.
- Test error handling (ask an impossible query, verify friendly error message).

### Priority 4: Update project_context.md
After completing above, update this document with latest status.

---

## 12. Environment Notes

- **OS:** Windows 10 (10.0.26100)
- **Node.js:** Ensure latest LTS
- **Python:** 3.10+
- **DeepSeek API Key:** Stored in `backend/.env` (file exists, do NOT commit to git)
- **Backend auto-reload:** uvicorn `--reload` watches for file changes
- **Frontend auto-reload:** Next.js dev server hot reloads

---

## 13. File-by-File Quick Reference

### `backend/app/services/brain.py` (863 lines)
The CORE engine. Key functions:
- `profile_data(file_path)` → Extract metadata, return 20-row sample for frontend, 3-row for LLM.
- `generate_initial_suggestions(metadata)` → LLM generates 3-5 analysis suggestions.
- `execute_user_query(query, file_path, session_id, chat_history)` → ReAct loop: LLM generates code → AST check → exec → retry on failure.
- `_execute_code_safely(code, df)` → Sandboxed exec with output filtering. Case 0: analysis type (ECharts + report). Case 1: matplotlib fallback. Case 2-5: DataFrame/Series/text/list.
- `_sanitize_for_json(obj)` → Recursively clean NaN/Infinity/numpy types.
- `_validate_code_syntax(code)` → AST syntax pre-check.
- **System Prompt:** Instructs LLM to output `result = { "charts": [...], "report": "..." }` with ECharts option objects. Forbids matplotlib/plt.

### `frontend/src/lib/use-auth.ts` (~65 lines)
Auth hook for hardcoded credential login:
- `useAuth()` → `{ isAuthenticated, isLoading, user, login, logout }`
- Credentials: `admin@cansolve.ai` / `cansolve2026`
- Persists to localStorage (`cansolve_auth` key), never expires.

### `frontend/src/components/LoginCard.tsx` (~210 lines)
Login form card with Crystalline Flow design:
- Cansolve brand title + "Invitation Only" badge + email/password inputs
- 1.5s simulated loading on submit, spinner on button, `glass-panel-active` glow
- Error message animation, remember me checkbox, show/hide password toggle

### `frontend/src/components/FloatingParticles.tsx` (~70 lines)
Background visual for login page: 18 small particles + 3 large blur orbs.

### `frontend/src/app/login/page.tsx` (~30 lines)
Login route. Redirects to `/` if already authenticated. Renders FloatingParticles + LoginCard.

### `frontend/src/app/page.tsx` (~270 lines)
Orchestrates the entire UI:
- `handleFileUpload()` → Upload → profile → metadata → switch to analysis view.
- `processAnalysisResponse()` → Captures analysis results from askJarvis, appends to accumulated state.
- Conditional rendering: `showAnalysis ? AnalysisResultPanel : DataGrid`.

### `frontend/src/lib/use-brain.ts` (272 lines)
React hook for AI interactions:
- `askJarvis(query)` → POST `/api/query` → handles all response types (analysis, chart, text, dataframe, error).
- For `analysis` type: sets message content to summary, attaches charts/report to message object.
- Returns full response so page.tsx can extract charts/report.

### `frontend/src/components/vibe/AnalysisResultPanel.tsx` (~340 lines)
**NEW, NOT YET TESTED.** The main analysis display:
- Collapsible data preview (Table) at top.
- ECharts rendered via `echarts-for-react` with dynamic import (SSR disabled).
- Markdown report via `react-markdown` with custom styled components.
- Export dropdown (PDF/HTML/PNG).
- Chart breathing animation (`chart-breathe` CSS class).
- Empty state with breathing icon.

### `frontend/src/lib/export-utils.ts` (~170 lines)
**NEW, NOT YET TESTED.** Export functionality:
- `exportToPDF(element, title)` → html2canvas → jsPDF multi-page.
- `exportToHTML(charts, report, title)` → Standalone HTML with CDN ECharts + marked.js.
- `exportToPNG(element, title)` → html2canvas screenshot.
- ⚠️ Uses dynamic `import()` for jspdf/html2canvas, but jspdf's `canvg` dependency causes build error.

### `frontend/src/components/vibe/ChatInterface.tsx` (223 lines)
Chat UI with:
- Auto-scroll, message bubbles, suggestion chips, thinking state.
- Legacy: renders base64 chart images for `chart` type messages.
- For `analysis` type: just shows summary text (charts displayed in left panel).

### `frontend/src/components/vibe/DataGrid.tsx` (133 lines)
Data preview table with Crystalline Flow styling. Shows when no analysis has been performed yet.

### `frontend/src/app/globals.css` (290 lines)
Crystalline Flow design system: glass materials, breathing animations, edge-flow effects, chart-breathe glow.
