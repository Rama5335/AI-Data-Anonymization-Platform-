# AI Data Anonymization Platform - Testing Inventory

## Phase 2 Baseline Results

### Backend Quality Gates
- **pytest**: ✅ PASSED (273 passed, 4 skipped in 93.83s)
- **ruff check**: ❌ FAILED (52 errors in scripts/ folder - not in app/)
  - All errors are in scripts/ directory (debug/diagnostic scripts)
  - Core app/ and tests/ have NO lint errors
- **compileall**: ✅ PASSED (no syntax errors)

### Frontend Quality Gates
- **npm ci**: ✅ PASSED (237 packages installed, 15 npm audit warnings noted)
- **npm run lint**: ✅ PASSED (no ESLint errors)
- **npm run build**: ✅ PASSED (built successfully)

---

## Complete API Endpoint Inventory

### Authentication Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/auth/login` | POST | No | No | ✅ LoginPage.tsx |
| `/auth/register` | POST | No | No | ✅ RegisterPage.tsx |
| `/users/me` | GET | Yes | No | ✅ AuthContext.tsx |
| `/users` | POST | Yes | Yes | ✅ UsersAdminTab in app.tsx |

### Discovery Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/discovery/test-connection` | POST | Yes | No | ✅ ConnectionForm.tsx |
| `/discovery/databases` | POST | Yes | No | ✅ ConnectionForm.tsx |
| `/discovery/schemas` | POST | Yes | No | ✅ DiscoveryPanel.tsx |
| `/discovery/objects` | POST | Yes | No | ✅ DiscoveryPanel.tsx |

### Schema Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/schema/discover` | POST | Yes | No | ✅ DiscoveryPanel.tsx |
| `/schema/job/{job_id}` | GET | Yes | No | ✅ SchemaViewer.tsx |

### Sampling Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/sampling/tables/{table_id}` | POST | Yes | No | ✅ SchemaViewer.tsx |

### Classification Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/classification/columns/{column_id}` | POST | Yes | No | ✅ SchemaViewer.tsx |
| `/classification/tables/{table_id}` | POST | Yes | No | ✅ SchemaViewer.tsx |
| `/classification/jobs/{job_id}` | POST | Yes | No | ✅ ApprovalCenter.tsx |
| `/classification/jobs/{job_id}` | GET | Yes | No | ✅ ApprovalCenter.tsx |
| `/classification/jobs/{job_id}/report` | GET | Yes | No | ✅ SchemaViewer.tsx |

### Approval Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/approvals` | POST | Yes | No | ✅ ApprovalCenter.tsx |
| `/approvals/jobs/{job_id}/pending` | GET | Yes | No | ✅ ApprovalCenter.tsx |
| `/approvals/jobs/{job_id}` | GET | Yes | No | ✅ ApprovalCenter.tsx |

### Backup Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/backups` | POST | Yes | Yes | ✅ BackupCenter.tsx |
| `/backups` | GET | Yes | Yes | ✅ BackupCenter.tsx |

### Masking Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/masking/prepare` | POST | Yes | No | ✅ ExecutionMonitor.tsx |
| `/masking/mask` | POST | Yes | No | Not directly called from UI |

### Update Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/updates/plan` | POST | Yes | No | ✅ ExecutionMonitor.tsx |
| `/updates/apply` | POST | Yes | Yes | ✅ ExecutionMonitor.tsx |
| `/updates/rollback` | POST | Yes | Yes | ✅ BackupCenter.tsx |

### Audit Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/audit` | GET | Yes | Yes | ✅ AuditLog.tsx |
| `/audit/jobs/{job_id}` | GET | Yes | Yes | ✅ AuditLog.tsx |

### Workflow Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/workflow/jobs/{job_id}` | GET | Yes | No | ✅ Workflow.tsx, app.tsx |
| `/workflow/jobs/{job_id}/transition` | POST | Yes | No | ✅ Workflow.tsx |
| `/workflow/phases` | GET | Yes | No | ✅ app.tsx |

### Server Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/servers` | GET | Yes | No | ✅ ServersTab.tsx |
| `/servers` | POST | Yes | Yes | ✅ ServersTab.tsx |
| `/servers/{server_id}` | GET | Yes | No | ✅ ServersTab.tsx |
| `/servers/{server_id}` | PATCH | Yes | Yes | ✅ ServersTab.tsx |
| `/servers/{server_id}` | DELETE | Yes | Yes | ✅ ServersTab.tsx |
| `/servers/{server_id}/probe` | POST | Yes | No | ✅ ServersTab.tsx |

### Settings Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/settings` | GET | Yes | No | ✅ Settings.tsx |

### Health Endpoints
| Endpoint | Method | Auth Required | Admin Only | Frontend Integration |
|----------|--------|---------------|------------|---------------------|
| `/health` | GET | No | No | ✅ app.tsx (LiveWire) |
| `/health/ready` | GET | No | No | ⚠️ Not called from frontend |

---

## Frontend Component Inventory

### Pages
| Component | Route/Tab | Purpose | Critical Elements |
|-----------|-----------|---------|-------------------|
| LoginPage | auth=anonymous | User login | username input, password input, submit button, switch to register link |
| RegisterPage | auth=anonymous | User registration | username input, password input, submit button, switch to login link |
| AppShell | auth=authenticated | Main app container | Header, sidebar, tab navigation, footer |

### Tabs/Views
| Tab Name | Component | Admin Only | Critical Elements |
|----------|-----------|------------|-------------------|
| dashboard | Dashboard section | No | Stats cards, workflow steps, quick action buttons |
| schema | SchemaViewer | No | Table list, column details, sample/classify buttons |
| approval | ApprovalCenter | No | Pending items list, approve/reject buttons |
| backup | BackupCenter | Yes | Create backup button, backup list |
| execution | ExecutionMonitor | No | Plan button, Apply button, status display |
| audit | AuditLogView | Yes | Audit entries table |
| workflow | WorkflowView | No | Current phase, transition buttons |
| settings | SettingsView | No | Read-only settings display |
| servers | ServersTab | No | Server list, add/edit/delete (admin), probe |
| users | UsersAdminTab | Yes | Create user form |

### Shared Components
| Component | Purpose | Used By |
|-----------|---------|---------|
| ConnectionForm | SQL Server connection input | AppShell sidebar |
| DiscoveryPanel | Database/schema/table discovery | AppShell sidebar |
| LiveWire | Connection status indicator | AppShell header |

---

## Frontend-Backend Integration Points

### Authentication Flow
1. User enters credentials → POST `/auth/login` or `/auth/register`
2. Token stored in memory → `setAuthToken(token)`
3. All subsequent requests include `Authorization: Bearer {token}` header
4. 401 responses trigger `AuthRequiredError` → logout

### Main Workflow States
1. **Connect** → Test connection, list databases
2. **Discover** → POST `/schema/discover` → creates job_id
3. **Sample** → POST `/sampling/tables/{table_id}` per table
4. **Classify** → POST `/classification/jobs/{job_id}`
5. **Approve** → POST `/approvals` per classification
6. **Backup** → POST `/backups` (admin only)
7. **Execute** → POST `/updates/plan` → POST `/updates/apply` (admin only)
8. **Audit** → GET `/audit/jobs/{job_id}` (admin only)

---

## Known Issues from Baseline

### Backend
1. **Lint errors in scripts/** - 52 ruff errors in debug/diagnostic scripts (not blocking)

### Frontend
1. **npm audit warnings** - 15 vulnerabilities (10 moderate, 5 high) - noted but not blocking per docs

### Infrastructure
1. **No docker-compose at root** - Located at `docker/docker-compose.yml`
2. **Backend .env uses SQLite** - `DATABASE_URL=sqlite:///./app.db` instead of MSSQL
3. **No live MSSQL or Ollama running** - Need to check availability

---

## Next Steps

### Phase 3: Fix Priority Order
1. ✅ Baseline quality gates completed
2. 🔄 Start backend - verify it starts
3. 🔄 Start frontend - verify it starts
4. 🔄 Test login/register flow in browser
5. 🔄 Test connection form with mock/SQLite backend
6. 🔄 Test each tab renders without errors
7. 🔄 Test API integration for each workflow step
8. 🔄 Set up MSSQL container for full workflow testing
9. 🔄 Set up Ollama for classification testing
10. 🔄 Run end-to-end workflow test
11. 🔄 Browser testing with Playwright
12. 🔄 Security verification

