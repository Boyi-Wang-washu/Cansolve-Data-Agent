# CLAUDE.md — Claude Code Instructions for Cansolve Data Agent

## Quick Start

**Read these files before doing ANYTHING:**
1. `project_context.md` — Complete project state, architecture, file map, current blockers, and next steps.
2. `PRD.md` — Product requirements, features, tech stack.

**These two files are the single source of truth.** Do not write code that contradicts them.

## What Is This Project?

Cansolve Data Agent is an AI-powered data analysis web application. Users upload CSV/Excel/JSON files, ask natural language questions in a chat interface, and receive **interactive ECharts charts + Markdown analysis reports**. The LLM (DeepSeek V3) generates Python code that executes on the user's data, producing structured analysis results.

## Running the Project

```bash
# Backend (port 8001)
cd backend
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
python -m uvicorn main:app --host 0.0.0.0 --port 8001 --reload

# Frontend (port 3003)
cd frontend
npm install
npm run dev -- -p 3003
```

**CORS:** Backend allows `localhost:3000`, `3001`, `3003`, and `*`.
**API Key:** DeepSeek key is in `backend/.env`. Do NOT commit this file.

## Core Architecture

```
User uploads file → /api/upload → /api/profile (metadata, <1s) → /api/suggestions (async, LLM)
User asks question → /api/query → LLM generates Python code → AST check → exec() → ReAct retry if failed
Backend returns: { type: "analysis", charts: [ECharts configs], report: "Markdown string" }
Frontend: Left panel renders ECharts + report. Chat shows summary message.
```

**Metadata-Only Strategy:** LLM never sees full dataset. Only column names, dtypes, shape, and 3-row sample. Python `exec()` runs on the full dataset. This makes token consumption O(1) regardless of dataset size.

**ReAct Pattern:** If code execution fails, the error is fed back to the LLM for correction. Max 2 retries. Users never see Python stack traces.

## Design System: "Crystalline Flow" (晶莹流体)

**The #1 visual rule: NO solid surfaces, NO dark mode, NO harsh borders.**

The interface must feel like translucent glass floating on a light gradient canvas.

| Element | Tailwind Classes |
|---------|-----------------|
| Global background | `bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100` |
| Main panels | `bg-white/70 backdrop-blur-xl border border-white/40 shadow-xl shadow-slate-200/40` |
| User chat bubble | `bg-blue-500/20 backdrop-blur-md border border-blue-400/30 shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]` |
| AI response card | `bg-white/80 backdrop-blur-md border border-white/50 shadow-sm shadow-slate-200/50` |
| Suggestion chips | `bg-blue-500/15 backdrop-blur-md border border-blue-400/30` |
| Input field | `bg-slate-100/50 backdrop-blur-sm border-transparent` → focus: `shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]` |
| Info badges | `bg-blue-500/15 border border-blue-400/30 shadow-[0_0_12px_-3px_rgba(59,130,246,0.2)]` |
| Data table header | `bg-transparent`, text: `text-slate-900 font-medium` |
| Data table rows | No stripes, faint dividers: `border-b border-slate-200/30` |

**Blue = Light, not paint.** All blue elements use low-opacity backgrounds + glow shadows.
**Text:** `text-slate-800` (primary), `text-slate-500` (secondary).
**Animations:** Framer Motion `initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}` for containers. `chart-breathe` CSS animation for chart glow.

## Layout

**Split View: 70% left / 30% right.**

- **Left Panel** has two modes:
  - **DataGrid** (initial): Shows first 20 rows of uploaded data.
  - **AnalysisResultPanel** (after analysis): Collapsed data preview at top, interactive ECharts below (accumulated across queries), Markdown report, export buttons.
- **Right Panel**: Chat only. Charts and reports are NOT shown in chat — they appear in the left panel.

## Tech Constraints

- **Next.js 14** with App Router (`app/` directory). NOT Pages Router.
- **ECharts 5** via `echarts-for-react` for all charts. `backgroundColor: 'transparent'` required.
- **react-markdown** for report rendering. Custom Tailwind-styled components for h1, h2, p, ul, ol, etc.
- **jspdf + html2canvas** for PDF/PNG export. `canvg` may be needed as peer dependency.
- **Shadcn/UI**: Use existing components before building custom ones. Currently only Table is installed (`/components/ui/table.tsx`).
- **FastAPI** backend with Pydantic v2. DeepSeek V3 via OpenAI-compatible SDK.
- **Docker & China Mirrors**: Dockerfile must use Aliyun/Tsinghua sources. pip must use `-i https://pypi.tuna.tsinghua.edu.cn/simple`.
- **Windows compatibility**: Set `VERBOSE_ERROR_FEEDBACK = False` in brain.py (avoids GBK emoji encoding errors on Windows terminals).

## Key Files

| File | Purpose |
|------|---------|
| `frontend/src/app/page.tsx` | Main page: upload → split view orchestration, state management |
| `frontend/src/lib/use-brain.ts` | Core hook: `askJarvis()`, handles all response types |
| `frontend/src/lib/use-upload.ts` | File upload hook |
| `frontend/src/lib/use-auth.ts` | Auth hook with role support (admin/user) |
| `frontend/src/lib/use-dashboard.ts` | Dashboard data hook (30s polling) |
| `frontend/src/lib/export-utils.ts` | PDF/HTML/PNG export functions + analytics tracking |
| `frontend/src/components/vibe/DataGrid.tsx` | Left panel: data preview table |
| `frontend/src/components/vibe/ChatInterface.tsx` | Right panel: chat UI |
| `frontend/src/components/vibe/AnalysisResultPanel.tsx` | Left panel: ECharts + report + export |
| `frontend/src/components/UploadPortal.tsx` | Upload drop zone |
| `frontend/src/components/admin/*.tsx` | Dashboard components (6 files) |
| `frontend/src/app/admin/dashboard/page.tsx` | Admin Dashboard page |
| `frontend/src/app/globals.css` | Crystalline Flow animations + jarvis-breathe |
| `backend/main.py` | FastAPI app with all API + admin endpoints |
| `backend/app/services/brain.py` | Core engine: LLM + code execution + ReAct |
| `backend/app/services/analytics.py` | SQLite analytics service |
| `backend/.env` | DeepSeek API key (DO NOT COMMIT) |

## API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/upload` | POST | Upload file → returns session_id, file_name |
| `/api/profile` | POST | Fast metadata extraction (<1s, no LLM) |
| `/api/suggestions` | POST | Async LLM-generated analysis suggestions |
| `/api/query` | POST | Execute user query via LLM code generation |
| `/api/admin/login` | POST | Verify admin credentials, return role |
| `/api/admin/dashboard` | GET | All dashboard metrics in one call |
| `/api/admin/track-export` | POST | Track export events from frontend |

## Response Types from `/api/query`

| type | Description | Frontend behavior |
|------|-------------|-------------------|
| `analysis` | ECharts configs + Markdown report | Left panel shows charts + report |
| `text` | Plain text answer | Chat bubble |
| `dataframe` | Tabular data string | Chat bubble |
| `chart` | Legacy base64 matplotlib image | Chat bubble with `<img>` |
| `error` | Friendly error message | Chat bubble (red-tinted) |

## Current Status (as of 2026-02-09)

**Build: PASSING** — `canvg` installed, ESLint configured, all compilation errors resolved.

**New in this release:** Admin Dashboard with analytics tracking, role-based auth, 6 chart/metric components, 30s auto-refresh polling, jarvis-breathe animation. Backend tracks all user events to SQLite `analytics.db`.

**Next step:** End-to-end runtime test: upload CSV → DataGrid → ask question → AnalysisResultPanel with ECharts + report → export. Then verify dashboard at `/admin/dashboard`.

## Rules

1. **Always respond in 中文** unless the user explicitly uses English.
2. **Update `project_context.md`** after completing any task that changes project state.
3. **Monorepo paths**: Frontend in `/frontend`, Backend in `/backend`. Always specify full paths.
4. **No Dark Mode. Ever.**
5. **Concise & professional.** Provide code and explanation, don't be chatty.
