import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CompanyResponse, ProjectResponse } from '@/types';

interface AppState {
  // Active selections
  activeCompany: CompanyResponse | null;
  activeProject: ProjectResponse | null;

  // Actions
  setActiveCompany: (company: CompanyResponse | null) => void;
  setActiveProject: (project: ProjectResponse | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeCompany: null,
      activeProject: null,

      setActiveCompany: (company) =>
        set({ activeCompany: company, activeProject: null }),

      setActiveProject: (project) =>
        set({ activeProject: project }),
    }),
    {
      name: 'sentinel_app_state',
    }
  )
);
