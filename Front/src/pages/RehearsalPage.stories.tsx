import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked, waitFor } from 'storybook/test';
import { MemoryRouter, Route, Routes } from 'react-router';
import AppLayout from '@/components/layout/AppLayout';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import { LearningStatusProvider } from '@/features/learning/LearningStatusProvider';
import type { ArchiveListResponse } from '@/features/rehearsal/types';
import { learningStatusOf } from '@/mocks/handlers/learning';
import { handleRehearsalRequest } from '@/mocks/handlers/rehearsal';
import { mockLearningFetch as mockStoryFetch } from '../../.storybook/learningFetch';
import RehearsalPage from './RehearsalPage';

const archivedStrategyId = 11;

const meta = {
  title: 'Rehearsal/Restore Saved Strategy',
  component: RehearsalPage,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    mocked(loadAuthSession).mockReturnValue({
      userId: -104,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });
    return mockStoryFetch(async (request) => {
      if (request.method !== 'GET') return null;
      const { pathname } = new URL(request.url);
      if (pathname === '/api/learning/status') {
        return Response.json(learningStatusOf([1, 2, 3]));
      }

      const response = await handleRehearsalRequest(request, null);
      if (pathname !== '/api/archive/list' || !response?.ok) return response;

      // 상세 조회 예시가 있는 안정형 전략만 선택할 수 있게 한다.
      const { portfolios } = (await response.json()) as ArchiveListResponse;
      return Response.json({
        portfolios: portfolios.filter(
          ({ portfolioId }) => portfolioId === archivedStrategyId,
        ),
      });
    });
  },
  render: () => (
    <MemoryRouter initialEntries={['/rehearsal']}>
      <AuthProvider>
        <LearningStatusProvider>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/rehearsal" element={<RehearsalPage />} />
            </Route>
          </Routes>
        </LearningStatusProvider>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof RehearsalPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StableStrategy: Story = {
  name: '안정형 전략 불러오기와 설정 수정',
  play: async ({ canvas }) => {
    const archive = await canvas.findByRole('button', { name: /보관함 전략/ });
    await waitFor(() => expect(archive).toBeEnabled());
    await expect(canvas.getByLabelText(/^현금 투자금/)).toHaveValue('0');
  },
};
