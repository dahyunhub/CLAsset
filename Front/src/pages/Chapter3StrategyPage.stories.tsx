import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked, waitFor } from 'storybook/test';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import {
  readChapter3Result,
  writeChapter3Result,
} from '@/features/learning/chapter3Result';
import { LearningStatusProvider } from '@/features/learning/LearningStatusProvider';
import type { Chapter3BacktestResponse } from '@/features/learning/types';
import {
  handleLearningRequest,
  learningStatusOf,
} from '@/mocks/handlers/learning';
import type { MockScenario } from '@/mocks/scenario';
import { mockLearningFetch } from '../../.storybook/learningFetch';
import Chapter3ResultPage from './Chapter3ResultPage';
import Chapter3StrategyPage from './Chapter3StrategyPage';

const strategyPath = '/learning/chapters/3';
const backtestPath = '/api/tutor/learning/backtests/SCENARIO_01';

function mockStrategy(firstExecution: MockScenario | null) {
  return () => {
    let scenario = firstExecution;
    let completedChapters = [1, 2];
    let result: Chapter3BacktestResponse | null = null;

    mocked(loadAuthSession).mockReturnValue({
      userId: -1,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });
    mocked(readChapter3Result).mockImplementation(() => result);
    mocked(writeChapter3Result).mockImplementation((_, execution) => {
      result = execution;
    });

    return mockLearningFetch((request) => {
      const { pathname } = new URL(request.url);
      if (pathname === '/api/learning/status') {
        return Response.json(learningStatusOf(completedChapters));
      }
      if (
        pathname === '/api/learning/chapters/3/complete' &&
        request.method === 'POST'
      ) {
        completedChapters = [1, 2, 3];
        return Response.json({ chapterId: 3, completed: true });
      }

      const executionScenario = pathname === backtestPath ? scenario : null;
      if (pathname === backtestPath) scenario = null;
      return handleLearningRequest(request, executionScenario);
    });
  };
}

const meta = {
  title: 'Learning/Chapter 3 Strategy',
  component: Chapter3StrategyPage,
  parameters: { layout: 'fullscreen' },
  render: () => (
    <MemoryRouter initialEntries={[strategyPath]}>
      <AuthProvider>
        <LearningStatusProvider>
          <main className="page-container py-6">
            <Routes>
              <Route path={strategyPath} element={<Chapter3StrategyPage />} />
              <Route
                path="/learning/chapter3/:scenarioId/result"
                element={<Chapter3ResultPage />}
              />
              <Route
                path="*"
                element={<Navigate to={strategyPath} replace />}
              />
            </Routes>
          </main>
        </LearningStatusProvider>
      </AuthProvider>
    </MemoryRouter>
  ),
  play: async ({ canvas, userEvent }) => {
    const etfPicker = await canvas.findByRole('button', {
      name: '＋ ETF 추가',
    });
    await waitFor(() => expect(etfPicker).toBeEnabled());
    await userEvent.click(etfPicker);
    await userEvent.click(
      await canvas.findByRole('checkbox', { name: /KODEX 200/ }),
    );
    await userEvent.click(canvas.getByRole('button', { name: '선택 완료' }));

    await userEvent.click(
      canvas.getByRole('button', { name: '＋ 단일종목 추가' }),
    );
    await userEvent.click(
      await canvas.findByRole('checkbox', { name: /유진투자증권/ }),
    );
    await userEvent.click(canvas.getByRole('button', { name: '선택 완료' }));

    // 기존 백테스트 응답 예시와 같은 배분을 실제 화면을 통해 입력한다.
    const inputs = [
      ['KODEX 200 투자금', '200'],
      ['유진투자증권 투자금', '100'],
      ['채권 투자금', '400'],
      ['금 투자금', '100'],
      ['현금 투자금', '200'],
    ];
    for (const [label, amount] of inputs) {
      const input = canvas.getByRole('textbox', { name: label });
      await userEvent.clear(input);
      await userEvent.type(input, amount);
    }
    await expect(
      canvas.getByRole('button', { name: '이 전략으로 실행하기' }),
    ).toBeEnabled();
  },
} satisfies Meta<typeof Chapter3StrategyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pending: Story = {
  name: '실행 대기',
  beforeEach: mockStrategy('chapter3-backtest-delay'),
};

export const TimeoutAndRetry: Story = {
  name: '시간 초과 후 재시도',
  beforeEach: mockStrategy('chapter3-backtest-504'),
};

export const Success: Story = {
  name: '실행 성공',
  beforeEach: mockStrategy(null),
};
