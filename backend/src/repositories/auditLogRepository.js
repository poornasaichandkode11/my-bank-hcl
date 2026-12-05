import { AuditLog } from "../models/AuditLog.js";

export class AuditLogRepository {
  create(entry, session) {
    return AuditLog.create([entry], session ? { session } : undefined).then(([created]) => created);
  }
}
