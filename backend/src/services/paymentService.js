import crypto from 'node:crypto';
import { env } from '../config/env.js';

export const paymentService = {
  async processDemoPayment({ amount, demoPaymentMethod, holdId, idempotencyKey }) {
    if (env.paymentSimulationDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, env.paymentSimulationDelayMs));
    }

    if (demoPaymentMethod === 'CARD_DECLINED') {
      return {
        success: false,
        failureCode: 'PAYMENT_DECLINED',
        message: 'Simulated payment was declined. You may retry with another payment method before your hold expires.',
      };
    }

    return {
      success: true,
      amount,
      demoPaymentMethod,
      holdId,
      idempotencyKey,
      paymentReference: `DEMO-PAY-${crypto.randomUUID()}`,
    };
  },
};
