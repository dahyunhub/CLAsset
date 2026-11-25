import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, mocked } from 'storybook/test';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import AppLayout from '@/components/layout/AppLayout';
import { AuthProvider } from '@/features/auth/AuthProvider';
import AuthenticatedRoute from '@/features/auth/AuthenticatedRoute';
import GuestOnlyRoute from '@/features/auth/GuestOnlyRoute';
import {
  AUTH_SESSION_CHANGE_EVENT,
  clearAuthSession,
  clearSessionExpired,
  loadAuthSession,
  saveAuthSession,
} from '@/features/auth/session';
import type { AuthResponse, LoginRequest } from '@/features/auth/types';
import { LearningStatusProvider } from '@/features/learning/LearningStatusProvider';
import { handleLearningRequest } from '@/mocks/handlers/learning';
import { mockLearningFetch } from '../../.storybook/learningFetch';
import LearningPage from './LearningPage';
import LoginPage from './LoginPage';

const scenario = 'learning-content-delay';
const returnPath = `/learning/chapters/1/C1-10?mockScenario=${scenario}`;
const demoLogin: LoginRequest = {
  email: 'storybook@example.test',
  password: 'demo-pass',
};
const demoSession: AuthResponse = {
  userId: -102,
  nickname: '예시 학습자',
  accessToken: 'storybook-renewed',
};
const expiredToken = 'storybook-expired';
const invalidCredentials = '이메일 또는 비밀번호를 다시 확인해 주세요.';
const expiredNotice = /로그인 시간이 지나 자동으로 로그아웃됐어요/;

function mockAuthentication(hasExpiredSession: boolean) {
  return () => {
    let session: AuthResponse | null = hasExpiredSession
      ? { ...demoSession, accessToken: expiredToken }
      : null;
    clearSessionExpired();
    mocked(loadAuthSession).mockImplementation(() => session);
    mocked(saveAuthSession).mockImplementation((next) => {
      session = next;
    });
    mocked(clearAuthSession).mockImplementation(() => {
      session = null;
      window.dispatchEvent(new Event(AUTH_SESSION_CHANGE_EVENT));
    });

    const restoreFetch = mockLearningFetch(async (request) => {
      const { pathname } = new URL(request.url);
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        const login = (await request.json()) as LoginRequest;
        if (
          hasExpiredSession &&
          login.email === demoLogin.email &&
          login.password === demoLogin.password
        ) {
          return Response.json(demoSession);
        }
        return Response.json(
          {
            status: 401,
            code: 'INVALID_CREDENTIALS',
            message: invalidCredentials,
          },
          { status: 401 },
        );
      }
      if (request.headers.get('Authorization') === `Bearer ${expiredToken}`) {
        return new Response(null, { status: 401 });
      }
      return handleLearningRequest(request, scenario);
    });
    return () => {
      restoreFetch();
      clearSessionExpired();
    };
  };
}

function ReturnDestination() {
  const { pathname, search } = useLocation();
  return (
    <LearningStatusProvider>
      <p className="mb-4 break-all text-caption text-text-2">
        현재 주소 <code>{pathname + search}</code>
      </p>
      <LearningPage />
    </LearningStatusProvider>
  );
}

const meta = {
  title: 'Auth/Login',
  component: LoginPage,
  parameters: { layout: 'fullscreen' },
  render: (_, { parameters }) => (
    <MemoryRouter initialEntries={[parameters.expired ? returnPath : '/login']}>
      <AuthProvider>
        <Routes>
          <Route element={<AppLayout />}>
            <Route element={<GuestOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route element={<AuthenticatedRoute />}>
              <Route
                path="/learning/chapters/1/:pageId"
                element={<ReturnDestination />}
              />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  ),
} satisfies Meta<typeof LoginPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SessionExpired: Story = {
  name: '세션 만료 후 원래 화면 복귀',
  parameters: { expired: true },
  beforeEach: mockAuthentication(true),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(expiredNotice)).toBeVisible();
  },
};

export const InvalidCredentials: Story = {
  name: '로그인 실패',
  beforeEach: mockAuthentication(false),
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(
      await canvas.findByLabelText(/^이메일/),
      demoLogin.email,
    );
    await userEvent.type(canvas.getByLabelText(/^비밀번호/), 'wrong-password');
    await userEvent.click(canvas.getByRole('button', { name: '로그인' }));
    await expect(await canvas.findByText(invalidCredentials)).toBeVisible();
    await expect(canvas.getByRole('heading', { name: '로그인' })).toBeVisible();
    await expect(canvas.queryByText(expiredNotice)).not.toBeInTheDocument();
  },
};
