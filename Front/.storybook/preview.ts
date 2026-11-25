import type { Preview } from '@storybook/react-vite';
import { sb } from 'storybook/test';
import '@/styles/globals.css';

sb.mock('../src/features/auth/session.ts', { spy: true });
sb.mock('../src/features/learning/chapter2Stage.ts', { spy: true });
sb.mock('../src/features/learning/chapter3Result.ts', { spy: true });

const preview: Preview = {
  parameters: {
    controls: { expanded: true },
  },
};

export default preview;
