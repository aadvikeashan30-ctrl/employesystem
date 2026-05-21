import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

// Employee APIs
export const employeeAPI = {
  getAll: (params) => api.get('/employees', { params }),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/employees/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/employees/${id}`),
};

// Leave APIs
export const leaveAPI = {
  apply: (data) => api.post('/leaves/apply', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getMyLeaves: (params) => api.get('/leaves/my-leaves', { params }),
  getMyBalance: () => api.get('/leaves/my-balance'),
  cancel: (id) => api.put(`/leaves/cancel/${id}`),
  getPolicies: () => api.get('/leaves/policies'),
  getAll: (params) => api.get('/leaves/all', { params }),
  approve: (id) => api.put(`/leaves/approve/${id}`),
  reject: (id, data) => api.put(`/leaves/reject/${id}`, data),
};

// Department APIs
export const departmentAPI = {
  getAll: () => api.get('/departments'),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

// Attendance APIs
export const attendanceAPI = {
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  getMyAttendance: (params) => api.get('/attendance/my-attendance', { params }),
  getTodayStatus: () => api.get('/attendance/today-status'),
  getAll: (params) => api.get('/attendance/all', { params }),
};

// Notification APIs
export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/read/${id}`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

// Holiday APIs
export const holidayAPI = {
  getAll: (params) => api.get('/holidays', { params }),
  create: (data) => api.post('/holidays', data),
  delete: (id) => api.delete(`/holidays/${id}`),
};

// Dashboard APIs
export const dashboardAPI = {
  getEmployee: () => api.get('/dashboard/employee'),
  getHR: () => api.get('/dashboard/hr'),
};

// Report APIs
export const reportAPI = {
  getLeaveReport: (params) => api.get('/reports/leaves', { params }),
  getAttendanceReport: (params) => api.get('/reports/attendance', { params }),
  getDepartmentStats: () => api.get('/reports/departments'),
};

export default api;
