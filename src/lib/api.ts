// Configurare API centralizată
// Poți schimba VITE_API_BASE_URL în fișierul .env (ex: VITE_API_BASE_URL=http://localhost:8080)
const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || '/api';

export async function fetchFindings() {
  try {
    const res = await fetch(`${API_BASE}/findings`);
    if (!res.ok) throw new Error('Failed to fetch findings');
    return await res.json();
  } catch (error) {
    console.warn('⚠️ API Error (Findings), using fallback:', error);
    return []; // Fallback sigur pentru UI
  }
}

export async function fetchTasks() {
  try {
    const res = await fetch(`${API_BASE}/tasks`);
    if (!res.ok) throw new Error('Failed to fetch tasks');
    return await res.json();
  } catch (error) {
    console.warn('⚠️ API Error (Tasks), using fallback:', error);
    return [];
  }
}

export async function fetchActivityEvents() {
  try {
    const res = await fetch(`${API_BASE}/events`);
    if (!res.ok) throw new Error('Failed to fetch events');
    return await res.json();
  } catch (error) {
    console.warn('⚠️ API Error (Events), using fallback:', error);
    return [];
  }
}
