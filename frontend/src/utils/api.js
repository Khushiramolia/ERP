const BASE = process.env.REACT_APP_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export const api = {
  get:    (path)         => request(path),
  post:   (path, body)   => request(path, { method: 'POST',  body }),
  patch:  (path, body)   => request(path, { method: 'PATCH', body }),
  delete: (path)         => request(path, { method: 'DELETE' }),
};

// Accounts
export const accountsApi = {
  list:       (params = {}) => api.get('/accounts?' + new URLSearchParams(params)),
  getTypes:   ()            => api.get('/accounts/types'),
  get:        (id)          => api.get(`/accounts/${id}`),
  create:     (data)        => api.post('/accounts', data),
  update:     (id, data)    => api.patch(`/accounts/${id}`, data),
};

// Journal
export const journalApi = {
  list:    (params = {}) => api.get('/journal?' + new URLSearchParams(params)),
  get:     (id)          => api.get(`/journal/${id}`),
  create:  (data)        => api.post('/journal', data),
  post:    (id)          => api.post(`/journal/${id}/post`),
  reverse: (id, data)    => api.post(`/journal/${id}/reverse`, data),
};

// Reports
export const reportsApi = {
  trialBalance: (params = {}) => api.get('/reports/trial-balance?' + new URLSearchParams(params)),
  profitLoss:   (params = {}) => api.get('/reports/profit-loss?'   + new URLSearchParams(params)),
  balanceSheet: (params = {}) => api.get('/reports/balance-sheet?' + new URLSearchParams(params)),
  ledger:       (id, params)  => api.get(`/reports/ledger/${id}?`  + new URLSearchParams(params)),
  dayBook:      (params = {}) => api.get('/reports/day-book?'      + new URLSearchParams(params)),
};
