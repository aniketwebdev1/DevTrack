
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowUpRight, Code2, GitFork, GitPullRequest,
  MapPin, Search, Star, Users, CalendarDays, ExternalLink,
  Sparkles, RefreshCw, LayoutDashboard, BookOpen, Clock3,
  Globe2, Building2, ChevronRight, GitCommitHorizontal,
  X, Trophy
} from 'lucide-react';
import { getEvents, getRepos, getUser, getForkCount } from './api';
import type { GitHubUser, Repo, EventItem } from './types';
import './styles.css';

type Tab = 'overview' | 'repositories' | 'activity';

function StatCard({ icon: Icon, label, value, note }: {
  icon: typeof Activity;
  label: string;
  value: number | string;
  note: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span className="stat-icon"><Icon size={19} /></span>
        <span className="stat-note">{note}</span>
      </div>
      <p className="stat-label">{label}</p>
      <h2>{typeof value === 'number' ? value.toLocaleString() : value}</h2>
    </div>
  );
}

function shortDate(date: string) {
  return new Date(date).toLocaleDateString('en', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

function eventText(event: EventItem) {
  const repo = event.repo?.name ?? 'a repository';
  switch (event.type) {
    case 'PushEvent': return `Pushed code to ${repo}`;
    case 'WatchEvent': return `Starred ${repo}`;
    case 'ForkEvent': return `Forked ${repo}`;
    case 'CreateEvent': return `Created something in ${repo}`;
    case 'PullRequestEvent': return `Updated a pull request in ${repo}`;
    case 'IssuesEvent': return `Worked on an issue in ${repo}`;
    default: return `${event.type.replace('Event', '')} in ${repo}`;
  }
}

function ComparisonRow({ label, first, second }: {
  label: string;
  first: number;
  second: number;
}) {
  const total = first + second;
  const firstPercent = total === 0 ? 50 : (first / total) * 100;

  return (
    <div className="comparison-row">
      <div className="comparison-values">
        <strong>{first.toLocaleString()}</strong>
        <span>{label}</span>
        <strong>{second.toLocaleString()}</strong>
      </div>
      <div className="comparison-track">
        <div className="comparison-first" style={{ width: `${firstPercent}%` }} />
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<GitHubUser | null>(null);
  const [repos, setRepos] = useState<Repo[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [forkCount, setForkCount] = useState<number | null>(null);
  const [forkLoading, setForkLoading] = useState(false);
  const [query, setQuery] = useState('torvalds');
  const [active, setActive] = useState('torvalds');
  const [tab, setTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [compareQuery, setCompareQuery] = useState('');
  const [compareUser, setCompareUser] = useState<GitHubUser | null>(null);
  const [compareRepos, setCompareRepos] = useState<Repo[]>([]);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState('');

  const requestId = useRef(0);
  const compareId = useRef(0);

  const load = async (name: string) => {
    const cleanName = name.trim();

    if (!cleanName) {
      setError('Enter a GitHub username first.');
      return;
    }

    const id = ++requestId.current;
    setLoading(true);
    setError('');
    setCompareUser(null);
    setCompareError('');
    setForkCount(null);
    setForkLoading(true);
    setTab('overview');

    try {
      const [u, r, e] = await Promise.all([
        getUser(cleanName),
        getRepos(cleanName),
        getEvents(cleanName)
      ]);

      if (id !== requestId.current) return;

      setUser(u);
      setRepos(r);
      setEvents(e);
      setActive(u.login);
      setQuery(u.login);
      setLoading(false);

      getForkCount(u.login)
        .then(count => {
          if (id === requestId.current) setForkCount(count);
        })
        .catch(() => {
          if (id === requestId.current) setForkCount(null);
        })
        .finally(() => {
          if (id === requestId.current) setForkLoading(false);
        });

    } catch (err) {
      if (id !== requestId.current) return;
      setError(err instanceof Error ? err.message : 'Something went wrong.');
      setLoading(false);
      setForkLoading(false);
    }
  };

  useEffect(() => {
    void load('torvalds');
  }, []);

  const totalStars = useMemo(
    () => repos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
    [repos]
  );

  const languages = useMemo(() => {
    const counts: Record<string, number> = {};

    repos.forEach(repo => {
      if (repo.language) {
        counts[repo.language] = (counts[repo.language] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [repos]);

  const heatmap = useMemo(() => {
    const days: { date: Date; count: number }[] = [];
    const now = new Date();

    for (let i = 83; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      date.setHours(0, 0, 0, 0);
      days.push({ date, count: 0 });
    }

    events.forEach(event => {
      const eventDate = new Date(event.created_at);
      const day = days.find(item =>
        item.date.toDateString() === eventDate.toDateString()
      );
      if (day) day.count++;
    });

    return days;
  }, [events]);

  const compare = async () => {
    const username = compareQuery.trim();

    if (!username) {
      setCompareError('Please enter a GitHub username.');
      return;
    }

    if (username.toLowerCase() === active.toLowerCase()) {
      setCompareError('Enter a different username to compare.');
      return;
    }

    const id = ++compareId.current;

    setCompareLoading(true);
    setCompareError('');
    setCompareUser(null);
    setCompareRepos([]);

    try {
      const [result, resultRepos] = await Promise.all([
        getUser(username),
        getRepos(username)
      ]);

      if (id !== compareId.current) return;

      setCompareUser(result);
      setCompareRepos(resultRepos);

    } catch (err) {
      if (id !== compareId.current) return;

      setCompareError(
        err instanceof Error
          ? err.message
          : 'Could not find that GitHub user.'
      );

    } finally {
      if (id === compareId.current) {
        setCompareLoading(false);
      }
    }
  };

  const clearComparison = () => {
    compareId.current++;
    setCompareUser(null);
    setCompareRepos([]);
    setCompareQuery('');
    setCompareError('');
    setCompareLoading(false);
  };

  const compareStars = compareRepos.reduce(
    (sum, repo) => sum + repo.stargazers_count, 0
  );

  const firstScore =
    Number(user && compareUser && user.public_repos > compareUser.public_repos) +
    Number(user && compareUser && user.followers > compareUser.followers) +
    Number(user && compareUser && user.following > compareUser.following) +
    Number(user && compareUser && totalStars > compareStars);

  const secondScore =
    Number(user && compareUser && compareUser.public_repos > user.public_repos) +
    Number(user && compareUser && compareUser.followers > user.followers) +
    Number(user && compareUser && compareUser.following > user.following) +
    Number(user && compareUser && compareStars > totalStars);

  const winnerText = !user || !compareUser
    ? ''
    : firstScore > secondScore
      ? `${user.login} wins ${firstScore}-${secondScore}!`
      : secondScore > firstScore
        ? `${compareUser.login} wins ${secondScore}-${firstScore}!`
        : 'It is a tie! Both developers are equally matched.';

  const navItems: { id: Tab; label: string; icon: typeof Activity }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'repositories', label: 'Repositories', icon: BookOpen },
    { id: 'activity', label: 'Activity', icon: Activity }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Code2 size={23} /></div>
          <div>
            <h1>devtrack<span>.</span></h1>
            <small>DEVELOPER ANALYTICS</small>
          </div>
        </div>

        <div className="side-section">
          <p className="side-heading">WORKSPACE</p>
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {tab === item.id && <ChevronRight size={16} className="nav-arrow" />}
              </button>
            );
          })}
        </div>

        <div className="sidebar-bottom">
          <div className="side-promo">
            <div className="promo-icon"><Sparkles size={18} /></div>
            <h3>Track your growth</h3>
            <p>Explore your GitHub journey in one place.</p>
          </div>

          <div className="side-user">
            <div className="side-avatar">
              {user?.avatar_url ? <img src={user.avatar_url} alt="" /> : 'D'}
            </div>
            <div className="side-user-info">
              <strong>{user?.login ?? 'Developer'}</strong>
              <span>GitHub profile</span>
            </div>
            <span className="online-dot" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="breadcrumb">WORKSPACE <span>/</span> ANALYTICS</p>
            <h2>
              {tab === 'overview' ? 'Overview' :
                tab === 'repositories' ? 'Repositories' : 'Activity'}
            </h2>
          </div>

          <div className="topbar-right">
            <span className="live-status"><i /> LIVE DATA</span>
            <button className="refresh-btn" onClick={() => void load(active)} disabled={loading}>
              <RefreshCw size={16} />
              <span>Refresh</span>
            </button>
          </div>
        </header>

        <section className="search-panel">
          <div className="search-copy">
            <span className="eyebrow"><Sparkles size={14} /> DEVELOPER INSIGHTS</span>
            <h2>Know your code.<br /><span>Own your growth.</span></h2>
            <p>Enter any public GitHub username to explore their developer footprint.</p>
          </div>

          <form className="search-box" onSubmit={e => {
            e.preventDefault();
            void load(query);
          }}>
            <Search size={19} />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Enter GitHub username..."
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Loading...' : 'Analyze'} <ArrowUpRight size={16} />
            </button>
          </form>

          <div className="search-decoration decoration-one" />
          <div className="search-decoration decoration-two" />
        </section>

        {error && <div className="error-banner">{error}</div>}

        {loading && !user ? (
          <div className="loading-panel">
            <div className="loader" />
            <h3>Building your developer dashboard...</h3>
            <p>Fetching public GitHub profile data</p>
          </div>
        ) : user ? (
          <>
            <section className="profile-card">
              <div className="profile-main">
                <div className="profile-avatar-wrap">
                  <img src={user.avatar_url} alt="" className="profile-avatar" />
                  <span className="avatar-check"><Activity size={13} /></span>
                </div>

                <div className="profile-details">
                  <div className="profile-name-row">
                    <h2>{user.name || user.login}</h2>
                    <span className="verified-tag"><span /> PUBLIC PROFILE</span>
                  </div>

                  <a className="username" href={user.html_url} target="_blank" rel="noreferrer">
                    @{user.login} <ExternalLink size={13} />
                  </a>

                  <p className="profile-bio">{user.bio || 'This developer has not added a bio yet.'}</p>

                  <div className="profile-meta">
                    {user.location && <span><MapPin size={14} />{user.location}</span>}
                    {user.company && <span><Building2 size={14} />{user.company}</span>}
                    {user.blog && (
                      <a href={user.blog.startsWith('http') ? user.blog : `https://${user.blog}`} target="_blank" rel="noreferrer">
                        <Globe2 size={14} />Website
                      </a>
                    )}
                    <span><CalendarDays size={14} />Joined {new Date(user.created_at).getFullYear()}</span>
                  </div>
                </div>
              </div>

              <a className="github-link" href={user.html_url} target="_blank" rel="noreferrer">
                View GitHub <ArrowUpRight size={16} />
              </a>
            </section>

            <div className="section-heading">
              <div>
                <span className="section-kicker">YOUR NUMBERS</span>
                <h3>Developer overview</h3>
              </div>
              <span className="updated-label"><Clock3 size={14} /> Updated just now</span>
            </div>

            <section className="stats-grid">
              <StatCard icon={BookOpen} label="Public repositories" value={user.public_repos} note="TOTAL PROJECTS" />
              <StatCard icon={Star} label="Total stars" value={totalStars} note="COMMUNITY LOVE" />
              <StatCard icon={Users} label="Followers" value={user.followers} note="YOUR AUDIENCE" />
              <StatCard icon={GitFork} label="Forked repositories" value={forkLoading ? '...' : forkCount ?? '—'} note="PUBLIC FORKS" />
            </section>

            {tab === 'overview' && (
              <div className="dashboard-grid">
                <section className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">CONSISTENCY</span>
                      <h3>Contribution activity</h3>
                    </div>
                    <span className="panel-badge">Last 12 weeks</span>
                  </div>

                  <div className="heatmap-wrap">
                    <div className="heatmap-months">
                      <span>12 weeks ago</span><span>6 weeks ago</span><span>Today</span>
                    </div>
                    <div className="heatmap">
                      {heatmap.map((day, i) => (
                        <div key={i} className={`heat-cell level-${Math.min(day.count, 4)}`}
                          title={`${day.count} public event(s) on ${day.date.toDateString()}`} />
                      ))}
                    </div>
                    <div className="heatmap-legend">
                      <span>Less</span>
                      {[0, 1, 2, 3, 4].map(n => <i key={n} className={`heat-cell level-${n}`} />)}
                      <span>More</span>
                    </div>
                  </div>

                  <div className="activity-foot">
                    <GitCommitHorizontal size={17} />
                    <span>{events.length} recent public events available from GitHub</span>
                  </div>
                </section>

                <section className="panel languages-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">TECH STACK</span>
                      <h3>Top languages</h3>
                    </div>
                    <Code2 size={19} className="muted-icon" />
                  </div>

                  {languages.length ? (
                    <>
                      <div className="language-bars">
                        {languages.map(([language, count], i) => (
                          <div className="language-row" key={language}>
                            <div className="language-info">
                              <span className={`language-dot dot-${i}`} />
                              {language}<strong>{count}</strong>
                            </div>
                            <div className="language-track">
                              <div className={`language-fill fill-${i}`}
                                style={{ width: `${Math.max(8, count / Math.max(...languages.map(x => x[1])) * 100)}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="language-caption">Based on recently updated public repositories.</p>
                    </>
                  ) : <p className="empty-state">No language data available yet.</p>}
                </section>

                <section className="panel repositories-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">RECENT WORK</span>
                      <h3>Latest repositories</h3>
                    </div>
                    <button className="text-action" onClick={() => setTab('repositories')}>
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <div className="repo-list">
                    {repos.slice(0, 5).map(repo => (
                      <a className="repo-row" href={repo.html_url} target="_blank" rel="noreferrer" key={repo.id}>
                        <div className="repo-symbol"><Code2 size={18} /></div>
                        <div className="repo-info">
                          <strong>{repo.name}</strong>
                          <p>{repo.description || 'No description provided.'}</p>
                        </div>
                        <div className="repo-metrics">
                          {repo.language && <span className="repo-language">{repo.language}</span>}
                          <span><Star size={14} />{repo.stargazers_count}</span>
                          <ArrowUpRight size={15} className="repo-arrow" />
                        </div>
                      </a>
                    ))}
                    {!repos.length && <p className="empty-state">No public repositories found.</p>}
                  </div>
                </section>

                <section className="panel compare-panel">
                  <div className="panel-heading">
                    <div>
                      <span className="section-kicker">SIDE BY SIDE</span>
                      <h3>Compare developers</h3>
                    </div>
                    <Users size={19} className="muted-icon" />
                  </div>

                  <p className="compare-description">
                    Compare public profile stats with another developer.
                  </p>

                  <form className="compare-form" onSubmit={e => {
                    e.preventDefault();
                    void compare();
                  }}>
                    <input
                      value={compareQuery}
                      onChange={e => {
                        setCompareQuery(e.target.value);
                        setCompareError('');
                      }}
                      placeholder="GitHub username..."
                    />
                    <button type="submit" disabled={compareLoading}>
                      {compareLoading ? 'Loading...' : 'Compare'}
                    </button>
                  </form>

                  {compareError && <p className="compare-error">{compareError}</p>}

                  {compareUser && (
                    <div className="comparison-results">
                      <div className="comparison-header">
                        <div className="comparison-person">
                          <img src={user.avatar_url} alt="" />
                          <strong>{user.login}</strong>
                        </div>
                        <span className="versus">VS</span>
                        <div className="comparison-person">
                          <img src={compareUser.avatar_url} alt="" />
                          <strong>{compareUser.login}</strong>
                        </div>
                        <button className="comparison-close" onClick={clearComparison} title="Clear comparison">
                          <X size={16} />
                        </button>
                      </div>

                      <ComparisonRow label="Repositories" first={user.public_repos} second={compareUser.public_repos} />
                      <ComparisonRow label="Followers" first={user.followers} second={compareUser.followers} />
                      <ComparisonRow label="Following" first={user.following} second={compareUser.following} />
                      <ComparisonRow label="Stars (loaded repos)" first={totalStars} second={compareStars} />

                      <div className="comparison-winner">
                        <Trophy size={17} />
                        <span>{winnerText}</span>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'repositories' && (
              <section className="panel full-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">PROJECT PORTFOLIO</span>
                    <h3>All repositories</h3>
                  </div>
                  <span className="panel-badge">{repos.length} loaded</span>
                </div>

                <div className="repo-list">
                  {repos.map(repo => (
                    <a className="repo-row" href={repo.html_url} target="_blank" rel="noreferrer" key={repo.id}>
                      <div className="repo-symbol"><Code2 size={18} /></div>
                      <div className="repo-info">
                        <strong>{repo.name}</strong>
                        <p>{repo.description || 'No description provided.'}</p>
                        <small>Updated {shortDate(repo.updated_at)}</small>
                      </div>
                      <div className="repo-metrics">
                        {repo.language && <span className="repo-language">{repo.language}</span>}
                        <span><Star size={14} />{repo.stargazers_count}</span>
                        <span><GitFork size={14} />{repo.forks_count}</span>
                        <ArrowUpRight size={15} className="repo-arrow" />
                      </div>
                    </a>
                  ))}
                  {!repos.length && <p className="empty-state">No public repositories found.</p>}
                </div>
              </section>
            )}

            {tab === 'activity' && (
              <section className="panel full-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">DEVELOPER TIMELINE</span>
                    <h3>Recent public activity</h3>
                  </div>
                  <span className="panel-badge">{events.length} events</span>
                </div>

                <div className="timeline">
                  {events.map(event => (
                    <div className="timeline-item" key={event.id}>
                      <div className="timeline-icon"><GitPullRequest size={17} /></div>
                      <div className="timeline-content">
                        <strong>{eventText(event)}</strong>
                        <span>{event.type.replace('Event', '')}</span>
                      </div>
                      <time>{shortDate(event.created_at)}</time>
                    </div>
                  ))}
                  {!events.length && <p className="empty-state">No recent public activity found.</p>}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="loading-panel">
            <h3>Welcome to DevTrack</h3>
            <p>Search for a GitHub username to get started.</p>
          </div>
        )}

        <footer className="footer">
          <span>© 2026 DEVTRACK</span>
          <span>Built for developers, by developers <span className="footer-heart">♥</span></span>
          <span>POWERED BY GITHUB API</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
