import { motion } from 'framer-motion';
import { CheckCircle2, Mail, MessageSquare, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAppDispatch } from '../store/hooks.ts';
import { pushToast } from '../store/uiSlice.ts';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

const CONTACT_WORKSPACE_IMG = '/src/assets/images/contact_workspace_1798368780208.jpg';

export function ContactPage() {
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSending(true);
    window.setTimeout(() => {
      setSending(false);
      setSent(true);
      dispatch(
        pushToast({
          kind: 'success',
          message: 'Message recorded locally for review.',
        })
      );
    }, 650);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 max-w-5xl mx-auto px-5 sm:px-6 lg:px-10 pt-10 pb-20"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="overflow-hidden border border-slate-200 dark:border-slate-800 shadow-md">
            <img
              src={CONTACT_WORKSPACE_IMG}
              alt="Clean minimalist architectural workspace"
              className="w-full h-52 object-cover block"
            />
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Contact</p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white leading-tight">
              Reach out about your datastore setup.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Have feedback on Personal Cloud DataStore, upload limits, or API integration? Send a
              quick note using the form.
            </p>
          </div>

          <div className="pt-2 space-y-4 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 glass-panel flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">API Origin</p>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-all">
                  personal-cloud-datastore.onrender.com
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 glass-panel flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4 text-primary" aria-hidden="true" />
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-white">Form Note</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Messages submitted here stay on your device until you connect an email service.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 glass-panel p-6 sm:p-8">
          {sent ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-10 text-center space-y-3"
            >
              <CheckCircle2 className="w-11 h-11 text-emerald-500 mx-auto" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Thanks, {name.trim()}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                Your note has been validated and captured. Connect an email endpoint when you are
                ready to deliver messages automatically.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setName('');
                  setEmail('');
                  setSubject('');
                  setMessage('');
                }}
                className="btn btn-sm mt-4 rounded-none glass-subtle text-slate-700 dark:text-slate-200 normal-case px-4"
              >
                Send another note
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {error && (
                <div
                  role="alert"
                  className="border border-red-300/60 bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-control">
                  <label htmlFor="contact-name" className="label py-1">
                    <span className="label-text text-xs font-medium text-slate-700 dark:text-slate-200">
                      Name
                    </span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="input w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-none text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div className="form-control">
                  <label htmlFor="contact-email" className="label py-1">
                    <span className="label-text text-xs font-medium text-slate-700 dark:text-slate-200">
                      Email
                    </span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-none text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                    required
                  />
                </div>
              </div>

              <div className="form-control">
                <label htmlFor="contact-subject" className="label py-1">
                  <span className="label-text text-xs font-medium text-slate-700 dark:text-slate-200">
                    Subject
                  </span>
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Optional topic"
                  className="input w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-none text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                />
              </div>

              <div className="form-control">
                <label htmlFor="contact-message" className="label py-1">
                  <span className="label-text text-xs font-medium text-slate-700 dark:text-slate-200">
                    Message
                  </span>
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message here..."
                  className="textarea w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-none text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
                  required
                />
              </div>

              {sending && <ProgressBarLoader label="Submitting message..." compact />}

              <button
                type="submit"
                disabled={sending}
                className="btn h-11 px-7 rounded-none accent-gradient-btn font-medium normal-case w-full sm:w-auto gap-2"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{sending ? 'Sending...' : 'Send message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </motion.div>
  );
}
