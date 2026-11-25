import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import Card from '@/components/ui/Card';
import ResultValueChart from './ResultValueChart';
import type { ResultGraphResponse } from './types';

const points = Array.from({ length: 96 }, (_, index) => ({
  date: new Date(Date.UTC(2013, index, 2)).toISOString().slice(0, 10),
  value: Math.round(
    10_000_000 + index * 35_000 + Math.sin(index / 4) * 550_000,
  ),
}));

function graphOf(series: typeof points): ResultGraphResponse {
  return {
    portfolioId: 1,
    resultId: 1,
    currency: 'KRW',
    actualStartDate: series[0]!.date,
    actualEndDate: series.at(-1)!.date,
    points: series,
  };
}

const meta = {
  title: 'Rehearsal/Result Value Chart',
  component: ResultValueChart,
  args: {
    graph: graphOf(points),
    intervals: [],
    initialAmount: 10_000_000,
  },
  decorators: [
    (Story) => (
      <div className="page-container py-6">
        <Card>
          <Story />
        </Card>
      </div>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ResultValueChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LongHistory: Story = {
  name: '장기 데이터 · 확대와 기간 전환',
  args: {
    intervals: [
      {
        intervalId: 1,
        types: ['MDD'],
        startDate: '2013-08-02',
        endDate: '2014-04-02',
        returnRate: -0.06,
        assets: [],
      },
    ],
  },
};

export const ShortHistory: Story = {
  name: '단기 데이터 · 기간 버튼 숨김',
  args: { graph: graphOf(points.slice(-9)) },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByLabelText('그래프 조회 기간'),
    ).not.toBeInTheDocument();
  },
};
