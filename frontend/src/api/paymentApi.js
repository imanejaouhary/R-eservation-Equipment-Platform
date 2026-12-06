import axiosClient from './axiosClient'

export const paymentApi = {
  /**
   * Process a standalone payment
   * POST /api/payments
   * @param {Object} data - { reservationId, userId, amount, paymentMethod }
   */
  processPayment: (data) =>
    axiosClient.post('/payments', data),

  /**
   * Get payment details by payment ID
   * GET /api/payments/{id}
   */
  getPaymentById: (id) =>
    axiosClient.get(`/payments/${id}`),

  /**
   * List all payments (admin dashboard)
   * GET /api/payments
   */
  getAllPayments: () =>
    axiosClient.get('/payments'),

  /**
   * Get all payments for a user
   * GET /api/payments/user/{userId}
   */
  getPaymentsByUser: (userId) =>
    axiosClient.get(`/payments/user/${userId}`),

  /**
   * Get all payments for a reservation
   * GET /api/payments/reservation/{reservationId}
   */
  getPaymentsByReservation: (reservationId) =>
    axiosClient.get(`/payments/reservation/${reservationId}`),

  /**
   * Confirm a reservation with payment method.
   * This is the primary endpoint used by reservation-service to trigger payment.
   * POST /api/reservations/{id}/confirm
   * @param {number|string} reservationId
   * @param {Object} data - { paymentMethod: 'CARD'|'CASH'|'VIREMENT' }
   */
  confirmReservation: (reservationId, data) =>
    axiosClient.post(`/reservations/${reservationId}/confirm`, data),
}

export const PAYMENT_METHODS = {
  CARD: 'CARD',
  CASH: 'CASH',
  VIREMENT: 'VIREMENT',
}

export const PAYMENT_STATUS = {
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  PENDING: 'PENDING',
}
