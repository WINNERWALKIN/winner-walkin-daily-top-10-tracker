import { Trophy } from "lucide-react";
import winnerWalkinCircleLogo from "@assets/WW_LOGO_3D_TRANSPARENT_1784679385347.png";
import top10TrackerLogo from "@assets/DAILY_TOP_10_TRACKER_LOGO_NEW_1781748276622.png";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center select-none ${className}`}>
      <div className="flex items-center justify-center bg-transparent overflow-visible -my-8 px-12">
        <img
          src={top10TrackerLogo}
          alt="Top 10 Tracker Logo"
          className="w-48 h-auto object-contain border-4 border-primary rounded-3xl"
          style={{
            display: 'block',
            maxWidth: 'none',
            flexShrink: 0
          }}
        />
      </div>
    </div>
  );
}

export function MainIcon({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center select-none ${className}`}>
      <img
        src={winnerWalkinCircleLogo}
        alt="Winner Walkin Circle Logo"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
