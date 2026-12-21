"use client";

import {
  CalendarDays,
  FileText,
  MapPin,
  MessageSquareText,
  Paperclip,
  Send,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  getComplaintMessages,
  sendAdminComplaintMessage,
  type ComplaintThreadMessage,
} from "@/app/dashboard/complaint/actions";
import ArchivedBadge from "../ArchivedBadge";
import ComplaintAttachmentImage from "./ComplaintAttachmentImage";
import ComplaintStatusBadge from "./ComplaintStatusBadge";
import type { Complaint } from "@/types/complaint";

type Props = {
  complaint: Complaint | null;
  open: boolean;
  onClose: () => void;
};

export default function ComplaintMessagesDialog({
  complaint,
  open,
  onClose,
}: Props) {
  const [thread, setThread] = useState<{
    complaintId: string;
    messages: ComplaintThreadMessage[];
    error?: string;
  } | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [attachmentExpanded, setAttachmentExpanded] = useState(false);

  function closeDialog() {
    setAttachmentExpanded(false);
    onClose();
  }

  useEffect(() => {
    if (!open || !complaint) return;
    let active = true;
    void getComplaintMessages(complaint.id)
      .then((result) => {
        if (!active) return;
        if (!result.success) {
          setThread({
            complaintId: complaint.id,
            messages: [],
            error: result.error,
          });
          return;
        }
        setThread({ complaintId: complaint.id, messages: result.messages });
      })
      .catch((loadError: unknown) => {
        if (active) {
          setThread({
            complaintId: complaint.id,
            messages: [],
            error:
              loadError instanceof Error
                ? loadError.message
                : "Could not load complaint messages.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [complaint, open]);

  if (!open || !complaint) return null;
  const activeComplaint = complaint;
  const threadForComplaint =
    thread?.complaintId === activeComplaint.id ? thread : null;
  const { category, description } = parseIssue(activeComplaint.issue);

  async function sendReply() {
    const content = draft.trim();
    if (!content || activeComplaint.status === "resolved") return;

    setSending(true);
    setSendError(null);
    try {
      const result = await sendAdminComplaintMessage(activeComplaint.id, content);
      if (!result.success) {
        setSendError(result.error);
        return;
      }
      setThread((current) => ({
        complaintId: activeComplaint.id,
        messages:
          current?.complaintId === activeComplaint.id
            ? [...current.messages, result.message]
            : [result.message],
      }));
      setDraft("");
    } catch (sendError) {
      setSendError(
        sendError instanceof Error ? sendError.message : "Could not send reply."
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={closeDialog}
        aria-label="Close messages dialog"
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="complaint-messages-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl"
      >
        <header className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h2 id="complaint-messages-title" className="text-lg font-bold text-gray-900">
              Messages with Resident
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {complaint.complaintCode} · {complaint.complainantName}
            </p>
          </div>
          <button
            type="button"
            onClick={closeDialog}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <section className="overflow-hidden rounded-lg border border-gray-200">
            <div className="flex items-center justify-between gap-3 bg-emerald-50 px-3 py-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <FileText className="h-4 w-4 text-eco-primary" />
                Complaint Details
              </h3>
              {complaint.archivedAt ? (
                <ArchivedBadge />
              ) : (
                <ComplaintStatusBadge status={complaint.status} />
              )}
            </div>
            <div className="space-y-3 p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <DetailItem icon={Tag} label="Issue Category" value={category} />
                <DetailItem icon={MapPin} label="Barangay" value={complaint.barangay} />
                <DetailItem icon={CalendarDays} label="Date Filed" value={complaint.dateLabel} />
              </div>
              <div>
                <p className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
                  <MessageSquareText className="h-4 w-4 text-gray-500" />
                  Resident&apos;s Complaint
                </p>
                <p className="whitespace-pre-wrap rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-800">
                  {description}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Paperclip className="h-4 w-4 text-gray-500" />
                  Attachment
                </p>
                {complaint.attachmentUrl ? (
                  <button
                    type="button"
                    onClick={() => setAttachmentExpanded(true)}
                    aria-label="Expand complaint photo"
                    className="mt-2 block max-w-xs overflow-hidden rounded-lg text-left"
                  >
                    <ComplaintAttachmentImage
                      src={complaint.attachmentUrl}
                      className="max-h-48 w-full max-w-xs rounded-lg border border-gray-200 object-cover"
                      emptyClassName="h-28 w-full max-w-xs rounded-lg border border-dashed border-gray-300 bg-gray-100"
                    />
                  </button>
                ) : (
                  <p className="mt-1 text-xs italic text-gray-500">
                    No attachment uploaded.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="space-y-2 border-t border-gray-200 pt-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50">
                <MessageSquareText className="h-4 w-4 text-eco-primary" />
              </span>
              Conversation
            </h3>
            <div className="min-h-8 space-y-2">
              {!threadForComplaint ? (
                <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500">
                  Loading messages...
                </p>
              ) : threadForComplaint.error ? (
                <p role="alert" className="text-sm text-red-600">
                  {threadForComplaint.error}
                </p>
              ) : threadForComplaint.messages.length === 0 ? (
                <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500">
                  No messages yet.
                </p>
              ) : (
                threadForComplaint.messages.map((message) => (
                  <div
                    key={message.id}
                    className={`max-w-[90%] rounded-lg border border-gray-100 px-3 py-2 ${
                      message.sender_role === "admin"
                        ? "ml-auto bg-eco-primary/10"
                        : "bg-white"
                    }`}
                  >
                    <p className="text-xs font-semibold text-gray-700">
                      {message.sender_role === "admin" ? "You" : message.sender_name}
                    </p>
                    <p className="whitespace-pre-wrap break-words text-sm text-gray-800">
                      {message.message}
                    </p>
                    <p className="mt-1 text-right text-[11px] text-gray-500">
                      {new Date(message.created_at).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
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

        {complaint.status === "resolved" ? (
          <p className="border-t border-gray-100 px-5 py-3 text-sm text-gray-500">
            This complaint is resolved. Messaging is closed.
          </p>
        ) : (
          <form
            className="space-y-2 border-t border-gray-100 p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void sendReply();
            }}
          >
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Reply to the resident..."
              className="w-full resize-y rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none placeholder:text-gray-500 focus:border-eco-primary focus:ring-2 focus:ring-eco-primary/20"
            />
            {sendError && <p className="text-sm text-red-600">{sendError}</p>}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-eco-primary px-3 py-2 text-sm font-semibold text-white hover:bg-eco-dark disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? "Sending..." : "Send Reply"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

function parseIssue(issue: string): { category: string; description: string } {
  const match = issue.match(/^\[([^\]]+)\]\s*/);
  if (!match) return { category: "Not specified", description: issue };
  return {
    category: match[1],
    description: issue.slice(match[0].length),
  };
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Tag;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 border-gray-200 sm:border-r sm:pr-3 last:border-r-0 last:pr-0">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-500" />
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="break-words text-sm font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  );
}
