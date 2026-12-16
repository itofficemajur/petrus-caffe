import { pagePaths } from '@/i18n/pathnames';

export { default } from '@/components/layout/route-header';

// Match every static sibling so soft navigation cannot retain a previous menu header.
export function generateStaticParams() {
  return pagePaths
    .filter((path) => path !== '/')
    .map((path) => ({ rest: path.split('/').filter(Boolean) }));
}
