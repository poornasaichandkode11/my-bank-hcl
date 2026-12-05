import { TransferRequest } from "../models/TransferRequest.js";

export class TransferRequestRepository {
  findByIdempotencyKey(customerId, idempotencyKey) {
    return TransferRequest.findOne({ customerId, idempotencyKey });
  }

  create(transferRequest) {
    return TransferRequest.create(transferRequest);
  }

  findByIdForCustomer(transferRequestId, customerId, { includeOtp = false, session } = {}) {
    let query = TransferRequest.findOne({ _id: transferRequestId, customerId });
    if (includeOtp) query = query.select("+otpHash");
    if (session) query = query.session(session);
    return query;
  }

  async findForCustomer(customerId, { page, limit }) {
    const filter = { customerId };
    const [items, total] = await Promise.all([
      TransferRequest.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      TransferRequest.countDocuments(filter)
    ]);
    return { items, total };
  }

  expireIfNeeded(transferRequestId, customerId, now) {
    return TransferRequest.findOneAndUpdate(
      {
        _id: transferRequestId,
        customerId,
        status: "PENDING_OTP",
        otpExpiresAt: { $lte: now }
      },
      { $set: { status: "EXPIRED", failureCode: "OTP_EXPIRED" } },
      { new: true }
    );
  }

  expireCustomerRequests(customerId, now) {
    return TransferRequest.updateMany(
      { customerId, status: "PENDING_OTP", otpExpiresAt: { $lte: now } },
      { $set: { status: "EXPIRED", failureCode: "OTP_EXPIRED" } }
    );
  }

  failOtpDelivery(transferRequestId, customerId) {
    return TransferRequest.findOneAndUpdate(
      { _id: transferRequestId, customerId, status: "PENDING_OTP" },
      { $set: { status: "FAILED", failureCode: "OTP_DELIVERY_FAILED" } },
      { new: true }
    );
  }

  recordFailedAttempt(transfer, maxAttempts, now) {
    const nextAttempt = transfer.otpVerificationAttempts + 1;
    const update = { $inc: { otpVerificationAttempts: 1 } };
    if (nextAttempt >= maxAttempts) {
      update.$set = { status: "FAILED", failureCode: "OTP_ATTEMPTS_EXCEEDED" };
    }

    return TransferRequest.findOneAndUpdate(
      {
        _id: transfer._id,
        customerId: transfer.customerId,
        status: "PENDING_OTP",
        otpHash: transfer.otpHash,
        otpExpiresAt: { $gt: now },
        otpVerificationAttempts: transfer.otpVerificationAttempts
      },
      update,
      { new: true }
    );
  }

  replaceOtpIfAllowed(transfer, { otpHash, otpExpiresAt, otpSentAt, cooldownCutoff, maxResends }) {
    return TransferRequest.findOneAndUpdate(
      {
        _id: transfer._id,
        customerId: transfer.customerId,
        status: "PENDING_OTP",
        otpExpiresAt: { $gt: otpSentAt },
        otpSentAt: { $lte: cooldownCutoff },
        otpResendCount: { $lt: maxResends }
      },
      {
        $set: {
          otpHash,
          otpExpiresAt,
          otpSentAt,
          otpVerificationAttempts: 0
        },
        $inc: { otpResendCount: 1 }
      },
      { new: true }
    );
  }

  markProcessing(transfer, session, verifiedAt) {
    return TransferRequest.findOneAndUpdate(
      {
        _id: transfer._id,
        customerId: transfer.customerId,
        status: "PENDING_OTP",
        otpHash: transfer.otpHash,
        otpVerificationAttempts: transfer.otpVerificationAttempts,
        otpExpiresAt: { $gt: verifiedAt }
      },
      { $set: { status: "PROCESSING", verifiedAt } },
      { new: true, session }
    );
  }

  updateStatus(transferRequestId, customerId, status, changes, session) {
    return TransferRequest.findOneAndUpdate(
      { _id: transferRequestId, customerId, status: "PROCESSING" },
      { $set: { status, ...changes } },
      { new: true, session }
    );
  }
}
