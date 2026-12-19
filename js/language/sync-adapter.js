import { sanitizeProfile } from "./quiz.js?release=20261219-aeris-task62-fluid-navigation";

export function createLearningSyncAdapter(getApi) {
  const api = () => getApi() || null;
  const recordId = (kind, ...components) => api()?.makeRecordId(kind, components) || "";
  return Object.freeze({
    api,
    recordId,
    groupPrefix(kind, ...components) {
      const id = recordId(kind, ...components);
      return id ? `${id}|` : "";
    },
    timestamp(value) {
      const parsed = new Date(value || "");
      return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
    },
    record(dataType, kind, components, payload, updatedAt = "") {
      return {
        data_type: dataType,
        record_id: recordId(kind, ...components),
        payload,
        // Older localized achievement and wrong-book labels lack an offset.
        // Keep their display value, never reinterpret it using another device's zone.
        updated_at: this.timestamp(["achievement", "wrong_book"].includes(dataType) &&
          updatedAt && !/(?:Z|[+-]\d\d:\d\d)$/i.test(updatedAt) ? new Date(0).toISOString() : updatedAt),
        deleted: false,
      };
    },
    decodeProfile(value) {
      try {
        return sanitizeProfile(decodeURIComponent(value));
      } catch (_) {
        return sanitizeProfile(value);
      }
    },
  });
}
