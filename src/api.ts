
import type { GitHubUser, Repo, EventItem } from './types';

const BASE = 'https://api.github.com';

async function request<T>(path: string): Promise<T> {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (!res.ok) {
      if (res.status === 404) {
        throw new Error('GitHub username not found.');
      }

      if (res.status === 403) {
        throw new Error(
          'GitHub API rate limit reached. Please try again later.'
        );
      }

      throw new Error(`GitHub API error (${res.status}).`);
    }

    return await res.json() as T;
  } catch (error) {
    if (error instanceof Error && error.message !== 'Failed to fetch') {
      throw error;
    }

    throw new Error(
      'Network error: Could not connect to GitHub. Please check your internet.'
    );
  }
}

export const getUser = (name: string) =>
  request<GitHubUser>(
    `/users/${encodeURIComponent(name)}`
  );

export const getRepos = (name: string) =>
  request<Repo[]>(
    `/users/${encodeURIComponent(name)}/repos?per_page=30&sort=updated`
  );

export const getEvents = (name: string) =>
  request<EventItem[]>(
    `/users/${encodeURIComponent(name)}/events/public?per_page=30`
  );

// Count repositories forked by the user
export const getForkCount = async (name: string) => {
  const result = await request<{ total_count: number }>(
    `/search/repositories?q=user:${encodeURIComponent(name)}+fork:only&per_page=1`
  );

  return result.total_count;
};
