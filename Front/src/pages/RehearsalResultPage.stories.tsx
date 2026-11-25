import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked } from 'storybook/test';
import { MemoryRouter, Route, Routes } from 'react-router';
import AppLayout from '@/components/layout/AppLayout';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import type {
  SavePortfolioRequest,
  SavePortfolioResponse,
} from '@/features/rehearsal/types';
import { handleInterpretationRequest } from '@/mocks/handlers/interpretation';
import {
  handleRehearsalRequest,
  mockExecutionResult,
} from '@/mocks/handlers/rehearsal';
import { mockLearningFetch as mockStoryFetch } from '../../.storybook/learningFetch';
import RehearsalResultPage from './RehearsalResultPage';

const { portfolioId } = mockExecutionResult;

const meta = {
  title: 'Rehearsal/Save Result',
  component: RehearsalResultPage,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    mocked(loadAuthSession).mockReturnValue({
      userId: -105,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });
    return mockStoryFetch(async (request) => {
      const { pathname } = new URL(request.url);
      if (request.method === 'GET') {
        return (
          (await handleRehearsalRequest(request, null)) ??
          handleInterpretationRequest(request, null)
        );
      }
      if (request.method !== 'PUT' || pathname !== '/api/result/save') {
        return null;
      }

      const body =
        (await request.json()) as Partial<SavePortfolioRequest> | null;
      const title = body?.title;
      if (body?.portfolioId !== portfolioId || !title?.trim()) {
        return Response.json(
          { code: 'INVALID_REQUEST', message: '전략 이름을 확인해 주세요.' },
          { status: 400 },
        );
      }

      // 실제 모달의 저장 중 상태를 시연할 수 있도록 응답을 늦춘다.
      await new Promise((resolve) => setTimeout(resolve, 2000));
      return Response.json({
        portfolioId,
        title,
        isSaved: true,
        savedAt: '2026-09-04T15:30:00+09:00',
      } satisfies SavePortfolioResponse);
    });
  },
  render: () => (
    <MemoryRouter initialEntries={[`/rehearsal/result/${portfolioId}`]}>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route
              path="/rehearsal/result/:portfolioId"
              element={<RehearsalResultPage />}
            />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof RehearsalResultPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SaveStrategy: Story = {
  name: '이름 입력 후 보관함에 저장',
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('button', { name: '이 전략 저장하기' }),
    ).toBeEnabled();
  },
};
