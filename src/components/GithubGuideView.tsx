import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const INDEX_HTML_SNIPPET = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Daily Flow — Track Water, Tasks, Mood, Calendar & Friends</title>
    <meta
      name="description"
      content="Sign in with your Google Account and claim your unique User ID to track 3L water, tasks, mood, calendar, and friends online with live creator updates."
    />
    <meta property="og:title" content="Daily Flow — Track Water, Tasks, Mood, Calendar & Friends" />
    <meta
      property="og:description"
      content="Sign in with your Google Account and claim your unique User ID to track 3L water, tasks, mood, calendar, and friends online with live creator updates."
    />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
      rel="stylesheet"
    />
  </head>
  <body class="bg-[#090D16] text-slate-100 antialiased">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;

export function GithubGuideView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(INDEX_HTML_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-100">GitHub & index.html Guide</h2>
        <p className="text-sm text-slate-400 mt-1">
          How to update your <span className="font-mono text-slate-200">daily-flow</span> repository on GitHub and keep
          Google Sign-In working on <span className="font-mono text-slate-200">rangavikash.github.io</span>.
        </p>
      </div>

      <section className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-100">Final index.html</h3>
            <p className="text-sm text-slate-400">
              Replace the root <span className="font-mono text-xs text-slate-200">index.html</span> in your GitHub repo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="h-9 px-3.5 inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-100 bg-[#0f172a] border border-slate-700 rounded-xl hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy index.html'}
          </button>
        </div>

        <pre className="p-4 bg-[#060912] border border-slate-800 text-slate-200 rounded-xl overflow-x-auto text-xs font-mono leading-relaxed">
          <code>{INDEX_HTML_SNIPPET}</code>
        </pre>
      </section>

      <section className="rounded-2xl bg-[#0b1120]/95 border border-slate-800 divide-y divide-slate-800">
        <div className="p-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-100">01. Update your repository on GitHub</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Open your GitHub repository, click <span className="font-mono text-xs text-slate-200">index.html</span>,
            press the pencil icon to edit, paste the snippet above, and click Commit changes. To sync all React and
            backend files together, use the GitHub button in AI Studio.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-100">02. Authorize rangavikash.github.io in Firebase</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            In Firebase Console → Authentication → Settings → Authorized domains, add{' '}
            <span className="font-mono text-xs text-sky-300">rangavikash.github.io</span> so Google Sign-In popups work
            on your GitHub Pages link without any domain error.
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-100">03. Enable live Gmail OTP delivery</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Create a 16-character App Password in your Google Account (Security → 2-Step Verification → App Passwords)
            and add <span className="font-mono text-xs text-slate-200">GMAIL_USER</span> and{' '}
            <span className="font-mono text-xs text-slate-200">GMAIL_APP_PASSWORD</span> in AI Studio Settings → Secrets
            (never commit passwords to GitHub).
          </p>
        </div>
        <div className="p-5 space-y-1.5">
          <h3 className="text-base font-semibold text-slate-100">04. Broadcast updates to 100+ users</h3>
          <p className="text-sm text-slate-400 leading-relaxed">
            Open Creator Studio inside Daily Flow and publish an update or edit the banner—every signed-in user sees
            your update live without you needing to redeploy GitHub.
          </p>
        </div>
      </section>
    </div>
  );
}
