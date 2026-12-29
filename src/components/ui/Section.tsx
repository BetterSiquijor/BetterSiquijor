import { cn } from '../../lib/utils';
export default function Section({
  children,
  className,
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section className={cn('guide-page', className)} id={id}>
      <div className="container mx-auto">{children}</div>
    </section>
  );
}
