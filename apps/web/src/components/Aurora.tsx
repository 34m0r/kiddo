import { motion } from "motion/react";

/**
 * A quiet monochrome aurora: three blurred blobs drifting slowly behind the
 * hero, plus a thin "lamp" line that lights up on load.
 */
export function Aurora() {
  const blobs = [
    { c: "#d9d6d1", x: ["-10%", "6%", "-10%"], y: ["0%", "8%", "0%"], s: 520, l: "8%", t: "-12%", d: 18 },
    { c: "#c9c5bf", x: ["0%", "-8%", "0%"], y: ["0%", "-6%", "0%"], s: 420, l: "52%", t: "-6%", d: 22 },
    { c: "#ece9e4", x: ["0%", "10%", "0%"], y: ["0%", "10%", "0%"], s: 600, l: "28%", t: "18%", d: 26 },
  ];
  return (
    <div aria-hidden className="grain pointer-events-none absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_55%,transparent)]">
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full blur-3xl"
          style={{ background: b.c, width: b.s, height: b.s, left: b.l, top: b.t, opacity: 0.8 }}
          animate={{ x: b.x, y: b.y }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      <motion.div
        className="absolute left-1/2 top-0 h-px -translate-x-1/2 bg-gradient-to-r from-transparent via-ink/40 to-transparent"
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: "60%", opacity: 1 }}
        transition={{ delay: 0.3, duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.div
        className="absolute left-1/2 top-0 h-40 -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgba(12,12,12,0.10),transparent_70%)]"
        initial={{ width: "10%", opacity: 0 }}
        animate={{ width: "70%", opacity: 1 }}
        transition={{ delay: 0.5, duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-paper" />
    </div>
  );
}

/** A soft grayscale blob used as card art, in the spirit of the hero. */
export function Blob({ seed = 0, className }: { seed?: number; className?: string }) {
  const paths = [
    "M43.6,-57.4C55.4,-47.6,63.1,-33.1,67.2,-17.4C71.3,-1.7,71.8,15.2,64.9,28.4C58,41.6,43.7,51.2,28.4,58.6C13.1,66,-3.3,71.3,-19.6,68.3C-35.9,65.3,-52.2,54,-61.8,38.6C-71.4,23.2,-74.3,3.7,-69.6,-13.4C-64.9,-30.5,-52.6,-45.2,-38.4,-54.5C-24.2,-63.8,-8.1,-67.7,6.6,-75.6C21.3,-83.5,31.8,-67.2,43.6,-57.4Z",
    "M37.9,-47.6C49.6,-36.9,59.8,-24.8,63.8,-10.3C67.8,4.2,65.6,21.1,57.1,34.1C48.6,47.1,33.8,56.2,17.6,62.3C1.4,68.4,-16.2,71.5,-30.6,65.3C-45,59.1,-56.2,43.6,-62.9,26.5C-69.6,9.4,-71.8,-9.3,-65.2,-24.4C-58.6,-39.5,-43.2,-51,-28.3,-60.6C-13.4,-70.2,1,-77.9,13.7,-74.7C26.4,-71.5,26.2,-58.3,37.9,-47.6Z",
    "M48.2,-60.5C61.1,-48.7,69.1,-31.9,71.2,-14.8C73.3,2.3,69.5,19.7,60.4,33.5C51.3,47.3,36.9,57.5,20.6,63.6C4.3,69.7,-13.9,71.7,-28.9,65.3C-43.9,58.9,-55.7,44.1,-63.5,27.3C-71.3,10.5,-75.1,-8.3,-69.4,-23.8C-63.7,-39.3,-48.5,-51.5,-32.9,-62.4C-17.3,-73.3,-1.3,-82.9,14.4,-80.9C30.1,-78.9,35.3,-72.3,48.2,-60.5Z",
  ];
  return (
    <motion.svg
      viewBox="-100 -100 200 200"
      className={className}
      animate={{ rotate: [0, 8, 0], scale: [1, 1.04, 1] }}
      transition={{ duration: 14 + seed * 3, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <radialGradient id={`g${seed}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#bdb8b1" />
          <stop offset="100%" stopColor="#5b5853" />
        </radialGradient>
        <pattern id={`d${seed}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.6" fill="#0c0c0c" opacity="0.18" />
        </pattern>
      </defs>
      <path d={paths[seed % paths.length]} fill={`url(#g${seed})`} />
      <path d={paths[seed % paths.length]} fill={`url(#d${seed})`} />
    </motion.svg>
  );
}
