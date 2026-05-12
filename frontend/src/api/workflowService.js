import API from './axios';

const workflowService = {
  createRequest: async (data) => {
    const response = await API.post('/workflows/', data);
    return response.data;
  },
  getRequests: async () => {
    const response = await API.get('/workflows/');
    return response.data;
  },
  getRequestById: async (id) => {
    const response = await API.get(`/workflows/${id}`);
    return response.data;
  },
  reviewRequest: async (id, decision, comment) => {
    const response = await API.patch(`/manager/workflows/${id}/review`, { decision, comment });
    return response.data;
  },
  reassignRequest: async (id, newManagerId) => {
    const response = await API.post(`/manager/workflows/${id}/reassign?new_manager_id=${newManagerId}`);
    return response.data;
  },
  getDefinitions: async () => {
    const response = await API.get('/workflows/definitions');
    return response.data;
  },
  assignWorkflow: async (userId, workflowId) => {
    const response = await API.post(`/manager/assign-workflow/${userId}/${workflowId}`);
    return response.data;
  },
  unassignWorkflow: async (userId, workflowId) => {
    const response = await API.post(`/manager/unassign-workflow/${userId}/${workflowId}`);
    return response.data;
  },
  getAssignedWorkflows: async () => {
    const response = await API.get('/workflows/assigned');
    return response.data;
  },
  createDefinition: async (data) => {
    const response = await API.post('/workflows/definitions', data);
    return response.data;
  },
  deleteDefinition: async (id) => {
    const response = await API.delete(`/workflows/definitions/${id}`);
    return response.data;
  },
  getStats: async () => {
    const response = await API.get('/manager/stats');
    return response.data;
  }
};

export default workflowService;
