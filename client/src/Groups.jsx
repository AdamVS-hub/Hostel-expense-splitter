import { useState } from 'react';
import { Link, replace, useLoaderData, useNavigate, useOutletContext } from 'react-router-dom';
import { BackToGroups } from './Account.jsx';
import { InviteRoommates, JoinByLink } from './Invites.jsx';
import courtyard from './courtyard.svg';

export async function loadGroups({ params, request }) {
  const path = params.groupId ? '/' + encodeURIComponent(params.groupId) : '';
  const res = await fetch('/api/groups' + path, {
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10000)]),
    cache: 'no-store',
  });
  if (res.status === 401) return replace('/login');
  if (res.status === 404 && params.groupId) return null;
  if (!res.ok) throw new Error('Unable to load groups.');
  return res.json();
}

function GroupActions() {
  const [joining, setJoining] = useState(false);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 sm:mb-7">
        <h1 className="groups-title">My groups</h1>
        <div className="grid w-full grid-cols-2 gap-2 text-sm font-semibold sm:w-auto sm:gap-3 sm:text-base">
          <button type="button" aria-expanded={joining} aria-controls="join-by-link"
            onClick={() => setJoining(!joining)}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#125749] bg-white px-2 text-[#125749] hover:bg-[#e8f3ed] aria-expanded:bg-[#e8f3ed] sm:min-h-12 sm:px-4">
            <svg aria-hidden="true" className="size-4 sm:size-5" viewBox="0 0 24 24" fill="none">
              <path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Join group
          </button>
          <Link to="/groups/new" className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#125749] px-2 text-white hover:bg-[#0b443a] sm:min-h-12 sm:px-4">
            <svg aria-hidden="true" className="size-4 sm:size-5" viewBox="0 0 20 20">
              <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Create group
          </Link>
        </div>
      </div>
      <div id="join-by-link">{joining && <JoinByLink />}</div>
    </>
  );
}

function MemberCount({ count }) {
  return <span>{count} {count === 1 ? 'member' : 'members'}</span>;
}

export function MyGroups() {
  const groups = useLoaderData();
  return (
    <>
      <GroupActions />
      {groups.length === 0 ? (
        <section className="grid overflow-hidden rounded-3xl border border-[#d9e4dd] bg-white shadow-sm md:grid-cols-2">
          <div className="flex flex-col items-start justify-center p-5 sm:p-12">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">No groups yet</h2>
            <p className="mt-2 text-[#556965]">Join a group with an invitation link or create one for your roommates.</p>
          </div>
          <img className="h-full max-h-72 w-full object-cover object-bottom md:max-h-none" src={courtyard} alt="" />
        </section>
      ) : (
        <ul className="grid gap-3 sm:gap-4 md:grid-cols-2">
          {groups.map(group => (
            <li key={group.id}>
              <Link to={'/groups/' + group.id}
                className="flex h-full items-center gap-3 rounded-2xl border border-[#dae5de] bg-white p-4 shadow-sm transition hover:border-[#579484] hover:shadow-md sm:gap-4 sm:p-5">
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e0f2d1] text-lg font-bold sm:size-12 sm:text-xl">
                  {Array.from(group.name)[0].toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold wrap-anywhere sm:text-lg">{group.name}</h2>
                  <p className="mt-0.5 text-sm text-[#556965] sm:mt-1">
                    <MemberCount count={group.memberCount} />{group.role === 'admin' && ' · Admin'}
                  </p>
                </div>
                <svg aria-hidden="true" className="size-5 shrink-0 text-[#126553]" viewBox="0 0 20 20" fill="none">
                  <path d="m7.5 5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function CreateGroup() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const name = new FormData(event.currentTarget).get('name').trim();
    if (!name) return setError('Enter a group name.');
    setPending(true);
    setError('');
    try {
      const res = await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
        signal: AbortSignal.timeout(15000),
      });
      if (res.status === 401) return navigate('/login', { replace: true });
      const data = await res.json();
      if (!res.ok) return setError(data.error || 'Couldn’t create this group.');
      await navigate('/groups/' + data.id, { replace: true });
    } catch {
      setError('Couldn’t confirm creation. Check My groups before trying again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <BackToGroups />
      <h1>Create group</h1>
      <p className="subtitle">You’ll be the group admin. Only members can see this group.</p>
      <form method="post" onSubmit={submit} className="space-y-5" aria-busy={pending}>
        <div>
          <label htmlFor="name">Group name</label>
          <div className="field">
            <input name="name" id="name" maxLength={80} placeholder="e.g. Room 302" required />
          </div>
        </div>
        {error && <p role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={pending}>
          {pending ? 'Creating…' : 'Create group'}
        </button>
      </form>
    </div>
  );
}

export function GroupDetails() {
  const group = useLoaderData();
  const user = useOutletContext();
  if (!group) {
    return (
      <>
        <BackToGroups />
        <h1>Group unavailable</h1>
        <p className="subtitle">Check the link or sign in with an account that belongs to this group.</p>
      </>
    );
  }
  return (
    <div className="mx-auto max-w-2xl">
      <BackToGroups />
      <h1 className="wrap-anywhere">{group.name}</h1>
      <p className="subtitle">Private group · <MemberCount count={group.memberCount} /></p>
      {group.role === 'admin' && <InviteRoommates key={group.id} groupId={group.id} />}
      <h2 className="mb-3 text-lg font-bold">Members</h2>
      <ul className="divide-y divide-[#dae5de] rounded-2xl border border-[#dae5de] bg-white">
        {group.members.map(member => (
          <li key={member.id} className="flex items-center gap-3 p-4">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e8f3ed] font-bold">
              {Array.from(member.name)[0].toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 font-semibold wrap-anywhere">
              {member.name}{member.id === user.id && ' (you)'}
            </span>
            {member.role === 'admin' && <span className="rounded-full bg-[#e0f2d1] px-3 py-1 text-sm font-semibold">Admin</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
