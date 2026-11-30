import axiosClient from './axiosClient'

export const reservationApi = {
  getReservationsByUser: (userId) =>
    axiosClient.get(`/reservations/user/${userId}`),

  getReservationsByOwner: (ownerId) =>
    axiosClient.get(`/reservations/owner/${ownerId}`),

  getReservationDetails: (id) =>
    axiosClient.get(`/reservations/${id}/details`),

  createReservation: (data) =>
    axiosClient.post('/reservations', data),

  confirmReservation: (id, paymentData) =>
    axiosClient.post(`/reservations/${id}/confirm`, paymentData),

  cancelReservation: (id) =>
    axiosClient.put(`/reservations/${id}/cancel`),

  completeReservation: (id) =>
    axiosClient.put(`/reservations/${id}/complete`),
}
