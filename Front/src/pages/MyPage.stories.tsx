import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked } from 'storybook/test';
import { MemoryRouter, Route, Routes } from 'react-router';
import AppLayout from '@/components/layout/AppLayout';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import { assetGroups } from '@/features/rehearsal/allocation';
import type { ArchivePortfolioSummary } from '@/features/rehearsal/types';
import { mockLearningFetch as mockStoryFetch } from '../../.storybook/learningFetch';
import MyPage from './MyPage';

// 최근 저장순. 비중은 주식·채권·금·현금 순서로 적는다.
const savedStrategies = (
  [
    ['균형 배분', 0.12, -0.11, [40, 30, 20, 10]],
    ['채권 중심', 0.05, -0.07, [20, 60, 10, 10]],
    ['금 비중 확대', 0.18, -0.13, [30, 20, 40, 10]],
    ['현금 비중 확대', -0.04, -0.09, [20, 20, 10, 50]],
    ['주식 성장형', 0.28, -0.21, [75, 10, 10, 5]],
    ['방어형 배분', 0.09, -0.08, [25, 50, 15, 10]],
    ['시장 추종', 0.21, -0.17, [60, 20, 10, 10]],
  ] as const
).map(
  (
    [title, returnRate, maxDrawdown, weights],
    index,
  ): ArchivePortfolioSummary => ({
    title,
    returnRate,
    maxDrawdown,
    portfolioId: 701 + index,
    startDate: '2020-01-02',
    endDate: '2025-12-30',
    totalAmount: 10_000_000,
    assetRatios: assetGroups.map(({ type }, assetIndex) => ({
      type,
      ratio: weights[assetIndex]! / 100,
    })),
  }),
);

function mockArchive(count: number) {
  return () => {
    let portfolios = savedStrategies.slice(0, count);
    mocked(loadAuthSession).mockReturnValue({
      userId: -103,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });
    return mockStoryFetch((request) => {
      const { pathname, searchParams } = new URL(request.url);
      if (pathname === '/api/archive/list' && request.method === 'GET') {
        return Response.json({ portfolios });
      }
      if (pathname === '/api/archive/delete' && request.method === 'PUT') {
        const portfolioId = Number(searchParams.get('portfolioId'));
        portfolios = portfolios.filter(
          (item) => item.portfolioId !== portfolioId,
        );
        return Response.json({ portfolioId, isSaved: false });
      }
      return null;
    });
  };
}

const meta = {
  title: 'My Page/Archive',
  component: MyPage,
  parameters: { layout: 'fullscreen' },
  render: () => (
    <MemoryRouter initialEntries={['/mypage']}>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/mypage" element={<MyPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof MyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SortingAndPagination: Story = {
  name: '저장순·누적 수익률순과 쪽 이동',
  beforeEach: mockArchive(savedStrategies.length),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: '저장한 전략 7개' }),
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: '저장 일시 역순' }),
    ).toHaveAttribute('aria-pressed', 'true');
  },
};

export const DeleteLastOnPage: Story = {
  name: '2쪽에서 삭제 취소 후 확정',
  beforeEach: mockArchive(4),
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('heading', { name: '저장한 전략 4개' }),
    ).toBeVisible();
  },
};
