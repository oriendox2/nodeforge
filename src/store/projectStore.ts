import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { Project, DomainType, Workflow, KBFile } from '../engine/types';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  activeWorkflowId: string | null;
  workflows: Workflow[];
  knowledgeFiles: KBFile[];
  apiKey: string | null;

  // Project actions
  createProject: (name: string, domain: DomainType, rootPath: string) => string;
  deleteProject: (id: string) => void;
  setActiveProject: (id: string | null) => void;
  getActiveProject: () => Project | undefined;

  // Workflow actions
  saveWorkflow: (workflow: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateWorkflow: (id: string, updates: Partial<Workflow>) => void;
  deleteWorkflow: (id: string) => void;
  loadWorkflow: (id: string) => Workflow | undefined;
  setActiveWorkflow: (id: string | null) => void;
  getProjectWorkflows: (projectId: string) => Workflow[];

  // Knowledge base actions
  addKnowledgeFile: (file: Omit<KBFile, 'id' | 'createdAt'>) => string;
  updateFileStatus: (id: string, status: KBFile['parseStatus']) => void;
  removeKnowledgeFile: (id: string) => void;
  getProjectFiles: (projectId: string) => KBFile[];

  // Settings
  setApiKey: (key: string | null) => void;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set, get) => ({
      projects: [],
      activeProjectId: null,
      activeWorkflowId: null,
      workflows: [],
      knowledgeFiles: [],
      apiKey: null,

      // Project actions
      createProject: (name, domain, rootPath) => {
        const id = uuidv4();
        const now = new Date().toISOString();
        const project: Project = {
          id,
          name,
          domain,
          rootPath,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          projects: [...state.projects, project],
          activeProjectId: id,
        }));

        return id;
      },

      deleteProject: (id) => {
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== id),
          activeProjectId: state.activeProjectId === id ? null : state.activeProjectId,
          workflows: state.workflows.filter((w) => w.projectId !== id),
          knowledgeFiles: state.knowledgeFiles.filter((f) => f.projectId !== id),
        }));
      },

      setActiveProject: (id) => {
        set({ activeProjectId: id, activeWorkflowId: null });
      },

      getActiveProject: () => {
        const { projects, activeProjectId } = get();
        return projects.find((p) => p.id === activeProjectId);
      },

      // Workflow actions
      saveWorkflow: (workflow) => {
        const id = uuidv4();
        const now = new Date().toISOString();
        const newWorkflow: Workflow = {
          ...workflow,
          id,
          createdAt: now,
          updatedAt: now,
        };

        set((state) => ({
          workflows: [...state.workflows, newWorkflow],
          activeWorkflowId: id,
        }));

        return id;
      },

      updateWorkflow: (id, updates) => {
        set((state) => ({
          workflows: state.workflows.map((w) =>
            w.id === id
              ? { ...w, ...updates, updatedAt: new Date().toISOString() }
              : w
          ),
        }));
      },

      deleteWorkflow: (id) => {
        set((state) => ({
          workflows: state.workflows.filter((w) => w.id !== id),
          activeWorkflowId: state.activeWorkflowId === id ? null : state.activeWorkflowId,
        }));
      },

      loadWorkflow: (id) => {
        return get().workflows.find((w) => w.id === id);
      },

      setActiveWorkflow: (id) => {
        set({ activeWorkflowId: id });
      },

      getProjectWorkflows: (projectId) => {
        return get().workflows.filter((w) => w.projectId === projectId);
      },

      // Knowledge base actions
      addKnowledgeFile: (file) => {
        const id = uuidv4();
        const newFile: KBFile = {
          ...file,
          id,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          knowledgeFiles: [...state.knowledgeFiles, newFile],
        }));

        return id;
      },

      updateFileStatus: (id, status) => {
        set((state) => ({
          knowledgeFiles: state.knowledgeFiles.map((f) =>
            f.id === id
              ? { ...f, parseStatus: status, parsedAt: status === 'done' ? new Date().toISOString() : f.parsedAt }
              : f
          ),
        }));
      },

      removeKnowledgeFile: (id) => {
        set((state) => ({
          knowledgeFiles: state.knowledgeFiles.filter((f) => f.id !== id),
        }));
      },

      getProjectFiles: (projectId) => {
        return get().knowledgeFiles.filter((f) => f.projectId === projectId);
      },

      // Settings
      setApiKey: (key) => {
        set({ apiKey: key });
      },
    }),
    {
      name: 'nodeforge-project-storage',
      partialize: (state) => ({
        projects: state.projects,
        workflows: state.workflows,
        apiKey: state.apiKey,
      }),
    }
  )
);
