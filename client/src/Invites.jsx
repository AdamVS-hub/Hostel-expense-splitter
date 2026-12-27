import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const invitePath = '/invite#invite=';
const invitePrefix = window.location.origin + invitePath;

export function JoinByLink() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  function preview(event) {
    event.preventDefault();
    const value = event.currentTarget.elements.invitation.value.trim();
    const token = value.slice(invitePrefix.length);
    if (!value.startsWith(invitePrefix) || !/^[a-f0-9]{64}$/.test(token)) {
      setError('Paste the full invitation link copied from this app.');
      return;
    }
    navigate(invitePath + token);
  }

  return (
    <form onSubmit={preview} method="post" className="mb-6 rounded-2xl border border-[#cfe3d7] bg-[#e8f3ed] p-4 sm:p-5">
      <label htmlFor="invitation">Invitation link</label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="field min-w-0 flex-1">
          <input id="invitation" name="invitation" inputMode="url" autoFocus autoComplete="off"
            autoCapitalize="none" spellCheck={false} placeholder="Paste your invitation link" required
            aria-invalid={!!error} aria-describedby={error ? 'invite-error' : undefined}
            onChange={() => setError('')} />
        </div>
        <button type="submit" className="min-h-11 cursor-pointer rounded-xl bg-[#125749] px-5 font-semibold text-white hover:bg-[#0b443a]">
          Preview group
        </button>
      </div>
      {error && <p id="invite-error" className="mt-3" role="alert">{error}</p>}
    </form>
  );
}

export function InviteRoommates({ groupId }) {
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!invite) return;
    const timer = setTimeout(() => {
      setInvite(null);
      setMessage('This link expired. Create a new one to invite more people.');
    }, invite.expiresAt - Date.now());
    return () => clearTimeout(timer);
  }, [invite]);

  async function createLink() {
    setPending(true);
    setMessage('');
    try {
      const res = await fetch('/api/groups/' + groupId + '/invites', {
        method: 'POST', signal: AbortSignal.timeout(10000),
      });
      if (res.status === 401) return navigate('/login', { replace: true });
      if (!res.ok) throw new Error();
      const { token, expiresAt } = await res.json();
      // The fragment stays out of HTTP request URLs, including the Vite access log.
      setInvite({
        url: invitePrefix + token,
        expiresAt: new Date(expiresAt),
      });
    } catch {
      setMessage('Couldn’t create an invitation. Please try again.');
    } finally {
      setPending(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(invite.url);
      setMessage('Link copied.');
    } catch {
      setMessage('Select the link above and copy it manually.');
    }
  }

  return (
    <section className="mb-7 rounded-2xl border border-[#cfe3d7] bg-[#e8f3ed] p-5">
      <h2 className="text-lg font-bold">Invite roommates</h2>
      <p className="mt-1 mb-4 text-sm text-[#48665d]">
        Anyone with the link can sign in and join for 24 hours.
      </p>
      {invite && (
        <>
          <input aria-label="Invitation link" readOnly value={invite.url} onFocus={event => event.target.select()}
            className="mb-2 rounded-lg border border-[#cdd9d3] bg-white pl-3 focus:ring-2 focus:ring-[#126553]" />
          <p className="mb-3 text-sm">Expires {invite.expiresAt.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
        </>
      )}
      <button className="primary" disabled={pending} onClick={invite ? copyLink : createLink}>
        {invite ? 'Copy link' : pending ? 'Creating…' : 'Create invite link'}
      </button>
      {message && <p className="mt-2 text-sm" role="status">{message}</p>}
    </section>
  );
}

// Post the token in the request body. The server checks it again when joining.
async function requestInvite(action, token, signal) {
  const res = await fetch('/api/groups/invites/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
    signal,
  });
  if (res.status === 401) return { signIn: true };
  if (res.status === 404) return { unavailable: true };
  if (!res.ok) throw new Error();
  return res.json();
}

export function InvitePage() {
  const { hash } = useLocation();
  return <Invitation key={hash} hash={hash} />;
}

function Invitation({ hash }) {
  const navigate = useNavigate();
  const token = new URLSearchParams(hash.slice(1)).get('invite');
  const [preview, setPreview] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]);
    requestInvite('preview', token, signal).then(data => {
      if (data.signIn) navigate('/login' + hash, { replace: true });
      else setPreview(data);
    }).catch(() => {
      if (!controller.signal.aborted) setError('Couldn’t load this invitation. Check your connection and refresh.');
    });
    return () => controller.abort();
  }, [token, hash, navigate]);

  async function join() {
    setPending(true);
    setError('');
    try {
      const data = await requestInvite('join', token, AbortSignal.timeout(10000));
      if (data.signIn) return navigate('/login' + hash, { replace: true });
      if (data.unavailable) return setPreview(data);
      await navigate('/groups/' + data.id, { replace: true });
    } catch {
      setError('Couldn’t confirm membership. Please try again.');
    } finally {
      setPending(false);
    }
  }

  if (!token || preview?.unavailable) {
    return (
      <>
        <h1>Invitation unavailable</h1>
        <p className="subtitle">This link is invalid or has expired. Ask the group admin for a new link.</p>
        <Link className="primary" to="/groups" replace>My groups</Link>
      </>
    );
  }
  if (!preview) return error ? <p role="alert">{error}</p> : <p role="status">Checking invitation…</p>;
  return (
    <>
      <p className="mb-2 text-sm font-semibold text-[#126553]">Group invitation</p>
      <h1 className="wrap-anywhere">{preview.name}</h1>
      <p className="subtitle">
        {preview.alreadyMember ? 'You’re already a member of this group.' : 'When you join, other members will see your name.'}
      </p>
      {error && <p role="alert">{error}</p>}
      {preview.alreadyMember ? (
        <Link className="primary" to={'/groups/' + preview.id} replace>Open group</Link>
      ) : (
        <button className="primary" onClick={join} disabled={pending}>{pending ? 'Joining…' : 'Join group'}</button>
      )}
      <Link className="mt-5 block text-center font-semibold text-[#126553]" to="/groups" replace>My groups</Link>
    </>
  );
}
