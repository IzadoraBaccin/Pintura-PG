import type { ProjectRecord } from '../project-model';
import { request } from './api';
export const loadProjects = () => request<ProjectRecord[]>('/projects');
export const persistProject = (project: ProjectRecord) => request<ProjectRecord>(project.updatedAt ? '/projects/' + encodeURIComponent(project.id) : '/projects', { method: project.updatedAt ? 'PUT' : 'POST', body: JSON.stringify(project) });
