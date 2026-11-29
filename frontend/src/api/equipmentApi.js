import axiosClient from './axiosClient'

export const equipmentApi = {
  getEquipments: (params) =>
    axiosClient.get('/equipments', { params }),

  getEquipmentById: (id) =>
    axiosClient.get(`/equipments/${id}`),

  createEquipment: (data) =>
    axiosClient.post('/equipments', data),

  updateEquipment: (id, data) =>
    axiosClient.put(`/equipments/${id}`, data),

  updateAvailability: (id, isAvailable) =>
    axiosClient.patch(`/equipments/${id}/availability`, { isAvailable }),

  deleteEquipment: (id) =>
    axiosClient.delete(`/equipments/${id}`),
}
