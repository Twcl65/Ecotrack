"use client";

import { ChevronDown, User, X } from "lucide-react";
import { useState } from "react";
import { updateComplaintStatus } from "@/app/dashboard/complaint/actions";
import ArchivedBadge from "../ArchivedBadge";
import ComplaintAttachmentImage from "./ComplaintAttachmentImage";
import ComplaintStatusBadge from "./ComplaintStatusBadge";
import type { Complaint, ComplaintStatus } from "@/types/complaint";
import { COMPLAINT_STATUS_OPTIONS } from "@/types/complaint";

type Props = {
  complaint: Complaint | null;
  open: boolean;
  onClose: () => void;
  onSuccess: (complaint: Complaint) => void;
};

export default function ComplaintDetailsModal({
  complaint,
  open,
  onClose,
  onSuccess,
}: Props) {
  const [statusDraft, setStatusDraft] = useState<ComplaintStatus>("pending");
  const [showStatusUpdate, setShowStatusUpdate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachmentExpanded, setAttachmentExpanded] = useState(false);

  if (!open || !complaint) return null;

  function closeModal() {
    setShowStatusUpdate(false);
    setError(null);
    setAttachmentExpanded(false);
    onClose();
  }

  async function saveStatus(status: ComplaintStatus) {
    setLoading(true);
    setError(null);
    const result = await updateComplaintStatus(complaint!.id, status);
    setLoading(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    if (result.complaint) onSuccess(result.complaint);
    setShowStatusUpdate(false);
    if (status === "resolved") closeModal();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={closeModal} aria-hidden />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Complaints Details</h2>
            <div className="mt-2 flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800">
                {complaint.complaintCode}
              </span>
              {complaint.archivedAt ? (
                <ArchivedBadge />
              ) : (
                <ComplaintStatusBadge status={complaint.status} />
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={closeModal}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <DetailBlock label="Complainant">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {complaint.complainantName}
                </p>
                <p className="text-sm text-gray-500">{complaint.phone}</p>
              </div>
            </div>
          </DetailBlock>

          <DetailBlock label="Barangay">
            <p className="text-sm text-gray-800">{complaint.barangay}</p>
          </DetailBlock>

          <DetailBlock label="Issue">
            <p className="text-sm text-gray-800">{complaint.issue}</p>
          </DetailBlock>

          <DetailBlock label="Date Filed">
            <p className="text-sm text-gray-800">{complaint.dateLabel}</p>
            <p className="text-sm text-gray-500">{complaint.timeLabel}</p>
          </DetailBlock>

          <DetailBlock label="Attachment">
            <button
              type="button"
              onClick={() =>
                complaint.attachmentUrl && setAttachmentExpanded(true)
              }
              disabled={!complaint.attachmentUrl}
              aria-label={
                complaint.attachmentUrl
                  ? "Expand complaint photo"
                  : "No complaint photo"
              }
              className="block max-w-xs overflow-hidden rounded-lg text-left disabled:cursor-default"
            >
              <ComplaintAttachmentImage
                src={complaint.attachmentUrl}
                className="max-h-48 w-full max-w-xs rounded-lg border border-gray-200 object-cover"
                emptyClassName="h-28 w-full max-w-xs rounded-lg border border-dashed border-gray-300 bg-gray-100"
              />
            </button>
          </DetailBlock>

          {showStatusUpdate && !complaint.archivedAt && (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">
                New Status
              </label>
              <div className="relative">
                <select
                  value={statusDraft}
                  onChange={(e) =>
                    setStatusDraft(e.target.value as ComplaintStatus)
                  }
                  className="w-full appearance-none rounded-lg border border-gray-200 bg-white py-2.5 px-3 pr-8 text-sm outline-none focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
                >
                  {COMPLAINT_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => saveStatus(statusDraft)}
                className="mt-2 rounded-lg bg-eco-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-eco-dark disabled:opacity-60"
              >
                {loading ? "Saving..." : "Save Status"}
              </button>
            </div>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        {!complaint.archivedAt ? (
        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <button
            type="button"
            onClick={() => {
              if (showStatusUpdate) {
                setShowStatusUpdate(false);
              } else {
                setStatusDraft(complaint.status);
                setShowStatusUpdate(true);
              }
            }}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Update Status
          </button>
          <button
            type="button"
            disabled={loading || complaint.status === "resolved"}
            onClick={() => saveStatus("resolved")}
            className="rounded-lg bg-eco-primary px-4 py-2 text-sm font-semibold text-white hover:bg-eco-dark disabled:opacity-60"
          >
            Mark as Resolved
          </button>
        </div>
        ) : null}
      </div>
      {attachmentExpanded && complaint.attachmentUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded complaint photo"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setAttachmentExpanded(false)}
        >
          <button
            type="button"
            onClick={() => setAttachmentExpanded(false)}
            className="absolute right-4 top-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
            aria-label="Close expanded complaint photo"
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={complaint.attachmentUrl}
            alt="Expanded complaint photo"
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}

function DetailBlock({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-1 text-sm font-bold text-gray-900">{label}</p>
      {children}
    </div>
  );
}
