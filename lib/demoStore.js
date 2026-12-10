// 演示模式数据层
// 没配置 Supabase 时启用：用 localStorage 模拟 auth / profiles / reports 的最小接口，
// 让页面在没有数据库的情况下也能完整点通。配置 .env.local 后自动切回真实 Supabase。

const KEY = 'smart-repair-team01-demo-v1';
const DEMO_EMAIL = 'demo@team01.test';
const DEMO_PASSWORD = '123456';

export { DEMO_EMAIL, DEMO_PASSWORD };

function blank() {
  return { users: [], profiles: [], reports: [], session: null };
}

function newId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function save(state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    /* 存储不可用时静默失败，页面仍可展示空列表 */
  }
}

function seed(state) {
  const user = { id: 'demo-user-0001', email: DEMO_EMAIL, password: DEMO_PASSWORD };
  state.users.push(user);
  state.profiles.push({
    id: user.id,
    display_name: '演示同学',
    group_code: 'team-01',
    created_at: new Date().toISOString(),
  });
  return state;
}

function load() {
  if (typeof window === 'undefined') return blank();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const fresh = seed(blank());
      save(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : seed(blank());
  } catch (e) {
    return seed(blank());
  }
}

function currentUser(state) {
  if (!state.session) return null;
  const user = state.users.find((u) => u.id === state.session.user_id);
  return user ? { id: user.id, email: user.email } : null;
}

function currentProfile(state) {
  if (!state.session) return null;
  return state.profiles.find((p) => p.id === state.session.user_id) || null;
}

class DemoQuery {
  constructor(table) {
    this.table = table;
    this.mode = 'select';
    this.filters = [];
    this.orderBy = null;
    this.singleMode = null;
    this.payload = null;
  }

  select() {
    return this;
  }

  order(col, opts) {
    this.orderBy = { col, ascending: !opts || opts.ascending !== false };
    return this;
  }

  eq(col, value) {
    this.filters.push({ col, value });
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybe';
    return this;
  }

  single() {
    this.singleMode = 'one';
    return this;
  }

  insert(row) {
    this.mode = 'insert';
    this.payload = row;
    return this;
  }

  update(row) {
    this.mode = 'update';
    this.payload = row;
    return this;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }

  matches(row) {
    return this.filters.every((f) => row[f.col] === f.value);
  }

  async exec() {
    const state = load();
    const user = currentUser(state);

    if (this.mode === 'select') {
      if (!user) return { data: null, error: { message: '未登录' } };
      let rows = state[this.table].filter((row) => this.matches(row));
      if (this.table === 'reports') {
        const profile = currentProfile(state);
        rows = rows.filter((row) => row.group_code === (profile ? profile.group_code : ''));
      }
      if (this.orderBy) {
        const { col, ascending } = this.orderBy;
        rows.sort((a, b) => (String(a[col]) < String(b[col]) ? -1 : String(a[col]) > String(b[col]) ? 1 : 0) * (ascending ? 1 : -1));
      }
      rows = rows.map((row) => ({ ...row }));
      if (this.singleMode === 'maybe') return { data: rows[0] || null, error: null };
      if (this.singleMode === 'one') {
        return rows.length === 1 ? { data: rows[0], error: null } : { data: null, error: { message: '预期一条记录' } };
      }
      return { data: rows, error: null };
    }

    if (this.mode === 'insert') {
      if (!user) return { data: null, error: { message: '未登录' } };
      const now = new Date().toISOString();
      const row = { id: newId(), created_at: now, updated_at: now, ...this.payload };
      if (this.table === 'reports') {
        const profile = currentProfile(state);
        if (!profile) return { data: null, error: { message: '请先加入小组' } };
        row.group_code = profile.group_code;
        row.created_by = user.id;
        row.status = row.status || '待处理';
      }
      if (this.table === 'profiles') {
        row.id = user.id;
      }
      state[this.table].push(row);
      save(state);
      return { data: this.singleMode ? { ...row } : [{ ...row }], error: null };
    }

    // update
    if (!user) return { data: null, error: { message: '未登录' } };
    const now = new Date().toISOString();
    let updated = 0;
    state[this.table] = state[this.table].map((row) => {
      if (!this.matches(row)) return row;
      updated += 1;
      return { ...row, ...this.payload, updated_at: now };
    });
    save(state);
    return { data: updated ? [{ ...this.payload }] : [], error: null };
  }
}

export function createDemoClient() {
  return {
    auth: {
      async getUser() {
        const state = load();
        return { data: { user: currentUser(state) }, error: null };
      },
      async getSession() {
        const state = load();
        return {
          data: { session: state.session ? { access_token: 'demo-' + state.session.user_id, user: currentUser(state) } : null },
          error: null,
        };
      },
      async signInWithPassword({ email, password }) {
        const state = load();
        const user = state.users.find((u) => u.email === String(email || '').trim().toLowerCase());
        if (!user || user.password !== password) {
          return { data: { user: null, session: null }, error: { message: '邮箱或密码不正确' } };
        }
        state.session = { user_id: user.id, email: user.email, access_token: 'demo-' + user.id };
        save(state);
        return { data: { user: { id: user.id, email: user.email }, session: state.session }, error: null };
      },
      async signUp({ email, password }) {
        const state = load();
        const normalized = String(email || '').trim().toLowerCase();
        if (!normalized || !password) return { data: { user: null }, error: { message: '请填写邮箱和密码' } };
        if (state.users.some((u) => u.email === normalized)) {
          return { data: { user: null }, error: { message: '这个邮箱已经注册过了' } };
        }
        const user = { id: newId(), email: normalized, password };
        state.users.push(user);
        state.session = { user_id: user.id, email: user.email, access_token: 'demo-' + user.id };
        save(state);
        return { data: { user: { id: user.id, email: user.email }, session: state.session }, error: null };
      },
      async signOut() {
        const state = load();
        state.session = null;
        save(state);
        return { error: null };
      },
    },
    from(table) {
      return new DemoQuery(table);
    },
  };
}
