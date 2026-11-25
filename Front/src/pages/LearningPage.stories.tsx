import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked, waitFor, within } from 'storybook/test';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import { LearningStatusProvider } from '@/features/learning/LearningStatusProvider';
import { mockLearningContent } from '@/mocks/data/learning';
import {
  handleLearningRequest,
  learningStatusOf,
} from '@/mocks/handlers/learning';
import { mockLearningFetch } from '../../.storybook/learningFetch';
import LearningPage from './LearningPage';

const demoUserId = -101;
const reachedKey = `classet.learning.chapter1-reached.${demoUserId}`;
const firstPage = '/learning/chapters/1/C1-01';
const lastAnsweredBundle = 3;

function mockChapter1(completed: boolean) {
  return () => {
    const content = structuredClone(mockLearningContent);
    if (!completed) {
      const answeredBundle = content.bundles[lastAnsweredBundle - 1]!;
      for (const page of answeredBundle.pages) {
        for (const element of page.elements) {
          if (element.type === 'QUIZ') {
            element.selectedOptionId = element.correctOptionId;
          }
          if (element.type === 'MATCHING') {
            element.selections = Object.fromEntries(
              element.answers.map(({ itemId, optionId }) => [itemId, optionId]),
            );
          }
        }
      }
    }

    window.localStorage.removeItem(reachedKey);
    mocked(loadAuthSession).mockReturnValue({
      userId: demoUserId,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });

    const restoreFetch = mockLearningFetch((request) => {
      switch (new URL(request.url).pathname) {
        case '/api/learning/status':
          return Response.json(learningStatusOf(completed ? [1] : []));
        case '/api/learning/chapters/1':
          return Response.json(content);
        case '/api/learning/progress':
          return request.method === 'PUT'
            ? new Response(null, { status: 204 })
            : Response.json({ chapterId: 1, bundleId: null, pageId: null });
        default:
          return handleLearningRequest(request, null);
      }
    });
    return () => {
      restoreFetch();
      window.localStorage.removeItem(reachedKey);
    };
  };
}

const meta = {
  title: 'Learning/Chapter 1 Table of Contents',
  component: LearningPage,
  parameters: { layout: 'fullscreen' },
  render: () => (
    <MemoryRouter initialEntries={[firstPage]}>
      <AuthProvider>
        <LearningStatusProvider>
          <main className="page-container py-6">
            <Routes>
              <Route
                path="/learning/chapters/1/:pageId?"
                element={<LearningPage />}
              />
              <Route path="*" element={<Navigate to={firstPage} replace />} />
            </Routes>
          </main>
        </LearningStatusProvider>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof LearningPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InProgress: Story = {
  name: '학습 중 · 3번 묶음까지 열림',
  beforeEach: mockChapter1(false),
  play: async ({ canvas }) => {
    const toc = await canvas.findByRole('navigation', { name: '학습 목차' });
    const entries = within(toc).getAllByRole('button');
    await expect(entries).toHaveLength(mockLearningContent.bundles.length);
    for (const entry of entries.slice(0, lastAnsweredBundle)) {
      await expect(entry).toBeEnabled();
    }
    for (const entry of entries.slice(lastAnsweredBundle)) {
      await expect(entry).toBeDisabled();
    }
  },
};

export const Completed: Story = {
  name: '수료 후 · 브라우저 기록 없이 전체 열림',
  beforeEach: mockChapter1(true),
  play: async ({ canvas }) => {
    const toc = await canvas.findByRole('navigation', { name: '학습 목차' });
    const entries = within(toc).getAllByRole('button');
    await expect(entries).toHaveLength(mockLearningContent.bundles.length);
    await waitFor(async () => {
      for (const entry of entries) await expect(entry).toBeEnabled();
    });
    await expect(window.localStorage.getItem(reachedKey)).toBeNull();
  },
};
