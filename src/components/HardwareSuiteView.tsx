import React, { useState } from 'react';
import { UnifiedDeviceGuiView } from './UnifiedDeviceGuiView';
import { OverviewView } from './OverviewView';
import { CaptionCallView } from './CaptionCallView';
import { WiringView } from './WiringView';
import { LcdStudioView } from './LcdStudioView';
import { ElfCatalogView } from './ElfCatalogView';
import { LiveTelemetryPanel } from './LiveTelemetryPanel';
import { HardwareBoardScope } from '../data/kaliEngineerData';

export type HardwareSubTab = 'unified' | 'telemetry' | 'topology' | 'captioncall' | 'wiring' | 'lcd' | 'elfs';

interface HardwareSuiteViewProps {
  initialTab?: HardwareSubTab;
  localBridgeUrl: string;
  localBridgeStatus: 'unknown' | 'connected' | 'offline';
  onJumpToCli: () => void;
  onEscalateToAi: (prompt: string) => void;
  onAddMemoryFact: (fact: { scope: HardwareBoardScope; title: string; detail: string }) => void;
}

const HARDWARE_TABS: Array<{ id: HardwareSubTab; label: string }> = [
  { id: 'unified', label: 'United Device GUIs' },
  { id: 'telemetry', label: 'Live Scope / LA16 / SDR' },
  { id: 'topology', label: 'Topology & Inventory' },
  { id: 'captioncall', label: '67TB & Wideband SDR' },
  { id: 'wiring', label: 'Wiring & Pinouts' },
  { id: 'lcd', label: '480x272 LCD Studio' },
  { id: 'elfs', label: '42 SD-Card ELFs' },
];

export const HardwareSuiteView: React.FC<HardwareSuiteViewProps> = ({
  initialTab = 'unified',
  localBridgeUrl,
  localBridgeStatus,
  onJumpToCli,
  onEscalateToAi,
  onAddMemoryFact,
}) => {
  const [subTab, setSubTab] = useState<HardwareSubTab>(initialTab);

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Hardware documentation and studio modules"
        className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-3"
      >
        {HARDWARE_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-mono border whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#0D111A] text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {subTab === 'unified' && (
        <UnifiedDeviceGuiView
          localBridgeUrl={localBridgeUrl}
          localBridgeStatus={localBridgeStatus}
          onOpenLpcStudio={() => setSubTab('lcd')}
          onJumpToCli={onJumpToCli}
          onEscalateToAi={onEscalateToAi}
          onAddMemoryFact={onAddMemoryFact}
        />
      )}
      {subTab === 'telemetry' && (
        <LiveTelemetryPanel
          localBridgeUrl={localBridgeUrl}
          localBridgeStatus={localBridgeStatus}
          onEscalateToAi={onEscalateToAi}
        />
      )}
      {subTab === 'topology' && (
        <OverviewView
          onJumpToTab={(tab) => {
            if (tab === 'cli') {
              onJumpToCli();
            } else {
              setSubTab(tab);
            }
          }}
        />
      )}
      {subTab === 'captioncall' && <CaptionCallView />}
      {subTab === 'wiring' && <WiringView />}
      {subTab === 'lcd' && <LcdStudioView />}
      {subTab === 'elfs' && <ElfCatalogView />}
    </div>
  );
};
