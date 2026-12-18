/**
 * In-memory, Supabase-shaped client for the fixture renderer (DEV / TEST ONLY).
 *
 * Implements just the surface the pages use — `from().select().eq().in().order().single()`,
 * `insert/update/delete`, `rpc()`, `storage.createSignedUrl(s)`, `auth.*` — against the synthetic
 * dataset in ./data.ts. It is aliased in place of `@/integrations/supabase/client` ONLY when Vite
 * runs with `--mode fixtures` (see vite.config.ts). Nothing here ships in the production bundle.
 *
 * ?role=admin renders the app as an organiser (user_roles → admin); default is a guest.
 * The "session" is a synthetic object local to this harness — no token, no network, no auth bypass.
 */
import { IDS, NOW_ISO, tables } from './data';

const params = new URLSearchParams(window.location.search);
const ROLE = params.get('role') === 'admin' ? 'admin' : 'guest';
const CURRENT_USER_ID = ROLE === 'admin' ? IDS.admin : IDS.guest;

type Row = Record<string, any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyObj = any;

const db: Record<string, Row[]> = Object.fromEntries(Object.entries(tables).map(([k, rows]) => [k, rows.map((r) => ({ ...r }))]));

/** Embedded-resource selects: `restaurants(name_ar)` → attach the related row under `restaurants`. */
const EMBED_FK: Record<string, string> = {
  restaurants: 'restaurant_id',
  schedule_items: 'schedule_item_id',
  profiles: 'assigned_to',
};

/** Split a select list on top-level commas only — a nested `table!inner(a,b)` keeps its own commas. */
const splitTopLevel = (cols: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of cols) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
};

const project = (row: Row, cols: string): Row => {
  const parts = splitTopLevel(cols);
  if (parts.length === 1 && parts[0] === '*') return { ...row };
  const out: Row = {};
  parts.forEach((c) => {
    if (c === '*') { Object.assign(out, row); return; }
    const m = c.match(/^(\w+)(?:!inner)?\((.*)\)$/);
    if (m) {
      const table = m[1];
      const fk = EMBED_FK[table];
      const related = (db[table] || []).find((r) => fk && r.id === row[fk]);
      out[table] = related ? project(related, m[2]) : null;
    } else if (c in row) {
      out[c] = row[c];
    }
  });
  return out;
};

class Query {
  private table: string;
  private filters: Array<(r: Row) => boolean> = [];
  private orders: Array<[string, boolean]> = [];
  private limitN: number | null = null;
  private mode: 'select' | 'single' | 'maybeSingle' | 'insert' | 'update' | 'delete' = 'select';
  private cols = '*';
  private countMode: 'exact' | null = null;
  private head = false;
  private payload: Row | Row[] | null = null;

  constructor(table: string) {
    this.table = table;
    if (!db[table]) db[table] = [];
  }

  select(cols: string = '*', opts?: { count?: 'exact'; head?: boolean }) {
    this.cols = cols;
    this.countMode = opts?.count ?? null;
    this.head = !!opts?.head;
    return this;
  }
  eq(col: string, val: unknown) { this.filters.push((r) => r[col] === val); return this; }
  neq(col: string, val: unknown) { this.filters.push((r) => r[col] !== val); return this; }
  gt(col: string, val: unknown) { this.filters.push((r) => r[col] > val); return this; }
  gte(col: string, val: unknown) { this.filters.push((r) => r[col] >= val); return this; }
  lt(col: string, val: unknown) { this.filters.push((r) => r[col] < val); return this; }
  in(col: string, vals: unknown[]) { this.filters.push((r) => vals.includes(r[col])); return this; }
  /** Minimal PostgREST `.or()` parser: `col.eq.value,col.not.is.null` (comma = OR). */
  or(expr: string) {
    const clauses = expr.split(',').map((c) => c.trim()).filter(Boolean).map((c) => {
      const [col, ...ops] = c.split('.');
      return { col, op: ops.join('.'), val: ops[ops.length - 1] };
    });
    this.filters.push((r) => clauses.some(({ col, op, val }) => {
      const v = r[col];
      if (op === 'not.is.null') return v !== null && v !== undefined;
      if (op === 'is.null') return v === null || v === undefined;
      if (op.startsWith('eq.')) return String(v) === val;
      return false;
    }));
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) { this.orders.push([col, opts?.ascending !== false]); return this; }
  limit(n: number) { this.limitN = n; return this; }
  maybeSingle() { this.mode = 'maybeSingle'; return this; }
  single() { this.mode = 'single'; return this; }
  upsert(value: Row, options: {onConflict:string}) {
    const keys=options.onConflict.split(',');
    const hit=db[this.table].find(r=>keys.every(k=>r[k]===value[k]));
    if(hit) { Object.assign(hit,value); return Promise.resolve({data:null,error:null}); }
    return this.insert(value);
  }
  insert(values: Row | Row[]) { this.mode = 'insert'; this.payload = values; return this; }
  update(values: Row) { this.mode = 'update'; this.payload = values; return this; }
  delete() { this.mode = 'delete'; return this; }

  private matching(): Row[] {
    // `schedule_items!inner(...)` selects: a filter on the embedded table (e.g. is_active) applies to the joined row.
    const inner = this.cols.match(/(\w+)!inner\(/);
    const innerTable = inner ? inner[1] : null;
    const innerFk = innerTable ? EMBED_FK[innerTable] : null;
    const joined = (r: Row): Row | null => {
      if (!innerTable || !innerFk) return null;
      const hit = (db[innerTable] || []).find((x) => x.id === r[innerFk]);
      return hit || null;
    };
    let rows = (db[this.table] || []).filter((r) => this.filters.every((f) => f(r) || (joined(r) ? f(joined(r) as Row) : false)));
    for (const [col, asc] of [...this.orders].reverse()) {
      rows = [...rows].sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
    }
    if (this.limitN) rows = rows.slice(0, this.limitN);
    return rows;
  }

  private async exec(): Promise<AnyObj> {
    if (this.countMode === 'exact') return { count: this.matching().length, data: null, error: null };
    if (this.head) return { data: null, error: null };

    if (this.mode === 'insert') {
      const rows = Array.isArray(this.payload) ? this.payload : [this.payload as Row];
      for (const r of rows) {
        const defaults = this.table === 'tournament_registrations' ? { registered_at: NOW_ISO } : {};
        db[this.table].push({ id: crypto.randomUUID(), created_at: NOW_ISO, updated_at: NOW_ISO, ...defaults, ...r });
      }
      return { data: null, error: null };
    }
    if (this.mode === 'update') {
      for (const r of this.matching()) Object.assign(r, this.payload, { updated_at: NOW_ISO });
      return { data: null, error: null };
    }
    if (this.mode === 'delete') {
      const removed = this.matching();
      const ids = new Set(removed.map((r) => r.id));
      db[this.table] = db[this.table].filter((r) => !ids.has(r.id));
      return { data: this.cols === 'id' ? removed.map(({ id }) => ({ id })) : null, error: null };
    }

    const rows = this.matching().map((r) => project(r, this.cols));
    if (this.mode === 'single' || this.mode === 'maybeSingle') {
      const row = rows[0] ?? null;
      return { data: row, error: !row && this.mode === 'single' ? { message: 'JSON object requested, multiple (or no) rows returned' } : null };
    }
    return { data: rows, error: null };
  }

  then(resolve: (v: AnyObj) => unknown, reject?: (e: unknown) => unknown) {
    return this.exec().then(resolve, reject);
  }
}

const user = {
  id: CURRENT_USER_ID,
  aud: 'authenticated',
  role: 'authenticated',
  email: ROLE === 'admin' ? 'organiser@example.test' : 'guest@example.test',
  email_confirmed_at: NOW_ISO,
  created_at: NOW_ISO,
  app_metadata: { provider: 'email' },
  user_metadata: {},
  identities: [],
};

const session = {
  access_token: 'fixture-session-not-a-token',
  refresh_token: 'fixture-session-not-a-token',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer',
  user,
};

const rpcHandlers: Record<string, (args: Record<string, unknown>) => unknown> = {
  has_role: (args) => ROLE === 'admin' && args?._role === 'admin',
  assign_random_room: () => {
    const free = db.room_inventory.find((r) => !r.is_assigned && !r.is_blocked);
    if (!free) return null;
    free.is_assigned = true;
    free.assigned_to = CURRENT_USER_ID;
    free.assigned_at = NOW_ISO;
    const me = db.profiles.find((p) => p.id === CURRENT_USER_ID);
    if (me) { me.room_number = free.room_number; me.room_zone = free.zone; }
    return { ...free };
  },
};

const ticketSvg =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="100%" height="100%" fill="#282137"/><text x="50%" y="50%" fill="#ff6038" font-family="sans-serif" font-size="28" text-anchor="middle">Fixture ticket (synthetic)</text></svg>');

export const supabase: AnyObj = {
  // A local preview reads the fixture rows once. It never opens a Realtime socket.
  channel: () => {
    const local = { on: () => local, subscribe: () => local, unsubscribe: () => undefined };
    return local;
  },
  removeChannel: async () => undefined,
  from: (table: string) => new Query(table),
  rpc: async (name: string, args: Record<string, unknown> = {}) => {
    const handler = rpcHandlers[name];
    if (!handler) return { data: null, error: null };
    return { data: handler(args), error: null };
  },
  functions: {
    invoke: async () => ({ data: null, error: { message: 'Edge Functions are not available in the fixture renderer' } }),
  },
  storage: {
    from: () => ({
      createSignedUrl: async () => ({ data: { signedUrl: ticketSvg }, error: null }),
      createSignedUrls: async (paths: string[]) => ({ data: (paths || []).map((p) => ({ path: p, signedUrl: ticketSvg })), error: null }),
      remove: async () => ({ data: null, error: null }),
      upload: async () => ({ data: null, error: null }),
      getPublicUrl: () => ({ data: { publicUrl: ticketSvg } }),
    }),
  },
  auth: {
    getSession: async () => ({ data: { session } }),
    getUser: async () => ({ data: { user } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
    signInWithPassword: async () => ({ error: null }),
    signInWithOAuth: async () => ({ error: null }),
    signOut: async () => ({ error: null }),
  },
};
