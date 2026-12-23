const icon = (path: React.ReactNode) => function Icon(): React.ReactElement {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{path}</svg>
  );
};

export const PlayIcon = icon(<path d="M7 4.5v15l12-7.5z" fill="currentColor" />);
export const StopIcon = icon(<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor" />);
export const PauseIcon = icon(<path d="M8 5v14M16 5v14" strokeWidth="4" />);
export const LoopIcon = icon(<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3" />);
export const MetronomeIcon = icon(<path d="M8.5 3h7L19 21H5zM12 15l6.5-8M6.2 15h11.6" />);
export const NeckIcon = icon(<><path d="M3 5h18M3 19h18M3 5v14M9 5v14M15 5v14M21 5v14" strokeWidth="1.6" /><circle cx="12" cy="12" r="2" fill="currentColor" /></>);
export const BackIcon = icon(<path d="M19 5v14L9 12zM5 5v14" />);
