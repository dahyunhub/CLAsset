import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  async viteFinal(config) {
    // Stories run with their own fixtures in both dev and the static build.
    if (config.server?.proxy) delete config.server.proxy;
    return config;
  },
};

export default config;
