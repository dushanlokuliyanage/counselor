'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { createBrowserRpcClient } from '@/lib/rpc';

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
  const { outer: radiusClass } = getButtonRadiusClasses(buttonRadius);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await rpc.api.inquiries.$post({
        json: { name, email, subject, message },
      });

      const data = await res.json();
      if (!res.ok) {
        const msg =
          'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Please check your message fields and try again.';
        setError(msg);
        return;
      }

      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setError('Unable to send your inquiry right now. Please try again.');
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

  return (
    <form
      onSubmit={handleSubmit}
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
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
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
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Morgan"
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
            />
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
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Questions about couples counseling availability"
            className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="inquiry-message"
            className="block text-sm font-medium text-[#242B28]"
          >
            Message
          </label>
          <textarea
            id="inquiry-message"
            required
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share a brief note about what you are looking for or any questions you have..."
            className="mt-1.5 w-full rounded-xl border border-[#D6CFC1] bg-[#FAF8F4] px-4 py-3 text-sm text-[#242B28] focus:border-[#355245] focus:bg-white focus:outline-none"
          />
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
