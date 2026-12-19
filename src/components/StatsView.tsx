import React, { useMemo, useState } from 'react';
import type {
  CatalogueItem,
  Category,
  Lifepath,
  MissionItem,
  MissionType,
  NcpdScanItem,
  NcpdScanType,
  UserEntry
} from '../types';
import type { VehicleSubView, WeaponSubView } from './Sidebar';
import { normalizeQuestTitle } from '../utils/missionLinks';

interface StatsViewProps {
  profileName: string;
  lifepath: Lifepath;
  items: CatalogueItem[];
  missions: MissionItem[];
  ncpdScans: NcpdScanItem[];
  entries: Record<string, UserEntry>;
  blockedItemsById: Record<string, string>;
  blockedMissionsByNorm: Record<string, string>;
  undecidedOverflowTotal?: number;
  undecidedOverflowByType?: Record<string, number>;
  onOpenCatalogue: (opts: {
    category?: Category | 'All';
    weaponView?: WeaponSubView;
    vehicleView?: VehicleSubView;
  }) => void;
  onOpenMissable: () => void;
  onOpenMissions: () => void;
  onOpenNcpd: () => void;
}

interface PieSegment {
  id: string;
  label: string;
  done: number;
  total: number;
  color: string;
  onClick?: () => void;
}

const MultiSegmentPie: React.FC<{
  segments: PieSegment[];
  grandTotal: number;
  size: number;
  strokeWidth: number;
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  centerSub?: string;
  large?: boolean;
}> = ({
  segments,
  grandTotal,
  size,
  strokeWidth,
  hoveredId,
  onHover,
  centerSub,
  large = false
}) => {
  const totalDone = segments.reduce((sum, s) => sum + s.done, 0);
  const pct = grandTotal > 0 ? Math.min(100, Math.round((totalDone / grandTotal) * 100)) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  // Build sequential arcs around the circle based on done / grandTotal
  let cumulativeFrac = 0;
  const arcs = segments
    .filter((s) => s.done > 0 && grandTotal > 0)
    .map((s) => {
      const frac = Math.min(1 - cumulativeFrac, s.done / grandTotal);
      const startDeg = -90 + cumulativeFrac * 360;
      cumulativeFrac += frac;
      const arcLen = frac * circumference;
      return {
        ...s,
        startDeg,
        arcLen
      };
    });

  const hoveredSeg = hoveredId ? segments.find((s) => s.id === hoveredId) || null : null;
  const hoveredPct =
    hoveredSeg && hoveredSeg.total > 0
      ? Math.min(100, Math.round((hoveredSeg.done / hoveredSeg.total) * 100))
      : null;

  return (
    <div className="pie-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="pie-svg">
        {/* Base remaining track */}
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />

        {/* Colored completed segments */}
        {arcs.map((arc) => {
          const isDimmed = hoveredId !== null && hoveredId !== arc.id;
          const isActive = hoveredId === arc.id;
          return (
            <circle
              key={arc.id}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={isActive ? strokeWidth + 3 : strokeWidth}
              strokeDasharray={`${arc.arcLen} ${circumference}`}
              transform={`rotate(${arc.startDeg} ${cx} ${cy})`}
              className="pie-seg-arc"
              style={{ opacity: isDimmed ? 0.28 : 1 }}
              onMouseEnter={() => onHover(arc.id)}
              onMouseLeave={() => onHover(null)}
            />
          );
        })}
      </svg>

      <div className="pie-center">
        {hoveredSeg ? (
          <>
            <span
              className={`pie-pct mono${large ? ' pie-pct-large' : ''}`}
              style={{ color: hoveredSeg.color }}
            >
              {hoveredPct}%
            </span>
            <span className="pie-center-sub pie-center-hover-label">{hoveredSeg.label}</span>
          </>
        ) : (
          <>
            <span className={`pie-pct mono${large ? ' pie-pct-large' : ''}`}>{pct}%</span>
            {centerSub && <span className="pie-center-sub">{centerSub}</span>}
          </>
        )}
      </div>
    </div>
  );
};

const PillarPiePanel: React.FC<{
  title: string;
  subtitle: string;
  segments: PieSegment[];
  totalDone: number;
  totalGoal: number;
  onTitleClick: () => void;
  extras?: Array<{
    id: string;
    label: string;
    done: number;
    total: number;
    notCompletable?: boolean;
    reason?: string;
    onClick: () => void;
  }>;
}> = ({ title, subtitle, segments, totalDone, totalGoal, onTitleClick, extras }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const remaining = Math.max(0, totalGoal - totalDone);

  return (
    <section className="mpie-panel">
      <div className="mpie-panel-head">
        <button type="button" className="mpie-panel-title-btn" onClick={onTitleClick}>
          <span className="mpie-panel-title">{title}</span>
          <span className="mpie-panel-sub">{subtitle}</span>
        </button>
        <div className="mpie-panel-fraction mono">
          <strong>{totalDone}</strong> / {totalGoal}
        </div>
      </div>

      <div className="mpie-chart-stage">
        <MultiSegmentPie
          segments={segments}
          grandTotal={totalGoal}
          size={118}
          strokeWidth={13}
          hoveredId={hoveredId}
          onHover={setHoveredId}
          centerSub={remaining === 0 && totalGoal > 0 ? 'Complete' : `${remaining} left`}
        />
      </div>

      <div className="mpie-legend">
        {segments.map((seg) => {
          const pct = seg.total > 0 ? Math.min(100, Math.round((seg.done / seg.total) * 100)) : 0;
          const isHovered = hoveredId === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              className={`mpie-legend-row${isHovered ? ' active' : ''}`}
              onMouseEnter={() => setHoveredId(seg.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={seg.onClick}
            >
              <span className="mpie-swatch" style={{ background: seg.color }} />
              <span className="mpie-legend-label">{seg.label}</span>
              <span className="mpie-legend-nums mono">
                <span className="mpie-legend-done">{seg.done}</span>/{seg.total}
              </span>
              <span className="mpie-legend-pct mono">{pct}%</span>
            </button>
          );
        })}
      </div>

      {extras && extras.length > 0 && (
        <div className="mpie-extras">
          {extras.map((ex) => (
            <button
              key={ex.id}
              type="button"
              className="mpie-extra-row"
              onClick={ex.onClick}
              title={ex.reason || `Open ${ex.label}`}
            >
              <span className="mpie-extra-label">
                {ex.label}
                {ex.notCompletable && (
                  <span className="stat-row-bonus-icon" aria-label="Not 100% completable">
                    <svg
                      width="11"
                      height="11"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="8" cy="8" r="6.2" />
                      <path d="M3.7 12.3L12.3 3.7" />
                    </svg>
                  </span>
                )}
              </span>
              <span className="mpie-extra-val mono">
                {ex.done}/{ex.total}
                {ex.notCompletable ? ' · Bonus' : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};

export const StatsView: React.FC<StatsViewProps> = ({
  profileName,
  lifepath,
  items,
  missions,
  ncpdScans,
  entries,
  blockedItemsById,
  blockedMissionsByNorm,
  undecidedOverflowTotal = 0,
  undecidedOverflowByType = {},
  onOpenCatalogue,
  onOpenMissable,
  onOpenMissions,
  onOpenNcpd
}) => {
  const [heroHoverId, setHeroHoverId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const isItemDone = (it: CatalogueItem) => Boolean(entries[it.id]?.collected);
    const isMissionDone = (m: MissionItem) => Boolean(entries[m.id]?.collected);
    const isScanDone = (s: NcpdScanItem) => Boolean(entries[s.id]?.collected);

    const availItems = items.filter((it) => !blockedItemsById[it.id]);
    const availMissions = missions.filter(
      (m) =>
        !m.name.trim().startsWith('+') &&
        !blockedMissionsByNorm[normalizeQuestTitle(m.name)]
    );

    const weapons = availItems.filter((i) => i.category === 'Weapons');
    const stashWeapons = weapons.filter((i) => i.stashWall);
    const nonStashLegendary = weapons.filter((i) => i.rarity === 'Legendary' && !i.stashWall);
    const vehicles = availItems.filter((i) => i.category === 'Vehicles');
    const questVehicles = vehicles.filter((i) => !i.autofixer);
    const autofixerVehicles = vehicles.filter((i) => Boolean(i.autofixer));
    const shards = availItems.filter((i) => i.category === 'Capacity Shards');
    const missables = availItems.filter((i) => i.missable);

    // Collectibles sub-parts (Cyberpunk 2077 Yellows)
    const collectibleSegments: PieSegment[] = [
      {
        id: 'col-stash',
        label: "Guns (V's Stash Wall)",
        done: stashWeapons.filter(isItemDone).length,
        total: stashWeapons.length,
        color: '#fcee0a',
        onClick: () => onOpenCatalogue({ category: 'Weapons', weaponView: 'stash' })
      },
      {
        id: 'col-veh-quest',
        label: 'Quest & Free Vehicles',
        done: questVehicles.filter(isItemDone).length,
        total: questVehicles.length,
        color: '#d9be18',
        onClick: () => onOpenCatalogue({ category: 'Vehicles', vehicleView: 'quest-free' })
      },
      {
        id: 'col-veh-auto',
        label: 'Autofixer Vehicles',
        done: autofixerVehicles.filter(isItemDone).length,
        total: autofixerVehicles.length,
        color: '#a88f10',
        onClick: () => onOpenCatalogue({ category: 'Vehicles', vehicleView: 'autofixer' })
      },
      {
        id: 'col-shards',
        label: 'Capacity Shards',
        done: shards.filter(isItemDone).length,
        total: shards.length,
        color: '#fff585',
        onClick: () => onOpenCatalogue({ category: 'Capacity Shards', weaponView: 'all' })
      }
    ];

    const itemsDone = collectibleSegments.reduce((s, c) => s + c.done, 0);
    const itemsTotal = collectibleSegments.reduce((s, c) => s + c.total, 0);

    const collectibleExtras = [
      {
        id: 'missables',
        label: 'Missable Items',
        done: missables.filter(isItemDone).length,
        total: missables.length,
        onClick: onOpenMissable
      },
      {
        id: 'off-stash-legendary',
        label: 'Off-Stash Legendary',
        done: nonStashLegendary.filter(isItemDone).length,
        total: nonStashLegendary.length,
        notCompletable: true,
        reason:
          'Cannot be 100% completed in 1 playthrough (branch-exclusive guns) — excluded from your 100% goal.',
        onClick: () =>
          onOpenCatalogue({ category: 'Weapons', weaponView: 'non-stash-legendary' })
      }
    ];

    // Missions sub-parts (Cyberpunk 2077 Netrunner Cyan shades)
    const missionDefs: Array<{ type: MissionType; label: string; color: string }> = [
      { type: 'Main Job', label: 'Main Jobs', color: '#00f0ff' },
      { type: 'Side Job', label: 'Side Jobs', color: '#00c4d6' },
      { type: 'Minor Job', label: 'Minor Jobs', color: '#0098a8' },
      { type: 'Gig', label: 'Gigs', color: '#00707d' },
      { type: 'Tarot', label: 'Tarot Cards', color: '#7cf7ff' },
      { type: 'Cyberpsycho', label: 'Cyberpsychos', color: '#26b0c4' }
    ];

    const missionSegments: PieSegment[] = missionDefs.map((md) => {
      const list = availMissions.filter((m) => m.type === md.type);
      const done = list.filter(isMissionDone).length;
      const overflow = undecidedOverflowByType[md.type] || 0;
      const total = Math.max(done, list.length - overflow);
      return {
        id: `mis-${md.type}`,
        label: md.label,
        done,
        total,
        color: md.color,
        onClick: onOpenMissions
      };
    });

    const missionsDone = missionSegments.reduce((s, m) => s + m.done, 0);
    const missionsTotal = Math.max(missionsDone, availMissions.length - undecidedOverflowTotal);

    // NCPD sub-parts (Cyberpunk 2077 HUD Crimson/Red shades)
    const ncpdDefs: Array<{ type: NcpdScanType; label: string; color: string }> = [
      { type: 'Organized Crime', label: 'Organized Crime', color: '#ff3b5c' },
      { type: 'Increased Criminal Activity', label: 'Dogtown ICA', color: '#ff7088' },
      { type: 'Reported Crime', label: 'Reported Crimes', color: '#d42243' },
      { type: 'Assault in Progress', label: 'Assaults in Progress', color: '#9c1730' }
    ];

    const ncpdSegments: PieSegment[] = ncpdDefs.map((nd) => {
      const list = ncpdScans.filter((s) => s.type === nd.type);
      return {
        id: `ncpd-${nd.type}`,
        label: nd.label,
        done: list.filter(isScanDone).length,
        total: list.length,
        color: nd.color,
        onClick: onOpenNcpd
      };
    });

    const ncpdDone = ncpdSegments.reduce((s, n) => s + n.done, 0);
    const ncpdTotal = ncpdScans.length;

    const grandDone = itemsDone + missionsDone + ncpdDone;
    const grandTotal = itemsTotal + missionsTotal + ncpdTotal;

    // Overall 100% Total Pie: Cyberpunk Yellow = Collectibles, Netrunner Cyan = Missions, HUD Red = NCPD
    const heroSegments: PieSegment[] = [
      {
        id: 'hero-collectibles',
        label: 'Collectibles',
        done: itemsDone,
        total: itemsTotal,
        color: '#fcee0a',
        onClick: () =>
          onOpenCatalogue({ category: 'All', weaponView: 'all', vehicleView: 'all' })
      },
      {
        id: 'hero-missions',
        label: 'Missions',
        done: missionsDone,
        total: missionsTotal,
        color: '#00e5f2',
        onClick: onOpenMissions
      },
      {
        id: 'hero-ncpd',
        label: 'NCPD Hustles',
        done: ncpdDone,
        total: ncpdTotal,
        color: '#ff3b5c',
        onClick: onOpenNcpd
      }
    ];

    return {
      grandDone,
      grandTotal,
      itemsDone,
      itemsTotal,
      missionsDone,
      missionsTotal,
      ncpdDone,
      ncpdTotal,
      heroSegments,
      collectibleSegments,
      collectibleExtras,
      missionSegments,
      ncpdSegments
    };
  }, [
    blockedItemsById,
    blockedMissionsByNorm,
    entries,
    items,
    missions,
    ncpdScans,
    onOpenCatalogue,
    onOpenMissable,
    onOpenMissions,
    onOpenNcpd,
    undecidedOverflowByType,
    undecidedOverflowTotal
  ]);

  const grandRemaining = Math.max(0, stats.grandTotal - stats.grandDone);

  return (
    <div className="workspace" style={{ flex: 1 }}>
      <main className="main-area">
        <div className="main-header">
          <div className="main-title">
            <span>100% Completion Stats</span>
            <span className="main-subtitle">
              / {profileName} ({lifepath})
            </span>
          </div>
          <div className="main-meta mono">
            {stats.grandDone} / {stats.grandTotal} completed · {grandRemaining} left
          </div>
        </div>

        <div className="main-scroll">
          <div className="stats-dashboard">
            {/* Overall 100% Total Multi-Segment Pie */}
            <section className="mpie-hero">
              <MultiSegmentPie
                segments={stats.heroSegments}
                grandTotal={stats.grandTotal}
                size={128}
                strokeWidth={14}
                hoveredId={heroHoverId}
                onHover={setHeroHoverId}
                centerSub="100% Goal"
                large
              />

              <div className="mpie-hero-body">
                <div className="stats-hero-top">
                  <h2 className="stats-hero-title">{profileName}</h2>
                  <span className="profile-lifepath-pip">{lifepath}</span>
                  <span className="mpie-hero-total mono">
                    {stats.grandDone} / {stats.grandTotal}
                  </span>
                </div>
                <p className="stats-hero-desc">
                  Total 100% completion combines Collectibles, {lifepath} Missions, and NCPD
                  Hustles. Hover any slice or row to inspect its share.
                </p>

                <div className="mpie-hero-pillars">
                  {stats.heroSegments.map((seg) => {
                    const pct =
                      seg.total > 0 ? Math.min(100, Math.round((seg.done / seg.total) * 100)) : 0;
                    const isHovered = heroHoverId === seg.id;
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        className={`mpie-hero-chip${isHovered ? ' active' : ''}`}
                        onMouseEnter={() => setHeroHoverId(seg.id)}
                        onMouseLeave={() => setHeroHoverId(null)}
                        onClick={seg.onClick}
                      >
                        <div className="mpie-hero-chip-top">
                          <span className="mpie-swatch" style={{ background: seg.color }} />
                          <span className="mpie-hero-chip-label">{seg.label}</span>
                          <span className="mpie-hero-chip-pct mono" style={{ color: seg.color }}>
                            {pct}%
                          </span>
                        </div>
                        <div className="mpie-hero-chip-val mono">
                          {seg.done} / {seg.total}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3 Clean Multi-Segment Pillar Pies */}
            <div className="stats-pillars-grid">
              <PillarPiePanel
                title="Collectibles"
                subtitle="100% items goal"
                segments={stats.collectibleSegments}
                totalDone={stats.itemsDone}
                totalGoal={stats.itemsTotal}
                onTitleClick={() =>
                  onOpenCatalogue({ category: 'All', weaponView: 'all', vehicleView: 'all' })
                }
                extras={stats.collectibleExtras}
              />

              <PillarPiePanel
                title="Missions"
                subtitle={`${lifepath} single-route`}
                segments={stats.missionSegments}
                totalDone={stats.missionsDone}
                totalGoal={stats.missionsTotal}
                onTitleClick={onOpenMissions}
              />

              <PillarPiePanel
                title="NCPD Hustles"
                subtitle="Night City & Dogtown"
                segments={stats.ncpdSegments}
                totalDone={stats.ncpdDone}
                totalGoal={stats.ncpdTotal}
                onTitleClick={onOpenNcpd}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
