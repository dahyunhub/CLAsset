import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked } from 'storybook/test';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { loadAuthSession } from '@/features/auth/session';
import {
  initialChapter2Allocation,
  writeChapter2Draft,
  type Chapter2Draft,
} from '@/features/learning/chapter2Draft';
import {
  markSituationCleared,
  readClearedSituations,
  situationPath,
} from '@/features/learning/chapter2Stage';
import { LearningStatusProvider } from '@/features/learning/LearningStatusProvider';
import { mockChapter2Situations } from '@/mocks/data/chapter2';
import {
  handleLearningRequest,
  learningStatusOf,
} from '@/mocks/handlers/learning';
import { mockLearningFetch } from '../../.storybook/learningFetch';
import Chapter2AllocationPage from './Chapter2AllocationPage';
import Chapter2ComparePage from './Chapter2ComparePage';

const firstSituation = 'RATE_UP';
const demoUserId = -1;
const entry = situationPath(firstSituation);
const balanced: Chapter2Draft['allocation'] = {
  stock: 40,
  bond: 30,
  gold: 20,
  cash: 10,
};
const reason = '한 자산에 대한 집중을 줄이려 했다';

function seedDraft(
  allocation: Chapter2Draft['allocation'],
  selectedReasons: string[] = [],
) {
  return () =>
    writeChapter2Draft(demoUserId, firstSituation, {
      allocation,
      selectedReasons,
      customReasons: [],
    });
}

const meta = {
  title: 'Learning/Chapter 2 Allocation',
  component: Chapter2AllocationPage,
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    const cleared = new Set<string>();
    mocked(loadAuthSession).mockReturnValue({
      userId: demoUserId,
      nickname: '예시 학습자',
      accessToken: 'storybook-demo',
    });
    for (const { code } of mockChapter2Situations) {
      writeChapter2Draft(demoUserId, code, {
        allocation: initialChapter2Allocation,
        selectedReasons: [],
        customReasons: [],
      });
    }
    mocked(readClearedSituations).mockImplementation(() => [...cleared]);
    mocked(markSituationCleared).mockImplementation((_, code) => {
      cleared.add(code);
    });
    return mockLearningFetch((request) =>
      new URL(request.url).pathname === '/api/learning/status'
        ? Response.json(learningStatusOf([1]))
        : handleLearningRequest(request, null),
    );
  },
  render: () => (
    <MemoryRouter initialEntries={[entry]}>
      <AuthProvider>
        <LearningStatusProvider>
          <main className="page-container py-6">
            <Routes>
              <Route
                path="/learning/chapters/2/:situationCode?"
                element={<Chapter2AllocationPage />}
              />
              <Route
                path="/learning/chapters/2/compare"
                element={<Chapter2ComparePage />}
              />
              <Route path="*" element={<Navigate to={entry} replace />} />
            </Routes>
          </main>
        </LearningStatusProvider>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof Chapter2AllocationPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const UnderTotal: Story = {
  name: '100% 미만',
  beforeEach: seedDraft({ ...balanced, cash: 0 }),
};

export const OverTotal: Story = {
  name: '100% 초과',
  beforeEach: seedDraft({ ...balanced, cash: 20 }),
};

export const MissingReason: Story = {
  name: '100% · 이유 미선택',
  beforeEach: seedDraft(balanced),
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', {
      name: '배분 결과 확인하기',
    });
    await expect(button).toBeDisabled();
  },
};

export const Ready: Story = {
  name: '100% · 결과 확인 가능',
  beforeEach: seedDraft(balanced, [reason]),
  play: async ({ canvas }) => {
    const button = await canvas.findByRole('button', {
      name: '배분 결과 확인하기',
    });
    await expect(button).toBeEnabled();
  },
};
