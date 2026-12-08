import './Skeleton.css';

export function SkeletonBox({
  width = '100%',
  height = 16,
  circle = false,
  pill = false,
  className = '',
}) {
  return (
    <div
      className={`kst-sk ${circle ? 'kst-sk-circle' : ''} ${
        pill ? 'kst-sk-pill' : ''
      } ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

export function PageRouteSkeleton() {
  return (
    <div className="kst-route-sk-wrap" aria-busy="true" aria-label="Loading page">
      <SkeletonBox className="kst-route-sk-nav" height={58} />
      <div className="kst-route-sk-body">
        <SkeletonBox height={130} />
        <div className="kst-prof-sk-summary">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="kst-prof-sk-stat">
              <SkeletonBox width={38} height={38} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <SkeletonBox width="60%" height={16} />
                <SkeletonBox width="85%" height={11} />
              </div>
            </div>
          ))}
        </div>
        <SkeletonBox height={140} />
        <SkeletonBox height={140} />
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="kst-hero-sk" aria-busy="true" aria-label="Loading banners">
      <SkeletonBox className="kst-hero-sk-box" />
    </div>
  );
}

export function LocationListSkeleton() {
  return (
    <div className="kst-loc-sk-list" aria-busy="true" aria-label="Loading areas">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="kst-loc-sk-row">
          <SkeletonBox width="56%" height={14} />
          <SkeletonBox width={64} height={20} pill />
        </div>
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="kst-prof-sk" aria-busy="true" aria-label="Loading profile">
      <div className="kst-prof-sk-banner">
        <div className="kst-prof-sk-left">
          <SkeletonBox width={48} height={48} circle />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SkeletonBox width={135} height={18} />
            <SkeletonBox width={190} height={13} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <SkeletonBox width={82} height={36} />
          <SkeletonBox width={82} height={36} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {[1, 2, 3].map((i) => (
          <SkeletonBox key={i} width="100%" height={34} />
        ))}
      </div>

      {[1, 2, 3].map((i) => (
        <div key={i} className="kst-prof-sk-card">
          <div className="kst-prof-sk-row">
            <SkeletonBox width={140} height={16} />
            <SkeletonBox width={80} height={22} pill />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <SkeletonBox width={48} height={48} />
            <SkeletonBox width={48} height={48} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <SkeletonBox width="70%" height={14} />
              <SkeletonBox width="40%" height={18} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <SkeletonBox width="50%" height={36} />
            <SkeletonBox width="50%" height={36} />
          </div>
        </div>
      ))}
    </div>
  );
}
