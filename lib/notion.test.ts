import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPublishedRecipesByType, getRecipesForAdminFromNotion } from './notion';

const fetchMock = vi.fn();
const page = (index: number) => ({
  id: `recipe-${index}`,
  created_time: '2026-12-14T00:00:00Z',
  properties: {
    Title: { title: [{ plain_text: `Recipe ${index}` }] },
    Slug: { rich_text: [{ plain_text: `recipe-${index}` }] },
    Type: { select: { name: 'cooking' } },
    Published: { checkbox: true },
  },
});

const queries = [
  {
    name: 'published recipes',
    read: () => getPublishedRecipesByType('cooking'),
    filter: { and: [
      { property: 'Type', select: { equals: 'cooking' } },
      { property: 'Published', checkbox: { equals: true } },
    ] },
    sorts: [{ property: 'Publish Date', direction: 'descending' }],
  },
  {
    name: 'all admin recipes',
    read: () => getRecipesForAdminFromNotion(),
    filter: undefined,
    sorts: [
      { property: 'Publish Date', direction: 'descending' },
      { timestamp: 'created_time', direction: 'descending' },
    ],
  },
  {
    name: 'admin recipes filtered by type',
    read: () => getRecipesForAdminFromNotion('cooking'),
    filter: { property: 'Type', select: { equals: 'cooking' } },
    sorts: [
      { property: 'Publish Date', direction: 'descending' },
      { timestamp: 'created_time', direction: 'descending' },
    ],
  },
];

describe.each(queries)('Notion pagination: $name', ({ read, filter, sorts }) => {
  beforeEach(() => {
    vi.stubEnv('NOTION_TOKEN', 'test-token');
    vi.stubEnv('NOTION_DATABASE_ID', 'recipe-database');
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('returns every page in order and preserves filters and sorting', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({
        results: Array.from({ length: 100 }, (_, index) => page(index)),
        has_more: true,
        next_cursor: 'second-page',
      }))
      .mockResolvedValueOnce(Response.json({
        results: [page(100)], has_more: true, next_cursor: 'third-page',
      }))
      .mockResolvedValueOnce(Response.json({
        results: [page(101)], has_more: false, next_cursor: null,
      }));

    const recipes = await read();

    expect(recipes.map(({ slug }) => slug)).toEqual(
      Array.from({ length: 102 }, (_, index) => `recipe-${index}`),
    );
    expect(recipes[100]).toMatchObject({ title: 'Recipe 100', type: 'cooking', published: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    fetchMock.mock.calls.forEach(([url, options], index) => {
      expect(url).toBe('https://api.notion.com/v1/databases/recipe-database/query');
      expect(options.method).toBe('POST');
      expect(JSON.parse(options.body)).toEqual({
        ...(filter ? { filter } : {}),
        sorts,
        page_size: 100,
        ...(index ? { start_cursor: index === 1 ? 'second-page' : 'third-page' } : {}),
      });
    });
  });

  it('stops after an empty final page', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ results: [], has_more: false, next_cursor: null }));
    expect(await read()).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects a later page failure instead of returning an incomplete list', async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ results: [page(0)], has_more: true, next_cursor: 'next' }))
      .mockResolvedValueOnce(new Response('Unavailable', { status: 503 }));
    await expect(read()).rejects.toThrow('Notion request failed: 503');
  });

  it('rejects an incomplete pagination response instead of silently truncating', async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ results: [page(0)], has_more: true, next_cursor: null }));
    await expect(read()).rejects.toThrow('without a cursor');
  });

  it('does not request data when Notion is not configured', async () => {
    vi.stubEnv('NOTION_DATABASE_ID', '');
    expect(await read()).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
