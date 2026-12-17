import { createFileRoute } from '@tanstack/react-router';

import { APP_DESCRIPTION } from '@/app/config/app-description';
import { createPublicPageHead } from '@/app/router/createPageTitle';
import { HomePage } from '@/features/home';

export const Route = createFileRoute('/_main/')({
  head: () => createPublicPageHead({ path: '/', description: APP_DESCRIPTION }),
  component: HomePage,
});
