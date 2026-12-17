import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import addonThemes, { withThemeByClassName } from '@storybook/addon-themes';
import { definePreview } from '@storybook/react-vite';

import { TooltipProvider } from '@/components/ui/tooltip';

import '../src/styles/globals.css';

export default definePreview({
  addons: [addonDocs(), addonA11y(), addonThemes()],
  // Adds a documentation page with the props of every component.
  tags: ['autodocs'],
  decorators: [
    // The same class that ThemeProvider sets in the app. Switch it in the toolbar.
    withThemeByClassName({ themes: { light: '', dark: 'dark' }, defaultTheme: 'light' }),
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
  parameters: {
    layout: 'padded',
    // The background belongs to the theme.
    backgrounds: { disable: true },
  },
});
