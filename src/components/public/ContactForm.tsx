'use client';

import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';
import { createInquirySchema } from '@/lib/validators';
import {
  getButtonRadiusClasses,
  type ButtonRadiusOption,
  type ButtonVariantOption,
} from '@/lib/site-settings';

interface ContactFormProps {
  initialSubject?: string;
  crisisPhone?: string;
  primaryColor?: string;
  accentColor?: string;
  buttonVariant?: ButtonVariantOption;
  buttonRadius?: ButtonRadiusOption;
}

type FieldName = 'name' | 'email' | 'subject' | 'message';
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_LABELS: Record<FieldName, string> = {
  name: 'Your Name',
  email: 'Email Address',
  subject: 'Subject',
  message: 'Message',
};

export function ContactForm({
  initialSubject = '',
  crisisPhone = '70 598 8527',
  primaryColor = '#2D2338',
  accentColor = '#4B7366',
  buttonVariant = 'transparent',
  buttonRadius = 'square',
}: ContactFormProps) {
  const rpc = useMemo(() => createBrowserRpcClient(), []);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState('');
  const { outer: radiusClass } = getButtonRadiusClasses(buttonRadius);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function clearFieldError(field: FieldName) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // 1. Validate client-side first so exact field errors appear immediately
    const parsed = createInquirySchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      const nextFieldErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FieldName | undefined;
        if (key && !nextFieldErrors[key]) {
          nextFieldErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextFieldErrors);
      const summary = Object.entries(nextFieldErrors)
        .map(([k, v]) => `${FIELD_LABELS[k as FieldName]}: ${v}`)
        .join(' ');
      setError(summary || 'Please check the highlighted fields.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await rpc.api.inquiries.$post({
        json: parsed.data,
      });

      const data = (await res.json()) as {
        error?: string | { issues?: Array<{ path?: string[]; message?: string }> };
        fieldErrors?: Record<string, string>;
      };

      if (!res.ok) {
        const serverFieldErrors: FieldErrors = {};

        if (data.fieldErrors) {
          for (const [key, msg] of Object.entries(data.fieldErrors)) {
            if (key in FIELD_LABELS && typeof msg === 'string') {
              serverFieldErrors[key as FieldName] = msg;
            }
          }
        } else if (
          data.error &&
          typeof data.error === 'object' &&
          Array.isArray(data.error.issues)
        ) {
          for (const issue of data.error.issues) {
            const key = issue.path?.[0];
            if (key && key in FIELD_LABELS && issue.message && !serverFieldErrors[key as FieldName]) {
              serverFieldErrors[key as FieldName] = issue.message;
            }
          }
        }

        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors);
          const summary = Object.entries(serverFieldErrors)
            .map(([k, v]) => `${FIELD_LABELS[k as FieldName]}: ${v}`)
            .join(' ');
          setError(summary);
        } else if (typeof data.error === 'string' && data.error.trim()) {
          setError(data.error);
        } else {
          setError('Unable to send message. Please review the form and try again.');
        }
        return;
      }

      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setFieldErrors({});
    } catch {
      setError('Network error while sending your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[#D4DED8] bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF0EC] text-[#355245]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="font-heading mt-4 text-2xl font-semibold text-[#242B28]">
          Message Received
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5A6560]">
          Thank you for reaching out. Your confidential inquiry has been delivered and we
          typically respond within one business day.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          style={
            buttonVariant === 'solid'
              ? { backgroundColor: accentColor, color: '#FFFFFF' }
              : { borderColor: `${primaryColor}4D`, color: primaryColor }
          }
          className={`mt-6 ${radiusClass} border bg-transparent px-5 py-2.5 text-xs font-semibold transition-colors hover:bg-black/[0.04]`}
        >
          Send Another Message
        </button>
      </div>
    );
  }

  const trimmedMessageLen = message.trim().length;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#EAE6EE] bg-white p-5 shadow-2xs sm:rounded-3xl sm:p-8"
    >
      <h2
        style={{ color: primaryColor }}
        className="font-heading text-2xl font-normal sm:text-3xl"
      >
        Send a <em className="italic">confidential</em> message
      </h2>
      <p className="mt-1 text-xs text-[#5A6560]">
        For urgent crises, please call or text {crisisPhone}.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-700 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="inquiry-name"
              className="block text-sm font-medium text-[#242B28]"
            >
              Your Name
            </label>
            <input
              id="inquiry-name"
              type="text"
              required
              aria-invalid={Boolean(fieldErrors.name)}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              placeholder="Alex Morgan"
              className={`mt-1.5 w-full rounded-xl border bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:bg-white focus:outline-none ${
                fieldErrors.name
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#D6CFC1] focus:border-[#355245]'
              }`}
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="inquiry-email"
              className="block text-sm font-medium text-[#242B28]"
            >
              Email Address
            </label>
            <input
              id="inquiry-email"
              type="email"
              required
              aria-invalid={Boolean(fieldErrors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError('email');
              }}
              placeholder="alex@example.com"
              className={`mt-1.5 w-full rounded-xl border bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:bg-white focus:outline-none ${
                fieldErrors.email
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-[#D6CFC1] focus:border-[#355245]'
              }`}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="inquiry-subject"
            className="block text-sm font-medium text-[#242B28]"
          >
            Subject
          </label>
          <input
            id="inquiry-subject"
            type="text"
            required
            aria-invalid={Boolean(fieldErrors.subject)}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              clearFieldError('subject');
            }}
            placeholder="Questions about couples counseling availability"
            className={`mt-1.5 w-full rounded-xl border bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:bg-white focus:outline-none ${
              fieldErrors.subject
                ? 'border-red-400 focus:border-red-500'
                : 'border-[#D6CFC1] focus:border-[#355245]'
            }`}
          />
          {fieldErrors.subject && (
            <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.subject}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="inquiry-message"
              className="block text-sm font-medium text-[#242B28]"
            >
              Message
            </label>
            <span
              className={`text-[11px] font-medium ${
                trimmedMessageLen >= 10
                  ? 'text-[#3E6B5C]'
                  : fieldErrors.message
                    ? 'text-red-600'
                    : 'text-[#6E7772]'
              }`}
            >
              {trimmedMessageLen < 10
                ? `${trimmedMessageLen}/10 characters min`
                : `${trimmedMessageLen} characters`}
            </span>
          </div>
          <textarea
            id="inquiry-message"
            required
            rows={5}
            aria-invalid={Boolean(fieldErrors.message)}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              clearFieldError('message');
            }}
            placeholder="Share a brief note about what you are looking for or any questions you have (at least 10 characters)..."
            className={`mt-1.5 w-full rounded-xl border bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:bg-white focus:outline-none ${
              fieldErrors.message
                ? 'border-red-400 focus:border-red-500'
                : 'border-[#D6CFC1] focus:border-[#355245]'
            }`}
          />
          {fieldErrors.message && (
            <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.message}</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        style={
          buttonVariant === 'solid'
            ? { backgroundColor: accentColor, borderColor: 'transparent', color: '#FFFFFF' }
            : { borderColor: `${primaryColor}4D`, color: primaryColor }
        }
        className={`mt-6 inline-flex w-full items-center justify-center gap-2.5 ${radiusClass} border px-6 py-3 text-xs font-semibold transition-opacity hover:opacity-85 disabled:opacity-60 sm:w-auto`}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Send Confidential Message
          </>
        )}
      </button>
    </form>
  );
}
