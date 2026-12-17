import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EnvironmentBadge } from '@/app/layouts/EnvironmentBadge';

const env = vi.hoisted(() => ({
  isApiMockingEnabled: false,
  productionOrigin: null as string | null,
}));

vi.mock('@/lib/env', () => ({ env }));

describe('EnvironmentBadge', () => {
  beforeEach(() => {
    env.isApiMockingEnabled = false;
    env.productionOrigin = null;
  });

  it('marks every address except the one of production', () => {
    env.productionOrigin = 'https://app.example.com';
    render(<EnvironmentBadge />);

    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  it('says when the data is made up, whatever the address is', () => {
    env.isApiMockingEnabled = true;
    env.productionOrigin = window.location.origin;
    render(<EnvironmentBadge />);

    expect(screen.getByText('Demo')).toBeInTheDocument();
  });

  it.each([
    ['in production', window.location.origin],
    ['when nobody said where production is', null],
  ])('shows nothing %s', (_case, productionOrigin) => {
    env.productionOrigin = productionOrigin;
    const { container } = render(<EnvironmentBadge />);

    expect(container).toBeEmptyDOMElement();
  });
});
