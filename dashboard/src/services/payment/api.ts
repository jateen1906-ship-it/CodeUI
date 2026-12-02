import { http } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { openRazorpayCheckout } from './razorpay';
import { PaymentsSummary, ProjectPayment } from './types';
import { adaptPaymentsSummary, adaptProjectPayment } from './adapters';
import { latestDecidedReview, listProjectSubmissions } from '../review/backend';

function newIdempotencyKey(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}

interface TaskEscrow {
  status: string;
  escrowId: string | null;
  amount: number | null;
  currency: string | null;
}

async function getTaskEscrow(projectId: string): Promise<TaskEscrow> {
  const raw = await http.get<any>(`/api/v1/payment/escrow/${projectId}`);
  return {
    status: String(raw?.status || 'none').toLowerCase(),
    escrowId: raw?.escrowId ? String(raw.escrowId) : null,
    amount: typeof raw?.amount === 'number' ? raw.amount : raw?.amount != null ? Number(raw.amount) : null,
    currency: raw?.currency ? String(raw.currency) : null,
  };
}

/**
 * Issues the freelancer's verified work record once payment has been released. The record
 * requires an APPROVED submission; an existing record (409) is treated as success.
 */
async function issueVerifiedWorkRecord(projectId: string): Promise<void> {
  const submissions = await listProjectSubmissions(projectId);
  const approved = submissions.find((item) => String(item.status).toUpperCase() === 'APPROVED');
  if (!approved || !latestDecidedReview(approved)) return;
  try {
    await http.post('/api/v1/verification/records', {
      project_id: projectId,
      submission_id: approved.id,
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) return;
    throw err;
  }
}

export const paymentApi = {
  getSummary: async (): Promise<PaymentsSummary> => {
    const raw = await http.get<any>('/api/v1/payment/summary');
    return adaptPaymentsSummary(raw);
  },

  getProjectPayment: async (projectId: string, developerName = ''): Promise<ProjectPayment> => {
    const escrow = await getTaskEscrow(projectId);
    return adaptProjectPayment({
      status: escrow.status,
      amount: escrow.amount ?? 0,
      developerName: developerName || 'the developer',
      escrowId: escrow.escrowId,
    });
  },

  /**
   * Authorizes payment for an assigned project: creates the escrow (if none is active yet) and
   * funds it. Payment Service moves a funded escrow to HELD once a freelancer is assigned.
   */
  authorizePayment: async (projectId: string, amount: number, currency = 'INR'): Promise<ProjectPayment> => {
    let escrow = await getTaskEscrow(projectId);
    if (escrow.status === 'none' || !escrow.escrowId) {
      const created = await http.post<any>(
        `/api/v1/payment/projects/${projectId}/escrow`,
        { amount, currency },
        { headers: { 'Idempotency-Key': newIdempotencyKey(`escrow-${projectId}`) } }
      );
      escrow = {
        status: String(created?.status || 'created').toLowerCase(),
        escrowId: String(created?.id),
        amount: Number(created?.amount ?? amount),
        currency: String(created?.currency || currency),
      };
    }
    if (escrow.status === 'created' && escrow.escrowId) {
      // Razorpay Checkout when the backend has live/test keys; simulated funding otherwise.
      const checkout = await http.post<any>(`/api/v1/payment/escrows/${escrow.escrowId}/checkout`, {});
      let funded: any;
      if (checkout?.mode === 'razorpay') {
        const paid = await openRazorpayCheckout({
          keyId: String(checkout.key_id),
          orderId: String(checkout.order_id),
          amountPaise: Number(checkout.amount_paise),
          currency: String(checkout.currency || currency),
          description: 'Project escrow',
        });
        funded = await http.post<any>(`/api/v1/payment/escrows/${escrow.escrowId}/checkout/verify`, paid);
      } else {
        funded = await http.post<any>(
          `/api/v1/payment/escrows/${escrow.escrowId}/fund`,
          { hold_if_assigned: true },
          { headers: { 'Idempotency-Key': newIdempotencyKey(`fund-${escrow.escrowId}`) } }
        );
      }
      escrow = { ...escrow, status: String(funded?.status || 'funded').toLowerCase() };
    }
    if (escrow.status === 'funded' && escrow.escrowId) {
      // Funded before assignment: lock it now. 409 means no freelancer is assigned yet.
      try {
        await http.post<any>(`/api/v1/payment/escrows/${escrow.escrowId}/hold`, {});
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 409)) throw err;
      }
    }
    return paymentApi.getProjectPayment(projectId);
  },

  /** Releases the held escrow (requires an approved review) and issues the verified work record. */
  releasePayment: async (projectId: string, idempotencyKey?: string): Promise<{ state: 'released' }> => {
    const escrow = await getTaskEscrow(projectId);
    if (escrow.status !== 'released') {
      if (!escrow.escrowId) {
        throw new ApiError({
          status: 409,
          code: 'CONFLICT',
          detail: 'No escrow payment exists for this project.',
          correlationId: '',
        });
      }
      await http.post<any>(
        `/api/v1/payment/escrows/${escrow.escrowId}/release`,
        {},
        { headers: { 'Idempotency-Key': idempotencyKey || newIdempotencyKey(`release-${escrow.escrowId}`) } }
      );
    }
    await issueVerifiedWorkRecord(projectId);
    return { state: 'released' };
  },
};
