import { createTamagui } from 'tamagui';
import { config as tamaguiBaseConfig } from '@tamagui/config/v2';

const config = createTamagui({
  ...tamaguiBaseConfig,
  themeClassNameOnRoot: true,
});

export type AppConfig = typeof config;

declare module 'tamagui' {
  // eslint-disable-next-line @typescript-eslint/no-empty-interface
  interface TamaguiCustomConfig extends AppConfig {}
}

export default config;
