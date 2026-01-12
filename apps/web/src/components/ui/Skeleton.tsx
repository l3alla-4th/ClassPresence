import clsx from 'clsx'

const Skeleton = ({ className }: { className?: string }) => (
  <div className={clsx('animate-pulse rounded-full bg-white/10', className)} />
)

export default Skeleton
