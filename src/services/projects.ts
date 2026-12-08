import type { ProjectRecord, ProjectStatus } from '../project-model';
import { request } from './api';
export const loadRecentProjects = () => request<string[]>('/projects/recent');
export const recordProjectAccess = (id: string) => request<void>('/projects/' + encodeURIComponent(id) + '/access', { method: 'POST' });
export const loadProjects = () => request<ProjectRecord[]>('/projects');
export const persistProjectStatus = (id: string, status: ProjectStatus) => request<ProjectRecord>('/projects/' + encodeURIComponent(id) + '/status', {
 method: 'PATCH',
 body: JSON.stringify({ status }),
});
export const persistProject = ({netProfit: _netProfit, status, ...project}: ProjectRecord) => request<ProjectRecord>(project.updatedAt ? '/projects/' + encodeURIComponent(project.id) : '/projects', {
 method: project.updatedAt ? 'PUT' : 'POST',
 body: JSON.stringify({ ...project, status: status === 'Não informado' ? undefined : status, value: project.valueInformed === false ? null : project.value }),
});
