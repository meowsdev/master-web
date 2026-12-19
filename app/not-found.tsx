import StatusPage, { StatusHomeLink } from '@/components/shared/StatusPage';

export const metadata = { title: 'Page not found | SupeerApp' };

export default function NotFound() {
  return (
    <StatusPage
      iconName="search"
      code="404"
      title="Page not found"
      description="The page you are looking for does not exist or has been moved."
      actions={<StatusHomeLink />}
    />
  );
}
