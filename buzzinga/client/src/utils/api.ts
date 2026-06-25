const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  games: {
    list: () => request<any[]>('/games'),
    get: (id: string) => request<any>(`/games/${id}`),
    create: (data: any) => request<any>('/games', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/games/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<any>(`/games/${id}`, { method: 'DELETE' }),
    export: (id: string) => request<any>(`/games/${id}/export`),
    import: (data: any) => request<any>('/games/import', { method: 'POST', body: JSON.stringify(data) }),
  },
  sessions: {
    create: (gameId: string, teamMode: boolean) =>
      request<any>('/sessions', { method: 'POST', body: JSON.stringify({ gameId, teamMode }) }),
    get: (pin: string) => request<any>(`/sessions/${pin}`),
    join: (pin: string, name: string, teamId?: string) =>
      request<any>(`/sessions/${pin}/join`, { method: 'POST', body: JSON.stringify({ name, teamId }) }),
    createTeam: (pin: string, name: string, color: string) =>
      request<any>(`/sessions/${pin}/teams`, { method: 'POST', body: JSON.stringify({ name, color }) }),
    getTeams: (pin: string) => request<any[]>(`/sessions/${pin}/teams`),
  },
  templates: {
    list: () => request<any[]>('/templates'),
    save: (name: string, data: any) =>
      request<any>('/templates', { method: 'POST', body: JSON.stringify({ name, data }) }),
    delete: (id: string) => request<any>(`/templates/${id}`, { method: 'DELETE' }),
  },
  media: {
    upload: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API_BASE}/media/upload`, { method: 'POST', body: form });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
  },
  network: {
    info: () => request<{ ip: string; port: number }>('/network-info'),
  },
};
